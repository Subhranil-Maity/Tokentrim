export const COMMITTED_DISCOUNT_RATE = 0.2;

export type CommittedResult = {
  discountRate: number;
  costBeforeUsd: number;
  costAfterUsd: number;
  savingsUsd: number;
  note: string;
};

/**
 * Applies a flat 20% enterprise / committed-use discount at the end of the pipeline.
 */
export function applyCommitted(costBeforeUsd: number): CommittedResult {
  const savingsUsd = costBeforeUsd * COMMITTED_DISCOUNT_RATE;
  const costAfterUsd = costBeforeUsd - savingsUsd;

  return {
    discountRate: COMMITTED_DISCOUNT_RATE,
    costBeforeUsd,
    costAfterUsd,
    savingsUsd,
    note: "Flat 20% committed-use / enterprise volume discount applied last.",
  };
}
