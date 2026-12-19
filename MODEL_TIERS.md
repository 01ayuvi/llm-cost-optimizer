# Model Tiers

Every model the engine can recommend is placed in one tier per task type. The
tiers match the three quality options a user can pick:

| Tier | Allowed for |
|---|---|
| frontier | "Must stay frontier", and everything below |
| good enough | "Good enough is fine", "cheapest that works", and the routed 30% described below |
| budget | "Cheapest that works" only |
| not suitable | Nothing: the engine never recommends it for that task |

**Routing.** On a "must stay frontier" line, the engine assumes 30% of requests are easy
and sends those to the cheapest model that is at least "good enough" for the task. The
other 70% stay on a frontier model. Lines with any other requirement are never routed.

Older models marked `legacy` in the engine have no tier, because the engine never
recommends them. The engine's copy of these tiers is in `src/lib/engine/models.ts`,
and a test fails if the two disagree. All sources were checked on 2026-12-19.

## How we set the tiers

We fixed one rule per type of score and applied it to every model.

**Arena scores** (chat, classification, summarisation). The gap between two Arena
scores predicts how often people prefer one model over the other.

- frontier: the top model would win at most 60% of the time (within 70 points)
- good enough: the top model would win at most 70% of the time (within 147 points)
- budget: everything else

We use the low end of each score's margin of error, so a model has to clear the line
even if its score is slightly lucky. Data: the 2026-12-15 snapshot of
[Arena's official dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)
(CC-BY 4.0), in the `text_style_control` version. That is the default on arena.ai, and it
corrects for answers that win votes through length or formatting. The version without that
correction would change 12 placements.

| Task | Top score | Frontier line | Good-enough line |
|---|---|---|---|
| Chat | 1549.2 | 1478.8 | 1402.0 |
| Classification / extraction | 1535.1 | 1464.6 | 1387.9 |
| Summarisation | 1550.1 | 1479.7 | 1402.9 |

**Benchmark percentages** (code, RAG, agentic). Artificial Analysis runs these tests
independently and shows every model's score on its
[model leaderboard](https://artificialanalysis.ai/leaderboards/models) and the linked pages.

- frontier: at least 80% of the best score any model has reached
- good enough: at least 50% of the best score
- budget: at least 10% of the best score
- not suitable: below 10% of the best score

Code and agentic work need a pass on two benchmarks, because mistakes there are the
most expensive. The weaker result decides the tier,
so failing one test is enough to make a model not suitable.

The 10% floor sits in a natural gap: the failing models reach 0% to 4% of the best score on
their weakest test, and the next model up reaches 19%. Arena-based tasks have no floor,
because every model here with its own Arena score is at least "good enough".

**Fallbacks.** If a model is missing from the main source, we use an older or narrower
benchmark and lower the result by one tier. A budget result stays budget: missing data
alone never makes a model "not suitable", only a score below the floor does. If nothing covers it, we say "Judgment call".

## Chat

Source: Arena text, overall: people compare two anonymous answers and vote for the better one.

| Model | Tier | Evidence | Source |
|---|---|---|---|
| gpt-6.3-astra | frontier | Arena 1549 (low end 1535) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-fable-5-2 | frontier | Arena 1507 (low end 1500) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-opus-5-5 | frontier | Arena 1504 (low end 1499) | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-4-carbon | frontier | Arena 1528 (low end 1521) | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-helium | frontier | **Judgment call.** Newer than our dataset. The live board (17 Dec) shows 1496, 54 points behind the leader at 1550; the frontier line is 70 behind | [Arena text](https://arena.ai/leaderboard/text) |
| gpt-6.2-sol | good enough | Arena 1466 (low end 1461) | [Arena text](https://arena.ai/leaderboard/text) |
| gpt-6-luna | good enough | Arena 1441 (low end 1437) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-sonnet-5-5 | good enough | Arena 1473 (low end 1468) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-haiku-5-5 | good enough | Arena 1422 (low end 1417) | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-3.5-flash-lite | good enough | Arena 1455 (low end 1451) | [Arena text](https://arena.ai/leaderboard/text) |
| mistral-large-4-0 | good enough | Arena 1425 (low end 1418) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-v4-pro | good enough | Arena 1464 (low end 1457) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-flash | good enough | **Judgment call.** Not listed. Its predecessor DeepSeek-V4-Flash has 1436 (low end 1432) | [Arena text](https://arena.ai/leaderboard/text) |
| moonshotai/Kimi-K3.1-Pro | good enough | Arena 1484 (low end 1477) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | good enough | **Judgment call.** Not listed. Its predecessor DeepSeek-V4-Flash has 1436 (low end 1432) | [Arena text](https://arena.ai/leaderboard/text) |
| mistral-small-4-0-26-03 | budget | **Judgment call.** Not listed. The older Mistral Small 3.2 has 1357, below the good-enough line | [Arena text](https://arena.ai/leaderboard/text) |
| ministral-3-3b-25-12 | budget | **Judgment call.** Not listed. It is the smallest model here (3B parameters), and it scores low on every other test we use. An older, larger Ministral 8B (2410) has 1238 | [Artificial Analysis](https://artificialanalysis.ai/models/ministral-3-3b), [Arena text](https://arena.ai/leaderboard/text) |
| Qwen/Qwen3.5-9B | budget | **Judgment call.** Not listed. Its larger sibling Qwen3.5-35B-A3B has 1394, below the good-enough line | [Arena text](https://arena.ai/leaderboard/text) |

## Classification / extraction

Source: Arena text, "instruction following" category. There is no good public leaderboard for classification itself, so this stands in for it: labelling and extraction depend on following exact instructions. Fallback: IFBench.

| Model | Tier | Evidence | Source |
|---|---|---|---|
| gpt-6.3-astra | frontier | Arena 1523 (low end 1499) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-fable-5-2 | frontier | Arena 1501 (low end 1489) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-opus-5-5 | frontier | Arena 1513 (low end 1505) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-sonnet-5-5 | frontier | Arena 1477 (low end 1469) | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-4-carbon | frontier | Arena 1535 (low end 1525) | [Arena text](https://arena.ai/leaderboard/text) |
| moonshotai/Kimi-K3.1-Pro | frontier | Arena 1485 (low end 1475) | [Arena text](https://arena.ai/leaderboard/text) |
| gpt-6.2-sol | good enough | Arena 1459 (low end 1451) | [Arena text](https://arena.ai/leaderboard/text) |
| gpt-6-luna | good enough | Arena 1434 (low end 1429) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-haiku-5-5 | good enough | Arena 1422 (low end 1414) | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-helium | good enough | **Judgment call.** No score for this category. Frontier at chat, lowered one tier because the evidence is indirect | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-3.5-flash-lite | good enough | Arena 1444 (low end 1438) | [Arena text](https://arena.ai/leaderboard/text) |
| mistral-large-4-0 | good enough | Arena 1427 (low end 1418) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-v4-pro | good enough | Arena 1461 (low end 1450) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-flash | good enough | **Judgment call.** Not listed. Its predecessor DeepSeek-V4-Flash has 1428 (low end 1422) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | good enough | **Judgment call.** Not listed. Its predecessor DeepSeek-V4-Flash has 1428 (low end 1422) | [Arena text](https://arena.ai/leaderboard/text) |
| Qwen/Qwen3.5-9B | good enough | Fallback: IFBench 66.7% (80% of best), lowered one tier | [IFBench](https://artificialanalysis.ai/evaluations/ifbench) |
| mistral-small-4-0-26-03 | budget | Fallback: IFBench 48.2% (58% of best), lowered one tier | [IFBench](https://artificialanalysis.ai/evaluations/ifbench) |
| ministral-3-3b-25-12 | budget | Fallback: IFBench 26.8% (32% of best) | [IFBench](https://artificialanalysis.ai/evaluations/ifbench) |

## Summarisation

Source: Arena text, "longer query" category (long inputs). This stands in for summarisation, which has no current leaderboard covering these models. Fallback: AA-LCR, which tests pulling together information from 10k-100k token documents.

| Model | Tier | Evidence | Source |
|---|---|---|---|
| gpt-6.3-astra | frontier | Arena 1531 (low end 1510) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-fable-5-2 | frontier | Arena 1517 (low end 1506) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-opus-5-5 | frontier | Arena 1521 (low end 1514) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-sonnet-5-5 | frontier | Arena 1488 (low end 1480) | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-4-carbon | frontier | Arena 1550 (low end 1540) | [Arena text](https://arena.ai/leaderboard/text) |
| moonshotai/Kimi-K3.1-Pro | frontier | Arena 1490 (low end 1481) | [Arena text](https://arena.ai/leaderboard/text) |
| gpt-6.2-sol | good enough | Arena 1472 (low end 1464) | [Arena text](https://arena.ai/leaderboard/text) |
| gpt-6-luna | good enough | Arena 1448 (low end 1443) | [Arena text](https://arena.ai/leaderboard/text) |
| claude-haiku-5-5 | good enough | Arena 1421 (low end 1414) | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-helium | good enough | **Judgment call.** No score for this category. Frontier at chat, lowered one tier because the evidence is indirect | [Arena text](https://arena.ai/leaderboard/text) |
| gemini-3.5-flash-lite | good enough | Arena 1463 (low end 1457) | [Arena text](https://arena.ai/leaderboard/text) |
| mistral-large-4-0 | good enough | Arena 1426 (low end 1418) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-v4-pro | good enough | Arena 1474 (low end 1465) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-flash | good enough | **Judgment call.** Not listed. Its predecessor DeepSeek-V4-Flash has 1448 (low end 1442) | [Arena text](https://arena.ai/leaderboard/text) |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | good enough | Fallback: AA-LCR v1.1 82.7% (93% of best), lowered one tier | [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) |
| mistral-small-4-0-26-03 | budget | Fallback: AA-LCR v1.1 49.7% (56% of best), lowered one tier | [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) |
| ministral-3-3b-25-12 | budget | Fallback: AA-LCR v1.1 17.0% (19% of best) | [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) |
| Qwen/Qwen3.5-9B | budget | Fallback: AA-LCR v1.1 70.0% (79% of best), lowered one tier | [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) |

## Code generation

Source: FrontierCode-AA 2.0 (would a maintainer merge the change?) and Terminal-Bench 4.1 (real terminal tasks). A model must pass on both.

| Model | Tier | Evidence | Source |
|---|---|---|---|
| gpt-6.3-astra | frontier | FrontierCode-AA 2.0 48.4% (98% of best); Terminal-Bench 4.1 66.7% (98% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gpt-6.2-sol | frontier | FrontierCode-AA 2.0 44.4% (90% of best); Terminal-Bench 4.1 60.1% (88% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| claude-fable-5-2 | frontier | FrontierCode-AA 2.0 49.1% (100% of best); Terminal-Bench 4.1 61.6% (90% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| claude-opus-5-5 | frontier | FrontierCode-AA 2.0 46.9% (95% of best); Terminal-Bench 4.1 59.6% (87% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| claude-sonnet-5-5 | frontier | FrontierCode-AA 2.0 41.9% (85% of best); Terminal-Bench 4.1 65.2% (96% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gemini-4-carbon | frontier | FrontierCode-AA 2.0 40.6% (83% of best); Terminal-Bench 4.1 66.2% (97% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gemini-helium | frontier | FrontierCode-AA 2.0 40.2% (82% of best); Terminal-Bench 4.1 61.6% (90% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| deepseek-flash | good enough | FrontierCode-AA 2.0 28.4% (58% of best); Terminal-Bench 4.1 53.0% (78% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| moonshotai/Kimi-K3.1-Pro | good enough | FrontierCode-AA 2.0 25.5% (52% of best); Terminal-Bench 4.1 68.2% (100% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gpt-6-luna | budget | FrontierCode-AA 2.0 25.2% (51% of best); Terminal-Bench 4.1 12.6% (19% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| claude-haiku-5-5 | budget | FrontierCode-AA 2.0 34.9% (71% of best); Terminal-Bench 4.1 33.3% (49% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| mistral-large-4-0 | budget | FrontierCode-AA 2.0 15.0% (30% of best); Terminal-Bench 4.1 24.7% (36% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| deepseek-v4-pro | budget | FrontierCode-AA 2.0 17.1% (35% of best); Terminal-Bench 4.1 14.1% (21% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | budget | FrontierCode-AA 2.0 28.2% (57% of best); Terminal-Bench 4.1 32.3% (47% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gemini-3.5-flash-lite | not suitable | FrontierCode-AA 2.0 6.0% (12% of best); Terminal-Bench 4.1 1.0% (1% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| mistral-small-4-0-26-03 | not suitable | FrontierCode-AA 2.0 0.0% (0% of best); Terminal-Bench 4.1 0.0% (0% of best) | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| ministral-3-3b-25-12 | not suitable | Terminal-Bench 4.1 0.0% (0% of best); other test not published | [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| Qwen/Qwen3.5-9B | not suitable | Terminal-Bench 4.1 0.5% (1% of best); other test not published | [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |

## RAG / Q&A

Source: GDP.pdf v1.1: questions over long professional PDFs, scored only if every criterion passes. Fallbacks, in order: MLCR-AA, then AA-LCR.

| Model | Tier | Evidence | Source |
|---|---|---|---|
| gpt-6.3-astra | frontier | GDP.pdf v1.1 47.6% (94% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| gpt-6.2-sol | frontier | GDP.pdf v1.1 45.2% (89% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| claude-fable-5-2 | frontier | GDP.pdf v1.1 43.6% (86% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| claude-opus-5-5 | frontier | GDP.pdf v1.1 41.8% (83% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| claude-sonnet-5-5 | frontier | GDP.pdf v1.1 44.0% (87% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| gemini-4-carbon | frontier | GDP.pdf v1.1 43.4% (86% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| gemini-helium | frontier | GDP.pdf v1.1 42.0% (83% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| moonshotai/Kimi-K3.1-Pro | frontier | GDP.pdf v1.1 50.6% (100% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| gpt-6-luna | good enough | GDP.pdf v1.1 39.4% (78% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| claude-haiku-5-5 | good enough | GDP.pdf v1.1 35.8% (71% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| mistral-large-4-0 | good enough | GDP.pdf v1.1 32.2% (64% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| deepseek-v4-pro | good enough | Fallback: AA-LCR v1.1 80.3% (91% of best), lowered one tier | [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) |
| deepseek-flash | good enough | GDP.pdf v1.1 38.8% (77% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | good enough | GDP.pdf v1.1 34.6% (68% of best) | [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf) |
| gemini-3.5-flash-lite | budget | Fallback: MLCR-AA 10.6% (24% of best) | [MLCR-AA](https://artificialanalysis.ai/evaluations/mlcr-aa) |
| Qwen/Qwen3.5-9B | budget | Fallback: AA-LCR v1.1 70.0% (79% of best), lowered one tier | [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) |
| mistral-small-4-0-26-03 | not suitable | Fallback: MLCR-AA 1.7% (4% of best) | [MLCR-AA](https://artificialanalysis.ai/evaluations/mlcr-aa) |
| ministral-3-3b-25-12 | not suitable | Fallback: MLCR-AA 0.0% (0% of best) | [MLCR-AA](https://artificialanalysis.ai/evaluations/mlcr-aa) |

## Agentic / multi-step

Source: AutomationBench-AA (multi-step work across business apps; breaking a rule scores zero) and Terminal-Bench 4.1. A model must pass on both.

| Model | Tier | Evidence | Source |
|---|---|---|---|
| gpt-6.3-astra | frontier | AutomationBench-AA 82.4% (92% of best); Terminal-Bench 4.1 66.7% (98% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| claude-fable-5-2 | frontier | AutomationBench-AA 81.3% (91% of best); Terminal-Bench 4.1 61.6% (90% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gemini-4-carbon | frontier | AutomationBench-AA 77.5% (87% of best); Terminal-Bench 4.1 66.2% (97% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gemini-helium | frontier | AutomationBench-AA 85.2% (95% of best); Terminal-Bench 4.1 61.6% (90% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| moonshotai/Kimi-K3.1-Pro | frontier | AutomationBench-AA 73.2% (82% of best); Terminal-Bench 4.1 68.2% (100% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gpt-6.2-sol | good enough | AutomationBench-AA 68.9% (77% of best); Terminal-Bench 4.1 60.1% (88% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| claude-opus-5-5 | good enough | AutomationBench-AA 64.7% (72% of best); Terminal-Bench 4.1 59.6% (87% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| claude-sonnet-5-5 | good enough | AutomationBench-AA 69.3% (78% of best); Terminal-Bench 4.1 65.2% (96% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| deepseek-flash | good enough | AutomationBench-AA 75.8% (85% of best); Terminal-Bench 4.1 53.0% (78% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gpt-6-luna | budget | AutomationBench-AA 45.9% (51% of best); Terminal-Bench 4.1 12.6% (19% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| claude-haiku-5-5 | budget | AutomationBench-AA 45.9% (51% of best); Terminal-Bench 4.1 33.3% (49% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| mistral-large-4-0 | budget | AutomationBench-AA 58.8% (66% of best); Terminal-Bench 4.1 24.7% (36% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| deepseek-v4-pro | budget | AutomationBench-AA 52.7% (59% of best); Terminal-Bench 4.1 14.1% (21% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | budget | AutomationBench-AA 73.5% (82% of best); Terminal-Bench 4.1 32.3% (47% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| gemini-3.5-flash-lite | not suitable | AutomationBench-AA 34.1% (38% of best); Terminal-Bench 4.1 1.0% (1% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| mistral-small-4-0-26-03 | not suitable | AutomationBench-AA 0.6% (1% of best); Terminal-Bench 4.1 0.0% (0% of best) | [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| ministral-3-3b-25-12 | not suitable | Terminal-Bench 4.1 0.0% (0% of best); other test not published | [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |
| Qwen/Qwen3.5-9B | not suitable | Terminal-Bench 4.1 0.5% (1% of best); other test not published | [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) |

## Where we used judgment

**The cut-offs.** 60% / 70% and 80% / 50% / 10% are our choice, not an industry standard.
We kept them the same for every model instead of adjusting them case by case.

**Stand-in benchmarks.** No current public leaderboard measures classification or
summarisation for these models. Vectara's
[hallucination leaderboard](https://github.com/vectara/hallucination-leaderboard) does
test summaries, but it is missing most of them. SWE-bench's
[own leaderboard](https://www.swebench.com/) had none of these models when we checked.

**Placements no benchmark we use covers** (11 of 108):

- gemini-helium (chat)
- mistral-small-4-0-26-03 (chat)
- ministral-3-3b-25-12 (chat)
- deepseek-flash (chat)
- deepseek-ai/DeepSeek-V4.1-Flash-1017 (chat)
- Qwen/Qwen3.5-9B (chat)
- gemini-helium (classification / extraction)
- deepseek-flash (classification / extraction)
- deepseek-ai/DeepSeek-V4.1-Flash-1017 (classification / extraction)
- gemini-helium (summarisation)
- deepseek-flash (summarisation)

The reasoning is in each table row. Rows marked "Fallback" are also less certain than the
rest. The DeepSeek V4.1 Flash models use their
predecessor's score, assuming the update is not worse. Gemini Helium at chat matters
most: it is the cheapest frontier option there, and its live score came without a
margin of error.

**Results that may look odd.** We kept what the rule produced:

- claude-opus-5-5 is "good enough" for agentic work because of AutomationBench-AA, but
  it ranks 3rd on [Arena's agent board](https://arena.ai/leaderboard/agent).
- gemini-4-carbon is frontier for RAG on GDP.pdf, but reached only 44% of the best score
  on MLCR-AA, a medical-records test.

**Close calls.** These sit almost on a line, so a small score change could move them:

- gpt-6-luna on code: 51.2% of the best FrontierCode-AA 2.0 score (line: 50%)
- gpt-6-luna on agentic: 51.4% of the best AutomationBench-AA score (line: 50%)
- claude-sonnet-5-5 on classification: low end 1469.3 (frontier line: 1464.6)
- claude-sonnet-5-5 on summarisation: low end 1480.3 (frontier line: 1479.7)
- claude-haiku-5-5 on code: 48.9% of the best Terminal-Bench 4.1 score (line: 50%)
- claude-haiku-5-5 on agentic: 51.4% of the best AutomationBench-AA score (line: 50%)
- claude-haiku-5-5 on agentic: 48.9% of the best Terminal-Bench 4.1 score (line: 50%)
- gemini-helium on code: 81.7% of the best FrontierCode-AA 2.0 score (line: 80%)
- moonshotai/Kimi-K3.1-Pro on chat: low end 1477.1 (frontier line: 1478.8)
- moonshotai/Kimi-K3.1-Pro on summarisation: low end 1481.0 (frontier line: 1479.7)
- moonshotai/Kimi-K3.1-Pro on code: 51.8% of the best FrontierCode-AA 2.0 score (line: 50%)
- moonshotai/Kimi-K3.1-Pro on agentic: 82.0% of the best AutomationBench-AA score (line: 80%)
- Qwen/Qwen3.5-9B on classification: 80.1% of the best IFBench score (line: 80%)
- Qwen/Qwen3.5-9B on summarisation: 78.9% of the best AA-LCR v1.1 score (line: 80%)
- Qwen/Qwen3.5-9B on rag: 78.9% of the best AA-LCR v1.1 score (line: 80%)

**Routing on "must stay frontier" lines.** These lines do send some requests to a model
that is not frontier. We think that is fair for easy requests only, and never below "good
enough". The 30% is our assumption, not a measured number.

**"Budget" is still a risk.** It means "not ruled out", not "good". The weakest case is
ministral-3-3b-25-12, which stays budget for chat, classification and summarisation on thin
evidence: no chat score of its own, and 32% and 19% of the best score on the two fallback
tests. Mistral does list text classification and data extraction as use cases on its
[model card](https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512). Test it first.

**If you already use a model that is not suitable**, the engine does not suggest moving to a
more expensive one. It only looks for savings, so it can leave you where you are.

**Scores are best case.** We use each model's best published setting, which is often its
highest reasoning effort. That uses more output tokens, so real quality at low effort, or
real cost at high effort, can be worse than shown. Always test on your own data first.
