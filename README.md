# Tokentrim

Free LLM cost optimizer for comparing models, caching, batching, and routing without sharing API keys.

[![CI](https://github.com/Subhranil-Maity/Tokentrim/actions/workflows/ci.yml/badge.svg)](https://github.com/Subhranil-Maity/Tokentrim/actions/workflows/ci.yml)

## Live demo

Live: [https://tokentrim.subhranil.dpdns.org](https://tokentrim.subhranil.dpdns.org)

## What it is

Tokentrim is built for engineers and founders who pay for LLM APIs and want to check whether they are overspending. You describe your workloads or enter them manually and get an instant cost breakdown, cheaper-model and pricing-lever recommendations, and a shareable report link. It was built as a lead-generation asset for Meterline, a fictional company that sells committed-use LLM API capacity at a flat 20% discount and runs a routing gateway.

## Screenshots

<!-- Still to add under docs/screenshots/:
- docs/screenshots/review-estimated-badges.png
- docs/screenshots/share-og-preview.png
-->

![Tokentrim landing page with illustrative audit preview](docs/screenshots/home-landing.png)
*Landing page (`/`) with hero section and illustrative audit preview.*

![Review screen showing Estimated badges on AI-inferred fields](docs/screenshots/review-estimated-badges.png)
*Review screen (`AiReviewScreen`) where fields inferred by Gemini carry an `Estimated` badge until edited.*

![Results page showing the savings breakdown chart by lever](docs/screenshots/results-lever-chart.png)
*Results view with monthly/annual savings summary and breakdown charts by optimization lever.*

![OpenGraph link preview card for a shared report](docs/screenshots/share-og-preview.png)
*Dynamic 1200×630 OpenGraph preview served from `/r/[id]/opengraph-image`.*

## Demo video

[TODO: demo video link, 2-3 minutes]

What the video should show:
1. Cold visit on `/` and clicking through to `/calculator`.
2. Entering a plain-English workload description in the AI intake tab.
3. Checking the review screen, editing an `Estimated` field, and confirming.
4. Viewing the results breakdown, lever chart, and model recommendations.
5. Saving the report and sharing `/r/[id]` with its link preview card.

## Features

- **Workload input:** Up to 8 workload lines entered manually through `components/calculator/CalculatorWizard.tsx` (provider, model, requests, tokens, task, quality, caching, batch share).
- **Plain-English intake:** Natural-language extraction via Gemini REST API (`app/api/intake/route.ts`, `lib/llm.ts`) with Zod normalization and automatic fallback to manual entry.
- **Cost engine:** Pure deterministic TypeScript pipeline (`lib/engine/`) across 66 models and 6 providers (`data/pricing.ts`, checked 2026-12-16).
- **Results page:** Monthly/annual savings hero, lever chart (`components/results/SavingsChart.tsx`), comparison table, top 3 model options per line, and an honest "already efficient" state.
- **Lead capture with abuse protection:** Owner-gated email form (`components/results/ReportOwnerLeadPanel.tsx`) backed by Resend (`lib/email.ts`), honeypot, duplicate index, and fail-closed limits (`lib/email-guard.ts`).
- **Shareable URL with OG image:** Public stripped snapshot at `/r/[id]` and dynamic 1200×630 PNG preview at `/r/[id]/opengraph-image` using bundled Inter fonts (`assets/`).

## How the cost engine works

`optimizeLine` (`lib/engine/index.ts`) runs five levers in order after calculating the current baseline (`lib/engine/current.ts`):

1. **Downgrade** (`downgrade.ts`): picks the cheapest `recommendable` model in the task/quality tier (`data/tiers.ts`) so later discounts never apply to a replaced model.
2. **Caching** (`caching.ts`): applies read/write prefix caching to the downgraded model.
3. **Batch** (`batch.ts`): discounts only `batchableShare` of uncached tokens.
4. **Routing** (`routing.ts`): splits traffic to the cheapest small model using assumed easy shares (`chat` 0.70, `extraction` 0.75, `summarisation` 0.65, `rag` 0.65, `code` 0.45, `agentic` 0.40).
5. **Committed use** (`committed.ts`): applies a flat 20% discount **assumption** (`COMMITTED_DISCOUNT_RATE = 0.2`) last.

Each lever subtracts from its predecessor's cost, preventing double-counting. See [MODEL_TIERS.md](MODEL_TIERS.md), [PRICING_SOURCES.md](PRICING_SOURCES.md), and [ARCHITECTURE.md](ARCHITECTURE.md).

## Tech stack

| Layer | Choice |
| :--- | :--- |
| Framework | Next.js 16.5.1 (App Router, `cacheComponents: true`) |
| Language | TypeScript 5, Zod 4 |
| Styling | Tailwind CSS 4, shadcn/ui (`@base-ui/react`), Recharts 3 |
| Database | Supabase Postgres via `@supabase/supabase-js` over HTTP |
| Email | Resend 6 (`lib/email.ts`) |
| LLM provider | Google Gemini REST API (`generateContent`) via plain `fetch` (`lib/llm.ts`) |
| Hosting | Vercel |
| Tests | Vitest 5 (`pnpm test`) |
| CI | GitHub Actions (`.github/workflows/ci.yml`) |

## Quick start

### Prerequisites

- Node.js 20 (matches `.github/workflows/ci.yml`; `package.json` does not declare an `engines` field)
- `pnpm` (`corepack enable` to use `pnpm@12.28.0` from `package.json`)
- A Supabase project
- A Resend account with a verified sending domain
- A Google AI Studio API key (optional; only needed when AI intake is enabled)

### Install and run

```bash
pnpm install
cp .env.example .env.local
# Fill in required values in .env.local
pnpm dev
```

Open `http://localhost:3000`.

### Environment variables

All variables from `.env.example` are listed below. `lib/env.ts` validates each key lazily on first access.

| Name | Required | Scope | Purpose | Default |
| :--- | :--- | :--- | :--- | :--- |
| `SUPABASE_URL` | Yes | Server-only | Supabase project URL for `supabase-js` | None |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only | Service role key (min 20 chars) for RLS-protected tables | None |
| `GEMINI_KEY` | Schema-required* | Server-only | Legacy key checked by `lib/env.ts` schema; unused by current routes | None |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public | Canonical site URL (no trailing slash) for report links and OG tags | None |
| `RESEND_API_KEY` | Yes | Server-only | Resend API key for transactional email delivery | None |
| `EMAIL_DOMAIN` | Yes | Server-only | Bare verified domain; sender is `Tokentrim <noreply@EMAIL_DOMAIN>` | None |
| `IP_HASH_SALT` | Yes | Server-only | Random salt for SHA-256 hashing IPs and emails in rate-limit keys | None |
| `EMAIL_DAILY_CAP` | No | Server-only | Max transactional emails sent per 24h window | `80` |
| `NOTIFY_EMAIL` | No | Server-only | Optional owner inbox notified when a `call` lead is submitted | None |
| `DEMO_ENABLED` | No | Server-only | Enables `/demo/email` preview routes; must be `false` in production | `false` |
| `AI_ENABLED` | No | Server-only | Kill switch for AI-assisted intake (`"true"` or `"false"`) | `true` |
| `LLM_API_KEY` | No | Server-only | Google AI Studio key sent in `x-goog-api-key` header | None |
| `LLM_MODEL` | No | Server-only | Gemini model ID for intake (if blank, AI intake is disabled) | None |
| `LLM_INPUT_PRICE_PER_1M` | No | Server-only | Paid list price per 1M input tokens in USD for budget math | None |
| `LLM_OUTPUT_PRICE_PER_1M` | No | Server-only | Paid list price per 1M output tokens in USD for budget math | None |
| `LLM_DAILY_BUDGET_USD` | No | Server-only | App-side daily LLM spend cap in USD (UTC day) | `2` |
| `LLM_MAX_OUTPUT_TOKENS` | No | Server-only | Max output tokens requested per intake call (64–8192) | `800` |
| `LLM_TIMEOUT_MS` | No | Server-only | Fetch timeout per LLM call in ms, no retries (500–30000) | `8000` |

*The app works with AI off (`AI_ENABLED=false` or no `LLM_API_KEY` / `LLM_MODEL`): `/calculator` disables Tab 1 and falls back to the manual form. Set `DEMO_ENABLED=false` in production. Generate `IP_HASH_SALT` with:

```bash
openssl rand -hex 32
```

### Database setup

Run each migration manually in the Supabase SQL Editor, **once per project**, in exact order (never as part of a deploy):

1. `supabase/migrations/20261216000000_init.sql` — creates `reports`, `leads`, `rate_limits`, `llm_spend`, enables RLS with no policies, and adds `hit_rate_limit` and `reserve_llm_budget`.
2. `supabase/migrations/20261218000000_grant_service_role.sql` — grants schema, table, and RPC privileges to `service_role`.
3. `supabase/migrations/20261220000000_lead_email.sql` — adds email tracking columns and unique index `(report_id, lower(email), kind)` on `leads`.
4. `supabase/migrations/20261221000000_release_llm_budget.sql` — adds `release_llm_budget` and revokes execute from `public`, `anon`, and `authenticated`.

Supabase Data API settings: keep the **Data API on**, turn **auto-grant off**, and turn **auto-RLS on**.

### Run tests and checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

### Deploy

1. Import the repository into Vercel.
2. Add the environment variables from `.env.example` (set `DEMO_ENABLED=false`).
3. Deploy the project.
4. Add a custom domain in Vercel using a CNAME record, if using one.
5. Set `NEXT_PUBLIC_SITE_URL` to the final deployed URL (no trailing slash).
6. Redeploy after changing any environment variables so they take effect.

There is no keep-alive cron job in this repository (no `vercel.json` or scheduled workflow exists).

### Resend

Verify your domain in Resend, create a sending-only API key for `RESEND_API_KEY`, and set `EMAIL_DOMAIN` to the bare domain. Outgoing mail sends from `Tokentrim <noreply@EMAIL_DOMAIN>` (`lib/email.ts`).

## Project structure

```text
app/          Routes (/, /calculator, /results/demo, /alerts, /report/[id], /r/[id], /demo/email, /api/*)
lib/          Engine (lib/engine/), env validation, Supabase client, budget, rate limits, email, LLM
data/         Model pricing catalog (data/pricing.ts) and task/quality tiers (data/tiers.ts)
components/   UI primitives, calculator wizard, results views, marketing sections, lead form
tests/        12 Vitest test suites (80 tests)
supabase/     Ordered SQL migrations (supabase/migrations/)
assets/       Bundled Inter TTF fonts for OpenGraph image rendering
```

## Abuse protection and cost safety

| Endpoint / guard | Limit | Window | User-visible behavior |
| :--- | :--- | :--- | :--- |
| `POST /api/intake` body size | 4,096 bytes | Per request | `413` JSON error |
| `POST /api/intake` per-IP (hour) | 5 requests | 3,600 s | `429` + `Retry-After: 3600`, manual fallback message |
| `POST /api/intake` per-IP (day) | 15 requests | 86,400 s | `429` + `Retry-After: 86400`, manual fallback message |
| `GET /api/intake/status` per-IP | 60 requests | 3,600 s | `429` + `Retry-After: 3600` |
| `POST /api/intake` daily LLM cap | `LLM_DAILY_BUDGET_USD` (`$2`) | UTC day (resets **00:00 UTC / 05:30 IST**) | `200` `daily_limit` fallback; Tab 1 disabled |
| `POST /api/report` body size | 16,384 bytes | Per request | `413` JSON error |
| `POST /api/report` per-IP | 20 requests | 3,600 s | `429` JSON error |
| `POST /api/lead` body size | 4,096 bytes | Per request | `413` JSON error |
| `POST /api/lead` honeypot (`website`) | Must be empty | Per request | Silent `200`, no write or send |
| `POST /api/lead` per-IP | 5 requests | 3,600 s | `429` + `Retry-After: 3600` |
| `POST /api/lead` email + report + kind | 1 send | 86,400 s | Generic `200`, no resend |
| `POST /api/lead` per-email | 3 sends | 86,400 s | Generic `200`, no resend |
| `POST /api/lead` global cap | `EMAIL_DAILY_CAP` (`80`) | 86,400 s | Saved `skipped`, generic `200` |

Rate-limit keys use SHA-256 hashes salted with `IP_HASH_SALT`. Worst-case LLM cost is reserved atomically in `llm_spend` before calling Gemini; unused cost is refunded on success (`lib/budget.ts`).

## Quality checks

- **Lighthouse (mobile):** [TODO: run on the deployed URL: Performance / Accessibility / Best Practices] (targets: 85 / 90 / 90).
- **Tests:** 80 tests passing across 12 files (`pnpm test`).
- **CI:** `.github/workflows/ci.yml` runs `pnpm install --frozen-lockfile`, `pnpm lint`, and `pnpm typecheck` on push to `main`. `pnpm test` is currently commented out in CI.

## Decisions

### Next.js with server-rendered share pages
I chose Next.js App Router with server-rendered `/r/[id]` and `/r/[id]/opengraph-image` routes instead of a static SPA. Static client-side routes do not emit per-report OpenGraph metadata for Slack, X, or Discord link previews. Having one app serve the calculator, API routes, and dynamic link previews kept deployment simple.

### `supabase-js` over HTTP without an ORM
I chose `@supabase/supabase-js` over HTTP with hand-written SQL migrations instead of a direct Postgres pool or an ORM. On Day 1 (`BUILD_LOG.md`), I hit serverless connection issues and fixed them by using the service key via `supabase-js`. Four tables and three RPCs did not justify ORM overhead, though it trades away generated DB types.

### Deterministic cost engine, LLM only for intake
I chose to keep all pricing lookups and savings math in pure TypeScript (`lib/engine/`) and use Gemini only to draft workload JSON (`app/api/intake/route.ts`), instead of letting an LLM estimate costs. LLMs hallucinate prices and arithmetic. Isolating AI to intake makes every report reproducible, testable with Vitest, and usable when AI is disabled.

### Worst-case budget reservation in Postgres
I chose atomic worst-case micro-USD reservation in `llm_spend` (`reserve_llm_budget`) with post-call refunds (`release_llm_budget`) instead of relying only on the provider's billing cap. Provider caps lag and do not stop bursts from hitting my quota in-flight. Reserving before `fetch` and failing closed on RPC errors caps daily spend even under concurrent requests. [CONFIRM]

### Honest "already efficient" state
I chose to flag workloads saving under `$1/mo` and under `5%` as `alreadyEfficient` (`lib/engine/index.ts`) instead of always presenting a savings headline. Inflating tiny savings erodes trust with engineers who know their stack. Showing an honest check result and offering price-drop alerts fits the tool's credibility better than a forced upsell. [CONFIRM]

## Known limitations

- Uses published standard list prices checked on `2026-12-16` only; negotiated rates and DeepSeek off-peak pricing are excluded (`data/pricing.ts`).
- Cache storage fees (such as hourly storage charges) are not modeled (`lib/engine/caching.ts`).
- Quality tiers (`data/tiers.ts`) and `ASSUMED_EASY_SPLIT` (`lib/engine/routing.ts`) are judgment-based heuristics, not live traffic measurements.
- `hit_rate_limit` uses fixed epoch buckets even though comments in `lib/ratelimit.ts` describe it as sliding-window.
- `lib/ratelimit.ts` fails open on RPC error (unlike `lib/email-guard.ts`, which fails closed).
- `app/api/health/route.ts` queries a `test` table that is not created by `supabase/migrations/`.

## Documentation index

| File | Description |
| :--- | :--- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System diagram, data flow, cost engine design, security, and scaling notes |
| [BUILD_LOG.md](BUILD_LOG.md) | Daily build log from 2026-12-16 to 2026-12-22 |
| [RETRO.md](RETRO.md) | Retrospective, hardest bugs, reversed decisions, and self-rating |
| [TESTS.md](TESTS.md) | Test plan and coverage notes for engine, lead capture, and intake |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Source URLs and rates for all 66 models (`PRICING_VERSION = "2026-12-16"`) |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Task × quality tier matrix and placement rationale |
| [PROMPTS.md](PROMPTS.md) | Intake system prompt, schema, and Gemini generation settings |
| [GTM.md](GTM.md) | Target users, trigger moments, and 30-day zero-budget launch plan |
| [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) | LTV, CAC, and running-cost assumptions |
| [LANDING_COPY.md](LANDING_COPY.md) | Headlines, CTAs, placeholder social proof, and FAQ copy |
| [METRICS.md](METRICS.md) | North star metric, input metrics, and SQL queries |
| [.github/workflows/ci.yml](.github/workflows/ci.yml) | GitHub Actions CI workflow (lint and typecheck on `main`) |

## License and credit

[TODO: add LICENSE]

Meterline is a fictional company created for this assignment.
