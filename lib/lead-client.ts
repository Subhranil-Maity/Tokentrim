import type { Workload } from "@/lib/validation";

export type LeadKind = "report" | "price_alert" | "call";

export const SAVED_REPORT_STORAGE_KEY = "tokentrim:saved_report";
export const SENT_REPORTS_STORAGE_KEY = "tokentrim:sent_reports";

export interface SavedReportRecord {
  id: string;
  workloadSignature: string;
  createdAt: string;
}

/**
 * Chooses the lead capture variant based on projected monthly savings
 * and whether the workload is already efficient.
 */
export function getLeadKind(
  monthlySavings: number,
  isEfficient = false
): LeadKind {
  if (isEfficient || monthlySavings < 50) {
    return "price_alert";
  }
  if (monthlySavings >= 1000) {
    return "call";
  }
  return "report";
}

/**
 * Computes a stable signature for a workload so we can detect edits and
 * avoid re-using a stale report ID for different numbers on screen.
 */
export function computeWorkloadSignature(workload: Workload): string {
  const normalizedLines = workload.lines.map((line) => ({
    label: line.label.trim(),
    provider: line.provider,
    model: line.model,
    requestsPerMonth: line.requestsPerMonth,
    inputTokens: line.inputTokens,
    outputTokens: line.outputTokens,
    task: line.task,
    quality: line.quality,
    cachedPrefixShare: line.cachedPrefixShare,
    batchableShare: line.batchableShare,
  }));
  return JSON.stringify(normalizedLines);
}

/**
 * Returns true only when no saved record matches the current workload signature
 * and no save request for this same signature is already in flight.
 */
export function shouldSaveWorkload(
  currentSignature: string,
  savedRecord: SavedReportRecord | null,
  inFlightSignature: string | null = null
): boolean {
  if (!currentSignature) return false;
  if (inFlightSignature === currentSignature) return false;
  if (savedRecord && savedRecord.workloadSignature === currentSignature) {
    return false;
  }
  return true;
}

/**
 * Builds the canonical share URL for a saved report.
 * Uses NEXT_PUBLIC_SITE_URL when set, falling back to window.location.origin
 * in the browser.
 */
export function buildShareUrl(reportId: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const base = configured
    ? configured.replace(/\/+$/, "")
    : typeof window !== "undefined"
      ? window.location.origin
      : "";
  return base ? `${base}/report/${reportId}` : `/report/${reportId}`;
}

export function loadSavedReport(): SavedReportRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SAVED_REPORT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedReportRecord>;
    if (
      typeof parsed?.id === "string" &&
      parsed.id.length === 10 &&
      typeof parsed.workloadSignature === "string"
    ) {
      return {
        id: parsed.id,
        workloadSignature: parsed.workloadSignature,
        createdAt:
          typeof parsed.createdAt === "string"
            ? parsed.createdAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveReportRecord(record: SavedReportRecord): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      SAVED_REPORT_STORAGE_KEY,
      JSON.stringify(record)
    );
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function clearSavedReport(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SAVED_REPORT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Checks whether the stored report record matches the current workload signature.
 * If the workload has changed, discards the stale stored ID and returns null.
 */
export function resolveActiveReportId(
  currentSignature: string,
  storage?: Pick<Storage, "getItem" | "removeItem">
): string | null {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return null;

  try {
    const raw = store.getItem(SAVED_REPORT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedReportRecord>;
    if (
      typeof parsed?.id === "string" &&
      parsed.id.length === 10 &&
      parsed.workloadSignature === currentSignature
    ) {
      return parsed.id;
    }
    store.removeItem(SAVED_REPORT_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function isReportOwnedInBrowser(reportId: string): boolean {
  const saved = loadSavedReport();
  return Boolean(saved && saved.id === reportId);
}

export function loadSentReportIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SENT_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function hasReportBeenSent(reportId: string): boolean {
  return loadSentReportIds().includes(reportId);
}

export function markReportSent(reportId: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadSentReportIds();
    if (existing.includes(reportId)) return;
    window.localStorage.setItem(
      SENT_REPORTS_STORAGE_KEY,
      JSON.stringify([...existing, reportId])
    );
  } catch {
    // Ignore storage errors
  }
}
