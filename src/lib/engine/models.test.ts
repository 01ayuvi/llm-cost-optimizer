import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calculateLine } from "./calculate";
import { MODELS } from "./models";
import type { QualityRequirement, TaskType, TokenPrices } from "./types";

const TASKS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};
const REQUIREMENTS: QualityRequirement[] = ["must_stay_frontier", "good_enough", "cheapest_that_works"];
const TASK_TYPES = Object.keys(TASKS) as TaskType[];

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

describe("quality tiers", () => {
  it("match the tables in MODEL_TIERS.md", () => {
    const sections = readFileSync("MODEL_TIERS.md", "utf8").replaceAll("\r\n", "\n").split("\n## ");

    for (const task of TASK_TYPES) {
      const section = sections.find((s) => s.startsWith(`${TASKS[task]}\n`));
      // Table rows look like: | model | tier | evidence | source |
      const rows = (section ?? "").split("\n").filter((l) => l.startsWith("| "));
      const documented = rows.slice(1).map((row) => {
        const [, model, tier, evidence] = row.split("|").map((cell) => cell.trim());
        const thin = /^(\*\*Judgment call|Fallback)/.test(evidence);
        return [model, tier.replace(" ", "_"), thin];
      });
      const inCode = MODELS.filter((m) => !m.legacy).map((m) => [
        m.id,
        m.tier[task],
        m.thinEvidence?.includes(task) ?? false,
      ]);
      expect(documented.sort(), task).toEqual(inCode.sort());
    }
  });

  it("never lets a line recommend a model below its quality requirement", () => {
    const allowed: Record<QualityRequirement, string[]> = {
      cheapest_that_works: ["budget", "good_enough", "frontier"], // not "not_suitable"
      good_enough: ["good_enough", "frontier"],
      must_stay_frontier: ["frontier"],
    };
    let switches = 0;

    // Try every current model on every task with the real catalog.
    for (const current of MODELS) {
      for (const taskType of TASK_TYPES) {
        for (const requirement of Object.keys(allowed) as QualityRequirement[]) {
          const { recommendedModelId, routedModelId } = calculateLine(
            {
              modelId: current.id,
              requestsPerMonth: 1000,
              avgInputTokens: 2000,
              avgOutputTokens: 500,
              taskType,
              qualityRequirement: requirement,
              repeatedPrefixShare: 0,
              deferrableShare: 0,
            },
            MODELS,
          );
          // Routed requests may go to a good-enough model, never lower.
          if (routedModelId !== null) {
            const routed = MODELS.find((m) => m.id === routedModelId);
            expect(requirement, `routed to ${routedModelId}`).toBe("must_stay_frontier");
            expect(allowed.good_enough, `routed to ${routedModelId} for ${taskType}`).toContain(
              routed?.tier[taskType],
            );
          }
          if (recommendedModelId === current.id) continue; // no switch suggested
          switches += 1;
          const recommended = MODELS.find((m) => m.id === recommendedModelId);
          expect(
            allowed[requirement],
            `${current.id} -> ${recommendedModelId} for ${taskType}`,
          ).toContain(recommended?.tier[taskType]);
        }
      }
    }
    // Guard against passing only because nothing was ever recommended.
    expect(switches).toBeGreaterThan(0);
  });
});

describe("lever savings on the real catalog", () => {
  it("are never negative, and no switch or routing raises the final cost", () => {
    for (const { id: modelId } of MODELS) {
      for (const taskType of TASK_TYPES) {
        for (const qualityRequirement of REQUIREMENTS) {
          for (const avgInputTokens of [100, 2000, 300_000]) {
            for (const share of [0, 0.5, 1]) {
              const line = {
                modelId, taskType, qualityRequirement, avgInputTokens,
                requestsPerMonth: 1000,
                avgOutputTokens: 200,
                repeatedPrefixShare: share,
                deferrableShare: share,
              };
              const result = calculateLine(line, MODELS);
              const label = JSON.stringify(line);
              // Tolerance: adding decimals can leave an error around 1e-16.
              expect(Math.min(...Object.values(result.savings)), label).toBeGreaterThanOrEqual(-1e-9);

              // Same line with only the current model available, so it cannot switch.
              const stayed = calculateLine(line, MODELS.filter((m) => m.id === modelId));
              expect(result.optimizedMonthlyCost, label).toBeLessThanOrEqual(
                stayed.optimizedMonthlyCost + 1e-9,
              );

              if (result.routedModelId === null) continue;
              // Same line with only the main model available, so it cannot route.
              const unrouted = calculateLine(
                { ...line, modelId: result.recommendedModelId },
                MODELS.filter((m) => m.id === result.recommendedModelId),
              );
              expect(result.optimizedMonthlyCost, label).toBeLessThan(unrouted.optimizedMonthlyCost);
            }
          }
        }
      }
    }
  });
});
