"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bell, CheckCircle2, ArrowRight } from "lucide-react";
import { z } from "zod";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageContainer } from "@/components/layout/PageContainer";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { FormField } from "@/components/calculator/FormField";
import { MODELS } from "@/data/pricing";
import { PROVIDER_LABELS } from "@/lib/meterline-helpers";
import { Provider } from "@/lib/validation";

const AlertFormSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  provider: Provider,
  model: z.string().min(1, "Please select a model."),
  spendBand: z.enum(["", "<1k", "1-5k", "5-20k", "20k+"]).optional(),
  consent: z.literal(true, {
    message: "Please confirm you want to receive price-drop notifications.",
  }),
});

const PROVIDER_OPTIONS = Provider.options.map((p) => ({
  value: p,
  label: PROVIDER_LABELS[p],
}));

const SPEND_BAND_OPTIONS = [
  { value: "", label: "Prefer not to say" },
  { value: "<1k", label: "Under $1,000 / month" },
  { value: "1-5k", label: "$1,000 – $5,000 / month" },
  { value: "5-20k", label: "$5,000 – $20,000 / month" },
  { value: "20k+", label: "$20,000+ / month" },
];

function AlertsFormContent() {
  const searchParams = useSearchParams();
  const reportIdParam = searchParams.get("reportId");
  const validReportId =
    reportIdParam && reportIdParam.length === 10 ? reportIdParam : null;

  const [email, setEmail] = React.useState("");
  const [provider, setProvider] = React.useState<Provider>("openai");
  const [model, setModel] = React.useState("gpt-6.3-astra");
  const [spendBand, setSpendBand] = React.useState("");
  const [consent, setConsent] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  const modelOptions = React.useMemo(
    () =>
      MODELS.filter((m) => m.provider === provider).map((m) => ({
        value: m.id,
        label: `${m.displayName} ($${m.inputPer1M}/$${m.outputPer1M} per 1M)`,
      })),
    [provider]
  );

  const handleProviderChange = (nextProvider: Provider) => {
    setProvider(nextProvider);
    const first = MODELS.find((m) => m.provider === nextProvider);
    setModel(first ? first.id : "");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.provider;
      delete next.model;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsed = AlertFormSchema.safeParse({
      email,
      provider,
      model,
      spendBand,
      consent,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: validReportId,
          email: parsed.data.email,
          spendBand: parsed.data.spendBand || undefined,
          kind: "price_alert",
          website: "",
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok) {
        setSubmitError(
          data?.error ?? "Unable to save alert subscription. Please try again."
        );
        setIsSubmitting(false);
        return;
      }

      setSubmitted(true);
      setIsSubmitting(false);
    } catch {
      setSubmitError(
        "Network error while saving your subscription. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  const selectedModelObj = MODELS.find((m) => m.id === model);

  if (submitted) {
    return (
      <Card className="border-emerald-200 bg-savings-muted/50">
        <CardContent className="p-6 sm:p-8" role="status" aria-live="polite">
          <div className="flex items-start gap-3.5">
            <CheckCircle2
              className="mt-0.5 size-6 shrink-0 text-savings"
              aria-hidden="true"
            />
            <div className="space-y-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Price alert subscription saved
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  We&apos;ve registered{" "}
                  <span className="font-medium text-foreground">{email}</span>{" "}
                  for pricing updates on{" "}
                  <span className="font-medium text-foreground">
                    {selectedModelObj?.displayName ?? model}
                  </span>{" "}
                  ({PROVIDER_LABELS[provider]}).
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSubmitted(false);
                    setEmail("");
                    setConsent(false);
                  }}
                  className="h-10"
                >
                  Configure another alert
                </Button>
                <Link
                  href="/calculator"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Analyze a workload
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card">
      <CardContent className="p-6 sm:p-8">
        {submitError && (
          <ErrorState
            title="Could not save alert"
            description={submitError}
            className="mb-5"
          />
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormField
            id="alert-email"
            label="Work email"
            description="Used only to send pricing change notifications."
            required
            error={errors.email}
          >
            <Input
              id="alert-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) {
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.email;
                    return next;
                  });
                }
              }}
              placeholder="you@company.com"
              aria-invalid={Boolean(errors.email) || undefined}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="alert-provider"
              label="Provider"
              required
              error={errors.provider}
            >
              <Select
                id="alert-provider"
                value={provider}
                onChange={(e) =>
                  handleProviderChange(e.target.value as Provider)
                }
                options={PROVIDER_OPTIONS}
              />
            </FormField>

            <FormField
              id="alert-model"
              label="Model to watch"
              required
              error={errors.model}
            >
              <Select
                id="alert-model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                options={modelOptions}
                aria-invalid={Boolean(errors.model) || undefined}
              />
            </FormField>
          </div>

          <FormField
            id="alert-spend"
            label="Monthly AI spending range (optional)"
            description="Helps prioritize high-impact tier alternatives."
          >
            <Select
              id="alert-spend"
              value={spendBand}
              onChange={(e) => setSpendBand(e.target.value)}
              options={SPEND_BAND_OPTIONS}
            />
          </FormField>

          <div className="space-y-1.5 pt-1">
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-md border border-border bg-background p-3.5">
              <Checkbox
                checked={consent}
                onCheckedChange={(checked) => {
                  setConsent(Boolean(checked));
                  if (checked && errors.consent) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.consent;
                      return next;
                    });
                  }
                }}
                aria-invalid={Boolean(errors.consent) || undefined}
                className="mt-0.5"
              />
              <span className="text-xs leading-relaxed text-muted-foreground">
                I agree to receive occasional price-drop and model-benchmark
                alerts from Meterline.
              </span>
            </label>
            {errors.consent && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.consent}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full gap-2 text-sm"
          >
            <Bell className="size-4" aria-hidden="true" />
            {isSubmitting ? "Saving alert..." : "Notify me on price drops"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function AlertsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1 py-12 sm:py-16">
        <PageContainer size="narrow">
          <div className="mb-8">
            <Badge variant="accent" className="mb-4">
              <Bell className="size-3" aria-hidden="true" />
              Price-Drop Alerts
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Your stack is efficient. Let&apos;s keep it that way.
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
              Get notified when the models you use become cheaper or when
              better-value alternatives become available.
            </p>
          </div>

          <Suspense
            fallback={
              <LoadingState
                title="Loading alerts form"
                description="Preparing notification preferences..."
              />
            }
          >
            <AlertsFormContent />
          </Suspense>
        </PageContainer>
      </main>
      <SiteFooter />
    </div>
  );
}
