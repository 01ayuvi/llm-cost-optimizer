// Results for one workload: what to change, why, the risks, and the top options.

import type { ReactNode } from "react";
import { ROUTING_SHARE } from "@/lib/engine/calculate";
import { formatCount, formatMoney, formatPercent } from "@/lib/format";
import { modelName, QUALITY_LABELS, TASK_LABELS, TIER_LABELS } from "@/lib/labels";
import type { LineReport, OptionReport } from "@/lib/report";

type Tone = "neutral" | "warn" | "danger" | "brand";

const TONES: Record<Tone, string> = {
  neutral: "bg-page text-ink",
  brand: "bg-brand-soft text-brand",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
};

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded-md px-2 py-1 text-sm font-medium leading-tight ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

const RISK_TONE = {
  "Lower risk": "brand",
  "Medium risk": "warn",
  "Higher risk": "danger",
} as const;

/** The changes to make, as short instructions. */
function listActions({ line, result }: LineReport): string[] {
  const actions: string[] = [];
  if (result.recommendedModelId !== result.currentModelId) {
    actions.push(`Switch to ${modelName(result.recommendedModelId)}`);
  }
  if (result.routedModelId) {
    actions.push(
      `Send the easiest ${formatPercent(ROUTING_SHARE)} of requests to ${modelName(result.routedModelId)}`,
    );
  }
  if (result.savings.caching >= 0.005) {
    actions.push(
      `Turn on caching for the input that repeats every time (${formatPercent(line.repeatedPrefixShare)} of it)`,
    );
  }
  if (result.savings.batch >= 0.005) {
    actions.push(
      `Send requests that can wait up to 24 hours (${formatPercent(line.deferrableShare)} of them) through the batch API`,
    );
  }
  return actions;
}

export function LineCard({ report, number }: { report: LineReport; number: number }) {
  const { line, result, newProviders, switchRisk, routingNote, thinEvidence } = report;
  const actions = listActions(report);
  const hasSavings = result.totalSavings >= 0.005;
  const movesTraffic = switchRisk !== null || routingNote !== null;

  return (
    <article className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-lg font-semibold">
          Workload {number}: {TASK_LABELS[line.taskType]}
        </h3>
        <p className="text-sm text-muted">
          {formatCount(line.requestsPerMonth)} requests a month ·{" "}
          {QUALITY_LABELS[line.qualityRequirement]} · {formatPercent(line.repeatedPrefixShare)} of
          input repeats · {formatPercent(line.deferrableShare)} can wait
        </p>
      </header>

      {report.currentModelWarning && (
        <p className="mt-4 rounded-xl bg-danger-soft p-4 leading-relaxed text-danger">
          <strong>Your current model may be too weak.</strong> {report.currentModelWarning}
        </p>
      )}

      <dl className="mt-5 grid gap-5 rounded-xl bg-page p-5 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-muted">Today</dt>
          <dd>
            <span className="block font-medium">{modelName(result.currentModelId)}</span>
            <span className="text-xl font-semibold">{formatMoney(result.currentMonthlyCost)}</span>
            <span className="text-muted">/month</span>
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">
            {report.staysBelowNeed ? "No cheaper match" : "Recommended"}
          </dt>
          <dd>
            <span className="block font-medium">
              {modelName(result.recommendedModelId)}
              {result.routedModelId && ` + ${modelName(result.routedModelId)}`}
            </span>
            <span className="text-xl font-semibold">
              {formatMoney(result.optimizedMonthlyCost)}
            </span>
            <span className="text-muted">/month</span>
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">You save</dt>
          <dd>
            <span className="block font-medium">
              {hasSavings
                ? `${formatPercent(result.totalSavings / result.currentMonthlyCost)} less`
                : "Nothing to change"}
            </span>
            <span className={`text-xl font-semibold ${hasSavings ? "text-brand" : ""}`}>
              {formatMoney(result.totalSavings)}
            </span>
            <span className="text-muted">/month</span>
          </dd>
        </div>
      </dl>

      <p className="mt-5 max-w-3xl leading-relaxed">{report.reason}</p>

      {actions.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 marker:text-brand">
          {actions.map((action) => (
            <li key={action}>{action}</li>
          ))}
        </ul>
      )}

      {movesTraffic && (
        <div className="mt-5 rounded-xl border border-line p-4 sm:p-5">
          <h4 className="font-semibold">Before you switch</h4>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {switchRisk && <Badge tone={RISK_TONE[switchRisk.level]}>{switchRisk.level}</Badge>}
            {newProviders.length === 1 && (
              <Badge tone="neutral">Needs a second provider ({newProviders[0]})</Badge>
            )}
            {newProviders.length > 1 && (
              <Badge tone="neutral">Needs more providers ({newProviders.join(", ")})</Badge>
            )}
            {thinEvidence.length > 0 && (
              <Badge tone="warn">
                Thin evidence, test this first ({thinEvidence.join(", ")})
              </Badge>
            )}
          </div>
          <div className="mt-3 max-w-3xl space-y-1.5 leading-relaxed">
            {switchRisk && <p>{switchRisk.note}</p>}
            {routingNote && <p>{routingNote}</p>}
            <p className="font-medium">
              Test on your own data before switching: accuracy, speed, output format and your
              longest inputs.
            </p>
          </div>
        </div>
      )}

      <OptionsTable options={report.options} />
    </article>
  );
}

function OptionsTable({ options }: { options: OptionReport[] }) {
  return (
    <div className="mt-7">
      <h4 className="font-semibold">Top {options.length} models for this workload</h4>
      <p className="mt-0.5 text-sm text-muted">
        The cheapest that meet your quality need. Cost covers all requests on that model, with
        caching and batch. Prices are per 1M tokens.
      </p>
      {/* On phones each row becomes a stacked block, so nothing scrolls sideways. */}
      <table className="mt-3 block w-full text-left md:table">
        <thead className="sr-only md:not-sr-only md:table-header-group">
          <tr className="border-b border-line text-sm text-muted">
            <th scope="col" className="py-2 pr-4 font-medium">Model</th>
            <th scope="col" className="whitespace-nowrap py-2 pr-6 font-medium">Cost a month</th>
            <th scope="col" className="whitespace-nowrap py-2 pr-6 font-medium">Quality tier</th>
            <th scope="col" className="py-2 font-medium">Trade-off</th>
          </tr>
        </thead>
        <tbody className="block md:table-row-group">
          {options.map((option) => (
            <tr
              key={option.modelId}
              className="block border-b border-line py-3.5 last:border-0 md:table-row md:py-0"
            >
              <th scope="row" className="block pr-4 font-medium md:table-cell md:py-3 md:align-top">
                {option.name}
                {option.isRecommended && (
                  <span className="ml-2 whitespace-nowrap rounded bg-brand px-1.5 py-0.5 text-xs font-semibold text-white">
                    {option.isCurrent ? "Keep" : "Our pick"}
                  </span>
                )}
                <span className="block text-sm font-normal text-muted">
                  {option.provider} ·{" "}
                  <span className="whitespace-nowrap">
                    {formatMoney(option.inputPrice)} in, {formatMoney(option.outputPrice)} out
                  </span>
                </span>
              </th>
              <td className="mr-4 inline-block py-1 font-semibold tabular-nums md:mr-0 md:table-cell md:py-3 md:pr-4 md:align-top">
                {formatMoney(option.monthlyCost)}
                <span className="font-normal text-muted md:hidden">/month</span>
              </td>
              <td className="inline-block whitespace-nowrap py-1 md:table-cell md:py-3 md:pr-6 md:align-top">
                {TIER_LABELS[option.tier]}
                <span className="text-muted md:hidden"> tier</span>
              </td>
              <td className="block leading-snug md:table-cell md:py-3 md:align-top">
                {option.tradeOff}
                {option.thinEvidence && (
                  <span className="mt-1.5 block">
                    <Badge tone="warn">Thin evidence, test this first</Badge>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
