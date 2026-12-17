# Tests

Test harness not yet implemented. These entries define required coverage for the optimization engine.

## Engine

- [ ] **Current cost matches a hand-calculated example**
  - Example: 1,000,000 req/mo, 1,000 input tokens, 500 output tokens, model `gpt-6.2-sol` ($2/1M in, $10/1M out).
  - Expected: input = 1,000,000 * 1,000 / 1,000,000 * $2 = $2,000; output = 1,000,000 * 500 / 1,000,000 * $10 = $5,000; total = $7,000/mo.

- [ ] **Downgrade never picks a model below the required tier**
  - For each `(task, quality)` line, `applyDowngrade` candidates come only from `getTierModels(task, quality)` and must be `recommendable`.
  - Assert `selectedModel.id` is in that tier list (or is the original model when no cheaper qualifying option exists).

- [ ] **Caching math uses the right read/write prices**
  - For a model with cache pricing, cached prefix tokens are charged at `cacheReadPer1M` (not input rate); write amortization uses `cacheWritePer1M` and the TTL-window cap.
  - For a model with `cacheReadPer1M == null`, caching is not applied.

- [ ] **Batch savings only apply to the batchable share**
  - With `batchableShare = 0.4`, only 40% of uncached input and 40% of output receive the batch discount; cached read/write costs are not double-discounted.

- [ ] **No double-counting: lever sum equals total savings; caching not credited on a replaced model**
  - `totalSavingsUsd == downgrade.savingsUsd + caching.savingsUsd + batch.savingsUsd + routing.savingsUsd + committed.savingsUsd` (within rounding).
  - `baselineMonthlyUsd - committedMonthlyUsd == totalSavingsUsd` (within rounding).
  - Caching/batch run on `downgrade.selectedModel` (the post-downgrade model/rates), so no cache/batch savings are computed against a replaced model's rates.

- [ ] **Zero or edge inputs don't produce negative savings**
  - `requestsPerMonth = 0`, `cachedPrefixShare = 0/1`, `batchableShare = 0/1`, unknown/no-fit tier candidates, and already-cheapest models yield `savingsUsd >= 0` and `costAfterUsd <= costBeforeUsd`.

- [ ] **Already-efficient detection (no invented savings)**
  - When total savings are below threshold (< $1/mo and < 5%), report `alreadyEfficient = true` and keep savings as the real computed delta (no floor/upsell inflation).

- [ ] **Top 3 model options per line**
  - `report.options` returns up to 3 qualifying tier models with `monthlyCostUsd`, `tier`, and `tradeOff`; ordered cheapest-first and constrained to the line's task+quality tier/context window.
