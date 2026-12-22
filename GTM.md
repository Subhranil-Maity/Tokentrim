# Go-To-Market Plan — Tokentrim

*Note: All channel targets and conversion figures below are planning assumptions, not measured results. There is no `CUSTOMER_CONVERSATIONS.md` in this repo yet.*

## Target User

**Primary persona:** Head of Engineering, Staff Engineer, or CTO at a 10–50 person Series A B2B SaaS company spending **$2,000 to $20,000/month** on OpenAI, Anthropic, or Google LLM APIs across 2–5 production endpoints (support chat, RAG, extraction, or code review).

**Second-ranked persona:** Founding Engineer or Tech Lead at a 3–10 person seed-stage product startup spending **$500 to $2,500/month** who builds quickly on flagship models and has not tuned caching, batching, or model choice yet.

## Trigger Moment

They act right after one of four events:
- A monthly OpenAI or Anthropic invoice jumps unexpectedly after a traffic spike or new feature launch.
- A provider releases a cheaper or faster model and leadership asks whether to migrate.
- A CFO, finance lead, or board member asks why gross margin dipped during a runway review.
- An engineering review flags slow or expensive endpoints before an annual renewal.

Searches they type: `"how to reduce openai api bill"`, `"llm cost calculator"`, `"claude sonnet vs haiku cost"`, `"prompt caching cost savings"`, `"batch api discount calculator"`, `"llm routing cost comparison"`.

## Where They Spend Time Online

- **Hacker News:** "Show HN" posts and pricing-update comment threads.
- **Reddit:** `r/LocalLLaMA`, `r/OpenAI`, `r/ClaudeAI`, `r/LLMDevs`, `r/SaaS` (check each subreddit's self-promotion rules before posting).
- **Discord / Slack communities:** Latent Space Discord, MLOps Community Slack, LangChain / LlamaIndex Discords (check community posting rules before sharing links).
- **Newsletters & X:** Pragmatic Engineer, Latent Space, Simon Willison's blog/newsletter, and X lists following LLM infra engineers.

## First 100 Users in 30 Days ($0 Paid Budget)

All traffic points to `/calculator`, using three shipped features: the **one-click example stack** (zero friction before typing), the **shareable `/r/[id]` report with OpenGraph card** (growth loop inside Slack/X/PRs), and **price-drop alert signups** (`price_alert` leads on `/alerts` and `< $50/mo` reports).

- **Week 1 (Target: 20 users):** Send 25 tailored DMs/emails to engineering leads spotted complaining about API bills on HN/X/Reddit. Include a pre-filled example stack link and ask for blunt feedback on the tier placements. Publish 1 concise X/LinkedIn post walking through a real-looking public `/r/[id]` card (labeled as sample data).
- **Week 2 (Target: +25 users = 45):** Post a "Show HN: Tokentrim – free LLM cost calculator without API keys" thread and link directly to the calculator with the sample stack visible. Reply to every comment honestly, including the limitations (list prices, assumed routing split).
- **Week 3 (Target: +30 users = 75):** Publish 2 comparison teardowns in `r/LLMDevs` and MLOps Community Slack (e.g., caching vs downgrading for RAG workloads), each linking to a shareable `/r/[id]` card. Follow up with users who signed up for price-drop alerts when `PRICING_VERSION` updates.
- **Week 4 (Target: +25 users = 100):** Run a small "Share your savings % (no raw prompts)" thread on X/Discord using the stripped `/r/[id]` OpenGraph preview. Invite anyone crossing the `$1,000/mo` savings threshold (`call` lead kind in `lib/lead-client.ts`) to a short review call.

## Meterline's Unfair Distribution Channel

**Anonymized gateway benchmark reports.** Once Meterline operates its routing gateway, it sees actual token ratios, cache hit rates, and easy/hard routing splits across customers—data a standalone calculator cannot obtain. Meterline can publish quarterly "LLM Spend Benchmarks by Task" and send existing gateway customers an automated monthly drift check linking straight to Tokentrim. A competitor without a live gateway only has list prices and guesswork.

## Good Week-1 Numbers (Assumptions)

| Metric | Target | Reasoning |
| :--- | :--- | :--- |
| Visits | 250 | 25 DMs + 1 social post + early community clicks |
| Reports created | 50 (20% of visits) | No sign-up, no API keys, and example stack lowers friction |
| Share rate | 15% (7–8 reports) | Teams paste `/r/[id]` OG cards into Slack to justify changes |
| Emails captured | 10 (20% of reports) | Combined `report`, `price_alert`, and `call` lead forms |
| Calls booked | 1–2 | Only reports with `>= $1,000/mo` savings prompt a call (`lib/lead-client.ts`) |
