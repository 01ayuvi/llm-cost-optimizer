// The results page: headline numbers, levers, next step, each workload, assumptions.
// calculator.tsx downloads this file only when it is needed, so keep it out of other imports.

import { useState, type Ref } from "react";
import { MODELS } from "@/lib/engine/models";
import type { WorkloadLine } from "@/lib/engine/types";
import { formatMoney, formatPayback } from "@/lib/format";
import type { LeadIntent } from "@/lib/leads/messages";
import { buildReport, migrationPayback, type Migration, type Report } from "@/lib/report";
import { parseNumber } from "@/lib/workload-form";
import { Assumptions } from "./assumptions";
import { NumberField } from "./fields";
import { LeadForm, type SavedLead } from "./lead-form";
import { LeverChart } from "./lever-chart";
import { LineCard } from "./line-card";
import { MeterlineOffer, PriceAlert, SaveReport } from "./offers";
import { Headline, Panel, RetirementBanner } from "./report-summary";

interface MigrationInputs {
  migrationHours: string;
  hourlyRate: string;
}

interface Props extends MigrationInputs {
  workload: WorkloadLine[];
  headingRef: Ref<HTMLHeadingElement>;
  onMigrationChange: (changes: Partial<MigrationInputs>) => void;
}

/** A form the visitor has sent, and the results it was sent for. */
interface SentForm extends SavedLead {
  intent: LeadIntent;
  resultsKey: string;
}

export function Results({
  workload,
  headingRef,
  migrationHours,
  hourlyRate,
  onMigrationChange,
}: Props) {
  const report = buildReport(workload, MODELS);
  const hours = parseNumber(migrationHours);
  const rate = parseNumber(hourlyRate);
  const hasSavings = report.monthlySavings >= 0.005;
  const migration =
    hasSavings && hours !== null && rate !== null
      ? migrationPayback(report.monthlySavings, hours, rate)
      : null;

  const resultsKey = JSON.stringify(workload);
  const [sentForms, setSentForms] = useState<SentForm[]>([]);
  // Editing the workload changes the results, so a link saved before that no longer fits.
  const sent = sentForms.filter((f) => f.resultsKey === resultsKey);
  const savedSlug = sent.at(-1)?.slug ?? null;
  const sentFor = (intent: LeadIntent) => sent.find((f) => f.intent === intent);
  const formFor = (intent: LeadIntent) => (
    <LeadForm
      intent={intent}
      workload={workload}
      savedSlug={savedSlug}
      onSaved={(saved) => setSentForms((all) => [...all, { ...saved, intent, resultsKey }])}
    />
  );

  return (
    <section aria-labelledby="results-heading" className="mt-12 space-y-4 sm:mt-16">
      <Headline report={report} headingRef={headingRef} migration={migration}>
        <a
          href="#save-report"
          className="mt-6 inline-flex h-12 items-center rounded-lg bg-white px-6 font-semibold text-deep hover:bg-lime"
        >
          {savedSlug ? "Share my report" : "Save my report"}
        </a>
      </Headline>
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

      {report.verdict === "big" && (
        <MeterlineOffer report={report} sent={sentFor("call")} form={formFor("call")} />
      )}
      {report.verdict !== "big" && report.verdict !== "normal" && (
        <PriceAlert sent={sentFor("alert")} form={formFor("alert")} />
      )}
      <SaveReport report={report} sent={sent.at(-1)} form={formFor("save")} />

      <h2 className="pt-8 text-2xl font-semibold tracking-tight">Workload by workload</h2>
      {report.lines.map((line, index) => (
        <LineCard key={index} report={line} number={index + 1} />
      ))}

      <Assumptions />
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
