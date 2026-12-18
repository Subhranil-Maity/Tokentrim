import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { Card, CardContent } from "@/components/ui/card";

const PROBLEMS = [
  {
    title: "Flagship models on routine traffic",
    detail:
      "Teams default every endpoint to a flagship model even when 60–75% of requests are classification, extraction, or simple Q&A.",
  },
  {
    title: "Unpriced long-context & output multipliers",
    detail:
      "Output tokens cost 4–5x more than input tokens, and crossing context thresholds (like 100K or 272K) can quietly double or 5x unit rates.",
  },
  {
    title: "Missed caching and batch discounts",
    detail:
      "Repeated system prompts and asynchronous jobs pay full on-demand rates when providers offer up to 50–95% lower read or batch pricing.",
  },
];

const SOLUTIONS = [
  {
    title: "Task- & quality-constrained right-sizing",
    detail:
      "Compare models strictly within your required quality tier and context window so savings never break production accuracy.",
  },
  {
    title: "Deterministic 5-lever cost modeling",
    detail:
      "Every dollar of projected savings is computed sequentially without double-counting across downgrade, caching, batch, routing, and committed use.",
  },
  {
    title: "Honest reporting—even when you are lean",
    detail:
      "If your stack is already cost-optimal, Meterline tells you directly and monitors provider price drops instead of inventing fake savings.",
  },
];

export function ProblemSolution() {
  return (
    <section className="border-b border-border bg-background py-16 sm:py-20">
      <PageContainer>
        <SectionHeading
          eyebrow="Why AI bills drift"
          title="Most LLM overspend is structural, not volume-driven."
          description="As workloads scale from prototype to production, model selection, prompt prefixes, and batch eligibility rarely get revisited."
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <AlertTriangle
                  className="size-4 text-amber-600"
                  aria-hidden="true"
                />
                <span>Where spend leaks today</span>
              </div>
              <ul className="mt-5 space-y-5">
                {PROBLEMS.map((item) => (
                  <li key={item.title} className="border-l-2 border-border pl-4">
                    <h3 className="text-sm font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="border-indigo-200/80 bg-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>How Meterline fixes it</span>
              </div>
              <ul className="mt-5 space-y-5">
                {SOLUTIONS.map((item) => (
                  <li
                    key={item.title}
                    className="border-l-2 border-primary/40 pl-4"
                  >
                    <h3 className="text-sm font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </section>
  );
}
