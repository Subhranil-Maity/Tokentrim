"use client";

import * as React from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import {
  getIntakeFallbackMessage,
  type IntakeFallbackReason,
} from "@/lib/intake-messages";
import type { IntakeLine } from "@/lib/validation";
import { Button } from "@/components/ui/button";

const MAX_CHARS = 1500;
const MIN_CHARS = 10;

const EXAMPLE_CHIPS = [
  {
    label: "Support bot + ticket tagging",
    text: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  },
  {
    label: "RAG assistant over docs",
    text: "Internal RAG assistant answering 15k questions a month over company docs using Claude Opus 5.5, about 4000 input tokens and 400 output tokens with shared context.",
  },
  {
    label: "PR code reviewer",
    text: "Automated code review bot running 12k requests a month on frontier models, plus a nightly summarisation job for 500 meeting transcripts per night.",
  },
] as const;

interface AiIntakePanelProps {
  description: string;
  onDescriptionChange: (value: string) => void;
  onSuccess: (lines: IntakeLine[]) => void;
  onFallback: (reason: IntakeFallbackReason, message: string) => void;
  onSwitchToManual: () => void;
}

export function AiIntakePanel({
  description,
  onDescriptionChange,
  onSuccess,
  onFallback,
  onSwitchToManual,
}: AiIntakePanelProps) {
  const [isLoading, setIsLoading] = React.useState(false);
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  );
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleAnalyse = async () => {
    const trimmed = description.trim();
    if (trimmed.length < MIN_CHARS || trimmed.length > MAX_CHARS) {
      setValidationError(getIntakeFallbackMessage("input_invalid"));
      return;
    }

    setValidationError(null);
    setIsLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        lines?: IntakeLine[];
        fallback?: string;
        reason?: IntakeFallbackReason;
        message?: string;
        error?: string;
      } | null;

      if (controller.signal.aborted) {
        return;
      }

      if (response.status === 400 && data?.error) {
        setValidationError(data.error);
        setIsLoading(false);
        return;
      }

      if (data?.fallback === "manual" || !response.ok) {
        const reason: IntakeFallbackReason = data?.reason ?? "provider_error";
        const message =
          data?.message ?? getIntakeFallbackMessage(reason);
        setIsLoading(false);
        onFallback(reason, message);
        return;
      }

      if (data?.ok && Array.isArray(data.lines) && data.lines.length > 0) {
        setIsLoading(false);
        onSuccess(data.lines);
        return;
      }

      setIsLoading(false);
      onFallback(
        "invalid_output",
        getIntakeFallbackMessage("invalid_output")
      );
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setIsLoading(false);
        return;
      }
      setIsLoading(false);
      onFallback("network_error", getIntakeFallbackMessage("network_error"));
    } finally {
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
  };

  const charCount = description.length;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Describe your LLM usage in your own words
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us what you run, rough monthly volume, and models. We&apos;ll
          draft structured workload lines for you to check before calculating
          costs.
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="ai-intake-description"
            className="text-sm font-medium text-foreground"
          >
            Workload description
          </label>
          <span
            id="ai-intake-counter"
            className={`font-mono text-xs ${
              charCount > MAX_CHARS
                ? "text-destructive"
                : "text-muted-foreground"
            }`}
          >
            {charCount} / {MAX_CHARS}
          </span>
        </div>

        <textarea
          id="ai-intake-description"
          value={description}
          onChange={(e) => {
            onDescriptionChange(e.target.value.slice(0, MAX_CHARS));
            if (validationError) setValidationError(null);
          }}
          rows={5}
          maxLength={MAX_CHARS}
          disabled={isLoading}
          aria-describedby="ai-intake-privacy ai-intake-counter"
          aria-invalid={Boolean(validationError) || undefined}
          placeholder="e.g., We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
          className="w-full rounded-md border border-input bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/20 disabled:opacity-60"
        />

        {validationError && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {validationError}
          </p>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          {EXAMPLE_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={isLoading}
              onClick={() => {
                onDescriptionChange(chip.text);
                setValidationError(null);
              }}
              className="rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <p
        id="ai-intake-privacy"
        className="text-sm text-muted-foreground"
      >
        Don&apos;t paste secrets or customer data. Your description is sent to
        an AI provider to extract the numbers.
      </p>

      <div aria-live="polite" className="sr-only">
        {isLoading ? "Reading your description" : ""}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button
          type="button"
          onClick={handleAnalyse}
          disabled={isLoading}
          className="h-11 gap-2 px-5"
        >
          {isLoading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Reading your description
            </>
          ) : (
            <>
              <Sparkles className="size-4" aria-hidden="true" />
              Analyse my workload
            </>
          )}
        </Button>

        {isLoading && (
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            className="h-11 gap-1.5"
          >
            <X className="size-4" aria-hidden="true" />
            Cancel
          </Button>
        )}

        <button
          type="button"
          onClick={onSwitchToManual}
          className="text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1"
        >
          Fill in manually instead
        </button>
      </div>
    </div>
  );
}
