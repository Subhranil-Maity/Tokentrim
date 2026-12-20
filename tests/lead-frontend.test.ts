import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  SAVED_REPORT_STORAGE_KEY,
  computeWorkloadSignature,
  getLeadKind,
  resolveActiveReportId,
  shouldSaveWorkload,
} from "@/lib/lead-client";
import type { Workload } from "@/lib/validation";

const baseWorkload: Workload = {
  lines: [
    {
      label: "Primary Chat",
      provider: "openai",
      model: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      inputTokens: 2_000,
      outputTokens: 350,
      task: "chat",
      quality: "good_enough",
      cachedPrefixShare: 0.4,
      batchableShare: 0,
    },
  ],
};

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    has: (key: string) => map.has(key),
  };
}

describe("getLeadKind boundaries", () => {
  it("returns report at 999.99 and call at 1000", () => {
    expect(getLeadKind(999.99, false)).toBe("report");
    expect(getLeadKind(1000, false)).toBe("call");
  });

  it("returns price_alert at 49.99 and report at 50", () => {
    expect(getLeadKind(49.99, false)).toBe("price_alert");
    expect(getLeadKind(50, false)).toBe("report");
  });

  it("returns price_alert when already efficient regardless of savings", () => {
    expect(getLeadKind(5000, true)).toBe("price_alert");
    expect(getLeadKind(100, true)).toBe("price_alert");
    expect(getLeadKind(0, true)).toBe("price_alert");
  });
});

describe("report saving and workload invalidation", () => {
  it("only saves once per distinct workload signature", () => {
    const sig = computeWorkloadSignature(baseWorkload);
    const saved = {
      id: "AbCdEf1234",
      workloadSignature: sig,
      createdAt: "2026-12-20T00:00:00.000Z",
    };

    expect(shouldSaveWorkload(sig, null, null)).toBe(true);
    expect(shouldSaveWorkload(sig, null, sig)).toBe(false);
    expect(shouldSaveWorkload(sig, saved, null)).toBe(false);

    const editedWorkload: Workload = {
      lines: [{ ...baseWorkload.lines[0], requestsPerMonth: 250_000 }],
    };
    const editedSig = computeWorkloadSignature(editedWorkload);
    expect(editedSig).not.toBe(sig);
    expect(shouldSaveWorkload(editedSig, saved, null)).toBe(true);
  });

  it("discards the stored report id when the workload changes", () => {
    const originalSig = computeWorkloadSignature(baseWorkload);
    const storage = createMemoryStorage({
      [SAVED_REPORT_STORAGE_KEY]: JSON.stringify({
        id: "AbCdEf1234",
        workloadSignature: originalSig,
        createdAt: "2026-12-20T00:00:00.000Z",
      }),
    });

    expect(resolveActiveReportId(originalSig, storage)).toBe("AbCdEf1234");
    expect(storage.has(SAVED_REPORT_STORAGE_KEY)).toBe(true);

    const editedWorkload: Workload = {
      lines: [{ ...baseWorkload.lines[0], inputTokens: 4_000 }],
    };
    const editedSig = computeWorkloadSignature(editedWorkload);

    expect(resolveActiveReportId(editedSig, storage)).toBeNull();
    expect(storage.has(SAVED_REPORT_STORAGE_KEY)).toBe(false);
  });
});

describe("public report page privacy", () => {
  it("does not directly import or render LeadForm in app/report/[id]/page.tsx", () => {
    const pagePath = path.resolve(
      process.cwd(),
      "app/report/[id]/page.tsx"
    );
    const source = readFileSync(pagePath, "utf8");

    expect(source).not.toMatch(/from\s+["']@\/components\/LeadForm["']/);
    expect(source).not.toMatch(/<LeadForm[\s/>]/);
    expect(source).toContain("ReportOwnerLeadPanel");
    expect(source).toContain("Run your own numbers free");
  });
});
