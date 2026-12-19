// POST /api/leads: saves the report and the lead, then emails the link.

import { buildEmail, sendEmail } from "@/lib/leads/email";
import { handleLead } from "@/lib/leads/handle-lead";
import type { LeadErrorCode } from "@/lib/leads/messages";
import { checkRateLimit } from "@/lib/server/limits";
import { readJson } from "@/lib/server/read-json";
import { findReport, saveLead, saveReport } from "@/lib/server/reports";
import { reportUrl } from "@/lib/site";

const STATUS: Record<LeadErrorCode, number> = { invalid: 400, rate_limited: 429, failed: 503 };

export async function POST(request: Request) {
  const result = await handleLead(await readJson(request), {
    checkRateLimit: () => checkRateLimit(request.headers, "leads"),
    findReport,
    saveReport,
    saveLead,
    sendReportEmail: (to, slug, report, intent) =>
      sendEmail(buildEmail(to, reportUrl(slug), report, intent)),
    logError: (message) => console.error(message),
  });
  return result.ok
    ? Response.json({ slug: result.slug, emailSent: result.emailSent })
    : Response.json({ error: result.error }, { status: STATUS[result.error] });
}
