// Checks everything the lead form sends. Server only, so Zod stays out of the browser.

import { z } from "zod";
import { MODELS } from "../engine/models";
import { LIMITS, MAX_LINES } from "../workload-form";
import { MAX_EMAIL_LENGTH, MAX_TEXT_LENGTH, SPEND_BANDS } from "./messages";

/** 16 random characters: 96 bits, far too many to guess. */
export const SLUG_PATTERN = /^[A-Za-z0-9_-]{16}$/;

const share = z.number().min(0).max(1);
const wholeNumber = ({ min, max }: { min: number; max: number }) => z.int().min(min).max(max);

const workloadLineSchema = z.strictObject({
  modelId: z.enum(MODELS.map((m) => m.id)),
  requestsPerMonth: wholeNumber(LIMITS.requests),
  avgInputTokens: wholeNumber(LIMITS.inputTokens),
  avgOutputTokens: wholeNumber(LIMITS.outputTokens),
  taskType: z.enum(["chat", "classification", "summarisation", "code", "rag", "agentic"]),
  qualityRequirement: z.enum(["must_stay_frontier", "good_enough", "cheapest_that_works"]),
  repeatedPrefixShare: share,
  deferrableShare: share,
});

/** Optional text. Left out or blank becomes null. */
const optionalText = z
  .string()
  .trim()
  .max(MAX_TEXT_LENGTH)
  .nullish()
  .transform((text) => text || null);

// strictObject refuses unknown fields. So the browser cannot send its own "results":
// the server always works them out from the workload.
export const leadSchema = z.strictObject({
  intent: z.enum(["save", "call", "alert"]),
  email: z.string().trim().toLowerCase().max(MAX_EMAIL_LENGTH).pipe(z.email()),
  company: optionalText,
  role: optionalText,
  spendBand: z.enum(SPEND_BANDS).nullish().transform((band) => band ?? null),
  /** Set when this visitor already saved the same report, so we do not store it twice. */
  slug: z.string().regex(SLUG_PATTERN).nullish(),
  workload: z.array(workloadLineSchema).min(1).max(MAX_LINES),
  /** Honeypot: hidden from people, so only a bot fills it in. */
  fax: z.literal("").optional(),
});

export type LeadInput = z.infer<typeof leadSchema>;
