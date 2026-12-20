import { createHash } from "node:crypto";

/**
 * Extracts the client IP from hosting-platform headers.
 * Prefers `x-real-ip` and `x-vercel-forwarded-for` because the platform
 * overwrites these and clients cannot spoof them. Falls back to the first
 * address in `x-forwarded-for` when running behind generic proxies.
 * Returns "unknown" when no IP can be determined so callers share one strict bucket.
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const vercelIp = request.headers.get("x-vercel-forwarded-for")?.trim();
  if (vercelIp) return vercelIp.split(",")[0]?.trim() || "unknown";

  const forwarded = request.headers.get("x-forwarded-for");
  const firstForwarded = forwarded?.split(",")[0]?.trim();
  if (firstForwarded) return firstForwarded;

  return "unknown";
}

/**
 * Returns a salted SHA-256 hash of the client IP.
 * Raw IP addresses are never stored or used as rate-limit keys.
 */
export function getClientIpHash(request: Request): string {
  const rawIp = getClientIp(request);
  const salt = process.env.IP_HASH_SALT ?? process.env.RATE_LIMIT_SALT ?? "";
  return createHash("sha256")
    .update(rawIp + salt)
    .digest("hex");
}
