import { afterEach, describe, expect, it } from "vitest";
import {
  formatMonthlyUsd,
  formatUsd,
  getSiteHostname,
  getSiteUrl,
  roundMoney,
} from "@/lib/format";

const ORIGINAL_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (ORIGINAL_SITE_URL === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = ORIGINAL_SITE_URL;
  }
});

describe("roundMoney", () => {
  it("never returns negative numbers or non-finite values", () => {
    expect(roundMoney(-50)).toBe(0);
    expect(roundMoney(-0.01)).toBe(0);
    expect(roundMoney(Number.NaN)).toBe(0);
    expect(roundMoney(Number.POSITIVE_INFINITY)).toBe(0);
    expect(roundMoney(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it("drops decimals at or above $100", () => {
    expect(roundMoney(100.49)).toBe(100);
    expect(roundMoney(100.5)).toBe(101);
    expect(roundMoney(14400.78)).toBe(14401);
    expect(roundMoney(99.999)).toBe(100);
  });

  it("rounds consistently to cents below $100", () => {
    expect(roundMoney(42.345)).toBe(42.35);
    expect(roundMoney(12)).toBe(12);
    expect(roundMoney(0)).toBe(0);
  });
});

describe("formatUsd", () => {
  it("formats zero and negative values as $0", () => {
    expect(formatUsd(0)).toBe("$0");
    expect(formatUsd(-1234)).toBe("$0");
  });

  it("formats values below $100 with decimals only when needed", () => {
    expect(formatUsd(42)).toBe("$42");
    expect(formatUsd(12.5)).toBe("$12.50");
    expect(formatUsd(99.99)).toBe("$99.99");
  });

  it("formats values from $100 to $99,999 with commas and no decimals", () => {
    expect(formatUsd(100)).toBe("$100");
    expect(formatUsd(1200.4)).toBe("$1,200");
    expect(formatUsd(14400)).toBe("$14,400");
    expect(formatUsd(99999.4)).toBe("$99,999");
  });

  it("uses compact notation for large numbers (>= $100,000)", () => {
    expect(formatUsd(100_000)).toBe("$100K");
    expect(formatUsd(144_200)).toBe("$144K");
    expect(formatUsd(1_000_000)).toBe("$1M");
    expect(formatUsd(1_250_000)).toBe("$1.3M");
    expect(formatUsd(2_400_000)).toBe("$2.4M");
  });

  it("supports explicit compact override", () => {
    expect(formatUsd(14_400, { compact: true })).toBe("$14.4K");
    expect(formatUsd(250_000, { compact: false })).toBe("$250,000");
  });
});

describe("formatMonthlyUsd", () => {
  it("appends /mo suffix", () => {
    expect(formatMonthlyUsd(1200)).toBe("$1,200/mo");
    expect(formatMonthlyUsd(-5)).toBe("$0/mo");
  });
});

describe("site URL helpers", () => {
  it("reads NEXT_PUBLIC_SITE_URL origin and hostname", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://tokentrim.example.com/some/path";
    expect(getSiteUrl()).toBe("https://tokentrim.example.com");
    expect(getSiteHostname()).toBe("tokentrim.example.com");
  });

  it("falls back safely when missing or invalid", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(getSiteUrl()).toBe("http://localhost:3000");
    expect(getSiteHostname()).toBe("localhost");

    process.env.NEXT_PUBLIC_SITE_URL = "not-a-valid-url";
    expect(getSiteUrl()).toBe("http://localhost:3000");
    expect(getSiteHostname()).toBe("localhost");
  });
});
