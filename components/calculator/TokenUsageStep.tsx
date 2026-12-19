import { getModel } from "@/data/pricing";
import type { WorkloadLine } from "@/lib/validation";
import { Input } from "@/components/ui/input";
import { FormField } from "./FormField";

interface TokenUsageStepProps {
  lines: WorkloadLine[];
  onChangeLine: (index: number, patch: Partial<WorkloadLine>) => void;
  errors: Record<string, string>;
}

function formatMillions(tokens: number): string {
  const m = tokens / 1_000_000;
  if (m >= 1) return `${m.toFixed(2)}M`;
  return `${Math.round(tokens / 1_000).toLocaleString()}K`;
}

export function TokenUsageStep({
  lines,
  onChangeLine,
  errors,
}: TokenUsageStepProps) {
  const parseIntInput = (raw: string): number => {
    const cleaned = raw.replace(/[^0-9]/g, "");
    if (!cleaned) return 0;
    return Number.parseInt(cleaned, 10);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          3. Monthly token usage
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter monthly request volume and average input/output tokens per
          request. Long-context surcharges are automatically detected from
          input length.
        </p>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => {
          const model = getModel(line.model);
          const reqError = errors[`lines.${index}.requestsPerMonth`];
          const inError = errors[`lines.${index}.inputTokens`];
          const outError = errors[`lines.${index}.outputTokens`];

          const monthlyIn = line.requestsPerMonth * line.inputTokens;
          const monthlyOut = line.requestsPerMonth * line.outputTokens;
          const exceedsLongContext =
            model?.longContextThreshold !== null &&
            model?.longContextThreshold !== undefined &&
            line.inputTokens > model.longContextThreshold;

          return (
            <div
              key={index}
              className="rounded-lg border border-border bg-background p-4 sm:p-5"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {line.label || `Workload #${index + 1}`}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {model ? model.displayName : line.model}
                  </p>
                </div>
                <div className="font-mono text-xs text-muted-foreground">
                  {formatMillions(monthlyIn)} in / {formatMillions(monthlyOut)}{" "}
                  out per mo
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  id={`line-${index}-requests`}
                  label="Requests / month"
                  description={`Exact request count/mo (e.g., 100,000 = 100K/mo).`}
                  required
                  error={reqError}
                >
                  <Input
                    id={`line-${index}-requests`}
                    type="number"
                    min={0}
                    max={1_000_000_000}
                    step={1000}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      onChangeLine(index, {
                        requestsPerMonth: parseIntInput(e.target.value),
                      })
                    }
                    aria-invalid={Boolean(reqError) || undefined}
                    className="font-mono"
                  />
                </FormField>

                <FormField
                  id={`line-${index}-input-tokens`}
                  label="Avg input tokens / req"
                  description={`Exact tokens per request, not millions (1–1,000,000). Monthly total: ${formatMillions(monthlyIn)} tokens.`}
                  tooltip="Includes system prompt, context/RAG documents, and user message. Enter e.g. 2000 for 2K tokens/req."
                  required
                  error={inError}
                >
                  <Input
                    id={`line-${index}-input-tokens`}
                    type="number"
                    min={1}
                    max={1_000_000}
                    step={100}
                    value={line.inputTokens}
                    onChange={(e) =>
                      onChangeLine(index, {
                        inputTokens: parseIntInput(e.target.value),
                      })
                    }
                    aria-invalid={Boolean(inError) || undefined}
                    className="font-mono"
                  />
                </FormField>

                <FormField
                  id={`line-${index}-output-tokens`}
                  label="Avg output tokens / req"
                  description={`Exact tokens per request, not millions (1–200,000). Monthly total: ${formatMillions(monthlyOut)} tokens.`}
                  tooltip="Generated completion tokens per request. Enter e.g. 350 for 350 tokens/req."
                  required
                  error={outError}
                >
                  <Input
                    id={`line-${index}-output-tokens`}
                    type="number"
                    min={1}
                    max={200_000}
                    step={50}
                    value={line.outputTokens}
                    onChange={(e) =>
                      onChangeLine(index, {
                        outputTokens: parseIntInput(e.target.value),
                      })
                    }
                    aria-invalid={Boolean(outError) || undefined}
                    className="font-mono"
                  />
                </FormField>
              </div>

              {exceedsLongContext && model?.longContextThreshold && (
                <p className="mt-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Input length exceeds {model.displayName}&apos;s{" "}
                  {model.longContextThreshold.toLocaleString()}-token standard
                  threshold; long-context surcharge rates will be applied.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
