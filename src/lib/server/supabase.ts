import "server-only"; // The build fails if browser code ever imports this file.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** The database client, or null when the keys are not set. The secret key skips RLS. */
export function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, {
    // There are no logged-in users on the server, so nothing to remember.
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      // Don't let a slow database hang the page.
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(4000) }),
    },
  });
  return client;
}
