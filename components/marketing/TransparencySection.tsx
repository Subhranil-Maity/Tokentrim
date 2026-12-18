import { ShieldCheck, Info } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { PRICING_VERSION } from "@/data/pricing";

const GUARANTEES = [
  "Calculations use published standard-tier list rates (dataset v" +
    PRICING_VERSION +
    "), including long-context surcharges where applicable.",
  "Model recommendations are constrained to your selected quality tier and input context window.",
  "If your current model is already at or below the cheapest qualifying option, Meterline reports $0 model downgrade savings.",
];

const LIMITATIONS = [
  "Complexity routing uses benchmark-derived easy-split assumptions (40%–75% by task) rather than live prompt inspection.",
  "Committed-use savings assume a flat 20% enterprise discount; your negotiated contract terms may differ.",
  "Latency, rate limits, and qualitative output nuances should be validated on your evaluation suite before switching production traffic.",
];

export function TransparencySection() {
  return (
    <section
      id="transparency"
      className="border-b border-border bg-card py-16 sm:py-20"
    >
      <PageContainer>
        <SectionHeading
          eyebrow="Transparency & Limitations"
          title="Built for engineering and finance trust."
          description="Cost estimates are only useful if you know what is deterministic and what is assumed."
        />

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-background p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShieldCheck className="size-4 text-savings" aria-hidden="true" />
              <span>What Meterline guarantees</span>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
              {GUARANTEES.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-savings"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-border bg-background p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Info className="size-4 text-primary" aria-hidden="true" />
              <span>What to keep in mind</span>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
              {LIMITATIONS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
