import { createHash } from "node:crypto";
import { Resend } from "resend";
import {
  renderEmailTemplate,
  type EmailKind,
} from "@/lib/email-templates";
import { env } from "@/lib/env";

const REPORT_ID_REGEX = /^[A-Za-z0-9_-]{10}$/;
const SEND_TIMEOUT_MS = 8_000;

export interface SendReportEmailParams {
  to: string;
  reportId: string;
  kind: EmailKind;
  savingsText?: string;
  company?: string;
  role?: string;
  spendBand?: string;
}

export type SendReportEmailResult =
  | { ok: true; id: string }
  | { ok: false; reason: string };

function buildIdempotencyKey(
  reportId: string,
  normalizedEmail: string,
  kind: EmailKind,
  date: Date = new Date()
): string {
  const emailHash = createHash("sha256")
    .update(normalizedEmail)
    .digest("hex");
  const day = date.toISOString().slice(0, 10);
  return `${reportId}:${emailHash}:${kind}:${day}`;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function getSafeFailureReason(err: unknown): string {
  if (err instanceof Error && err.message === "timeout") {
    return "timeout";
  }
  return "send_exception";
}

async function notifyOwnerForCallLead(params: {
  resend: Resend;
  from: string;
  notifyEmail: string;
  reportId: string;
  reportUrl: string;
  company?: string;
  role?: string;
  spendBand?: string;
  savingsText?: string;
}): Promise<void> {
  const lines = [
    "New Tokentrim call lead submitted.",
    `Report ID: ${params.reportId}`,
    `Report URL: ${params.reportUrl}`,
    `Company: ${params.company || "Not provided"}`,
    `Role: ${params.role || "Not provided"}`,
    `Spend band: ${params.spendBand || "Not provided"}`,
  ];
  if (params.savingsText) {
    lines.push(`Savings summary: ${params.savingsText}`);
  }

  try {
    await withTimeout(
      params.resend.emails.send({
        from: params.from,
        to: params.notifyEmail,
        subject: `New Tokentrim call lead (${params.reportId})`,
        text: lines.join("\n"),
      }),
      SEND_TIMEOUT_MS
    );
  } catch {
    console.warn("[lib/email] Owner call notification failed");
  }
}

/**
 * Sends a transactional lead email via Resend.
 * Never throws and never returns raw provider errors that may contain secrets or addresses.
 */
export async function sendReportEmail(
  params: SendReportEmailParams
): Promise<SendReportEmailResult> {
  if (!REPORT_ID_REGEX.test(params.reportId)) {
    return { ok: false, reason: "invalid_report_id" };
  }

  let apiKey: string;
  let emailDomain: string;
  let siteUrl: string;
  let notifyEmail: string | undefined;

  try {
    apiKey = env.RESEND_API_KEY;
    emailDomain = env.EMAIL_DOMAIN;
    siteUrl = env.NEXT_PUBLIC_SITE_URL;
    notifyEmail = env.NOTIFY_EMAIL;
  } catch {
    return { ok: false, reason: "config_error" };
  }

  const normalizedEmail = params.to.trim().toLowerCase();
  const reportUrl = `${siteUrl}/report/${params.reportId}`;
  const from = `Tokentrim <noreply@${emailDomain}>`;
  const idempotencyKey = buildIdempotencyKey(
    params.reportId,
    normalizedEmail,
    params.kind
  );

  const rendered = renderEmailTemplate(params.kind, {
    reportUrl,
    savingsText: params.savingsText,
    company: params.company,
    unsubscribeEmail: notifyEmail,
  });

  const resend = new Resend(apiKey);

  try {
    const response = await withTimeout(
      resend.emails.send(
        {
          from,
          to: normalizedEmail,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
          headers: {
            "Idempotency-Key": idempotencyKey,
          },
        },
        { idempotencyKey }
      ),
      SEND_TIMEOUT_MS
    );

    if (response.error) {
      return { ok: false, reason: "provider_error" };
    }

    const id = response.data?.id;
    if (!id) {
      return { ok: false, reason: "missing_email_id" };
    }

    if (params.kind === "call" && notifyEmail) {
      await notifyOwnerForCallLead({
        resend,
        from,
        notifyEmail,
        reportId: params.reportId,
        reportUrl,
        company: params.company,
        role: params.role,
        spendBand: params.spendBand,
        savingsText: params.savingsText,
      });
    }

    return { ok: true, id };
  } catch (err) {
    return { ok: false, reason: getSafeFailureReason(err) };
  }
}
