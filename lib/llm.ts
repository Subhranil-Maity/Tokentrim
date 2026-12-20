import { env } from "@/lib/env";
import {
  buildIntakeSystemPrompt,
  buildIntakeUserPrompt,
  GEMINI_INTAKE_RESPONSE_SCHEMA,
} from "@/lib/intake-prompt";

export type LlmFailureReason =
  | "timeout"
  | "provider_error"
  | "empty"
  | "blocked";

export type LlmUsage = {
  inputTokens: number;
  outputTokens: number;
};

export type LlmResult =
  | { ok: true; text: string; usage: LlmUsage | null }
  | { ok: false; reason: LlmFailureReason };

type GeminiResponseBody = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  promptFeedback?: {
    blockReason?: string;
  };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
};

const BLOCK_FINISH_REASONS = new Set([
  "SAFETY",
  "RECITATION",
  "PROHIBITED_CONTENT",
  "BLOCKLIST",
  "SPII",
]);

/**
 * Calls the Gemini REST API (generateContent) with plain fetch (no SDK).
 * - Sends API key via `x-goog-api-key` header, never in the URL.
 * - Uses JSON mode + responseSchema mirroring IntakeOutput.
 * - No retries; aborts on LLM_TIMEOUT_MS.
 * - Never throws and never logs keys, provider bodies, or user text.
 */
export async function callIntakeLlm(
  userDescription: string
): Promise<LlmResult> {
  const startedAt = Date.now();
  const apiKey = env.LLM_API_KEY;
  const model = env.LLM_MODEL;

  if (!apiKey || !model) {
    console.warn("[llm] skipped", {
      reason: "provider_error",
      latencyMs: Date.now() - startedAt,
    });
    return { ok: false, reason: "provider_error" };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.LLM_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildIntakeSystemPrompt() }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildIntakeUserPrompt(userDescription) }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: GEMINI_INTAKE_RESPONSE_SCHEMA,
          temperature: 0,
          maxOutputTokens: env.LLM_MAX_OUTPUT_TOKENS,
        },
      }),
    });

    if (!response.ok) {
      let providerStatus: string | undefined;
      let providerMessage: string | undefined;
      try {
        const errJson = (await response.json()) as {
          error?: { status?: string; message?: string };
        };
        if (typeof errJson?.error?.status === "string") {
          providerStatus = errJson.error.status;
        }
        if (typeof errJson?.error?.message === "string") {
          providerMessage = errJson.error.message
            .replaceAll(apiKey, "[REDACTED]")
            .slice(0, 200);
        }
      } catch {
        // Non-JSON error body; keep status code only.
      }
      console.warn("[llm] failed", {
        reason: "provider_error",
        status: response.status,
        model,
        providerStatus,
        providerMessage,
        latencyMs: Date.now() - startedAt,
      });
      return { ok: false, reason: "provider_error" };
    }

    const body = (await response.json().catch(() => null)) as
      | GeminiResponseBody
      | null;

    if (!body) {
      console.warn("[llm] failed", {
        reason: "empty",
        latencyMs: Date.now() - startedAt,
      });
      return { ok: false, reason: "empty" };
    }

    if (body.promptFeedback?.blockReason) {
      console.warn("[llm] failed", {
        reason: "blocked",
        latencyMs: Date.now() - startedAt,
      });
      return { ok: false, reason: "blocked" };
    }

    const firstCandidate = body.candidates?.[0];
    if (
      firstCandidate?.finishReason &&
      BLOCK_FINISH_REASONS.has(firstCandidate.finishReason)
    ) {
      console.warn("[llm] failed", {
        reason: "blocked",
        latencyMs: Date.now() - startedAt,
      });
      return { ok: false, reason: "blocked" };
    }

    const text = firstCandidate?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      console.warn("[llm] failed", {
        reason: "empty",
        latencyMs: Date.now() - startedAt,
      });
      return { ok: false, reason: "empty" };
    }

    const usageMeta = body.usageMetadata;
    const usage: LlmUsage | null =
      usageMeta &&
      typeof usageMeta.promptTokenCount === "number" &&
      typeof usageMeta.candidatesTokenCount === "number"
        ? {
            inputTokens: usageMeta.promptTokenCount,
            outputTokens: usageMeta.candidatesTokenCount,
          }
        : null;

    console.info("[llm] ok", {
      latencyMs: Date.now() - startedAt,
    });

    return { ok: true, text, usage };
  } catch (err) {
    const isAbort =
      err instanceof Error &&
      (err.name === "AbortError" || err.name === "TimeoutError");
    const reason: LlmFailureReason = isAbort ? "timeout" : "provider_error";
    console.warn("[llm] failed", {
      reason,
      latencyMs: Date.now() - startedAt,
    });
    return { ok: false, reason };
  } finally {
    clearTimeout(timer);
  }
}
