# Landing Copy — Tokentrim

## Hero Headline Options (10 words or fewer)

1. **Chosen:** `Cut your LLM bill without guessing or sharing keys.` — **9 words**
2. `Find real LLM savings before your next invoice.` — **8 words**
3. `Stop overpaying for tokens across six LLM providers.` — **8 words**

## Hero Subheadline (25 words or fewer)

`Describe your workloads in plain English or fill a form. Get deterministic savings estimates across model choice, caching, batching, and routing.` — **22 words**

## CTAs

- **Primary CTA:** `Analyze my AI spend` (links to `/calculator`)
- **Secondary CTA:** `Try the example stack` (loads the built-in sample workload inside `/calculator`) or `See how it works` (scrolls to `#how-it-works`)

## Social Proof

**MOCKED SOCIAL PROOF (placeholder, not real)**

> "Placeholder quote: our engineering lead pasted our two main workloads and saw which endpoint was still on a legacy model." — *Role placeholder, Example Series A SaaS (fictional)*

> "Placeholder quote: no API keys needed, so I felt comfortable sharing the public summary link in Slack." — *Role placeholder, Example Developer Tools Co. (fictional)*

*Note: Replace this entire block with real user quotes once collected. Do not publish placeholder quotes or fabricated numbers.*

## FAQ

1. **Is my data stored?**
   When you finish a calculation, your workload parameters, calculated results, and pricing version are saved in Postgres so your shareable link works. If you submit an email, we store your email address, optional company, role, spend band, and lead type in a separate table. We never ask for API keys or production prompts. If you use the plain-English AI intake tab, your description text (up to 1,500 characters) is sent to Google Gemini to extract draft JSON parameters; do not paste secrets or customer data. For the MVP, the deployed Gemini key uses the free tier (where Google may use prompts to improve its models); production will move to a paid billing account. Public share pages (`/r/[id]` and `/report/[id]`) show model names, workload labels, tasks, quality tiers, and cost summaries—never email addresses, company names, or the lead form.

2. **How accurate is this?**
   Estimates use published standard list prices checked on **2026-12-16** (`PRICING_VERSION = "2026-12-16"`). The optimizer applies five sequential levers (downgrade, caching, batch, routing, and a flat 20% committed-use discount assumption) so savings are never double-counted. Token counts inferred by AI intake are marked with an `Estimated` badge until you edit them. Actual bills will differ because quality tiers involve judgment, complexity routing uses assumed easy/hard splits (`40%`–`75%` depending on task), cache storage fees and off-peak pricing are excluded, and the 20% committed discount is an illustrative assumption, not a formal quote.

3. **Is it free?**
   Yes. Running the calculator, saving a shareable report, and viewing your breakdown cost nothing. Tokentrim is built by Meterline, which offers committed-use capacity at a 20% discount for teams looking to reduce larger bills (`$1,000+/mo` savings). If your stack is already efficient or projected savings are under `$50/mo`, we tell you plainly and offer price-drop alerts instead.

4. **Do I need to sign up or connect API keys?**
   No account and no API keys are required. You can run an analysis in under two minutes using the plain-English intake tab or the manual form. Email is optional and only used if you ask us to send your report link, alert you on price drops, or request a call.

5. **Which models and providers are covered?**
   The pricing catalog (`data/pricing.ts`) covers **66 models across 6 providers**: OpenAI (24), Anthropic (21), Google (10), Groq (6), Mistral (3), and DeepSeek (2). Of those 66 models, 21 current models can be recommended as upgrades or downgrades, while 45 legacy models remain selectable so you can accurately model what you run today.
