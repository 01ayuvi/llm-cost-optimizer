# Pricing Sources

All prices are in US dollars, at standard pay-as-you-go rates. They were read from
each provider's official pages on 2026-12-18. The engine's copy is in
`src/lib/engine/models.ts`.

## OpenAI
- gpt-6.3-astra: input $8.00 / output $40.00 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- Prompt caching (gpt-6.3-astra): write $10.00 / read $0.40 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- gpt-6.3-astra (over 272K input tokens): input $16.00 / output $60.00 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- Prompt caching (gpt-6.3-astra, over 272K input tokens): write $20.00 / read $0.80 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- gpt-6.2-sol: input $2.00 / output $10.00 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- Prompt caching (gpt-6.2-sol): write $2.50 / read $0.10 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- gpt-6.2-sol (over 272K input tokens): input $4.00 / output $15.00 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- Prompt caching (gpt-6.2-sol, over 272K input tokens): write $5.00 / read $0.20 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- gpt-6-luna: input $0.10 / output $0.50 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- Prompt caching (gpt-6-luna): write $0.125 / read $0.01 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- gpt-6-luna (over 272K input tokens): input $0.20 / output $0.75 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- Prompt caching (gpt-6-luna, over 272K input tokens): write $0.25 / read $0.02 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- Batch: 50% off -- https://developers.openai.com/api/docs/guides/batch -- checked 2026-12-18
- Batch + caching stack: yes. The batch price table lists cached input and cache writes at half the standard rate -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-18
- Note: above 272K input tokens, the higher rates apply to every token in the request. Cache writes use the default 30-minute lifetime.

## Anthropic
- claude-fable-5-2: input $8.00 / output $40.00 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- Prompt caching (claude-fable-5-2): write $10.00 / read $0.20 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- claude-sonnet-5-5: input $2.00 / output $10.00 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- Prompt caching (claude-sonnet-5-5): write $2.50 / read $0.10 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- claude-haiku-5-5: input $0.10 / output $0.50 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- Prompt caching (claude-haiku-5-5): write $0.125 / read $0.01 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- claude-haiku-5-5 (over 100K input tokens): input $0.50 / output $2.50 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- Prompt caching (claude-haiku-5-5, over 100K input tokens): write $0.625 / read $0.05 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- Batch: 50% off -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- Batch + caching stack: yes. The page says the caching multipliers "stack with other pricing modifiers, including the Batch API discount" -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-18
- Note: above 100K input tokens, claude-haiku-5-5's higher rates apply to every token in the request. Cache writes use the 5-minute lifetime.

## Google (Gemini)
- gemini-4-carbon: input $4.00 / output $20.00 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-18
- Prompt caching (gemini-4-carbon): write no extra charge / read $0.20 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-18
- gemini-helium: input $1.50 / output $7.50 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-18
- Prompt caching (gemini-helium): write no extra charge / read $0.075 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-18
- gemini-3.5-flash-lite: input $0.30 / output $2.50 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-18
- Prompt caching (gemini-3.5-flash-lite): write no extra charge / read $0.03 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-18
- Batch: 50% off -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-18
- Batch + caching stack: yes. The batch price tables list cached input at half the standard rate -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-18
- Note: the Batch API guide instead says cache hits pay "standard context caching rates" (https://ai.google.dev/gemini-api/docs/batch-api). We follow the pricing page, because it gives exact batch cache prices.
- Note: from 2027-01-12, cache writes on Gemini 4 models will cost 1.25x the input price -- https://ai.google.dev/gemini-api/docs/caching -- checked 2026-12-18
- Note: we assume automatic (implicit) caching, which has no storage fee.

## Mistral
- mistral-large-4-0: input $0.70 / output $2.10 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-18
- Prompt caching (mistral-large-4-0): write no extra charge / read $0.07 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-18
- mistral-small-4-0-26-03: input $0.15 / output $0.60 per 1M tokens (no cached price listed) -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-18
- ministral-3-3b-25-12: input $0.10 / output $0.10 per 1M tokens (no cached price listed) -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-18
- Batch: 50% off -- https://docs.mistral.ai/inference/batch-processing -- checked 2026-12-18
- Batch + caching stack: yes. The Batch tab of the price table halves the cached input price too -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-18
- Note: the FAQ on https://mistral.ai/pricing/ gives "Mistral Large" as $0.50 / $1.50. We use the price table, which names Mistral Large 4 specifically.

## DeepSeek
- deepseek-v4-pro: input $1.32 / output $3.96 per 1M tokens (peak) -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-18
- Prompt caching (deepseek-v4-pro): write no extra charge / read $0.044 per 1M tokens (peak) -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-18
- deepseek-flash: input $0.30 / output $1.20 per 1M tokens (peak) -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-18
- Prompt caching (deepseek-flash): write no extra charge / read $0.006 per 1M tokens (peak) -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-18
- Batch: no batch rate listed -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-18
- Batch + caching stack: not applicable (no batch rate).
- Note: off-peak rates are half of these. Peak is 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday, except Chinese public holidays. We use peak so savings from switching to DeepSeek are never overstated.
- Note: DeepSeek lists only two models, so there is no mid-tier entry.

## Together AI (hosted open models)
- moonshotai/Kimi-K3.1-Pro: input $2.00 / output $10.00 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-18
- Prompt caching (moonshotai/Kimi-K3.1-Pro): write no extra charge / read $0.20 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-18
- deepseek-ai/DeepSeek-V4.1-Flash-1017: input $0.30 / output $1.20 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-18
- Prompt caching (deepseek-ai/DeepSeek-V4.1-Flash-1017): write no extra charge / read $0.006 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-18
- Qwen/Qwen3.5-9B: input $0.17 / output $0.25 per 1M tokens (no cached price listed) -- https://www.together.ai/pricing -- checked 2026-12-18
- Batch: no discount on these models; only two speech models are discounted -- https://docs.together.ai/docs/inference/batch/overview -- checked 2026-12-18
- Batch + caching stack: not applicable (no batch discount).
- Note: Llama has no public per-token price on either host we checked. Groq lists it as "Contact Sales" (https://console.groq.com/docs/models), and Together's serverless list does not include it (https://docs.together.ai/docs/serverless/models). Checked 2026-12-18.
- Note: we picked the models Together recommends for chat, "mid-size general purpose" and "small and fast" -- https://docs.together.ai/docs/inference/recommended-models -- checked 2026-12-18
