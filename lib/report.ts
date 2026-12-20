import { cache } from "react";
import { z } from "zod";
import type { LeverName } from "@/lib/engine";
import { LEVER_LABELS } from "@/lib/meterline-helpers";

export const REPORT_ID_REGEX = /^[A-Za-z0-9_-]{10}$/;

export function isValidReportId(id: string): boolean {
  return typeof id === "string" && REPORT_ID_REGEX.test(id);
}

const PublicModelSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  provider: z.string(),
});

const PublicLineSchema = z.object({
  line: z
    .object({
      label: z.string(),
      task: z.string(),
      quality: z.string(),
    })
    .optional(),
  label: z.string().optional(),
  task: z.string().optional(),
  quality: z.string().optional(),
  currentModel: PublicModelSchema,
  recommendedModel: PublicModelSchema,
  routedSmallModel: PublicModelSchema.nullable().optional().default(null),
  baselineMonthlyUsd: z.number().finite(),
  onDemandOptimizedMonthlyUsd: z.number().finite(),
  committedMonthlyUsd: z.number().finite(),
  totalSavingsUsd: z.number().finite(),
  totalSavingsPct: z.number().finite(),
  alreadyEfficient: z.boolean(),
});

const SavingsByLeverSchema = z.object({
  downgrade: z.number().finite(),
  caching: z.number().finite(),
  batch: z.number().finite(),
  routing: z.number().finite(),
  committed: z.number().finite(),
});

const RawResultSchema = z.object({
  pricingVersion: z.string().optional(),
  lines: z.array(PublicLineSchema),
  totals: z.object({
    baselineMonthlyUsd: z.number().finite(),
    onDemandOptimizedMonthlyUsd: z.number().finite(),
    committedMonthlyUsd: z.number().finite(),
    totalSavingsUsd: z.number().finite(),
    totalSavingsPct: z.number().finite(),
    savingsByLever: SavingsByLeverSchema,
  }),
});

export type SavingsTier = "high" | "moderate" | "efficient";

export type PublicLeverSummary = {
  key: LeverName;
  label: string;
  monthlySavingsUsd: number;
};

export type PublicReportLine = {
  label: string;
  task: string;
  quality: string;
  currentModel: z.infer<typeof PublicModelSchema>;
  recommendedModel: z.infer<typeof PublicModelSchema>;
  routedSmallModel: z.infer<typeof PublicModelSchema> | null;
  baselineMonthlyUsd: number;
  onDemandOptimizedMonthlyUsd: number;
  committedMonthlyUsd: number;
  totalSavingsUsd: number;
  totalSavingsPct: number;
  alreadyEfficient: boolean;
};

export type PublicReport = {
  id: string;
  pricingVersion: string;
  createdAt: string;
  currentMonthly: number;
  optimisedMonthly: number;
  onDemandOptimizedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  totalSavingsPct: number;
  alreadyEfficient: boolean;
  savingsTier: SavingsTier;
  savingsByLever: Record<LeverName, number>;
  topLevers: PublicLeverSummary[];
  lines: PublicReportLine[];
};

const nonNegative = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

const LEVER_SHORT_LABELS: Record<LeverName, string> = {
  downgrade: "Model downgrade",
  caching: "Prefix caching",
  batch: "Batch API",
  routing: "Complexity routing",
  committed: "Committed use",
};

export function getLeverShortLabel(key: LeverName): string {
  return LEVER_SHORT_LABELS[key] ?? LEVER_LABELS[key];
}

export function getSavingsTier(
  monthlySavings: number,
  alreadyEfficient: boolean
): SavingsTier {
  if (alreadyEfficient || monthlySavings < 50) return "efficient";
  if (monthlySavings >= 1000) return "high";
  return "moderate";
}

function buildPublicReport(row: {
  id: string;
  result: unknown;
  pricing_version?: unknown;
  created_at?: unknown;
}): PublicReport | null {
  const parsed = RawResultSchema.safeParse(row.result);
  if (!parsed.success) {
    console.error("[lib/report] Report schema validation failed:", parsed.error.issues);
    return null;
  }

  const { totals, lines } = parsed.data;
  const currentMonthly = nonNegative(totals.baselineMonthlyUsd);
  const optimisedMonthly = nonNegative(totals.committedMonthlyUsd);
  const onDemandOptimizedMonthly = nonNegative(totals.onDemandOptimizedMonthlyUsd);
  const monthlySavings = nonNegative(totals.totalSavingsUsd);
  const annualSavings = monthlySavings * 12;
  const totalSavingsPct = nonNegative(totals.totalSavingsPct);

  const allLinesEfficient =
    lines.length === 0 || lines.every((line) => line.alreadyEfficient);
  const alreadyEfficient =
    currentMonthly <= 0 || allLinesEfficient || monthlySavings < 1;

  const savingsByLever: Record<LeverName, number> = {
    downgrade: nonNegative(totals.savingsByLever.downgrade),
    caching: nonNegative(totals.savingsByLever.caching),
    batch: nonNegative(totals.savingsByLever.batch),
    routing: nonNegative(totals.savingsByLever.routing),
    committed: nonNegative(totals.savingsByLever.committed),
  };

  const topLevers: PublicLeverSummary[] = (
    Object.entries(savingsByLever) as [LeverName, number][]
  )
    .filter(([, amount]) => amount > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key, amount]) => ({
      key,
      label: getLeverShortLabel(key),
      monthlySavingsUsd: amount,
    }));

  const createdAt =
    typeof row.created_at === "string" && row.created_at.length >= 10
      ? row.created_at.slice(0, 10)
      : "";

  const pricingVersion =
    typeof row.pricing_version === "string" && row.pricing_version.length > 0
      ? row.pricing_version
      : parsed.data.pricingVersion ?? "unknown";

  const publicLines: PublicReportLine[] = lines.map((item) => ({
    label: item.line?.label ?? item.label ?? "Workload",
    task: item.line?.task ?? item.task ?? "chat",
    quality: item.line?.quality ?? item.quality ?? "good_enough",
    currentModel: {
      id: item.currentModel.id,
      displayName: item.currentModel.displayName,
      provider: item.currentModel.provider,
    },
    recommendedModel: {
      id: item.recommendedModel.id,
      displayName: item.recommendedModel.displayName,
      provider: item.recommendedModel.provider,
    },
    routedSmallModel: item.routedSmallModel
      ? {
          id: item.routedSmallModel.id,
          displayName: item.routedSmallModel.displayName,
          provider: item.routedSmallModel.provider,
        }
      : null,
    baselineMonthlyUsd: nonNegative(item.baselineMonthlyUsd),
    onDemandOptimizedMonthlyUsd: nonNegative(item.onDemandOptimizedMonthlyUsd),
    committedMonthlyUsd: nonNegative(item.committedMonthlyUsd),
    totalSavingsUsd: nonNegative(item.totalSavingsUsd),
    totalSavingsPct: nonNegative(item.totalSavingsPct),
    alreadyEfficient: item.alreadyEfficient,
  }));

  return {
    id: row.id,
    pricingVersion,
    createdAt,
    currentMonthly,
    optimisedMonthly,
    onDemandOptimizedMonthly,
    monthlySavings,
    annualSavings,
    totalSavingsPct,
    alreadyEfficient,
    savingsTier: getSavingsTier(monthlySavings, alreadyEfficient),
    savingsByLever,
    topLevers,
    lines: publicLines,
  };
}

/**
 * Fetches and validates a public report by its 10-character ID.
 * Only public optimization fields are returned; private/lead fields are stripped.
 * Wrapped in React cache() so page, metadata, and OG image share one fetch per request.
 */
export const getPublicReport = cache(
  async (id: string): Promise<PublicReport | null> => {
    if (!isValidReportId(id)) {
      return null;
    }

    try {
      const { supabase } = await import("@/lib/supabase");
      const { data, error } = await supabase
        .from("reports")
        .select("id, result, pricing_version, created_at")
        .eq("id", id)
        .maybeSingle();

      if (error) {
        console.error("[lib/report] Supabase query failed:", error.message);
        return null;
      }

      if (!data || !data.id || !data.result) {
        return null;
      }

      return buildPublicReport({
        id: data.id,
        result: data.result,
        pricing_version: data.pricing_version,
        created_at: data.created_at,
      });
    } catch (err) {
      console.error("[lib/report] Failed to fetch public report:", err);
      return null;
    }
  }
);
