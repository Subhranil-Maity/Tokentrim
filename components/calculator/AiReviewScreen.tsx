"use client";

import * as React from "react";
import { ArrowLeft, Plus, Sparkles, Trash2 } from "lucide-react";
import { MODELS } from "@/data/pricing";
import {
  clearInferredFieldsForPatch,
  isFieldInferred,
  removeInferredLine,
  validateDraftWorkload,
  type DraftWorkloadLine,
  type InferredFieldMap,
} from "@/lib/intake-state";
import {
  PROVIDER_LABELS,
  QUALITY_LABELS,
  TASK_LABELS,
} from "@/lib/meterline-helpers";
import {
  Provider,
  Quality,
  Task,
  type Workload,
} from "@/lib/validation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FormField } from "./FormField";
import { ModelSearchSelect } from "./ModelSearchSelect";

interface AiReviewScreenProps {
  draftLines: DraftWorkloadLine[];
  inferred: InferredFieldMap;
  onChangeDraftLines: (lines: DraftWorkloadLine[]) => void;
  onChangeInferred: (inferred: InferredFieldMap) => void;
  onBack: () => void;
  onConfirm: (workload: Workload, inferred: InferredFieldMap) => void;
}

const PROVIDER_OPTIONS = Provider.options.map((p) => ({
  value: p,
  label: PROVIDER_LABELS[p],
}));

const TASK_OPTIONS = Task.options.map((t) => ({
  value: t,
  label: TASK_LABELS[t],
}));

const QUALITY_OPTIONS = Quality.options.map((q) => ({
  value: q,
  label: QUALITY_LABELS[q],
}));

function EstimatedBadge() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          type="button"
          className="inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
          aria-label="Estimated field: we guessed this, please check it."
        >
          <Badge variant="warning" className="gap-1">
            <Sparkles className="size-3" aria-hidden="true" />
            Estimated
          </Badge>
        </TooltipTrigger>
        <TooltipContent>We guessed this. Please check it.</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function LabelWithBadge({
  text,
  estimated,
}: {
  text: string;
  estimated: boolean;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span>{text}</span>
      {estimated && <EstimatedBadge />}
    </span>
  );
}

function parseIntInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9]/g, "");
  if (!cleaned) return 0;
  return Number.parseInt(cleaned, 10);
}

function parsePct(raw: string): number {
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n)) / 100;
}

export function AiReviewScreen({
  draftLines,
  inferred,
  onChangeDraftLines,
  onChangeInferred,
  onBack,
  onConfirm,
}: AiReviewScreenProps) {
  const validation = React.useMemo(
    () => validateDraftWorkload(draftLines),
    [draftLines]
  );

  const handlePatch = (
    index: number,
    patch: Partial<DraftWorkloadLine>
  ) => {
    const nextLines = draftLines.map((line, idx) =>
      idx === index ? { ...line, ...patch } : line
    );
    onChangeDraftLines(nextLines);
    onChangeInferred(clearInferredFieldsForPatch(inferred, index, patch));
  };

  const handleProviderChange = (index: number, provider: Provider) => {
    const firstModel = MODELS.find((m) => m.provider === provider);
    handlePatch(index, {
      provider,
      model: firstModel ? firstModel.id : null,
    });
  };

  const handleAddLine = () => {
    if (draftLines.length >= 8) return;
    onChangeDraftLines([
      ...draftLines,
      {
        label: `Workload #${draftLines.length + 1}`,
        provider: "openai",
        model: "gpt-6.2-sol",
        requestsPerMonth: 10_000,
        inputTokens: 1_000,
        outputTokens: 300,
        task: "chat",
        quality: "good_enough",
        cachedPrefixShare: 0,
        batchableShare: 0,
      },
    ]);
  };

  const handleRemoveLine = (index: number) => {
    if (draftLines.length <= 1) return;
    onChangeDraftLines(draftLines.filter((_, idx) => idx !== index));
    onChangeInferred(removeInferredLine(inferred, index));
  };

  const handleConfirm = () => {
    if (!validation.valid || !validation.workload) return;
    onConfirm(validation.workload, inferred);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Check what we understood
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review every line below before calculating costs. Fields marked{" "}
            <span className="font-medium text-foreground">Estimated</span> were
            guessed from your description—editing a field clears its badge.
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          {draftLines.length} / 8 workloads
        </span>
      </div>

      <div className="space-y-4">
        {draftLines.map((line, index) => {
          const e = (field: string) =>
            validation.fieldErrors[`lines.${index}.${field}`];
          const est = (field: string) =>
            isFieldInferred(inferred, index, field);

          return (
            <div
              key={index}
              className="rounded-lg border border-border bg-background p-4 sm:p-5"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Workload #{index + 1}
                </span>
                {draftLines.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveLine(index)}
                    aria-label={`Remove workload ${index + 1}`}
                    className="h-9 gap-1.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  id={`review-${index}-label`}
                  label="Workload name"
                  required
                  error={e("label")}
                >
                  <div className="space-y-1">
                    {est("label") && <EstimatedBadge />}
                    <Input
                      id={`review-${index}-label`}
                      value={line.label}
                      onChange={(ev) =>
                        handlePatch(index, { label: ev.target.value })
                      }
                      maxLength={60}
                      aria-invalid={Boolean(e("label")) || undefined}
                    />
                  </div>
                </FormField>

                <FormField
                  id={`review-${index}-provider`}
                  label="Provider"
                  required
                  error={e("provider")}
                >
                  <div className="space-y-1">
                    {est("provider") && <EstimatedBadge />}
                    <Select
                      id={`review-${index}-provider`}
                      value={line.provider}
                      onChange={(ev) =>
                        handleProviderChange(
                          index,
                          ev.target.value as Provider
                        )
                      }
                      options={PROVIDER_OPTIONS}
                      aria-invalid={Boolean(e("provider")) || undefined}
                    />
                  </div>
                </FormField>

                <FormField
                  id={`review-${index}-model`}
                  label="Model"
                  required
                  error={e("model")}
                >
                  <div className="space-y-1">
                    {est("model") && <EstimatedBadge />}
                    <ModelSearchSelect
                      id={`review-${index}-model`}
                      provider={line.provider}
                      value={line.model ?? ""}
                      onChange={(modelId) =>
                        handlePatch(index, { model: modelId })
                      }
                      hasError={Boolean(e("model"))}
                    />
                  </div>
                </FormField>

                <FormField
                  id={`review-${index}-requests`}
                  label="Requests / month"
                  required
                  error={e("requestsPerMonth")}
                >
                  <div className="space-y-1">
                    {est("requestsPerMonth") && <EstimatedBadge />}
                    <Input
                      id={`review-${index}-requests`}
                      type="number"
                      min={1}
                      max={1_000_000_000}
                      value={line.requestsPerMonth}
                      onChange={(ev) =>
                        handlePatch(index, {
                          requestsPerMonth: parseIntInput(ev.target.value),
                        })
                      }
                      className="font-mono"
                      aria-invalid={Boolean(e("requestsPerMonth")) || undefined}
                    />
                  </div>
                </FormField>

                <FormField
                  id={`review-${index}-input-tokens`}
                  label="Avg input tokens / req"
                  required
                  error={e("inputTokens")}
                >
                  <div className="space-y-1">
                    {est("inputTokens") && <EstimatedBadge />}
                    <Input
                      id={`review-${index}-input-tokens`}
                      type="number"
                      min={1}
                      max={1_000_000}
                      value={line.inputTokens}
                      onChange={(ev) =>
                        handlePatch(index, {
                          inputTokens: parseIntInput(ev.target.value),
                        })
                      }
                      className="font-mono"
                      aria-invalid={Boolean(e("inputTokens")) || undefined}
                    />
                  </div>
                </FormField>

                <FormField
                  id={`review-${index}-output-tokens`}
                  label="Avg output tokens / req"
                  required
                  error={e("outputTokens")}
                >
                  <div className="space-y-1">
                    {est("outputTokens") && <EstimatedBadge />}
                    <Input
                      id={`review-${index}-output-tokens`}
                      type="number"
                      min={1}
                      max={200_000}
                      value={line.outputTokens}
                      onChange={(ev) =>
                        handlePatch(index, {
                          outputTokens: parseIntInput(ev.target.value),
                        })
                      }
                      className="font-mono"
                      aria-invalid={Boolean(e("outputTokens")) || undefined}
                    />
                  </div>
                </FormField>

                <FormField
                  id={`review-${index}-task`}
                  label="Task category"
                  required
                  error={e("task")}
                >
                  <div className="space-y-1">
                    {est("task") && <EstimatedBadge />}
                    <Select
                      id={`review-${index}-task`}
                      value={line.task}
                      onChange={(ev) =>
                        handlePatch(index, { task: ev.target.value as Task })
                      }
                      options={TASK_OPTIONS}
                      aria-invalid={Boolean(e("task")) || undefined}
                    />
                  </div>
                </FormField>

                <FormField
                  id={`review-${index}-quality`}
                  label="Quality requirement"
                  required
                  error={e("quality")}
                >
                  <div className="space-y-1">
                    {est("quality") && <EstimatedBadge />}
                    <Select
                      id={`review-${index}-quality`}
                      value={line.quality}
                      onChange={(ev) =>
                        handlePatch(index, {
                          quality: ev.target.value as Quality,
                        })
                      }
                      options={QUALITY_OPTIONS}
                      aria-invalid={Boolean(e("quality")) || undefined}
                    />
                  </div>
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    id={`review-${index}-cache`}
                    label="Cached prefix (%)"
                    error={e("cachedPrefixShare")}
                  >
                    <div className="space-y-1">
                      <LabelWithBadge
                        text=""
                        estimated={est("cachedPrefixShare")}
                      />
                      <Input
                        id={`review-${index}-cache`}
                        type="number"
                        min={0}
                        max={100}
                        value={Math.round(line.cachedPrefixShare * 100)}
                        onChange={(ev) =>
                          handlePatch(index, {
                            cachedPrefixShare: parsePct(ev.target.value),
                          })
                        }
                        className="font-mono"
                        aria-invalid={
                          Boolean(e("cachedPrefixShare")) || undefined
                        }
                      />
                    </div>
                  </FormField>

                  <FormField
                    id={`review-${index}-batch`}
                    label="Batchable (%)"
                    error={e("batchableShare")}
                  >
                    <div className="space-y-1">
                      <LabelWithBadge
                        text=""
                        estimated={est("batchableShare")}
                      />
                      <Input
                        id={`review-${index}-batch`}
                        type="number"
                        min={0}
                        max={100}
                        value={Math.round(line.batchableShare * 100)}
                        onChange={(ev) =>
                          handlePatch(index, {
                            batchableShare: parsePct(ev.target.value),
                          })
                        }
                        className="font-mono"
                        aria-invalid={Boolean(e("batchableShare")) || undefined}
                      />
                    </div>
                  </FormField>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {draftLines.length < 8 && (
        <Button
          type="button"
          variant="outline"
          onClick={handleAddLine}
          className="h-11 w-full gap-2 border-dashed sm:w-auto"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add another workload
        </Button>
      )}

      {!validation.valid && (
        <p role="alert" className="text-xs font-medium text-destructive">
          Please fix the highlighted fields (including choosing a model for any
          blank row) before continuing.
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="h-11 w-full gap-2 sm:w-auto"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to description
        </Button>

        <Button
          type="button"
          onClick={handleConfirm}
          disabled={!validation.valid}
          className="h-11 w-full px-6 sm:w-auto"
        >
          These look right, show my results
        </Button>
      </div>
    </div>
  );
}
