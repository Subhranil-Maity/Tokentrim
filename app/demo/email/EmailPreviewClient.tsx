"use client";

import * as React from "react";
import type { EmailKind } from "@/lib/email-templates";

interface TemplatePreviewItem {
  kind: EmailKind;
  label: string;
  subject: string;
  preheader: string;
}

interface EmailPreviewClientProps {
  items: TemplatePreviewItem[];
}

export function EmailPreviewClient({ items }: EmailPreviewClientProps) {
  const [selectedKind, setSelectedKind] = React.useState<EmailKind>(
    items[0]?.kind ?? "report"
  );
  const [viewport, setViewport] = React.useState<"desktop" | "mobile">(
    "desktop"
  );

  const active =
    items.find((item) => item.kind === selectedKind) ?? items[0];
  const width = viewport === "desktop" ? 600 : 375;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Email templates"
          className="flex flex-wrap gap-2"
        >
          {items.map((item) => {
            const isSelected = item.kind === active.kind;
            return (
              <button
                key={item.kind}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedKind(item.kind)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-background text-foreground hover:bg-muted"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            aria-pressed={viewport === "desktop"}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewport === "desktop"
                ? "bg-foreground text-background"
                : "border border-border bg-background text-foreground hover:bg-muted"
            }`}
          >
            Desktop (600px)
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            aria-pressed={viewport === "mobile"}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewport === "mobile"
                ? "bg-foreground text-background"
                : "border border-border bg-background text-foreground hover:bg-muted"
            }`}
          >
            Mobile (375px)
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 text-sm">
        <dl className="grid gap-2 sm:grid-cols-[120px_1fr]">
          <dt className="font-medium text-muted-foreground">Subject</dt>
          <dd className="font-semibold text-foreground">{active.subject}</dd>
          <dt className="font-medium text-muted-foreground">Preheader</dt>
          <dd className="text-foreground">{active.preheader}</dd>
          <dt className="font-medium text-muted-foreground">Direct links</dt>
          <dd className="flex flex-wrap gap-4">
            <a
              href={`/demo/email/${active.kind}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline underline-offset-4"
            >
              Open HTML
            </a>
            <a
              href={`/demo/email/${active.kind}?format=text`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline underline-offset-4"
            >
              Open plain text
            </a>
          </dd>
        </dl>
      </div>

      <div className="flex justify-center rounded-lg border border-border bg-muted/40 p-4 sm:p-6">
        <iframe
          key={`${active.kind}-${viewport}`}
          title={`${active.label} email preview`}
          src={`/demo/email/${active.kind}`}
          sandbox=""
          style={{ width: `${width}px`, maxWidth: "100%", height: "680px" }}
          className="rounded-md border border-border bg-white shadow-sm"
        />
      </div>
    </div>
  );
}
