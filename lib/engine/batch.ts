import type { ModelPrice } from "@/data/pricing";
import type { WorkloadLine } from "@/lib/validation";
import type { EffectiveRates } from "./current";

export type BatchResult = {
  costBeforeUsd: number;
  costAfterUsd: number;
  savingsUsd: number;
  applied: boolean;
  note: string;
};

export function applyBatch(
  line: WorkloadLine,
  model: ModelPrice,
  rates: EffectiveRates,
  uncachedInputCostUsd: number,
  cachedInputCostUsd: number, // cachedReadCostUsd + cachedWriteCostUsd
  outputCostUsd: number,
): BatchResult {
  const costBeforeUsd =
    uncachedInputCostUsd + cachedInputCostUsd + outputCostUsd;

  if (line.batchableShare <= 0) {
    return {
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      savingsUsd: 0,
      applied: false,
      note: "No batchable workload share configured.",
    };
  }

  if (rates.batch === null) {
    return {
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      savingsUsd: 0,
      applied: false,
      note: `${model.displayName} does not offer a discounted Batch API.`,
    };
  }

  const inputDiscountRatio =
    rates.inputPer1M > 0
      ? Math.max(0, 1 - rates.batch.inputPer1M / rates.inputPer1M)
      : 0;
  const outputDiscountRatio =
    rates.outputPer1M > 0
      ? Math.max(0, 1 - rates.batch.outputPer1M / rates.outputPer1M)
      : 0;

  // Apply batch discount only to uncached input + output so already-cached
  // prefix reads are not double-discounted below cacheReadPer1M.
  const inputSavings =
    uncachedInputCostUsd * line.batchableShare * inputDiscountRatio;
  const outputSavings =
    outputCostUsd * line.batchableShare * outputDiscountRatio;

  const savingsUsd = inputSavings + outputSavings;
  const costAfterUsd = costBeforeUsd - savingsUsd;
  const sharePct = Math.round(line.batchableShare * 100);
  const discountPct = Math.round(
    ((inputDiscountRatio + outputDiscountRatio) / 2) * 100,
  );

  return {
    costBeforeUsd,
    costAfterUsd,
    savingsUsd,
    applied: savingsUsd > 0,
    note: `Batched ${sharePct}% of async traffic via ${model.displayName} Batch API (~${discountPct}% off uncached input/output).`,
  };
}
