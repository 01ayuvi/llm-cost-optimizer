// Talks to the Gemini API. Server only: it reads GEMINI_API_KEY.

import { z } from "zod";
import { callCost, INTAKE_MODEL, MAX_OUTPUT_TOKENS } from "./cost";
import { SYSTEM_PROMPT } from "./prompt";
import { intakeSchema } from "./schema";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
export const TIMEOUT_MS = 8000;

/** The Zod schema as JSON Schema, which is the format Gemini reads. */
export const geminiSchema = z.toJSONSchema(intakeSchema, {
  // Leave out number ranges and list sizes: Google's docs say they make the schema more
  // complex, and too complex is rejected. Zod still checks them on the reply.
  override: ({ jsonSchema }) => {
    delete jsonSchema.minimum;
    delete jsonSchema.maximum;
    delete jsonSchema.maxItems;
    delete jsonSchema.$schema;
  },
});

export function buildRequestBody(description: string): string {
  return JSON.stringify({
    model: INTAKE_MODEL.id,
    system_instruction: SYSTEM_PROMPT,
    input: description,
    // Gemini keeps requests by default. We don't want it to keep what visitors type.
    store: false,
    generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS, thinking_level: "minimal" },
    response_format: { type: "text", mime_type: "application/json", schema: geminiSchema },
  });
}

const replySchema = z.object({
  steps: z.array(
    z.object({
      type: z.string(),
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    }),
  ),
  usage: z
    .object({
      total_input_tokens: z.number(),
      total_output_tokens: z.number(),
      total_thought_tokens: z.number().optional(),
    })
    .optional(),
});

export interface GeminiReply {
  text: string;
  /** Real cost in dollars, or null if Gemini did not report token counts. */
  cost: number | null;
}

/** Gemini is overloaded (503) or we sent too many requests a minute (429). */
export class GeminiBusyError extends Error {}

/** Throws if the call fails. After 8 seconds it throws an error named "TimeoutError". */
export async function callGemini(requestBody: string): Promise<GeminiReply> {
  const signal = AbortSignal.timeout(TIMEOUT_MS); // shared, so a retry gets no extra time
  const send = () =>
    fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
      },
      body: requestBody,
      signal,
    });

  let response = await send();
  // 503 means "busy, try again". It is usually over in a moment, so we retry once.
  if (response.status === 503) response = await send();
  // Only the status goes in the error: it ends up in our logs.
  if (response.status === 503 || response.status === 429) {
    throw new GeminiBusyError(`Gemini is busy: status ${response.status}`);
  }
  if (!response.ok) throw new Error(`Gemini answered with status ${response.status}`);

  const { steps, usage } = replySchema.parse(await response.json());
  const text = steps
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .map((part) => part.text ?? "")
    .join("");
  return {
    text,
    cost: usage
      ? callCost(
          usage.total_input_tokens,
          usage.total_output_tokens + (usage.total_thought_tokens ?? 0),
        )
      : null,
  };
}
