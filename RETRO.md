# Retrospective

## 1. The hardest bug you hit, and how you found it

Both the missing `service_role` grants (`25af1e4`) and the Next.js `cacheComponents` `runtime` export issue (`c9f6c92` / `08a607d`) were hard, but the missing `service_role` privilege grants in `supabase/migrations/20261218000000_grant_service_role.sql` (2026-12-19) were the hardest because it was a database permissions issue. On Day 1 (2026-12-16), `BUILD_LOG.md` notes a serverless Supabase connection problem where I switched to `supabase-js` with the service key. I first suspected it was still a connection issue, but the error from Supabase showed that `service_role` lacked required privileges, so switching to `supabase-js` alone did not fix it. I had to figure out which grants were missing when Supabase auto-grant is off (`usage` on schema `public`, table privileges on `reports`, `leads`, `rate_limits`, and `llm_spend`, and `execute` on `hit_rate_limit` and `reserve_llm_budget`) and explicitly add them in a new migration.

The second hard issue was Next.js `cacheComponents: true` (`next.config.ts`) breaking when API routes exported a `runtime` segment config. Commit `c9f6c92` (2026-12-20) removed the `runtime` export from `app/api/lead/route.ts`, and commit `08a607d` (2026-12-20) omitted it from `/api/intake` and `/api/intake/status`.

<!-- Alternative candidates from git history:
1. Commit `c9f6c92` (2026-12-20): Removing `export const runtime` from `app/api/lead/route.ts` for Next.js `cacheComponents` compatibility.
2. Commit `08a607d` (2026-12-20): `lib/llm.ts` diagnostic redaction (redacting `apiKey` from Gemini error bodies after non-OK HTTP responses).
-->

## 2. A decision you reversed during the week, and what changed your mind

The main reversal in git history is how Step 1 of the calculator works. On Day 3 (2026-12-18, commit `0f17de3`), I shipped a manual 5-step wizard starting with `SpendingStep` (`components/calculator/SpendingStep.tsx`). On Day 5 (2026-12-20, commit `08a607d`), I replaced `SpendingStep` inside `CalculatorWizard` (`components/calculator/CalculatorWizard.tsx`) with a two-tab intake: plain-English AI extraction (`AiIntakePanel`) plus a manual form tab, followed by `AiReviewScreen` before results. I changed course because the manual first step had too much friction and the assignment suggested adding an AI-assisted intake path.

In the same week, I also moved from fail-open to fail-closed rate limiting on lead capture. In commit `25af1e4` (2026-12-19), `lib/ratelimit.ts` returned `true` when `hit_rate_limit` errored. In commit `c9f6c92` (2026-12-20), I added `lib/email-guard.ts` with `hitRateLimitClosed`, returning `allowed: false` on RPC error so a database outage cannot send unlimited emails.

<!-- Alternative candidates from git history:
1. Commit `c9f6c92` (2026-12-20): Moving lead capture out of `app/report/[id]/page.tsx` into client-gated `ReportOwnerLeadPanel` so anonymous visitors never see the owner form.
2. Commit `25af1e4` (2026-12-19): Moving from client-only engine calculation on Day 3 (`0f17de3`) to server-side recomputation in `POST /api/report` so clients cannot tamper with saved totals.
-->

## 3. How your intake prompt evolved

Git history shows only one commit touching `lib/intake-prompt.ts` (`08a607d`, 2026-12-20), and I did not hit a broken live Gemini output during testing that forced a prompt rewrite. Instead, the prompt shipped with upfront guardrails: the `<description></description>` data boundary, explicit `0–1` decimal share rules, task-based token heuristics, the dynamically injected `MODELS` list, and three few-shot examples covering the main edge cases (`GPT-4-class` mapped to `model: null`, monthly vs per-night counts, and `inferredFields`). Edge cases such as percentage shares (`30` vs `0.3`), unknown model IDs, and prompt-injection payloads are covered in `tests/intake-normalize.test.ts` and `tests/intake-route.test.ts`.

<!-- Alternative candidates from git history:
1. `tests/intake-normalize.test.ts` covers percentage shares (30 vs 0.3), unknown model IDs, and prompt-injection payloads, though these were added in the same commit (`08a607d`) as `lib/intake-prompt.ts`.
2. `lib/intake-prompt.ts` includes 3 few-shot examples (support bot + nightly ticket tagging, internal RAG assistant, nightly PR code review) that reflect the edge cases designed for upfront.
-->

## 4. How you used AI coding tools

- **Tools / models used:** Free Gemini and Claude AI.
- **What I used them for:** UI work, code scaffolding, and debugging.
- **What I did NOT trust them with:** API keys, security boundaries, final cost math, and researching pricing numbers from official provider docs.
- **One time they were wrong and I caught it:** During OpenGraph image generation (`app/r/[id]/opengraph-image.tsx`), the generated code kept producing wrong output when I tested it, so I had to step in and fix it manually.

## 5. Self-rating (1 to 10)

| Area | Score | Reasoning | Factual Evidence from Repo |
| :--- | :--- | :--- | :--- |
| Discipline | `8` | Worked on it every day except one day missed for exams. | 8 commits across 5 distinct days (`2026-12-16` to `2026-12-20`); `BUILD_LOG.md` had missed days filled retroactively from git history; `pnpm test` is still commented out in `.github/workflows/ci.yml`. |
| Code quality | `8` | Code was clean and readable, but could have been more modular. | 80 Vitest tests across 12 files, strict Zod validation on inputs/outputs, pure deterministic engine modules (`lib/engine/*.ts`); minor gaps remain (`lib/ratelimit.ts` fails open, `app/api/report/route.ts` logs `supabaseKeyPrefix`). |
| Design sense | `10` | Design was intuitive and user-friendly, with clear navigation and visual hierarchy. | Complete shadcn/ui design system with landing page, two-tab AI intake + review screen with `"Estimated"` badges, Recharts breakdown, and custom 1200x630 OpenGraph image (`app/r/[id]/opengraph-image.tsx`). |
| Problem-solving | `9` | Able to identify and fix issues quickly, though I could have been more proactive in anticipating problems. | Atomic micro-USD budget reservation/refund (`reserve_llm_budget` / `release_llm_budget`), `service_role` migration fix, and `cacheComponents` route compatibility handled cleanly. |
| Product thinking | `7` | Good product thinking overall, though it could have been more focused on user needs and business goals. | Zero-API-key UX, `"already efficient"` honesty rule (< $1 and < 5%), owner-only lead panel, and three lead kinds (`price_alert`, `report`, `call`) tied to savings thresholds. |
