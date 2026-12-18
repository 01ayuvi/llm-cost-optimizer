// Real model prices, in US dollars per 1 million tokens.
// Every number comes from the provider's official pricing page, checked
// 2026-12-18. The URL for each one is in PRICING_SOURCES.md: change both together.
//
// For each provider we list its flagship, mid-tier and smallest general text model.
// Prices are the standard (not fast/priority/regional) pay-as-you-go rates.
//
// Batch and caching stack for every provider here that offers both: their batch
// rate also halves the cached-input price. The engine relies on this when it
// applies batchDiscount to the cost left after caching.

import type { Model } from "./types";

export const MODELS: Model[] = [
  // --- OpenAI: longContext rates apply above 272K input tokens; cache write = 30-minute lifetime
  {
    id: "gpt-6.3-astra", // flagship
    provider: "openai",
    tier: {}, // all tiers stay empty until MODEL_TIERS.md has benchmark sources
    inputPrice: 8,
    outputPrice: 40,
    cacheReadPrice: 0.4,
    cacheWritePrice: 10,
    longContext: {
      aboveInputTokens: 272_000,
      inputPrice: 16,
      outputPrice: 60,
      cacheReadPrice: 0.8,
      cacheWritePrice: 20,
    },
    batchDiscount: 0.5,
  },
  {
    id: "gpt-6.2-sol", // mid
    provider: "openai",
    tier: {},
    inputPrice: 2,
    outputPrice: 10,
    cacheReadPrice: 0.1,
    cacheWritePrice: 2.5,
    longContext: {
      aboveInputTokens: 272_000,
      inputPrice: 4,
      outputPrice: 15,
      cacheReadPrice: 0.2,
      cacheWritePrice: 5,
    },
    batchDiscount: 0.5,
  },
  {
    id: "gpt-6-luna", // smallest
    provider: "openai",
    tier: {},
    inputPrice: 0.1,
    outputPrice: 0.5,
    cacheReadPrice: 0.01,
    cacheWritePrice: 0.125,
    longContext: {
      aboveInputTokens: 272_000,
      inputPrice: 0.2,
      outputPrice: 0.75,
      cacheReadPrice: 0.02,
      cacheWritePrice: 0.25,
    },
    batchDiscount: 0.5,
  },

  // --- Anthropic: cache write = 5-minute lifetime
  {
    id: "claude-fable-5-2", // flagship
    provider: "anthropic",
    tier: {},
    inputPrice: 8,
    outputPrice: 40,
    cacheReadPrice: 0.2,
    cacheWritePrice: 10,
    batchDiscount: 0.5,
  },
  {
    id: "claude-sonnet-5-5", // mid
    provider: "anthropic",
    tier: {},
    inputPrice: 2,
    outputPrice: 10,
    cacheReadPrice: 0.1,
    cacheWritePrice: 2.5,
    batchDiscount: 0.5,
  },
  {
    id: "claude-haiku-5-5", // smallest
    provider: "anthropic",
    tier: {},
    inputPrice: 0.1,
    outputPrice: 0.5,
    cacheReadPrice: 0.01,
    cacheWritePrice: 0.125,
    longContext: {
      aboveInputTokens: 100_000,
      inputPrice: 0.5,
      outputPrice: 2.5,
      cacheReadPrice: 0.05,
      cacheWritePrice: 0.625,
    },
    batchDiscount: 0.5,
  },

  // --- Google: no cache-write charge today. From 2027-01-12 Gemini 4 models
  // charge 1.25x input for cache writes, so cacheWritePrice must change then.
  {
    id: "gemini-4-carbon", // flagship
    provider: "google",
    tier: {},
    inputPrice: 4,
    outputPrice: 20,
    cacheReadPrice: 0.2,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-helium", // mid
    provider: "google",
    tier: {},
    inputPrice: 1.5,
    outputPrice: 7.5,
    cacheReadPrice: 0.075,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-3.5-flash-lite", // smallest
    provider: "google",
    tier: {},
    inputPrice: 0.3,
    outputPrice: 2.5,
    cacheReadPrice: 0.03,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },

  // --- Mistral: no cache-write charge; only some models list a cached price
  {
    id: "mistral-large-4-0", // flagship
    provider: "mistral",
    tier: {},
    inputPrice: 0.7,
    outputPrice: 2.1,
    cacheReadPrice: 0.07,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "mistral-small-4-0-26-03", // mid
    provider: "mistral",
    tier: {},
    inputPrice: 0.15,
    outputPrice: 0.6,
    cacheReadPrice: null,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "ministral-3-3b-25-12", // smallest
    provider: "mistral",
    tier: {},
    inputPrice: 0.1,
    outputPrice: 0.1,
    cacheReadPrice: null,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },

  // --- DeepSeek: PEAK rates. Off-peak is exactly half, so using peak means we
  // never overstate the savings from switching to DeepSeek. It sells only two
  // models (no mid-tier), and its pricing page lists no batch rate.
  {
    id: "deepseek-v4-pro", // flagship
    provider: "deepseek",
    tier: {},
    inputPrice: 1.32,
    outputPrice: 3.96,
    cacheReadPrice: 0.044,
    cacheWritePrice: null,
    batchDiscount: 0,
  },
  {
    id: "deepseek-flash", // smallest
    provider: "deepseek",
    tier: {},
    inputPrice: 0.3,
    outputPrice: 1.2,
    cacheReadPrice: 0.006,
    cacheWritePrice: null,
    batchDiscount: 0,
  },

  // --- Together AI (hosted open models): the models its docs recommend for
  // chat, "mid-size general purpose" and "small and fast". Its batch discount
  // does not cover any chat model, so batchDiscount is 0.
  {
    id: "moonshotai/Kimi-K3.1-Pro", // flagship
    provider: "together",
    tier: {},
    inputPrice: 2,
    outputPrice: 10,
    cacheReadPrice: 0.2,
    cacheWritePrice: null,
    batchDiscount: 0,
  },
  {
    id: "deepseek-ai/DeepSeek-V4.1-Flash-1017", // mid
    provider: "together",
    tier: {},
    inputPrice: 0.3,
    outputPrice: 1.2,
    cacheReadPrice: 0.006,
    cacheWritePrice: null,
    batchDiscount: 0,
  },
  {
    id: "Qwen/Qwen3.5-9B", // smallest
    provider: "together",
    tier: {},
    inputPrice: 0.17,
    outputPrice: 0.25,
    cacheReadPrice: null,
    cacheWritePrice: null,
    batchDiscount: 0,
  },
];
