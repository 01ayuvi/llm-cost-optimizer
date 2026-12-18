import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calculateLine } from "./calculate";
import { MODELS } from "./models";

describe("MODELS", () => {
  it("matches the prices written in PRICING_SOURCES.md", () => {
    const sources = readFileSync("PRICING_SOURCES.md", "utf8").split("\n");
    // "$0.10" in the doc and 0.1 in code are the same price, so compare as numbers.
    const dollars = (text: string) =>
      [...text.matchAll(/\$(\d+(?:\.\d+)?)/g)].map((match) => Number(match[1]));

    for (const model of MODELS) {
      const price = sources.find((l) => l.startsWith(`- ${model.id}: `));
      expect(price, model.id).toBeDefined();
      expect(dollars(price!), model.id).toEqual([model.inputPrice, model.outputPrice]);

      const caching = sources.find((l) => l.startsWith(`- Prompt caching (${model.id}): `));
      const expected = [model.cacheWritePrice, model.cacheReadPrice].filter((p) => p !== null);
      expect(dollars(caching ?? ""), model.id).toEqual(expected);
    }
  });

  it("has unique ids, and cache reads are always cheaper than normal input", () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    for (const model of MODELS) {
      if (model.cacheReadPrice !== null) {
        expect(model.cacheReadPrice, model.id).toBeLessThan(model.inputPrice);
      }
    }
  });
});

describe("calculateLine with unrated models", () => {
  it("never recommends a model that has no quality tier for the task", () => {
    const unrated = MODELS.map((m) => ({ ...m, tier: {} }));
    const result = calculateLine(
      {
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 1000,
        avgInputTokens: 2000,
        avgOutputTokens: 500,
        taskType: "chat",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0,
        deferrableShare: 0,
      },
      unrated,
    );
    expect(result.recommendedModelId).toBe("gpt-6.3-astra");
    expect(result.savings.downgrade).toBe(0);
  });
});
