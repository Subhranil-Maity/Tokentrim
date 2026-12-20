# Architecture — AI-Assisted Intake

This document describes the intake data flow, cost and latency guardrails, budget reset behavior, and fallback design for Tokentrim's Step 1 calculator intake.

## Data Flow

```mermaid
flowchart LR
  U[User in /calculator] -->|GET /api/intake/status| ST[Status Route]
  ST -->|read env + llm_spend| B1[getAiStatus]
  U -->|Tab 1: Plain English| IN[POST /api/intake]
  IN --> V1[4 KB cap + IntakeInput Zod]
  V1 --> KS[AI_ENABLED + Config check]
  KS --> RL[hit_rate_limit: 5/hr & 15/day per IP]
  RL --> RB[reserve_llm_budget atomic RPC]
  RB --> LLM[Gemini generateContent fetch]
  LLM --> N[JSON.parse + normalizeIntakeOutput]
  N --> REF[release_llm_budget refund unused]
  N --> REV[Review Screen: Edit + Estimated badges]
  REV -->|Confirm| ENG[Deterministic Cost Engine]
  KS -. fallback .-> MAN[Tab 2: Manual Form]
  RL -. 429 fallback .-> MAN
  RB -. daily_limit / budget_error .-> MAN
  LLM -. timeout / error / blocked / empty .-> MAN
  N -. invalid_output .-> MAN
```

## Cost and Latency Bounds

- **Input size:** Request body capped at `4 KB` (`413` above limit); description text trimmed and bounded to `10–1500` characters (`400` otherwise).
- **Output token cap:** `LLM_MAX_OUTPUT_TOKENS` (default `800`).
- **Timeout & retries:** `LLM_TIMEOUT_MS` (default `8000` ms) via `AbortController`. Zero retries—failures immediately fall back to the manual tab.
- **Per-IP rate limits:** Enforced via Postgres RPC `hit_rate_limit` using salted SHA-256 hashes (`lib/ip.ts`, preferring `x-real-ip` and `x-vercel-forwarded-for`):
  - `intake:ip:hour:<hash>`: `5` requests per `3600` seconds.
  - `intake:ip:day:<hash>`: `15` requests per `86400` seconds.
  - `intake:status:hour:<hash>`: `60` requests per `3600` seconds (response cached `private, max-age=30`).
- **Daily budget cap:** `LLM_DAILY_BUDGET_USD` (default `$2`, below the `$5/day` hard assignment limit). Computed in micro-USD using the paid list prices (`LLM_INPUT_PRICE_PER_1M`, `LLM_OUTPUT_PRICE_PER_1M`) even when running on a free tier.
- **Kill switch:** `AI_ENABLED="false"` or missing `LLM_API_KEY` / `LLM_MODEL` / pricing vars immediately disables AI intake and returns `{ fallback: "manual", reason: "ai_disabled" }`.

## Budget Reservation & Reconciliation

1. Before calling Gemini, `reserveBudget()` estimates worst-case cost:
   - `inputTokens = ceil((systemPrompt.length + userText.length) / 3)` (deliberately pessimistic)
   - `outputTokens = LLM_MAX_OUTPUT_TOKENS`
   - `costMicro = ceil(inputTokens * inputPricePer1M + outputTokens * outputPricePer1M)`
2. It calls `reserve_llm_budget(p_cost, p_cap)` atomically in Postgres. If the RPC returns `false`, the provider is never called and the route returns `daily_limit`. If the RPC errors, it fails **closed** (`budget_error`).
3. After a successful call with `usageMetadata`, `release_llm_budget(p_amount)` refunds `reservedMicro - actualMicro` (clamped so `micro_usd` never drops below `0`).
4. **Day boundary (UTC reset):** Both `reserve_llm_budget` and `release_llm_budget` use Postgres `current_date` (UTC). The daily cap therefore resets at **00:00 UTC (05:30 IST)**.

## What Happens When the Cap Is Hit

- `GET /api/intake/status` returns `{ available: false, reason: "daily_limit" }` (never returning spend amounts or the cap).
- The UI defaults to Tab 2 ("Fill in manually") and disables Tab 1 with `"AI intake is paused today. Use the manual form."`.
- Any direct `POST /api/intake` returns HTTP `200` with `{ fallback: "manual", reason: "daily_limit", message: "AI intake is paused for today. Please use the manual form." }`.
- The calculator remains 100% functional end-to-end on the manual path.

## Privacy & Logging

- `LLM_API_KEY` is sent only in the `x-goog-api-key` HTTP header (never in the URL, never `NEXT_PUBLIC_`).
- Server logs record only reason codes, HTTP status codes, and latency (`latencyMs`)—never user descriptions, provider error bodies, or API keys.
