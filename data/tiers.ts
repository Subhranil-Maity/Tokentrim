import type { Quality, Task } from "@/lib/validation";
import { getModel } from "@/data/pricing";

/**
 * Ordered list of recommendable model IDs for each (Task, Quality) pair.
 * First item = primary recommendation; remaining items = fallbacks / alternatives
 * (e.g., if the user wants to stay on their current provider or needs a larger context window).
 */
export const MODEL_TIERS: Record<Task, Record<Quality, readonly string[]>> = {
  chat: {
    frontier: [
      "claude-sonnet-5-5", // Best combination of speed & intelligence ($2 / $10)
      "gemini-4-neon", // Frontier intelligence + fast end-to-end completion ($3 / $15)
      "gpt-6.2-sol", // Mid-tier GPT-6 speed/quality balance ($2 / $10)
    ],
    good_enough: [
      "gemini-4-hydrogen", // Everyday speed & efficiency ($1.50 / $7.50)
      "gpt-6.1-terra", // Low-cost GPT-6 ($1 / $5)
      "gemini-3.8-flash", // Fast conversational Flash ($0.75 / $3.75)
    ],
    cheapest: [
      "llama-3.1-8b-instant", // Ultra-low latency & lowest token cost ($0.05 / $0.08)
      "gpt-6-luna", // Smallest GPT-6 ($0.10 / $0.50)
      "claude-haiku-5-5", // Low-latency Anthropic small tier ($0.10 / $0.50)
    ],
  },

  extraction: {
    frontier: [
      "gemini-4-neon", // High accuracy + 1M context for large document extraction ($3 / $15)
      "claude-sonnet-5-5", // Strong structured output adherence ($2 / $10)
      "gpt-6.2-sol", // Reliable schema extraction ($2 / $10)
    ],
    good_enough: [
      "gemini-3.8-flash", // 1M context + low cost for batch/document extraction ($0.75 / $3.75)
      "gpt-6.1-terra", // Solid mid-tier extraction ($1 / $5)
      "mistral-small-latest", // Cost-efficient structured extraction ($0.15 / $0.60)
    ],
    cheapest: [
      "claude-haiku-5-5", // Explicitly positioned for classification & extraction ($0.10 / $0.50)
      "gpt-6-luna", // High-volume extraction at $0.10 / $0.50
      "gemini-3.5-flash-lite", // Optimized for high-volume simple data processing ($0.30 / $2.50)
    ],
  },

  summarisation: {
    frontier: [
      "gemini-4-neon", // 1M context + frontier synthesis ($3 / $15)
      "claude-sonnet-5-5", // High-nuance synthesis ($2 / $10)
      "gpt-6.2-sol", // 1M context up to 272K base tier ($2 / $10)
    ],
    good_enough: [
      "gemini-4-hydrogen", // 1M context + strong reasoning ($1.50 / $7.50)
      "mistral-large-latest", // 1M context at $0.70 / $2.10
      "gemini-3.8-flash", // 1M context at $0.75 / $3.75
    ],
    cheapest: [
      "gpt-6-luna", // 1M context (base <272K) at $0.10 / $0.50
      "claude-haiku-5-5", // Best under 100K tokens ($0.10 / $0.50)
      "gemini-3.5-flash-lite", // 1M context without 100K/272K surcharge ($0.30 / $2.50)
    ],
  },

  code: {
    frontier: [
      "claude-opus-5-5", // Built for long-running agentic coding ($4 / $20)
      "gemini-4-carbon", // Built for complex software engineering ($4 / $20)
      "gpt-6.3-astra", // OpenAI flagship reasoning/coding ($8 / $40)
    ],
    good_enough: [
      "claude-sonnet-5-5", // Fast, strong everyday coding ($2 / $10)
      "gemini-4-hydrogen", // Positioned for everyday coding workflows ($1.50 / $7.50)
      "deepseek-v4-pro", // Strong coding & reasoning at $1.32 / $3.96
    ],
    cheapest: [
      "deepseek-flash", // Best coding capability in sub-$1 tier ($0.30 / $1.20)
      "gemini-3.8-flash", // Strong long-horizon SWE Flash ($0.75 / $3.75)
      "gpt-6.1-terra", // Budget GPT-6 coding ($1 / $5)
    ],
  },

  rag: {
    frontier: [
      "gemini-4-neon", // 1M context + high factual accuracy ($3 / $15)
      "claude-sonnet-5-5", // Strong grounded synthesis ($2 / $10)
      "gpt-6.2-sol", // 1M context ($2 / $10)
    ],
    good_enough: [
      "gemini-4-hydrogen", // 1M context + $0.075 cache reads ($1.50 / $7.50)
      "mistral-large-latest", // 1M context + $0.07 cache reads ($0.70 / $2.10)
      "gemini-3.8-flash", // 1M context + $0.075 cache reads ($0.75 / $3.75)
    ],
    cheapest: [
      "gpt-6-luna", // $0.01/1M cache reads + $0.10/$0.50 base
      "claude-haiku-5-5", // $0.01/1M cache reads for <100K context ($0.10 / $0.50)
      "deepseek-flash", // $0.006/1M cache hits + 1M context ($0.30 / $1.20)
    ],
  },

  agentic: {
    frontier: [
      "claude-fable-5-2", // Built for demanding reasoning & long-horizon agentic work ($8 / $40)
      "gemini-4-carbon", // Built for autonomous multi-step agents ($4 / $20)
      "gpt-6.3-astra", // OpenAI flagship reasoning ($8 / $40)
    ],
    good_enough: [
      "claude-opus-5-5", // Long-running agentic coding & knowledge work ($4 / $20)
      "gemini-4-hydrogen", // Explicitly positioned for agentic workflows ($1.50 / $7.50)
      "deepseek-v4-pro", // Thinking mode + 1M context ($1.32 / $3.96)
    ],
    cheapest: [
      "gemini-3.8-flash", // Explicitly positioned for autonomous agents ($0.75 / $3.75)
      "gemini-3.5-flash-lite", // Optimized for high-volume agentic tasks ($0.30 / $2.50)
      "deepseek-flash", // Thinking mode + low cost ($0.30 / $1.20)
    ],
  },
};

export const getTierModels = (task: Task, quality: Quality): readonly string[] =>
  MODEL_TIERS[task][quality];

export const getPrimaryModelId = (task: Task, quality: Quality): string =>
  MODEL_TIERS[task][quality][0];

// Compile-time / runtime sanity helper for tests
export const validateTierRegistry = (): void => {
  for (const [task, qualities] of Object.entries(MODEL_TIERS)) {
    for (const [quality, ids] of Object.entries(qualities)) {
      if (ids.length === 0) {
        throw new Error(`Empty tier list for ${task}.${quality}`);
      }
      for (const id of ids) {
        const model = getModel(id);
        if (!model) {
          throw new Error(`Unknown model id "${id}" in ${task}.${quality}`);
        }
        if (!model.recommendable) {
          throw new Error(
            `Non-recommendable legacy model "${id}" used in ${task}.${quality}`,
          );
        }
      }
    }
  }
};
