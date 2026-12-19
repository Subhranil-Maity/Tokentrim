import { z } from "zod";
import { getClientIpHash } from "@/lib/ip";
import { checkRateLimit } from "@/lib/ratelimit";
import { supabase } from "@/lib/supabase";
import { LeadInput } from "@/lib/validation";

const MAX_BODY_BYTES = 4_096;

const LeadPayloadSchema = LeadInput.extend({
  reportId: z.string().length(10).nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return Response.json(
        { error: "Request body too large." },
        { status: 413 }
      );
    }

    let json: unknown;
    try {
      json = JSON.parse(rawText);
    } catch {
      return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const ipHash = getClientIpHash(request);
    const allowed = await checkRateLimit(`lead:${ipHash}`, 3600, 5);
    if (!allowed) {
      return Response.json(
        { error: "Rate limit exceeded. Please try again later." },
        { status: 429 }
      );
    }

    const parsed = LeadPayloadSchema.safeParse(json);
    if (!parsed.success) {
      return Response.json(
        {
          error: "Validation failed.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { reportId, email, company, role, spendBand, kind } = parsed.data;

    console.info("[POST /api/lead] Inserting lead:", {
      kind,
      hasReportId: Boolean(reportId),
      spendBand: spendBand ?? null,
      supabaseKeyPrefix: process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 10),
    });

    const { error, status } = await supabase.from("leads").insert({
      report_id: reportId ?? null,
      email,
      company: company ?? null,
      role: role ?? null,
      spend_band: spendBand ?? null,
      kind,
    });

    if (error) {
      console.error("[POST /api/lead] Supabase insert failed:", {
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return Response.json(
        {
          error: "Failed to save subscription.",
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
        },
        { status: 500 }
      );
    }

    return Response.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/lead] Unexpected error:", err);
    return Response.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
