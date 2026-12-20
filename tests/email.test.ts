import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendMock = vi.fn();

vi.mock("resend", () => ({
  Resend: class MockResend {
    emails = {
      send: sendMock,
    };
  },
}));

import { sendReportEmail } from "@/lib/email";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  vi.clearAllMocks();
  process.env.RESEND_API_KEY = "re_test_secret_key_12345";
  process.env.EMAIL_DOMAIN = "tokentrim.example";
  process.env.NEXT_PUBLIC_SITE_URL = "https://app.tokentrim.example/";
  delete process.env.NOTIFY_EMAIL;
});

afterEach(() => {
  vi.useRealTimers();
  process.env = { ...ORIGINAL_ENV };
});

describe("lib/email sendReportEmail", () => {
  it("builds the report link from env and attaches an idempotency key", async () => {
    sendMock.mockResolvedValueOnce({ data: { id: "email_123" }, error: null });

    const result = await sendReportEmail({
      to: "User@Example.com",
      reportId: "AbCdEf1234",
      kind: "report",
      savingsText: "Save about $2,400/month (38%)",
    });

    expect(result).toEqual({ ok: true, id: "email_123" });
    expect(sendMock).toHaveBeenCalledTimes(1);

    const [payload, options] = sendMock.mock.calls[0];
    expect(payload.from).toBe("Tokentrim <noreply@tokentrim.example>");
    expect(payload.to).toBe("user@example.com");
    expect(payload.html).toContain("https://app.tokentrim.example/report/AbCdEf1234");
    expect(payload.text).toContain("https://app.tokentrim.example/report/AbCdEf1234");
    expect(payload.headers["Idempotency-Key"]).toMatch(
      /^AbCdEf1234:[a-f0-9]{64}:report:\d{4}-\d{2}-\d{2}$/
    );
    expect(options).toEqual({
      idempotencyKey: payload.headers["Idempotency-Key"],
    });
  });

  it("rejects an invalid reportId without calling Resend", async () => {
    const result = await sendReportEmail({
      to: "user@example.com",
      reportId: "bad/id",
      kind: "report",
    });

    expect(result).toEqual({ ok: false, reason: "invalid_report_id" });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("returns ok:false on timeout without throwing", async () => {
    vi.useFakeTimers();
    sendMock.mockImplementationOnce(
      () => new Promise(() => {
        // never resolves
      })
    );

    const promise = sendReportEmail({
      to: "user@example.com",
      reportId: "AbCdEf1234",
      kind: "report",
    });

    await vi.advanceTimersByTimeAsync(8_001);
    const result = await promise;

    expect(result).toEqual({ ok: false, reason: "timeout" });
  });

  it("does not leak API key or recipient email when provider returns an error", async () => {
    sendMock.mockResolvedValueOnce({
      data: null,
      error: {
        message: "Failed with re_test_secret_key_12345 for user@example.com",
      },
    });

    const result = await sendReportEmail({
      to: "user@example.com",
      reportId: "AbCdEf1234",
      kind: "report",
    });

    expect(result).toEqual({ ok: false, reason: "provider_error" });
    expect(JSON.stringify(result)).not.toContain("re_test_secret_key_12345");
    expect(JSON.stringify(result)).not.toContain("user@example.com");
  });

  it("sends owner notification for call leads when NOTIFY_EMAIL is set", async () => {
    process.env.NOTIFY_EMAIL = "owner@tokentrim.example";
    sendMock
      .mockResolvedValueOnce({ data: { id: "email_lead" }, error: null })
      .mockRejectedValueOnce(new Error("notify failed"));

    const result = await sendReportEmail({
      to: "lead@example.com",
      reportId: "AbCdEf1234",
      kind: "call",
      company: "Acme",
    });

    expect(result).toEqual({ ok: true, id: "email_lead" });
    expect(sendMock).toHaveBeenCalledTimes(2);
    expect(sendMock.mock.calls[1][0].to).toBe("owner@tokentrim.example");
  });
});
