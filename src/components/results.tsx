// The results page: headline numbers, levers, next step, each workload, assumptions.

import type { ReactNode, Ref } from "react";
import { METERLINE_DISCOUNT } from "@/lib/engine/calculate";
import { formatDate, formatMoney, formatPayback, formatPercent } from "@/lib/format";
import { migrationPayback, type Migration, type Report, type RetiringModel } from "@/lib/report";
import { parseNumber } from "@/lib/workload-form";
import { Assumptions } from "./assumptions";
import { NumberField } from "./fields";
import { LeverChart } from "./lever-chart";
import { LineCard } from "./line-card";

interface MigrationInputs {
  migrationHours: string;
  hourlyRate: string;
}

interface Props extends MigrationInputs {
  report: Report;
  headingRef: Ref<HTMLHeadingElement>;
  onMigrationChange: (changes: Partial<MigrationInputs>) => void;
}

export function Results({
  report,
  headingRef,
  migrationHours,
  hourlyRate,
  onMigrationChange,
}: Props) {
  const hours = parseNumber(migrationHours);
  const rate = parseNumber(hourlyRate);
  const hasSavings = report.monthlySavings >= 0.005;
  const migration =
    hasSavings && hours !== null && rate !== null
      ? migrationPayback(report.monthlySavings, hours, rate)
      : null;

  return (
    <section aria-labelledby="results-heading" className="mt-12 space-y-4 sm:mt-16">
      <Headline report={report} headingRef={headingRef} migration={migration} />
      {report.retiring.length > 0 && <RetirementBanner models={report.retiring} />}

      {hasSavings && (
        <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
          <Panel title="Where the savings come from">
            <LeverChart report={report} />
          </Panel>
          <Panel title="What it costs to switch">
            <div className="mt-4 grid grid-cols-2 gap-4">
              <NumberField
                id="migration-hours"
                label="Engineer hours"
                value={migrationHours}
                onChange={(v) => onMigrationChange({ migrationHours: v })}
                error={hours === null ? "Enter a number." : undefined}
              />
              <NumberField
                id="hourly-rate"
                label="Hourly rate ($)"
                value={hourlyRate}
                onChange={(v) => onMigrationChange({ hourlyRate: v })}
                error={rate === null ? "Enter a number." : undefined}
              />
            </div>
            <p className="mt-2 text-sm text-muted">
              Our starting guess, for all workloads together. Include testing time.
            </p>
            {migration && <PaybackTable report={report} migration={migration} />}
          </Panel>
        </div>
      )}

      {report.verdict === "big" && <MeterlineOffer report={report} />}
      {report.verdict !== "big" && report.verdict !== "normal" && <PriceAlert />}

      <h2 className="pt-8 text-2xl font-semibold tracking-tight">Workload by workload</h2>
      {report.lines.map((line, index) => (
        <LineCard key={index} report={line} number={index + 1} />
      ))}

      <Assumptions />
    </section>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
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
  headingRef: Ref<HTMLHeadingElement>;
  migration: Migration | null;
}

function Headline({ report, headingRef, migration }: HeadlineProps) {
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
    </div>
  );
}

/** "workload 1", "workloads 1 and 3" */
function listWorkloads(numbers: number[]): string {
  const list = new Intl.ListFormat("en").format(numbers.map(String));
  return `${numbers.length === 1 ? "workload" : "workloads"} ${list}`;
}

// Says "shuts down on", not "in 26 days", so it stays correct after the date too.
function RetirementBanner({ models }: { models: RetiringModel[] }) {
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

function PaybackTable({ report, migration }: { report: Report; migration: Migration }) {
  const { cost, firstYearNet, paybackMonths } = migration;
  return (
    <dl className="mt-5 space-y-2 border-t border-line pt-4 tabular-nums">
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Savings in year one</dt>
        <dd>{formatMoney(report.annualSavings)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Cost to switch</dt>
        <dd>{cost > 0 ? `−${formatMoney(cost)}` : formatMoney(0)}</dd>
      </div>
      <div className="flex justify-between gap-4 border-t border-line pt-2 font-semibold">
        <dt>You keep in year one</dt>
        <dd className={firstYearNet < 0 ? "text-danger" : undefined}>
          {formatMoney(firstYearNet).replace("-", "−")}
        </dd>
      </div>
      {paybackMonths !== null && (
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Pays for itself in</dt>
          <dd>{formatPayback(paybackMonths)}</dd>
        </div>
      )}
    </dl>
  );
}

function MeterlineOffer({ report }: { report: Report }) {
  const extra = `${formatMoney(report.meterlineMonthlySaving)} a month`;
  const discount = formatPercent(METERLINE_DISCOUNT);
  // The gateway picks models. It does not set up caching or batch, so we only lead with
  // it when choosing a cheaper model is where most of the saving comes from.
  const gatewayFits = report.gatewayMonthlySaving > report.monthlySavings / 2;
  return (
    <section className="grid gap-6 rounded-2xl bg-lime p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
      <div className="max-w-2xl space-y-2 leading-relaxed">
        <h3 className="text-balance text-2xl font-semibold tracking-tight">
          {gatewayFits
            ? "Get these savings without the migration work"
            : `Save another ${extra} with Meterline`}
        </h3>
        {gatewayFits && (
          <p>
            Meterline&apos;s routing gateway sends each request to the cheapest model that can
            handle it, so it does the switching and routing for you. That is where{" "}
            {formatMoney(report.gatewayMonthlySaving)} of your {formatMoney(report.monthlySavings)}{" "}
            monthly saving comes from. You would still connect your app to it and test the answers.
          </p>
        )}
        <p>
          {gatewayFits && <strong>An extra {discount} off. </strong>}
          Commit to a set amount of API usage and Meterline takes {discount} off list price. On
          your reduced bill, that is {extra} on top of the savings above.
        </p>
      </div>
      <button
        type="button"
        disabled
        className="h-12 cursor-not-allowed rounded-lg bg-deep px-6 font-semibold text-white"
      >
        Book a call (coming soon)
      </button>
    </section>
  );
}

// Placeholder: the inputs are disabled until the email backend exists, so nobody
// thinks they have signed up when they have not.
function PriceAlert() {
  return (
    <section className="rounded-2xl border border-line bg-brand-soft p-6 sm:p-8">
      <h3 className="text-xl font-semibold">Tell me when prices drop for my stack</h3>
      <p className="mt-1.5 max-w-2xl leading-relaxed text-muted">
        Prices change often. We will email you if a change makes switching worth it. Sign-up opens
        soon.
      </p>
      <div className="mt-4 flex max-w-lg flex-col gap-3 sm:flex-row">
        <label htmlFor="alert-email" className="sr-only">
          Email
        </label>
        <input
          id="alert-email"
          type="email"
          disabled
          placeholder="you@company.com"
          className="h-12 flex-1 rounded-lg border border-field bg-surface px-3 disabled:cursor-not-allowed"
        />
        <button
          type="button"
          disabled
          className="h-12 cursor-not-allowed rounded-lg bg-brand px-6 font-semibold text-white"
        >
          Coming soon
        </button>
      </div>
    </section>
  );
}
