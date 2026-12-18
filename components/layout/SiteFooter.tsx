import Link from "next/link";
import { PRICING_VERSION } from "@/data/pricing";
import { PageContainer } from "./PageContainer";
import { MeterlineLogo } from "./SiteHeader";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <PageContainer className="py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3 sm:col-span-2 lg:col-span-1">
            <Link href="/" className="w-fit">
              <MeterlineLogo />
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Deterministic LLM cost analysis for engineering and finance teams.
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              Pricing dataset: v{PRICING_VERSION}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Product
            </h3>
            <Link
              href="/calculator"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Spend Calculator
            </Link>
            <Link
              href="/results/demo"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Results Dashboard
            </Link>
            <Link
              href="/report/demo-2026"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Sample Public Report
            </Link>
            <Link
              href="/alerts"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Price-Drop Alerts
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Methodology
            </h3>
            <Link
              href="/#how-it-works"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              How it works
            </Link>
            <Link
              href="/#optimization-levers"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              5 Cost Levers
            </Link>
            <Link
              href="/#transparency"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Transparency &amp; Limits
            </Link>
            <Link
              href="/#faq"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              FAQ
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Providers Tracked
            </h3>
            <span className="text-sm text-muted-foreground">OpenAI</span>
            <span className="text-sm text-muted-foreground">Anthropic</span>
            <span className="text-sm text-muted-foreground">Google Gemini</span>
            <span className="text-sm text-muted-foreground">
              Mistral, DeepSeek &amp; Groq
            </span>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            Meterline — Deterministic AI cost optimization. All calculations run
            against published list pricing.
          </p>
          <p>Frontend preview &middot; No private telemetry collected</p>
        </div>
      </PageContainer>
    </footer>
  );
}
