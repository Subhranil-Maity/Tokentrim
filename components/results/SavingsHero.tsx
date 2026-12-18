import { ArrowDownRight, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import type { WorkloadOptimizationReport } from "@/lib/engine";
import { getSavingsScenarioTier } from "@/lib/meterline-helpers";

interface SavingsHeroProps {
  report: WorkloadOptimizationReport;
}

export function SavingsHero({ report }: SavingsHeroProps) {
  const { totals, lines } = report;
  const annualSavings = totals.totalSavingsUsd * 12;
  const allEfficient = lines.every((l) => l.alreadyEfficient);
  const tier = getSavingsScenarioTier(totals.totalSavingsUsd, allEfficient);

  const reductionPct = Math.round(totals.totalSavingsPct);

  return (
    <Card
      className={
        tier === "low"
          ? "border-border bg-card"
          : "border-emerald-200 bg-gradient-to-br from-card via-card to-emerald-50/40"
      }
    >
      <CardContent className="p-6 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {tier === "low" ? (
                <>
                  <ShieldCheck
                    className="size-4 text-savings"
                    aria-hidden="true"
                  />
                  <span>Stack Efficiency Assessment</span>
                </>
              ) : (
                <>
                  <ArrowDownRight
                    className="size-4 text-savings"
                    aria-hidden="true"
                  />
                  <span>Estimated Monthly Savings Opportunity</span>
                </>
              )}
            </div>

            {tier === "low" ? (
              <div className="mt-3">
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  You&apos;re already running a lean AI stack.
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Your current models are already at or near the lowest-cost
                  option for your quality tier. Estimated additional savings:{" "}
                  <CurrencyDisplay
                    amount={totals.totalSavingsUsd}
                    className="font-semibold text-foreground"
                    suffix="/mo"
                  />
                  .
                </p>
              </div>
            ) : (
              <div className="mt-3">
                <div className="flex flex-wrap items-baseline gap-3">
                  <CurrencyDisplay
                    amount={totals.totalSavingsUsd}
                    className="text-4xl font-semibold tracking-tight text-savings sm:text-5xl"
                  />
                  <span className="text-base font-medium text-muted-foreground">
                    / month
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-savings-muted px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    -{reductionPct}% estimated reduction
                  </span>
                </div>
                <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
                  That represents{" "}
                  <CurrencyDisplay
                    amount={annualSavings}
                    className="font-semibold text-foreground"
                  />{" "}
                  in annualized savings across {lines.length} analyzed workload
                  {lines.length === 1 ? "" : "s"}.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5">
            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Current monthly spend
              </p>
              <p className="mt-1.5 text-xl font-semibold text-foreground sm:text-2xl">
                <CurrencyDisplay amount={totals.baselineMonthlyUsd} />
              </p>
            </div>

            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Optimized (committed)
              </p>
              <p className="mt-1.5 text-xl font-semibold text-foreground sm:text-2xl">
                <CurrencyDisplay amount={totals.committedMonthlyUsd} />
              </p>
            </div>

            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-xs font-medium text-muted-foreground">
                On-demand optimized
              </p>
              <p className="mt-1.5 text-xl font-semibold text-foreground sm:text-2xl">
                <CurrencyDisplay amount={totals.onDemandOptimizedMonthlyUsd} />
              </p>
            </div>

            <div className="rounded-md border border-border bg-background p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Annualized savings
              </p>
              <p className="mt-1.5 text-xl font-semibold text-savings sm:text-2xl">
                <CurrencyDisplay amount={annualSavings} />
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
