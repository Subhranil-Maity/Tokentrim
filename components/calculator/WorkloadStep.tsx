import {
  QUALITY_DESCRIPTIONS,
  QUALITY_LABELS,
  TASK_DESCRIPTIONS,
  TASK_LABELS,
} from "@/lib/meterline-helpers";
import { Quality, Task, type WorkloadLine } from "@/lib/validation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormField } from "./FormField";

interface WorkloadStepProps {
  lines: WorkloadLine[];
  onChangeLine: (index: number, patch: Partial<WorkloadLine>) => void;
  errors: Record<string, string>;
}

const TASK_OPTIONS = Task.options.map((t) => ({
  value: t,
  label: TASK_LABELS[t],
}));

const QUALITY_OPTIONS = Quality.options.map((q) => ({
  value: q,
  label: QUALITY_LABELS[q],
}));

export function WorkloadStep({
  lines,
  onChangeLine,
  errors,
}: WorkloadStepProps) {
  const parsePct = (raw: string): number => {
    const n = Number.parseFloat(raw);
    if (!Number.isFinite(n)) return 0;
    return Math.min(100, Math.max(0, n)) / 100;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          4. Workload characteristics
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Specify task type, minimum acceptable quality tier, and how much of
          your traffic can leverage prompt caching or asynchronous batch APIs.
        </p>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => {
          const taskError = errors[`lines.${index}.task`];
          const qualityError = errors[`lines.${index}.quality`];
          const cacheError = errors[`lines.${index}.cachedPrefixShare`];
          const batchError = errors[`lines.${index}.batchableShare`];

          const cachePct = Math.round(line.cachedPrefixShare * 100);
          const batchPct = Math.round(line.batchableShare * 100);

          return (
            <div
              key={index}
              className="rounded-lg border border-border bg-background p-4 sm:p-5"
            >
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-foreground">
                  {line.label || `Workload #${index + 1}`}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {TASK_DESCRIPTIONS[line.task]}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id={`line-${index}-task`}
                  label="Task category"
                  tooltip="Determines which models are benchmark-eligible and the complexity routing split."
                  required
                  error={taskError}
                >
                  <Select
                    id={`line-${index}-task`}
                    value={line.task}
                    onChange={(e) =>
                      onChangeLine(index, { task: e.target.value as Task })
                    }
                    options={TASK_OPTIONS}
                    aria-invalid={Boolean(taskError) || undefined}
                  />
                </FormField>

                <FormField
                  id={`line-${index}-quality`}
                  label="Quality requirement"
                  description={QUALITY_DESCRIPTIONS[line.quality]}
                  required
                  error={qualityError}
                >
                  <Select
                    id={`line-${index}-quality`}
                    value={line.quality}
                    onChange={(e) =>
                      onChangeLine(index, {
                        quality: e.target.value as Quality,
                      })
                    }
                    options={QUALITY_OPTIONS}
                    aria-invalid={Boolean(qualityError) || undefined}
                  />
                </FormField>

                <FormField
                  id={`line-${index}-cache`}
                  label="Repeated prompt prefix (%)"
                  description="Share of input tokens repeated across requests (system prompt, few-shot examples, or shared docs)."
                  tooltip="0% = no caching; 70% = 70% of input tokens are a stable prefix."
                  error={cacheError}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={cachePct}
                      onChange={(e) =>
                        onChangeLine(index, {
                          cachedPrefixShare: parsePct(e.target.value),
                        })
                      }
                      aria-label={`Repeated prompt prefix percentage for ${line.label || `Workload ${index + 1}`}`}
                      className="h-2 w-full cursor-pointer accent-primary"
                    />
                    <Input
                      id={`line-${index}-cache`}
                      type="number"
                      min={0}
                      max={100}
                      value={cachePct}
                      onChange={(e) =>
                        onChangeLine(index, {
                          cachedPrefixShare: parsePct(e.target.value),
                        })
                      }
                      className="w-20 shrink-0 text-right font-mono"
                    />
                  </div>
                </FormField>

                <FormField
                  id={`line-${index}-batch`}
                  label="Async / batchable share (%)"
                  description="Share of requests that can tolerate asynchronous 24-hour batch processing."
                  tooltip="Applies only if the recommended model supports a Batch API."
                  error={batchError}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={batchPct}
                      onChange={(e) =>
                        onChangeLine(index, {
                          batchableShare: parsePct(e.target.value),
                        })
                      }
                      aria-label={`Batchable share percentage for ${line.label || `Workload ${index + 1}`}`}
                      className="h-2 w-full cursor-pointer accent-primary"
                    />
                    <Input
                      id={`line-${index}-batch`}
                      type="number"
                      min={0}
                      max={100}
                      value={batchPct}
                      onChange={(e) =>
                        onChangeLine(index, {
                          batchableShare: parsePct(e.target.value),
                        })
                      }
                      className="w-20 shrink-0 text-right font-mono"
                    />
                  </div>
                </FormField>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
