import { getModel, type ModelPrice } from "@/data/pricing";
import type { WorkloadLine } from "@/lib/validation";

export type EffectiveRates = {
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number | null;
  cacheWritePer1M: number | null;
  batch: { inputPer1M: number; outputPer1M: number } | null;
  isLongContext: boolean;
};

export type LineTokenVolumes = {
  monthlyInputM: number;
  monthlyOutputM: number;
};

export type CurrentCostResult = {
  model: ModelPrice;
  rates: EffectiveRates;
  volumes: LineTokenVolumes;
  inputCostUsd: number;
  outputCostUsd: number;
  totalCostUsd: number;
};

/**
 * Resolves effective per-1M rates for a model at a given input token length,
 * applying provider-specific long-context surcharges when inputTokens exceeds
 * model.longContextThreshold.
 */
export function getEffectiveRates(
  model: ModelPrice,
  inputTokens: number,
): EffectiveRates {
  const isLongContext =
    model.longContextThreshold !== null &&
    inputTokens > model.longContextThreshold;

  if (!isLongContext) {
    return {
      inputPer1M: model.inputPer1M,
      outputPer1M: model.outputPer1M,
      cacheReadPer1M: model.cacheReadPer1M,
      cacheWritePer1M: model.cacheWritePer1M,
      batch: model.batch,
      isLongContext: false,
    };
  }

  // Claude Haiku 5.5 (>100K tokens): 5x across input, output, and caching
  if (model.id === "claude-haiku-5-5") {
    return {
      inputPer1M: model.inputPer1M * 5,
      outputPer1M: model.outputPer1M * 5,
      cacheReadPer1M:
        model.cacheReadPer1M !== null ? model.cacheReadPer1M * 5 : null,
      cacheWritePer1M:
        model.cacheWritePer1M !== null ? model.cacheWritePer1M * 5 : null,
      batch: model.batch
        ? {
            inputPer1M: model.batch.inputPer1M * 5,
            outputPer1M: model.batch.outputPer1M * 5,
          }
        : null,
      isLongContext: true,
    };
  }

  // OpenAI GPT-6 / 5.4 / 5.5 (>272K) & Gemini 3.1 Pro (>200K):
  // 2x input & cache rates, 1.5x output rate
  return {
    inputPer1M: model.inputPer1M * 2,
    outputPer1M: model.outputPer1M * 1.5,
    cacheReadPer1M:
      model.cacheReadPer1M !== null ? model.cacheReadPer1M * 2 : null,
    cacheWritePer1M:
      model.cacheWritePer1M !== null ? model.cacheWritePer1M * 2 : null,
    batch: model.batch
      ? {
          inputPer1M: model.batch.inputPer1M * 2,
          outputPer1M: model.batch.outputPer1M * 1.5,
        }
      : null,
    isLongContext: true,
  };
}

export function getMonthlyVolumes(line: WorkloadLine): LineTokenVolumes {
  return {
    monthlyInputM: (line.requestsPerMonth * line.inputTokens) / 1_000_000,
    monthlyOutputM: (line.requestsPerMonth * line.outputTokens) / 1_000_000,
  };
}

export function calcOnDemandCostForModel(
  line: WorkloadLine,
  model: ModelPrice,
): {
  rates: EffectiveRates;
  volumes: LineTokenVolumes;
  inputCostUsd: number;
  outputCostUsd: number;
  totalCostUsd: number;
} {
  const rates = getEffectiveRates(model, line.inputTokens);
  const volumes = getMonthlyVolumes(line);
  const inputCostUsd = volumes.monthlyInputM * rates.inputPer1M;
  const outputCostUsd = volumes.monthlyOutputM * rates.outputPer1M;

  return {
    rates,
    volumes,
    inputCostUsd,
    outputCostUsd,
    totalCostUsd: inputCostUsd + outputCostUsd,
  };
}

export function calcCurrentCost(line: WorkloadLine): CurrentCostResult {
  const model = getModel(line.model);
  if (!model) {
    throw new Error(`Unknown model id "${line.model}" in workload line "${line.label}"`);
  }

  const priced = calcOnDemandCostForModel(line, model);

  return {
    model,
    ...priced,
  };
}
