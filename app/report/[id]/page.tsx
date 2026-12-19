import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageContainer } from "@/components/layout/PageContainer";
import { ReportHeader } from "@/components/results/ReportHeader";
import { SavingsHero } from "@/components/results/SavingsHero";
import { MetricCard } from "@/components/results/MetricCard";
import { SavingsScenario } from "@/components/results/SavingsScenario";
import { SavingsChart } from "@/components/results/SavingsChart";
import { ModelComparisonTable } from "@/components/results/ModelComparisonTable";
import { RecommendationCard } from "@/components/results/RecommendationCard";
import { CopyLinkButton } from "@/components/shared/CopyLinkButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { Badge } from "@/components/ui/badge";
import type { WorkloadOptimizationReport } from "@/lib/engine";
import { getDemoScenarioReport, type DemoScenarioKey } from "@/lib/meterline-helpers";
import { supabase } from "@/lib/supabase";

const DEMO_REPORT_IDS: Record<string, DemoScenarioKey> = {
  "demo-2026": "high",
  "demo-high-2026": "high",
  "demo-mod-2026": "moderate",
  "demo-lean-2026": "low",
};

async function loadReport(id: string): Promise<{
  id: string;
  title: string;
  createdAt: string;
  report: WorkloadOptimizationReport;
  isDemo: boolean;
} | null> {
  const demoKey = DEMO_REPORT_IDS[id.toLowerCase()];
  if (demoKey) {
    const base = getDemoScenarioReport(demoKey);
    return {
      id,
      title: "Shared AI Infrastructure Cost Report",
      createdAt: base.createdAt,
      report: base.report,
      isDemo: true,
    };
  }

  const { data, error } = await supabase
    .from("reports")
    .select("id, result, pricing_version, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[/report/[id]] Supabase query failed:", error.message);
    return null;
  }

  if (!data || !data.result) {
    return null;
  }

  const createdAt =
    typeof data.created_at === "string"
      ? data.created_at.slice(0, 10)
      : new Date().toISOString().slice(0, 10);

  return {
    id: data.id,
    title: "AI Infrastructure Cost Optimization Report",
    createdAt,
    report: data.result as WorkloadOptimizationReport,
    isDemo: false,
  };
}

async function PublicReportContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const analysis = await loadReport(id);

  if (!analysis) {
    return (
      <EmptyState
        title="Report not found"
        description={`No saved optimization report was found for ID "${id}". It may have expired or the link may be incorrect.`}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/calculator"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Run a new analysis
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/results/demo"
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              View demo dashboard
            </Link>
          </div>
        }
      />
    );
  }

  const { report } = analysis;
  const { totals, lines } = report;
  const allEfficient = lines.every((l) => l.alreadyEfficient);
  const annualSavings = totals.totalSavingsUsd * 12;

  return (
    <div className="space-y-8">
      {/* Public report notice banner */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <Lock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Public read-only snapshot &middot; No private email addresses or
            company identifiers are displayed.
          </span>
        </div>
        <div className="flex items-center gap-2">
          {analysis.isDemo && (
            <Badge variant="outline" className="text-[11px]">
              Sample report
            </Badge>
          )}
          <CopyLinkButton label="Copy report link" className="h-9 text-xs" />
        </div>
      </div>

      <ReportHeader
        title={analysis.title}
        reportId={analysis.id}
        analysisDate={analysis.createdAt}
        pricingVersion={report.pricingVersion}
        report={report}
        isPublicView
      />

      <SavingsHero report={report} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Current Monthly Spend"
          amount={totals.baselineMonthlyUsd}
          helper="Standard on-demand baseline"
        />
        <MetricCard
          label="Optimized Monthly Spend"
          amount={totals.committedMonthlyUsd}
          helper={`On-demand: $${Math.round(totals.onDemandOptimizedMonthlyUsd).toLocaleString()}/mo`}
        />
        <MetricCard
          label="Monthly Savings"
          amount={totals.totalSavingsUsd}
          helper={`${Math.round(totals.totalSavingsPct)}% estimated reduction`}
          highlight="savings"
        />
        <MetricCard
          label="Annual Savings"
          amount={annualSavings}
          helper="Projected 12-month impact"
          highlight="savings"
        />
      </div>

      <SavingsScenario
        monthlySavingsUsd={totals.totalSavingsUsd}
        allLinesEfficient={allEfficient}
        reportId={analysis.isDemo ? undefined : analysis.id}
      />

      <SavingsChart report={report} />

      <ModelComparisonTable lines={lines} />

      <section aria-label="Model recommendations" className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Model Recommendations &amp; Token Volumes
        </h2>
        <div className="space-y-5">
          {lines.map((lineReport, idx) => (
            <RecommendationCard
              key={`${lineReport.line.label}-${idx}`}
              item={lineReport}
            />
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-border bg-card p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Want to see these numbers for your own workloads?
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Run the deterministic calculator with your models and token
            volumes in under two minutes.
          </p>
        </div>
        <Link
          href="/calculator"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Analyze your own stack
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default function PublicReportPage({
  params,
}: PageProps<"/report/[id]">) {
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
