"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CopyLinkButtonProps {
  url?: string;
  label?: string;
  copiedLabel?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  className?: string;
}

export function CopyLinkButton({
  url,
  label = "Copy link",
  copiedLabel = "Link copied",
  variant = "outline",
  className,
}: CopyLinkButtonProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    const target =
      url ?? (typeof window !== "undefined" ? window.location.href : "");
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      onClick={handleCopy}
      className={cn("h-10 gap-2 px-3.5", className)}
      aria-live="polite"
    >
      {copied ? (
        <>
          <Check className="size-4 text-savings" aria-hidden="true" />
          <span>{copiedLabel}</span>
        </>
      ) : (
        <>
          <Copy className="size-4" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </Button>
  );
}
