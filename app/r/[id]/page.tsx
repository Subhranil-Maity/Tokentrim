import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, TrendingDown } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageContainer } from "@/components/layout/PageContainer";
import { CopyLinkButton } from "@/components/shared/CopyLinkButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMonthlyUsd, formatUsd, getSiteUrl } from "@/lib/format";
import { getPublicReport, type PublicReport } from "@/lib/report";

function formatLeverSentence(report: PublicReport): string {
  const top = report.topLevers.slice(0, 2);
  if (top.length === 0) return "Optimization";
  if (top.length === 1) return top[0].label;
  return `${top[0].label} and ${top[1].label.toLowerCase()}`;
}

function buildDescription(report: PublicReport): string {
  if (report.savingsTier === "efficient") {
    return `Already efficient at ${formatMonthlyUsd(report.currentMonthly)} — no major savings identified with current pricing.`;
  }

  const levers = formatLeverSentence(report);
  const from = formatMonthlyUsd(report.currentMonthly);
  const to = formatMonthlyUsd(report.optimisedMonthly);

  if (report.savingsTier === "high") {
    const pct = Math.round(report.totalSavingsPct);
    return `${levers} cuts ${from} to ${to}${pct > 0 ? ` (${pct}% lower)` : ""}.`;
  }

  return `${levers} lowers ${from} to ${to} per month.`;
}

function buildTitle(report: PublicReport): string {
  if (report.savingsTier === "efficient") {
    return "Already efficient — LLM cost check | Tokentrim";
  }
  return `Save ${formatUsd(report.annualSavings)}/year on LLM costs | Tokentrim`;
}

export async function generateMetadata({
  params,
}: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const siteUrl = getSiteUrl();
  const safeId = encodeURIComponent(id);
  const pageUrl = `${siteUrl}/r/${safeId}`;
  const ogImageUrl = `${siteUrl}/r/${safeId}/opengraph-image`;
  const report = await getPublicReport(id);

  if (!report) {
    const title = "Report not found | Tokentrim";
    const description =
      "This LLM cost optimization report could not be found. Run a free Tokentrim analysis on your own workloads.";

    return {
      title,
      description,
      robots: {
        index: false,
        follow: false,
      },
      openGraph: {
        type: "website",
        url: pageUrl,
        siteName: "Tokentrim",
        title,
        description,
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            type: "image/png",
            alt: "Tokentrim — LLM cost optimization report preview",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImageUrl],
      },
    };
  }

  const title = buildTitle(report);
  const description = buildDescription(report);
  const imageAlt =
    report.savingsTier === "efficient"
      ? `Already efficient at ${formatMonthlyUsd(report.currentMonthly)} | Tokentrim`
      : `Save ${formatUsd(report.annualSavings)} per year on LLM costs (${formatMonthlyUsd(report.currentMonthly)} to ${formatMonthlyUsd(report.optimisedMonthly)}) | Tokentrim`;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      url: pageUrl,
      siteName: "Tokentrim",
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function PublicReportContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReport(id);

  if (!report) {
    return (
      <EmptyState
        title="Report not found"
        description="This optimization report could not be found. It may have expired or the link may be incorrect."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/calculator"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Run a free analysis
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/results/demo"
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              View demo report
            </Link>
          </div>
        }
      />
    );
  }

  const isEfficient = report.savingsTier === "efficient";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <Lock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Public read-only snapshot &middot; No email, company, or lead data
            is included.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-[11px]">
            {report.pricingVersion}
          </Badge>
          <CopyLinkButton label="Copy report link" className="h-9 text-xs" />
        </div>
      </div>

      {/* Hero summary */}
      <section className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
              {isEfficient ? (
                <>
                  <CheckCircle2
                    className="size-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Cost efficiency check</span>
                </>
              ) : (
                <>
                  <TrendingDown
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>Projected annual savings</span>
                </>
              )}
            </div>
            {isEfficient ? (
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                Already efficient
              </h1>
            ) : (
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                {formatUsd(report.annualSavings)}
                <span className="ml-2 text-xl font-normal text-muted-foreground sm:text-2xl">
                  / year
                </span>
              </h1>
            )}
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              {buildDescription(report)}
            </p>
          </div>

          <div className="flex flex-col gap-1 sm:text-right">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Monthly spend
            </span>
            <div className="flex items-baseline gap-2 text-lg font-semibold text-foreground sm:justify-end">
              <span>{formatMonthlyUsd(report.currentMonthly)}</span>
              <span className="text-muted-foreground">&rarr;</span>
              <span className={isEfficient ? "text-foreground" : "text-primary"}>
                {formatMonthlyUsd(report.optimisedMonthly)}
              </span>
            </div>
            {!isEfficient && (
              <span className="text-xs text-muted-foreground">
                On-demand: {formatMonthlyUsd(report.onDemandOptimizedMonthly)}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Metrics row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Current Monthly
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {formatUsd(report.currentMonthly)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              On-demand baseline
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Optimized Monthly
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {formatUsd(report.optimisedMonthly)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              With committed use
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Monthly Savings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {isEfficient ? "—" : formatUsd(report.monthlySavings)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {isEfficient
                ? "No major reduction found"
                : `${Math.round(report.totalSavingsPct)}% estimated reduction`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Annual Savings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {isEfficient ? "Already efficient" : formatUsd(report.annualSavings)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {isEfficient ? "Well-optimized stack" : "Projected 12-month impact"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Top levers */}
      {!isEfficient && report.topLevers.length > 0 && (
        <section aria-label="Optimization levers" className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Savings by Optimization Lever
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {report.topLevers.map((lever) => (
              <div
                key={lever.key}
                className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3"
              >
                <span className="text-sm font-medium text-foreground">
                  {lever.label}
                </span>
                <Badge variant="secondary" className="font-mono text-xs">
                  {formatMonthlyUsd(lever.monthlySavingsUsd)}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Per-line recommendations */}
      {report.lines.length > 0 && (
        <section aria-label="Workload recommendations" className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Model Recommendations
          </h2>
          <div className="space-y-3">
            {report.lines.map((line, idx) => (
              <div
                key={`${line.label}-${idx}`}
                className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                      {line.label}
                    </span>
                    <Badge variant="outline" className="text-[11px] capitalize">
                      {line.task}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {line.currentModel.displayName} &rarr;{" "}
                    <span className="font-medium text-foreground">
                      {line.recommendedModel.displayName}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-4 text-sm sm:text-right">
                  <div>
                    <div className="font-medium text-foreground">
                      {formatMonthlyUsd(line.baselineMonthlyUsd)} &rarr;{" "}
                      {formatMonthlyUsd(line.committedMonthlyUsd)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {line.alreadyEfficient
                        ? "Already efficient"
                        : `Save ${formatMonthlyUsd(line.totalSavingsUsd)}`}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-border bg-card p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Want to see these numbers for your own workloads?
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Run Tokentrim free with your models and token volumes in under two
            minutes.
          </p>
        </div>
        <Link
          href="/calculator"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Run yours free
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default function ShareableReportPage({
  params,
}: PageProps<"/r/[id]">) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1 py-10 sm:py-12">
        <PageContainer>
          <Suspense
            fallback={
              <LoadingState
                title="Loading report"
                description="Fetching optimization summary..."
              />
            }
          >
            <PublicReportContent params={params} />
          </Suspense>
        </PageContainer>
      </main>
      <SiteFooter />
    </div>
  );
}
