"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageContainer } from "@/components/layout/PageContainer";
import { LeadForm } from "@/components/LeadForm";
import { ReportHeader } from "@/components/results/ReportHeader";
import { SavingsHero } from "@/components/results/SavingsHero";
import { MetricCard } from "@/components/results/MetricCard";
import { SavingsScenario } from "@/components/results/SavingsScenario";
import { SavingsChart } from "@/components/results/SavingsChart";
import { ModelComparisonTable } from "@/components/results/ModelComparisonTable";
import { RecommendationCard } from "@/components/results/RecommendationCard";
import { LoadingState } from "@/components/shared/LoadingState";
import { ShareLinkButton } from "@/components/shared/ShareLinkButton";
import { Button } from "@/components/ui/button";
import {
  computeWorkloadSignature,
  getLeadKind,
  resolveActiveReportId,
  saveReportRecord,
  shouldSaveWorkload,
  loadSavedReport,
} from "@/lib/lead-client";
import {
  CALCULATOR_STORAGE_KEY,
  getDemoScenarioReport,
  type DemoScenarioKey,
  type StoredAnalysis,
} from "@/lib/meterline-helpers";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function readStoredAnalysis(): string | null {
  try {
    return sessionStorage.getItem(CALCULATOR_STORAGE_KEY);
  } catch {
    return null;
  }
}

function ResultsDashboardContent() {
  const searchParams = useSearchParams();
  const isFromCalculator = searchParams.get("source") === "calculator";
  const initialSaveFailed = searchParams.get("save") === "failed";

  const [activeMode, setActiveMode] = React.useState<
    "calculator" | DemoScenarioKey
  >(isFromCalculator ? "calculator" : "high");
  const [newlySavedReportId, setNewlySavedReportId] = React.useState<string | null>(
    null
  );
  const [saveError, setSaveError] = React.useState<boolean>(initialSaveFailed);
  const [isSavingReport, setIsSavingReport] = React.useState(false);

  const rawStored = React.useSyncExternalStore(
    emptySubscribe,
    readStoredAnalysis,
    () => null
  );

  const customAnalysis = React.useMemo<StoredAnalysis | null>(() => {
    if (!rawStored) return null;
    try {
      const parsed = JSON.parse(rawStored) as StoredAnalysis;
      if (parsed && parsed.report && Array.isArray(parsed.report.lines)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }, [rawStored]);

  const analysis: StoredAnalysis = React.useMemo(() => {
    if (activeMode === "calculator" && customAnalysis) {
      return customAnalysis;
    }
    const key: DemoScenarioKey =
      activeMode === "calculator" ? "high" : activeMode;
    return getDemoScenarioReport(key);
  }, [activeMode, customAnalysis]);

  const activeWorkloadSignature = React.useMemo(() => {
    if (activeMode !== "calculator" || !customAnalysis?.workload) return null;
    return computeWorkloadSignature(customAnalysis.workload);
  }, [activeMode, customAnalysis]);

  const persistedReportId = React.useSyncExternalStore(
    emptySubscribe,
    () =>
      activeWorkloadSignature
        ? resolveActiveReportId(activeWorkloadSignature)
        : null,
    () => null
  );

  const savedReportId =
    activeMode === "calculator" && activeWorkloadSignature
      ? (newlySavedReportId ?? persistedReportId)
      : null;

  const handleSaveReport = async () => {
    if (activeMode !== "calculator" || !customAnalysis?.workload) return;
    const signature = computeWorkloadSignature(customAnalysis.workload);
    const existing = loadSavedReport();
    if (!shouldSaveWorkload(signature, existing)) {
      if (existing?.id) {
        setNewlySavedReportId(existing.id);
        setSaveError(false);
      }
      return;
    }

    setIsSavingReport(true);
    setSaveError(false);

    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customAnalysis.workload),
      });
      const data = (await response.json().catch(() => null)) as {
        id?: string;
      } | null;

      if (!response.ok || !data?.id) {
        setSaveError(true);
        setNewlySavedReportId(null);
        return;
      }

      saveReportRecord({
        id: data.id,
        workloadSignature: signature,
        createdAt: new Date().toISOString(),
      });
      setNewlySavedReportId(data.id);
      setSaveError(false);
    } catch {
      setSaveError(true);
      setNewlySavedReportId(null);
    } finally {
      setIsSavingReport(false);
    }
  };

  const { report } = analysis;
  const { totals, lines } = report;
  const allEfficient = lines.every((l) => l.alreadyEfficient);
  const annualSavings = totals.totalSavingsUsd * 12;
  const isCalculatorMode = activeMode === "calculator" && Boolean(customAnalysis);
  const leadKind = getLeadKind(totals.totalSavingsUsd, allEfficient);

  return (
    <div className="space-y-8">
      {/* Scenario Switcher */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          View scenario:
        </span>
        <div
          role="group"
          aria-label="Results scenario selector"
          className="flex flex-wrap gap-1.5"
        >
          {customAnalysis && (
            <button
              type="button"
              onClick={() => setActiveMode("calculator")}
              className={cn(
                "min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors",
                activeMode === "calculator"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground hover:bg-muted/80"
              )}
            >
              Your Analysis
            </button>
          )}
          {(
            [
              { key: "high", label: "High Savings (>$1k/mo)" },
              { key: "moderate", label: "Moderate ($50–$1k/mo)" },
              { key: "low", label: "Lean Stack (<$50/mo)" },
            ] as { key: DemoScenarioKey; label: string }[]
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveMode(item.key)}
              className={cn(
                "min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors",
                activeMode === item.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground hover:bg-muted/80"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ReportHeader
        title={analysis.title}
        reportId={savedReportId ?? analysis.id ?? "unsaved"}
        analysisDate={analysis.createdAt}
        pricingVersion={report.pricingVersion}
        report={report}
        showShare={!isCalculatorMode || Boolean(savedReportId)}
      />

      {isCalculatorMode && savedReportId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
          <span className="text-sm text-muted-foreground">
            Your report link is ready to copy or share.
          </span>
          <ShareLinkButton reportId={savedReportId} />
        </div>
      )}

      {isCalculatorMode && !savedReportId && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="text-sm text-foreground/80">
            {saveError
              ? "We couldn't create a shareable link right now."
              : "Save this analysis to create a shareable link and email it to yourself."}
          </span>
          <Button
            type="button"
            variant="outline"
            disabled={isSavingReport}
            onClick={() => void handleSaveReport()}
            className="h-11 min-h-[44px] shrink-0 px-4 text-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isSavingReport ? "Saving..." : "Update my report link"}
          </Button>
        </div>
      )}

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
      />

      <SavingsChart report={report} />

      <ModelComparisonTable lines={lines} />

      <section aria-label="Workload recommendations" className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Workload-by-Workload Recommendations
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

      {isCalculatorMode && savedReportId && (
        <section aria-label="Save or share this report" className="pt-2">
          <LeadForm
            reportId={savedReportId}
            kind={leadKind}
            resultsVisible
          />
        </section>
      )}
    </div>
  );
}

export default function ResultsDemoPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1 py-10 sm:py-12">
        <PageContainer>
          <Suspense fallback={<LoadingState />}>
            <ResultsDashboardContent />
          </Suspense>
        </PageContainer>
      </main>
      <SiteFooter />
    </div>
  );
}
