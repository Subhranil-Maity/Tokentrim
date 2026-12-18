import type { LeverName, WorkloadOptimizationReport } from "@/lib/engine";
import { optimizeWorkload } from "@/lib/engine";
import type { Provider, Quality, Task, Workload } from "@/lib/validation";

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  "groq-llama": "Groq (Llama / OSS)",
};

export const TASK_LABELS: Record<Task, string> = {
  chat: "Conversational Chat",
  extraction: "Structured Extraction",
  summarisation: "Summarisation",
  code: "Code Generation & Review",
  rag: "RAG / Grounded Q&A",
  agentic: "Agentic Workflows",
};

export const TASK_DESCRIPTIONS: Record<Task, string> = {
  chat: "Customer support, assistants, and interactive dialogue",
  extraction: "JSON parsing, classification, and entity extraction",
  summarisation: "Long-document digests, meeting notes, and synthesis",
  code: "IDE completion, refactoring, and repository tasks",
  rag: "Retrieval-augmented answers over internal knowledge bases",
  agentic: "Multi-step tool calling, planning, and autonomous loops",
};

export const QUALITY_LABELS: Record<Quality, string> = {
  frontier: "Frontier",
  good_enough: "Balanced (Good Enough)",
  cheapest: "Cost-First (Cheapest)",
};

export const QUALITY_DESCRIPTIONS: Record<Quality, string> = {
  frontier: "Top reasoning capability; switches only to peer frontier models",
  good_enough: "Strong everyday quality with significant unit-cost reduction",
  cheapest: "Lowest-cost qualifying model that fits your context window",
};

export const LEVER_LABELS: Record<LeverName, string> = {
  downgrade: "Model Right-Sizing",
  caching: "Prefix Caching",
  batch: "Batch API",
  routing: "Complexity Routing",
  committed: "Committed-Use (20%)",
};

export const CALCULATOR_STORAGE_KEY = "meterline:last-analysis";

export type StoredAnalysis = {
  id: string;
  createdAt: string;
  title: string;
  spendReference?: string;
  workload: Workload;
  report: WorkloadOptimizationReport;
};

export type DemoScenarioKey = "high" | "moderate" | "low";

export const DEMO_WORKLOADS: Record<
  DemoScenarioKey,
  {
    id: string;
    title: string;
    subtitle: string;
    workload: Workload;
  }
> = {
  high: {
    id: "demo-high-2026",
    title: "Production AI Stack — Multi-Workload Audit",
    subtitle: "High-opportunity stack running flagship models for routine tasks",
    workload: {
      lines: [
        {
          label: "Support Triage & Chat",
          provider: "openai",
          model: "gpt-6.3-astra",
          requestsPerMonth: 280_000,
          inputTokens: 1_800,
          outputTokens: 320,
          task: "chat",
          quality: "good_enough",
          cachedPrefixShare: 0.55,
          batchableShare: 0.0,
        },
        {
          label: "Invoice & PDF Extraction",
          provider: "anthropic",
          model: "claude-opus-5-5",
          requestsPerMonth: 160_000,
          inputTokens: 3_200,
          outputTokens: 450,
          task: "extraction",
          quality: "good_enough",
          cachedPrefixShare: 0.4,
          batchableShare: 0.65,
        },
        {
          label: "Internal Docs RAG",
          provider: "openai",
          model: "gpt-6.2-sol",
          requestsPerMonth: 210_000,
          inputTokens: 4_500,
          outputTokens: 380,
          task: "rag",
          quality: "good_enough",
          cachedPrefixShare: 0.7,
          batchableShare: 0.0,
        },
        {
          label: "PR Review Assistant",
          provider: "anthropic",
          model: "claude-fable-5-2",
          requestsPerMonth: 28_000,
          inputTokens: 6_000,
          outputTokens: 900,
          task: "code",
          quality: "frontier",
          cachedPrefixShare: 0.5,
          batchableShare: 0.2,
        },
      ],
    },
  },
  moderate: {
    id: "demo-mod-2026",
    title: "Growth SaaS — Mid-Scale AI Stack",
    subtitle: "Moderate savings available via caching, routing, and right-sizing",
    workload: {
      lines: [
        {
          label: "Document Summarisation",
          provider: "google",
          model: "gemini-4-neon",
          requestsPerMonth: 45_000,
          inputTokens: 3_500,
          outputTokens: 420,
          task: "summarisation",
          quality: "good_enough",
          cachedPrefixShare: 0.35,
          batchableShare: 0.4,
        },
        {
          label: "Knowledge Base Q&A",
          provider: "openai",
          model: "gpt-6.1-terra",
          requestsPerMonth: 90_000,
          inputTokens: 2_200,
          outputTokens: 260,
          task: "rag",
          quality: "good_enough",
          cachedPrefixShare: 0.6,
          batchableShare: 0.0,
        },
      ],
    },
  },
  low: {
    id: "demo-lean-2026",
    title: "Lean Inference Stack — Already Optimized",
    subtitle: "Running small-tier models with minimal additional savings",
    workload: {
      lines: [
        {
          label: "Fast Classification Pipeline",
          provider: "groq-llama",
          model: "llama-3.1-8b-instant",
          requestsPerMonth: 350_000,
          inputTokens: 450,
          outputTokens: 60,
          task: "extraction",
          quality: "cheapest",
          cachedPrefixShare: 0.0,
          batchableShare: 0.0,
        },
        {
          label: "Low-Cost Support Bot",
          provider: "openai",
          model: "gpt-6-luna",
          requestsPerMonth: 80_000,
          inputTokens: 600,
          outputTokens: 150,
          task: "chat",
          quality: "cheapest",
          cachedPrefixShare: 0.2,
          batchableShare: 0.0,
        },
      ],
    },
  },
};

export function getDemoScenarioReport(key: DemoScenarioKey): StoredAnalysis {
  const scenario = DEMO_WORKLOADS[key];
  return {
    id: scenario.id,
    createdAt: "2026-12-18",
    title: scenario.title,
    workload: scenario.workload,
    report: optimizeWorkload(scenario.workload),
  };
}

export function getSavingsScenarioTier(
  monthlySavingsUsd: number,
  allLinesEfficient: boolean
): "high" | "moderate" | "low" {
  if (allLinesEfficient || monthlySavingsUsd < 50) return "low";
  if (monthlySavingsUsd > 1000) return "high";
  return "moderate";
}
