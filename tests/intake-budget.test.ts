import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const fromMock = vi.fn();

vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
    from: (...args: unknown[]) => fromMock(...args),
  },
}));

import {
  getAiStatus,
  reserveBudget,
  worstCaseCostMicro,
} from "@/lib/budget";

const ORIGINAL_ENV = { ...process.env };

function setBaseAiEnv() {
  process.env.AI_ENABLED = "true";
  process.env.LLM_API_KEY = "test-key-secret-value";
  process.env.LLM_MODEL = "gemini-test-model";
  process.env.LLM_INPUT_PRICE_PER_1M = "0.10";
  process.env.LLM_OUTPUT_PRICE_PER_1M = "0.40";
  process.env.LLM_DAILY_BUDGET_USD = "2";
  process.env.LLM_MAX_OUTPUT_TOKENS = "800";
  process.env.LLM_TIMEOUT_MS = "8000";
  process.env.IP_HASH_SALT = "test-salt";
}

function mockSpendQuery(spentMicroUsd: number, error: unknown = null) {
  const maybeSingle = vi.fn().mockResolvedValue({
    data: error ? null : { micro_usd: spentMicroUsd },
    error,
  });
  const eq = vi.fn().mockReturnValue({ maybeSingle });
  const select = vi.fn().mockReturnValue({ eq });
  fromMock.mockReturnValue({ select });
}

describe("lib/budget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setBaseAiEnv();
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("worstCaseCostMicro returns exact rounded-up integer for known inputs", () => {
    // 300 chars + 30 chars = 330 chars -> ceil(330/3) = 110 input tokens
    // 110 * 0.10 + 800 * 0.40 = 11 + 320 = 331 micro-USD
    const cost = worstCaseCostMicro("a".repeat(300), "b".repeat(30), {
      inputPricePer1M: 0.1,
      outputPricePer1M: 0.4,
      maxOutputTokens: 800,
    });
    expect(cost).toBe(331);
  });

  it("reserveBudget returns daily_limit when RPC returns false", async () => {
    rpcMock.mockResolvedValueOnce({ data: false, error: null });
    const res = await reserveBudget("sys", "user description");
    expect(res).toEqual({ ok: false, reason: "daily_limit" });
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(rpcMock.mock.calls[0][0]).toBe("reserve_llm_budget");
  });

  it("reserveBudget fails closed with budget_error when RPC errors", async () => {
    rpcMock.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST000", message: "db error" },
    });
    const res = await reserveBudget("sys", "user description");
    expect(res).toEqual({ ok: false, reason: "budget_error" });
  });

  it("getAiStatus handles ai_disabled, not_configured, daily_limit, and available", async () => {
    process.env.AI_ENABLED = "false";
    expect(await getAiStatus()).toEqual({
      available: false,
      reason: "ai_disabled",
    });

    process.env.AI_ENABLED = "true";
    delete process.env.LLM_MODEL;
    expect(await getAiStatus()).toEqual({
      available: false,
      reason: "not_configured",
    });

    setBaseAiEnv();
    process.env.LLM_DAILY_BUDGET_USD = "0.0001"; // 100 micro-USD cap
    mockSpendQuery(0);
    expect(await getAiStatus()).toEqual({
      available: false,
      reason: "daily_limit",
    });

    setBaseAiEnv();
    mockSpendQuery(1_000); // well under $2 = 2,000,000 micro-USD
    expect(await getAiStatus()).toEqual({ available: true });
  });
});
