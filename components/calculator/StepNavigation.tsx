import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StepNavigationProps {
  currentStep: number;
  totalSteps: number;
  onBack: () => void;
  onNext: () => void;
  isSubmitting?: boolean;
}

export function StepNavigation({
  currentStep,
  totalSteps,
  onBack,
  onNext,
  isSubmitting = false,
}: StepNavigationProps) {
  const isFirst = currentStep === 0;
  const isLast = currentStep === totalSteps - 1;

  return (
    <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {!isFirst && (
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={isSubmitting}
            className="h-11 w-full gap-2 px-4 sm:w-auto"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back
          </Button>
        )}
      </div>

      <Button
        type={isLast ? "submit" : "button"}
        onClick={isLast ? undefined : onNext}
        disabled={isSubmitting}
        className="h-11 w-full gap-2 px-6 sm:w-auto"
      >
        {isLast ? (
          <>
            <Play className="size-4" aria-hidden="true" />
            {isSubmitting ? "Analyzing workloads..." : "Run cost analysis"}
          </>
        ) : (
          <>
            Continue
            <ArrowRight className="size-4" aria-hidden="true" />
          </>
        )}
      </Button>
    </div>
  );
}
