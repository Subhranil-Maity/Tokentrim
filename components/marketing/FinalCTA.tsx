import Link from "next/link";
import { ArrowRight, Bell } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";

export function FinalCTA() {
  return (
    <section className="bg-card py-16 sm:py-20">
      <PageContainer>
        <div className="rounded-xl border border-border bg-background px-6 py-12 text-center sm:px-12 sm:py-16">
          <h2 className="mx-auto max-w-2xl text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            See what your AI stack actually costs—and what it could cost.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            Run a deterministic analysis across your current models and token
            volumes, or subscribe to price-drop alerts for your stack.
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
              href="/alerts"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Bell className="size-4 text-muted-foreground" aria-hidden="true" />
              Set price-drop alerts
            </Link>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
