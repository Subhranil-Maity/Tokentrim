import { getModel, type ModelPrice } from "@/data/pricing";
import { getTierModels } from "@/data/tiers";
import type { Task, WorkloadLine } from "@/lib/validation";
import { applyBatch } from "./batch";
import { applyCaching } from "./caching";
import { calcOnDemandCostForModel } from "./current";

/**
 * Assumed fraction of incoming requests that are routine/"easy" enough to be
 * handled by the task's cheapest small model without degrading quality,
 * based on RouteLLM / FrugalGPT cascade benchmarks.
 */
export const ASSUMED_EASY_SPLIT: Record<Task, number> = {
  chat: 0.7,
  extraction: 0.75,
  summarisation: 0.65,
  rag: 0.65,
  code: 0.45,
  agentic: 0.4,
};

export type RoutingResult = {
  costBeforeUsd: number;
  costAfterUsd: number;
  savingsUsd: number;
  assumedEasyShare: number;
  routedSmallModel: ModelPrice | null;
  applied: boolean;
  note: string;
};

export function applyRouting(
  line: WorkloadLine,
  primaryModel: ModelPrice,
  costBeforeUsd: number,
): RoutingResult {
  const assumedEasyShare = ASSUMED_EASY_SPLIT[line.task];

  if (line.quality === "cheapest") {
    return {
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      savingsUsd: 0,
      assumedEasyShare,
      routedSmallModel: null,
      applied: false,
      note: `Already running on the cheapest quality tier (${primaryModel.displayName}); cascade routing skipped.`,
    };
  }

  // Pick the cheapest small-tier model for this task that fits the context window
  const smallCandidates = getTierModels(line.task, "cheapest")
    .map((id) => getModel(id))
    .filter((m): m is ModelPrice => m !== undefined && m.recommendable)
    .filter((m) => line.inputTokens <= m.contextWindow);

  if (smallCandidates.length === 0) {
    return {
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      savingsUsd: 0,
      assumedEasyShare,
      routedSmallModel: null,
      applied: false,
      note: `No small-tier model supports ${line.inputTokens.toLocaleString()} input tokens.`,
    };
  }

  // Evaluate each small candidate through the exact same caching + batch pipeline
  const evaluatedSmallModels = smallCandidates
    .map((smallModel) => {
      const base = calcOnDemandCostForModel(line, smallModel);
      const cached = applyCaching(
        line,
        smallModel,
        base.rates,
        base.inputCostUsd,
        base.outputCostUsd,
      );
      const batched = applyBatch(
        line,
        smallModel,
        base.rates,
        cached.uncachedInputCostUsd,
        cached.cachedReadCostUsd + cached.cachedWriteCostUsd,
        cached.outputCostUsd,
      );
      return {
        model: smallModel,
        fullLineOptimizedCostUsd: batched.costAfterUsd,
      };
    })
    .sort((a, b) => a.fullLineOptimizedCostUsd - b.fullLineOptimizedCostUsd);

  const bestSmall = evaluatedSmallModels[0];

  if (
    bestSmall.model.id === primaryModel.id ||
    bestSmall.fullLineOptimizedCostUsd >= costBeforeUsd
  ) {
    return {
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      savingsUsd: 0,
      assumedEasyShare,
      routedSmallModel: null,
      applied: false,
      note: `${primaryModel.displayName} is already as cheap as the smallest eligible model for this workload.`,
    };
  }

  const hardShare = 1 - assumedEasyShare;
  const costAfterUsd =
    hardShare * costBeforeUsd +
    assumedEasyShare * bestSmall.fullLineOptimizedCostUsd;
  const savingsUsd = costBeforeUsd - costAfterUsd;
  const easyPct = Math.round(assumedEasyShare * 100);
  const hardPct = 100 - easyPct;

  return {
    costBeforeUsd,
    costAfterUsd,
    savingsUsd,
    assumedEasyShare,
    routedSmallModel: bestSmall.model,
    applied: true,
    note: `Assumed ${easyPct}% easy / ${hardPct}% complex split for ${line.task}: routed easy requests to ${bestSmall.model.displayName}.`,
  };
}
