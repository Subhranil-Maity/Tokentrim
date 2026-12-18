import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import type { LineOptimizationReport } from "@/lib/engine";
import {
  PROVIDER_LABELS,
  QUALITY_LABELS,
  TASK_LABELS,
} from "@/lib/meterline-helpers";

interface RecommendationCardProps {
  item: LineOptimizationReport;
}

export function RecommendationCard({ item }: RecommendationCardProps) {
  const { line, recommendedModel, currentModel, levers, options } = item;

  const leverNotes = [
    { label: "Model Right-Sizing", note: levers.downgrade.note, savings: levers.downgrade.savingsUsd },
    { label: "Prefix Caching", note: levers.caching.note, savings: levers.caching.savingsUsd },
    { label: "Batch API", note: levers.batch.note, savings: levers.batch.savingsUsd },
    { label: "Complexity Routing", note: levers.routing.note, savings: levers.routing.savingsUsd },
    { label: "Committed-Use", note: levers.committed.note, savings: levers.committed.savingsUsd },
  ];

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{TASK_LABELS[line.task]}</Badge>
              <Badge variant="secondary">{QUALITY_LABELS[line.quality]}</Badge>
              {item.alreadyEfficient && (
                <Badge variant="savings">Already efficient</Badge>
              )}
            </div>
            <CardTitle className="mt-2.5 text-lg">{line.label}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {currentModel.displayName} ({PROVIDER_LABELS[currentModel.provider]})
              <ArrowRight
                className="mx-1.5 inline size-3 text-muted-foreground"
                aria-hidden="true"
              />
              <span className="font-medium text-foreground">
                {recommendedModel.displayName} (
                {PROVIDER_LABELS[recommendedModel.provider]})
              </span>
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-muted-foreground">Committed monthly</p>
            <p className="text-xl font-semibold text-foreground">
              <CurrencyDisplay amount={item.committedMonthlyUsd} />
            </p>
            {!item.alreadyEfficient && (
              <p className="text-xs font-medium text-savings">
                Saves <CurrencyDisplay amount={item.totalSavingsUsd} suffix="/mo" /> (
                {Math.round(item.totalSavingsPct)}%)
              </p>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Suitability & volumes */}
        <div className="grid gap-3 rounded-md border border-border bg-background p-3.5 text-xs sm:grid-cols-3">
          <div>
            <span className="text-muted-foreground">Context window</span>
            <p className="mt-0.5 font-mono font-medium text-foreground">
              {recommendedModel.contextWindow.toLocaleString()} tokens
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Monthly volume</span>
            <p className="mt-0.5 font-mono font-medium text-foreground">
              {levers.current.volumes.monthlyInputM.toFixed(1)}M in /{" "}
              {levers.current.volumes.monthlyOutputM.toFixed(1)}M out
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">On-demand optimized</span>
            <p className="mt-0.5 font-mono font-medium text-foreground">
              <CurrencyDisplay amount={item.onDemandOptimizedMonthlyUsd} suffix="/mo" />
            </p>
          </div>
        </div>

        {/* Lever breakdown notes from engine */}
        <div>
          <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Optimization Breakdown
          </h4>
          <ul className="space-y-2 text-xs">
            {leverNotes.map((ln) => (
              <li
                key={ln.label}
                className="flex flex-col gap-1 rounded border border-border/70 bg-background px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2">
                  {ln.savings > 0 ? (
                    <CheckCircle2
                      className="mt-0.5 size-3.5 shrink-0 text-savings"
                      aria-hidden="true"
                    />
                  ) : (
                    <Info
                      className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <span className="font-medium text-foreground">
                      {ln.label}:{" "}
                    </span>
                    <span className="text-muted-foreground">{ln.note}</span>
                  </div>
                </div>
                <span
                  className={`shrink-0 font-mono font-medium tabular-nums ${
                    ln.savings > 0 ? "text-savings" : "text-muted-foreground"
                  }`}
                >
                  -<CurrencyDisplay amount={ln.savings} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Qualifying tier alternatives & trade-offs */}
        {options.length > 0 && (
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Qualifying Tier Options &amp; Trade-offs
            </h4>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {options.map((opt) => (
                <div
                  key={opt.model.id}
                  className={`rounded-md border p-3 text-xs ${
                    opt.model.id === recommendedModel.id
                      ? "border-primary/40 bg-indigo-50/40"
                      : "border-border bg-background"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground truncate">
                      {opt.model.displayName}
                    </span>
                    <span className="font-mono font-medium text-foreground shrink-0">
                      <CurrencyDisplay amount={opt.monthlyCostUsd} />
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {PROVIDER_LABELS[opt.model.provider]}
                  </p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    {opt.tradeOff}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
