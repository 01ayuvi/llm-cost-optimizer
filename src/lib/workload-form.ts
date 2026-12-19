// What the form holds, how it is checked, and how saved data is read back.
// Number fields stay as text while the user types, so a half-typed or empty
// value is never silently turned into 0.

import { MODELS } from "./engine/models";
import type { QualityRequirement, TaskType, WorkloadLine } from "./engine/types";
import { QUALITY_LABELS, TASK_LABELS } from "./labels";

export interface FormLine {
  id: string;
  modelId: string;
  requests: string;
  inputTokens: string;
  outputTokens: string;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0 to 100. */
  prefixPercent: number;
  /** 0 to 100. */
  deferrablePercent: number;
  /** Fields the AI intake guessed. They get a badge until the user edits them. */
  inferred?: InferrableField[];
}

const INFERRABLE_FIELDS = [
  "modelId",
  "requests",
  "inputTokens",
  "outputTokens",
  "taskType",
  "quality",
  "prefixPercent",
  "deferrablePercent",
] as const;

export type InferrableField = (typeof INFERRABLE_FIELDS)[number];

export interface FormState {
  lines: FormLine[];
  migrationHours: string;
  hourlyRate: string;
}

export const MAX_LINES = 10;

const DEFAULT_LINE: Omit<FormLine, "id" | "inferred"> = {
  modelId: "gpt-5.5",
  requests: "40,000",
  inputTokens: "2,500",
  outputTokens: "400",
  taskType: "chat",
  quality: "good_enough",
  prefixPercent: 50,
  deferrablePercent: 0,
};

export const DEFAULT_FORM: FormState = {
  lines: [{ id: "line-1", ...DEFAULT_LINE }],
  // About three days to adjust prompts and test. Our estimate; the user can edit it.
  migrationHours: "24",
  hourlyRate: "75",
};

/** A new line with an id no existing line uses. */
export function newLine(existing: FormLine[]): FormLine {
  const numbers = existing.map((l) => Number(l.id.replace("line-", "")) || 0);
  return { id: `line-${Math.max(0, ...numbers) + 1}`, ...DEFAULT_LINE };
}

/** Accepts "40,000" and "40 000". Returns null for anything that is not a plain number. */
export function parseNumber(text: string): number | null {
  const cleaned = text.replace(/[,\s]/g, "");
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : null;
}

export type NumberField = "requests" | "inputTokens" | "outputTokens";
export type LineErrors = Partial<Record<NumberField, string>>;

/** Allowed range for each number. The AI intake is held to the same limits. */
export const LIMITS: Record<NumberField, { min: number; max: number }> = {
  requests: { min: 1, max: 10_000_000_000 },
  inputTokens: { min: 1, max: 2_000_000 },
  outputTokens: { min: 0, max: 1_000_000 },
};

export function validateLine(line: FormLine): LineErrors {
  const errors: LineErrors = {};
  for (const field of Object.keys(LIMITS) as NumberField[]) {
    const { min, max } = LIMITS[field];
    const value = parseNumber(line[field]);
    if (value === null || !Number.isInteger(value) || value < min || value > max) {
      errors[field] = `Enter a whole number from ${min} to ${max.toLocaleString("en-US")}.`;
    }
  }
  return errors;
}

/** Apply the user's edit. A field they have edited is no longer a guess. */
export function editLine(line: FormLine, changes: Partial<FormLine>): FormLine {
  const inferred = line.inferred?.filter((field) => !(field in changes));
  return { ...line, ...changes, ...(inferred && { inferred }) };
}

/** Form line -> engine line. Returns null when a field is invalid. */
export function toWorkloadLine(line: FormLine): WorkloadLine | null {
  if (Object.keys(validateLine(line)).length > 0) return null;
  return {
    modelId: line.modelId,
    requestsPerMonth: parseNumber(line.requests)!,
    avgInputTokens: parseNumber(line.inputTokens)!,
    avgOutputTokens: parseNumber(line.outputTokens)!,
    taskType: line.taskType,
    qualityRequirement: line.quality,
    repeatedPrefixShare: line.prefixPercent / 100,
    deferrableShare: line.deferrablePercent / 100,
  };
}

const isPercent = (v: unknown) => typeof v === "number" && v >= 0 && v <= 100;

export function isFormLine(value: unknown): value is FormLine {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    /^line-\d+$/.test(v.id) &&
    MODELS.some((m) => m.id === v.modelId) &&
    [v.requests, v.inputTokens, v.outputTokens].every((t) => typeof t === "string") &&
    typeof v.taskType === "string" &&
    Object.hasOwn(TASK_LABELS, v.taskType) &&
    typeof v.quality === "string" &&
    Object.hasOwn(QUALITY_LABELS, v.quality) &&
    isPercent(v.prefixPercent) &&
    isPercent(v.deferrablePercent) &&
    (v.inferred === undefined ||
      (Array.isArray(v.inferred) && v.inferred.every((f) => INFERRABLE_FIELDS.includes(f))))
  );
}

/**
 * Read a saved form. Saved data can be old or edited by hand, so every field is
 * checked: broken lines are dropped, and unreadable data gives the default form.
 */
export function parseSavedForm(json: string | null): FormState {
  if (!json) return DEFAULT_FORM;
  try {
    const saved = JSON.parse(json) as Partial<Record<keyof FormState, unknown>> | null;
    const lines = Array.isArray(saved?.lines) ? saved.lines.filter(isFormLine) : [];
    const unique = lines.filter((l, i) => lines.findIndex((o) => o.id === l.id) === i);
    if (unique.length === 0) return DEFAULT_FORM;
    const text = (v: unknown, fallback: string) => (typeof v === "string" ? v : fallback);
    return {
      lines: unique.slice(0, MAX_LINES),
      migrationHours: text(saved?.migrationHours, DEFAULT_FORM.migrationHours),
      hourlyRate: text(saved?.hourlyRate, DEFAULT_FORM.hourlyRate),
    };
  } catch {
    return DEFAULT_FORM;
  }
}
