import "server-only";
import { clientIp, hashIp } from "./client-ip";
import { getSupabase } from "./supabase";

/** Requests allowed per visitor per hour, for each protected route. */
const HOURLY_LIMITS = {
  intake: 10,
  leads: 5, // for the lead form
} as const;

/** AI intake stops for the day at this total. ARCHITECTURE.md explains why it is $2. */
export const DAILY_SPEND_CAP_USD = 2;

/** Calls a database function. Throws when the database is missing or reports an error. */
async function callDatabase(name: string, args: Record<string, unknown>): Promise<unknown> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured");
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.code} ${error.message}`);
  return data;
}

/** Counts this request. Returns false when the visitor is over the route's limit. */
export async function checkRateLimit(
  headers: Headers,
  route: keyof typeof HOURLY_LIMITS,
): Promise<boolean> {
  const allowed = await callDatabase("check_rate_limit", {
    p_ip_hash: hashIp(clientIp(headers), process.env.SUPABASE_SECRET_KEY ?? ""),
    p_route: route,
    p_limit: HOURLY_LIMITS[route],
    p_window_seconds: 3600,
  });
  return allowed === true;
}

/** Sets money aside before an LLM call. Returns the UTC date it was booked on, or null at the cap. */
export async function reserveSpend(cost: number): Promise<string | null> {
  const date = await callDatabase("reserve_llm_spend", {
    p_cost: cost,
    p_cap: DAILY_SPEND_CAP_USD,
  });
  return typeof date === "string" ? date : null;
}

/** Swaps the amount set aside for the real cost. */
export async function settleSpend(date: string, reserved: number, actual: number): Promise<void> {
  await callDatabase("settle_llm_spend", { p_date: date, p_reserved: reserved, p_actual: actual });
}
