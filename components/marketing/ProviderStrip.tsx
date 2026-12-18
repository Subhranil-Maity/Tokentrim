import { PageContainer } from "@/components/layout/PageContainer";
import { PRICING_VERSION } from "@/data/pricing";

const PROVIDERS = [
  { name: "OpenAI", models: "GPT-6, GPT-5.x & 4o series" },
  { name: "Anthropic", models: "Claude Fable, Opus, Sonnet & Haiku" },
  { name: "Google Gemini", models: "Gemini 4 & 3.x Flash / Pro" },
  { name: "Mistral", models: "Mistral Large 4, Small 4 & Ministral" },
  { name: "DeepSeek", models: "DeepSeek-V4-Pro & V4.1-Flash" },
  { name: "Groq", models: "Llama 3.3, 3.1 & GPT-OSS" },
];

export function ProviderStrip() {
  return (
    <section
      aria-label="Supported AI providers"
      className="border-b border-border bg-card py-10 sm:py-12"
    >
      <PageContainer>
        <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Cross-provider pricing coverage
          </p>
          <p className="font-mono text-xs text-muted-foreground">
            Synced with published rates &middot; v{PRICING_VERSION}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PROVIDERS.map((provider) => (
            <div
              key={provider.name}
              className="flex flex-col justify-between rounded-md border border-border bg-background px-4 py-3"
            >
              <span className="text-sm font-semibold text-foreground">
                {provider.name}
              </span>
              <span className="mt-1 text-xs text-muted-foreground leading-snug">
                {provider.models}
              </span>
            </div>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}
