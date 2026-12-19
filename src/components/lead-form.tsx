// The form that saves a report. Used three ways: save, talk to Meterline, price alerts.
// It only exists on the results page, so we never ask for an email before showing results.

import { useId, useState } from "react";
import type { WorkloadLine } from "@/lib/engine/types";
import {
  isLeadErrorCode,
  LEAD_ERRORS,
  MAX_EMAIL_LENGTH,
  MAX_TEXT_LENGTH,
  SPEND_BANDS,
  type LeadErrorCode,
  type LeadIntent,
} from "@/lib/leads/messages";

const BUTTON_TEXT: Record<LeadIntent, string> = {
  save: "Save my report",
  call: "Request a call",
  alert: "Tell me when prices drop",
};

const INPUT =
  "mt-1.5 h-11 w-full rounded-lg border border-field bg-surface px-3 text-base text-ink";

export interface SavedLead {
  slug: string;
  email: string;
  emailSent: boolean;
}

interface Props {
  intent: LeadIntent;
  workload: WorkloadLine[];
  /** Set when these same results were already saved. */
  savedSlug: string | null;
  onSaved: (saved: SavedLead) => void;
}

async function sendLead(body: object): Promise<Omit<SavedLead, "email"> | LeadErrorCode> {
  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });
    const reply = (await response.json()) as Record<string, unknown>;
    if (isLeadErrorCode(reply.error)) return reply.error;
    return typeof reply.slug === "string"
      ? { slug: reply.slug, emailSent: reply.emailSent === true }
      : "failed";
  } catch {
    return "failed"; // offline, too slow, or not JSON
  }
}

export function LeadForm({ intent, workload, savedSlug, onSaved }: Props) {
  const id = useId();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<LeadErrorCode | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));

    setError(null);
    setIsSending(true);
    const result = await sendLead({
      ...fields, // email, company, role and the honeypot
      spendBand: fields.spendBand || null,
      intent,
      workload,
      slug: savedSlug,
    });
    setIsSending(false);
    if (typeof result === "string") setError(result);
    else onSaved({ ...result, email: String(fields.email) });
  }

  return (
    <form onSubmit={handleSubmit} className="text-ink">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor={`${id}-email`} className="text-sm font-medium">
            Email
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            required
            maxLength={MAX_EMAIL_LENGTH}
            autoComplete="email"
            placeholder="you@company.com"
            className={INPUT}
          />
        </div>
        <button
          type="submit"
          aria-disabled={isSending}
          className="h-11 cursor-pointer rounded-lg bg-brand px-6 font-semibold text-white hover:bg-deep aria-disabled:cursor-wait aria-disabled:opacity-75"
        >
          {isSending ? "Sending…" : BUTTON_TEXT[intent]}
        </button>
      </div>

      <details open={intent === "call"} className="mt-4">
        <summary className="w-fit cursor-pointer py-1 text-sm font-medium text-brand">
          Tell us more (optional)
        </summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor={`${id}-company`} className="text-sm font-medium">
              Company
            </label>
            <input
              id={`${id}-company`}
              name="company"
              maxLength={MAX_TEXT_LENGTH}
              autoComplete="organization"
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor={`${id}-role`} className="text-sm font-medium">
              Your role
            </label>
            <input
              id={`${id}-role`}
              name="role"
              maxLength={MAX_TEXT_LENGTH}
              autoComplete="organization-title"
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor={`${id}-band`} className="text-sm font-medium">
              Monthly LLM spend
            </label>
            <select id={`${id}-band`} name="spendBand" defaultValue="" className={INPUT}>
              <option value="">Prefer not to say</option>
              {SPEND_BANDS.map((band) => (
                <option key={band}>{band}</option>
              ))}
            </select>
          </div>
        </div>
      </details>

      {/* Honeypot. People never see or reach this field; bots that fill in everything do. */}
      <div hidden>
        <label htmlFor={`${id}-fax`}>Leave this empty</label>
        <input id={`${id}-fax`} name="fax" tabIndex={-1} autoComplete="off" />
      </div>

      <div role="status">
        {error && (
          <p className="mt-4 rounded-lg bg-danger-soft p-3.5 font-medium text-danger">
            {LEAD_ERRORS[error]}
          </p>
        )}
      </div>
    </form>
  );
}
