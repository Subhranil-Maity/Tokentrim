import { Check } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type WizardStepDef = {
  id: number;
  shortTitle: string;
  title: string;
};

interface WizardProgressProps {
  steps: WizardStepDef[];
  currentStep: number;
  onStepClick: (stepIndex: number) => void;
  maxVisitedStep: number;
}

export function WizardProgress({
  steps,
  currentStep,
  onStepClick,
  maxVisitedStep,
}: WizardProgressProps) {
  const pct = Math.round(((currentStep + 1) / steps.length) * 100);

  return (
    <div className="mb-8">
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="font-semibold uppercase tracking-wider text-primary">
          Step {currentStep + 1} of {steps.length}
        </span>
        <span className="font-mono text-muted-foreground">{pct}% complete</span>
      </div>

      <Progress value={pct} aria-label="Calculator progress" />

      <nav
        aria-label="Calculator steps"
        className={cn(
          "mt-4 grid gap-1.5 sm:gap-2",
          steps.length === 4 ? "grid-cols-4" : "grid-cols-5"
        )}
      >
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStep;
          const isCompleted = idx < currentStep;
          const isClickable = idx <= maxVisitedStep;

          return (
            <button
              key={step.id}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onStepClick(idx)}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex min-h-[44px] flex-col items-start justify-center rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCurrent &&
                  "border-primary bg-indigo-50/70 text-foreground",
                !isCurrent &&
                  isCompleted &&
                  "border-border bg-card text-foreground hover:bg-muted/60",
                !isCurrent &&
                  !isCompleted &&
                  isClickable &&
                  "border-border bg-card text-muted-foreground hover:bg-muted/60",
                !isClickable &&
                  "cursor-not-allowed border-border/60 bg-muted/30 text-muted-foreground/60"
              )}
            >
              <span className="flex items-center gap-1.5 text-[11px] font-semibold">
                {isCompleted ? (
                  <Check
                    className="size-3.5 text-savings"
                    aria-hidden="true"
                  />
                ) : (
                  <span className="font-mono">{idx + 1}.</span>
                )}
                <span className="hidden sm:inline truncate">
                  {step.shortTitle}
                </span>
              </span>
              <span className="mt-0.5 hidden text-xs text-muted-foreground lg:block truncate w-full">
                {step.title}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
