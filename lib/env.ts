import { z } from "zod";

const EnvSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  GEMINI_KEY: z.string().min(1), // add your LLM provider keys
});

export const env = EnvSchema.parse(process.env);
