// The cost engine. Pure, deterministic functions: no LLM, no network, no randomness.
// The model catalog is passed in, so tests can use fixture prices.
//
// Levers are applied in a fixed order. Each one starts from the cost the
// previous lever left behind, and its saving is (cost before) - (cost after).
// Because the savings chain end to end, they always add up to
// current cost - optimized cost, so nothing is counted twice.
//
//   a) downgrade  - switch to the cheapest model that meets the quality need,
//                   if the final cost (after caching and batch) is lower too.
//                   First, because every later lever depends on which model runs.
//   b) routing    - only for "must stay frontier": send a share of easy requests to
//                   the cheapest model that is at least good enough for the task.
//                   Other requirements already moved ALL traffic to the cheapest
//                   model they accept, so there is nothing left to route.
//                   Skipped when the final cost would not be lower.
//   c) caching    - priced with the CHOSEN model(s), never the old one.
//   d) batch      - discount on the deferrable share of whatever cost is left.
//   e) Meterline  - flat discount on the final cost, reported separately.

import type {
  LineResult,
  Model,
  ModelOption,
  QualityRequirement,
  QualityTier,
  TokenPrices,
  WorkloadLine,
} from "./types";

/** Prices are quoted per 1 million tokens. */
const TOKENS_PER_PRICE_UNIT = 1_000_000;

/**
 * Share of requests routed to a cheaper model when routing applies.
 * Assumption: in a typical production workload, roughly a third of requests are
 * short, simple ones (greetings, yes/no checks, short lookups) that a "good enough"
 * model answers as well as a frontier one. We pick 30% rather than a higher figure
 * to stay conservative. It is a stated assumption, not a measured number.
 */
export const ROUTING_SHARE = 0.3;

/**
 * Share of requests whose repeated prefix is read from cache instead of written.
 * Assumption: with steady traffic the cache stays warm, so roughly 9 in 10
 * requests hit it. The rest pay the cache-write price.
 */
export const CACHE_HIT_RATE = 0.9;

/** Meterline's committed-capacity discount: a flat 20% off list price, as the brief specifies. */
export const METERLINE_DISCOUNT = 0.2;

/** Higher number = better quality, so tiers can be compared with >=. */
const TIER_RANK: Record<QualityTier, number> = {
  not_suitable: 0, // below every MIN_TIER, so no requirement ever accepts it
  budget: 1,
  good_enough: 2,
  frontier: 3,
};

/** The lowest tier each requirement accepts. */
const MIN_TIER: Record<QualityRequirement, QualityTier> = {
  must_stay_frontier: "frontier",
  good_enough: "good_enough",
  cheapest_that_works: "budget",
};

/** Part of a line's traffic running on one model. Routing splits a line into two slices. */
interface Slice {
  model: Model;
  requests: number;
}

interface CostOptions {
  caching: boolean;
  batch: boolean;
}

const NO_LEVERS: CostOptions = { caching: false, batch: false };

/**
 * The prices that apply to this line on this model. Uses the AVERAGE input
 * length, so a line that mixes short and very long prompts is an approximation.
 */
function pricesFor(model: Model, line: WorkloadLine): TokenPrices {
  const long = model.longContext;
  return long && line.avgInputTokens > long.aboveInputTokens ? long : model;
}

function inputCostPerRequest(prices: TokenPrices, line: WorkloadLine, caching: boolean): number {
  const tokens = line.avgInputTokens;
  if (!caching || prices.cacheReadPrice === null) {
    return tokens * prices.inputPrice;
  }
  const prefix = tokens * line.repeatedPrefixShare;
  const fresh = tokens - prefix;
  const writePrice = prices.cacheWritePrice ?? prices.inputPrice;
  return (
    fresh * prices.inputPrice +
    prefix * CACHE_HIT_RATE * prices.cacheReadPrice +
    prefix * (1 - CACHE_HIT_RATE) * writePrice
  );
}

/** Cost of one normal (non-batch) request in dollars. */
function costPerRequest(prices: TokenPrices, line: WorkloadLine, caching: boolean): number {
  return (
    (inputCostPerRequest(prices, line, caching) + line.avgOutputTokens * prices.outputPrice) /
    TOKENS_PER_PRICE_UNIT
  );
}

/** Cost of one request sent through the batch API. */
function batchCostPerRequest(model: Model, line: WorkloadLine, caching: boolean): number {
  const prices = pricesFor(model, line);
  const keep = 1 - model.batchDiscount;
  const uncached = keep * costPerRequest(prices, line, false);
  if (!caching || prices.cacheReadPrice === null) return uncached;

  // Most providers discount cached tokens in batch too, so the discounts stack.
  if (prices.batchCacheReadPrice === undefined) return keep * costPerRequest(prices, line, true);
  // No cached price in batch: batched requests pay the normal batch input price.
  if (prices.batchCacheReadPrice === null) return uncached;
  // Cache reads have their own batch price; everything else gets the discount.
  return costPerRequest(
    {
      inputPrice: keep * prices.inputPrice,
      outputPrice: keep * prices.outputPrice,
      cacheReadPrice: prices.batchCacheReadPrice,
      cacheWritePrice: keep * (prices.cacheWritePrice ?? prices.inputPrice),
    },
    line,
    true,
  );
}

function sliceMonthlyCost(slice: Slice, line: WorkloadLine, options: CostOptions): number {
  const normal = costPerRequest(pricesFor(slice.model, line), line, options.caching);
  if (!options.batch || slice.model.batchDiscount === 0) return normal * slice.requests;

  // Only the deferrable share can go through batch, and only if that is cheaper:
  // when the discounts do not stack, a cached normal request can beat batch.
  const deferred = Math.min(normal, batchCostPerRequest(slice.model, line, options.caching));
  return (
    slice.requests * ((1 - line.deferrableShare) * normal + line.deferrableShare * deferred)
  );
}

function monthlyCost(slices: Slice[], line: WorkloadLine, options: CostOptions): number {
  return slices.reduce((sum, slice) => sum + sliceMonthlyCost(slice, line, options), 0);
}

/** What this line would cost on a model at list price (no caching, no batch). */
function listCost(model: Model, line: WorkloadLine): number {
  return monthlyCost([{ model, requests: line.requestsPerMonth }], line, NO_LEVERS);
}

/** Cost of a traffic split at list price, then with caching, then with batch on top. */
function costsAfterRouting(slices: Slice[], line: WorkloadLine) {
  const afterRouting = monthlyCost(slices, line, NO_LEVERS);
  const withCaching = monthlyCost(slices, line, { caching: true, batch: false });
  // Keep caching only if it lowers cost: a high cache-write price can make it a loss.
  const useCaching = withCaching < afterRouting;
  return {
    afterRouting,
    afterCaching: useCaching ? withCaching : afterRouting,
    afterBatch: monthlyCost(slices, line, { caching: useCaching, batch: true }),
  };
}

/** Monthly cost with ALL traffic on one model, after caching and batch. */
function finalCost(model: Model, line: WorkloadLine): number {
  return costsAfterRouting([{ model, requests: line.requestsPerMonth }], line).afterBatch;
}

/**
 * Models we can defend recommending for this line, cheapest final cost first.
 * At the same cost, the provider already in use wins, because that is less work to
 * switch to. Then ids decide, so the result never depends on catalog order.
 */
function eligibleModels(minTier: QualityTier, line: WorkloadLine, catalog: Model[]): Model[] {
  const provider = catalog.find((m) => m.id === line.modelId)?.provider;
  const isNew = (m: Model) => Number(m.provider !== provider);
  return catalog
    .filter((m) => {
      const tier = m.tier[line.taskType];
      // No rating for this task: we cannot defend recommending it, so skip it.
      return !m.legacy && tier !== undefined && TIER_RANK[tier] >= TIER_RANK[minTier];
    })
    .sort(
      (a, b) =>
        finalCost(a, line) - finalCost(b, line) ||
        isNew(a) - isNew(b) ||
        a.id.localeCompare(b.id),
    );
}

/**
 * The cheapest model rated minTier or better that beats `than` twice: at list
 * price (so the lever's own saving is never negative) and on final cost (a lower
 * list price can still lose to a model with cheap caching).
 */
function cheapestWithTier(
  minTier: QualityTier,
  than: Model,
  line: WorkloadLine,
  catalog: Model[],
): Model | undefined {
  return eligibleModels(minTier, line, catalog).find(
    (m) => listCost(m, line) < listCost(than, line) && finalCost(m, line) < finalCost(than, line),
  );
}

/** a) Downgrade: the cheapest model that meets the requirement for this task type. */
// "Must stay frontier" only accepts frontier-tier models, so it can switch to a
// cheaper frontier model but never drops to a lower tier.
function pickDowngrade(current: Model, line: WorkloadLine, catalog: Model[]): Model {
  return cheapestWithTier(MIN_TIER[line.qualityRequirement], current, line, catalog) ?? current;
}

/**
 * b) Routing target for the easy requests of a "must stay frontier" line: the
 * cheapest model, from any provider, that is at least good enough for the task.
 * null = routing does not apply, or no such model is cheaper than the chosen one.
 */
function pickRoutingTarget(chosen: Model, line: WorkloadLine, catalog: Model[]): Model | null {
  if (line.qualityRequirement !== "must_stay_frontier") return null;
  return cheapestWithTier("good_enough", chosen, line, catalog) ?? null;
}

function assertValidLine(line: WorkloadLine): void {
  const counts = [line.requestsPerMonth, line.avgInputTokens, line.avgOutputTokens];
  if (counts.some((n) => !Number.isFinite(n) || n < 0)) {
    throw new RangeError("Requests and token counts must be non-negative numbers.");
  }
  for (const share of [line.repeatedPrefixShare, line.deferrableShare]) {
    if (!Number.isFinite(share) || share < 0 || share > 1) {
      throw new RangeError("Shares must be between 0 and 1.");
    }
  }
}

/** Is this model rated good enough for what the line asks? Unrated models are not. */
export function meetsRequirement(model: Model, line: WorkloadLine): boolean {
  const tier = model.tier[line.taskType];
  return tier !== undefined && TIER_RANK[tier] >= TIER_RANK[MIN_TIER[line.qualityRequirement]];
}

/** The cheapest models that meet this line's quality requirement, cheapest first. */
export function compareOptions(line: WorkloadLine, catalog: Model[], limit = 3): ModelOption[] {
  assertValidLine(line);
  return eligibleModels(MIN_TIER[line.qualityRequirement], line, catalog)
    .slice(0, limit)
    .map((m) => ({
      modelId: m.id,
      tier: m.tier[line.taskType]!, // eligibleModels only returns rated models
      monthlyCost: finalCost(m, line),
    }));
}

export function calculateLine(line: WorkloadLine, catalog: Model[]): LineResult {
  assertValidLine(line);
  const current = catalog.find((m) => m.id === line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);
  const requests = line.requestsPerMonth;

  // Starting point: today's model, list prices.
  const currentCost = listCost(current, line);

  // a) Downgrade
  const chosen = pickDowngrade(current, line, catalog);
  const unrouted: Slice[] = [{ model: chosen, requests }];
  const afterDowngrade = monthlyCost(unrouted, line, NO_LEVERS);

  // b) Routing, only for "must stay frontier"; the rest stays on the chosen model.
  // c) + d) Caching and batch, priced on the slices' own (chosen) models.
  let costs = costsAfterRouting(unrouted, line);
  let routedTo = pickRoutingTarget(chosen, line, catalog);
  if (routedTo) {
    const routed = costsAfterRouting(
      [
        { model: chosen, requests: requests * (1 - ROUTING_SHARE) },
        { model: routedTo, requests: requests * ROUTING_SHARE },
      ],
      line,
    );
    // The target is cheaper at list price, but caching or batch can save more on
    // the chosen model. Compare FINAL costs and skip routing if it does not help.
    if (routed.afterBatch < costs.afterBatch) costs = routed;
    else routedTo = null;
  }
  const { afterRouting, afterCaching, afterBatch } = costs;

  // e) Meterline committed capacity, on top of the optimized cost
  const meterlineSaving = afterBatch * METERLINE_DISCOUNT;

  return {
    currentModelId: current.id,
    recommendedModelId: chosen.id,
    routedModelId: routedTo?.id ?? null,
    currentMonthlyCost: currentCost,
    optimizedMonthlyCost: afterBatch,
    savings: {
      downgrade: currentCost - afterDowngrade,
      routing: afterDowngrade - afterRouting,
      caching: afterRouting - afterCaching,
      batch: afterCaching - afterBatch,
    },
    totalSavings: currentCost - afterBatch,
    meterline: {
      discountRate: METERLINE_DISCOUNT,
      saving: meterlineSaving,
      costAfterDiscount: afterBatch - meterlineSaving,
    },
  };
}
