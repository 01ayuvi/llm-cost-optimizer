// "Describe your workload" box. Sends the text to our server and hands back form lines.
// When anything goes wrong it shows a message, and the form below works as usual.

import { useState } from "react";
import {
  INTAKE_ERRORS,
  isIntakeErrorCode,
  MAX_DESCRIPTION_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  type IntakeErrorCode,
} from "@/lib/intake/messages";
import { formatCount } from "@/lib/format";
import { isFormLine, type FormLine } from "@/lib/workload-form";

/** Shown as a hint in the empty box, and filled in by the "Try the example" button. */
export const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

/** A little longer than the server's own time limits, so its message arrives first. */
const CLIENT_TIMEOUT_MS = 20_000;

async function requestLines(description: string): Promise<FormLine[] | IntakeErrorCode> {
  try {
    const response = await fetch("/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
      signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
    });
    const body = (await response.json()) as { lines?: unknown; error?: unknown };
    if (isIntakeErrorCode(body.error)) return body.error;
    const lines = Array.isArray(body.lines) ? body.lines.filter(isFormLine) : [];
    return lines.length > 0 ? lines : "failed";
  } catch {
    return "failed"; // offline, blocked, or not JSON
  }
}

export function IntakeBox({ onLines }: { onLines: (lines: FormLine[]) => void }) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<IntakeErrorCode | null>(null);
  const isTooLong = description.length > MAX_DESCRIPTION_LENGTH;

  /** Puts the example in the box as real text, so the user can read, edit and send it. */
  function fillExample() {
    setDescription(EXAMPLE);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isLoading) return;
    const text = description.trim();
    if (text.length < MIN_DESCRIPTION_LENGTH) return setError("too_short");
    if (text.length > MAX_DESCRIPTION_LENGTH) return setError("too_long");

    setError(null);
    setIsLoading(true);
    const result = await requestLines(text);
    setIsLoading(false);
    if (typeof result === "string") setError(result);
    else onLines(result);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-line bg-brand-soft p-5 sm:p-7"
    >
      <label htmlFor="description" className="text-lg font-semibold">
        Describe your workload in plain English
      </label>
      <p id="description-help" className="mt-1 max-w-3xl leading-relaxed text-muted">
        We fill in the form for you to check. Your text goes to Google Gemini, and Google may use
        it to improve its products, so leave out secrets and customer data.
      </p>
      <textarea
        id="description"
        rows={4}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={`For example: ${EXAMPLE}`}
        aria-describedby="description-help description-count"
        aria-invalid={isTooLong || undefined}
        className={`mt-3 block w-full resize-y rounded-lg border bg-surface p-3 text-base leading-relaxed placeholder:italic placeholder:text-hint ${isTooLong ? "border-danger" : "border-field"}`}
      />
      <div className="mt-3 flex flex-col gap-3 sm:flex-row-reverse sm:items-center sm:justify-between">
        <p
          id="description-count"
          className={`text-sm tabular-nums ${isTooLong ? "font-medium text-danger" : "text-muted"}`}
        >
          {formatCount(description.length)} / {formatCount(MAX_DESCRIPTION_LENGTH)} characters
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {/* aria-disabled, not disabled: a disabled button would drop keyboard focus. */}
          <button
            type="submit"
            aria-disabled={isLoading}
            className="h-12 cursor-pointer rounded-lg bg-deep px-7 font-semibold text-white hover:bg-brand aria-disabled:cursor-wait aria-disabled:opacity-75"
          >
            {isLoading ? "Reading your description…" : "Fill in the form"}
          </button>
          {/* type="button", so it only fills the box and never sends anything. */}
          <button
            type="button"
            onClick={fillExample}
            className="cursor-pointer py-2 text-sm font-medium text-brand underline underline-offset-2"
          >
            Try the example
          </button>
        </div>
      </div>
      {/* Always present, so screen readers announce a message when it appears. */}
      <div role="status">
        {error && (
          <p className="mt-4 rounded-lg bg-warn-soft p-3.5 font-medium leading-relaxed text-warn">
            {INTAKE_ERRORS[error]}
          </p>
        )}
      </div>
    </form>
  );
}
