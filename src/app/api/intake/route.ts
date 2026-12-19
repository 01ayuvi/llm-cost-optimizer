// POST /api/intake: plain English in, form lines out. Runs only on the server, so the
// API keys never reach the browser.

import { buildRequestBody, callGemini } from "@/lib/intake/gemini";
import { handleIntake } from "@/lib/intake/handle-intake";
import type { IntakeErrorCode } from "@/lib/intake/messages";
import { checkRateLimit, reserveSpend, settleSpend } from "@/lib/server/limits";
import { getSupabase } from "@/lib/server/supabase";

const STATUS: Record<IntakeErrorCode, number> = {
  too_short: 400,
  too_long: 413,
  not_understood: 422,
  rate_limited: 429,
  daily_cap: 503,
  ai_off: 503,
  busy: 503,
  timeout: 504,
  failed: 502,
  invalid_output: 502,
};

/** 2,000 characters fit easily. Anything bigger is refused before we read it as JSON. */
const MAX_BODY_BYTES = 20_000;

async function readDescription(request: Request): Promise<{ tooLong: boolean; value: unknown }> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return { tooLong: true, value: null };
  }
  try {
    const body: unknown = await request.json();
    const value = typeof body === "object" && body !== null && "description" in body;
    return { tooLong: false, value: value ? body.description : null };
  } catch {
    return { tooLong: false, value: null };
  }
}

export async function POST(request: Request) {
  const { tooLong, value } = await readDescription(request);
  const result = tooLong
    ? ({ ok: false, error: "too_long" } as const)
    : await handleIntake(value, {
        isConfigured: Boolean(process.env.GEMINI_API_KEY) && getSupabase() !== null,
        checkRateLimit: () => checkRateLimit(request.headers, "intake"),
        reserveSpend,
        settleSpend,
        buildRequestBody,
        callModel: callGemini,
        logError: (message) => console.error(message),
      });

  return result.ok
    ? Response.json({ lines: result.lines })
    : Response.json({ error: result.error }, { status: STATUS[result.error] });
}
