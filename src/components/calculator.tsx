"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { MODELS } from "@/lib/engine/models";
import { buildReport } from "@/lib/report";
import {
  MAX_LINES,
  newLine,
  toWorkloadLine,
  validateLine,
  type FormLine,
} from "@/lib/workload-form";
import { updateForm, useFormState } from "./form-store";
import { Results } from "./results";
import { WorkloadLineFields } from "./workload-line";

function setLines(change: (lines: FormLine[]) => FormLine[]) {
  updateForm((form) => ({ ...form, lines: change(form.lines) }));
}

export function Calculator() {
  const form = useFormState();
  // False until the first click on "Show my savings". After that, results and
  // error messages update live as the user edits.
  const [submitted, setSubmitted] = useState(false);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  const errors = form.lines.map(validateLine);
  const workload = form.lines.map(toWorkloadLine).filter((line) => line !== null);
  const allValid = workload.length === form.lines.length;
  const report = submitted && allValid ? buildReport(workload, MODELS) : null;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    // flushSync makes React update the page right now, so the element we want
    // to move to already exists on the next line.
    flushSync(() => setSubmitted(true));
    if (allValid) {
      resultsHeading.current?.focus({ preventScroll: true });
      resultsHeading.current?.scrollIntoView();
      return;
    }
    const firstBad = errors.findIndex((e) => Object.keys(e).length > 0);
    const field = Object.keys(errors[firstBad])[0];
    document.getElementById(`${form.lines[firstBad].id}-${field}`)?.focus();
  }

  function addLine() {
    const added = newLine(form.lines);
    flushSync(() => setLines((lines) => [...lines, added]));
    document.getElementById(`${added.id}-provider`)?.focus();
  }

  function removeLine(id: string) {
    setLines((lines) => lines.filter((l) => l.id !== id));
    // The button that had focus is gone, so put keyboard users somewhere useful.
    addButton.current?.focus();
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate aria-labelledby="form-heading">
        <h2 id="form-heading" className="sr-only">
          Your workloads
        </h2>
        <div className="space-y-4">
          {form.lines.map((line, index) => (
            <WorkloadLineFields
              key={line.id}
              line={line}
              number={index + 1}
              errors={submitted ? errors[index] : {}}
              onChange={(changes) =>
                setLines((lines) =>
                  lines.map((l) => (l.id === line.id ? { ...l, ...changes } : l)),
                )
              }
              onRemove={form.lines.length > 1 ? () => removeLine(line.id) : undefined}
            />
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            className="h-12 cursor-pointer rounded-lg bg-brand px-7 font-semibold text-white hover:bg-deep"
          >
            Show my savings
          </button>
          <button
            ref={addButton}
            type="button"
            onClick={addLine}
            disabled={form.lines.length >= MAX_LINES}
            className="h-12 cursor-pointer rounded-lg border border-field bg-surface px-6 font-medium hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-60"
          >
            Add another workload
          </button>
        </div>
      </form>

      {submitted && !allValid && (
        <p role="status" className="mt-8 rounded-xl bg-danger-soft p-4 font-medium text-danger">
          Fix the highlighted fields to see your results.
        </p>
      )}
      {report && (
        <Results
          report={report}
          headingRef={resultsHeading}
          migrationHours={form.migrationHours}
          hourlyRate={form.hourlyRate}
          onMigrationChange={(changes) => updateForm((f) => ({ ...f, ...changes }))}
        />
      )}
    </>
  );
}
