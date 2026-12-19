"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  editLine,
  MAX_LINES,
  newLine,
  toWorkloadLine,
  validateLine,
  type FormLine,
} from "@/lib/workload-form";
import { updateForm, useFormState } from "./form-store";
import { IntakeBox } from "./intake-box";
import type { Results as ResultsComponent } from "./results";
import { WorkloadLineFields } from "./workload-line";

/**
 * The results, with the cost engine, chart, lead form and sharing. Nobody needs them on the
 * first screen, so they are a separate download. Calling this again reuses the first one.
 */
const loadResults = () => import("./results").then((module) => module.Results);

/** The first sign that someone is using the page, well before they ask for results. */
const FIRST_USE = ["pointerdown", "keydown", "focusin", "scroll"] as const;

function setLines(change: (lines: FormLine[]) => FormLine[]) {
  updateForm((form) => ({ ...form, lines: change(form.lines) }));
}

export function Calculator() {
  const form = useFormState();
  // False until the first click on "Show my savings". After that, results and
  // error messages update live as the user edits.
  const [submitted, setSubmitted] = useState(false);
  // Null until the results code has arrived.
  const [Results, setResults] = useState<typeof ResultsComponent | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // The lines the AI intake replaced, so the user can get them back.
  const [replaced, setReplaced] = useState<FormLine[] | null>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  // Fetch the results code early, so it is ready by the time the button is pressed.
  useEffect(() => {
    const stop = new AbortController();
    const preload = () => {
      stop.abort();
      loadResults().catch(() => {}); // handleSubmit tries again and tells the user
    };
    for (const name of FIRST_USE) {
      window.addEventListener(name, preload, { passive: true, signal: stop.signal });
    }
    return () => stop.abort();
  }, []);

  const errors = form.lines.map(validateLine);
  const workload = form.lines.map(toWorkloadLine).filter((line) => line !== null);
  const allValid = workload.length === form.lines.length;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    // flushSync makes React update the page right now, so the element we want
    // to move to already exists on the next line.
    flushSync(() => {
      setSubmitted(true);
      setLoadFailed(false);
    });
    if (allValid) {
      if (!Results) {
        try {
          const loaded = await loadResults();
          // The extra arrow: given a function, setState would call it instead of storing it.
          flushSync(() => setResults(() => loaded));
        } catch {
          setLoadFailed(true);
          return;
        }
      }
      resultsHeading.current?.focus({ preventScroll: true });
      resultsHeading.current?.scrollIntoView();
      return;
    }
    const firstBad = errors.findIndex((e) => Object.keys(e).length > 0);
    const field = Object.keys(errors[firstBad])[0];
    document.getElementById(`${form.lines[firstBad].id}-${field}`)?.focus();
  }

  /** Put the extracted lines in the form. Results stay hidden until the user has checked them. */
  function reviewLines(lines: FormLine[]) {
    flushSync(() => {
      setReplaced(form.lines);
      setSubmitted(false);
      setLines(() => lines);
    });
    reviewHeading.current?.focus({ preventScroll: true });
    reviewHeading.current?.scrollIntoView();
  }

  function undoIntake(previous: FormLine[]) {
    flushSync(() => {
      setReplaced(null);
      setSubmitted(false);
      setLines(() => previous);
    });
    document.getElementById("description")?.focus();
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
      <IntakeBox onLines={reviewLines} />

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="form-heading"
        className="mt-10"
      >
        <h2
          id="form-heading"
          ref={reviewHeading}
          tabIndex={-1}
          className="scroll-mt-8 text-2xl font-semibold tracking-tight outline-none"
        >
          {replaced ? "Check what we filled in" : "Or fill in the form yourself"}
        </h2>
        {replaced && (
          <p className="mt-2 max-w-3xl leading-relaxed text-muted">
            We found {form.lines.length} {form.lines.length === 1 ? "workload" : "workloads"}. Values
            marked <strong className="text-warn">inferred</strong> are our guesses, so check those
            first. Nothing is calculated until you say so.{" "}
            <button
              type="button"
              onClick={() => undoIntake(replaced)}
              className="cursor-pointer font-medium text-brand underline underline-offset-2"
            >
              Undo and bring back my old form
            </button>
          </p>
        )}
        <div className="mt-5 space-y-4">
          {form.lines.map((line, index) => (
            <WorkloadLineFields
              key={line.id}
              line={line}
              number={index + 1}
              errors={submitted ? errors[index] : {}}
              onChange={(changes) =>
                setLines((lines) =>
                  lines.map((l) => (l.id === line.id ? editLine(l, changes) : l)),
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
      {submitted && allValid && !Results && (
        <p role="status" className="mt-8 rounded-xl border border-line bg-surface p-4 font-medium">
          {loadFailed
            ? "We couldn't load your results. Check your connection and press the button again."
            : "Working out your savings…"}
        </p>
      )}
      {submitted && allValid && Results && (
        <Results
          workload={workload}
          headingRef={resultsHeading}
          migrationHours={form.migrationHours}
          hourlyRate={form.hourlyRate}
          onMigrationChange={(changes) => updateForm((f) => ({ ...f, ...changes }))}
        />
      )}
    </>
  );
}
