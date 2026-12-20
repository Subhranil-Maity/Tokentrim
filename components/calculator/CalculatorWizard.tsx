"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Sparkles } from "lucide-react";
import { getModel } from "@/data/pricing";
import { optimizeWorkload } from "@/lib/engine";
import { getIntakeFallbackMessage } from "@/lib/intake-messages";
import {
  clearInferredFieldsForPatch,
  createDefaultWorkloadLine,
  DEFAULT_REPORT_TITLE,
  intakeLinesToDraft,
  loadCalculatorDraft,
  removeInferredLine,
  saveCalculatorDraft,
  type DraftWorkloadLine,
  type InferredFieldMap,
  type IntakeTab,
} from "@/lib/intake-state";
import {
  clearSavedReport,
  computeWorkloadSignature,
  resolveActiveReportId,
  saveReportRecord,
} from "@/lib/lead-client";
import {
  CALCULATOR_STORAGE_KEY,
  DEMO_WORKLOADS,
  type DemoScenarioKey,
  type StoredAnalysis,
} from "@/lib/meterline-helpers";
import {
  Workload,
  type IntakeLine,
  type WorkloadLine,
} from "@/lib/validation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { ErrorState } from "@/components/shared/ErrorState";
import { AiIntakePanel } from "./AiIntakePanel";
import { AiReviewScreen } from "./AiReviewScreen";
import { WizardProgress, type WizardStepDef } from "./WizardProgress";
import { StepNavigation } from "./StepNavigation";
import { ModelsStep } from "./ModelsStep";
import { TokenUsageStep } from "./TokenUsageStep";
import { WorkloadStep } from "./WorkloadStep";
import { ReviewStep } from "./ReviewStep";

const MANUAL_STEPS: WizardStepDef[] = [
  { id: 0, shortTitle: "Models", title: "Providers & models" },
  { id: 1, shortTitle: "Tokens", title: "Volume & lengths" },
  { id: 2, shortTitle: "Workload", title: "Task & caching" },
  { id: 3, shortTitle: "Review", title: "Run analysis" },
];

type AiStatusState =
  | { loading: true }
  | { loading: false; available: true }
  | {
      loading: false;
      available: false;
      reason: "ai_disabled" | "daily_limit" | "not_configured";
    };

function getDisabledTabMessage(
  reason: "ai_disabled" | "daily_limit" | "not_configured"
): string {
  if (reason === "daily_limit") {
    return "AI intake is paused today. Use the manual form.";
  }
  return getIntakeFallbackMessage(reason);
}

function extractZodErrors(workload: { lines: WorkloadLine[] }): {
  fieldErrors: Record<string, string>;
  summaryErrors: string[];
} {
  const fieldErrors: Record<string, string> = {};
  const summaryErrors: string[] = [];

  const parsed = Workload.safeParse(workload);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (!fieldErrors[path]) {
        fieldErrors[path] = issue.message;
      }
      summaryErrors.push(`${path || "workload"}: ${issue.message}`);
    }
  }

  workload.lines.forEach((line, idx) => {
    if (!line.label.trim()) {
      const key = `lines.${idx}.label`;
      fieldErrors[key] = "Please enter a short workload name.";
      summaryErrors.push(`Workload #${idx + 1}: label is required.`);
    }
    const model = getModel(line.model);
    if (!model) {
      const key = `lines.${idx}.model`;
      fieldErrors[key] = "Please select a valid model for this provider.";
      summaryErrors.push(`Workload #${idx + 1}: select a valid model.`);
    }
  });

  return { fieldErrors, summaryErrors };
}

export function CalculatorWizard() {
  const router = useRouter();
  const [hydrated, setHydrated] = React.useState(false);
  const [aiStatus, setAiStatus] = React.useState<AiStatusState>({
    loading: true,
  });
  const [activeTab, setActiveTab] = React.useState<IntakeTab>("ai");
  const [userChoseTab, setUserChoseTab] = React.useState(false);
  const [description, setDescription] = React.useState("");
  const [fallbackAlert, setFallbackAlert] = React.useState<string | null>(null);
  const [showPreservedDescription, setShowPreservedDescription] =
    React.useState(false);
  const [showAiReview, setShowAiReview] = React.useState(false);
  const [draftLines, setDraftLines] = React.useState<DraftWorkloadLine[]>([]);
  const [inferred, setInferred] = React.useState<InferredFieldMap>({});

  const [currentStep, setCurrentStep] = React.useState(0);
  const [maxVisitedStep, setMaxVisitedStep] = React.useState(0);
  const [lines, setLines] = React.useState<WorkloadLine[]>([
    createDefaultWorkloadLine(0),
  ]);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);

  const aiTabRef = React.useRef<HTMLButtonElement>(null);
  const manualTabRef = React.useRef<HTMLButtonElement>(null);

  // Hydrate draft state from localStorage on client mount.
  React.useEffect(() => {
    const id = window.setTimeout(() => {
      const saved = loadCalculatorDraft();
      if (saved) {
        if (saved.tab === "ai" || saved.tab === "manual") {
          setActiveTab(saved.tab);
          setUserChoseTab(true);
        }
        if (typeof saved.description === "string") {
          setDescription(saved.description);
        }
        if (Array.isArray(saved.lines) && saved.lines.length > 0) {
          setLines(saved.lines);
        }
        if (saved.inferred && typeof saved.inferred === "object") {
          setInferred(saved.inferred);
        }
        if (Array.isArray(saved.draftLines) && saved.draftLines.length > 0) {
          setDraftLines(saved.draftLines);
        }
        if (
          saved.showAiReview === true &&
          Array.isArray(saved.draftLines) &&
          saved.draftLines.length > 0
        ) {
          setShowAiReview(true);
        }
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const aiAvailable = !aiStatus.loading && aiStatus.available;
  const effectiveTab: IntakeTab =
    !aiStatus.loading && !aiStatus.available
      ? "manual"
      : userChoseTab
        ? activeTab
        : "ai";

  // Persist draft state (including tab choice and inferred badge map).
  React.useEffect(() => {
    if (!hydrated) return;
    saveCalculatorDraft({
      tab: effectiveTab,
      description,
      lines,
      inferred,
      draftLines,
      showAiReview,
    });
  }, [hydrated, effectiveTab, description, lines, inferred, draftLines, showAiReview]);

  // Fetch AI availability once on mount. Never called from manual actions.
  React.useEffect(() => {
    let cancelled = false;
    async function checkStatus() {
      try {
        const res = await fetch("/api/intake/status", { method: "GET" });
        const data = (await res.json().catch(() => null)) as {
          available?: boolean;
          reason?: "ai_disabled" | "daily_limit" | "not_configured";
        } | null;
        if (cancelled) return;
        if (data?.available === true) {
          setAiStatus({ loading: false, available: true });
        } else {
          const reason = data?.reason ?? "ai_disabled";
          setAiStatus({ loading: false, available: false, reason });
          setActiveTab("manual");
          setShowAiReview(false);
        }
      } catch {
        if (cancelled) return;
        setAiStatus({
          loading: false,
          available: false,
          reason: "ai_disabled",
        });
        setActiveTab("manual");
        setShowAiReview(false);
      }
    }
    checkStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectTab = (tab: IntakeTab) => {
    if (tab === "ai" && !aiStatus.loading && !aiStatus.available) {
      return;
    }
    setUserChoseTab(true);
    setActiveTab(tab);
    if (tab === "manual") {
      setShowAiReview(false);
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      if (effectiveTab === "ai") {
        selectTab("manual");
        manualTabRef.current?.focus();
      } else if (aiAvailable) {
        selectTab("ai");
        aiTabRef.current?.focus();
      }
    } else if (e.key === "Home") {
      e.preventDefault();
      if (aiAvailable) {
        selectTab("ai");
        aiTabRef.current?.focus();
      } else {
        selectTab("manual");
        manualTabRef.current?.focus();
      }
    } else if (e.key === "End") {
      e.preventDefault();
      selectTab("manual");
      manualTabRef.current?.focus();
    }
  };

  const handleChangeLine = (index: number, patch: Partial<WorkloadLine>) => {
    setLines((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
    setInferred((prev) => clearInferredFieldsForPatch(prev, index, patch));
    setFieldErrors((prev) => {
      const next = { ...prev };
      Object.keys(patch).forEach((k) => {
        delete next[`lines.${index}.${k}`];
      });
      return next;
    });
  };

  const handleAddLine = () => {
    if (lines.length >= 8) return;
    setLines((prev) => [...prev, createDefaultWorkloadLine(prev.length)]);
  };

  const handleRemoveLine = (index: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
    setInferred((prev) => removeInferredLine(prev, index));
    setFieldErrors({});
  };

  const handleLoadPreset = (workload: Workload) => {
    setLines(workload.lines.map((l) => ({ ...l })));
    setInferred({});
    setFieldErrors({});
    setFallbackAlert(null);
    setShowPreservedDescription(false);
    setShowAiReview(false);
    setUserChoseTab(true);
    setActiveTab("manual");
    setCurrentStep(0);
    setMaxVisitedStep(0);
  };

  const handleAiSuccess = (extracted: IntakeLine[]) => {
    const converted = intakeLinesToDraft(extracted);
    setDraftLines(converted.draftLines);
    setInferred(converted.inferred);
    setFallbackAlert(null);
    setShowPreservedDescription(false);
    setShowAiReview(true);
  };

  const handleAiFallback = (_reason: string, message: string) => {
    setFallbackAlert(message);
    setShowPreservedDescription(description.trim().length > 0);
    setShowAiReview(false);
    setUserChoseTab(true);
    setActiveTab("manual");
  };

  const runAnalysisAndNavigate = async (parsedWorkload: Workload) => {
    setSubmitError(null);
    const workloadSignature = computeWorkloadSignature(parsedWorkload);
    const report = optimizeWorkload(parsedWorkload);
    const createdAt = new Date().toISOString().slice(0, 10);
    setIsAnalyzing(true);

    const existingId = resolveActiveReportId(workloadSignature);
    if (existingId) {
      const stored: StoredAnalysis = {
        id: existingId,
        createdAt,
        title: DEFAULT_REPORT_TITLE,
        workload: parsedWorkload,
        report,
      };
      try {
        sessionStorage.setItem(CALCULATOR_STORAGE_KEY, JSON.stringify(stored));
      } catch {
        // Ignore storage quota issues
      }
      router.push(`/report/${existingId}`);
      return;
    }

    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedWorkload),
      });

      const data = (await response.json().catch(() => null)) as {
        id?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.id) {
        clearSavedReport();
        const fallbackStored: StoredAnalysis = {
          id: "",
          createdAt,
          title: DEFAULT_REPORT_TITLE,
          workload: parsedWorkload,
          report,
        };
        try {
          sessionStorage.setItem(
            CALCULATOR_STORAGE_KEY,
            JSON.stringify(fallbackStored)
          );
        } catch {
          // Ignore storage quota issues
        }
        router.push("/results/demo?source=calculator&save=failed");
        return;
      }

      saveReportRecord({
        id: data.id,
        workloadSignature,
        createdAt: new Date().toISOString(),
      });

      const stored: StoredAnalysis = {
        id: data.id,
        createdAt,
        title: DEFAULT_REPORT_TITLE,
        workload: parsedWorkload,
        report,
      };

      try {
        sessionStorage.setItem(CALCULATOR_STORAGE_KEY, JSON.stringify(stored));
      } catch {
        // Ignore storage quota issues
      }

      router.push(`/report/${data.id}`);
    } catch {
      clearSavedReport();
      const fallbackStored: StoredAnalysis = {
        id: "",
        createdAt,
        title: DEFAULT_REPORT_TITLE,
        workload: parsedWorkload,
        report,
      };
      try {
        sessionStorage.setItem(
          CALCULATOR_STORAGE_KEY,
          JSON.stringify(fallbackStored)
        );
      } catch {
        // Ignore storage quota issues
      }
      router.push("/results/demo?source=calculator&save=failed");
    }
  };

  const handleAiReviewConfirm = (
    workload: Workload,
    confirmedInferred: InferredFieldMap
  ) => {
    const nextLines = workload.lines.map((l) => ({ ...l }));
    setLines(nextLines);
    setInferred(confirmedInferred);
    setShowAiReview(false);

    // Persist immediately before navigating away.
    saveCalculatorDraft({
      tab: "ai",
      description,
      lines: nextLines,
      inferred: confirmedInferred,
      draftLines,
      showAiReview: false,
    });

    void runAnalysisAndNavigate(workload);
  };

  const validateManualStep = (step: number): boolean => {
    const { fieldErrors: allFieldErrors } = extractZodErrors({ lines });

    if (step === 0) {
      const stepKeys = Object.keys(allFieldErrors).filter(
        (k) =>
          k.endsWith(".label") ||
          k.endsWith(".provider") ||
          k.endsWith(".model")
      );
      if (stepKeys.length > 0) {
        const subset: Record<string, string> = {};
        stepKeys.forEach((k) => {
          subset[k] = allFieldErrors[k];
        });
        setFieldErrors(subset);
        return false;
      }
    }

    if (step === 1) {
      const stepKeys = Object.keys(allFieldErrors).filter(
        (k) =>
          k.endsWith(".requestsPerMonth") ||
          k.endsWith(".inputTokens") ||
          k.endsWith(".outputTokens")
      );
      if (stepKeys.length > 0) {
        const subset: Record<string, string> = {};
        stepKeys.forEach((k) => {
          subset[k] = allFieldErrors[k];
        });
        setFieldErrors(subset);
        return false;
      }
    }

    if (step === 2) {
      const stepKeys = Object.keys(allFieldErrors).filter(
        (k) =>
          k.endsWith(".task") ||
          k.endsWith(".quality") ||
          k.endsWith(".cachedPrefixShare") ||
          k.endsWith(".batchableShare")
      );
      if (stepKeys.length > 0) {
        const subset: Record<string, string> = {};
        stepKeys.forEach((k) => {
          subset[k] = allFieldErrors[k];
        });
        setFieldErrors(subset);
        return false;
      }
    }

    setFieldErrors({});
    return true;
  };

  const handleNext = () => {
    if (!validateManualStep(currentStep)) return;
    const next = Math.min(MANUAL_STEPS.length - 1, currentStep + 1);
    setCurrentStep(next);
    setMaxVisitedStep((prev) => Math.max(prev, next));
  };

  const handleBack = () => {
    setFieldErrors({});
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { fieldErrors: allFieldErrors, summaryErrors } = extractZodErrors({
      lines,
    });
    if (summaryErrors.length > 0) {
      setFieldErrors(allFieldErrors);
      return;
    }

    const parsedWorkload = Workload.parse({ lines });
    await runAnalysisAndNavigate(parsedWorkload);
  };

  const { summaryErrors } = extractZodErrors({ lines });

  if (isAnalyzing) {
    return <LoadingState />;
  }

  const aiDisabledMessage =
    !aiStatus.loading && !aiStatus.available
      ? getDisabledTabMessage(aiStatus.reason)
      : null;

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Choose how to enter your workload"
        onKeyDown={handleTabKeyDown}
        className="grid gap-2 rounded-lg border border-border bg-muted/40 p-1.5 sm:grid-cols-2"
      >
        <button
          ref={aiTabRef}
          id="tab-ai"
          type="button"
          role="tab"
          aria-selected={effectiveTab === "ai"}
          aria-controls="panel-ai"
          aria-disabled={Boolean(aiDisabledMessage) || undefined}
          disabled={Boolean(aiDisabledMessage)}
          onClick={() => selectTab("ai")}
          className={`flex min-h-[48px] flex-col items-start justify-center rounded-md px-4 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            effectiveTab === "ai"
              ? "bg-card text-foreground shadow-sm border border-border"
              : "border border-transparent text-muted-foreground hover:text-foreground"
          } ${aiDisabledMessage ? "cursor-not-allowed opacity-65" : "cursor-pointer"}`}
        >
          <span className="inline-flex items-center gap-2">
            <span>Describe in your own words</span>
            <Badge variant="accent" className="gap-1">
              <Sparkles className="size-3" aria-hidden="true" />
              AI
            </Badge>
          </span>
          {aiDisabledMessage && (
            <span className="mt-0.5 text-xs font-normal text-muted-foreground">
              {aiDisabledMessage}
            </span>
          )}
        </button>

        <button
          ref={manualTabRef}
          id="tab-manual"
          type="button"
          role="tab"
          aria-selected={effectiveTab === "manual"}
          aria-controls="panel-manual"
          onClick={() => selectTab("manual")}
          className={`flex min-h-[48px] cursor-pointer flex-col items-start justify-center rounded-md px-4 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            effectiveTab === "manual"
              ? "bg-card text-foreground shadow-sm border border-border"
              : "border border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Fill in manually</span>
          <span className="mt-0.5 text-xs font-normal text-muted-foreground">
            Enter models, tokens, and caching directly
          </span>
        </button>
      </div>

      {/* Example stack loader kept under the tabs */}
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
          <span>Load an example stack</span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(
            [
              { key: "high", label: "High-spend stack ($3k+/mo)" },
              { key: "moderate", label: "Mid-scale SaaS" },
              { key: "low", label: "Lean optimized stack" },
            ] as { key: DemoScenarioKey; label: string }[]
          ).map((preset) => (
            <Button
              key={preset.key}
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => handleLoadPreset(DEMO_WORKLOADS[preset.key].workload)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <Card className="border-border bg-card">
        <CardContent className="p-5 sm:p-8">
          {submitError && (
            <ErrorState
              title="Could not save analysis"
              description={submitError}
              className="mb-6"
            />
          )}

          {effectiveTab === "ai" && (
            <div
              id="panel-ai"
              role="tabpanel"
              aria-labelledby="tab-ai"
              tabIndex={0}
            >
              {showAiReview ? (
                <AiReviewScreen
                  draftLines={draftLines}
                  inferred={inferred}
                  onChangeDraftLines={setDraftLines}
                  onChangeInferred={setInferred}
                  onBack={() => setShowAiReview(false)}
                  onConfirm={handleAiReviewConfirm}
                />
              ) : (
                <AiIntakePanel
                  description={description}
                  onDescriptionChange={setDescription}
                  onSuccess={handleAiSuccess}
                  onFallback={handleAiFallback}
                  onSwitchToManual={() => selectTab("manual")}
                />
              )}
            </div>
          )}

          {effectiveTab === "manual" && (
            <div
              id="panel-manual"
              role="tabpanel"
              aria-labelledby="tab-manual"
              tabIndex={0}
            >
              {fallbackAlert && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-medium">{fallbackAlert}</p>
                    {showPreservedDescription && description.trim() && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-semibold text-amber-900 underline-offset-2 hover:underline">
                          Your description
                        </summary>
                        <p className="mt-1.5 whitespace-pre-wrap rounded border border-amber-200/80 bg-white/70 p-2.5 text-xs text-foreground">
                          {description}
                        </p>
                      </details>
                    )}
                  </div>
                </div>
              )}

              <WizardProgress
                steps={MANUAL_STEPS}
                currentStep={currentStep}
                maxVisitedStep={maxVisitedStep}
                onStepClick={(idx) => {
                  setFieldErrors({});
                  setCurrentStep(idx);
                }}
              />

              <form onSubmit={handleManualSubmit} noValidate>
                {currentStep === 0 && (
                  <ModelsStep
                    lines={lines}
                    onChangeLine={handleChangeLine}
                    onAddLine={handleAddLine}
                    onRemoveLine={handleRemoveLine}
                    errors={fieldErrors}
                  />
                )}

                {currentStep === 1 && (
                  <TokenUsageStep
                    lines={lines}
                    onChangeLine={handleChangeLine}
                    errors={fieldErrors}
                  />
                )}

                {currentStep === 2 && (
                  <WorkloadStep
                    lines={lines}
                    onChangeLine={handleChangeLine}
                    errors={fieldErrors}
                  />
                )}

                {currentStep === 3 && (
                  <ReviewStep
                    analysisTitle={DEFAULT_REPORT_TITLE}
                    spendBand=""
                    lines={lines}
                    validationErrors={summaryErrors}
                    onJumpToStep={(idx) => setCurrentStep(idx)}
                  />
                )}

                <StepNavigation
                  currentStep={currentStep}
                  totalSteps={MANUAL_STEPS.length}
                  onBack={handleBack}
                  onNext={handleNext}
                  isSubmitting={isAnalyzing}
                />
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
