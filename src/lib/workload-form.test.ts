import { describe, expect, it } from "vitest";
import {
  DEFAULT_FORM,
  newLine,
  parseSavedForm,
  toWorkloadLine,
  validateLine,
} from "./workload-form";

const [base] = DEFAULT_FORM.lines;

describe("workload form", () => {
  it("turns form text into engine numbers", () => {
    const line = toWorkloadLine({ ...base, requests: "1,200 000", prefixPercent: 35 });
    expect(line?.requestsPerMonth).toBe(1_200_000);
    expect(line?.repeatedPrefixShare).toBe(0.35);
  });

  it("rejects empty, negative and non-number values", () => {
    for (const requests of ["", "0", "-5", "abc", "1.5", "1e9"]) {
      expect(validateLine({ ...base, requests }).requests, requests).toBeDefined();
      expect(toWorkloadLine({ ...base, requests })).toBeNull();
    }
    // Zero output tokens is allowed.
    expect(validateLine({ ...base, outputTokens: "0" })).toEqual({});
  });

  it("restores what was saved, and gives every new line a fresh id", () => {
    const saved = { ...DEFAULT_FORM, lines: [base, newLine([base])], hourlyRate: "90" };
    expect(saved.lines[1].id).toBe("line-2");
    expect(parseSavedForm(JSON.stringify(saved))).toEqual(saved);
  });

  it("survives broken saved data", () => {
    const broken = [null, "", "{oops", "null", "[]", '{"lines":[]}', '{"lines":[{"id":"line-1"}]}'];
    for (const json of broken) expect(parseSavedForm(json)).toEqual(DEFAULT_FORM);

    // A model we no longer list: that line is dropped and the good one stays.
    const mixed = { ...DEFAULT_FORM, lines: [{ ...base, id: "line-2", modelId: "gone" }, base] };
    expect(parseSavedForm(JSON.stringify(mixed)).lines).toEqual([base]);
  });
});
