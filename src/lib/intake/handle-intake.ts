// The steps of one intake request, in order. Everything that touches the outside world
// (database, Gemini) is passed in, so tests can run every path with no keys.

import type { FormLine } from "../workload-form";
import { worstCaseCost } from "./cost";
import { GeminiBusyError, type GeminiReply } from "./gemini";
import {
  MAX_DESCRIPTION_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  type IntakeErrorCode,
} from "./messages";
import { parseIntakeOutput, toFormLines } from "./schema";

export interface IntakeDeps {
  /** False when a key is missing. */
  isConfigured: boolean;
  /** Counts this request; false when the visitor is over the limit. */
  checkRateLimit: () => Promise<boolean>;
  /** Sets money aside; returns a receipt, or null when today's cap is reached. */
  reserveSpend: (cost: number) => Promise<string | null>;
  /** Swaps the amount set aside for the real cost. */
  settleSpend: (receipt: string, reserved: number, actual: number) => Promise<void>;
  buildRequestBody: (description: string) => string;
  callModel: (requestBody: string) => Promise<GeminiReply>;
  logError: (message: string) => void;
}

export type IntakeResult =
  | { ok: true; lines: FormLine[] }
  | { ok: false; error: IntakeErrorCode };

const fail = (error: IntakeErrorCode): IntakeResult => ({ ok: false, error });
const describe = (error: unknown) => (error instanceof Error ? error.message : "unknown error");

export async function handleIntake(input: unknown, deps: IntakeDeps): Promise<IntakeResult> {
  const description = typeof input === "string" ? input.trim() : "";
  if (description.length < MIN_DESCRIPTION_LENGTH) return fail("too_short");
  if (description.length > MAX_DESCRIPTION_LENGTH) return fail("too_long");
  if (!deps.isConfigured) return fail("ai_off");

  const requestBody = deps.buildRequestBody(description);
  const reserved = worstCaseCost(requestBody);
  let receipt: string | null;
  try {
    if (!(await deps.checkRateLimit())) return fail("rate_limited");
    receipt = await deps.reserveSpend(reserved);
  } catch (error) {
    // If we cannot check the limits, we do not spend money.
    deps.logError(`Intake limits check failed: ${describe(error)}`);
    return fail("ai_off");
  }
  if (receipt === null) return fail("daily_cap");

  let reply: GeminiReply;
  try {
    reply = await deps.callModel(requestBody);
  } catch (error) {
    // The amount set aside stays counted: Google may still charge for a failed call.
    deps.logError(`Intake model call failed: ${describe(error)}`);
    if (error instanceof GeminiBusyError) return fail("busy");
    return fail(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "failed");
  }

  if (reply.cost !== null) {
    try {
      await deps.settleSpend(receipt, reserved, reply.cost);
    } catch (error) {
      // Not fatal: today's total is just a little too high, which is the safe side.
      deps.logError(`Intake spend update failed: ${describe(error)}`);
    }
  }

  const output = parseIntakeOutput(reply.text);
  if (output === null) {
    deps.logError("Intake reply did not match the schema");
    return fail("invalid_output");
  }
  return output.lines.length > 0
    ? { ok: true, lines: toFormLines(output, description) }
    : fail("not_understood");
}
