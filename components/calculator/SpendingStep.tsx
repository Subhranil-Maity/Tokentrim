import { Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { DEMO_WORKLOADS, type DemoScenarioKey } from "@/lib/meterline-helpers";
import type { Workload } from "@/lib/validation";
import { FormField } from "./FormField";

export const SPEND_BANDS = [
  { value: "<1k", label: "Under $1,000 / month", hint: "Early-stage or lean usage" },
  { value: "1-5k", label: "$1,000 – $5,000 / month", hint: "Growing production workloads" },
  { value: "5-20k", label: "$5,000 – $20,000 / month", hint: "Multi-feature AI product" },
  { value: "20k+", label: "$20,000+ / month", hint: "High-volume enterprise inference" },
] as const;

interface SpendingStepProps {
  analysisTitle: string;
  onTitleChange: (title: string) => void;
  spendBand: string;
  onSpendBandChange: (band: string) => void;
  onLoadPreset: (workload: Workload, title: string) => void;
  titleError?: string;
}

export function SpendingStep({
  analysisTitle,
  onTitleChange,
  spendBand,
  onSpendBandChange,
  onLoadPreset,
  titleError,
}: SpendingStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          1. Monthly spending &amp; analysis scope
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Name this audit and optionally indicate your approximate monthly AI
          bill. Exact costs are calculated from your token volumes in the next
          steps.
        </p>
      </div>

      <FormField
        id="analysis-title"
        label="Analysis title"
        description="Used as the heading on your results report."
        required
        error={titleError}
      >
        <Input
          id="analysis-title"
          value={analysisTitle}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="e.g., Q4 Production LLM Stack Audit"
          maxLength={80}
          aria-invalid={Boolean(titleError) || undefined}
        />
      </FormField>

      <div className="space-y-2.5">
        <span className="text-sm font-medium text-foreground">
          Approximate current monthly spend (optional context)
        </span>
        <RadioGroup
          value={spendBand}
          onValueChange={(val) => onSpendBandChange(String(val))}
          className="grid gap-2.5 sm:grid-cols-2"
        >
          {SPEND_BANDS.map((band) => {
            const isSelected = spendBand === band.value;
            return (
              <label
                key={band.value}
                className={`flex min-h-[56px] cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors ${
                  isSelected
                    ? "border-primary bg-indigo-50/50"
                    : "border-border bg-card hover:bg-muted/40"
                }`}
              >
                <RadioGroupItem value={band.value} className="mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">
                    {band.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {band.hint}
                  </span>
                </div>
              </label>
            );
          })}
        </RadioGroup>
      </div>

      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
          <span>Optional: prefill with an example stack</span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Load a realistic multi-workload configuration to explore the
          calculator, then customize any field.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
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
              onClick={() =>
                onLoadPreset(
                  DEMO_WORKLOADS[preset.key].workload,
                  DEMO_WORKLOADS[preset.key].title
                )
              }
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
