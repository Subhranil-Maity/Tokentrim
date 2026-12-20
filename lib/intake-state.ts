import { getModel } from "@/data/pricing";
import {
  Workload,
  type IntakeLine,
  type WorkloadLine,
} from "@/lib/validation";

export type IntakeTab = "ai" | "manual";

export type InferredFieldMap = Record<number, string[]>;

/**
 * Persisted draft state for the calculator wizard (stored in localStorage).
 */
export interface CalculatorDraftState {
  tab: IntakeTab;
  description: string;
  lines: WorkloadLine[];
  inferred: InferredFieldMap;
  draftLines: DraftWorkloadLine[];
  showAiReview: boolean;
}

/**
 * Review-screen line allowing `model: null` until the user selects one.
 */
export type DraftWorkloadLine = Omit<WorkloadLine, "model"> & {
  model: string | null;
};

export const CALCULATOR_DRAFT_STORAGE_KEY = "tokentrim:calculator-draft";
export const DEFAULT_REPORT_TITLE = "LLM cost report";

export function createDefaultWorkloadLine(index: number): WorkloadLine {
  return {
    label: index === 0 ? "Primary LLM Endpoint" : `Workload #${index + 1}`,
    provider: "openai",
    model: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    inputTokens: 2_000,
    outputTokens: 350,
    task: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0.4,
    batchableShare: 0.0,
  };
}

export function intakeLinesToDraft(lines: IntakeLine[]): {
  draftLines: DraftWorkloadLine[];
  inferred: InferredFieldMap;
} {
  const draftLines: DraftWorkloadLine[] = [];
  const inferred: InferredFieldMap = {};

  lines.forEach((line, idx) => {
    draftLines.push({
      label: line.label,
      provider: line.provider,
      model: line.model,
      requestsPerMonth: line.requestsPerMonth,
      inputTokens: line.inputTokens,
      outputTokens: line.outputTokens,
      task: line.task,
      quality: line.quality,
      cachedPrefixShare: line.cachedPrefixShare,
      batchableShare: line.batchableShare,
    });
    if (line.inferredFields.length > 0) {
      inferred[idx] = [...line.inferredFields];
    }
  });

  return { draftLines, inferred };
}

/**
 * Removes edited field names from the inferred badge map for a given line.
 */
export function clearInferredFieldsForPatch(
  inferred: InferredFieldMap,
  lineIndex: number,
  patch: Record<string, unknown>
): InferredFieldMap {
  const current = inferred[lineIndex];
  if (!current || current.length === 0) return inferred;

  const editedKeys = new Set(Object.keys(patch));
  const nextList = current.filter((field) => !editedKeys.has(field));

  if (nextList.length === current.length) return inferred;

  const next: InferredFieldMap = { ...inferred };
  if (nextList.length === 0) {
    delete next[lineIndex];
  } else {
    next[lineIndex] = nextList;
  }
  return next;
}

/**
 * Removes a line from the inferred map and shifts higher indices down by 1.
 */
export function removeInferredLine(
  inferred: InferredFieldMap,
  removedIndex: number
): InferredFieldMap {
  const next: InferredFieldMap = {};
  for (const [rawKey, fields] of Object.entries(inferred)) {
    const idx = Number(rawKey);
    if (!Number.isInteger(idx) || idx === removedIndex) continue;
    next[idx > removedIndex ? idx - 1 : idx] = fields;
  }
  return next;
}

export function isFieldInferred(
  inferred: InferredFieldMap,
  lineIndex: number,
  field: string
): boolean {
  return Boolean(inferred[lineIndex]?.includes(field));
}

/**
 * Validates draft lines (where `model` may be null) against the strict
 * Workload Zod schema and the model catalog.
 */
export function validateDraftWorkload(draftLines: DraftWorkloadLine[]): {
  valid: boolean;
  fieldErrors: Record<string, string>;
  summaryErrors: string[];
  workload: Workload | null;
} {
  const fieldErrors: Record<string, string> = {};
  const summaryErrors: string[] = [];

  if (draftLines.length < 1 || draftLines.length > 8) {
    summaryErrors.push("Add between 1 and 8 workloads.");
    return { valid: false, fieldErrors, summaryErrors, workload: null };
  }

  const candidate = {
    lines: draftLines.map((line) => ({
      ...line,
      model: line.model ?? "",
    })),
  };

  const parsed = Workload.safeParse(candidate);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (!fieldErrors[path]) {
        fieldErrors[path] = issue.message;
      }
      summaryErrors.push(`${path || "workload"}: ${issue.message}`);
    }
  }

  draftLines.forEach((line, idx) => {
    if (!line.label.trim()) {
      const key = `lines.${idx}.label`;
      if (!fieldErrors[key]) {
        fieldErrors[key] = "Please enter a short workload name.";
        summaryErrors.push(`Workload #${idx + 1}: label is required.`);
      }
    }
    if (!line.model || !getModel(line.model)) {
      const key = `lines.${idx}.model`;
      fieldErrors[key] = "Please choose a model for this provider.";
      summaryErrors.push(`Workload #${idx + 1}: select a valid model.`);
    }
  });

  if (summaryErrors.length > 0 || !parsed.success) {
    return { valid: false, fieldErrors, summaryErrors, workload: null };
  }

  return {
    valid: true,
    fieldErrors: {},
    summaryErrors: [],
    workload: parsed.data,
  };
}

export function loadCalculatorDraft(
  storage?: Pick<Storage, "getItem">
): Partial<CalculatorDraftState> | null {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return null;

  try {
    const raw = store.getItem(CALCULATOR_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CalculatorDraftState>;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCalculatorDraft(
  state: CalculatorDraftState,
  storage?: Pick<Storage, "setItem">
): void {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return;

  try {
    store.setItem(CALCULATOR_DRAFT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy errors
  }
}
