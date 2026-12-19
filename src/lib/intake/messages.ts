// What the visitor reads when the AI intake cannot help. Shared by the server route
// and the form, so every failure has a friendly message.

export const MAX_DESCRIPTION_LENGTH = 2000;
export const MIN_DESCRIPTION_LENGTH = 15;

export const INTAKE_ERRORS = {
  too_short: "Add a bit more detail, like what the job does and how often it runs.",
  too_long: `Please keep it under ${MAX_DESCRIPTION_LENGTH.toLocaleString("en-US")} characters.`,
  not_understood:
    "We couldn't find an LLM workload in that text. Try naming the job and how many requests it makes, or fill in the form below.",
  rate_limited:
    "You've used this several times in the last hour. Please fill in the form below, or try again later.",
  daily_cap:
    "Our AI helper has reached its limit for today and is back at midnight UTC. The form below works as normal.",
  ai_off: "Our AI helper is switched off right now. The form below works as normal.",
  busy: "Our AI helper is busy right now. Please fill in the form below, or try again in a minute.",
  timeout: "That took too long, so we stopped. Please fill in the form below, or try again.",
  failed: "Our AI helper didn't respond. Please fill in the form below, or try again.",
  invalid_output:
    "Our AI helper gave an answer we couldn't trust, so we threw it away. Please fill in the form below, or try rewording.",
} as const;

export type IntakeErrorCode = keyof typeof INTAKE_ERRORS;

export function isIntakeErrorCode(value: unknown): value is IntakeErrorCode {
  return typeof value === "string" && Object.hasOwn(INTAKE_ERRORS, value);
}
