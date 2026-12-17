import { PRICING_VERSION, type ModelPrice } from "@/data/pricing";
import type { Workload, WorkloadLine } from "@/lib/validation";
import { applyBatch, type BatchResult } from "./batch";
import { applyCaching, type CachingResult } from "./caching";
import { applyCommitted, type CommittedResult } from "./committed";
import { calcCurrentCost, type CurrentCostResult } from "./current";
import { applyDowngrade, type DowngradeResult, type ModelOption } from "./downgrade";
import { applyRouting, type RoutingResult } from "./routing";

export type LeverName =
  | "downgrade"
  | "caching"
  | "batch"
  | "routing"
  | "committed";

export type LineOptimizationReport = {
  line: WorkloadLine;
  currentModel: ModelPrice;
  recommendedModel: ModelPrice;
  routedSmallModel: ModelPrice | null;
  assumedEasyShare: number;
  baselineMonthlyUsd: number;
  onDemandOptimizedMonthlyUsd: number;
  committedMonthlyUsd: number;
  totalSavingsUsd: number;
  totalSavingsPct: number;
  alreadyEfficient: boolean;
  options: ModelOption[];
  levers: {
    current: CurrentCostResult;
    downgrade: DowngradeResult;
    caching: CachingResult;
    batch: BatchResult;
    routing: RoutingResult;
    committed: CommittedResult;
  };
};

export type WorkloadOptimizationReport = {
  pricingVersion: string;
  lines: LineOptimizationReport[];
  totals: {
    baselineMonthlyUsd: number;
    onDemandOptimizedMonthlyUsd: number;
    committedMonthlyUsd: number;
    totalSavingsUsd: number;
    totalSavingsPct: number;
    savingsByLever: Record<LeverName, number>;
  };
};

const ALREADY_EFFICIENT_SAVINGS_PCT = 0.05; // < 5%
const ALREADY_EFFICIENT_SAVINGS_USD = 1; // or < $1/mo

const roundMoney = (n: number): number => {
  if (!Number.isFinite(n) || Math.abs(n) < 1e-9) return 0;
  return Math.round(n * 1_000_000) / 1_000_000;
};

const nonNegative = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

/**
 * Runs a single WorkloadLine through all levers in strict fixed order:
 * 1. Current baseline
 * 2. Model downgrade (right-sizing to task + quality tier)
 * 3. Prefix caching
 * 4. Batch API
 * 5. Complexity routing (easy/hard split to small model)
 * 6. Committed use (flat 20% off, applied last)
 */
export function optimizeLine(line: WorkloadLine): LineOptimizationReport {
  const current = calcCurrentCost(line);
  const downgrade = applyDowngrade(line, current);

  const caching = applyCaching(
    line,
    downgrade.selectedModel,
    downgrade.selectedRates,
    downgrade.inputCostAfterUsd,
    downgrade.outputCostAfterUsd,
  );

  const batch = applyBatch(
    line,
    downgrade.selectedModel,
    downgrade.selectedRates,
    caching.uncachedInputCostUsd,
    caching.cachedReadCostUsd + caching.cachedWriteCostUsd,
    caching.outputCostUsd,
  );

  const routing = applyRouting(
    line,
    downgrade.selectedModel,
    batch.costAfterUsd,
  );

  const committed = applyCommitted(routing.costAfterUsd);

  const baselineMonthlyUsd = roundMoney(nonNegative(current.totalCostUsd));
  const onDemandOptimizedMonthlyUsd = roundMoney(nonNegative(routing.costAfterUsd));
  const committedMonthlyUsd = roundMoney(nonNegative(committed.costAfterUsd));
  // Each lever's savings is computed against its own before-cost in sequence,
  // so the sum is the total delta with no double-counting.
  const totalSavingsUsd = roundMoney(
    nonNegative(downgrade.savingsUsd) +
      nonNegative(caching.savingsUsd) +
      nonNegative(batch.savingsUsd) +
      nonNegative(routing.savingsUsd) +
      nonNegative(committed.savingsUsd),
  );
  const totalSavingsPct =
    baselineMonthlyUsd > 0 ? (totalSavingsUsd / baselineMonthlyUsd) * 100 : 0;
  const alreadyEfficient =
    baselineMonthlyUsd <= 0 ||
    (totalSavingsUsd < ALREADY_EFFICIENT_SAVINGS_USD &&
      totalSavingsPct < ALREADY_EFFICIENT_SAVINGS_PCT * 100);

  return {
    line,
    currentModel: current.model,
    recommendedModel: downgrade.selectedModel,
    routedSmallModel: routing.routedSmallModel,
    assumedEasyShare: routing.assumedEasyShare,
    baselineMonthlyUsd,
    onDemandOptimizedMonthlyUsd,
    committedMonthlyUsd,
    totalSavingsUsd,
    totalSavingsPct,
    alreadyEfficient,
    options: downgrade.options,
    levers: {
      current,
      downgrade,
      caching,
      batch,
      routing,
      committed,
    },
  };
}

/**
 * Orchestrates optimization across an entire Workload and aggregates totals.
 */
export function optimizeWorkload(
  workload: Workload,
): WorkloadOptimizationReport {
  const lines = workload.lines.map(optimizeLine);

  const savingsByLever: Record<LeverName, number> = {
    downgrade: 0,
    caching: 0,
    batch: 0,
    routing: 0,
    committed: 0,
  };

  let baselineMonthlyUsd = 0;
  let onDemandOptimizedMonthlyUsd = 0;
  let committedMonthlyUsd = 0;

  for (const item of lines) {
    baselineMonthlyUsd += item.baselineMonthlyUsd;
    onDemandOptimizedMonthlyUsd += item.onDemandOptimizedMonthlyUsd;
    committedMonthlyUsd += item.committedMonthlyUsd;

    savingsByLever.downgrade += nonNegative(item.levers.downgrade.savingsUsd);
    savingsByLever.caching += nonNegative(item.levers.caching.savingsUsd);
    savingsByLever.batch += nonNegative(item.levers.batch.savingsUsd);
    savingsByLever.routing += nonNegative(item.levers.routing.savingsUsd);
    savingsByLever.committed += nonNegative(item.levers.committed.savingsUsd);
  }

  for (const k of Object.keys(savingsByLever) as LeverName[]) {
    savingsByLever[k] = roundMoney(savingsByLever[k]);
  }
  baselineMonthlyUsd = roundMoney(baselineMonthlyUsd);
  onDemandOptimizedMonthlyUsd = roundMoney(onDemandOptimizedMonthlyUsd);
  committedMonthlyUsd = roundMoney(committedMonthlyUsd);

  const totalSavingsUsd = roundMoney(
    savingsByLever.downgrade +
      savingsByLever.caching +
      savingsByLever.batch +
      savingsByLever.routing +
      savingsByLever.committed,
  );
  const totalSavingsPct =
    baselineMonthlyUsd > 0 ? (totalSavingsUsd / baselineMonthlyUsd) * 100 : 0;

  return {
    pricingVersion: PRICING_VERSION,
    lines,
    totals: {
      baselineMonthlyUsd,
      onDemandOptimizedMonthlyUsd,
      committedMonthlyUsd,
      totalSavingsUsd,
      totalSavingsPct,
      savingsByLever,
    },
  };
}
