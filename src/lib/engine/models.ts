// Real model prices, in US dollars per 1 million tokens.
// Every number comes from the provider's official pricing page, checked
// 2026-12-18. The URL for each one is in PRICING_SOURCES.md: change both together.
//
// For each provider we list its flagship, mid-tier and smallest general text model,
// then other models people may be using today.
// Prices are the standard (not fast/priority/regional) pay-as-you-go rates.
//
// Batch and caching usually stack: the batch rate also halves the cached-input
// price. Models where it does not have an explicit batchCacheReadPrice.
//
// Quality tiers come from MODEL_TIERS.md, which has the source for each one: change
// both together. Legacy models have none, because they are never recommended.

import type { Model, Retirement } from "./types";

// Shutdown dates, checked 2026-12-19. We list a date only when the provider has announced
// that the model is going away. Anthropic also gives "not sooner than" dates for models it
// has no plan to retire yet; those are left out.
const GPT_4_SHUTDOWN: Retirement = {
  date: "2027-01-14",
  sourceUrl: "https://developers.openai.com/api/docs/deprecations",
};
const GEMINI_3_1_FLASH_LITE_SHUTDOWN: Retirement = {
  date: "2027-05-07",
  isEarliest: true,
  sourceUrl: "https://ai.google.dev/gemini-api/docs/deprecations",
};

export const MODELS: Model[] = [
  // --- OpenAI: longContext rates apply above 272K input tokens; cache write = 30-minute lifetime
  {
    id: "gpt-6.3-astra", // flagship
    provider: "openai",
    tier: {
      chat: "frontier",
      classification: "frontier",
      summarisation: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "frontier",
    },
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
    tier: {
      chat: "good_enough",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "frontier",
      rag: "frontier",
      agentic: "good_enough",
    },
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
    tier: {
      chat: "good_enough",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "budget",
      rag: "good_enough",
      agentic: "budget",
    },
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
    tier: {
      chat: "frontier",
      classification: "frontier",
      summarisation: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "frontier",
    },
    inputPrice: 8,
    outputPrice: 40,
    cacheReadPrice: 0.2,
    cacheWritePrice: 10,
    batchDiscount: 0.5,
  },
  {
    id: "claude-sonnet-5-5", // mid
    provider: "anthropic",
    tier: {
      chat: "good_enough",
      classification: "frontier",
      summarisation: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "good_enough",
    },
    inputPrice: 2,
    outputPrice: 10,
    cacheReadPrice: 0.1,
    cacheWritePrice: 2.5,
    batchDiscount: 0.5,
  },
  {
    id: "claude-haiku-5-5", // smallest
    provider: "anthropic",
    tier: {
      chat: "good_enough",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "budget",
      rag: "good_enough",
      agentic: "budget",
    },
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
    tier: {
      chat: "frontier",
      classification: "frontier",
      summarisation: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "frontier",
    },
    inputPrice: 4,
    outputPrice: 20,
    cacheReadPrice: 0.2,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-helium", // mid
    provider: "google",
    tier: {
      chat: "frontier",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "frontier",
      rag: "frontier",
      agentic: "frontier",
    },
    thinEvidence: ["chat", "classification", "summarisation"],
    inputPrice: 1.5,
    outputPrice: 7.5,
    cacheReadPrice: 0.075,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-3.5-flash-lite", // smallest
    provider: "google",
    tier: {
      chat: "good_enough",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "not_suitable",
      rag: "budget",
      agentic: "not_suitable",
    },
    thinEvidence: ["rag"],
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
    tier: {
      chat: "good_enough",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "budget",
      rag: "good_enough",
      agentic: "budget",
    },
    inputPrice: 0.7,
    outputPrice: 2.1,
    cacheReadPrice: 0.07,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "mistral-small-4-0-26-03", // mid
    provider: "mistral",
    tier: {
      chat: "budget",
      classification: "budget",
      summarisation: "budget",
      code: "not_suitable",
      rag: "not_suitable",
      agentic: "not_suitable",
    },
    thinEvidence: ["chat", "classification", "summarisation", "rag"],
    inputPrice: 0.15,
    outputPrice: 0.6,
    cacheReadPrice: null,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "ministral-3-3b-25-12", // smallest
    provider: "mistral",
    tier: {
      chat: "budget",
      classification: "budget",
      summarisation: "budget",
      code: "not_suitable",
      rag: "not_suitable",
      agentic: "not_suitable",
    },
    thinEvidence: ["chat", "classification", "summarisation", "rag"],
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
    tier: {
      chat: "good_enough",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "budget",
      rag: "good_enough",
      agentic: "budget",
    },
    thinEvidence: ["rag"],
    inputPrice: 1.32,
    outputPrice: 3.96,
    cacheReadPrice: 0.044,
    cacheWritePrice: null,
    batchDiscount: 0,
  },
  {
    id: "deepseek-flash", // smallest
    provider: "deepseek",
    tier: {
      chat: "good_enough",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "good_enough",
      rag: "good_enough",
      agentic: "good_enough",
    },
    thinEvidence: ["chat", "classification", "summarisation"],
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
    tier: {
      chat: "good_enough",
      classification: "frontier",
      summarisation: "frontier",
      code: "good_enough",
      rag: "frontier",
      agentic: "frontier",
    },
    inputPrice: 2,
    outputPrice: 10,
    cacheReadPrice: 0.2,
    cacheWritePrice: null,
    batchDiscount: 0,
  },
  {
    id: "deepseek-ai/DeepSeek-V4.1-Flash-1017", // mid
    provider: "together",
    tier: {
      chat: "good_enough",
      classification: "good_enough",
      summarisation: "good_enough",
      code: "budget",
      rag: "good_enough",
      agentic: "budget",
    },
    thinEvidence: ["chat", "classification", "summarisation"],
    inputPrice: 0.3,
    outputPrice: 1.2,
    cacheReadPrice: 0.006,
    cacheWritePrice: null,
    batchDiscount: 0,
  },
  {
    id: "Qwen/Qwen3.5-9B", // smallest
    provider: "together",
    tier: {
      chat: "budget",
      classification: "good_enough",
      summarisation: "budget",
      code: "not_suitable",
      rag: "budget",
      agentic: "not_suitable",
    },
    thinEvidence: ["chat", "classification", "summarisation", "rag"],
    inputPrice: 0.17,
    outputPrice: 0.25,
    cacheReadPrice: null,
    cacheWritePrice: null,
    batchDiscount: 0,
  },

  // --- Models people may be using today. `legacy` ones can be picked as the
  // current model but are never recommended.
  {
    id: "gpt-5.5",
    provider: "openai",
    tier: {},
    legacy: true,
    inputPrice: 5,
    outputPrice: 30,
    cacheReadPrice: 0.5,
    cacheWritePrice: null,
    longContext: {
      aboveInputTokens: 272_000,
      inputPrice: 10,
      outputPrice: 45,
      cacheReadPrice: 1,
      cacheWritePrice: null,
    },
    batchDiscount: 0.5,
  },
  {
    id: "gpt-5.4",
    provider: "openai",
    tier: {},
    legacy: true,
    inputPrice: 2.5,
    outputPrice: 15,
    cacheReadPrice: 0.25,
    cacheWritePrice: null,
    longContext: {
      aboveInputTokens: 272_000,
      inputPrice: 5,
      outputPrice: 22.5,
      cacheReadPrice: 0.5,
      cacheWritePrice: null,
    },
    batchDiscount: 0.5,
  },
  {
    id: "gpt-5.4-mini",
    provider: "openai",
    tier: {},
    legacy: true,
    inputPrice: 0.75,
    outputPrice: 4.5,
    cacheReadPrice: 0.075,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gpt-4.1",
    provider: "openai",
    tier: {},
    legacy: true,
    retirement: GPT_4_SHUTDOWN,
    inputPrice: 2,
    outputPrice: 8,
    cacheReadPrice: 0.5,
    cacheWritePrice: null,
    batchCacheReadPrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gpt-4.1-mini",
    provider: "openai",
    tier: {},
    legacy: true,
    retirement: GPT_4_SHUTDOWN,
    inputPrice: 0.4,
    outputPrice: 1.6,
    cacheReadPrice: 0.1,
    cacheWritePrice: null,
    batchCacheReadPrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gpt-4o",
    provider: "openai",
    tier: {},
    legacy: true,
    retirement: GPT_4_SHUTDOWN,
    inputPrice: 2.5,
    outputPrice: 10,
    cacheReadPrice: 1.25,
    cacheWritePrice: null,
    batchCacheReadPrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gpt-4o-mini",
    provider: "openai",
    tier: {},
    legacy: true,
    retirement: GPT_4_SHUTDOWN,
    inputPrice: 0.15,
    outputPrice: 0.6,
    cacheReadPrice: 0.075,
    cacheWritePrice: null,
    batchCacheReadPrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "claude-opus-5-5", // current generation, so it can also be recommended
    provider: "anthropic",
    tier: {
      chat: "frontier",
      classification: "frontier",
      summarisation: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "good_enough",
    },
    inputPrice: 4,
    outputPrice: 20,
    cacheReadPrice: 0.2,
    cacheWritePrice: 5,
    batchDiscount: 0.5,
  },
  {
    id: "claude-opus-5",
    provider: "anthropic",
    tier: {},
    legacy: true,
    inputPrice: 5,
    outputPrice: 25,
    cacheReadPrice: 0.5,
    cacheWritePrice: 6.25,
    batchDiscount: 0.5,
  },
  {
    id: "claude-opus-4-8",
    provider: "anthropic",
    tier: {},
    legacy: true,
    inputPrice: 5,
    outputPrice: 25,
    cacheReadPrice: 0.5,
    cacheWritePrice: 6.25,
    batchDiscount: 0.5,
  },
  {
    id: "claude-sonnet-5",
    provider: "anthropic",
    tier: {},
    legacy: true,
    inputPrice: 2,
    outputPrice: 10,
    cacheReadPrice: 0.2,
    cacheWritePrice: 2.5,
    batchDiscount: 0.5,
  },
  {
    id: "claude-sonnet-4-6",
    provider: "anthropic",
    tier: {},
    legacy: true,
    inputPrice: 3,
    outputPrice: 15,
    cacheReadPrice: 0.3,
    cacheWritePrice: 3.75,
    batchDiscount: 0.5,
  },
  {
    id: "claude-haiku-4-5",
    provider: "anthropic",
    tier: {},
    legacy: true,
    inputPrice: 1,
    outputPrice: 5,
    cacheReadPrice: 0.1,
    cacheWritePrice: 1.25,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-3.8-flash", // all prices double on 2027-01-01
    provider: "google",
    tier: {},
    legacy: true,
    inputPrice: 0.75,
    outputPrice: 3.75,
    cacheReadPrice: 0.075,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-3.1-pro-preview",
    provider: "google",
    tier: {},
    legacy: true,
    inputPrice: 2,
    outputPrice: 12,
    cacheReadPrice: 0.2,
    cacheWritePrice: null,
    batchCacheReadPrice: 0.2,
    longContext: {
      aboveInputTokens: 200_000,
      inputPrice: 4,
      outputPrice: 18,
      cacheReadPrice: 0.4,
      cacheWritePrice: null,
      batchCacheReadPrice: 0.4,
    },
    batchDiscount: 0.5,
  },
  {
    id: "gemini-3.1-flash-lite",
    provider: "google",
    tier: {},
    legacy: true,
    retirement: GEMINI_3_1_FLASH_LITE_SHUTDOWN,
    inputPrice: 0.25,
    outputPrice: 1.5,
    cacheReadPrice: 0.025,
    cacheWritePrice: null,
    batchDiscount: 0.5,
  },
  {
    id: "gemini-2.5-flash-lite",
    provider: "google",
    tier: {},
    legacy: true,
    inputPrice: 0.1,
    outputPrice: 0.4,
    cacheReadPrice: 0.01,
    cacheWritePrice: null,
    batchCacheReadPrice: 0.01,
    batchDiscount: 0.5,
  },
];
