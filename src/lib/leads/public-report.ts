// What a saved report looks like, and the only version of it the public page gets.

import type { WorkloadLine } from "../engine/types";
import type { Report } from "../report";
import { formatMoney, formatPercent } from "../format";

/** The "results" column. A snapshot, so a shared link keeps its numbers when prices change. */
export interface StoredResults {
  pricesChecked: string;
  report: Report;
}

export interface ReportRow {
  workload: WorkloadLine[];
  results: StoredResults;
  created_at: string;
}

export interface PublicReport {
  savedAt: string;
  pricesChecked: string;
  report: Report;
}

/**
 * Copies named fields only. Anything else on the row (an email or company, if someone
 * ever adds or joins one) is left behind, instead of having to be remembered and removed.
 */
export function toPublicReport(row: ReportRow): PublicReport {
  const { report, pricesChecked } = row.results;
  return {
    savedAt: row.created_at,
    pricesChecked,
    report: {
      currentMonthlyCost: report.currentMonthlyCost,
      optimizedMonthlyCost: report.optimizedMonthlyCost,
      monthlySavings: report.monthlySavings,
      annualSavings: report.annualSavings,
      levers: report.levers,
      meterlineMonthlySaving: report.meterlineMonthlySaving,
      gatewayMonthlySaving: report.gatewayMonthlySaving,
      verdict: report.verdict,
      retiring: report.retiring,
      lines: report.lines,
    },
  };
}

/** One line for link previews, posts and the email subject. */
export function headline(report: Report): string {
  if (report.verdict === "too_weak") return "An LLM setup that may need a stronger model";
  if (report.monthlySavings < 0.005) return "An LLM bill with nothing left to cut";
  const cut = formatPercent(report.monthlySavings / report.currentMonthlyCost);
  return `${formatMoney(report.annualSavings)} a year could come off this LLM bill (${cut})`;
}
