import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageContainer } from "./PageContainer";
import { MobileNavigation } from "./MobileNavigation";

export function MeterlineLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="2" y="9" width="2.5" height="5" rx="0.75" fill="currentColor" />
          <rect x="6.75" y="5" width="2.5" height="9" rx="0.75" fill="currentColor" />
          <rect x="11.5" y="2" width="2.5" height="12" rx="0.75" fill="currentColor" opacity="0.65" />
        </svg>
      </span>
      <span className="text-base font-semibold tracking-tight text-foreground">
        Meterline
      </span>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <PageContainer className="flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Meterline home"
        >
          <MeterlineLogo />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex"
        >
          <Link
            href="/#product"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Product
          </Link>
          <Link
            href="/#how-it-works"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            How it works
          </Link>
          <Link
            href="/#faq"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            FAQ
          </Link>
          <Link
            href="/results/demo"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Sample report
          </Link>
          <Link
            href="/alerts"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Price alerts
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/calculator"
            className="hidden sm:inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Analyze my AI spend
            <ArrowRight className="size-3.5" />
          </Link>
          <MobileNavigation />
        </div>
      </PageContainer>
    </header>
  );
}
