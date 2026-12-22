# Architecture

## 1. Overview

Tokentrim is a free LLM cost optimizer built for Meterline, a fictional company that sells committed-use LLM API capacity at a flat 20% discount and operates a routing gateway. A user describes their workloads in plain English or enters them manually, reviews the structured parameters, and runs a deterministic optimization engine that estimates savings across five sequential levers. Reports are saved to Postgres with a shareable public preview URL, an OpenGraph image, and optional email delivery via Resend.

## 2. System Diagram

```mermaid
flowchart LR
  B[Browser] --> APP["Next.js 16 App (Vercel)"]
  APP --> ST["GET /api/intake/status"]
  APP --> IN["POST /api/intake"]
  APP --> REP["POST /api/report"]
  APP --> LEAD["POST /api/lead"]
  APP --> OG["/r/[id]/opengraph-image"]
  APP --> PUB["/r/[id] & /report/[id]"]

  IN --> LLM["Gemini generateContent API"]
  LEAD --> RES["Resend Email API"]

  ST --> SB[("Supabase Postgres")]
  IN --> SB
  REP --> SB
  LEAD --> SB
  OG --> SB
  PUB --> SB

  subgraph SB ["Supabase Postgres (RLS enabled, no policies)"]
    T1["reports"]
    T2["leads"]
    T3["rate_limits"]
    T4["llm_spend"]
    R1["hit_rate_limit()"]
    R2["reserve_llm_budget()"]
    R3["release_llm_budget()"]
  end
```

There is no keep-alive cron job in this repository (no `vercel.json` or scheduled workflow exists).

## 3. Data Flow: Plain-English Input to Final Report

1. `/calculator` calls `GET /api/intake/status` (`app/api/intake/status/route.ts`) to check `AI_ENABLED`, config completeness, and today's UTC spend in `llm_spend`.
2. In Tab 1 (`components/calculator/AiIntakePanel.tsx`), the user enters 10–1,500 characters describing up to 8 workloads.
3. `POST /api/intake` (`app/api/intake/route.ts`) enforces a 4 KB cap, validates `IntakeInput` (`lib/validation.ts`), checks the kill switch, runs per-IP `hit_rate_limit`, and reserves worst-case budget via `reserve_llm_budget` (`lib/budget.ts`).
4. `callIntakeLlm` (`lib/llm.ts`) sends one `fetch` to Gemini `generateContent` with JSON mode, `responseSchema`, `temperature: 0`, and `x-goog-api-key`.
5. `normalizeIntakeOutput` (`lib/intake-normalize.ts`) rejects shares `> 1`, checks enums/bounds, verifies model IDs against `data/pricing.ts` (nulling unknown models), and filters `inferredFields`.
6. Unused reserved micro-USD is refunded via `release_llm_budget` when `usageMetadata` is returned.
7. Any failure returns `{ fallback: "manual", reason, message }` and switches to Tab 2 preserving the user's text.
8. `AiReviewScreen` (`components/calculator/AiReviewScreen.tsx`) shows editable cards with `"Estimated"` badges for `inferredFields`. Editing clears the badge (`lib/intake-state.ts`); null models must be picked before confirm.
9. Confirm runs `optimizeWorkload` (`lib/engine/index.ts`) and posts `Workload` to `POST /api/report` (`app/api/report/route.ts`).
10. `POST /api/report` recomputes `optimizeWorkload`, creates a `nanoid(10)` ID, and inserts into `reports`.
11. Users share `/report/[id]` or `/r/[id]` (with `/r/[id]/opengraph-image`).
12. Browser owners (`localStorage` key `tokentrim:saved_report`) see `ReportOwnerLeadPanel` (`components/LeadForm.tsx`). Submitting calls `POST /api/lead` (`app/api/lead/route.ts`), writes `leads`, and emails via Resend (`lib/email.ts`).

```mermaid
sequenceDiagram
  actor U as User
  participant C as Browser (/calculator)
  participant S as Next.js API Routes
  participant G as Gemini API
  participant DB as Supabase Postgres
  participant R as Resend

  U->>C: Open /calculator
  C->>S: GET /api/intake/status
  S->>DB: hit_rate_limit + read llm_spend
  DB-->>S: available / daily_limit
  S-->>C: Status JSON

  U->>C: Enter workload description
  C->>S: POST /api/intake
  S->>S: 4 KB cap, IntakeInput Zod, kill switch
  S->>DB: hit_rate_limit (5/hr, 15/day)
  S->>DB: reserve_llm_budget(worstCase, cap)
  S->>G: generateContent (JSON schema, temp 0)
  G-->>S: JSON + usageMetadata
  S->>S: JSON.parse + normalizeIntakeOutput
  S->>DB: release_llm_budget(refund)
  S-->>C: Normalized lines + inferredFields

  U->>C: Review, edit, confirm
  C->>S: POST /api/report
  S->>S: Recompute optimizeWorkload()
  S->>DB: Insert reports (10-char nanoid)
  S-->>C: { id, pricingVersion }

  U->>C: Submit email on owner panel
  C->>S: POST /api/lead
  S->>DB: Rate limits + report check + insert leads
  S->>R: Send email (Idempotency-Key, 8s timeout)
  R-->>S: Message ID or error
  S->>DB: Update email_status
  S-->>C: Generic 200 success
```

## 4. The Cost Engine

`optimizeLine` and `optimizeWorkload` in `lib/engine/index.ts` run six steps in strict order:

1. **Current baseline (`lib/engine/current.ts`):** Calculates monthly spend from `data/pricing.ts` using `getEffectiveRates`, which applies long-context surcharges (5x for `claude-haiku-5-5` above 100K input tokens; 2x input/cache and 1.5x output for GPT-6/5.4/5.5 above 272K and Gemini 3.1 Pro above 200K).
2. **Downgrade (`lib/engine/downgrade.ts`):** Filters `getTierModels(line.task, line.quality)` (`data/tiers.ts`) to `recommendable` models fitting `contextWindow` and picks the cheapest. It runs first so caching and batch discounts are never credited against an expensive model being replaced. It also returns up to three `options`.
3. **Caching (`lib/engine/caching.ts`):** Applies `cacheReadPer1M` and amortized `cacheWritePer1M` (capped at `CACHE_TTL_WINDOWS_PER_MONTH = 8_640` 5-minute windows) on the post-downgrade model. It skips caching when write overhead meets or exceeds read savings.
4. **Batch (`lib/engine/batch.ts`):** Applies `rates.batch` discounts only to `batchableShare` of uncached input and output, never to cached prefix tokens.
5. **Routing (`lib/engine/routing.ts`):** Splits traffic between the primary post-batch cost and the cheapest qualifying `cheapest`-tier model evaluated through the same caching and batch pipeline. Assumed easy shares (`ASSUMED_EASY_SPLIT`) are based on RouteLLM / FrugalGPT cascade assumptions: `chat` 0.70, `extraction` 0.75, `summarisation` 0.65, `rag` 0.65, `code` 0.45, `agentic` 0.40. Skipped when `quality === "cheapest"`.
6. **Committed use (`lib/engine/committed.ts`):** Applies `COMMITTED_DISCOUNT_RATE = 0.2` (flat 20%) last, representing Meterline's committed-capacity offer on the already optimized spend.

Double-counting is prevented because each lever computes `savingsUsd` against its predecessor's `costAfterUsd`. `totalSavingsUsd` is the sum of the five non-negative lever deltas. If `totalSavingsUsd < 1` and `totalSavingsPct < 5`, `alreadyEfficient` is set to `true` (`lib/engine/index.ts`). This invariant is tested in `tests/engine.test.ts` ("no double-counting: lever sum equals total and baseline delta").

## 5. Where AI Is Used (and Not Used)

Gemini is used only in `POST /api/intake` to convert plain-English descriptions into structured JSON draft lines (`lib/llm.ts`, `lib/intake-prompt.ts`). AI is deliberately excluded from all pricing lookups, cost math, downgrade selection, caching/batch calculations, routing splits, savings thresholds, and email generation. Those paths are deterministic TypeScript tested by Vitest (`tests/engine.test.ts`, `tests/report.test.ts`, `tests/email-templates.test.ts`).

## 6. LLM Cost and Latency Bounds

| Limit | Value | Enforced In | On Hit |
| :--- | :--- | :--- | :--- |
| Body size | 4,096 bytes | `app/api/intake/route.ts` | `413` error |
| Description | 10–1,500 chars | `lib/validation.ts` (`IntakeInput`) | `400` field error |
| Output cap | `LLM_MAX_OUTPUT_TOKENS` (800) | `lib/env.ts`, `lib/llm.ts` | Manual fallback |
| Timeout / retries | `LLM_TIMEOUT_MS` (8,000 ms), 0 retries | `lib/llm.ts` | `200` `timeout` fallback |
| Per-IP hourly | 5 / 3,600 s | `app/api/intake/route.ts` | `429` + `Retry-After: 3600` |
| Per-IP daily | 15 / 86,400 s | `app/api/intake/route.ts` | `429` + `Retry-After: 86400` |
| Status limit | 60 / 3,600 s | `app/api/intake/status/route.ts` | `429` (`max-age=30` on 200) |
| Daily spend cap | `LLM_DAILY_BUDGET_USD` (`$2`) | `lib/budget.ts`, `llm_spend` | `daily_limit`; Tab 1 disabled |
| Reservation | `ceil((sys+user)/3)*in + maxOut*out` µUSD | `lib/budget.ts` | Atomic RPC; refunds excess |
| Kill switch | `AI_ENABLED="false"` / missing env | `app/api/intake/route.ts` | `200` `ai_disabled` fallback |
| Budget RPC error | Fail closed | `lib/budget.ts` | `budget_error`; no LLM call |
| Rate-limit error | Fail open | `lib/ratelimit.ts` | Logs error, returns `true` |

`reserve_llm_budget` and `release_llm_budget` use Postgres `current_date` (UTC), resetting at **00:00 UTC (05:30 IST)**.

## 7. Lead Form and Email Abuse Protection

`POST /api/lead` (`app/api/lead/route.ts`) and `lib/email-guard.ts` run fail-closed limits via `hit_rate_limit` (salted with `IP_HASH_SALT`):

| Guard | Key | Limit / Window | On Hit |
| :--- | :--- | :--- | :--- |
| Body size | Bytes + `Content-Length` | 4,096 bytes | `413` |
| Honeypot | `website` | Must be empty | Silent `200`, no write/send |
| Per-IP | `lead:ip:<sha256>` | 5 / 3,600 s | `429` + `Retry-After: 3600` |
| Email + report + kind | `lead:er:<sha256>` | 1 / 86,400 s | Generic `200`, no resend |
| Email daily | `lead:email:<sha256>` | 3 / 86,400 s | Generic `200`, no resend |
| Global daily | `email:global` | `EMAIL_DAILY_CAP` (80) / 86,400 s | Saved `skipped`, generic `200` |
| DB unique index | `(report_id, lower(email), kind)` | 1 row | Catches `23505`, generic `200` |

Duplicates and failures share one generic success message so callers cannot probe whether an email exists.

## 8. Why This Stack

- **Next.js 16 + `cacheComponents`:** One repo for UI, `/r/[id]` metadata, and `/r/[id]/opengraph-image`. Omitting `runtime` exports keeps routes compatible with `cacheComponents`. Trade-off: newer breaking changes (`AGENTS.md`).
- **`supabase-js` over HTTP:** Avoided serverless Postgres pool exhaustion (`BUILD_LOG.md` Day 1). Trade-off: extra HTTP latency and no multi-statement client transactions outside RPCs.
- **No ORM (SQL + Zod):** Four tables and three RPCs did not justify ORM weight. Trade-off: runtime Zod validation in `lib/report.ts` instead of generated types.
- **Vercel:** I already chose Next.js for the MVP, so Vercel gave me the lowest-friction CI/CD and serverless deployment (Cloudflare Workers and Pages were also strong candidates). Trade-off: vendor lock-in and cold starts on OG rendering.
- **Resend:** I picked Resend for its free tier and because my sending domain was already configured there. Trade-off: free-tier daily caps require DB tracking via `EMAIL_DAILY_CAP`.

## 9. Security and Privacy

- **Stored:** `reports` (`id`, `workload`, `result`, `pricing_version`, `created_at`); `leads` (`report_id`, `email`, optional `company`, `role`, `spend_band`, `kind`, email status); `rate_limits` (hashed keys); `llm_spend` (daily totals).
- **Public stripping:** `getPublicReport` (`lib/report.ts`) strips raw request/token counts, emails, and unknown keys. `app/report/[id]/page.tsx` hides the lead form from non-owners via `ReportOwnerLeadPanel` (`localStorage`).
- **Database:** All four tables enable RLS with no policies (`20261216000000_init.sql`). `release_llm_budget` revokes execute from `public`, `anon`, and `authenticated`; `hit_rate_limit` and `reserve_llm_budget` still lack explicit `revoke execute` statements.
- **Secrets:** `LLM_API_KEY` stays server-side in `x-goog-api-key`. Gap: `app/api/report/route.ts` logs `supabaseKeyPrefix` (10 chars) and returns raw Supabase errors on `500`.

## 10. Known Limitations

- Standard list prices only; negotiated and DeepSeek off-peak rates are ignored (`data/pricing.ts`).
- Cache storage fees (e.g., Gemini hourly storage) are excluded (`lib/engine/caching.ts`).
- Quality tiers (`data/tiers.ts`) and `ASSUMED_EASY_SPLIT` (`lib/engine/routing.ts`) are judgment-based heuristics.
- `hit_rate_limit` uses fixed windows despite comments calling it sliding-window.
- `lib/ratelimit.ts` fails open on RPC error (unlike `lib/email-guard.ts`).
- `app/api/health/route.ts` queries a `test` table absent from migrations.
- `.github/workflows/ci.yml` comments out `pnpm test`.

## 11. Changes for 10,000 Reports per Day

At 10,000 reports/day (~0.12/sec avg, 2–5/sec peak), the `20/hr` report limit and `$2/day` LLM cap would choke first. Ordered changes:

1. **Raise and tier LLM budget:** ~$10–$30/day on a flash-lite model at ~$0.001–$0.003 per intake.
2. **Fail-closed edge rate limits:** Move hot counters to Upstash Redis or Cloudflare KV to drop DB round trips.
3. **Cache OG images:** Cache `/r/[id]/opengraph-image` by `id` + `pricing_version` at the CDN.
4. **Queue emails:** Move Resend sends off `POST /api/lead` with retries.
5. **Pooled DB / read replica:** Serve public report and OG reads from a replica or Supavisor.
6. **Cleanup & observability:** Prune old `rate_limits` rows; add structured logs and `budget_error` alerts.
7. **Workers + D1 option:** Move read-heavy `/r/[id]` routes to Cloudflare Workers + KV/D1, keeping Postgres or Durable Objects for atomic budgets.
