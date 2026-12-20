import { nanoid } from "nanoid";
import { getModel } from "@/data/pricing";
import { optimizeWorkload } from "@/lib/engine";
import { getClientIpHash } from "@/lib/ip";
import { checkRateLimit } from "@/lib/ratelimit";
import { supabase } from "@/lib/supabase";
import { Workload } from "@/lib/validation";

const MAX_BODY_BYTES = 16_384;

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  try {
    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: "Request body too large." }, 413);
    }

    let json: unknown;
    try {
      json = JSON.parse(rawText);
    } catch {
      return jsonResponse({ error: "Invalid JSON payload." }, 400);
    }

    const ipHash = getClientIpHash(request);
    const allowed = await checkRateLimit(`report:${ipHash}`, 3600, 20);
    if (!allowed) {
      return jsonResponse(
        { error: "Rate limit exceeded. Please try again later." },
        429
      );
    }

    const parsed = Workload.safeParse(json);
    if (!parsed.success) {
      return jsonResponse(
        {
          error: "Validation failed.",
          issues: parsed.error.issues,
        },
        400
      );
    }

    for (const line of parsed.data.lines) {
      if (!getModel(line.model)) {
        return jsonResponse(
          { error: `Unknown model "${line.model}".` },
          400
        );
      }
    }

    // Recompute deterministically on the server
    const result = optimizeWorkload(parsed.data);
    const id = nanoid(10);

    console.info("[POST /api/report] Inserting report:", {
      id,
      linesCount: parsed.data.lines.length,
      pricingVersion: result.pricingVersion,
      supabaseKeyPrefix: process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 10),
    });

    const { error, status } = await supabase.from("reports").insert({
      id,
      workload: parsed.data,
      result,
      pricing_version: result.pricingVersion,
    });

    if (error) {
      console.error("[POST /api/report] Supabase insert failed:", {
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return jsonResponse(
        {
          error: "Failed to save report.",
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
        },
        500
      );
    }

    console.info("[POST /api/report] Saved report:", { id });

    return jsonResponse(
      { id, pricingVersion: result.pricingVersion },
      201
    );
  } catch (err) {
    console.error("[POST /api/report] Unexpected error:", err);
    return jsonResponse({ error: "Unexpected server error." }, 500);
  }
}
