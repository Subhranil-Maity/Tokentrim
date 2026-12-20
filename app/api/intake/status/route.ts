import { getAiStatus } from "@/lib/budget";
import { getClientIpHash } from "@/lib/ip";
import { checkRateLimit } from "@/lib/ratelimit";

const STATUS_WINDOW_SECONDS = 3_600;
const STATUS_MAX_REQUESTS = 60;

export async function GET(request: Request): Promise<Response> {
  const ipHash = getClientIpHash(request);
  const allowed = await checkRateLimit(
    `intake:status:hour:${ipHash}`,
    STATUS_WINDOW_SECONDS,
    STATUS_MAX_REQUESTS
  );

  if (!allowed) {
    return Response.json(
      { error: "Rate limit exceeded." },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(STATUS_WINDOW_SECONDS),
        },
      }
    );
  }

  const status = await getAiStatus();
  return Response.json(status, {
    status: 200,
    headers: {
      "Cache-Control": "private, max-age=30",
    },
  });
}
