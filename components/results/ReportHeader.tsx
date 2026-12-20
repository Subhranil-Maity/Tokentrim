"use client";

import Link from "next/link";
import { Download, PlusCircle, Calendar, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShareDialog } from "@/components/shared/ShareDialog";
import type { WorkloadOptimizationReport } from "@/lib/engine";

interface ReportHeaderProps {
  title: string;
  reportId: string;
  analysisDate: string;
  pricingVersion: string;
  report: WorkloadOptimizationReport;
  isPublicView?: boolean;
  showShare?: boolean;
}

export function ReportHeader({
  title,
  reportId,
  analysisDate,
  pricingVersion,
  report,
  isPublicView = false,
  showShare = true,
}: ReportHeaderProps) {
  const handleDownload = () => {
    const payload = {
      reportId,
      title,
      analysisDate,
      pricingVersion,
      report,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meterline-report-${reportId}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono text-[11px]">
            <Hash className="size-3 text-muted-foreground" aria-hidden="true" />
            {reportId}
          </Badge>
          <Badge variant="outline" className="font-mono text-[11px]">
            <Calendar className="size-3 text-muted-foreground" aria-hidden="true" />
            {analysisDate}
          </Badge>
          <Badge variant="secondary" className="font-mono text-[11px]">
            Pricing v{pricingVersion}
          </Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {showShare && <ShareDialog sharePath={`/report/${reportId}`} />}

        <Button
          type="button"
          variant="outline"
          onClick={handleDownload}
          className="h-10 gap-2 px-3.5"
        >
          <Download className="size-4" aria-hidden="true" />
          <span>Export JSON</span>
        </Button>

        <Link
          href="/calculator"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PlusCircle className="size-4" aria-hidden="true" />
          <span>{isPublicView ? "Analyze your own stack" : "New analysis"}</span>
        </Link>
      </div>
    </div>
  );
}
