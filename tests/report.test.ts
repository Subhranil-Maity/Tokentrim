import { beforeEach, describe, expect, it, vi } from "vitest";

const maybeSingleMock = vi.fn();
const eqMock = vi.fn(() => ({ maybeSingle: maybeSingleMock }));
const selectMock = vi.fn(() => ({ eq: eqMock }));
const fromMock = vi.fn(() => ({ select: selectMock }));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: fromMock,
  },
}));

import { getPublicReport, isValidReportId } from "@/lib/report";

function makeDbRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "AbCdEf12_-",
    pricing_version: "2026-12-01",
    created_at: "2026-12-18T10:20:30.000Z",
    email: "secret@company.com",
    company: "Secret Corp",
    lead: { email: "lead@company.com", role: "CTO" },
    workload: { privateNote: "do not expose" },
    result: {
      pricingVersion: "2026-12-01",
      email: "nested-secret@company.com",
      company: "Nested Corp",
      lines: [
        {
          label: "Support Chat",
          task: "chat",
          quality: "good_enough",
          email: "line-secret@company.com",
          currentModel: {
            id: "gpt-6.3-astra",
            displayName: "GPT-6.3 Astra",
            provider: "openai",
            secretField: "nope",
          },
          recommendedModel: {
            id: "gpt-6-luna",
            displayName: "GPT-6 Luna",
            provider: "openai",
            secretField: "nope",
          },
          routedSmallModel: null,
          baselineMonthlyUsd: 2000,
          onDemandOptimizedMonthlyUsd: 1000,
          committedMonthlyUsd: 800,
          totalSavingsUsd: 1200,
          totalSavingsPct: 60,
          alreadyEfficient: false,
        },
      ],
      totals: {
        baselineMonthlyUsd: 2000,
        onDemandOptimizedMonthlyUsd: 1000,
        committedMonthlyUsd: 800,
        totalSavingsUsd: 1200,
        totalSavingsPct: 60,
        savingsByLever: {
          downgrade: 600,
          caching: 400,
          batch: 0,
          routing: 0,
          committed: 200,
        },
      },
    },
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("isValidReportId", () => {
  it("accepts 10-char [A-Za-z0-9_-] ids", () => {
    expect(isValidReportId("AbCdEf12_-")).toBe(true);
    expect(isValidReportId("0123456789")).toBe(true);
  });

  it("rejects wrong length or invalid characters", () => {
    expect(isValidReportId("")).toBe(false);
    expect(isValidReportId("short")).toBe(false);
    expect(isValidReportId("toolong1234")).toBe(false);
    expect(isValidReportId("bad!char12")).toBe(false);
    expect(isValidReportId("../etc/pas")).toBe(false);
    expect(isValidReportId("12345 6789")).toBe(false);
  });
});

describe("getPublicReport", () => {
  it("returns null for invalid id without querying Supabase", async () => {
    const report = await getPublicReport("invalid!");
    expect(report).toBeNull();
    expect(fromMock).not.toHaveBeenCalled();
  });

  it("returns null when report is not found", async () => {
    maybeSingleMock.mockResolvedValueOnce({ data: null, error: null });
    const report = await getPublicReport("NotFound01");
    expect(report).toBeNull();
    expect(fromMock).toHaveBeenCalledWith("reports");
    expect(selectMock).toHaveBeenCalledWith(
      "id, result, pricing_version, created_at"
    );
    expect(eqMock).toHaveBeenCalledWith("id", "NotFound01");
  });

  it("returns null on Supabase error", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    maybeSingleMock.mockResolvedValueOnce({
      data: null,
      error: { message: "boom" },
    });
    const report = await getPublicReport("ErrCase001");
    expect(report).toBeNull();
    errorSpy.mockRestore();
  });

  it("returns only public fields and strips email, company, and unknown keys", async () => {
    maybeSingleMock.mockResolvedValueOnce({
      data: makeDbRow(),
      error: null,
    });

    const report = await getPublicReport("AbCdEf12_-");
    expect(report).not.toBeNull();

    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain("secret@company.com");
    expect(serialized).not.toContain("nested-secret@company.com");
    expect(serialized).not.toContain("line-secret@company.com");
    expect(serialized).not.toContain("Secret Corp");
    expect(serialized).not.toContain("Nested Corp");
    expect(serialized).not.toContain("secretField");
    expect(serialized).not.toContain("do not expose");

    expect(report).toMatchObject({
      id: "AbCdEf12_-",
      pricingVersion: "2026-12-01",
      createdAt: "2026-12-18",
      currentMonthly: 2000,
      optimisedMonthly: 800,
      onDemandOptimizedMonthly: 1000,
      monthlySavings: 1200,
      annualSavings: 14400,
      totalSavingsPct: 60,
      alreadyEfficient: false,
      savingsTier: "high",
    });

    expect(report?.topLevers).toEqual([
      { key: "downgrade", label: "Model downgrade", monthlySavingsUsd: 600 },
      { key: "caching", label: "Prefix caching", monthlySavingsUsd: 400 },
      { key: "committed", label: "Committed use", monthlySavingsUsd: 200 },
    ]);
  });

  it("marks reports with < $50/mo savings as efficient", async () => {
    const row = makeDbRow();
    row.result.totals.baselineMonthlyUsd = 100;
    row.result.totals.committedMonthlyUsd = 80;
    row.result.totals.onDemandOptimizedMonthlyUsd = 90;
    row.result.totals.totalSavingsUsd = 20;
    row.result.totals.totalSavingsPct = 20;
    row.result.totals.savingsByLever = {
      downgrade: 0,
      caching: 0,
      batch: 0,
      routing: 0,
      committed: 20,
    };
    maybeSingleMock.mockResolvedValueOnce({ data: row, error: null });

    const report = await getPublicReport("LowSav0001");
    expect(report?.savingsTier).toBe("efficient");
    expect(report?.monthlySavings).toBe(20);
  });

  it("supports real engine result shape with label/task/quality nested under line", async () => {
    const row = makeDbRow();
    row.result.lines = [
      {
        line: {
          label: "Nested Workload",
          task: "rag",
          quality: "good_enough",
          email: "nested-line-secret@company.com",
        },
        currentModel: {
          id: "gpt-6.3-astra",
          displayName: "GPT-6.3 Astra",
          provider: "openai",
          secretField: "nope",
        },
        recommendedModel: {
          id: "gpt-6-luna",
          displayName: "GPT-6 Luna",
          provider: "openai",
          secretField: "nope",
        },
        routedSmallModel: null,
        baselineMonthlyUsd: 2000,
        onDemandOptimizedMonthlyUsd: 1000,
        committedMonthlyUsd: 800,
        totalSavingsUsd: 1200,
        totalSavingsPct: 60,
        alreadyEfficient: false,
      } as unknown as (typeof row.result.lines)[number],
    ];
    maybeSingleMock.mockResolvedValueOnce({ data: row, error: null });

    const report = await getPublicReport("9vH0Gl2ZK_");
    expect(report).not.toBeNull();
    expect(report?.lines[0]).toMatchObject({
      label: "Nested Workload",
      task: "rag",
      quality: "good_enough",
    });
    expect(JSON.stringify(report)).not.toContain("nested-line-secret@company.com");
  });

  it("marks reports between $50/mo and $999/mo as moderate", async () => {
    const row = makeDbRow();
    row.result.totals.baselineMonthlyUsd = 1000;
    row.result.totals.committedMonthlyUsd = 600;
    row.result.totals.onDemandOptimizedMonthlyUsd = 750;
    row.result.totals.totalSavingsUsd = 400;
    row.result.totals.totalSavingsPct = 40;
    maybeSingleMock.mockResolvedValueOnce({ data: row, error: null });

    const report = await getPublicReport("ModSav0001");
    expect(report?.savingsTier).toBe("moderate");
  });
});
