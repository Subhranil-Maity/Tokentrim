import {
  actualCostMicro,
  isAiConfigComplete,
  releaseBudget,
  reserveBudget,
} from "@/lib/budget";
import { env } from "@/lib/env";
import {
  getIntakeFallbackMessage,
  type IntakeFallbackReason,
} from "@/lib/intake-messages";
import { normalizeIntakeOutput } from "@/lib/intake-normalize";
import { buildIntakeSystemPrompt } from "@/lib/intake-prompt";
import { getClientIpHash } from "@/lib/ip";
import { callIntakeLlm } from "@/lib/llm";
import { checkRateLimit } from "@/lib/ratelimit";
import { IntakeInput } from "@/lib/validation";

const MAX_BODY_BYTES = 4_096;
const HOUR_WINDOW_SECONDS = 3_600;
const HOUR_MAX_REQUESTS = 5;
const DAY_WINDOW_SECONDS = 86_400;
const DAY_MAX_REQUESTS = 15;

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function fallbackResponse(
  reason: IntakeFallbackReason,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return jsonResponse(
    {
      fallback: "manual",
      reason,
      message: getIntakeFallbackMessage(reason),
    },
    status,
    extraHeaders
  );
}

export async function POST(request: Request): Promise<Response> {
  // 1. Reject bodies over 4 KB (413). Parse JSON safely.
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return jsonResponse({ error: "Request body too large." }, 413);
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse({ error: "Invalid request body." }, 400);
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return jsonResponse({ error: "Request body too large." }, 413);
  }

  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  // 2. Validate with IntakeInput (text trimmed, 10 to 1500 chars).
  const parsedInput = IntakeInput.safeParse(json);
  if (!parsedInput.success) {
    return jsonResponse(
      {
        error: getIntakeFallbackMessage("input_invalid"),
        field: "text",
      },
      400
    );
  }

  const userText = parsedInput.data.text;

  // 3. Kill switch or missing config -> graceful fallback with HTTP 200.
  if (!env.AI_ENABLED || !isAiConfigComplete()) {
    return fallbackResponse("ai_disabled", 200);
  }

  // 4. Per-IP limits through hit_rate_limit with salted SHA-256 hashed keys.
  const ipHash = getClientIpHash(request);
  const hourAllowed = await checkRateLimit(
    `intake:ip:hour:${ipHash}`,
    HOUR_WINDOW_SECONDS,
    HOUR_MAX_REQUESTS
  );
  if (!hourAllowed) {
    return fallbackResponse("rate_limited", 429, {
      "Retry-After": String(HOUR_WINDOW_SECONDS),
    });
  }

  const dayAllowed = await checkRateLimit(
    `intake:ip:day:${ipHash}`,
    DAY_WINDOW_SECONDS,
    DAY_MAX_REQUESTS
  );
  if (!dayAllowed) {
    return fallbackResponse("rate_limited", 429, {
      "Retry-After": String(DAY_WINDOW_SECONDS),
    });
  }

  // 5. Reserve worst-case daily budget atomically BEFORE calling the provider.
  const systemPrompt = buildIntakeSystemPrompt();
  const reservation = await reserveBudget(systemPrompt, userText);
  if (!reservation.ok) {
    const reason: IntakeFallbackReason =
      reservation.reason === "not_configured"
        ? "ai_disabled"
        : reservation.reason;
    return fallbackResponse(reason, 200);
  }

  // 6. Call the LLM (single attempt, no retries, strict timeout).
  const llmResult = await callIntakeLlm(userText);
  if (!llmResult.ok) {
    return fallbackResponse(llmResult.reason, 200);
  }

  // 7. Parse JSON safely and 8. validate/normalize in pure code.
  let parsedOutput: unknown;
  try {
    parsedOutput = JSON.parse(llmResult.text);
  } catch {
    return fallbackResponse("invalid_output", 200);
  }

  const normalized = normalizeIntakeOutput(parsedOutput);
  if (!normalized.ok) {
    return fallbackResponse("invalid_output", 200);
  }

  // 9. Best-effort refund of unused worst-case budget reservation.
  if (llmResult.usage) {
    const actualMicro = actualCostMicro(
      llmResult.usage.inputTokens,
      llmResult.usage.outputTokens
    );
    const refundMicro = reservation.reservedMicro - actualMicro;
    if (refundMicro > 0) {
      await releaseBudget(refundMicro);
    }
  }

  // 10. Success response.
  return jsonResponse(
    {
      ok: true,
      lines: normalized.lines,
      source: "ai",
    },
    200
  );
}
