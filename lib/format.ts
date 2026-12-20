const DEFAULT_SITE_URL = "http://localhost:3000";

function normalizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return value;
}

/**
 * Consistently rounds monetary values:
 * - Never returns negative numbers or NaN/Infinity.
 * - Values >= $100 round to whole dollars (no decimals above $100).
 * - Values < $100 round to at most 2 decimals (whole dollar if exact).
 */
export function roundMoney(value: number): number {
  const safe = normalizeNonNegative(value);
  if (safe === 0) return 0;
  if (safe >= 100) return Math.round(safe);
  const roundedCents = Math.round(safe * 100) / 100;
  return roundedCents >= 100 ? Math.round(roundedCents) : roundedCents;
}

export type FormatUsdOptions = {
  /** Use compact suffixes (K/M) for large amounts. Defaults to true at >= $100,000. */
  compact?: boolean;
};

/**
 * Formats a USD amount consistently for metadata, OG images, and UI:
 * - Never negative
 * - No decimals at or above $100
 * - Compact notation for large numbers (>= $100,000 by default, or >= $1,000 when compact=true)
 */
export function formatUsd(amount: number, options: FormatUsdOptions = {}): string {
  const safe = roundMoney(amount);
  const useCompact = options.compact ?? safe >= 100_000;

  if (useCompact && safe >= 1_000_000) {
    const millions = safe / 1_000_000;
    const rounded = Math.round(millions * 10) / 10;
    const text = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1);
    return `$${text}M`;
  }

  if (useCompact && safe >= 1_000) {
    const thousands = safe / 1_000;
    if (thousands >= 100) {
      return `$${Math.round(thousands)}K`;
    }
    const rounded = Math.round(thousands * 10) / 10;
    const text = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1);
    return `$${text}K`;
  }

  if (safe >= 100) {
    return `$${Math.round(safe).toLocaleString("en-US")}`;
  }

  const isWhole = Math.abs(safe - Math.round(safe)) < 1e-9;
  if (isWhole) {
    return `$${Math.round(safe).toLocaleString("en-US")}`;
  }

  return `$${safe.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMonthlyUsd(amount: number, options?: FormatUsdOptions): string {
  return `${formatUsd(amount, options)}/mo`;
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(raw);
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function getSiteHostname(): string {
  try {
    return new URL(getSiteUrl()).hostname;
  } catch {
    return "localhost";
  }
}
