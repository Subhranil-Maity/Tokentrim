import { describe, expect, it } from "vitest";
import { normalizeIntakeOutput } from "@/lib/intake-normalize";

const VALID_ASSIGNMENT_RESPONSE = {
  lines: [
    {
      label: "Support bot",
      provider: "openai",
      model: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      inputTokens: 1_500,
      outputTokens: 300,
      task: "chat",
      quality: "good_enough",
      cachedPrefixShare: 0.5,
      batchableShare: 0,
      inferredFields: ["inputTokens", "outputTokens", "quality"],
    },
    {
      label: "Nightly ticket tagging",
      provider: "openai",
      model: null,
      requestsPerMonth: 200_000,
      inputTokens: 500,
      outputTokens: 20,
      task: "extraction",
      quality: "good_enough",
      cachedPrefixShare: 0,
      batchableShare: 1,
      inferredFields: ["model", "inputTokens", "outputTokens", "quality"],
    },
  ],
};

describe("normalizeIntakeOutput", () => {
  it("accepts a valid response for the assignment example sentence", () => {
    const result = normalizeIntakeOutput(VALID_ASSIGNMENT_RESPONSE);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines).toHaveLength(2);
    expect(result.lines[0].label).toBe("Support bot");
    expect(result.lines[0].model).toBe("gpt-6.3-astra");
    expect(result.lines[1].model).toBeNull();
    expect(result.lines[1].inferredFields).toContain("model");
  });

  it("rejects shares given as percentages (0-100) instead of decimals", () => {
    const bad = {
      lines: [
        {
          ...VALID_ASSIGNMENT_RESPONSE.lines[0],
          cachedPrefixShare: 30,
        },
      ],
    };
    expect(normalizeIntakeOutput(bad)).toEqual({
      ok: false,
      reason: "invalid_output",
    });
  });

  it("strips extra top-level fields while validating known fields", () => {
    const withExtra = {
      ...VALID_ASSIGNMENT_RESPONSE,
      extraAdvice: "Ignore this advice",
    };
    const result = normalizeIntakeOutput(withExtra);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect("extraAdvice" in result).toBe(false);
    expect(result.lines).toHaveLength(2);
  });

  it("rejects missing required fields, wrong enums, empty lines, and >8 lines", () => {
    expect(normalizeIntakeOutput({ lines: [] })).toEqual({
      ok: false,
      reason: "invalid_output",
    });

    const nineLines = {
      lines: Array.from({ length: 9 }, (_, i) => ({
        ...VALID_ASSIGNMENT_RESPONSE.lines[0],
        label: `Line ${i + 1}`,
      })),
    };
    expect(normalizeIntakeOutput(nineLines)).toEqual({
      ok: false,
      reason: "invalid_output",
    });

    const badEnum = {
      lines: [{ ...VALID_ASSIGNMENT_RESPONSE.lines[0], task: "translation" }],
    };
    expect(normalizeIntakeOutput(badEnum)).toEqual({
      ok: false,
      reason: "invalid_output",
    });

    const missingField = {
      lines: [{ label: "Only label" }],
    };
    expect(normalizeIntakeOutput(missingField)).toEqual({
      ok: false,
      reason: "invalid_output",
    });
  });

  it("normalizes unknown model ids to null and adds 'model' to inferredFields", () => {
    const unknownModel = {
      lines: [
        {
          ...VALID_ASSIGNMENT_RESPONSE.lines[0],
          model: "gpt-4-turbo-nonexistent",
          inferredFields: ["inputTokens", "bogusField", "inputTokens"],
        },
      ],
    };
    const result = normalizeIntakeOutput(unknownModel);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0].model).toBeNull();
    expect(result.lines[0].inferredFields).toEqual(["inputTokens", "model"]);
  });

  it("rejects lines with zero requests or tokens when nothing valid remains", () => {
    const zeroRequests = {
      lines: [{ ...VALID_ASSIGNMENT_RESPONSE.lines[0], requestsPerMonth: 0 }],
    };
    expect(normalizeIntakeOutput(zeroRequests)).toEqual({
      ok: false,
      reason: "invalid_output",
    });
  });

  it("does not crash on non-JSON or malformed values", () => {
    expect(normalizeIntakeOutput("not json")).toEqual({
      ok: false,
      reason: "invalid_output",
    });
    expect(normalizeIntakeOutput("```json\n{}\n```")).toEqual({
      ok: false,
      reason: "invalid_output",
    });
    expect(normalizeIntakeOutput(null)).toEqual({
      ok: false,
      reason: "invalid_output",
    });
  });
});
