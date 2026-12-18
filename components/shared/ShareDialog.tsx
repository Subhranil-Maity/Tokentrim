"use client";

import * as React from "react";
import { Share2, ExternalLink } from "lucide-react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyLinkButton } from "./CopyLinkButton";

interface ShareDialogProps {
  sharePath?: string;
  title?: string;
  description?: string;
  triggerLabel?: string;
}

const emptySubscribe = () => () => {};

export function ShareDialog({
  sharePath = "/report/demo-2026",
  title = "Share optimization report",
  description = "Share a read-only snapshot of this cost analysis. No private emails or company names are included.",
  triggerLabel = "Share",
}: ShareDialogProps) {
  const origin = React.useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ""
  );
  const fullUrl = origin ? `${origin}${sharePath}` : sharePath;

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" className="h-10 gap-2 px-3.5">
            <Share2 className="size-4" aria-hidden="true" />
            <span>{triggerLabel}</span>
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="mt-5 flex flex-col gap-3">
          <label htmlFor="share-url-input" className="sr-only">
            Shareable report URL
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="share-url-input"
              readOnly
              value={fullUrl}
              className="font-mono text-xs"
              onClick={(e) => e.currentTarget.select()}
            />
            <CopyLinkButton url={fullUrl} variant="default" className="shrink-0" />
          </div>

          <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
            <span>Public report view (sanitized, no PII)</span>
            <Link
              href={sharePath}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Open report
              <ExternalLink className="size-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
