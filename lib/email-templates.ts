export type EmailKind = "report" | "price_alert" | "call";

export interface EmailTemplateVars {
  reportUrl?: string;
  savingsText?: string;
  company?: string;
  year?: number;
  unsubscribeEmail?: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export const EMAIL_SUBJECTS: Record<EmailKind, string> = {
  report: "Your Tokentrim LLM cost report",
  price_alert: "You're on the Tokentrim price-drop list",
  call: "Thanks, the Meterline team will be in touch",
};

export const EMAIL_PREHEADERS: Record<EmailKind, string> = {
  report:
    "Your saved Tokentrim cost optimization report and recommendations are ready to view.",
  price_alert:
    "You are subscribed to Tokentrim price-drop alerts for your LLM stack.",
  call:
    "We received your request and the Meterline team will follow up with you.",
};

const FONT_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/**
 * Escapes HTML special characters so no user-supplied string can inject markup.
 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHttpUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return undefined;
}

function renderEmailShell(params: {
  preheader: string;
  heading: string;
  bodyHtml: string;
  reasonLine: string;
  year: number;
}): string {
  const safePreheader = escapeHtml(params.preheader);
  const safeHeading = escapeHtml(params.heading);
  const safeReason = escapeHtml(params.reasonLine);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${safeHeading}</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:${FONT_STACK};color:#0F172A;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#F1F5F9;">
    ${safePreheader}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F1F5F9;margin:0;padding:24px 12px;">
    <tr>
      <td align="center" valign="top">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:580px;background-color:#FFFFFF;border-radius:10px;overflow:hidden;border:1px solid #E2E8F0;">
          <tr>
            <td style="background-color:#0B1220;padding:20px 28px;">
              <span style="font-family:${FONT_STACK};font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#FFFFFF;">Tokentrim</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px 28px 28px;background-color:#FFFFFF;">
              <h1 style="margin:0 0 16px 0;font-family:${FONT_STACK};font-size:24px;line-height:1.3;font-weight:700;color:#0F172A;">
                ${safeHeading}
              </h1>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:20px 28px;">
              <p style="margin:0 0 6px 0;font-family:${FONT_STACK};font-size:14px;line-height:1.5;color:#475569;font-weight:600;">
                Powered by Meterline
              </p>
              <p style="margin:0 0 4px 0;font-family:${FONT_STACK};font-size:14px;line-height:1.5;color:#475569;">
                ${safeReason}
              </p>
              <p style="margin:0;font-family:${FONT_STACK};font-size:14px;line-height:1.5;color:#64748B;">
                &copy; ${params.year} Meterline. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderButton(label: string, href: string): string {
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
  <tr>
    <td align="center" style="border-radius:8px;background-color:#16A34A;">
      <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-family:${FONT_STACK};font-size:16px;font-weight:700;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:8px;background-color:#16A34A;">
        ${safeLabel}
      </a>
    </td>
  </tr>
</table>`;
}

function renderSavingsBox(savingsText: string): string {
  const safeSavings = escapeHtml(savingsText);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:18px 0;background-color:#F0FDF4;border:1px solid #BBF7D0;border-radius:8px;">
  <tr>
    <td style="padding:14px 18px;">
      <p style="margin:0 0 4px 0;font-family:${FONT_STACK};font-size:14px;line-height:1.4;font-weight:600;color:#166534;">
        Estimated savings summary
      </p>
      <p style="margin:0;font-family:${FONT_STACK};font-size:16px;line-height:1.5;font-weight:700;color:#14532D;">
        ${safeSavings}
      </p>
    </td>
  </tr>
</table>`;
}

export function renderReportEmail(vars: EmailTemplateVars = {}): RenderedEmail {
  const subject = EMAIL_SUBJECTS.report;
  const preheader = EMAIL_PREHEADERS.report;
  const year = vars.year ?? new Date().getUTCFullYear();
  const reportUrl = sanitizeHttpUrl(vars.reportUrl);
  const company = vars.company?.trim();
  const savingsText = vars.savingsText?.trim();
  const reasonLine = "You asked us to send this report from Tokentrim.";

  const greeting = company
    ? `Hi ${escapeHtml(company)} team,`
    : "Hi there,";
  const greetingText = company ? `Hi ${company} team,` : "Hi there,";

  const bodyParts: string[] = [
    `<p style="margin:0 0 16px 0;font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:#1E293B;">${greeting}</p>`,
    `<p style="margin:0 0 16px 0;font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:#1E293B;">Here is your saved Tokentrim LLM cost optimization report. You can revisit it or share it with your team anytime using the link below.</p>`,
  ];

  if (savingsText) {
    bodyParts.push(renderSavingsBox(savingsText));
  }

  if (reportUrl) {
    bodyParts.push(renderButton("View your cost report", reportUrl));
    bodyParts.push(
      `<p style="margin:0 0 12px 0;font-family:${FONT_STACK};font-size:14px;line-height:1.5;color:#475569;">If the button does not work, copy and paste this URL into your browser:</p>`
    );
    bodyParts.push(
      `<p style="margin:0;font-family:${FONT_STACK};font-size:14px;line-height:1.5;color:#334155;word-break:break-all;"><a href="${escapeHtml(reportUrl)}" style="color:#15803D;text-decoration:underline;">${escapeHtml(reportUrl)}</a></p>`
    );
  }

  const textLines: string[] = [
    greetingText,
    "",
    "Here is your saved Tokentrim LLM cost optimization report. You can revisit it or share it with your team anytime.",
  ];
  if (savingsText) {
    textLines.push("", `Estimated savings summary: ${savingsText}`);
  }
  if (reportUrl) {
    textLines.push("", `View your report: ${reportUrl}`);
  }
  textLines.push("", reasonLine, "", "Powered by Meterline");

  return {
    subject,
    html: renderEmailShell({
      preheader,
      heading: "Your LLM cost report is ready",
      bodyHtml: bodyParts.join("\n"),
      reasonLine,
      year,
    }),
    text: textLines.join("\n"),
  };
}

export function renderPriceAlertEmail(
  vars: EmailTemplateVars = {}
): RenderedEmail {
  const subject = EMAIL_SUBJECTS.price_alert;
  const preheader = EMAIL_PREHEADERS.price_alert;
  const year = vars.year ?? new Date().getUTCFullYear();
  const reportUrl = sanitizeHttpUrl(vars.reportUrl);
  const company = vars.company?.trim();
  const savingsText = vars.savingsText?.trim();
  const unsubscribeEmail = vars.unsubscribeEmail?.trim();
  const reasonLine =
    "You signed up for Tokentrim price-drop alerts for your LLM stack.";

  const greeting = company
    ? `Hi ${escapeHtml(company)} team,`
    : "Hi there,";
  const greetingText = company ? `Hi ${company} team,` : "Hi there,";

  const bodyParts: string[] = [
    `<p style="margin:0 0 16px 0;font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:#1E293B;">${greeting}</p>`,
    `<p style="margin:0 0 16px 0;font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:#1E293B;">You are on the Tokentrim price-drop list. We only email you when provider pricing changes for your stack—no newsletters or spam.</p>`,
  ];

  if (savingsText) {
    bodyParts.push(renderSavingsBox(savingsText));
  }

  if (reportUrl) {
    bodyParts.push(renderButton("Open your saved report", reportUrl));
    bodyParts.push(
      `<p style="margin:0 0 16px 0;font-family:${FONT_STACK};font-size:14px;line-height:1.5;color:#475569;word-break:break-all;">Report link: <a href="${escapeHtml(reportUrl)}" style="color:#15803D;text-decoration:underline;">${escapeHtml(reportUrl)}</a></p>`
    );
  }

  const unsubHtml = unsubscribeEmail
    ? `To unsubscribe at any time, reply <strong>&ldquo;unsubscribe&rdquo;</strong> to this email or email <a href="mailto:${escapeHtml(unsubscribeEmail)}?subject=unsubscribe" style="color:#15803D;text-decoration:underline;">${escapeHtml(unsubscribeEmail)}</a>.`
    : `To unsubscribe at any time, simply reply <strong>&ldquo;unsubscribe&rdquo;</strong> to this email.`;

  const unsubText = unsubscribeEmail
    ? `To unsubscribe at any time, reply "unsubscribe" to this email or write to ${unsubscribeEmail}.`
    : `To unsubscribe at any time, simply reply "unsubscribe" to this email.`;

  bodyParts.push(
    `<p style="margin:16px 0 0 0;font-family:${FONT_STACK};font-size:14px;line-height:1.6;color:#475569;">${unsubHtml}</p>`
  );

  const textLines: string[] = [
    greetingText,
    "",
    "You are on the Tokentrim price-drop list. We only email you when provider pricing changes for your stack—no newsletters or spam.",
  ];
  if (savingsText) {
    textLines.push("", `Estimated savings summary: ${savingsText}`);
  }
  if (reportUrl) {
    textLines.push("", `Open your saved report: ${reportUrl}`);
  }
  textLines.push("", unsubText, "", reasonLine, "", "Powered by Meterline");

  return {
    subject,
    html: renderEmailShell({
      preheader,
      heading: "You're on the price-drop list",
      bodyHtml: bodyParts.join("\n"),
      reasonLine,
      year,
    }),
    text: textLines.join("\n"),
  };
}

export function renderCallEmail(vars: EmailTemplateVars = {}): RenderedEmail {
  const subject = EMAIL_SUBJECTS.call;
  const preheader = EMAIL_PREHEADERS.call;
  const year = vars.year ?? new Date().getUTCFullYear();
  const reportUrl = sanitizeHttpUrl(vars.reportUrl);
  const company = vars.company?.trim();
  const savingsText = vars.savingsText?.trim();
  const reasonLine =
    "You requested a follow-up conversation from your Tokentrim report.";

  const greeting = company
    ? `Hi ${escapeHtml(company)} team,`
    : "Hi there,";
  const greetingText = company ? `Hi ${company} team,` : "Hi there,";

  const bodyParts: string[] = [
    `<p style="margin:0 0 16px 0;font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:#1E293B;">${greeting}</p>`,
    `<p style="margin:0 0 16px 0;font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:#1E293B;">Thanks for reaching out. We received your request and the Meterline team will be in touch to walk through your cost report.</p>`,
  ];

  if (savingsText) {
    bodyParts.push(renderSavingsBox(savingsText));
  }

  if (reportUrl) {
    bodyParts.push(renderButton("Review your cost report", reportUrl));
    bodyParts.push(
      `<p style="margin:0;font-family:${FONT_STACK};font-size:14px;line-height:1.5;color:#475569;word-break:break-all;">Report link: <a href="${escapeHtml(reportUrl)}" style="color:#15803D;text-decoration:underline;">${escapeHtml(reportUrl)}</a></p>`
    );
  }

  const textLines: string[] = [
    greetingText,
    "",
    "Thanks for reaching out. We received your request and the Meterline team will be in touch to walk through your cost report.",
  ];
  if (savingsText) {
    textLines.push("", `Estimated savings summary: ${savingsText}`);
  }
  if (reportUrl) {
    textLines.push("", `Review your cost report: ${reportUrl}`);
  }
  textLines.push("", reasonLine, "", "Powered by Meterline");

  return {
    subject,
    html: renderEmailShell({
      preheader,
      heading: "Thanks, we'll be in touch",
      bodyHtml: bodyParts.join("\n"),
      reasonLine,
      year,
    }),
    text: textLines.join("\n"),
  };
}

export function renderEmailTemplate(
  kind: EmailKind,
  vars: EmailTemplateVars = {}
): RenderedEmail {
  switch (kind) {
    case "report":
      return renderReportEmail(vars);
    case "price_alert":
      return renderPriceAlertEmail(vars);
    case "call":
      return renderCallEmail(vars);
  }
}
