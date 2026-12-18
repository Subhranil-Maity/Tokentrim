import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeading } from "@/components/layout/SectionHeading";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    q: "Do I need to connect my OpenAI or Anthropic API keys?",
    a: "No. Meterline never asks for API keys, production prompts, or billing credentials. You enter workload parameters—model, monthly request volume, token lengths, and task type—and the calculator runs deterministically in your browser.",
  },
  {
    q: "How does Meterline avoid recommending a model that degrades quality?",
    a: "Every workload specifies a quality requirement: Frontier, Balanced (Good Enough), or Cost-First (Cheapest). Recommendations are strictly filtered to models approved for that task and quality tier, and must support your full input token context window.",
  },
  {
    q: "How do you prevent double-counting savings across caching, batching, and routing?",
    a: "Our engine runs a strict 5-step sequential pipeline: (1) Model right-sizing, (2) Prefix caching, (3) Batch API discounting on uncached tokens, (4) Complexity cascade routing, and (5) Committed-use discount. Each step calculates savings against the previous step's remaining cost.",
  },
  {
    q: "What happens if my AI stack is already cost-optimized?",
    a: "Meterline will never invent savings. If your workloads are already running on the most cost-effective models for your tier (or projected savings are under $50/month), we tell you clearly and offer price-drop alerts when provider rates change.",
  },
  {
    q: "Can I model multiple workloads across different providers?",
    a: "Yes. You can add up to 8 distinct workload lines in a single analysis—mixing OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq models—and see both per-workload and aggregated monthly and annual totals.",
  },
];

export function FAQSection() {
  return (
    <section
      id="faq"
      className="border-b border-border bg-background py-16 sm:py-20"
    >
      <PageContainer size="narrow">
        <SectionHeading
          eyebrow="FAQ"
          title="Common questions"
          align="center"
        />

        <div className="mt-10 rounded-lg border border-border bg-card px-5 sm:px-6">
          <Accordion>
            {FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`} className={idx === FAQS.length - 1 ? "border-b-0" : ""}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </PageContainer>
    </section>
  );
}
