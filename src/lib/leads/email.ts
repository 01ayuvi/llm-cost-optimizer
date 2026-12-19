// The email with the report link, sent through Resend. Server only: it reads RESEND_API_KEY.

import { formatMoney } from "../format";
import type { Report } from "../report";
import { APP_NAME } from "../site";
import type { LeadIntent } from "./messages";

const ENDPOINT = "https://api.resend.com/emails";

/** Resend's test sender. It only delivers to the Resend account's own address. */
const TEST_SENDER = `${APP_NAME} <onboarding@resend.dev>`;

const NEXT_STEP: Record<LeadIntent, string> = {
  save: "The link is public, so you can share it. It never shows your email or company.",
  call: "You asked to talk to Meterline. We will email you to set up a call.",
  alert: "You asked to hear when prices drop for the models you use. We will email you if they do.",
};

/**
 * Contains nothing the visitor typed. Anyone can enter anyone's address in the form, so
 * otherwise strangers could use it to send their own words to people from our address.
 */
export function buildEmail(to: string, url: string, report: Report, intent: LeadIntent) {
  const summary =
    report.monthlySavings < 0.005
      ? "We found no change that would lower your bill."
      : `You spend about ${formatMoney(report.currentMonthlyCost)} a month. It could be ${formatMoney(report.optimizedMonthlyCost)}, which saves ${formatMoney(report.annualSavings)} a year at list prices.`;
  const ignore = "If you did not ask for this, you can ignore this email.";
  const paragraph = (html: string) => `<p style="margin:0 0 16px">${html}</p>`;
  return {
    from: process.env.RESEND_FROM || TEST_SENDER,
    to: [to],
    subject: `Your ${APP_NAME} report`,
    text: [summary, `See your report: ${url}`, NEXT_STEP[intent], ignore].join("\n\n"),
    html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#10231d;max-width:520px">
${paragraph(summary)}
${paragraph(`<a href="${url}" style="display:inline-block;background:#0b6e4f;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">See your report</a>`)}
${paragraph(NEXT_STEP[intent])}
<p style="margin:0;color:#4b5d56;font-size:14px">${ignore}</p>
</div>`,
  };
}

/** Throws if Resend does not accept the email. */
export async function sendEmail(email: ReturnType<typeof buildEmail>): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(email),
    signal: AbortSignal.timeout(8000),
  });
  // Status only: Resend's message can contain an email address, and this is logged.
  if (!response.ok) throw new Error(`Resend answered with status ${response.status}`);
}
