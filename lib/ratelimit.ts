import { supabase } from "./supabase";

/**
 * Checks and increments the sliding-window rate limit counter in Supabase
 * via the `hit_rate_limit(p_key, p_window, p_max)` RPC function.
 * Returns `true` if the request is allowed, `false` if rate-limited.
 */
export async function checkRateLimit(
  key: string,
  windowSeconds: number,
  maxRequests: number
): Promise<boolean> {
  const { data, error, status } = await supabase.rpc("hit_rate_limit", {
    p_key: key,
    p_window: windowSeconds,
    p_max: maxRequests,
  });

  if (error) {
    console.error("[ratelimit] hit_rate_limit RPC failed:", {
      key,
      status,
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    return true;
  }

  return data === true;
}
