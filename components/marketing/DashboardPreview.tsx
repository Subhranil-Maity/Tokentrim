import Link from "next/link";
import { ArrowDownRight, ArrowRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const PREVIEW_ROWS = [
  {
    workload: "Support Triage",
    current: "GPT-6.3 Astra",
    recommended: "Gemini 4 Hydrogen",
    before: "$1,420",
    after: "$410",
    savings: "-71%",
  },
  {
    workload: "Document Extraction",
    current: "Claude Opus 5.5",
    recommended: "Gemini 3.8 Flash",
    before: "$1,080",
    after: "$390",
    savings: "-64%",
  },
  {
    workload: "Internal Docs RAG",
    current: "GPT-6.2 Sol",
    recommended: "Mistral Large 4",
    before: "$700",
    after: "$380",
    savings: "-46%",
  },
];

export function DashboardPreview() {
  return (
    <Card
      id="product"
      className="overflow-hidden border-border bg-card shadow-sm"
      aria-label="Illustrative product dashboard preview"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-savings" aria-hidden="true" />
          <span className="font-mono text-xs font-medium text-foreground">
            meterline / audit-preview
          </span>
        </div>
        <Badge variant="outline" className="text-[11px] font-normal text-muted-foreground">
          Illustrative example
        </Badge>
      </div>

      <div className="p-4 sm:p-6">
        {/* Top metrics */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-border bg-background p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Current monthly spend
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              $3,200
              <span className="text-xs font-normal text-muted-foreground">/mo</span>
            </p>
          </div>

          <div className="rounded-md border border-emerald-200 bg-savings-muted/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-emerald-900">
                Potential monthly savings
              </p>
              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <ArrowDownRight className="size-3" aria-hidden="true" />
                63%
              </span>
            </div>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-emerald-800">
              $2,020
              <span className="text-xs font-normal text-emerald-700">/mo</span>
            </p>
          </div>

          <div className="rounded-md border border-border bg-background p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Optimized monthly spend
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              $1,180
              <span className="text-xs font-normal text-muted-foreground">/mo</span>
            </p>
          </div>
        </div>

        {/* Savings visualization bar */}
        <div className="mt-5 rounded-md border border-border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">
              Monthly spend reduction breakdown
            </span>
            <span className="font-mono text-muted-foreground">
              $24,240 estimated annual savings
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Current baseline</span>
                <span className="font-mono tabular-nums text-foreground">$3,200/mo</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-secondary">
                <div className="h-full w-full rounded-full bg-neutral-400" />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Optimized stack (right-sizing + caching + routing)</span>
                <span className="font-mono tabular-nums text-savings font-medium">
                  $1,180/mo
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-secondary">
                <div className="h-full w-[37%] rounded-full bg-savings" />
              </div>
            </div>
          </div>
        </div>

        {/* Model comparison preview */}
        <div className="mt-5 overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">Workload</th>
                <th className="px-3.5 py-2.5 font-medium">Current Model</th>
                <th className="px-3.5 py-2.5 font-medium">Recommended</th>
                <th className="px-3.5 py-2.5 text-right font-medium">Before</th>
                <th className="px-3.5 py-2.5 text-right font-medium">After</th>
                <th className="px-3.5 py-2.5 text-right font-medium">Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {PREVIEW_ROWS.map((row) => (
                <tr key={row.workload}>
                  <td className="px-3.5 py-2.5 font-medium text-foreground whitespace-nowrap">
                    {row.workload}
                  </td>
                  <td className="px-3.5 py-2.5 text-muted-foreground whitespace-nowrap">
                    {row.current}
                  </td>
                  <td className="px-3.5 py-2.5 font-medium text-primary whitespace-nowrap">
                    {row.recommended}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-muted-foreground">
                    {row.before}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-foreground">
                    {row.after}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-medium text-savings">
                    {row.savings}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            Example figures shown for illustration. Run your own numbers in 60 seconds.
          </span>
          <Link
            href="/results/demo"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Explore interactive demo dashboard
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
