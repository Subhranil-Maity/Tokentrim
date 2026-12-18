import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HeroSection } from "@/components/marketing/HeroSection";
import { ProviderStrip } from "@/components/marketing/ProviderStrip";
import { ProblemSolution } from "@/components/marketing/ProblemSolution";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { OptimizationLevers } from "@/components/marketing/OptimizationLevers";
import { TransparencySection } from "@/components/marketing/TransparencySection";
import { FAQSection } from "@/components/marketing/FAQSection";
import { FinalCTA } from "@/components/marketing/FinalCTA";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <HeroSection />
        <ProviderStrip />
        <ProblemSolution />
        <HowItWorks />
        <OptimizationLevers />
        <TransparencySection />
        <FAQSection />
        <FinalCTA />
      </main>
      <SiteFooter />
    </div>
  );
}
