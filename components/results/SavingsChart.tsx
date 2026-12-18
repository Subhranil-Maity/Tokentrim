"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatUsd } from "@/components/shared/CurrencyDisplay";
import type { LeverName, WorkloadOptimizationReport } from "@/lib/engine";
import { LEVER_LABELS } from "@/lib/meterline-helpers";

interface SavingsChartProps {
  report: WorkloadOptimizationReport;
}

export function SavingsChart({ report }: SavingsChartProps) {
  const { totals } = report;

  const spendComparisonData = [
    {
      name: "Current",
      amount: Math.round(totals.baselineMonthlyUsd),
      fill: "#78716C",
    },
    {
      name: "On-Demand Opt.",
      amount: Math.round(totals.onDemandOptimizedMonthlyUsd),
      fill: "#4338CA",
    },
    {
      name: "Committed Opt.",
      amount: Math.round(totals.committedMonthlyUsd),
      fill: "#059669",
    },
  ];

  const leverData = (Object.keys(totals.savingsByLever) as LeverName[]).map(
    (key) => ({
      name: LEVER_LABELS[key],
      shortName:
        key === "downgrade"
          ? "Right-size"
          : key === "caching"
          ? "Caching"
          : key === "batch"
          ? "Batch"
          : key === "routing"
          ? "Routing"
          : "Committed",
      amount: Math.round(totals.savingsByLever[key]),
    })
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Chart 1: Current vs Optimized Spending */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>Current vs. Optimized Monthly Spend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-60 w-full" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={spendComparisonData}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E5E5E0"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: "#666662" }}
                  axisLine={{ stroke: "#E5E5E0" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#666662" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value) => [formatUsd(Number(value ?? 0)), "Monthly Spend"]}
                  contentStyle={{
                    borderRadius: "6px",
                    border: "1px solid #E5E5E0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={64}>
                  {spendComparisonData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Accessible & mobile-friendly summary table */}
          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
            {spendComparisonData.map((item) => (
              <div key={item.name}>
                <dt className="text-muted-foreground">{item.name}</dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground tabular-nums">
                  {formatUsd(item.amount)}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {/* Chart 2: Savings Breakdown by Lever */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>Monthly Savings by Optimization Lever</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-60 w-full" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leverData}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E5E5E0"
                />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 12, fill: "#666662" }}
                  axisLine={{ stroke: "#E5E5E0" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#666662" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value) => [formatUsd(Number(value ?? 0)), "Monthly Savings"]}
                  contentStyle={{
                    borderRadius: "6px",
                    border: "1px solid #E5E5E0",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="amount"
                  fill="#4338CA"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Accessible & mobile-friendly summary list */}
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-xs sm:grid-cols-5">
            {leverData.map((item) => (
              <div key={item.name}>
                <dt className="text-muted-foreground truncate">{item.shortName}</dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground tabular-nums">
                  {formatUsd(item.amount)}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
