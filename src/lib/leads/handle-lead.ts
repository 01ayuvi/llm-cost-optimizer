// The steps of one lead form submission. The database and email are passed in, so tests
// can run every path with no keys.

import { randomBytes } from "node:crypto";
import { MODELS } from "../engine/models";
import type { WorkloadLine } from "../engine/types";
import { buildReport, type Report } from "../report";
import { PRICES_CHECKED } from "../site";
import type { LeadErrorCode, LeadIntent } from "./messages";
import type { StoredResults } from "./public-report";
import { leadSchema } from "./schema";

export interface NewReport {
  slug: string;
  workload: WorkloadLine[];
  results: StoredResults;
}

export interface NewLead {
  report_id: string;
  email: string;
  company: string | null;
  role: string | null;
  spend_band: string | null;
  call_requested: boolean;
  price_alert: boolean;
}

export interface LeadDeps {
  /** Counts this request; false when the visitor is over the limit. */
  checkRateLimit: () => Promise<boolean>;
  /** Looks up a saved report. Returns null when there is none with this slug. */
  findReport: (slug: string) => Promise<{ id: string; workload: WorkloadLine[] } | null>;
  /** Returns the new report's id. */
  saveReport: (report: NewReport) => Promise<string>;
  saveLead: (lead: NewLead) => Promise<void>;
  sendReportEmail: (
    to: string,
    slug: string,
    report: Report,
    intent: LeadIntent,
  ) => Promise<void>;
  logError: (message: string) => void;
}

export type LeadResult =
  | { ok: true; slug: string; emailSent: boolean }
  | { ok: false; error: LeadErrorCode };

const describe = (error: unknown) => (error instanceof Error ? error.message : "unknown error");

export async function handleLead(input: unknown, deps: LeadDeps): Promise<LeadResult> {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { intent, email, company, role, spendBand, workload } = parsed.data;

  // Worked out here, never taken from the browser. Otherwise anyone could publish a
  // report on our site with made-up savings.
  const report = buildReport(workload, MODELS);
  let slug: string;
  try {
    if (!(await deps.checkRateLimit())) return { ok: false, error: "rate_limited" };

    const existing = parsed.data.slug ? await deps.findReport(parsed.data.slug) : null;
    let reportId: string;
    if (existing && isSameWorkload(existing.workload, workload)) {
      slug = parsed.data.slug!;
      reportId = existing.id;
    } else {
      slug = randomBytes(12).toString("base64url");
      const results = { pricesChecked: PRICES_CHECKED, report };
      reportId = await deps.saveReport({ slug, workload, results });
    }

    await deps.saveLead({
      report_id: reportId,
      email,
      company,
      role,
      spend_band: spendBand,
      call_requested: intent === "call",
      price_alert: intent === "alert",
    });
  } catch (error) {
    deps.logError(`Saving a lead failed: ${describe(error)}`);
    return { ok: false, error: "failed" };
  }

  // The lead is safe by now. If the email fails, the visitor still gets the link on screen.
  try {
    await deps.sendReportEmail(email, slug, report, intent);
    return { ok: true, slug, emailSent: true };
  } catch (error) {
    deps.logError(`Report email failed: ${describe(error)}`);
    return { ok: true, slug, emailSent: false };
  }
}

/** Compares field by field, because the database does not keep the order of the fields. */
function isSameWorkload(a: WorkloadLine[], b: WorkloadLine[]): boolean {
  return (
    a.length === b.length &&
    a.every((line, i) =>
      (Object.keys(b[i]) as (keyof WorkloadLine)[]).every((key) => line[key] === b[i][key]),
    )
  );
}
