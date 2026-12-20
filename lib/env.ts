import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalNonEmptyString = z.preprocess(
  emptyToUndefined,
  z.string().min(1).optional()
);

const optionalPositiveNumber = z.preprocess(
  emptyToUndefined,
  z.coerce.number().finite().positive().optional()
);

const EnvSchema = z.object({
  SUPABASE_URL: z.string().url("SUPABASE_URL must be a valid URL"),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(20, "SUPABASE_SERVICE_ROLE_KEY must be at least 20 characters"),
  GEMINI_KEY: z.string().min(1, "GEMINI_KEY is required"),
  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY is required"),
  EMAIL_DOMAIN: z
    .string()
    .min(1, "EMAIL_DOMAIN is required")
    .refine(
      (val) => !val.includes("@") && !val.includes("://") && !val.includes("/"),
      "EMAIL_DOMAIN must be a bare domain (e.g. tokentrim.com)"
    ),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url("NEXT_PUBLIC_SITE_URL must be a valid URL")
    .transform((val) => val.replace(/\/+$/, "")),
  IP_HASH_SALT: z.string().min(1, "IP_HASH_SALT is required"),
  EMAIL_DAILY_CAP: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).default(80)
  ),
  NOTIFY_EMAIL: z.preprocess(
    emptyToUndefined,
    z.string().email("NOTIFY_EMAIL must be a valid email address").optional()
  ),
  DEMO_ENABLED: z.preprocess(
    emptyToUndefined,
    z
      .enum(["true", "false"])
      .default("false")
      .transform((val) => val === "true")
  ),

  // AI-assisted intake (server-only, never logged, never NEXT_PUBLIC_)
  AI_ENABLED: z.preprocess(
    emptyToUndefined,
    z
      .enum(["true", "false"])
      .default("true")
      .transform((val) => val === "true")
  ),
  LLM_API_KEY: optionalNonEmptyString,
  LLM_MODEL: optionalNonEmptyString,
  LLM_INPUT_PRICE_PER_1M: optionalPositiveNumber,
  LLM_OUTPUT_PRICE_PER_1M: optionalPositiveNumber,
  LLM_DAILY_BUDGET_USD: z.preprocess(
    emptyToUndefined,
    z.coerce.number().finite().positive().default(2)
  ),
  LLM_MAX_OUTPUT_TOKENS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(64).max(8192).default(800)
  ),
  LLM_TIMEOUT_MS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(500).max(30_000).default(8000)
  ),
});

export type Env = z.infer<typeof EnvSchema>;
export type EnvKey = keyof Env;

const fieldSchemas = EnvSchema.shape;

function readEnvField<K extends EnvKey>(key: K): Env[K] {
  const raw = process.env[key];
  const parsed = fieldSchemas[key].safeParse(raw);

  if (!parsed.success) {
    const reason = parsed.error.issues[0]?.message ?? "invalid value";
    throw new Error(
      `Missing or invalid environment variable ${key}: ${reason}`
    );
  }

  return parsed.data as Env[K];
}

/**
 * Lazy environment accessor.
 * Validates each variable the first time it is accessed (not at module import
 * time), so Next.js builds never fail due to missing runtime secrets.
 */
export const env: Env = new Proxy({} as Env, {
  get(_target, prop) {
    if (typeof prop !== "string" || !(prop in fieldSchemas)) {
      return undefined;
    }
    return readEnvField(prop as EnvKey);
  },
});

export function isDemoEnabled(): boolean {
  return readEnvField("DEMO_ENABLED");
}

export function getSiteUrlFromEnv(): string {
  return readEnvField("NEXT_PUBLIC_SITE_URL");
}
