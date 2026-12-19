// What the LLM is allowed to answer, and the code that checks it really did.
// The same Zod schema is sent to Gemini (as JSON Schema) and used to validate the
// reply, so the two can never drift apart.

import { z } from "zod";
import { MODELS } from "../engine/models";
import { modelName } from "../labels";
import {
  LIMITS,
  MAX_LINES,
  type FormLine,
  type InferrableField,
} from "../workload-form";

/** LLM field name -> form field name. */
const FIELD_MAP = {
  model: "modelId",
  requests_per_month: "requests",
  input_tokens: "inputTokens",
  output_tokens: "outputTokens",
  task: "taskType",
  quality: "quality",
  repeated_percent: "prefixPercent",
  can_wait_percent: "deferrablePercent",
} as const satisfies Record<string, InferrableField>;

const FIELD_NAMES = Object.keys(FIELD_MAP) as (keyof typeof FIELD_MAP)[];

const wholeNumber = ({ min, max }: { min: number; max: number }) => z.int().min(min).max(max);
const percent = z.int().min(0).max(100);

const lineSchema = z.strictObject({
  model: z.enum(MODELS.map((m) => m.id)),
  task: z.enum(["chat", "classification", "summarisation", "code", "rag", "agentic"]),
  quality: z.enum(["must_stay_frontier", "good_enough", "cheapest_that_works"]),
  requests_per_month: wholeNumber(LIMITS.requests),
  input_tokens: wholeNumber(LIMITS.inputTokens),
  output_tokens: wholeNumber(LIMITS.outputTokens),
  repeated_percent: percent,
  can_wait_percent: percent,
  // Fields the user actually stated. Everything else gets an "inferred" badge, so if
  // the model forgets to list a field, we flag too much rather than too little.
  stated: z.array(z.enum(FIELD_NAMES)),
});

export const intakeSchema = z.strictObject({ lines: z.array(lineSchema).max(MAX_LINES) });

export type IntakeOutput = z.infer<typeof intakeSchema>;

/** The LLM's raw text -> checked data, or null if anything at all is wrong with it. */
export function parseIntakeOutput(text: string): IntakeOutput | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const result = intakeSchema.safeParse(json);
  return result.success ? result.data : null;
}

/** The sliders move in steps of 5. */
const toStep = (value: number) => Math.round(value / 5) * 5;

/**
 * Did the user really name this model, version included? We check this in code
 * because the LLM sometimes says "stated" when only the provider was mentioned.
 */
function isNamedIn(description: string, modelId: string): boolean {
  const words = (text: string) =>
    text
      .toLowerCase()
      .split(/[^a-z0-9.]+/)
      .map((word) => word.replace(/\.$/, "")); // the full stop ending a sentence
  const said = new Set(words(description));
  return words(modelName(modelId)).every(
    // People say "Opus 4.8" without "Claude", and leave out "preview".
    (word) => word === "" || word === "claude" || word === "preview" || said.has(word),
  );
}

export function toFormLines(output: IntakeOutput, description: string): FormLine[] {
  const isStated = (line: IntakeOutput["lines"][number], name: (typeof FIELD_NAMES)[number]) =>
    line.stated.includes(name) && (name !== "model" || isNamedIn(description, line.model));

  return output.lines.map((line, index) => ({
    id: `line-${index + 1}`,
    modelId: line.model,
    requests: line.requests_per_month.toLocaleString("en-US"),
    inputTokens: line.input_tokens.toLocaleString("en-US"),
    outputTokens: line.output_tokens.toLocaleString("en-US"),
    taskType: line.task,
    quality: line.quality,
    prefixPercent: toStep(line.repeated_percent),
    deferrablePercent: toStep(line.can_wait_percent),
    inferred: FIELD_NAMES.filter((name) => !isStated(line, name)).map((name) => FIELD_MAP[name]),
  }));
}
