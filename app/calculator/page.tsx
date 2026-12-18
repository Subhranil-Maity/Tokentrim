import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageContainer } from "@/components/layout/PageContainer";
import { CalculatorWizard } from "@/components/calculator/CalculatorWizard";

export const metadata: Metadata = {
  title: "AI Spend Calculator — Meterline",
  description:
    "Analyze your LLM workloads across providers using Meterline's deterministic 5-lever cost optimization engine.",
};

export default function CalculatorPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1 py-10 sm:py-14">
        <PageContainer size="default">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Cost Optimization Calculator
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Analyze your AI stack
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Configure up to 8 workloads. Meterline runs the exact published
              pricing model—no API keys or backend connection required.
            </p>
          </div>

          <CalculatorWizard />
        </PageContainer>
      </main>
      <SiteFooter />
    </div>
  );
}
