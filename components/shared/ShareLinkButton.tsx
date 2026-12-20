"use client";

import * as React from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildShareUrl } from "@/lib/lead-client";
import { cn } from "@/lib/utils";

interface ShareLinkButtonProps {
  reportId: string;
  label?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  className?: string;
  showNativeShare?: boolean;
}

const emptySubscribe = () => () => {};

function getCanShare(): boolean {
  return (
    typeof navigator !== "undefined" && typeof navigator.share === "function"
  );
}

export function ShareLinkButton({
  reportId,
  label = "Copy share link",
  variant = "outline",
  className,
  showNativeShare = true,
}: ShareLinkButtonProps) {
  const [copied, setCopied] = React.useState(false);
  const [announcement, setAnnouncement] = React.useState("");
  const canShare = React.useSyncExternalStore(
    emptySubscribe,
    getCanShare,
    () => false
  );

  const handleCopy = async () => {
    const shareUrl = buildShareUrl(reportId);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setAnnouncement("Link copied");
      window.setTimeout(() => {
        setCopied(false);
        setAnnouncement("");
      }, 2400);
    } catch {
      setCopied(false);
      setAnnouncement("Could not copy link");
    }
  };

  const handleShare = async () => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return;
    }
    const shareUrl = buildShareUrl(reportId);
    try {
      await navigator.share({
        title: "Tokentrim LLM cost report",
        text: "Check out this LLM cost optimization report from Tokentrim.",
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <div className={cn("inline-flex flex-wrap items-center gap-2", className)}>
      <Button
        type="button"
        variant={variant}
        onClick={() => void handleCopy()}
        className="h-11 min-h-[44px] gap-2 px-4 text-sm focus-visible:ring-2 focus-visible:ring-ring"
      >
        {copied ? (
          <>
            <Check className="size-4 text-savings" aria-hidden="true" />
            <span>Link copied</span>
          </>
        ) : (
          <>
            <Copy className="size-4" aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </Button>

      {showNativeShare && canShare && (
        <Button
          type="button"
          variant="outline"
          onClick={() => void handleShare()}
          className="h-11 min-h-[44px] gap-2 px-4 text-sm focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Share2 className="size-4" aria-hidden="true" />
          <span>Share</span>
        </Button>
      )}

      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </div>
  );
}
