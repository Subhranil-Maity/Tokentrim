import type { ModelPrice } from "@/data/pricing";
import type { WorkloadLine } from "@/lib/validation";
import type { EffectiveRates } from "./current";

export type CachingResult = {
  costBeforeUsd: number;
  costAfterUsd: number;
  uncachedInputCostUsd: number;
  cachedReadCostUsd: number;
  cachedWriteCostUsd: number;
  outputCostUsd: number;
  savingsUsd: number;
  applied: boolean;
  note: string;
};

// Assume 5-minute default cache TTL windows per 30-day month (30 * 24 * 12)
// for providers that charge explicit cache writes (Anthropic / OpenAI).
const CACHE_TTL_WINDOWS_PER_MONTH = 8_640;

export function applyCaching(
  line: WorkloadLine,
  model: ModelPrice,
  rates: EffectiveRates,
  inputCostBeforeUsd: number,
  outputCostUsd: number,
): CachingResult {
  const costBeforeUsd = inputCostBeforeUsd + outputCostUsd;

  if (line.cachedPrefixShare <= 0 || line.requestsPerMonth <= 0) {
    return {
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      uncachedInputCostUsd: inputCostBeforeUsd,
      cachedReadCostUsd: 0,
      cachedWriteCostUsd: 0,
      outputCostUsd,
      savingsUsd: 0,
      applied: false,
      note: "No repeated prefix share configured.",
    };
  }

  if (rates.cacheReadPer1M === null) {
    return {
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      uncachedInputCostUsd: inputCostBeforeUsd,
      cachedReadCostUsd: 0,
      cachedWriteCostUsd: 0,
      outputCostUsd,
      savingsUsd: 0,
      applied: false,
      note: `${model.displayName} does not support prompt caching.`,
    };
  }

  const monthlyInputM = (line.requestsPerMonth * line.inputTokens) / 1_000_000;
  const prefixTokensPerReqM =
    (line.inputTokens * line.cachedPrefixShare) / 1_000_000;

  const totalPrefixM = monthlyInputM * line.cachedPrefixShare;
  const uncachedInputM = monthlyInputM * (1 - line.cachedPrefixShare);

  // Estimate cache refreshes: at most 1 write per active TTL window, capped by total requests
  const writeEvents =
    rates.cacheWritePer1M !== null
      ? Math.min(line.requestsPerMonth, CACHE_TTL_WINDOWS_PER_MONTH)
      : 0;

  const cacheWriteM = Math.min(totalPrefixM, writeEvents * prefixTokensPerReqM);
  const cacheReadM = Math.max(0, totalPrefixM - cacheWriteM);

  const uncachedInputCostUsd = uncachedInputM * rates.inputPer1M;
  const cachedReadCostUsd = cacheReadM * rates.cacheReadPer1M;
  const cachedWriteCostUsd =
    rates.cacheWritePer1M !== null ? cacheWriteM * rates.cacheWritePer1M : 0;

  const inputCostAfterUsd =
    uncachedInputCostUsd + cachedReadCostUsd + cachedWriteCostUsd;
  const costAfterUsd = inputCostAfterUsd + outputCostUsd;

  // Break-even guard: do not apply if write overhead exceeds read discount
  if (costAfterUsd >= costBeforeUsd) {
    return {
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      uncachedInputCostUsd: inputCostBeforeUsd,
      cachedReadCostUsd: 0,
      cachedWriteCostUsd: 0,
      outputCostUsd,
      savingsUsd: 0,
      applied: false,
      note: `Request volume (${line.requestsPerMonth.toLocaleString()}/mo) is too low to amortize cache write fees on ${model.displayName}.`,
    };
  }

  const savingsUsd = costBeforeUsd - costAfterUsd;
  const pct = Math.round(line.cachedPrefixShare * 100);

  return {
    costBeforeUsd,
    costAfterUsd,
    uncachedInputCostUsd,
    cachedReadCostUsd,
    cachedWriteCostUsd,
    outputCostUsd,
    savingsUsd,
    applied: true,
    note: `Applied prompt caching on ${pct}% repeated prefix at $${rates.cacheReadPer1M}/1M read rate.`,
  };
}
