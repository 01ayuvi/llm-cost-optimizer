// Form controls. Each one has a real <label>, and links its help and error text
// to the input with aria-describedby so screen readers read them out too.

import type { ReactNode } from "react";

const CONTROL =
  "mt-1.5 h-11 w-full rounded-lg border bg-surface px-3 text-base text-ink disabled:opacity-60";

interface FieldProps {
  id: string;
  label: string;
  help?: string;
  /** Set when the AI intake guessed this value. */
  inferred?: boolean;
}

/** Sits inside the <label>, so screen readers say "inferred" with the field's name. */
function InferredBadge() {
  return (
    <span className="ml-2 rounded bg-warn-soft px-1.5 py-0.5 text-xs font-semibold text-warn">
      inferred
    </span>
  );
}

function Help({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 text-sm leading-snug text-muted">
      {children}
    </p>
  );
}

interface NumberFieldProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function NumberField({ id, label, help, inferred, value, onChange, error }: NumberFieldProps) {
  const describedBy = [error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {inferred && <InferredBadge />}
      </label>
      {/* type="text" + inputMode keeps "40,000" valid and still opens a number keypad on phones. */}
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`${CONTROL} tabular-nums ${error ? "border-danger" : "border-field"}`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      {help && <Help id={`${id}-help`}>{help}</Help>}
    </div>
  );
}

interface SelectFieldProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

export function SelectField({ id, label, help, inferred, value, onChange, children }: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {inferred && <InferredBadge />}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={help ? `${id}-help` : undefined}
        className={`${CONTROL} border-field`}
      >
        {children}
      </select>
      {help && <Help id={`${id}-help`}>{help}</Help>}
    </div>
  );
}

interface PercentFieldProps extends FieldProps {
  value: number;
  onChange: (value: number) => void;
}

export function PercentField({ id, label, help, inferred, value, onChange }: PercentFieldProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
          {inferred && <InferredBadge />}
        </label>
        <output htmlFor={id} className="font-semibold tabular-nums">
          {value}%
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        // After a drag, let go of the slider. If it kept focus, pressing the down arrow to
        // scroll the page would quietly lower the value. Tab + arrow keys still work.
        onPointerUp={(e) => e.currentTarget.blur()}
        aria-valuetext={`${value}%`}
        aria-describedby={help ? `${id}-help` : undefined}
        className="mt-2 h-6 w-full cursor-pointer"
      />
      {help && <Help id={`${id}-help`}>{help}</Help>}
    </div>
  );
}
