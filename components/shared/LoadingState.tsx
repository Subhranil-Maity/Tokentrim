import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  title?: string;
  description?: string;
  className?: string;
}

export function LoadingState({
  title = "Running deterministic cost analysis",
  description = "Evaluating model tiers, prefix caching, batch eligibility, and cascade routing...",
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-border bg-card px-6 py-12 text-center",
        className
      )}
    >
      <Loader2
        className="size-7 animate-spin text-primary"
        aria-hidden="true"
      />
      <p className="mt-4 text-base font-medium text-foreground">{title}</p>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
