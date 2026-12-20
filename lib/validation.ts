import { z } from "zod";

export const Provider = z.enum(["openai", "anthropic", "google", "mistral", "deepseek", "groq-llama"]);
export type Provider = z.infer<typeof Provider>;

export const Task = z.enum(["chat", "extraction", "summarisation", "code", "rag", "agentic"]);
export type Task = z.infer<typeof Task>;

export const Quality = z.enum(["frontier", "good_enough", "cheapest"]);
export type Quality = z.infer<typeof Quality>;

export const WorkloadLine = z.object({
  label: z.string().max(60),
  provider: Provider, // passes the runtime Zod schema value
  model: z.string().max(60),
  requestsPerMonth: z.number().int().min(0).max(1_000_000_000),
  inputTokens: z.number().int().min(1).max(1_000_000),
  outputTokens: z.number().int().min(1).max(200_000),
  task: Task,
  quality: Quality,
  cachedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});
export type WorkloadLine = z.infer<typeof WorkloadLine>;

export const Workload = z.object({ lines: z.array(WorkloadLine).min(1).max(8) });
export type Workload = z.infer<typeof Workload>;

// LLM intake output: model may be null when no listed model matches;
// inferredFields lists field names the user did not state explicitly.
export const IntakeLine = WorkloadLine.extend({
  model: z.string().max(60).nullable(),
  inferredFields: z.array(z.string()).max(12),
});
export type IntakeLine = z.infer<typeof IntakeLine>;

export const IntakeOutput = z.object({ lines: z.array(IntakeLine).min(1).max(8) });
export type IntakeOutput = z.infer<typeof IntakeOutput>;

export const IntakeInput = z.object({ text: z.string().trim().min(10).max(1500) });
export type IntakeInput = z.infer<typeof IntakeInput>;

export const LeadInput = z.object({
  reportId: z.string().length(10),
  email: z.string().email().max(254),
  company: z.string().max(100).optional(),
  role: z.string().max(100).optional(),
  spendBand: z.enum(["<1k", "1-5k", "5-20k", "20k+"]).optional(),
  kind: z.enum(["report", "price_alert", "call"]).default("report"),
  website: z.string().max(0).optional(), // honeypot: must be empty
});
export type LeadInput = z.infer<typeof LeadInput>;
