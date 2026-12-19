import { describe, expect, it } from "vitest";
import { calculateLine, compareOptions, METERLINE_DISCOUNT } from "./calculate";
import type { Model, QualityTier, TaskType, WorkloadLine } from "./types";

// ---------------------------------------------------------------------------
// FIXTURE prices: made up for testing, NOT real provider prices.
// All prices are $ per 1M tokens. Hand-worked expected values are in comments.
// ---------------------------------------------------------------------------

/** Same tier for every task type, with optional per-task overrides. */
function tiers(tier: QualityTier, overrides: Partial<Record<TaskType, QualityTier>> = {}) {
  return {
    chat: tier,
    classification: tier,
    summarisation: tier,
    code: tier,
    rag: tier,
    agentic: tier,
    ...overrides,
  };
}

const alphaLarge: Model = {
  id: "alpha-large", provider: "openai", tier: tiers("frontier"),
  inputPrice: 10, outputPrice: 30, cacheReadPrice: 1, cacheWritePrice: null, batchDiscount: 0.5,
};
const alphaSmall: Model = {
  id: "alpha-small", provider: "openai", tier: tiers("budget"),
  inputPrice: 0.5, outputPrice: 1.5, cacheReadPrice: 0.05, cacheWritePrice: null, batchDiscount: 0.5,
};
const betaLarge: Model = {
  id: "beta-large", provider: "anthropic", tier: tiers("frontier"),
  inputPrice: 5, outputPrice: 15, cacheReadPrice: 0.5, cacheWritePrice: 6.25, batchDiscount: 0.5,
};
const betaMid: Model = {
  id: "beta-mid", provider: "anthropic", tier: tiers("good_enough"),
  inputPrice: 2, outputPrice: 6, cacheReadPrice: 0.2, cacheWritePrice: 2.5, batchDiscount: 0.5,
};
// Good enough at most tasks but only budget at code; no prompt caching.
const gammaMid: Model = {
  id: "gamma-mid", provider: "google", tier: tiers("good_enough", { code: "budget" }),
  inputPrice: 1, outputPrice: 4, cacheReadPrice: null, cacheWritePrice: null, batchDiscount: 0.5,
};

const catalog = [alphaLarge, alphaSmall, betaLarge, betaMid, gammaMid];

// List cost of the base line (1,000 requests x 2,000 in / 500 out tokens) on each model:
//   alpha-large (2000*10 + 500*30)  / 1e6 * 1000 = 35
//   beta-large  (2000*5  + 500*15)  / 1e6 * 1000 = 17.5
//   beta-mid    (2000*2  + 500*6)   / 1e6 * 1000 = 7
//   gamma-mid   (2000*1  + 500*4)   / 1e6 * 1000 = 4
//   alpha-small (2000*.5 + 500*1.5) / 1e6 * 1000 = 1.75
function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    modelId: "alpha-large",
    requestsPerMonth: 1000,
    avgInputTokens: 2000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0,
    deferrableShare: 0,
    ...overrides,
  };
}

describe("calculateLine", () => {
  it("computes the current monthly cost from list prices", () => {
    const result = calculateLine(line(), catalog);
    expect(result.currentMonthlyCost).toBeCloseTo(35, 10);
  });

  it("downgrades to the cheapest model that meets the quality tier for the task", () => {
    // Chat, good enough: alpha-small is cheapest overall but only "budget",
    // so the cheapest good-enough-or-better model wins: gamma-mid at $4.
    const chat = calculateLine(line(), catalog);
    expect(chat.recommendedModelId).toBe("gamma-mid");
    expect(chat.savings.downgrade).toBeCloseTo(35 - 4, 10);

    // Code: gamma-mid is only "budget" at code, so beta-mid ($7) wins instead.
    const code = calculateLine(line({ taskType: "code" }), catalog);
    expect(code.recommendedModelId).toBe("beta-mid");
  });

  it('never drops below frontier when the user must stay frontier', () => {
    // A cheaper frontier model (beta-large) is allowed; lower tiers are not.
    const result = calculateLine(line({ qualityRequirement: "must_stay_frontier" }), catalog);
    expect(result.recommendedModelId).toBe("beta-large");

    // Already on the cheapest frontier model: no model switch at all.
    const onCheapest = calculateLine(
      line({ modelId: "beta-large", qualityRequirement: "must_stay_frontier" }),
      catalog,
    );
    expect(onCheapest.recommendedModelId).toBe("beta-large");
    expect(onCheapest.savings.downgrade).toBe(0);
  });

  it("never picks a not-suitable model, even for cheapest that works", () => {
    const cannotCode = { ...alphaSmall, tier: tiers("budget", { code: "not_suitable" }) };
    const models = [alphaLarge, betaMid, gammaMid, cannotCode];
    const run = (taskType: TaskType) =>
      calculateLine(line({ taskType, qualityRequirement: "cheapest_that_works" }), models);

    // alpha-small is the cheapest overall. It wins at chat, but is skipped at code.
    expect(run("chat").recommendedModelId).toBe("alpha-small");
    expect(run("code").recommendedModelId).toBe("gamma-mid");
  });

  it("routes only must-stay-frontier lines, to the cheapest good-enough model", () => {
    // alpha-large -> beta-large (cheapest frontier), then 30% of requests go to
    // gamma-mid ($4). alpha-small ($1.75) is cheaper but only "budget", so it is skipped.
    //   routing: 17.5 -> 0.7*17.5 + 0.3*4 = 13.45, saving 4.05
    const chat = calculateLine(line({ qualityRequirement: "must_stay_frontier" }), catalog);
    expect(chat.recommendedModelId).toBe("beta-large");
    expect(chat.routedModelId).toBe("gamma-mid");
    expect(chat.savings.routing).toBeCloseTo(4.05, 10);

    // The tier is per task: gamma-mid is only "budget" at code, so beta-mid gets them.
    const code = calculateLine(
      line({ taskType: "code", qualityRequirement: "must_stay_frontier" }),
      catalog,
    );
    expect(code.routedModelId).toBe("beta-mid");

    // Other requirements never route, whether or not the line switches model.
    for (const qualityRequirement of ["good_enough", "cheapest_that_works"] as const) {
      for (const { id } of catalog) {
        const result = calculateLine(line({ modelId: id, qualityRequirement }), catalog);
        expect(result.routedModelId, `${id}, ${qualityRequirement}`).toBeNull();
        expect(result.savings.routing).toBe(0);
      }
    }
  });

  it("does not switch to a model whose final cost is higher", () => {
    // beta-large with caching costs $9.65 (worked out in the next test). theta is
    // cheaper at list price ($14 against $17.5) but has no caching, so we stay.
    const noCache: Model = {
      id: "theta-mid", provider: "mistral", tier: tiers("good_enough"),
      inputPrice: 4, outputPrice: 12, cacheReadPrice: null, cacheWritePrice: null, batchDiscount: 0,
    };
    const run = (repeatedPrefixShare: number) =>
      calculateLine(line({ modelId: "beta-large", repeatedPrefixShare }), [betaLarge, noCache]);
    expect(run(0).recommendedModelId).toBe("theta-mid");
    expect(run(1).recommendedModelId).toBe("beta-large");
  });

  it("skips routing when it would not lower the final cost", () => {
    // theta costs a little less than beta-large at list price, but has no caching.
    const noCache: Model = {
      id: "theta-mid", provider: "mistral", tier: tiers("good_enough"),
      inputPrice: 4, outputPrice: 12, cacheReadPrice: null, cacheWritePrice: null, batchDiscount: 0,
    };
    const run = (repeatedPrefixShare: number) =>
      calculateLine(
        line({ modelId: "beta-large", qualityRequirement: "must_stay_frontier", repeatedPrefixShare }),
        [betaLarge, noCache],
      );

    // Nothing repeats: theta costs $14 against $17.5, so routing helps.
    expect(run(0).routedModelId).toBe("theta-mid");

    // All input repeats. Per request on beta-large with caching:
    //   (1800*0.5 + 200*6.25 + 500*15) / 1e6 = $0.00965 -> $9.65 for 1,000 requests.
    // theta still costs $14, so routing 30% there would raise the bill.
    const skipped = run(1);
    expect(skipped.routedModelId).toBeNull();
    expect(skipped.savings.routing).toBe(0);
    expect(skipped.optimizedMonthlyCost).toBeCloseTo(9.65, 10);
  });

  it("prices caching with the new model, not the old one", () => {
    // Code + good enough -> moves from alpha-large to beta-mid. Prefix = 1,000 tokens.
    // beta-mid saving per request: 1000*2 - (1000*0.9*0.2 + 1000*0.1*2.5) = 1570
    //   -> 1570 / 1e6 * 1000 requests = $1.57
    // Wrongly using alpha-large prices would give 1000*10 - (900*1 + 100*10) = 8100 -> $8.10
    const result = calculateLine(line({ taskType: "code", repeatedPrefixShare: 0.5 }), catalog);
    expect(result.recommendedModelId).toBe("beta-mid");
    expect(result.savings.caching).toBeCloseTo(1.57, 10);
  });

  it("applies the batch discount only to the deferrable share", () => {
    // gamma-mid is already the cheapest good-enough model and the only Google model,
    // so only batch applies: $4 * 25% deferrable * 50% off = $0.50 (not $2.00).
    const result = calculateLine(
      line({ modelId: "gamma-mid", deferrableShare: 0.25 }),
      catalog,
    );
    expect(result.savings.batch).toBeCloseTo(0.5, 10);
    expect(result.optimizedMonthlyCost).toBeCloseTo(3.5, 10);
  });

  it("adds lever savings up to exactly current minus optimized (no double counting)", () => {
    // beta-large, frontier, code: no switch -> routing 30% to beta-mid, then caching, then batch.
    //   routing:  17.5 -> 0.7*17.5 + 0.3*7 = 14.35                              saving 3.15
    //   caching:  beta-large 700 req x (5000+450+625 + 7500)/1e6 = 9.5025
    //             beta-mid   300 req x (2000+180+250 + 3000)/1e6 = 1.629
    //             total 11.1315                                                 saving 3.2185
    //   batch:    11.1315 * (1 - 0.5*0.5) = 8.348625                            saving 2.782875
    const allLevers = calculateLine(
      line({
        modelId: "beta-large",
        taskType: "code",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.5,
        deferrableShare: 0.5,
      }),
      catalog,
    );
    expect(allLevers.routedModelId).toBe("beta-mid");
    expect(allLevers.savings.routing).toBeCloseTo(3.15, 10);
    expect(allLevers.savings.caching).toBeCloseTo(3.2185, 10);
    expect(allLevers.savings.batch).toBeCloseTo(2.782875, 10);
    expect(allLevers.optimizedMonthlyCost).toBeCloseTo(8.348625, 10);

    // The identity must also hold for a line that downgrades instead of routing.
    const downgraded = calculateLine(
      line({ taskType: "code", repeatedPrefixShare: 0.5, deferrableShare: 0.5 }),
      catalog,
    );

    for (const result of [allLevers, downgraded]) {
      const { downgrade, routing, caching, batch } = result.savings;
      const sum = downgrade + routing + caching + batch;
      expect(sum).toBeCloseTo(result.currentMonthlyCost - result.optimizedMonthlyCost, 10);
      expect(result.totalSavings).toBeCloseTo(sum, 10);
      // Meterline is reported separately and is not part of the lever savings.
      expect(result.meterline.saving).toBeCloseTo(
        result.optimizedMonthlyCost * METERLINE_DISCOUNT,
        10,
      );
    }
  });

  it("returns zero savings, never negative, for an already-cheap setup", () => {
    const cheap = calculateLine(
      line({ modelId: "alpha-small", qualityRequirement: "cheapest_that_works" }),
      catalog,
    );
    expect(cheap.savings).toEqual({ downgrade: 0, routing: 0, caching: 0, batch: 0 });
    expect(cheap.totalSavings).toBe(0);

    // Caching that would cost MORE (huge write price) is skipped, not reported as negative.
    const costlyCache: Model = {
      id: "delta-small", provider: "mistral", tier: tiers("budget"),
      inputPrice: 1, outputPrice: 1, cacheReadPrice: 0.5, cacheWritePrice: 100, batchDiscount: 0,
    };
    const skipped = calculateLine(
      line({ modelId: "delta-small", repeatedPrefixShare: 0.5 }),
      [costlyCache],
    );
    expect(skipped.savings.caching).toBe(0);
    for (const saving of Object.values(skipped.savings)) {
      expect(saving).toBeGreaterThanOrEqual(0);
    }
  });

  it("uses long-context prices only when the input is over the threshold", () => {
    // Above 100K input tokens every price on this model is 5x higher.
    const tiered: Model = {
      id: "epsilon-small", provider: "anthropic", tier: tiers("budget"),
      inputPrice: 1, outputPrice: 2, cacheReadPrice: 0.1, cacheWritePrice: null, batchDiscount: 0,
      longContext: {
        aboveInputTokens: 100_000,
        inputPrice: 5, outputPrice: 10, cacheReadPrice: 0.5, cacheWritePrice: null,
      },
    };
    const run = (avgInputTokens: number, repeatedPrefixShare = 0) =>
      calculateLine(
        line({ modelId: "epsilon-small", avgInputTokens, avgOutputTokens: 1000, repeatedPrefixShare }),
        [tiered],
      );

    // Exactly at the threshold: standard prices. (100,000*1 + 1,000*2) / 1e6 * 1000 = 102
    expect(run(100_000).currentMonthlyCost).toBeCloseTo(102, 8);
    // Over it: ALL tokens pay the higher price. (200,000*5 + 1,000*10) / 1e6 * 1000 = 1010
    expect(run(200_000).currentMonthlyCost).toBeCloseTo(1010, 8);
    // Caching uses the long prices too. Prefix = 100,000 tokens:
    //   (100,000*5 - (90,000*0.5 + 10,000*5)) / 1e6 * 1000 = 405
    expect(run(200_000, 0.5).savings.caching).toBeCloseTo(405, 8);
  });

  it("does not stack batch and caching when the model has no cached batch price", () => {
    const noStack: Model = {
      id: "zeta-small", provider: "mistral", tier: tiers("budget"),
      inputPrice: 10, outputPrice: 10, cacheReadPrice: 1, cacheWritePrice: null,
      batchCacheReadPrice: null, batchDiscount: 0.5,
    };
    const run = (model: Model, repeatedPrefixShare: number, avgOutputTokens: number) =>
      calculateLine(
        line({ modelId: "zeta-small", avgOutputTokens, repeatedPrefixShare, deferrableShare: 1 }),
        [model],
      );

    // Half the 2,000 input tokens repeat, 500 output:
    //   cached, normal: (1000*10 + 900*1 + 100*10 + 500*10) / 1e6 * 1000 = 16.9
    //   batch, no cache: (2000*10 + 500*10) * 0.5 / 1e6 * 1000 = 12.5 -> batch wins
    const batched = run(noStack, 0.5, 500);
    expect(batched.optimizedMonthlyCost).toBeCloseTo(12.5, 10);
    expect(batched.savings.batch).toBeCloseTo(4.4, 10);

    // All input repeats, no output: cached 3.8 beats batch 10, so batch is skipped.
    const cached = run(noStack, 1, 0);
    expect(cached.optimizedMonthlyCost).toBeCloseTo(3.8, 10);
    expect(cached.savings.batch).toBe(0);

    // Batch cache reads at the full $1: (1000*5 + 900*1 + 100*5 + 500*5) / 1e6 * 1000 = 8.9
    const partial = run({ ...noStack, batchCacheReadPrice: 1 }, 0.5, 500);
    expect(partial.optimizedMonthlyCost).toBeCloseTo(8.9, 10);
  });

  it("never switches or routes to a legacy model", () => {
    const oldAndCheap: Model = {
      ...alphaSmall, id: "alpha-old", tier: tiers("frontier"), legacy: true,
      inputPrice: 0.01, outputPrice: 0.01,
    };
    const withLegacy = [...catalog, oldAndCheap];
    expect(calculateLine(line(), withLegacy).recommendedModelId).toBe("gamma-mid");

    // alpha-old would be the cheapest target, but routing must skip it too.
    const routed = calculateLine(
      line({ qualityRequirement: "must_stay_frontier" }),
      [alphaLarge, gammaMid, oldAndCheap],
    );
    expect(routed.routedModelId).toBe("gamma-mid");

    // A legacy model still works as the user's current model.
    const current = calculateLine(line({ modelId: "alpha-old" }), withLegacy);
    expect(current.currentModelId).toBe("alpha-old");
  });

  it("lists the cheapest models that meet the requirement, cheapest first", () => {
    const options = compareOptions(line(), catalog);
    expect(options.map((o) => [o.modelId, o.tier])).toEqual([
      ["gamma-mid", "good_enough"],
      ["beta-mid", "good_enough"],
      ["beta-large", "frontier"],
    ]);
    expect(options[0].monthlyCost).toBeCloseTo(4, 10);
  });

  it("prefers the current provider when two models cost the same", () => {
    const twin: Model = { ...gammaMid, id: "a-twin", provider: "openai" };
    const googleTwin: Model = { ...alphaLarge, id: "gamma-large", provider: "google" };
    const models = [alphaLarge, googleTwin, gammaMid, twin];
    expect(calculateLine(line(), models).recommendedModelId).toBe("a-twin");
    const google = calculateLine(line({ modelId: "gamma-large" }), models);
    expect(google.recommendedModelId).toBe("gamma-mid");
  });

  it("rejects shares outside 0-1 and unknown models", () => {
    expect(() => calculateLine(line({ deferrableShare: 1.5 }), catalog)).toThrow(RangeError);
    expect(() => calculateLine(line({ modelId: "nope" }), catalog)).toThrow("Unknown model");
  });
});
