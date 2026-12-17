# MODEL_TIERS.md

Quality tier placements per task type (`PRICING_VERSION = "2026-12-16"`). Only models marked `recommendable: true` in `data/models.ts` appear in recommendation tiers; legacy models remain selectable as baseline ("current") models in user workloads.

---

## Tier Matrix Overview

| Task | `frontier` | `good_enough` | `cheapest` |
| :--- | :--- | :--- | :--- |
| **`chat`** | `claude-sonnet-5-5`, `gemini-4-neon`, `gpt-6.2-sol` | `gemini-4-hydrogen`, `gpt-6.1-terra`, `gemini-3.8-flash` | `llama-3.1-8b-instant`, `gpt-6-luna`, `claude-haiku-5-5` |
| **`extraction`** | `gemini-4-neon`, `claude-sonnet-5-5`, `gpt-6.2-sol` | `gemini-3.8-flash`, `gpt-6.1-terra`, `mistral-small-latest` | `claude-haiku-5-5`, `gpt-6-luna`, `gemini-3.5-flash-lite` |
| **`summarisation`** | `gemini-4-neon`, `claude-sonnet-5-5`, `gpt-6.2-sol` | `gemini-4-hydrogen`, `mistral-large-latest`, `gemini-3.8-flash` | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite` |
| **`code`** | `claude-opus-5-5`, `gemini-4-carbon`, `gpt-6.3-astra` | `claude-sonnet-5-5`, `gemini-4-hydrogen`, `deepseek-v4-pro` | `deepseek-flash`, `gemini-3.8-flash`, `gpt-6.1-terra` |
| **`rag`** | `gemini-4-neon`, `claude-sonnet-5-5`, `gpt-6.2-sol` | `gemini-4-hydrogen`, `mistral-large-latest`, `gemini-3.8-flash` | `gpt-6-luna`, `claude-haiku-5-5`, `deepseek-flash` |
| **`agentic`** | `claude-fable-5-2`, `gemini-4-carbon`, `gpt-6.3-astra` | `claude-opus-5-5`, `gemini-4-hydrogen`, `deepseek-v4-pro` | `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `deepseek-flash` |

---

## Placements & Sources by Task

### 1. `chat` (General Conversational & Interactive Assistants)
* **`frontier`**
  * `claude-sonnet-5-5` ($2.00 / $10.00): Anthropic positions Sonnet 5.5 as "The best combination of speed and intelligence" — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gemini-4-neon` ($3.00 / $15.00): Google positions Gemini 4 Neon for "frontier-level intelligence with fast end-to-end task completion" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `gpt-6.2-sol` ($2.00 / $10.00): OpenAI mid-flagship GPT-6 tier — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
* **`good_enough`**
  * `gemini-4-hydrogen` ($1.50 / $7.50): Google positions Hydrogen for "speed and efficiency for everyday coding and agentic workflows" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `gpt-6.1-terra` ($1.00 / $5.00): OpenAI lower-mid GPT-6 tier — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  * `gemini-3.8-flash` ($0.75 / $3.75): High-speed Flash tier — https://aistudio.google.com/docs/pricing — checked 2026-12-16
* **`cheapest`**
  * `llama-3.1-8b-instant` ($0.05 / $0.08): Lowest per-token price in the catalog with Groq low-latency inference — https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ — checked 2026-12-16
  * `gpt-6-luna` ($0.10 / $0.50): Smallest GPT-6 model — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  * `claude-haiku-5-5` ($0.10 / $0.50): Anthropic latency-sensitive small model — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16

### 2. `extraction` (Structured JSON, Classification, Entity & Schema Parsing)
* **`frontier`**
  * `gemini-4-neon` ($3.00 / $15.00): Frontier accuracy with 1M context window for dense documents — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `claude-sonnet-5-5` ($2.00 / $10.00): High schema adherence at mid-flagship pricing — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gpt-6.2-sol` ($2.00 / $10.00): OpenAI mid-flagship tier — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
* **`good_enough`**
  * `gemini-3.8-flash` ($0.75 / $3.75): 1M context window at Flash pricing — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `gpt-6.1-terra` ($1.00 / $5.00): Balanced GPT-6 tier — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  * `mistral-small-latest` ($0.15 / $0.60): Efficient mid/small model for structured extraction — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
* **`cheapest`**
  * `claude-haiku-5-5` ($0.10 / $0.50): Anthropic explicitly positions Haiku 5.5 for "high-volume, latency-sensitive tasks such as classification, extraction, and routing" — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gpt-6-luna` ($0.10 / $0.50): Lowest-cost OpenAI GPT-6 model — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  * `gemini-3.5-flash-lite` ($0.30 / $2.50): Google explicitly positions Flash-Lite for "high-volume agentic tasks, translation, and simple data processing" — https://aistudio.google.com/docs/pricing — checked 2026-12-16

### 3. `summarisation` (Long-Document Synthesis, Condensation & Briefing)
* **`frontier`**
  * `gemini-4-neon` ($3.00 / $15.00): Unified 1M context window without a 272K surcharge — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `claude-sonnet-5-5` ($2.00 / $10.00): High-quality synthesis — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gpt-6.2-sol` ($2.00 / $10.00): Strong synthesis (note: long-context surcharge applies above 272K tokens) — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
* **`good_enough`**
  * `gemini-4-hydrogen` ($1.50 / $7.50): Unified 1M context window at $1.50 input — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `mistral-large-latest` ($0.70 / $2.10): 1M context window at low output cost — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
  * `gemini-3.8-flash` ($0.75 / $3.75): Unified 1M context window — https://aistudio.google.com/docs/pricing — checked 2026-12-16
* **`cheapest`**
  * `gpt-6-luna` ($0.10 / $0.50): Lowest-cost 1M-capable model under 272K tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  * `claude-haiku-5-5` ($0.10 / $0.50): Lowest-cost Anthropic model under 100K tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gemini-3.5-flash-lite` ($0.30 / $2.50): Flat 1M context rate with no 100K/272K step-up — https://aistudio.google.com/docs/pricing — checked 2026-12-16

### 4. `code` (Software Engineering, Generation, Refactoring & Debugging)
* **`frontier`**
  * `claude-opus-5-5` ($4.00 / $20.00): Anthropic explicitly positions Opus 5.5 for "long-running agentic coding and knowledge work" — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gemini-4-carbon` ($4.00 / $20.00): Google explicitly positions Carbon as "Our most capable reasoning model, built for complex software engineering" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `gpt-6.3-astra` ($8.00 / $40.00): OpenAI flagship model — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
* **`good_enough`**
  * `claude-sonnet-5-5` ($2.00 / $10.00): High coding accuracy at half of Opus 5.5 cost — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gemini-4-hydrogen` ($1.50 / $7.50): Google explicitly positions Hydrogen for "everyday coding and agentic workflows" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `deepseek-v4-pro` ($1.32 / $3.96): Thinking mode + 1M context + FIM/tool support — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
* **`cheapest`**
  * `deepseek-flash` ($0.30 / $1.20): Supports thinking mode, FIM completion, and 1M context at $0.30 input — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  * `gemini-3.8-flash` ($0.75 / $3.75): Google positions 3.8 Flash for "long-horizon software engineering" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `gpt-6.1-terra` ($1.00 / $5.00): Budget GPT-6 coding tier — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16

### 5. `rag` (Retrieval-Augmented Generation & Grounded Q&A)
* **`frontier`**
  * `gemini-4-neon` ($3.00 / $15.00; $0.15 cache read): 1M context + 95% cache read discount for repeated document prefixes — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `claude-sonnet-5-5` ($2.00 / $10.00; $0.10 cache read): Strong grounded faithfulness + 95% cache read discount — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gpt-6.2-sol` ($2.00 / $10.00; $0.10 cache read): 95% cache read discount — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
* **`good_enough`**
  * `gemini-4-hydrogen` ($1.50 / $7.50; $0.075 cache read): 1M context + implicit caching — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `mistral-large-latest` ($0.70 / $2.10; $0.07 cache read): 1M context + 90% cache read discount — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
  * `gemini-3.8-flash` ($0.75 / $3.75; $0.075 cache read): 1M context + 90% cache read discount — https://aistudio.google.com/docs/pricing — checked 2026-12-16
* **`cheapest`**
  * `gpt-6-luna` ($0.10 / $0.50; $0.01 cache read): $0.01/1M cache read rate — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  * `claude-haiku-5-5` ($0.10 / $0.50; $0.01 cache read): $0.01/1M cache read rate for prompts <= 100K tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `deepseek-flash` ($0.30 / $1.20; $0.006 cache hit): Lowest cache-hit price in the entire catalog ($0.006/1M peak, $0.003/1M off-peak) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16

### 6. `agentic` (Multi-Step Tool Use, Planning & Autonomous Execution)
* **`frontier`**
  * `claude-fable-5-2` ($8.00 / $40.00): Anthropic explicitly positions Fable 5.2 for "demanding reasoning and long-horizon agentic work" — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gemini-4-carbon` ($4.00 / $20.00): Google explicitly positions Carbon for "autonomous multi-step agents" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `gpt-6.3-astra` ($8.00 / $40.00): OpenAI top-tier reasoning model — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
* **`good_enough`**
  * `claude-opus-5-5` ($4.00 / $20.00): Positioned for "long-running agentic coding and knowledge work" at half of Fable 5.2 cost — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  * `gemini-4-hydrogen` ($1.50 / $7.50): Positioned for "everyday coding and agentic workflows" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `deepseek-v4-pro` ($1.32 / $3.96): Thinking mode + tool calling + 1M context — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
* **`cheapest`**
  * `gemini-3.8-flash` ($0.75 / $3.75): Google explicitly positions 3.8 Flash for "autonomous agents, and complex enterprise workflows" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `gemini-3.5-flash-lite` ($0.30 / $2.50): Explicitly positioned for "high-volume agentic tasks" — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  * `deepseek-flash` ($0.30 / $1.20): Supports thinking mode and tool calls at $0.30/$1.20 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16

---

## Notes on Editorial Judgment

1. **`frontier` does not always mean "most expensive model on the price sheet":**
   * For `chat`, `extraction`, `summarisation`, and `rag`, top-end reasoning models (`claude-fable-5-2` at $8/$40, `gpt-6.3-astra` at $8/$40, `gemini-4-carbon` at $4/$20) add heavy reasoning/thinking token overhead without proportional quality gains over `claude-sonnet-5-5` ($2/$10) or `gemini-4-neon` ($3/$15). Those top reasoning flagships are reserved for `code` and `agentic` `frontier` tiers.
2. **Groq models excluded from `rag` and `agentic` `cheapest` tiers:**
   * Groq (`llama-3.1-8b-instant`, `gpt-oss-120b`, `llama-3.3-70b-versatile`) offers the lowest uncached token rates, so `llama-3.1-8b-instant` leads `chat.cheapest`. However, Groq has no prompt caching (`cacheReadPer1M: null`), making `gpt-6-luna` ($0.01 cache read), `claude-haiku-5-5` ($0.01 cache read), and `deepseek-flash` ($0.006 cache hit) cheaper in real `rag` workloads where `cachedPrefixShare` is high.
3. **Long-context thresholds (`claude-haiku-5-5` at 100K, `gpt-6-*` at 272K):**
   * `claude-haiku-5-5` jumps 5× in price above 100K tokens ($0.10 → $0.50 input), and `gpt-6-*` doubles above 272K tokens. In `summarisation.cheapest`, `gemini-3.5-flash-lite` is included alongside `gpt-6-luna` and `claude-haiku-5-5` because it maintains flat pricing across its full 1M context window. Your recommendation engine should check `inputTokens > model.longContextThreshold` when ranking candidates for a specific workload line.
4. **OpenAI GPT-6 naming hierarchy inferred from pricing:**
   * OpenAI's pricing table lists `gpt-6.3-astra` ($8/$40), `gpt-6.2-sol` ($2/$10), `gpt-6.1-terra` ($1/$5), and `gpt-6-luna` ($0.10/$0.50) without marketing blurbs. Tier placements (`astra` = flagship, `sol` = upper-mid, `terra` = lower-mid, `luna` = small/nano) were inferred from their price ratios and version numbers.
5. **Legacy models excluded from recommendations:**
   * Older generations (`gpt-5.x`, `gpt-4.x`, `claude-4.x`, `claude-*-5` / `5.1`, `gemini-3.1-pro-preview`, `gemini-2.5-*`) are omitted from `MODEL_TIERS` even when cheaper (e.g., `gemini-2.5-flash-lite` at $0.10/$0.40) so the optimizer never recommends migrating onto deprecated or superseded model families.
