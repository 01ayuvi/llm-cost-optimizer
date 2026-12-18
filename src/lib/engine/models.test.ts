import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calculateLine } from "./calculate";
import { MODELS } from "./models";
import type { TokenPrices } from "./types";

describe("MODELS", () => {
  it("matches the prices written in PRICING_SOURCES.md", () => {
    const sources = readFileSync("PRICING_SOURCES.md", "utf8").split("\n");
    // "$0.10" in the doc and 0.1 in code are the same price, so compare as numbers.
    const dollars = (text: string) =>
      [...text.matchAll(/\$(\d+(?:\.\d+)?)/g)].map((match) => Number(match[1]));

    const check = (prices: TokenPrices, priceLabel: string, cachingLabel: string) => {
      const price = sources.find((l) => l.startsWith(`- ${priceLabel}: `));
      expect(dollars(price ?? ""), priceLabel).toEqual([prices.inputPrice, prices.outputPrice]);

      const caching = sources.find((l) => l.startsWith(`- Prompt caching (${cachingLabel}): `));
      const expected = [prices.cacheWritePrice, prices.cacheReadPrice].filter((p) => p !== null);
      expect(dollars(caching ?? ""), cachingLabel).toEqual(expected);
    };

    for (const model of MODELS) {
      check(model, model.id, model.id);
      if (model.longContext) {
        const over = `over ${model.longContext.aboveInputTokens / 1000}K input tokens`;
        check(model.longContext, `${model.id} (${over})`, `${model.id}, ${over}`);
      }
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
