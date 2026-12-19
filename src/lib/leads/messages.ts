// Shared by the lead form in the browser and the route on the server.

/** What the visitor asked for. All three save the report and email its link. */
export type LeadIntent = "save" | "call" | "alert";

export const SPEND_BANDS = [
  "Under $500",
  "$500 to $1,000",
  "$1,000 to $10,000",
  "$10,000 to $50,000",
  "Over $50,000",
] as const;

export const MAX_EMAIL_LENGTH = 254;
export const MAX_TEXT_LENGTH = 100;

export const LEAD_ERRORS = {
  invalid: "Please check your email address and try again.",
  rate_limited: "You've sent this several times in the last hour. Please try again later.",
  failed: "We couldn't save your report just now. Please try again.",
} as const;

export type LeadErrorCode = keyof typeof LEAD_ERRORS;

export function isLeadErrorCode(value: unknown): value is LeadErrorCode {
  return typeof value === "string" && Object.hasOwn(LEAD_ERRORS, value);
}
