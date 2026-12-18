"use client";

import * as React from "react";
import { Search, Check, ChevronDown } from "lucide-react";
import { MODELS, type ModelPrice } from "@/data/pricing";
import type { Provider } from "@/lib/validation";
import { cn } from "@/lib/utils";

interface ModelSearchSelectProps {
  id: string;
  provider: Provider;
  value: string;
  onChange: (modelId: string) => void;
  hasError?: boolean;
}

export function ModelSearchSelect({
  id,
  provider,
  value,
  onChange,
  hasError,
}: ModelSearchSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);

  const providerModels = React.useMemo(
    () => MODELS.filter((m) => m.provider === provider),
    [provider]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return providerModels;
    return providerModels.filter(
      (m) =>
        m.displayName.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
    );
  }, [providerModels, query]);

  const selectedModel: ModelPrice | undefined = providerModels.find(
    (m) => m.id === value
  );

  React.useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutsideClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onOutsideClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2 text-left text-sm text-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/20",
          hasError && "border-destructive ring-3 ring-destructive/20"
        )}
      >
        <span className="truncate">
          {selectedModel ? (
            <>
              <span className="font-medium">{selectedModel.displayName}</span>
              <span className="ml-2 font-mono text-xs text-muted-foreground">
                ${selectedModel.inputPer1M}/${selectedModel.outputPer1M} per 1M
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Select a model...</span>
          )}
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Available models"
          className="absolute z-50 mt-1.5 w-full rounded-md border border-border bg-card shadow-lg"
        >
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search model name or ID..."
              aria-label="Filter models"
              autoFocus
              className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div className="max-h-60 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                No models match &ldquo;{query}&rdquo;.
              </p>
            ) : (
              filtered.map((model) => {
                const isSelected = model.id === value;
                return (
                  <button
                    key={model.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(model.id);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={cn(
                      "flex min-h-[44px] w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted",
                      isSelected && "bg-indigo-50/70 text-primary"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">
                          {model.displayName}
                        </span>
                        {!model.recommendable && (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            Legacy
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        In ${model.inputPer1M}/1M &middot; Out $
                        {model.outputPer1M}/1M
                      </div>
                    </div>
                    {isSelected && (
                      <Check
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
