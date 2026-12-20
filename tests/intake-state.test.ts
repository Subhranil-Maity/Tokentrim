import { describe, expect, it } from "vitest";
import {
  clearInferredFieldsForPatch,
  intakeLinesToDraft,
  removeInferredLine,
  validateDraftWorkload,
} from "@/lib/intake-state";

describe("intake review state helpers", () => {
  it("disables confirm until workload passes schema and null models are chosen", () => {
    const converted = intakeLinesToDraft([
      {
        label: "Support bot",
        provider: "openai",
        model: null,
        requestsPerMonth: 40_000,
        inputTokens: 1_500,
        outputTokens: 300,
        task: "chat",
        quality: "good_enough",
        cachedPrefixShare: 0.5,
        batchableShare: 0,
        inferredFields: ["model", "inputTokens"],
      },
    ]);

    const invalid = validateDraftWorkload(converted.draftLines);
    expect(invalid.valid).toBe(false);
    expect(invalid.fieldErrors["lines.0.model"]).toBeTruthy();

    const fixed = validateDraftWorkload([
      { ...converted.draftLines[0], model: "gpt-6.3-astra" },
    ]);
    expect(fixed.valid).toBe(true);
    expect(fixed.workload?.lines[0].model).toBe("gpt-6.3-astra");
  });

  it("clears the inferred badge when a field is edited", () => {
    const inferred = { 0: ["model", "inputTokens", "quality"] };
    const afterEdit = clearInferredFieldsForPatch(inferred, 0, {
      inputTokens: 2000,
    });
    expect(afterEdit[0]).toEqual(["model", "quality"]);

    const afterClearingAll = clearInferredFieldsForPatch(
      { 0: ["model"] },
      0,
      { model: "gpt-6.3-astra" }
    );
    expect(afterClearingAll[0]).toBeUndefined();
  });

  it("shifts inferred indices down when a line is removed", () => {
    const inferred = { 0: ["model"], 1: ["inputTokens"], 2: ["quality"] };
    expect(removeInferredLine(inferred, 1)).toEqual({
      0: ["model"],
      1: ["quality"],
    });
  });
});
