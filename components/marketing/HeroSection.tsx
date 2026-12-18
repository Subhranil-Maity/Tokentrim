import Link from "next/link";
import { ArrowRight, PlayCircle } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { DashboardPreview } from "./DashboardPreview";

export function HeroSection() {
  return (
    <section className="border-b border-border bg-background py-14 sm:py-20 lg:py-24">
      <PageContainer>
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="accent" className="mb-5 px-2.5 py-1 text-xs">
            Deterministic LLM Cost Intelligence
          </Badge>

          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
            Your AI stack is costing more than it should.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Find cheaper models for your workloads, uncover hidden LLM spending
            and identify opportunities to reduce your AI infrastructure bill.
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              href="/calculator"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Analyze my AI spend
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <PlayCircle className="size-4 text-muted-foreground" aria-hidden="true" />
              See how it works
            </Link>
          </div>
        </div>

        <div className="mt-12 sm:mt-16">
          <DashboardPreview />
        </div>
      </PageContainer>
    </section>
  );
}
