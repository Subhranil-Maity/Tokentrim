# PRICING_SOURCES.md

Every price in the engine (`PRICING_VERSION = "2026-12-16"`), with the official source URL and verification date. All rates are in USD per 1M tokens for the standard API tier.

## OpenAI
- `gpt-6.3-astra`: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  - Prompt caching: 30m write $10.00 (12h write $20.00) / read $0.40 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  - Long context (>272K tokens): input $16.00 / output $60.00 / cached read $0.80 / 30m write $20.00 (12h write $40.00) per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-6.2-sol`: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  - Prompt caching: 30m write $2.50 (12h write $5.00) / read $0.10 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  - Long context (>272K tokens): input $4.00 / output $15.00 / cached read $0.20 / 30m write $5.00 (12h write $10.00) per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-6.1-terra`: input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  - Prompt caching: 30m write $1.25 (12h write $2.50) / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  - Long context (>272K tokens): input $2.00 / output $7.50 / cached read $0.10 / 30m write $2.50 (12h write $5.00) per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-6-luna`: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  - Prompt caching: 30m write $0.125 (12h write $0.25) / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
  - Long context (>272K tokens): input $0.20 / output $0.75 / cached read $0.02 / 30m write $0.25 (12h write $0.50) per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-6.2-astra` (legacy): input $8.00 / output $40.00 / cached read $0.40 / 30m write $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-6-astra` (legacy): input $10.00 / output $50.00 / cached read $1.00 / 30m write $12.50 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-6.1-sol` (legacy): input $2.00 / output $10.00 / cached read $0.10 / 30m write $2.50 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-6-sol` (legacy): input $2.00 / output $10.00 / cached read $0.20 / 30m write $2.50 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.6-sol` (legacy): input $5.00 / output $30.00 / cached read $0.50 / 30m write $6.25 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.6-terra` (legacy): input $2.00 / output $12.00 / cached read $0.20 / 30m write $2.50 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.6-luna` (legacy): input $0.20 / output $1.20 / cached read $0.02 / 30m write $0.25 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.5` (legacy): input $5.00 / output $30.00 / cached read $0.50 per 1M tokens (long context >272K: $10.00 / $45.00 / $1.00) — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.5-pro` (legacy): input $30.00 / output $180.00 per 1M tokens (long context >272K: $60.00 / $270.00) — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.4` (legacy): input $2.50 / output $15.00 / cached read $0.25 per 1M tokens (long context >272K: $5.00 / $22.50 / $0.50) — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.4-pro` (legacy): input $30.00 / output $180.00 per 1M tokens (long context >272K: $60.00 / $270.00) — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.4-mini` (legacy): input $0.75 / output $4.50 / cached read $0.075 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.4-nano` (legacy): input $0.20 / output $1.25 / cached read $0.02 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.2` (legacy): input $1.75 / output $14.00 / cached read $0.175 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.2-pro` (legacy): input $21.00 / output $168.00 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-5.1` (legacy): input $1.25 / output $10.00 / cached read $0.125 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-4.1` (legacy): input $2.00 / output $8.00 / cached read $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-4.1-mini` (legacy): input $0.40 / output $1.60 / cached read $0.10 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-4o` (legacy): input $2.50 / output $10.00 / cached read $1.25 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16
- `gpt-4o-mini` (legacy): input $0.15 / output $0.60 / cached read $0.075 per 1M tokens — https://developers.openai.com/api/docs/pricing?latest-pricing=standard — checked 2026-12-16

## Anthropic
- `claude-fable-5-2`: input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: 5m write $10.00 (1h write $16.00) / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: 5m write $5.00 (1h write $8.00) / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: 5m write $2.50 (1h write $4.00) / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-haiku-5-5`: input $0.10 / output $0.50 per 1M tokens (prompts <= 100K tokens) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: 5m write $0.125 (1h write $0.20) / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Long context (>100K tokens): input $0.50 / output $2.50 / 5m write $0.625 (1h write $1.00) / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-mythos-5-2` (legacy): input $8.00 / output $40.00 / 5m write $10.00 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-fable-5-1` (legacy): input $10.00 / output $50.00 / 5m write $12.50 / read $0.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-mythos-5-1` (legacy): input $10.00 / output $50.00 / 5m write $12.50 / read $0.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-fable-5` (legacy): input $10.00 / output $50.00 / 5m write $12.50 / read $1.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-mythos-5` (legacy): input $10.00 / output $50.00 / 5m write $12.50 / read $1.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-opus-5` / `4.8` / `4.7` / `4.6` / `4.5` (legacy): input $5.00 / output $25.00 / 5m write $6.25 / read $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-opus-4-1` / `4` (legacy): input $15.00 / output $75.00 / 5m write $18.75 / read $1.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-sonnet-5` (legacy): input $2.00 / output $10.00 / 5m write $2.50 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-sonnet-4-6` / `4.5` / `4` (legacy): input $3.00 / output $15.00 / 5m write $3.75 / read $0.30 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-haiku-4-5` (legacy): input $1.00 / output $5.00 / 5m write $1.25 / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16

## Google
- `gemini-4-carbon`: input $4.00 / output $20.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: write $0.00 (implicit caching only until Jan 12, 2027) / read $0.20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API (50% discount): input $2.00 / output $10.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-4-neon`: input $3.00 / output $15.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: write $0.00 (implicit caching only until Jan 12, 2027) / read $0.15 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API (50% discount): input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-4-hydrogen`: input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: write $0.00 (implicit caching only until Jan 12, 2027) / read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API (50% discount): input $0.75 / output $3.75 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-3.8-flash`: input $0.75 / output $3.75 per 1M tokens (through Dec 31, 2026; $1.50 / $7.50 starting Jan 1, 2027) — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: read $0.075 per 1M tokens + $0.50 / 1M tokens per hour storage — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API (50% discount): input $0.375 / output $1.875 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-3.5-flash-lite`: input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: read $0.03 per 1M tokens + $1.00 / 1M tokens per hour storage — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API (50% discount): input $0.15 / output $1.25 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-3.6-flash` (legacy): input $0.75 / output $3.75 / cached read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-3.1-pro-preview` (legacy): input $2.00 / output $12.00 / cached read $0.20 per 1M tokens (prompts <= 200K; >200K: $4.00 / $18.00 / $0.40) — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-3.1-flash-lite` (legacy): input $0.25 / output $1.50 / cached read $0.025 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-3-flash-preview` (legacy): input $0.50 / output $3.00 / cached read $0.05 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-2.5-flash-lite` (legacy): input $0.10 / output $0.40 / cached read $0.01 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16

## DeepSeek
- `deepseek-v4-pro` (`DeepSeek-V4-Pro-0813`): input $1.32 / output $3.96 per 1M tokens (standard peak; off-peak: $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Prompt caching: write $0.00 / read $0.044 per 1M tokens (standard peak; off-peak: $0.022) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
- `deepseek-flash` (`DeepSeek-V4.1-Flash-1214`): input $0.30 / output $1.20 per 1M tokens (standard peak; off-peak: $0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Prompt caching: write $0.00 / read $0.006 per 1M tokens (standard peak; off-peak: $0.003) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16

## Groq (`groq-llama`)
- `llama-3.3-70b-versatile`: input $0.59 / output $0.79 per 1M tokens — https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ — checked 2026-12-16
  - Prompt caching: not supported (none) — https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ — checked 2026-12-16
- `gpt-oss-120b`: input $0.15 / output $0.60 per 1M tokens — https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ — checked 2026-12-16
- `llama-3.1-8b-instant`: input $0.05 / output $0.08 per 1M tokens — https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ — checked 2026-12-16
- `qwen-3.6-27b` (legacy): input $0.60 / output $3.00 per 1M tokens — https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ — checked 2026-12-16
- `gpt-oss-20b` (legacy): input $0.075 / output $0.30 per 1M tokens — https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ — checked 2026-12-16
- `gpt-oss-safeguard-20b` (legacy): input $0.075 / output $0.30 per 1M tokens — https://www.spheron.network/blog/groq-api-pricing-2026-cost-per-token-vs-gpu-rental/ — checked 2026-12-16

## Mistral
- `mistral-large-latest` (`Mistral Large 4`): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
  - Prompt caching: write $0.00 / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- `mistral-small-latest` (`Mistral Small 4`): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
  - Prompt caching: write $0.00 / read $0.015 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- `ministral-8b-latest` (`Ministral 3 8B`): input $0.15 / output $0.15 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
  - Prompt caching: not supported (none) — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
