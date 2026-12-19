// Which model the intake uses, and what each call costs. Prices come from the same
// catalog as the calculator.

import { compareOptions } from "../engine/calculate";
import { MODELS } from "../engine/models";

/** The cheapest Gemini model MODEL_TIERS.md rates at least good enough for extraction. */
function pickIntakeModel() {
  const gemini = MODELS.filter((m) => m.provider === "google");
  const [cheapest] = compareOptions(
    {
      modelId: gemini[0].id,
      requestsPerMonth: 1,
      avgInputTokens: 2000,
      avgOutputTokens: 300,
      taskType: "classification",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0,
      deferrableShare: 0,
    },
    gemini,
    1,
  );
  return gemini.find((m) => m.id === cheapest.modelId)!;
}

export const INTAKE_MODEL = pickIntakeModel();

/** Hard limit on the reply, thinking included. Ten rows need about 1,300 tokens. */
export const MAX_OUTPUT_TOKENS = 2048;

/** Cost in dollars of a call with these token counts. */
export function callCost(inputTokens: number, outputTokens: number): number {
  return (
    (inputTokens * INTAKE_MODEL.inputPrice + outputTokens * INTAKE_MODEL.outputPrice) / 1_000_000
  );
}

/**
 * The most a call could cost, known before making it. A token is at least one byte
 * of text, so the size of the request in bytes is a safe upper limit on input tokens.
 */
export function worstCaseCost(requestBody: string): number {
  return callCost(new TextEncoder().encode(requestBody).length, MAX_OUTPUT_TOKENS);
}
