// No test here calls a real API: the model, the database and fetch are all fakes.

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { editLine, isFormLine } from "../workload-form";
import { INTAKE_MODEL, worstCaseCost } from "./cost";
import { buildRequestBody, callGemini, geminiSchema, GeminiBusyError } from "./gemini";
import { handleIntake, type IntakeDeps } from "./handle-intake";
import { SYSTEM_PROMPT } from "./prompt";
import { parseIntakeOutput, toFormLines } from "./schema";

const goodLine = {
  model: "gpt-4o",
  task: "chat",
  quality: "good_enough",
  requests_per_month: 40_000,
  input_tokens: 3500,
  output_tokens: 300,
  repeated_percent: 68,
  can_wait_percent: 0,
  stated: ["requests_per_month"],
};
const reply = (...lines: unknown[]) => JSON.stringify({ lines });
const DESCRIPTION = "Support bot on GPT-4-class models, 40k chats a month.";

describe("validating LLM output", () => {
  it("accepts a valid reply and marks everything not stated as inferred", () => {
    const output = parseIntakeOutput(reply(goodLine));
    expect(output).not.toBeNull();
    const [line] = toFormLines(output!, DESCRIPTION);
    expect(isFormLine(line)).toBe(true);
    expect(line).toMatchObject({ modelId: "gpt-4o", requests: "40,000", prefixPercent: 70 });
    expect(line.inferred).not.toContain("requests");
    expect(line.inferred).toHaveLength(7);
  });

  it("rejects text that is not JSON, or JSON of the wrong shape", () => {
    for (const text of ["", "Sure! Here you go:", "[]", "null", '{"rows":[]}', '{"lines":{}}']) {
      expect(parseIntakeOutput(text), text).toBeNull();
    }
  });

  it("rejects a reply with any missing field", () => {
    for (const field of Object.keys(goodLine)) {
      const incomplete: Record<string, unknown> = { ...goodLine };
      delete incomplete[field];
      expect(parseIntakeOutput(reply(goodLine, incomplete)), field).toBeNull();
    }
  });

  it("rejects unknown models, wrong types, extra fields and out-of-range numbers", () => {
    const bad = [
      { model: "gpt-99" },
      { task: "poetry" },
      { requests_per_month: "40k" },
      { requests_per_month: -1 },
      { requests_per_month: 1.5 },
      { input_tokens: 99_000_000 },
      { repeated_percent: 140 },
      { monthly_cost: 12 }, // the LLM must never supply a cost
    ];
    for (const change of bad) {
      expect(parseIntakeOutput(reply({ ...goodLine, ...change })), JSON.stringify(change)).toBeNull();
    }
    expect(parseIntakeOutput(reply(...Array(11).fill(goodLine)))).toBeNull();
  });

  it("does not believe a model was stated unless its name is in the text", () => {
    const claims = { ...goodLine, model: "claude-opus-4-8", stated: ["model"] };
    const inferred = (text: string) =>
      toFormLines(parseIntakeOutput(reply(claims))!, text)[0].inferred;
    expect(inferred("We use Opus 4.8.")).not.toContain("modelId");
    expect(inferred("We use Opus.")).toContain("modelId");
  });

  it("removes the badge once the user edits the field", () => {
    const [line] = toFormLines(parseIntakeOutput(reply(goodLine))!, DESCRIPTION);
    const edited = editLine(line, { quality: "must_stay_frontier" });
    expect(edited.inferred).not.toContain("quality");
    expect(edited.inferred).toContain("taskType");
  });
});

function fakeDeps(overrides: Partial<IntakeDeps> = {}) {
  return {
    isConfigured: true,
    checkRateLimit: vi.fn(async () => true),
    reserveSpend: vi.fn(async () => "2026-12-19"),
    settleSpend: vi.fn(async () => {}),
    buildRequestBody,
    callModel: vi.fn(async () => ({ text: reply(goodLine), cost: 0.0006 })),
    logError: vi.fn(),
    ...overrides,
  };
}
const throws = (error: Error) =>
  vi.fn(async () => {
    throw error;
  });

describe("handleIntake", () => {
  it("returns form lines, and replaces the reserved amount with the real cost", async () => {
    const deps = fakeDeps();
    expect(await handleIntake(DESCRIPTION, deps)).toMatchObject({ ok: true });
    const reserved = worstCaseCost(buildRequestBody(DESCRIPTION));
    expect(deps.reserveSpend).toHaveBeenCalledWith(reserved);
    expect(deps.settleSpend).toHaveBeenCalledWith("2026-12-19", reserved, 0.0006);
  });

  it("falls back to the manual form whenever the model cannot help", async () => {
    const timeout = Object.assign(new Error("too slow"), { name: "TimeoutError" });
    const cases = [
      ["timeout", throws(timeout)],
      ["busy", throws(new GeminiBusyError("429"))],
      ["failed", throws(new Error("network down"))],
      ["invalid_output", vi.fn(async () => ({ text: "not json", cost: null }))],
      ["not_understood", vi.fn(async () => ({ text: reply(), cost: null }))],
    ] as const;
    for (const [error, callModel] of cases) {
      expect(await handleIntake(DESCRIPTION, fakeDeps({ callModel }))).toEqual({ ok: false, error });
    }
  });

  it("never calls the model when a limit is hit, a key is missing or the database is down", async () => {
    const cases: [string, Partial<IntakeDeps>][] = [
      ["ai_off", { isConfigured: false }],
      ["rate_limited", { checkRateLimit: vi.fn(async () => false) }],
      ["daily_cap", { reserveSpend: vi.fn(async () => null) }],
      ["ai_off", { checkRateLimit: throws(new Error("database down")) }],
      ["ai_off", { reserveSpend: throws(new Error("database down")) }],
    ];
    for (const [error, overrides] of cases) {
      const deps = fakeDeps(overrides);
      expect(await handleIntake(DESCRIPTION, deps)).toEqual({ ok: false, error });
      expect(deps.callModel).not.toHaveBeenCalled();
    }
  });

  it("enforces the length limits on the server", async () => {
    const deps = fakeDeps();
    expect(await handleIntake("x".repeat(2001), deps)).toEqual({ ok: false, error: "too_long" });
    for (const input of ["hi", "", null, 42, { a: 1 }]) {
      expect(await handleIntake(input, deps)).toEqual({ ok: false, error: "too_short" });
    }
    expect(deps.checkRateLimit).not.toHaveBeenCalled();
  });
});

describe("callGemini", () => {
  afterEach(() => vi.unstubAllGlobals());

  const geminiReply = {
    steps: [{ type: "model_output", content: [{ type: "text", text: "{}" }] }],
    usage: { total_input_tokens: 1000, total_output_tokens: 100, total_thought_tokens: 100 },
  };

  it("retries once when Gemini is busy, and counts thinking tokens in the cost", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(Response.json(geminiReply));
    vi.stubGlobal("fetch", fetchMock);
    // 1,000 x $0.30 + 200 x $2.50 per million = $0.0008
    expect(await callGemini("{}")).toEqual({ text: "{}", cost: expect.closeTo(0.0008, 10) });

    fetchMock.mockResolvedValue(new Response("", { status: 503 }));
    await expect(callGemini("{}")).rejects.toThrow(GeminiBusyError);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});

describe("intake settings", () => {
  it("uses the cheapest Gemini model rated good enough for extraction", () => {
    expect(INTAKE_MODEL.id).toBe("gemini-3.5-flash-lite");
  });

  it("asks Gemini not to store what visitors type", () => {
    expect(JSON.parse(buildRequestBody(DESCRIPTION)).store).toBe(false);
  });

  it("matches the prompt and schema printed in PROMPTS.md", () => {
    const doc = readFileSync("PROMPTS.md", "utf8").replaceAll("\r\n", "\n");
    expect(doc).toContain(`\`\`\`text\n${SYSTEM_PROMPT}\n\`\`\``);
    const printed = doc.match(/```json\n([\s\S]*?)\n```/)?.[1] ?? "null";
    expect(JSON.parse(printed)).toEqual(geminiSchema);
  });
});
