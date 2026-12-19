// A "waterfall" chart: starts at today's bill, removes each lever's saving in the
// order the engine applies it, and ends at the optimised bill. Plain HTML and CSS.

import type { LeverSavings } from "@/lib/engine/types";
import { formatMoney } from "@/lib/format";
import type { Report } from "@/lib/report";

const LEVERS: { key: keyof LeverSavings; name: string; explanation: string }[] = [
  {
    key: "downgrade",
    name: "Cheaper model",
    explanation: "Move the work to a cheaper model that still meets the quality you asked for.",
  },
  {
    key: "routing",
    name: "Routing",
    explanation: "Send the easy requests to a cheaper model and keep the hard ones where they are.",
  },
  {
    key: "caching",
    name: "Caching",
    explanation: "Stop paying full price for text you send every time, like your system prompt.",
  },
  {
    key: "batch",
    name: "Batch",
    explanation: "Get a discount on work that can wait up to 24 hours.",
  },
];

interface RowProps {
  name: string;
  explanation?: string;
  value: string;
  /** Where the bar starts and how long it is, as a share of today's bill (0 to 1). */
  start: number;
  length: number;
  isTotal?: boolean;
}

function Row({ name, explanation, value, start, length, isTotal }: RowProps) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium">{name}</p>
        <p className={`tabular-nums ${isTotal ? "font-semibold" : "font-medium"}`}>{value}</p>
      </div>
      {explanation && <p className="text-sm leading-snug text-muted">{explanation}</p>}
      {/* The numbers above say the same thing, so screen readers skip the bar. */}
      <div aria-hidden className="mt-1.5 h-4 rounded-sm bg-page">
        {length > 0 && (
          <div
            className={`h-full min-w-[3px] ${isTotal ? "rounded-r bg-bar-total" : "rounded-l bg-bar"}`}
            style={{ marginLeft: `min(${start * 100}%, 100% - 3px)`, width: `${length * 100}%` }}
          />
        )}
      </div>
    </li>
  );
}

export function LeverChart({ report }: { report: Report }) {
  const total = report.currentMonthlyCost;

  // Each bar starts where the bill stands once this lever and those before it are done.
  const steps = LEVERS.map((lever, index) => {
    const savedSoFar = LEVERS.slice(0, index + 1).reduce((sum, l) => sum + report.levers[l.key], 0);
    return {
      ...lever,
      saving: report.levers[lever.key],
      start: Math.max(0, (total - savedSoFar) / total),
    };
  });

  return (
    <>
      <p className="mt-1 text-sm text-muted">Dollars per month, in the order we apply them.</p>
      <ul className="mt-5 space-y-4">
        <Row name="Today" value={formatMoney(total)} start={0} length={1} isTotal />
        {steps.map(({ key, name, explanation, saving, start }) => (
          <Row
            key={key}
            name={name}
            explanation={explanation}
            value={saving >= 0.005 ? `−${formatMoney(saving)}` : "No saving"}
            start={start}
            length={saving >= 0.005 ? saving / total : 0}
          />
        ))}
        <Row
          name="After all changes"
          value={formatMoney(report.optimizedMonthlyCost)}
          start={0}
          length={report.optimizedMonthlyCost / total}
          isTotal
        />
      </ul>
    </>
  );
}
