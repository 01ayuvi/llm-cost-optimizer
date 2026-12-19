// The top of a report: headline numbers and the shutdown banner. Used on the results
// page and on the public /r/[slug] page.

import type { ReactNode, Ref } from "react";
import { formatDate, formatMoney, formatPayback, formatPercent } from "@/lib/format";
import type { Migration, Report, RetiringModel } from "@/lib/report";

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <h3 className="text-lg font-semibold">{title}</h3>
      {children}
    </section>
  );
}

const HEADINGS: Record<Report["verdict"], string> = {
  big: "Your bill could be much smaller",
  normal: "There is a saving here",
  small: "There is a saving, but it is small",
  efficient: "Your setup is already efficient",
  too_weak: "No savings here, but check your quality",
};

/** The plain-words summary under the big number. */
function summarise(report: Report, migration: Migration | null): string {
  const { verdict, monthlySavings, currentMonthlyCost } = report;
  if (verdict === "too_weak") {
    return "At least one of your models is rated below the quality you asked for. Moving up would cost more, so we can't promise a saving. See the options below.";
  }
  if (monthlySavings < 0.005) {
    const noSaving =
      "We found no change that would lower your bill and still meet the quality you asked for.";
    return report.retiring.length > 0
      ? `${noSaving} But a model you use is being shut down, so you will need to move.`
      : `${noSaving} Keep what you have.`;
  }
  const monthly = `${formatMoney(monthlySavings)} a month`;
  if (verdict === "efficient") {
    return `The most we could find is ${monthly}, about ${formatPercent(monthlySavings / currentMonthlyCost)} of your bill. It may not be worth the engineering time.`;
  }
  if (verdict === "small") {
    return `The most we could find is ${monthly}. It is probably not worth the engineering time.`;
  }
  const base = `That is ${monthly}, or ${formatPercent(monthlySavings / currentMonthlyCost)} of your bill.`;
  if (!migration || migration.paybackMonths === null) return base;
  if (migration.firstYearNet <= 0) {
    return `${base} But switching would cost more than you save in the first year.`;
  }
  return `${base} Switching pays for itself in about ${formatPayback(migration.paybackMonths)}.`;
}

interface HeadlineProps {
  report: Report;
  headingRef?: Ref<HTMLHeadingElement>;
  /** Left out on the public page, which does not show the owner's hourly rate. */
  migration?: Migration | null;
  children?: ReactNode;
}

export function Headline({ report, headingRef, migration = null, children }: HeadlineProps) {
  // Only celebrate a saving that is worth having.
  const worthIt = report.verdict === "big" || report.verdict === "normal";
  const movesTraffic = report.lines.some((l) => l.switchRisk || l.routingNote);
  return (
    <div className="rounded-3xl bg-deep p-6 text-white sm:p-10">
      <h2
        id="results-heading"
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-16 text-xl font-semibold outline-none sm:text-2xl"
      >
        {HEADINGS[report.verdict]}
      </h2>
      <div className="mt-8 grid gap-8 md:grid-cols-[1.5fr_1fr] md:items-end">
        <div>
          <p className="text-deep-muted">Annual savings</p>
          <p
            className={`mt-1 break-words font-semibold leading-none tracking-tight ${
              worthIt ? "text-6xl text-lime sm:text-8xl" : "text-5xl sm:text-6xl"
            }`}
          >
            {formatMoney(report.annualSavings)}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-6 md:grid-cols-1 md:gap-5">
          <div>
            <dt className="text-sm text-deep-muted">You spend today</dt>
            <dd className="mt-0.5 text-2xl font-semibold sm:text-3xl">
              {formatMoney(report.currentMonthlyCost)}
              <span className="text-base font-normal text-deep-muted">/month</span>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-deep-muted">You could spend</dt>
            <dd className="mt-0.5 text-2xl font-semibold sm:text-3xl">
              {formatMoney(report.optimizedMonthlyCost)}
              <span className="text-base font-normal text-deep-muted">/month</span>
            </dd>
          </div>
        </dl>
      </div>
      <p className="mt-8 max-w-2xl border-t border-white/15 pt-5 leading-relaxed">
        {summarise(report, migration)}
      </p>
      {movesTraffic && (
        <p className="mt-3 text-sm text-deep-muted">
          Based on list prices. Test before you switch; see the risks for each workload below.
        </p>
      )}
      {children}
    </div>
  );
}

/** "workload 1", "workloads 1 and 3" */
function listWorkloads(numbers: number[]): string {
  const list = new Intl.ListFormat("en").format(numbers.map(String));
  return `${numbers.length === 1 ? "workload" : "workloads"} ${list}`;
}

// Says "shuts down on", not "in 26 days", so it stays correct after the date too.
export function RetirementBanner({ models }: { models: RetiringModel[] }) {
  return (
    <section className="rounded-2xl border border-warn bg-warn-soft p-5 sm:p-7">
      <h3 className="text-lg font-semibold text-warn">
        {models.length === 1
          ? "A model you use today is being shut down"
          : "Some models you use today are being shut down"}
      </h3>
      <ul className="mt-2 space-y-3">
        {models.map((model) => (
          <li key={model.name} className="max-w-3xl leading-relaxed">
            <strong>
              {model.name}:{" "}
              <time dateTime={model.date}>{formatDate(model.date)}</time>
              {model.isEarliest && " at the earliest"}
            </strong>
            . Once {model.provider} shuts it down, requests to it fail. This affects{" "}
            {listWorkloads(model.workloads)}.{" "}
            {model.withoutSwitch.length > 0 &&
              `We found no cheaper replacement for ${listWorkloads(model.withoutSwitch)}, so plan for a higher bill there. `}
            <a
              href={model.sourceUrl}
              className="font-medium text-brand underline underline-offset-2"
            >
              See {model.provider}&apos;s deprecation page
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
