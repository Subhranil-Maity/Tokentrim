"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { getModel } from "@/data/pricing";
import { optimizeWorkload } from "@/lib/engine";
import {
  clearSavedReport,
  computeWorkloadSignature,
  resolveActiveReportId,
  saveReportRecord,
} from "@/lib/lead-client";
import {
  CALCULATOR_STORAGE_KEY,
  type StoredAnalysis,
} from "@/lib/meterline-helpers";
import { Workload, type WorkloadLine } from "@/lib/validation";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { ErrorState } from "@/components/shared/ErrorState";
import { WizardProgress, type WizardStepDef } from "./WizardProgress";
import { StepNavigation } from "./StepNavigation";
import { SpendingStep } from "./SpendingStep";
import { ModelsStep } from "./ModelsStep";
import { TokenUsageStep } from "./TokenUsageStep";
import { WorkloadStep } from "./WorkloadStep";
import { ReviewStep } from "./ReviewStep";

const STEPS: WizardStepDef[] = [
  { id: 0, shortTitle: "Spending", title: "Scope & spend" },
  { id: 1, shortTitle: "Models", title: "Providers & models" },
  { id: 2, shortTitle: "Tokens", title: "Volume & lengths" },
  { id: 3, shortTitle: "Workload", title: "Task & caching" },
  { id: 4, shortTitle: "Review", title: "Run analysis" },
];

const createDefaultLine = (index: number): WorkloadLine => ({
  label: index === 0 ? "Primary LLM Endpoint" : `Workload #${index + 1}`,
  provider: "openai",
  model: "gpt-6.3-astra",
  requestsPerMonth: 100_000,
  inputTokens: 2_000,
  outputTokens: 350,
  task: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.4,
  batchableShare: 0.0,
});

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

  // Also ensure every line references a known model in data/pricing.ts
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
  const [currentStep, setCurrentStep] = React.useState(0);
  const [maxVisitedStep, setMaxVisitedStep] = React.useState(0);
  const [analysisTitle, setAnalysisTitle] = React.useState(
    "Production AI Stack Audit"
  );
  const [spendBand, setSpendBand] = React.useState("1-5k");
  const [lines, setLines] = React.useState<WorkloadLine[]>([
    createDefaultLine(0),
  ]);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [titleError, setTitleError] = React.useState<string | undefined>();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);

  const handleChangeLine = (index: number, patch: Partial<WorkloadLine>) => {
    setLines((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
    // Clear errors on edited fields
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
    setLines((prev) => [...prev, createDefaultLine(prev.length)]);
  };

  const handleRemoveLine = (index: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
    setFieldErrors({});
  };

  const handleLoadPreset = (workload: Workload, title: string) => {
    setLines(workload.lines.map((l) => ({ ...l })));
    setAnalysisTitle(title);
    setFieldErrors({});
    setTitleError(undefined);
  };

  const validateStep = (step: number): boolean => {
    if (step === 0) {
      if (!analysisTitle.trim()) {
        setTitleError("Please enter a title for your analysis.");
        return false;
      }
      setTitleError(undefined);
      return true;
    }

    const { fieldErrors: allFieldErrors } = extractZodErrors({ lines });

    if (step === 1) {
      const stepKeys = Object.keys(allFieldErrors).filter(
        (k) => k.endsWith(".label") || k.endsWith(".provider") || k.endsWith(".model")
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

    if (step === 3) {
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
    if (!validateStep(currentStep)) return;
    const next = Math.min(STEPS.length - 1, currentStep + 1);
    setCurrentStep(next);
    setMaxVisitedStep((prev) => Math.max(prev, next));
  };

  const handleBack = () => {
    setFieldErrors({});
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!analysisTitle.trim()) {
      setTitleError("Please enter a title for your analysis.");
      setCurrentStep(0);
      return;
    }

    const { fieldErrors: allFieldErrors, summaryErrors } = extractZodErrors({
      lines,
    });
    if (summaryErrors.length > 0) {
      setFieldErrors(allFieldErrors);
      return;
    }

    const parsedWorkload = Workload.parse({ lines });
    const workloadSignature = computeWorkloadSignature(parsedWorkload);
    const report = optimizeWorkload(parsedWorkload);
    const createdAt = new Date().toISOString().slice(0, 10);
    setIsAnalyzing(true);

    // Re-use the stored report ID if the workload has not changed.
    const existingId = resolveActiveReportId(workloadSignature);
    if (existingId) {
      const stored: StoredAnalysis = {
        id: existingId,
        createdAt,
        title: analysisTitle.trim(),
        spendReference: spendBand,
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
        // Keep calculator working locally even when saving fails.
        clearSavedReport();
        const fallbackStored: StoredAnalysis = {
          id: "",
          createdAt,
          title: analysisTitle.trim(),
          spendReference: spendBand,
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
        title: analysisTitle.trim(),
        spendReference: spendBand,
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
        title: analysisTitle.trim(),
        spendReference: spendBand,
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

  const { summaryErrors } = extractZodErrors({ lines });

  if (isAnalyzing) {
    return <LoadingState />;
  }

  return (
    <div>
      <WizardProgress
        steps={STEPS}
        currentStep={currentStep}
        maxVisitedStep={maxVisitedStep}
        onStepClick={(idx) => {
          setFieldErrors({});
          setCurrentStep(idx);
        }}
      />

      <Card className="border-border bg-card">
        <CardContent className="p-5 sm:p-8">
          {submitError && (
            <ErrorState
              title="Could not save analysis"
              description={submitError}
              className="mb-6"
            />
          )}
          <form onSubmit={handleSubmit} noValidate>
            {currentStep === 0 && (
              <SpendingStep
                analysisTitle={analysisTitle}
                onTitleChange={(val) => {
                  setAnalysisTitle(val);
                  if (val.trim()) setTitleError(undefined);
                }}
                spendBand={spendBand}
                onSpendBandChange={setSpendBand}
                onLoadPreset={handleLoadPreset}
                titleError={titleError}
              />
            )}

            {currentStep === 1 && (
              <ModelsStep
                lines={lines}
                onChangeLine={handleChangeLine}
                onAddLine={handleAddLine}
                onRemoveLine={handleRemoveLine}
                errors={fieldErrors}
              />
            )}

            {currentStep === 2 && (
              <TokenUsageStep
                lines={lines}
                onChangeLine={handleChangeLine}
                errors={fieldErrors}
              />
            )}

            {currentStep === 3 && (
              <WorkloadStep
                lines={lines}
                onChangeLine={handleChangeLine}
                errors={fieldErrors}
              />
            )}

            {currentStep === 4 && (
              <ReviewStep
                analysisTitle={analysisTitle}
                spendBand={spendBand}
                lines={lines}
                validationErrors={summaryErrors}
                onJumpToStep={(idx) => setCurrentStep(idx)}
              />
            )}

            <StepNavigation
              currentStep={currentStep}
              totalSteps={STEPS.length}
              onBack={handleBack}
              onNext={handleNext}
              isSubmitting={isAnalyzing}
            />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
