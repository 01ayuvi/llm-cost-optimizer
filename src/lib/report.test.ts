import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODELS } from "./engine/models";
import type { WorkloadLine } from "./engine/types";
import { modelName } from "./labels";
import { buildReport, migrationPayback } from "./report";

// These tests use the real catalog, so they check rules and wording, not prices.

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 2000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0,
    deferrableShare: 0,
    ...overrides,
  };
}

describe("buildReport", () => {
  it("adds up the lines, and lever totals equal the total saving", () => {
    const report = buildReport(
      [
        line({ repeatedPrefixShare: 0.5, deferrableShare: 0.5 }),
        line({ qualityRequirement: "must_stay_frontier", repeatedPrefixShare: 0.8 }),
      ],
      MODELS,
    );
    const levers = Object.values(report.levers).reduce((a, b) => a + b, 0);
    expect(levers).toBeCloseTo(report.monthlySavings, 6);
    expect(report.currentMonthlyCost - report.optimizedMonthlyCost).toBeCloseTo(levers, 6);
    expect(report.annualSavings).toBeCloseTo(report.monthlySavings * 12, 6);
  });

  it("picks the verdict from the size of the saving", () => {
    const verdict = (overrides: Partial<WorkloadLine>) =>
      buildReport([line(overrides)], MODELS).verdict;
    expect(verdict({})).toBe("big");
    expect(verdict({ requestsPerMonth: 20_000 })).toBe("normal");
    expect(verdict({ requestsPerMonth: 500 })).toBe("small");

    const cheap = buildReport([line({ modelId: "claude-haiku-5-5" })], MODELS);
    expect(cheap.verdict).toBe("efficient");
    expect(cheap.monthlySavings).toBe(0);
    expect(cheap.lines[0].reason).toContain("Keep Claude Haiku 5.5");
  });

  it("names a new provider only when the company is not already in use", () => {
    const code = line({ taskType: "code" });
    const alone = buildReport([code], MODELS).lines[0];
    expect(alone.result.recommendedModelId).toBe("deepseek-flash");
    expect(alone.newProviders).toEqual(["DeepSeek"]);

    const both = buildReport([code, line({ modelId: "deepseek-v4-pro" })], MODELS);
    expect(both.lines[0].newProviders).toEqual([]);
  });

  it("flags thin evidence and higher risk on a budget pick", () => {
    const [report] = buildReport(
      [line({ qualityRequirement: "cheapest_that_works" })],
      MODELS,
    ).lines;
    expect(report.thinEvidence).toEqual(["Ministral 3 3B"]);
    expect(report.switchRisk?.level).toBe("Higher risk");
  });

  it("never calls a setup efficient when the model is below the quality asked for", () => {
    const report = buildReport([line({ modelId: "claude-haiku-5-5", taskType: "code" })], MODELS);
    expect(report.verdict).toBe("too_weak");
    expect(report.lines[0].reason).toContain("below the quality you asked for");
  });

  it("warns when the current model is not suitable, and suggests a stronger one", () => {
    const [report] = buildReport(
      [
        line({
          modelId: "ministral-3-3b-25-12",
          taskType: "code",
          qualityRequirement: "cheapest_that_works",
        }),
      ],
      MODELS,
    ).lines;
    expect(report.currentModelWarning).toMatch(/below our minimum.*Test a stronger model such as/);
    expect(buildReport([line()], MODELS).lines[0].currentModelWarning).toBeNull();
  });
});

describe("retiring models", () => {
  it("lists each retiring model once, with its workloads", () => {
    const lines = [line({ modelId: "gpt-4o" }), line(), line({ modelId: "gpt-4o" })];
    const { retiring } = buildReport(lines, MODELS);
    expect(retiring).toHaveLength(1);
    expect(retiring[0]).toMatchObject({ name: "GPT-4o", date: "2027-01-14", workloads: [1, 3] });
    expect(retiring[0].withoutSwitch).toEqual([]);
    expect(buildReport([line()], MODELS).retiring).toEqual([]);
  });

  it("never says to keep a model that is being shut down", () => {
    const frontier = line({ modelId: "gpt-4o-mini", qualityRequirement: "must_stay_frontier" });
    const report = buildReport([frontier], MODELS);
    expect(report.retiring[0].withoutSwitch).toEqual([1]);
    expect(report.lines[0].reason).toContain("is being shut down");
    expect(report.lines[0].reason).not.toContain("Keep");
  });

  it("has every date and link in PRICING_SOURCES.md, and never recommends those models", () => {
    const doc = readFileSync("PRICING_SOURCES.md", "utf8").split("\n");
    const retiring = MODELS.filter((m) => m.retirement);
    expect(retiring).toHaveLength(5);
    for (const { id, legacy, retirement } of retiring) {
      const source = doc.find((l) => l.startsWith(`- Shutdown date (${id}):`));
      expect(source, id).toContain(retirement!.date);
      expect(source, id).toContain(retirement!.sourceUrl);
      expect(legacy, id).toBe(true);
    }
  });
});

it("counts only switching and routing as savings the Meterline gateway can deliver", () => {
  const { levers, gatewayMonthlySaving } = buildReport(
    [line({ repeatedPrefixShare: 0.5, deferrableShare: 0.5 })],
    MODELS,
  );
  expect(gatewayMonthlySaving).toBeCloseTo(levers.downgrade + levers.routing, 6);
  expect(levers.caching + levers.batch).toBeGreaterThan(0);
});

describe("migrationPayback", () => {
  it("subtracts the one-off cost from first-year savings", () => {
    // 20 h x $100 = $2,000. $500 a month = $6,000 a year, so $4,000 net after 4 months.
    expect(migrationPayback(500, 20, 100)).toEqual({
      cost: 2000,
      firstYearNet: 4000,
      paybackMonths: 4,
    });
    expect(migrationPayback(0, 20, 100).paybackMonths).toBeNull();
  });
});

it("gives every model a display name", () => {
  for (const { id } of MODELS) expect(modelName(id), id).not.toBe(id);
});
