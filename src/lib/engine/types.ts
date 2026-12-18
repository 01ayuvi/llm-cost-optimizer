// Shared types for the cost engine.
// Every price in this file's types is in US dollars per 1 million tokens,
// which is how providers publish their prices.

export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq"
  | "together";

/** The six kinds of work the brief asks us to support. */
export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

/** How good a model is at one task type. Placements are justified in MODEL_TIERS.md. */
export type QualityTier = "frontier" | "mid" | "small";

/** What the user tells us they need for a workload line. */
export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export interface Model {
  id: string;
  provider: Provider;
  /**
   * Quality tier for each task type. A table instead of a single value,
   * because a model can be frontier at summarisation but only mid at code.
   * A missing entry means "not rated yet": the engine never recommends a
   * model for a task it has no rating for.
   */
  tier: Partial<Record<TaskType, QualityTier>>;
  inputPrice: number;
  outputPrice: number;
  /** Price to read a cached prefix. null = the provider offers no prompt caching. */
  cacheReadPrice: number | null;
  /** Price to write the prefix into the cache. null = same as inputPrice (no write premium). */
  cacheWritePrice: number | null;
  /** Fraction taken off for batch (wait up to 24h) requests: 0.5 means 50% off. 0 = no batch API. */
  batchDiscount: number;
}

export interface WorkloadLine {
  /** Which model the user uses today; must match a Model.id in the catalog. */
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Share of input tokens that are the same on every request (system prompt etc.), 0 to 1. */
  repeatedPrefixShare: number;
  /** Share of requests that can wait up to 24 hours, 0 to 1. */
  deferrableShare: number;
}

/** Monthly dollar saving from each lever, in the order the engine applies them. */
export interface LeverSavings {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
}

export interface LineResult {
  currentModelId: string;
  /** The model we recommend; equals currentModelId when no downgrade is worth it. */
  recommendedModelId: string;
  /** Model that receives the routed share of requests, or null when routing was not applied. */
  routedModelId: string | null;
  currentMonthlyCost: number;
  /** Cost after downgrade, routing, caching and batch. Excludes the Meterline discount. */
  optimizedMonthlyCost: number;
  savings: LeverSavings;
  /** currentMonthlyCost - optimizedMonthlyCost, which equals the sum of savings. */
  totalSavings: number;
  /** Meterline's committed-capacity discount, kept separate because it is a sale, not a fix. */
  meterline: {
    discountRate: number;
    saving: number;
    costAfterDiscount: number;
  };
}
