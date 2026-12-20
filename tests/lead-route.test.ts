import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { rpcMock, fromMock, sendReportEmailMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  fromMock: vi.fn(),
  sendReportEmailMock: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: rpcMock,
    from: fromMock,
  },
}));

vi.mock("@/lib/email", () => ({
  sendReportEmail: sendReportEmailMock,
}));

import { POST } from "@/app/api/lead/route";

const ORIGINAL_ENV = { ...process.env };
const VALID_REPORT_ID = "AbCdEf1234";

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {}
): Request {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("http://localhost:3000/api/lead", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-real-ip": "203.0.113.10",
      ...headers,
    },
    body: text,
  });
}

function setupSupabase(options: {
  reportExists?: boolean;
  insertError?: { code: string } | null;
  onInsert?: (row: Record<string, unknown>) => void;
  onUpdate?: (patch: Record<string, unknown>) => void;
} = {}) {
  const { reportExists = true, insertError = null, onInsert, onUpdate } = options;

  fromMock.mockImplementation((table: string) => {
    if (table === "reports") {
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: reportExists
                ? {
                    id: VALID_REPORT_ID,
                    result: {
                      totals: {
                        totalSavingsUsd: 2400,
                        totalSavingsPct: 38,
                      },
                    },
                  }
                : null,
              error: null,
            }),
          }),
        }),
      };
    }

    if (table === "leads") {
      return {
        insert: (row: Record<string, unknown>) => {
          onInsert?.(row);
          return {
            select: () => ({
              maybeSingle: async () => ({
                data: insertError ? null : { id: "lead-uuid-1" },
                error: insertError,
              }),
            }),
          };
        },
        update: (patch: Record<string, unknown>) => {
          onUpdate?.(patch);
          return {
            eq: async () => ({ error: null }),
          };
        },
      };
    }

    throw new Error(`Unexpected table: ${table}`);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.IP_HASH_SALT = "test-salt";
  process.env.EMAIL_DAILY_CAP = "80";
  rpcMock.mockResolvedValue({ data: true, error: null });
  sendReportEmailMock.mockResolvedValue({ ok: true, id: "resend_1" });
  setupSupabase();
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("POST /api/lead", () => {
  it("returns 413 for bodies over 4 KB", async () => {
    const oversized = JSON.stringify({
      reportId: VALID_REPORT_ID,
      email: "user@example.com",
      company: "a".repeat(4_500),
    });

    const res = await POST(makeRequest(oversized));
    expect(res.status).toBe(413);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(fromMock).not.toHaveBeenCalled();
  });

  it("returns 400 on invalid email", async () => {
    const res = await POST(
      makeRequest({
        reportId: VALID_REPORT_ID,
        email: "not-an-email",
        kind: "report",
      })
    );

    expect(res.status).toBe(400);
    const json = (await res.json()) as { fieldErrors?: Record<string, string> };
    expect(json.fieldErrors?.email).toBeTruthy();
    expect(sendReportEmailMock).not.toHaveBeenCalled();
  });

  it("returns silent 200 for honeypot submissions with no DB write and no send", async () => {
    const res = await POST(
      makeRequest({
        reportId: VALID_REPORT_ID,
        email: "bot@example.com",
        kind: "report",
        website: "https://spam.example",
      })
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean };
    expect(json.ok).toBe(true);
    expect(fromMock).not.toHaveBeenCalled();
    expect(sendReportEmailMock).not.toHaveBeenCalled();
  });

  it("returns 429 on the 6th request from the same IP in an hour", async () => {
    let ipCalls = 0;
    rpcMock.mockImplementation(async (fn: string, args: { p_key: string }) => {
      if (fn === "hit_rate_limit" && args.p_key.startsWith("lead:ip:")) {
        ipCalls += 1;
        return { data: ipCalls <= 5, error: null };
      }
      return { data: true, error: null };
    });

    for (let i = 1; i <= 5; i++) {
      const res = await POST(
        makeRequest({
          reportId: VALID_REPORT_ID,
          email: `user${i}@example.com`,
          kind: "report",
        })
      );
      expect(res.status).toBe(200);
    }

    const sixth = await POST(
      makeRequest({
        reportId: VALID_REPORT_ID,
        email: "user6@example.com",
        kind: "report",
      })
    );
    expect(sixth.status).toBe(429);
    expect(sixth.headers.get("Retry-After")).toBe("3600");
  });

  it("sends only one email for duplicate email+report submissions", async () => {
    let erSeen = false;
    rpcMock.mockImplementation(async (_fn: string, args: { p_key: string }) => {
      if (args.p_key.startsWith("lead:er:")) {
        if (erSeen) return { data: false, error: null };
        erSeen = true;
      }
      return { data: true, error: null };
    });

    const first = await POST(
      makeRequest({
        reportId: VALID_REPORT_ID,
        email: "dup@example.com",
        kind: "report",
      })
    );
    const second = await POST(
      makeRequest({
        reportId: VALID_REPORT_ID,
        email: "DUP@example.com",
        kind: "report",
      })
    );

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(sendReportEmailMock).toHaveBeenCalledTimes(1);
  });

  it("returns 404 when reportId does not exist", async () => {
    setupSupabase({ reportExists: false });

    const res = await POST(
      makeRequest({
        reportId: "Missing123",
        email: "user@example.com",
        kind: "report",
      })
    );

    expect(res.status).toBe(404);
    expect(sendReportEmailMock).not.toHaveBeenCalled();
  });

  it("saves lead as skipped without sending when global email cap is reached", async () => {
    const updates: Array<Record<string, unknown>> = [];
    setupSupabase({ onUpdate: (patch) => updates.push(patch) });

    rpcMock.mockImplementation(async (_fn: string, args: { p_key: string }) => {
      if (args.p_key === "email:global") {
        return { data: false, error: null };
      }
      return { data: true, error: null };
    });

    const res = await POST(
      makeRequest({
        reportId: VALID_REPORT_ID,
        email: "cap@example.com",
        kind: "report",
      })
    );

    expect(res.status).toBe(200);
    expect(sendReportEmailMock).not.toHaveBeenCalled();
    expect(updates).toContainEqual({ email_status: "skipped" });
  });

  it("returns 200 and marks status failed without leaking provider errors when Resend fails", async () => {
    const updates: Array<Record<string, unknown>> = [];
    setupSupabase({ onUpdate: (patch) => updates.push(patch) });
    sendReportEmailMock.mockResolvedValueOnce({
      ok: false,
      reason: "provider_error",
    });

    const res = await POST(
      makeRequest({
        reportId: VALID_REPORT_ID,
        email: "fail@example.com",
        kind: "report",
      })
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; message: string };
    expect(json.ok).toBe(true);
    expect(json.message).not.toContain("provider_error");
    expect(updates).toContainEqual({ email_status: "failed" });
  });
});
