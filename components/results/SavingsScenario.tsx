import Link from "next/link";
import { ArrowRight, Bell, CheckCircle2, TrendingDown } from "lucide-react";
import { getSavingsScenarioTier } from "@/lib/meterline-helpers";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";

interface SavingsScenarioProps {
  monthlySavingsUsd: number;
  allLinesEfficient: boolean;
  reportId?: string;
}

export function SavingsScenario({
  monthlySavingsUsd,
  allLinesEfficient,
  reportId,
}: SavingsScenarioProps) {
  const tier = getSavingsScenarioTier(monthlySavingsUsd, allLinesEfficient);
  const alertsHref = reportId ? `/alerts?reportId=${encodeURIComponent(reportId)}` : "/alerts";

  if (tier === "high") {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-indigo-200 bg-indigo-50/50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <TrendingDown
            className="mt-0.5 size-5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              High-impact optimization opportunity (
              <CurrencyDisplay amount={monthlySavingsUsd} suffix="/mo" />)
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Your stack has over $1,000/month in structural savings. Start with
              the model right-sizing and prefix caching recommendations below,
              and track provider price changes as new tiers launch.
            </p>
          </div>
        </div>
        <Link
          href={alertsHref}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-indigo-200 bg-card px-4 text-sm font-medium text-primary transition-colors hover:bg-indigo-50"
        >
          <Bell className="size-4" aria-hidden="true" />
          Monitor price drops
        </Link>
      </div>
    );
  }

  if (tier === "moderate") {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <TrendingDown
            className="mt-0.5 size-5 shrink-0 text-savings"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Moderate savings available (
              <CurrencyDisplay amount={monthlySavingsUsd} suffix="/mo" />)
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              You have targeted room to lower unit costs—primarily through
              caching, batching, or selective model swaps—without overhauling
              your architecture.
            </p>
          </div>
        </div>
        <Link
          href={alertsHref}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Bell className="size-4" aria-hidden="true" />
          Get price alerts
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-emerald-200 bg-savings-muted/60 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <CheckCircle2
          className="mt-0.5 size-5 shrink-0 text-savings"
          aria-hidden="true"
        />
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            You&apos;re already running a lean AI stack.
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Estimated savings are under $50/month. Rather than forcing
            low-value migrations, let Meterline notify you when your current
            models drop in price.
          </p>
        </div>
      </div>
      <Link
        href={alertsHref}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <span>Tell me when prices drop for my stack</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
