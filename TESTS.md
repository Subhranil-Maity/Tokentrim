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

## Lead capture & transactional email (Vitest)

Run all tests with `pnpm test`, or individual files with `pnpm test <path>`.

- [x] **`tests/email-templates.test.ts`** — Covers `lib/email-templates.ts`
  - Verifies all three kinds (`report`, `price_alert`, `call`) return `subject`, `html`, and `text` containing the exact report URL and Meterline footer.
  - Verifies HTML escaping for user-supplied `<script>` and `<img onerror=...>` payloads.
  - Verifies no `<script>`, `<img>`, or `<button>` tags appear, and checks brand hex colors.
  - Verifies the `price_alert` template includes a `mailto:` unsubscribe link when `unsubscribeEmail` is provided.
  - Run: `pnpm test tests/email-templates.test.ts`

- [x] **`tests/email.test.ts`** — Covers `lib/email.ts` (Resend mocked)
  - Verifies report links are built strictly from `NEXT_PUBLIC_SITE_URL` and that `Idempotency-Key` is attached.
  - Verifies invalid `reportId` values are rejected without calling Resend.
  - Verifies the 8-second timeout resolves to `{ ok: false, reason: "timeout" }` without throwing.
  - Verifies provider errors never leak the API key or recipient email address.
  - Verifies `call` leads trigger a best-effort owner notification when `NOTIFY_EMAIL` is set.
  - Run: `pnpm test tests/email.test.ts`

- [x] **`tests/lead-route.test.ts`** — Covers `app/api/lead/route.ts` (Supabase and email sender mocked)
  - Verifies 413 for bodies over 4 KB, 400 with field errors for invalid email, and 404 for unknown `reportId`.
  - Verifies honeypot submissions return silent 200 with no database write or email send.
  - Verifies the 6th request from one IP within an hour returns 429 with `Retry-After`.
  - Verifies duplicate email+report submissions send only one email.
  - Verifies reaching `EMAIL_DAILY_CAP` marks the lead `skipped` without sending.
  - Verifies Resend failures return 200, mark the lead `failed`, and leak no provider error text.
  - Run: `pnpm test tests/lead-route.test.ts`

- [x] **`tests/demo-email.test.ts`** — Covers `app/demo/email/[kind]/route.ts`
  - Verifies 404 when `DEMO_ENABLED` is not `"true"` and for unknown template kinds.
  - Verifies HTML preview and `?format=text` plain-text preview return 200 with sample data when `DEMO_ENABLED="true"`, without calling Resend or the database.
  - Run: `pnpm test tests/demo-email.test.ts`

- [x] **`tests/lead-frontend.test.ts`** — Covers `lib/lead-client.ts` and `app/report/[id]/page.tsx`
  - Verifies `getLeadKind(monthlySavings, isEfficient)` boundary values (`999.99`, `1000`, `49.99`, `50`, and `isEfficient = true`).
  - Verifies `shouldSaveWorkload` deduplicates saves per distinct workload signature and skips in-flight duplicates.
  - Verifies `resolveActiveReportId` returns the stored ID for matching workloads and discards stale IDs when the workload changes.
  - Verifies `app/report/[id]/page.tsx` does not directly import or render `LeadForm` (delegating owner-only rendering to `ReportOwnerLeadPanel`).
  - Run: `pnpm test tests/lead-frontend.test.ts`
