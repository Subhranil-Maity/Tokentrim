import { createHash } from "node:crypto";

/**
 * Extracts the client IP from standard proxy headers and returns a salted SHA-256 hash.
 * Raw IP addresses are never stored.
 */
export function getClientIpHash(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp =
    forwarded?.split(",")[0]?.trim() || realIp?.trim() || "unknown";

  const salt = process.env.RATE_LIMIT_SALT ?? "meterline-rl-v1";
  return createHash("sha256")
    .update(`${salt}:${rawIp}`)
    .digest("hex")
    .slice(0, 32);
}
