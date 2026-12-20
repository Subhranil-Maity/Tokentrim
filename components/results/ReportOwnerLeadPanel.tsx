"use client";

import * as React from "react";
import { LeadForm, type LeadKind } from "@/components/LeadForm";
import { isReportOwnedInBrowser } from "@/lib/lead-client";

interface ReportOwnerLeadPanelProps {
  reportId: string;
  kind: LeadKind;
}

/**
 * Shows "This is your report" and the LeadForm only when the visitor's browser
 * matches the report ID saved in localStorage. Renders nothing for anonymous
 * visitors so the public report page remains clean and private.
 */
const emptySubscribe = () => () => {};

export function ReportOwnerLeadPanel({
  reportId,
  kind,
}: ReportOwnerLeadPanelProps) {
  const isOwner = React.useSyncExternalStore(
    emptySubscribe,
    () => isReportOwnedInBrowser(reportId),
    () => false
  );

  if (!isOwner) {
    return null;
  }

  return (
    <section aria-label="Your saved report" className="space-y-3">
      <p className="text-sm font-medium text-foreground">
        This is your report
      </p>
      <LeadForm reportId={reportId} kind={kind} resultsVisible />
    </section>
  );
}
