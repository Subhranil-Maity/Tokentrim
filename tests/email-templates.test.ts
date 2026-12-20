import { describe, expect, it } from "vitest";
import {
  EMAIL_SUBJECTS,
  renderEmailTemplate,
  type EmailKind,
} from "@/lib/email-templates";

const KINDS: EmailKind[] = ["report", "price_alert", "call"];
const REPORT_URL = "https://tokentrim.example/report/AbCdEf1234";

describe("email-templates", () => {
  it("returns subject, html, and text for all three kinds", () => {
    for (const kind of KINDS) {
      const rendered = renderEmailTemplate(kind, {
        reportUrl: REPORT_URL,
        savingsText: "Save about $2,400/month (38%)",
        company: "Acme Inc",
        year: 2026,
      });

      expect(rendered.subject).toBe(EMAIL_SUBJECTS[kind]);
      expect(rendered.html).toContain("Tokentrim");
      expect(rendered.html).toContain("Powered by Meterline");
      expect(rendered.text).toContain("Powered by Meterline");
      expect(rendered.html).toContain(REPORT_URL);
      expect(rendered.text).toContain(REPORT_URL);
    }
  });

  it("escapes HTML in user-supplied company and savings text", () => {
    const xssCompany = `<script>alert("xss")</script>`;
    const xssSavings = `<img src=x onerror="alert(1)"> & 'quotes'`;

    for (const kind of KINDS) {
      const rendered = renderEmailTemplate(kind, {
        reportUrl: REPORT_URL,
        company: xssCompany,
        savingsText: xssSavings,
      });

      expect(rendered.html).not.toContain("<script>");
      expect(rendered.html).toContain(
        "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
      );
      expect(rendered.html).not.toContain("<img ");
      expect(rendered.html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    }
  });

  it("contains no remote images, script tags, or button elements", () => {
    for (const kind of KINDS) {
      const rendered = renderEmailTemplate(kind, {
        reportUrl: REPORT_URL,
        savingsText: "Save about $1,200/month",
        company: "Acme Inc",
      });

      expect(rendered.html).not.toMatch(/<script[\s>]/i);
      expect(rendered.html).not.toMatch(/<img[\s>]/i);
      expect(rendered.html).not.toMatch(/<button[\s>]/i);
      expect(rendered.html).toContain("#0B1220");
      expect(rendered.html).toContain("#16A34A");
    }
  });

  it("includes unsubscribe mailto link on price_alert when unsubscribeEmail is set", () => {
    const rendered = renderEmailTemplate("price_alert", {
      reportUrl: REPORT_URL,
      unsubscribeEmail: "owner@tokentrim.example",
    });

    expect(rendered.html).toContain("mailto:owner@tokentrim.example?subject=unsubscribe");
    expect(rendered.text).toContain("owner@tokentrim.example");
  });
});
