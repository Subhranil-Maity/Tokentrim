import { getModel, type ModelPrice } from "@/data/pricing";
import { getTierModels } from "@/data/tiers";
import type { WorkloadLine } from "@/lib/validation";
import {
  calcOnDemandCostForModel,
  type CurrentCostResult,
  type EffectiveRates,
} from "./current";

export type ModelOption = {
  model: ModelPrice;
  monthlyCostUsd: number;
  tier: WorkloadLine["quality"];
  tradeOff: string;
};

export type DowngradeResult = {
  selectedModel: ModelPrice;
  selectedRates: EffectiveRates;
  costBeforeUsd: number;
  costAfterUsd: number;
  inputCostAfterUsd: number;
  outputCostAfterUsd: number;
  savingsUsd: number;
  applied: boolean;
  note: string;
  options: ModelOption[];
};

const tradeOffFor = (model: ModelPrice, task: WorkloadLine["task"]): string => {
  if (model.size === "flagship") return `Highest quality for ${task}; highest on-demand price.`;
  if (model.size === "mid") return `Balanced quality/cost for ${task}; lower cost than flagship.`;
  return `Lowest cost for ${task}; may reduce quality on harder cases.`;
};

export function applyDowngrade(
  line: WorkloadLine,
  current: CurrentCostResult,
): DowngradeResult {
  const candidateIds = getTierModels(line.task, line.quality);

  const fittingCandidates = candidateIds
    .map((id) => getModel(id))
    .filter((m): m is ModelPrice => m !== undefined && m.recommendable)
    .filter((m) => line.inputTokens <= m.contextWindow)
    .map((model) => ({
      model,
      priced: calcOnDemandCostForModel(line, model),
    }))
    .sort((a, b) => a.priced.totalCostUsd - b.priced.totalCostUsd);

  const options: ModelOption[] = fittingCandidates.slice(0, 3).map(({ model, priced }) => ({
    model,
    monthlyCostUsd: priced.totalCostUsd,
    tier: line.quality,
    tradeOff: tradeOffFor(model, line.task),
  }));

  const cheapestQualifying = fittingCandidates[0];

  // Fallback if no tier candidate fits context window or if current model is already cheaper
  if (
    !cheapestQualifying ||
    cheapestQualifying.priced.totalCostUsd >= current.totalCostUsd
  ) {
    return {
      selectedModel: current.model,
      selectedRates: current.rates,
      costBeforeUsd: current.totalCostUsd,
      costAfterUsd: current.totalCostUsd,
      inputCostAfterUsd: current.inputCostUsd,
      outputCostAfterUsd: current.outputCostUsd,
      savingsUsd: 0,
      applied: false,
      note: !cheapestQualifying
        ? `No ${line.quality} tier model supports ${line.inputTokens.toLocaleString()} input tokens; kept ${current.model.displayName}.`
        : `${current.model.displayName} is already at or below the cheapest ${line.quality} ${line.task} option.`,
      options,
    };
  }

  const savingsUsd = current.totalCostUsd - cheapestQualifying.priced.totalCostUsd;

  return {
    selectedModel: cheapestQualifying.model,
    selectedRates: cheapestQualifying.priced.rates,
    costBeforeUsd: current.totalCostUsd,
    costAfterUsd: cheapestQualifying.priced.totalCostUsd,
    inputCostAfterUsd: cheapestQualifying.priced.inputCostUsd,
    outputCostAfterUsd: cheapestQualifying.priced.outputCostUsd,
    savingsUsd,
    applied: true,
    note: `Right-sized from ${current.model.displayName} to ${cheapestQualifying.model.displayName} (${line.quality} tier for ${line.task}).`,
    options,
  };
}
