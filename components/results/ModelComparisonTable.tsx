import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import type { LineOptimizationReport } from "@/lib/engine";
import { PROVIDER_LABELS, TASK_LABELS } from "@/lib/meterline-helpers";

interface ModelComparisonTableProps {
  lines: LineOptimizationReport[];
}

export function ModelComparisonTable({ lines }: ModelComparisonTableProps) {
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle>Model &amp; Cost Comparison</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Workload</TableHead>
              <TableHead>Existing Model</TableHead>
              <TableHead>Recommended Model</TableHead>
              <TableHead className="text-right">Input / 1M</TableHead>
              <TableHead className="text-right">Output / 1M</TableHead>
              <TableHead className="text-right">Baseline / mo</TableHead>
              <TableHead className="text-right">Optimized / mo</TableHead>
              <TableHead className="text-right">Est. Savings</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((item, idx) => {
              const sameModel =
                item.currentModel.id === item.recommendedModel.id;

              return (
                <TableRow key={`${item.line.label}-${idx}`}>
                  <TableCell>
                    <div className="font-medium text-foreground">
                      {item.line.label}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {TASK_LABELS[item.line.task]} &middot;{" "}
                      {item.line.requestsPerMonth.toLocaleString()} req/mo
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-foreground">
                      {item.currentModel.displayName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {PROVIDER_LABELS[item.currentModel.provider]}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-primary">
                        {item.recommendedModel.displayName}
                      </span>
                      {sameModel && (
                        <Badge variant="outline" className="text-[10px]">
                          Kept
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {PROVIDER_LABELS[item.recommendedModel.provider]}
                      {item.routedSmallModel &&
                        ` + ${item.routedSmallModel.displayName} cascade`}
                    </div>
                  </TableCell>

                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    <span className="text-muted-foreground">
                      ${item.levers.current.rates.inputPer1M}
                    </span>
                    <span className="mx-1 text-muted-foreground">&rarr;</span>
                    <span className="font-medium text-foreground">
                      ${item.levers.downgrade.selectedRates.inputPer1M}
                    </span>
                  </TableCell>

                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    <span className="text-muted-foreground">
                      ${item.levers.current.rates.outputPer1M}
                    </span>
                    <span className="mx-1 text-muted-foreground">&rarr;</span>
                    <span className="font-medium text-foreground">
                      ${item.levers.downgrade.selectedRates.outputPer1M}
                    </span>
                  </TableCell>

                  <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                    <CurrencyDisplay amount={item.baselineMonthlyUsd} />
                  </TableCell>

                  <TableCell className="text-right font-mono tabular-nums font-medium text-foreground">
                    <CurrencyDisplay amount={item.committedMonthlyUsd} />
                  </TableCell>

                  <TableCell className="text-right font-mono tabular-nums">
                    {item.alreadyEfficient ? (
                      <Badge variant="secondary" className="font-normal">
                        Already lean
                      </Badge>
                    ) : (
                      <div className="flex flex-col items-end">
                        <span className="font-semibold text-savings">
                          <CurrencyDisplay amount={item.totalSavingsUsd} />
                        </span>
                        <span className="text-[11px] text-emerald-700">
                          -{Math.round(item.totalSavingsPct)}%
                        </span>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
