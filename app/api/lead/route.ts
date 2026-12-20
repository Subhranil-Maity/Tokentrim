import { sendReportEmail } from "@/lib/email";
import {
  checkEmailLimit,
  checkEmailReportLimit,
  checkGlobalEmailCap,
  checkIpRateLimit,
} from "@/lib/email-guard";
import { getClientIp } from "@/lib/ip";
import { supabase } from "@/lib/supabase";
import { LeadInput } from "@/lib/validation";

const MAX_BODY_BYTES = 4_096;
const SUCCESS_MESSAGE =
  "Thanks! If this address is valid you'll get an email shortly.";
const RATE_LIMIT_MESSAGE = "Too many requests. Please try again later.";
const REPORT_ID_REGEX = /^[A-Za-z0-9_-]{10}$/;

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function successResponse(): Response {
  return jsonResponse({ ok: true, message: SUCCESS_MESSAGE }, 200);
}

function formatSavingsSummary(result: unknown): string | undefined {
  if (!result || typeof result !== "object") return undefined;
  const totals = (result as { totals?: unknown }).totals;
  if (!totals || typeof totals !== "object") return undefined;

  const totalSavingsUsd = (totals as { totalSavingsUsd?: unknown })
    .totalSavingsUsd;
  const totalSavingsPct = (totals as { totalSavingsPct?: unknown })
    .totalSavingsPct;

  if (
    typeof totalSavingsUsd !== "number" ||
    !Number.isFinite(totalSavingsUsd) ||
    totalSavingsUsd <= 0
  ) {
    return undefined;
  }

  const roundedUsd = Math.round(totalSavingsUsd).toLocaleString("en-US");
  if (
    typeof totalSavingsPct === "number" &&
    Number.isFinite(totalSavingsPct) &&
    totalSavingsPct > 0
  ) {
    return `Save about $${roundedUsd}/month (${Math.round(totalSavingsPct)}%)`;
  }

  return `Save about $${roundedUsd}/month`;
}

function buildFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>
): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Reject bodies over 4 KB using both Content-Length and actual byte length.
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredLength = Number(contentLengthHeader);
      if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
        return jsonResponse({ ok: false, error: "Request body too large." }, 413);
      }
    }

    const rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: "Request body too large." }, 413);
    }

    // 2. Parse JSON safely and validate with LeadInput.
    let json: unknown;
    try {
      json = JSON.parse(rawText);
    } catch {
      return jsonResponse(
        {
          ok: false,
          error: "Invalid JSON payload.",
          fieldErrors: { form: "Request body must be valid JSON." },
        },
        400
      );
    }

    // 3. Honeypot check before rejecting on max(0) so bots receive a silent 200.
    if (json && typeof json === "object" && !Array.isArray(json)) {
      const rawWebsite = (json as Record<string, unknown>).website;
      if (typeof rawWebsite === "string" && rawWebsite.trim().length > 0) {
        return successResponse();
      }
    }

    const parsed = LeadInput.safeParse(json);
    if (!parsed.success) {
      return jsonResponse(
        {
          ok: false,
          error: "Validation failed.",
          fieldErrors: buildFieldErrors(parsed.error.issues),
        },
        400
      );
    }

    const { reportId, email, company, role, spendBand, kind } = parsed.data;

    if (!REPORT_ID_REGEX.test(reportId)) {
      return jsonResponse(
        {
          ok: false,
          error: "Validation failed.",
          fieldErrors: { reportId: "Invalid report ID format." },
        },
        400
      );
    }

    // 4. Hash the IP and enforce per-IP rate limit (5 per 3600s).
    const ip = getClientIp(request);
    const ipCheck = await checkIpRateLimit(ip);
    if (!ipCheck.allowed && ipCheck.reason === "ip_rate_limited") {
      return jsonResponse(
        { ok: false, error: RATE_LIMIT_MESSAGE },
        429,
        { "Retry-After": "3600" }
      );
    }

    // 5. Confirm the report exists.
    const { data: reportRow, error: reportError } = await supabase
      .from("reports")
      .select("id, result")
      .eq("id", reportId)
      .maybeSingle();

    if (reportError) {
      console.error("[POST /api/lead] Report lookup failed:", {
        code: reportError.code,
      });
      return jsonResponse({ ok: false, error: "Report not found." }, 404);
    }

    if (!reportRow) {
      return jsonResponse({ ok: false, error: "Report not found." }, 404);
    }

    // 6. Normalise email and enforce per-email+report+kind and per-email checks.
    const normalizedEmail = email.trim().toLowerCase();
    const canSendBase = ipCheck.allowed;
    let shouldSend = canSendBase;

    if (shouldSend) {
      const erCheck = await checkEmailReportLimit(
        normalizedEmail,
        reportId,
        kind
      );
      if (!erCheck.allowed) {
        shouldSend = false;
      }
    }

    if (shouldSend) {
      const emailCheck = await checkEmailLimit(normalizedEmail);
      if (!emailCheck.allowed) {
        shouldSend = false;
      }
    }

    if (!shouldSend) {
      // If RPC errored on the IP check, still save the lead without sending.
      if (!canSendBase && ipCheck.reason === "rpc_error") {
        await supabase.from("leads").insert({
          report_id: reportId,
          email: normalizedEmail,
          company: company?.trim() || null,
          role: role?.trim() || null,
          spend_band: spendBand ?? null,
          kind,
          email_status: "skipped",
        });
      }
      return successResponse();
    }

    // 7. Insert lead; duplicates (23505 on (report_id, lower(email), kind)) count as success without resending.
    const { data: insertedLead, error: insertError } = await supabase
      .from("leads")
      .insert({
        report_id: reportId,
        email: normalizedEmail,
        company: company?.trim() || null,
        role: role?.trim() || null,
        spend_band: spendBand ?? null,
        kind,
        email_status: "pending",
      })
      .select("id")
      .maybeSingle();

    if (insertError) {
      if (insertError.code === "23505") {
        return successResponse();
      }
      console.error("[POST /api/lead] Lead insert failed:", {
        code: insertError.code,
      });
      return successResponse();
    }

    const leadId = insertedLead?.id as string | undefined;

    // 8. Check global daily email cap immediately before sending.
    const globalCheck = await checkGlobalEmailCap();
    if (!globalCheck.allowed) {
      if (leadId) {
        await supabase
          .from("leads")
          .update({ email_status: "skipped" })
          .eq("id", leadId);
      }
      return successResponse();
    }

    // 9. Send transactional email via Resend.
    const savingsText = formatSavingsSummary(reportRow.result);
    const sendResult = await sendReportEmail({
      to: normalizedEmail,
      reportId,
      kind,
      savingsText,
      company: company?.trim() || undefined,
      role: role?.trim() || undefined,
      spendBand: spendBand ?? undefined,
    });

    if (sendResult.ok) {
      if (leadId) {
        await supabase
          .from("leads")
          .update({
            email_status: "sent",
            resend_id: sendResult.id,
            email_sent_at: new Date().toISOString(),
          })
          .eq("id", leadId);
      }
    } else {
      console.warn("[POST /api/lead] Email send failed:", {
        reason: sendResult.reason,
      });
      if (leadId) {
        await supabase
          .from("leads")
          .update({ email_status: "failed" })
          .eq("id", leadId);
      }
    }

    // 10. Always return the generic 200 success response.
    return successResponse();
  } catch {
    console.error("[POST /api/lead] Unexpected error");
    return successResponse();
  }
}
