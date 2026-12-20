import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  EMAIL_PREHEADERS,
  EMAIL_SUBJECTS,
  type EmailKind,
} from "@/lib/email-templates";
import { EmailPreviewClient } from "./EmailPreviewClient";

export const metadata: Metadata = {
  title: "Email Template Previews | Tokentrim",
  robots: {
    index: false,
    follow: false,
  },
};

const TEMPLATE_ITEMS: Array<{
  kind: EmailKind;
  label: string;
  subject: string;
  preheader: string;
}> = [
  {
    kind: "report",
    label: "Report",
    subject: EMAIL_SUBJECTS.report,
    preheader: EMAIL_PREHEADERS.report,
  },
  {
    kind: "price_alert",
    label: "Price alert",
    subject: EMAIL_SUBJECTS.price_alert,
    preheader: EMAIL_PREHEADERS.price_alert,
  },
  {
    kind: "call",
    label: "Call request",
    subject: EMAIL_SUBJECTS.call,
    preheader: EMAIL_PREHEADERS.call,
  },
];

async function DemoEmailContent() {
  await connection();
  if (process.env.DEMO_ENABLED !== "true") {
    notFound();
  }

  return <EmailPreviewClient items={TEMPLATE_ITEMS} />;
}

export default function DemoEmailPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Email template previews
        </h1>
        <p className="text-sm text-muted-foreground">
          Local-only preview using sample data. No emails are sent and no
          database or Resend calls are made.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
            Loading preview...
          </div>
        }
      >
        <DemoEmailContent />
      </Suspense>
    </main>
  );
}
