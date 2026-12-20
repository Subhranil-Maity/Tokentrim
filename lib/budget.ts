import { env } from "@/lib/env";
import { buildIntakeSystemPrompt } from "@/lib/intake-prompt";
import { supabase } from "@/lib/supabase";

/**
 * Daily budget enforcement using the existing `llm_spend(day, micro_usd, calls)`
 * table and `reserve_llm_budget(p_cost, p_cap)` RPC.
 *
 * Day boundary: Postgres `current_date` (UTC), so the daily budget resets at
 * 00:00 UTC = 05:30 IST.
 */

export type AiStatus =
  | { available: true }
  | {
      available: false;
      reason: "ai_disabled" | "daily_limit" | "not_configured";
    };

export type BudgetReservation =
  | { ok: true; reservedMicro: number }
  | { ok: false; reason: "daily_limit" | "budget_error" | "not_configured" };

const DEFAULT_MAX_INPUT_CHARS = 1500;

/**
 * Estimates worst-case micro-USD cost for a single intake call.
 * Note: USD per 1M tokens == micro-USD per token.
 * Input tokens are deliberately pessimistic: ceil((system + user chars) / 3).
 */
export function worstCaseCostMicro(
  systemPrompt: string,
  userText: string,
  options?: {
    inputPricePer1M?: number;
    outputPricePer1M?: number;
    maxOutputTokens?: number;
  }
): number {
  const inputPrice = options?.inputPricePer1M ?? env.LLM_INPUT_PRICE_PER_1M;
  const outputPrice = options?.outputPricePer1M ?? env.LLM_OUTPUT_PRICE_PER_1M;
  const maxOutputTokens =
    options?.maxOutputTokens ?? env.LLM_MAX_OUTPUT_TOKENS;

  if (
    typeof inputPrice !== "number" ||
    typeof outputPrice !== "number" ||
    !Number.isFinite(inputPrice) ||
    !Number.isFinite(outputPrice)
  ) {
    throw new Error("LLM pricing environment variables are not configured.");
  }

  const estimatedInputTokens = Math.ceil(
    (systemPrompt.length + userText.length) / 3
  );
  return Math.ceil(
    estimatedInputTokens * inputPrice + maxOutputTokens * outputPrice
  );
}

/**
 * Computes actual micro-USD cost from provider token usage metadata.
 */
export function actualCostMicro(
  inputTokens: number,
  outputTokens: number,
  options?: {
    inputPricePer1M?: number;
    outputPricePer1M?: number;
  }
): number {
  const inputPrice = options?.inputPricePer1M ?? env.LLM_INPUT_PRICE_PER_1M;
  const outputPrice = options?.outputPricePer1M ?? env.LLM_OUTPUT_PRICE_PER_1M;

  if (
    typeof inputPrice !== "number" ||
    typeof outputPrice !== "number" ||
    !Number.isFinite(inputPrice) ||
    !Number.isFinite(outputPrice)
  ) {
    return 0;
  }

  const safeIn = Math.max(0, Number.isFinite(inputTokens) ? inputTokens : 0);
  const safeOut = Math.max(0, Number.isFinite(outputTokens) ? outputTokens : 0);
  return Math.ceil(safeIn * inputPrice + safeOut * outputPrice);
}

export function getCapMicro(): number {
  return Math.round(env.LLM_DAILY_BUDGET_USD * 1_000_000);
}

export function isAiConfigComplete(): boolean {
  return Boolean(
    env.LLM_API_KEY &&
      env.LLM_MODEL &&
      typeof env.LLM_INPUT_PRICE_PER_1M === "number" &&
      env.LLM_INPUT_PRICE_PER_1M > 0 &&
      typeof env.LLM_OUTPUT_PRICE_PER_1M === "number" &&
      env.LLM_OUTPUT_PRICE_PER_1M > 0
  );
}

/**
 * Atomically reserves worst-case budget BEFORE calling the LLM.
 * Fails CLOSED if the RPC errors or returns false.
 */
export async function reserveBudget(
  systemPrompt: string,
  userText: string
): Promise<BudgetReservation> {
  if (!isAiConfigComplete()) {
    return { ok: false, reason: "not_configured" };
  }

  let reservedMicro: number;
  let capMicro: number;
  try {
    reservedMicro = worstCaseCostMicro(systemPrompt, userText);
    capMicro = getCapMicro();
  } catch {
    return { ok: false, reason: "budget_error" };
  }

  try {
    const { data, error } = await supabase.rpc("reserve_llm_budget", {
      p_cost: reservedMicro,
      p_cap: capMicro,
    });

    if (error) {
      console.error("[budget] reserve_llm_budget failed", {
        code: error.code,
      });
      return { ok: false, reason: "budget_error" };
    }

    if (data !== true) {
      return { ok: false, reason: "daily_limit" };
    }

    return { ok: true, reservedMicro };
  } catch {
    console.error("[budget] reserve_llm_budget threw");
    return { ok: false, reason: "budget_error" };
  }
}

/**
 * Refunds unused portion of a worst-case reservation after a successful call.
 * Best-effort: failures are logged as reason codes only and never break the user response.
 */
export async function releaseBudget(refundMicro: number): Promise<void> {
  const safeRefund = Math.floor(refundMicro);
  if (!Number.isFinite(safeRefund) || safeRefund <= 0) return;

  try {
    const { error } = await supabase.rpc("release_llm_budget", {
      p_amount: safeRefund,
    });
    if (error) {
      console.error("[budget] release_llm_budget failed", {
        code: error.code,
      });
    }
  } catch {
    console.error("[budget] release_llm_budget threw");
  }
}

/**
 * Checks whether AI intake is currently available without exposing
 * spend amounts or budget caps to the client.
 */
export async function getAiStatus(): Promise<AiStatus> {
  if (!env.AI_ENABLED) {
    return { available: false, reason: "ai_disabled" };
  }

  if (!isAiConfigComplete()) {
    return { available: false, reason: "not_configured" };
  }

  try {
    const capMicro = getCapMicro();
    const minCallCost = worstCaseCostMicro(
      buildIntakeSystemPrompt(),
      "x".repeat(DEFAULT_MAX_INPUT_CHARS)
    );

    // Day key matches Postgres current_date (UTC, resets 05:30 IST).
    const todayUtc = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from("llm_spend")
      .select("micro_usd")
      .eq("day", todayUtc)
      .maybeSingle();

    if (error) {
      console.error("[budget] getAiStatus query failed", { code: error.code });
      return { available: false, reason: "daily_limit" };
    }

    const spentMicro =
      data && typeof data.micro_usd === "number"
        ? data.micro_usd
        : Number(data?.micro_usd ?? 0);

    if (spentMicro + minCallCost > capMicro) {
      return { available: false, reason: "daily_limit" };
    }

    return { available: true };
  } catch {
    console.error("[budget] getAiStatus threw");
    return { available: false, reason: "daily_limit" };
  }
}
