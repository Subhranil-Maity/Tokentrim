import { getModel } from "@/data/pricing";
import {
  INFERRED_FIELD_NAMES,
  type InferredFieldName,
} from "@/lib/intake-prompt";
import { IntakeOutput, type IntakeLine } from "@/lib/validation";

const VALID_INFERRED_SET = new Set<string>(INFERRED_FIELD_NAMES);

const MAX_REQUESTS_PER_MONTH = 1_000_000_000;
const MAX_INPUT_TOKENS = 1_000_000;
const MAX_OUTPUT_TOKENS = 200_000;

export type NormalizeResult =
  | { ok: true; lines: IntakeLine[] }
  | { ok: false; reason: "invalid_output" };

function hasOutOfRangeShare(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const lines = (raw as { lines?: unknown }).lines;
  if (!Array.isArray(lines)) return false;

  for (const line of lines) {
    if (!line || typeof line !== "object") continue;
    const obj = line as Record<string, unknown>;
    for (const key of ["cachedPrefixShare", "batchableShare"]) {
      const value = obj[key];
      if (typeof value === "number" && (value > 1 || !Number.isFinite(value))) {
        return true;
      }
    }
  }
  return false;
}

function clampShare(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function normalizeInferredFields(fields: string[]): InferredFieldName[] {
  const seen = new Set<InferredFieldName>();
  for (const f of fields) {
    if (VALID_INFERRED_SET.has(f)) {
      seen.add(f as InferredFieldName);
    }
  }
  return Array.from(seen);
}

/**
 * Pure post-processing and validation of raw JSON parsed from the LLM.
 *
 * Rules:
 * - Never silently rescale percentage shares (e.g. 30 instead of 0.3): treat as invalid_output.
 * - Validate against IntakeOutput Zod schema.
 * - Clamp negative/non-finite shares to [0, 1].
 * - Reject lines with requestsPerMonth <= 0, tokens <= 0, or values above schema maxima.
 * - Confirm provider/model exist in MODELS; otherwise set model to null and mark "model" inferred.
 * - Filter inferredFields to valid field names and dedupe.
 */
export function normalizeIntakeOutput(raw: unknown): NormalizeResult {
  if (hasOutOfRangeShare(raw)) {
    return { ok: false, reason: "invalid_output" };
  }

  const parsed = IntakeOutput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, reason: "invalid_output" };
  }

  const normalizedLines: IntakeLine[] = [];

  for (const line of parsed.data.lines) {
    const requestsPerMonth = Number.isFinite(line.requestsPerMonth)
      ? Math.round(line.requestsPerMonth)
      : 0;
    const inputTokens = Number.isFinite(line.inputTokens)
      ? Math.round(line.inputTokens)
      : 0;
    const outputTokens = Number.isFinite(line.outputTokens)
      ? Math.round(line.outputTokens)
      : 0;

    if (
      requestsPerMonth <= 0 ||
      requestsPerMonth > MAX_REQUESTS_PER_MONTH ||
      inputTokens <= 0 ||
      inputTokens > MAX_INPUT_TOKENS ||
      outputTokens <= 0 ||
      outputTokens > MAX_OUTPUT_TOKENS
    ) {
      continue;
    }

    const label = line.label.trim().slice(0, 60) || "Untitled workload";
    const inferredFields = normalizeInferredFields(line.inferredFields);

    let model: string | null = line.model ? line.model.trim() : null;
    if (model) {
      const matched = getModel(model);
      if (!matched || matched.provider !== line.provider) {
        model = null;
        if (!inferredFields.includes("model")) {
          inferredFields.push("model");
        }
      }
    } else if (!inferredFields.includes("model")) {
      inferredFields.push("model");
    }

    normalizedLines.push({
      label,
      provider: line.provider,
      model,
      requestsPerMonth,
      inputTokens,
      outputTokens,
      task: line.task,
      quality: line.quality,
      cachedPrefixShare: clampShare(line.cachedPrefixShare),
      batchableShare: clampShare(line.batchableShare),
      inferredFields,
    });
  }

  if (normalizedLines.length === 0) {
    return { ok: false, reason: "invalid_output" };
  }

  return { ok: true, lines: normalizedLines };
}
