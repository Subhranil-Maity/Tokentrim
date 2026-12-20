import { createHash } from "node:crypto";
import { env } from "@/lib/env";
import { supabase } from "@/lib/supabase";

export interface GuardResult {
  allowed: boolean;
  reason: string;
}

const IP_WINDOW_SECONDS = 3_600;
const IP_MAX_REQUESTS = 5;

const EMAIL_REPORT_WINDOW_SECONDS = 86_400;
const EMAIL_REPORT_MAX_REQUESTS = 1;

const EMAIL_WINDOW_SECONDS = 86_400;
const EMAIL_MAX_REQUESTS = 3;

const GLOBAL_WINDOW_SECONDS = 86_400;

/**
 * Hashes a value with IP_HASH_SALT using SHA-256 so raw IPs and emails
 * are never placed in rate-limit keys.
 */
export function hashKey(value: string): string {
  return createHash("sha256")
    .update(value + env.IP_HASH_SALT)
    .digest("hex");
}

async function hitRateLimitClosed(
  key: string,
  windowSeconds: number,
  maxRequests: number,
  limitReason: string
): Promise<GuardResult> {
  try {
    const { data, error } = await supabase.rpc("hit_rate_limit", {
      p_key: key,
      p_window: windowSeconds,
      p_max: maxRequests,
    });

    if (error) {
      console.error("[email-guard] hit_rate_limit RPC failed:", {
        code: error.code,
        reason: "rpc_error",
      });
      return { allowed: false, reason: "rpc_error" };
    }

    if (data !== true) {
      return { allowed: false, reason: limitReason };
    }

    return { allowed: true, reason: "ok" };
  } catch {
    console.error("[email-guard] hit_rate_limit RPC threw an exception");
    return { allowed: false, reason: "rpc_error" };
  }
}

export async function checkIpRateLimit(ip: string): Promise<GuardResult> {
  return hitRateLimitClosed(
    `lead:ip:${hashKey(ip)}`,
    IP_WINDOW_SECONDS,
    IP_MAX_REQUESTS,
    "ip_rate_limited"
  );
}

export async function checkEmailReportLimit(
  email: string,
  reportId: string,
  kind: string
): Promise<GuardResult> {
  const normalizedEmail = email.trim().toLowerCase();
  return hitRateLimitClosed(
    `lead:er:${hashKey(normalizedEmail + reportId + kind)}`,
    EMAIL_REPORT_WINDOW_SECONDS,
    EMAIL_REPORT_MAX_REQUESTS,
    "email_report_limited"
  );
}

export async function checkEmailLimit(email: string): Promise<GuardResult> {
  const normalizedEmail = email.trim().toLowerCase();
  return hitRateLimitClosed(
    `lead:email:${hashKey(normalizedEmail)}`,
    EMAIL_WINDOW_SECONDS,
    EMAIL_MAX_REQUESTS,
    "email_rate_limited"
  );
}

export async function checkGlobalEmailCap(): Promise<GuardResult> {
  let cap: number;
  try {
    cap = env.EMAIL_DAILY_CAP;
  } catch {
    return { allowed: false, reason: "config_error" };
  }

  return hitRateLimitClosed(
    "email:global",
    GLOBAL_WINDOW_SECONDS,
    cap,
    "global_cap_reached"
  );
}
