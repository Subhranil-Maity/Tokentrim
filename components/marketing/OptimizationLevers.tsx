import { Layers, Database, Clock, GitBranch, Percent } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeading } from "@/components/layout/SectionHeading";

const LEVERS = [
  {
    order: "Lever 1",
    icon: Layers,
    title: "Model Right-Sizing",
    detail:
      "Matches each workload to the lowest-cost recommendable model in your chosen quality tier (Frontier, Balanced, or Cost-First) that fits your input context window.",
  },
  {
    order: "Lever 2",
    icon: Database,
    title: "Prefix Caching",
    detail:
      "Applies provider-specific cache read and cache write rates to your repeated system prompt or RAG prefix share, including 5-minute TTL write windows where billed.",
  },
  {
    order: "Lever 3",
    icon: Clock,
    title: "Batch API Discounting",
    detail:
      "Calculates asynchronous Batch API savings on your batchable traffic share without double-discounting already-cached prefix tokens.",
  },
  {
    order: "Lever 4",
    icon: GitBranch,
    title: "Complexity Routing",
    detail:
      "Models a cascade split that routes routine requests (40%–75% depending on task type) to the task's cheapest small-tier model while keeping hard queries on your primary model.",
  },
  {
    order: "Lever 5",
    icon: Percent,
    title: "Committed-Use Tier",
    detail:
      "Applies a flat 20% enterprise / committed-use discount at the end of the pipeline so you can see both on-demand optimized and committed monthly totals.",
  },
];

export function OptimizationLevers() {
  return (
    <section
      id="optimization-levers"
      className="border-b border-border bg-background py-16 sm:py-20"
    >
      <PageContainer>
        <SectionHeading
          eyebrow="Optimization Engine"
          title="Five sequential levers. Zero double-counting."
          description="Each lever is evaluated against the previous lever's output cost in a strict fixed order, so the sum of lever savings always equals your exact baseline delta."
        />

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEVERS.map((lever) => {
            const Icon = lever.icon;
            return (
              <div
                key={lever.order}
                className="flex flex-col rounded-lg border border-border bg-card p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                    {lever.order}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-semibold text-foreground">
                  {lever.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {lever.detail}
                </p>
              </div>
            );
          })}
        </div>
      </PageContainer>
    </section>
  );
}
