import { SlidersHorizontal, Calculator, FileBarChart2 } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeading } from "@/components/layout/SectionHeading";

const STEPS = [
  {
    step: "01",
    icon: SlidersHorizontal,
    title: "Describe your current workloads",
    description:
      "Select your current provider and model for each workload, along with monthly request counts and average input/output token lengths.",
  },
  {
    step: "02",
    icon: Calculator,
    title: "Run the deterministic cost engine",
    description:
      "Meterline evaluates your workload through five sequential optimization levers using published provider pricing and context-window rules.",
  },
  {
    step: "03",
    icon: FileBarChart2,
    title: "Review exact trade-offs & savings",
    description:
      "Inspect side-by-side model comparisons, lever-by-lever dollar breakdowns, and exportable reports—or set price-drop alerts if you are already lean.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-b border-border bg-card py-16 sm:py-20"
    >
      <PageContainer>
        <SectionHeading
          eyebrow="How it works"
          title="From raw token counts to an actionable savings plan in under two minutes."
          description="No API keys, no proxy installation, and no black-box heuristics. Everything runs transparently against verified model rate cards."
        />

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col rounded-lg border border-border bg-background p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-md border border-border bg-card text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </PageContainer>
    </section>
  );
}
