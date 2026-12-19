// No test here calls a real API: the database and the email are fakes.

import { afterEach, describe, expect, it, vi } from "vitest";
import { MODELS } from "../engine/models";
import { buildReport } from "../report";
import { buildEmail, sendEmail } from "./email";
import { handleLead, type LeadDeps } from "./handle-lead";
import { headline, toPublicReport, type ReportRow } from "./public-report";
import { leadSchema, SLUG_PATTERN } from "./schema";

const LINE = {
  modelId: "gpt-5.5",
  requestsPerMonth: 40_000,
  avgInputTokens: 3000,
  avgOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.7,
  deferrableShare: 0,
} as const;

const FORM = {
  intent: "save",
  email: "Ada@Example.com ",
  company: "Secret Corp",
  role: "CTO",
  spendBand: "Under $500",
  workload: [LINE],
  fax: "",
};

const REPORT = buildReport([LINE], MODELS);

describe("public report", () => {
  it("strips email, company and anything else that is not part of the report", () => {
    const row = {
      workload: [LINE],
      created_at: "2026-12-20T10:00:00Z",
      email: "ada@example.com",
      company: "Secret Corp",
      leads: [{ email: "ada@example.com", company: "Secret Corp", role: "CTO" }],
      results: {
        pricesChecked: "18 December 2026",
        email: "ada@example.com",
        report: { ...REPORT, company: "Secret Corp", email: "ada@example.com" },
      },
    } as ReportRow;

    const result = toPublicReport(row);
    expect(JSON.stringify(result)).not.toMatch(/ada@|secret corp|cto|email|company/i);
    // The parts people should see are all still there.
    expect(result.report).toEqual(REPORT);
    expect(result.report.lines[0].line).toEqual(LINE);
  });

  it("describes the saving in one line", () => {
    expect(headline(REPORT)).toMatch(/^\$[\d,]+ a year could come off this LLM bill \(\d+%\)$/);
    const cheap = buildReport([{ ...LINE, modelId: "gpt-6-luna", repeatedPrefixShare: 0 }], MODELS);
    expect(headline(cheap)).toBe("An LLM bill with nothing left to cut");
  });
});

describe("lead form validation", () => {
  it("accepts a good form, tidies the text, and needs only an email", () => {
    expect(leadSchema.parse(FORM)).toMatchObject({ email: "ada@example.com", role: "CTO" });
    const minimal = leadSchema.parse({ intent: "call", email: "a@b.co", workload: [LINE] });
    expect(minimal).toMatchObject({ company: null, role: null, spendBand: null });
    expect(leadSchema.parse({ ...FORM, company: "   " }).company).toBeNull();
  });

  it("rejects bad input", () => {
    const bad: [string, unknown][] = [
      ["no email", { ...FORM, email: undefined }],
      ["empty email", { ...FORM, email: "" }],
      ["broken email", { ...FORM, email: "ada@" }],
      ["two emails", { ...FORM, email: "a@b.co, c@d.co" }],
      ["line break in email", { ...FORM, email: "a@b.co\nBcc: c@d.co" }],
      ["long email", { ...FORM, email: `${"a".repeat(250)}@b.co` }],
      ["long company", { ...FORM, company: "x".repeat(101) }],
      ["long role", { ...FORM, role: "x".repeat(101) }],
      ["unknown spend band", { ...FORM, spendBand: "loads" }],
      ["unknown intent", { ...FORM, intent: "admin" }],
      ["honeypot filled in", { ...FORM, fax: "555-0100" }],
      ["no workload", { ...FORM, workload: [] }],
      ["too many workloads", { ...FORM, workload: Array(11).fill(LINE) }],
      ["unknown model", { ...FORM, workload: [{ ...LINE, modelId: "gpt-99" }] }],
      ["share over 1", { ...FORM, workload: [{ ...LINE, deferrableShare: 2 }] }],
      ["made-up results", { ...FORM, results: { annualSavings: 9e9 } }],
      ["text in a workload", { ...FORM, workload: [{ ...LINE, note: "Buy now" }] }],
      ["bad slug", { ...FORM, slug: "../admin" }],
      ["not an object", "hello"],
      ["nothing", null],
    ];
    for (const [name, input] of bad) {
      expect(leadSchema.safeParse(input).success, name).toBe(false);
    }
  });
});

function fakeDeps(overrides: Partial<LeadDeps> = {}) {
  return {
    checkRateLimit: vi.fn(async () => true),
    findReport: vi.fn(async () => null),
    saveReport: vi.fn(async () => "report-id"),
    saveLead: vi.fn(async () => {}),
    sendReportEmail: vi.fn(async () => {}),
    logError: vi.fn(),
    ...overrides,
  };
}
const fails = (message: string) =>
  vi.fn(async () => {
    throw new Error(message);
  });

describe("handleLead", () => {
  it("saves the report without personal details, then the lead linked to it", async () => {
    const saveReport = vi.fn<LeadDeps["saveReport"]>(async () => "report-id");
    const deps = fakeDeps({ saveReport });
    const result = await handleLead(FORM, deps);
    expect(result).toEqual({
      ok: true,
      slug: expect.stringMatching(SLUG_PATTERN),
      emailSent: true,
    });

    expect(saveReport).toHaveBeenCalledWith(
      expect.objectContaining({ results: expect.objectContaining({ report: REPORT }) }),
    );
    expect(JSON.stringify(saveReport.mock.calls)).not.toMatch(/ada@|secret corp/i);
    expect(deps.saveLead).toHaveBeenCalledWith({
      report_id: "report-id",
      email: "ada@example.com",
      company: "Secret Corp",
      role: "CTO",
      spend_band: "Under $500",
      call_requested: false,
      price_alert: false,
    });
  });

  it("flags call requests and price alerts", async () => {
    for (const [intent, flags] of [
      ["call", { call_requested: true, price_alert: false }],
      ["alert", { call_requested: false, price_alert: true }],
    ] as const) {
      const deps = fakeDeps();
      await handleLead({ ...FORM, intent }, deps);
      expect(deps.saveLead).toHaveBeenCalledWith(expect.objectContaining(flags));
    }
  });

  it("reuses a saved report only when the workload is the same", async () => {
    const slug = "abcdefghijklmnop";
    const findReport = vi.fn(async () => ({ id: "old-id", workload: [{ ...LINE }] }));
    const same = fakeDeps({ findReport });
    expect(await handleLead({ ...FORM, slug }, same)).toMatchObject({ slug });
    expect(same.saveReport).not.toHaveBeenCalled();

    const changed = fakeDeps({ findReport });
    const workload = [{ ...LINE, requestsPerMonth: 1 }];
    const result = await handleLead({ ...FORM, slug, workload }, changed);
    expect(result).toMatchObject({ ok: true });
    expect(result).not.toMatchObject({ slug });
    expect(changed.saveReport).toHaveBeenCalled();
  });

  it("keeps the lead and returns the link when the email fails", async () => {
    const deps = fakeDeps({ sendReportEmail: fails("403") });
    const result = await handleLead(FORM, deps);
    expect(result).toMatchObject({ ok: true, emailSent: false });
    expect(deps.saveLead).toHaveBeenCalled();
  });

  it("stores and sends nothing when a check fails", async () => {
    const cases = [
      ["invalid", { ...FORM, email: "nope" }, {}],
      ["invalid", { ...FORM, fax: "I am a bot" }, {}],
      ["rate_limited", FORM, { checkRateLimit: vi.fn(async () => false) }],
      ["failed", FORM, { checkRateLimit: fails("database down") }],
    ] as const;
    for (const [error, input, overrides] of cases) {
      const deps = fakeDeps(overrides);
      expect(await handleLead(input, deps)).toEqual({ ok: false, error });
      expect(deps.saveReport).not.toHaveBeenCalled();
      expect(deps.saveLead).not.toHaveBeenCalled();
      expect(deps.sendReportEmail).not.toHaveBeenCalled();
    }
  });
});

describe("report email", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("links to the report", () => {
    const email = buildEmail("ada@example.com", "https://x.test/r/abc", REPORT, "call");
    expect(email.to).toEqual(["ada@example.com"]);
    expect(email.text).toContain("https://x.test/r/abc");
    expect(email.html).toContain('href="https://x.test/r/abc"');
    expect(email.text).toContain("set up a call");
  });

  it("does not put Resend's reply, which can hold an address, in the error", async () => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    const reply = { message: "You can only send testing emails to owner@example.com" };
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(reply, { status: 403 })));
    const email = buildEmail("ada@example.com", "https://x.test", REPORT, "save");
    await expect(sendEmail(email)).rejects.toThrow(/^Resend answered with status 403$/);
  });
});
