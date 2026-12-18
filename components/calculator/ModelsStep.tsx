import { Plus, Trash2 } from "lucide-react";
import { MODELS } from "@/data/pricing";
import { PROVIDER_LABELS } from "@/lib/meterline-helpers";
import { Provider, type WorkloadLine } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormField } from "./FormField";
import { ModelSearchSelect } from "./ModelSearchSelect";

interface ModelsStepProps {
  lines: WorkloadLine[];
  onChangeLine: (index: number, patch: Partial<WorkloadLine>) => void;
  onAddLine: () => void;
  onRemoveLine: (index: number) => void;
  errors: Record<string, string>;
}

const PROVIDER_OPTIONS = Provider.options.map((p) => ({
  value: p,
  label: PROVIDER_LABELS[p],
}));

export function ModelsStep({
  lines,
  onChangeLine,
  onAddLine,
  onRemoveLine,
  errors,
}: ModelsStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            2. Current providers &amp; models
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Add between 1 and 8 AI workloads. Each line represents a distinct
            feature, endpoint, or model in your stack.
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          {lines.length} / 8 workloads
        </span>
      </div>

      <div className="space-y-4">
        {lines.map((line, index) => {
          const labelError = errors[`lines.${index}.label`];
          const providerError = errors[`lines.${index}.provider`];
          const modelError = errors[`lines.${index}.model`];

          const handleProviderChange = (newProvider: Provider) => {
            const firstModel = MODELS.find((m) => m.provider === newProvider);
            onChangeLine(index, {
              provider: newProvider,
              model: firstModel ? firstModel.id : "",
            });
          };

          return (
            <div
              key={index}
              className="rounded-lg border border-border bg-background p-4 sm:p-5"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Workload #{index + 1}
                </span>
                {lines.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemoveLine(index)}
                    aria-label={`Remove workload ${index + 1}`}
                    className="h-9 gap-1.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  id={`line-${index}-label`}
                  label="Workload name"
                  required
                  error={labelError}
                >
                  <Input
                    id={`line-${index}-label`}
                    value={line.label}
                    onChange={(e) =>
                      onChangeLine(index, { label: e.target.value })
                    }
                    placeholder="e.g., Support Chat"
                    maxLength={60}
                    aria-invalid={Boolean(labelError) || undefined}
                  />
                </FormField>

                <FormField
                  id={`line-${index}-provider`}
                  label="Current provider"
                  required
                  error={providerError}
                >
                  <Select
                    id={`line-${index}-provider`}
                    value={line.provider}
                    onChange={(e) =>
                      handleProviderChange(e.target.value as Provider)
                    }
                    options={PROVIDER_OPTIONS}
                    aria-invalid={Boolean(providerError) || undefined}
                  />
                </FormField>

                <FormField
                  id={`line-${index}-model`}
                  label="Current model"
                  tooltip="Includes both current and legacy models so we can price your exact baseline."
                  required
                  error={modelError}
                >
                  <ModelSearchSelect
                    id={`line-${index}-model`}
                    provider={line.provider}
                    value={line.model}
                    onChange={(modelId) =>
                      onChangeLine(index, { model: modelId })
                    }
                    hasError={Boolean(modelError)}
                  />
                </FormField>
              </div>
            </div>
          );
        })}
      </div>

      {lines.length < 8 && (
        <Button
          type="button"
          variant="outline"
          onClick={onAddLine}
          className="h-11 w-full gap-2 border-dashed sm:w-auto"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add another workload
        </Button>
      )}
    </div>
  );
}
