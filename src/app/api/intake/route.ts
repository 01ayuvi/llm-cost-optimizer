// POST /api/intake: plain English in, form lines out. Runs only on the server, so the
// API keys never reach the browser.

import { buildRequestBody, callGemini } from "@/lib/intake/gemini";
import { handleIntake } from "@/lib/intake/handle-intake";
import type { IntakeErrorCode } from "@/lib/intake/messages";
import { checkRateLimit, reserveSpend, settleSpend } from "@/lib/server/limits";
import { readJson } from "@/lib/server/read-json";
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

export async function POST(request: Request) {
  const body = await readJson(request);
  const description =
    typeof body === "object" && body !== null && "description" in body ? body.description : null;
  const result =
    body === "too_long"
      ? ({ ok: false, error: "too_long" } as const)
      : await handleIntake(description, {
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
