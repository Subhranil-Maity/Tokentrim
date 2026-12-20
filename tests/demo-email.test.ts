import { afterEach, describe, expect, it, vi } from "vitest";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn(async () => undefined),
  };
});

import { GET } from "@/app/demo/email/[kind]/route";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  vi.clearAllMocks();
  process.env = { ...ORIGINAL_ENV };
});

describe("demo email preview route", () => {
  it("returns 404 when DEMO_ENABLED is not true", async () => {
    process.env.DEMO_ENABLED = "false";

    const res = await GET(new Request("http://localhost:3000/demo/email/report"), {
      params: Promise.resolve({ kind: "report" }),
    });

    expect(res.status).toBe(404);
  });

  it("returns HTML preview when DEMO_ENABLED is true", async () => {
    process.env.DEMO_ENABLED = "true";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";

    const res = await GET(new Request("http://localhost:3000/demo/email/report"), {
      params: Promise.resolve({ kind: "report" }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("Tokentrim");
    expect(html).toContain("DEMO000000");
    expect(html).toContain("Acme Inc");
  });

  it("returns plain text preview when format=text", async () => {
    process.env.DEMO_ENABLED = "true";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";

    const res = await GET(
      new Request("http://localhost:3000/demo/email/price_alert?format=text"),
      { params: Promise.resolve({ kind: "price_alert" }) }
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/plain");
    const text = await res.text();
    expect(text).toContain("http://localhost:3000/report/DEMO000000");
    expect(text).toContain("Powered by Meterline");
  });

  it("returns 404 for unknown template kind", async () => {
    process.env.DEMO_ENABLED = "true";

    const res = await GET(
      new Request("http://localhost:3000/demo/email/unknown"),
      { params: Promise.resolve({ kind: "unknown" }) }
    );

    expect(res.status).toBe(404);
  });
});
