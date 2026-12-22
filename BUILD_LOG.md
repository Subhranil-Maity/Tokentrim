## Day 1 — 2026-12-16
**Hours worked:** 3
**Shipped today:** Scaffolded Next.js + TypeScript + Tailwind, deployed an empty app to Vercel, ran the Supabase migration, added CI (lint, type-check, test)
**Learned:**  Vercel env vars need a redeploy to take effect.
**Stuck on:** Supabase connection from a serverless route (fixed by using the service key via supabase-js).
**Tomorrow:** Collect prices from official pages, build the pricing data file

## Day 2 — 2026-12-17
> History Contains `0` hrs forgot to update
**Hours worked:** 3
**Shipped today:** Added pricing and model-tier datasets (`data/pricing.ts`, `data/tiers.ts`), sequential token cost optimization engine (downgrade, caching, batch, routing, committed) with top-3 model options per line, already-efficient detection, and lever-level savings, exported inferred TS types from Zod schemas, set up Vitest (`pnpm test`) with engine unit tests, and added `MODEL_TIERS.md`, `PRICING_SOURCES.md`, and `TESTS.md`
**Learned:** 
**Stuck on:** 
**Tomorrow:** Build the frontend UI and wire it to the deterministic optimization engine

## DAY 3 - 2026-12-18
**Hours worked:** 4
**Shipped today:**  frontend UI only with deterministic engine integration (no backend integration with shadcn/ui 
**Learned:** 
**Stuck on:** 
**Tomorrow:** Wire things up with Backend

## Day 4 — 2026-12-19
**Hours worked:** 4
**Shipped today:** Wired Supabase persistence, rate limiting, and API routes — added `POST /api/report` (server-side engine recomputation, 10-char nanoid, `reports` insert), `POST /api/lead` (`leads`/price alert persistence with optional `reportId`), hashed-IP rate limiting via `hit_rate_limit` RPC (`lib/ip.ts`, `lib/ratelimit.ts`), connected `/calculator`, `/report/[id]`, and `/alerts` to live Supabase endpoints, clarified per-request token input helper text with monthly million totals, and added `service_role` privilege grants migration (`20261218000000_grant_service_role.sql`)
**Learned:** 
**Stuck on:** 
**Tomorrow:** Add shareable report link previews, lead capture email delivery, and AI-assisted intake

## Day 5 — 2026-12-20
**Hours worked:** 4
**Shipped today:**
- **Shareable report link previews & OpenGraph image:** Added public `/r/[id]` share page and dynamic `opengraph-image.tsx` with bundled Inter fonts, formatting helpers (`lib/format.ts`), report loader (`lib/report.ts`), and Vitest coverage (`tests/format.test.ts`, `tests/report.test.ts`)
- **Lead capture & transactional email:** Integrated Resend with lazy Zod env validation, HTML/text email templates (`lib/email-templates.ts`), `lib/email.ts` sender (Idempotency-Key, 8s timeout, optional call-lead owner notification), fail-closed rate limits (`lib/email-guard.ts`), hardened `POST /api/lead` and `POST /api/report` (`Cache-Control: no-store`, 20 req/hr limit), `20261220000000_lead_email.sql` migration, `DEMO_ENABLED`-gated `/demo/email` previews, `ShareLinkButton`, updated `LeadForm` & `ReportOwnerLeadPanel`, and Vitest suites
- **AI-assisted two-tab intake with budget guardrails:** Replaced step 1 in `CalculatorWizard` with two-tab intake (`AiIntakePanel` + manual tab) and `AiReviewScreen` with `Estimated` badges, added `lib/budget.ts` (atomic `reserve_llm_budget` / `release_llm_budget` RPCs + `20261221000000_release_llm_budget.sql` migration), `lib/llm.ts` (Gemini `generateContent` via plain fetch with JSON schema and redacted errors), `POST /api/intake` and `GET /api/intake/status`, `PROMPTS.md`, `ARCHITECTURE.md`, and Vitest suites (`intake-normalize`, `intake-budget`, `intake-route`, `intake-state`)
**Learned:** Omitting the `runtime` route segment export is required for Next.js `cacheComponents` compatibility on API routes (`/api/lead`, `/api/intake`, `/api/intake/status`).
**Stuck on:** 
**Tomorrow:**

## Day 6 — 2026-12-22
**Hours worked:** 3
**Shipped today:** Adding finishing touches and writing documents
**Learned:** 
**Stuck on:** 
**Tomorrow:**
