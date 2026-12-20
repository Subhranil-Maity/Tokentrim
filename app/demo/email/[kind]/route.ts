import { NextResponse } from "next/server";
import {
  renderEmailTemplate,
  type EmailKind,
} from "@/lib/email-templates";

const VALID_KINDS = new Set<EmailKind>(["report", "price_alert", "call"]);

export function GET(
  request: Request,
  context: { params: Promise<{ kind: string }> }
): Promise<Response> | Response {
  if (process.env.DEMO_ENABLED !== "true") {
    return new NextResponse("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  return handleAuthorizedPreview(request, context);
}

async function handleAuthorizedPreview(
  request: Request,
  context: { params: Promise<{ kind: string }> }
): Promise<Response> {
  const { kind } = await context.params;
  if (!VALID_KINDS.has(kind as EmailKind)) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const siteUrl = rawSiteUrl.replace(/\/+$/, "");
  const reportUrl = `${siteUrl}/report/DEMO000000`;
  const notifyEmail = process.env.NOTIFY_EMAIL?.trim() || undefined;

  const rendered = renderEmailTemplate(kind as EmailKind, {
    reportUrl,
    savingsText: "Save about $2,400/month (38%)",
    company: "Acme Inc",
    unsubscribeEmail: notifyEmail,
  });

  const url = new URL(request.url);
  if (url.searchParams.get("format") === "text") {
    return new NextResponse(rendered.text, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  }

  return new NextResponse(rendered.html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
