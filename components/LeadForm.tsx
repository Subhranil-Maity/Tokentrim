"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Mail,
  RotateCcw,
} from "lucide-react";
import { ShareLinkButton } from "@/components/shared/ShareLinkButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  getLeadKind,
  hasReportBeenSent,
  markReportSent,
  type LeadKind,
} from "@/lib/lead-client";
import { cn } from "@/lib/utils";

export type { LeadKind };

export interface LeadFormProps {
  reportId: string;
  kind: LeadKind;
  /** Render the form only after optimization results are visible. */
  resultsVisible?: boolean;
}

const emptySubscribe = () => () => {};

type FormStatus =
  | "idle"
  | "submitting"
  | "success"
  | "rate_limited"
  | "error";

const SPEND_BAND_OPTIONS = [
  { value: "", label: "Select monthly spend (optional)" },
  { value: "<1k", label: "Under $1,000 / month" },
  { value: "1-5k", label: "$1,000 – $5,000 / month" },
  { value: "5-20k", label: "$5,000 – $20,000 / month" },
  { value: "20k+", label: "$20,000+ / month" },
];

const COPY_BY_KIND: Record<
  LeadKind,
  { heading: string; description: string; cta: string }
> = {
  call: {
    heading: "Capture more of this saving with Meterline",
    description:
      "Meterline sells committed capacity at 20% off list price and routes each request to the cheapest model that can handle it. Leave your email and the team will get in touch.",
    cta: "Email me my report and book a call",
  },
  report: {
    heading: "Save this report",
    description: "We'll email you a link you can come back to or share.",
    cta: "Email me the report",
  },
  price_alert: {
    heading: "Tell me when prices drop for my stack",
    description:
      "Your setup is already efficient, so we won't invent savings. Leave your email and we'll write when prices change for the models you use.",
    cta: "Notify me",
  },
};

export function resolveLeadKind(
  monthlySavingsUsd: number,
  alreadyEfficient = false
): LeadKind {
  return getLeadKind(monthlySavingsUsd, alreadyEfficient);
}

export function LeadForm({
  reportId,
  kind,
  resultsVisible = true,
}: LeadFormProps) {
  const idPrefix = React.useId();
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [role, setRole] = React.useState("");
  const [spendBand, setSpendBand] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [detailsOpen, setDetailsOpen] = React.useState(false);

  const [status, setStatus] = React.useState<FormStatus>("idle");
  const [message, setMessage] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );

  const alreadySentInBrowser = React.useSyncExternalStore(
    emptySubscribe,
    () => (reportId ? hasReportBeenSent(reportId) : false),
    () => false
  );

  if (!resultsVisible || !reportId) {
    return null;
  }

  const copy = COPY_BY_KIND[kind];
  const isSubmitting = status === "submitting";
  const isCall = kind === "call";

  const submitLead = async () => {
    setStatus("submitting");
    setMessage("");
    setFieldErrors({});

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          email: email.trim(),
          company: company.trim() || undefined,
          role: role.trim() || undefined,
          spendBand: spendBand || undefined,
          kind,
          website,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      } | null;

      if (response.status === 429) {
        setStatus("rate_limited");
        setMessage(
          data?.error ?? "Too many requests. Please try again later."
        );
        return;
      }

      if (response.status === 400 && data?.fieldErrors) {
        setFieldErrors(data.fieldErrors);
        setStatus("error");
        setMessage("Please check the highlighted fields and try again.");
        return;
      }

      if (!response.ok || !data?.ok) {
        setStatus("error");
        setMessage(
          "Something went wrong while submitting your request. Please try again."
        );
        return;
      }

      markReportSent(reportId);
      setStatus("success");
      setMessage(
        data.message ??
          "Thanks! If this address is valid you'll get an email shortly."
      );
    } catch {
      setStatus("error");
      setMessage("Network error. Please check your connection and try again.");
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    void submitLead();
  };

  const isAlreadySent = status !== "success" && alreadySentInBrowser;
  if (status === "success" || isAlreadySent) {
    const displayMessage =
      status === "success"
        ? message
        : "Report sent. You can copy or share your link below.";
    return (
      <Card
        className={cn(
          "border-emerald-200 bg-savings-muted/50",
          isCall && "border-primary/40 ring-1 ring-primary/15"
        )}
      >
        <CardContent className="p-6">
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-savings"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  {isAlreadySent ? "Report sent" : "Request received"}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-foreground/80">
                  {displayMessage}
                </p>
              </div>
            </div>
            <ShareLinkButton reportId={reportId} />
          </div>
        </CardContent>
      </Card>
    );
  }

  const emailId = `${idPrefix}-email`;
  const emailHelpId = `${idPrefix}-email-help`;
  const emailErrorId = `${idPrefix}-email-error`;
  const companyId = `${idPrefix}-company`;
  const companyHelpId = `${idPrefix}-company-help`;
  const roleId = `${idPrefix}-role`;
  const roleHelpId = `${idPrefix}-role-help`;
  const spendId = `${idPrefix}-spend`;
  const spendHelpId = `${idPrefix}-spend-help`;
  const detailsPanelId = `${idPrefix}-optional-details`;
  const statusId = `${idPrefix}-status`;

  return (
    <Card
      className={cn(
        "border-border bg-card",
        isCall && "border-2 border-primary/40 bg-indigo-50/20"
      )}
    >
      <CardContent className="p-6 sm:p-8">
        <div className="mb-5 space-y-1.5">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">
            {copy.heading}
          </h3>
          <p className="text-sm leading-relaxed text-foreground/80">
            {copy.description}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="relative space-y-4">
          {/* Visually hidden honeypot field (never display:none) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-[9999px] h-px w-px overflow-hidden opacity-0"
          >
            <label htmlFor={`${idPrefix}-website`}>Website</label>
            <input
              id={`${idPrefix}-website`}
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={emailId} className="text-sm font-medium">
              Email address <span className="text-destructive">*</span>
            </Label>
            <Input
              id={emailId}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.email) || undefined}
              aria-describedby={
                fieldErrors.email
                  ? `${emailHelpId} ${emailErrorId}`
                  : emailHelpId
              }
              className="h-11 min-h-[44px] focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p
              id={emailHelpId}
              className="text-sm leading-relaxed text-muted-foreground"
            >
              We use your email to send this report. No spam. See how your data
              is stored in the{" "}
              <Link
                href="/#faq"
                className="font-medium text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                FAQ
              </Link>
              .
            </p>
            {fieldErrors.email && (
              <p
                id={emailErrorId}
                role="alert"
                className="text-sm font-medium text-destructive"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <button
              type="button"
              aria-expanded={detailsOpen}
              aria-controls={detailsPanelId}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-1 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronDown
                className={cn(
                  "size-4 transition-transform",
                  detailsOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
              <span>Add more details (optional)</span>
            </button>

            <div
              id={detailsPanelId}
              hidden={!detailsOpen}
              className="mt-3 space-y-4 rounded-md border border-border bg-background/60 p-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={companyId} className="text-sm font-medium">
                    Company
                  </Label>
                  <Input
                    id={companyId}
                    name="company"
                    type="text"
                    autoComplete="organization"
                    placeholder="Acme Inc"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.company) || undefined}
                    aria-describedby={companyHelpId}
                    className="h-11 min-h-[44px] focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <p
                    id={companyHelpId}
                    className="text-sm text-muted-foreground"
                  >
                    Optional. Used to personalize your email.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={roleId} className="text-sm font-medium">
                    Role
                  </Label>
                  <Input
                    id={roleId}
                    name="role"
                    type="text"
                    autoComplete="organization-title"
                    placeholder="VP Engineering"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.role) || undefined}
                    aria-describedby={roleHelpId}
                    className="h-11 min-h-[44px] focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <p id={roleHelpId} className="text-sm text-muted-foreground">
                    Optional. Context for our team.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={spendId} className="text-sm font-medium">
                  Monthly spend band
                </Label>
                <Select
                  id={spendId}
                  name="spendBand"
                  value={spendBand}
                  onChange={(e) => setSpendBand(e.target.value)}
                  options={SPEND_BAND_OPTIONS}
                  disabled={isSubmitting}
                  aria-describedby={spendHelpId}
                  className="h-11 min-h-[44px] focus-visible:ring-2 focus-visible:ring-ring"
                />
                <p id={spendHelpId} className="text-sm text-muted-foreground">
                  Optional. Helps tailor any follow-up.
                </p>
              </div>
            </div>
          </div>

          <div
            id={statusId}
            aria-live="polite"
            aria-atomic="true"
            className="min-h-[1.5rem]"
          >
            {status === "submitting" && (
              <p className="text-sm text-muted-foreground">Sending...</p>
            )}
            {(status === "rate_limited" || status === "error") && message && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
              >
                <span className="inline-flex items-center gap-2">
                  <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                  {message}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void submitLead()}
                  className="h-11 min-h-[44px] gap-1.5 px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Retry
                </Button>
              </div>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 min-h-[44px] w-full gap-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring sm:w-auto sm:px-6"
          >
            <Mail className="size-4" aria-hidden="true" />
            {isSubmitting ? "Sending..." : copy.cta}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
