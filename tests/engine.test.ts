import { describe, expect, it } from "vitest";
import { calcCurrentCost } from "@/lib/engine/current";
import { applyCaching } from "@/lib/engine/caching";
import { applyBatch } from "@/lib/engine/batch";
import { applyDowngrade } from "@/lib/engine/downgrade";
import { optimizeLine } from "@/lib/engine";
import { getTierModels } from "@/data/tiers";
import { getModel } from "@/data/pricing";
import type { WorkloadLine } from "@/lib/validation";

const baseLine = (overrides: Partial<WorkloadLine> = {}): WorkloadLine => ({
  label: "test",
  provider: "openai",
  model: "gpt-6.2-sol",
  requestsPerMonth: 1_000_000,
  inputTokens: 1_000,
  outputTokens: 500,
  task: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0,
  batchableShare: 0,
  ...overrides,
});

const expectClose = (a: number, b: number, digits = 6) => {
  expect(Math.abs(a - b)).toBeLessThan(10 ** -digits * 10);
};

describe("engine", () => {
  it("current cost matches a hand-calculated example", () => {
    // 1,000,000 req * 1,000 in = 1,000M in tokens * $2 = $2000
    // 1,000,000 req * 500 out = 500M out tokens * $10 = $5000
    const r = calcCurrentCost(baseLine());
    expect(r.model.id).toBe("gpt-6.2-sol");
    expect(r.inputCostUsd).toBe(2000);
    expect(r.outputCostUsd).toBe(5000);
    expect(r.totalCostUsd).toBe(7000);
  });

  it("downgrade never picks a model below the required tier", () => {
    const line = baseLine({
      model: "gpt-6.3-astra",
      task: "chat",
      quality: "good_enough",
      inputTokens: 1000,
    });
    const current = calcCurrentCost(line);
    const d = applyDowngrade(line, current);
    const tierIds = new Set(getTierModels(line.task, line.quality));
    expect(tierIds.has(d.selectedModel.id) || d.selectedModel.id === current.model.id).toBe(true);
    if (d.applied) {
      expect(tierIds.has(d.selectedModel.id)).toBe(true);
      expect(d.selectedModel.recommendable).toBe(true);
    }
    // never selects a flagship when tier is good_enough/cheapest (tier list is the constraint)
    for (const opt of d.options) {
      expect(tierIds.has(opt.model.id)).toBe(true);
    }
  });

  it("caching math uses the right read/write prices", () => {
    const line = baseLine({
      model: "gpt-6.2-sol",
      requestsPerMonth: 100_000,
      inputTokens: 1000,
      outputTokens: 0,
      cachedPrefixShare: 0.5,
    });
    const current = calcCurrentCost(line);
    const c = applyCaching(line, current.model, current.rates, current.inputCostUsd, current.outputCostUsd);
    // monthlyInputM = 100000*1000/1e6 = 100M. prefix 50% => 50M prefix, 50M uncached.
    // write events = min(100000, 8640)=8640, prefixTokensPerReqM = 1000*0.5/1e6 = 0.0005M
    // cacheWriteM = min(50, 8640*0.0005)=min(50,4.32)=4.32M
    // cacheReadM = 45.68M
    // uncached = 50M * $2 = $100; read = 45.68M * $0.1 = $4.568; write = 4.32M * $2.5 = $10.8
    expect(c.applied).toBe(true);
    expectClose(c.uncachedInputCostUsd, 100);
    expectClose(c.cachedReadCostUsd, 4.568);
    expectClose(c.cachedWriteCostUsd, 10.8);
    expectClose(c.costAfterUsd, 115.368);
  });

  it("caching is not applied when model has no cache pricing", () => {
    const line = baseLine({
      provider: "groq-llama",
      model: "llama-3.3-70b-versatile",
      requestsPerMonth: 100_000,
      inputTokens: 1000,
      outputTokens: 100,
      cachedPrefixShare: 0.8,
      task: "chat",
      quality: "frontier",
    });
    const current = calcCurrentCost(line);
    expect(current.rates.cacheReadPer1M).toBeNull();
    const c = applyCaching(line, current.model, current.rates, current.inputCostUsd, current.outputCostUsd);
    expect(c.applied).toBe(false);
    expect(c.savingsUsd).toBe(0);
    expect(c.costAfterUsd).toBe(c.costBeforeUsd);
  });

  it("batch savings only apply to the batchable share", () => {
    // gemini-4-hydrogen: in $1.5 out $7.5, batch in $0.75 out $3.75 (50% off)
    const line = baseLine({
      provider: "google",
      model: "gemini-4-hydrogen",
      task: "chat",
      quality: "good_enough",
      requestsPerMonth: 1000,
      inputTokens: 1000,
      outputTokens: 1000,
      batchableShare: 0.4,
      cachedPrefixShare: 0,
    });
    const current = calcCurrentCost(line);
    // input 1M tokens * $1.5 = $1.5, output 1M * $7.5 = $7.5, total $9
    const b = applyBatch(line, current.model, current.rates, current.inputCostUsd, 0, current.outputCostUsd);
    // only 40% gets 50% off: input savings = 1.5*0.4*0.5 = 0.3, output = 7.5*0.4*0.5 = 1.5, total 1.8
    expectClose(b.savingsUsd, 1.8);
    expectClose(b.costAfterUsd, 7.2);
  });

  it("no double-counting: lever sum equals total and baseline delta", () => {
    const line = baseLine({
      model: "gpt-6.3-astra",
      task: "chat",
      quality: "cheapest",
      requestsPerMonth: 200_000,
      inputTokens: 2000,
      outputTokens: 500,
      cachedPrefixShare: 0.6,
      batchableShare: 0.3,
    });
    const r = optimizeLine(line);
    const sum =
      r.levers.downgrade.savingsUsd +
      r.levers.caching.savingsUsd +
      r.levers.batch.savingsUsd +
      r.levers.routing.savingsUsd +
      r.levers.committed.savingsUsd;
    expectClose(r.totalSavingsUsd, sum, 5);
    expectClose(r.baselineMonthlyUsd - r.committedMonthlyUsd, r.totalSavingsUsd, 5);
    // caching/batch must run on the post-downgrade model
    expect(r.levers.caching.costBeforeUsd).toBeCloseTo(r.levers.downgrade.costAfterUsd, 6);
    expect(r.levers.batch.costBeforeUsd).toBeCloseTo(r.levers.caching.costAfterUsd, 6);
  });

  it("zero or edge inputs don't produce negative savings", () => {
    const cases: WorkloadLine[] = [
      baseLine({ requestsPerMonth: 0, cachedPrefixShare: 1, batchableShare: 1 }),
      baseLine({ requestsPerMonth: 1, inputTokens: 1, outputTokens: 1, cachedPrefixShare: 1, batchableShare: 1 }),
      baseLine({ model: "gpt-6-luna", task: "chat", quality: "cheapest", cachedPrefixShare: 0, batchableShare: 0 }),
      baseLine({ model: "gpt-6.2-sol", inputTokens: 999_999, task: "summarisation", quality: "cheapest" }),
    ];
    for (const line of cases) {
      const r = optimizeLine(line);
      expect(r.totalSavingsUsd).toBeGreaterThanOrEqual(0);
      expect(r.committedMonthlyUsd).toBeLessThanOrEqual(r.baselineMonthlyUsd + 1e-9);
      expect(r.onDemandOptimizedMonthlyUsd).toBeLessThanOrEqual(r.baselineMonthlyUsd + 1e-9);
      for (const k of ["downgrade", "caching", "batch", "routing", "committed"] as const) {
        expect(r.levers[k].savingsUsd).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("detects already-efficient workloads (no invented savings)", () => {
    // cheapest model, no cache/batch opportunity
    const line = baseLine({
      model: "llama-3.1-8b-instant",
      provider: "groq-llama",
      task: "chat",
      quality: "cheapest",
      requestsPerMonth: 1000,
      inputTokens: 100,
      outputTokens: 50,
      cachedPrefixShare: 0,
      batchableShare: 0,
    });
    const r = optimizeLine(line);
    // only committed discount may apply; small absolute savings => still real, not inflated
    expect(r.totalSavingsUsd).toBeGreaterThanOrEqual(0);
    // total is exact sum of levers (no inflation)
    const sum =
      r.levers.downgrade.savingsUsd +
      r.levers.caching.savingsUsd +
      r.levers.batch.savingsUsd +
      r.levers.routing.savingsUsd +
      r.levers.committed.savingsUsd;
    expectClose(r.totalSavingsUsd, sum, 5);
  });

  it("returns top 3 model options per line constrained to tier", () => {
    const line = baseLine({ model: "gpt-6.3-astra", task: "chat", quality: "good_enough" });
    const r = optimizeLine(line);
    expect(r.options.length).toBeGreaterThan(0);
    expect(r.options.length).toBeLessThanOrEqual(3);
    const tierIds = new Set(getTierModels(line.task, line.quality));
    for (const opt of r.options) {
      expect(tierIds.has(opt.model.id)).toBe(true);
      expect(opt.monthlyCostUsd).toBeGreaterThanOrEqual(0);
      expect(opt.tier).toBe("good_enough");
      expect(opt.tradeOff.length).toBeGreaterThan(0);
    }
    // cheapest-first
    for (let i = 1; i < r.options.length; i++) {
      expect(r.options[i].monthlyCostUsd).toBeGreaterThanOrEqual(r.options[i - 1].monthlyCostUsd);
    }
  });
});
