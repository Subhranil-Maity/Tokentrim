import { CheckCircle2, AlertCircle } from "lucide-react";
import { getModel } from "@/data/pricing";
import {
  PROVIDER_LABELS,
  QUALITY_LABELS,
  TASK_LABELS,
} from "@/lib/meterline-helpers";
import type { WorkloadLine } from "@/lib/validation";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ReviewStepProps {
  analysisTitle: string;
  spendBand: string;
  lines: WorkloadLine[];
  validationErrors: string[];
  onJumpToStep: (stepIndex: number) => void;
}

export function ReviewStep({
  analysisTitle,
  spendBand,
  lines,
  validationErrors,
  onJumpToStep,
}: ReviewStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          5. Review &amp; run analysis
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Confirm your workload inputs below. Submitting runs Meterline&apos;s
          deterministic 5-lever optimization engine directly in your browser.
        </p>
      </div>

      {validationErrors.length > 0 ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50/70 p-4 text-sm text-red-950"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="size-4 text-destructive" aria-hidden="true" />
            <span>Please resolve the following before running analysis:</span>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-red-900">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-savings-muted/70 px-4 py-3 text-sm text-emerald-950">
          <CheckCircle2
            className="size-4 shrink-0 text-savings"
            aria-hidden="true"
          />
          <span>
            All {lines.length} workload{lines.length > 1 ? "s" : ""} passed Zod
            schema validation. Ready to analyze.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-3.5">
        <div>
          <span className="text-xs text-muted-foreground">Analysis title</span>
          <p className="text-sm font-semibold text-foreground">
            {analysisTitle || "Untitled AI Stack Audit"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {spendBand && (
            <Badge variant="outline">Spend context: {spendBand}</Badge>
          )}
          <button
            type="button"
            onClick={() => onJumpToStep(0)}
            className="text-xs font-medium text-primary hover:underline"
          >
            Edit workloads
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Workload</TableHead>
              <TableHead>Provider &amp; Model</TableHead>
              <TableHead className="text-right">Requests/mo</TableHead>
              <TableHead className="text-right">In / Out Tokens</TableHead>
              <TableHead>Task &amp; Tier</TableHead>
              <TableHead className="text-right">Cache / Batch</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((line, idx) => {
              const model = getModel(line.model);
              return (
                <TableRow key={idx}>
                  <TableCell className="font-medium text-foreground">
                    {line.label || `Workload #${idx + 1}`}
                  </TableCell>
                  <TableCell>
                    <div className="text-foreground">
                      {model ? model.displayName : line.model}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {PROVIDER_LABELS[line.provider]}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {line.requestsPerMonth.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums text-xs">
                    {line.inputTokens.toLocaleString()} /{" "}
                    {line.outputTokens.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-medium text-foreground">
                      {TASK_LABELS[line.task]}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {QUALITY_LABELS[line.quality]}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {Math.round(line.cachedPrefixShare * 100)}% /{" "}
                    {Math.round(line.batchableShare * 100)}%
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
