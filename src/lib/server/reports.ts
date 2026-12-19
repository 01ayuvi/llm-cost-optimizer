import "server-only";
import { cache } from "react";
import type { WorkloadLine } from "../engine/types";
import type { NewLead, NewReport } from "../leads/handle-lead";
import { toPublicReport, type PublicReport, type ReportRow } from "../leads/public-report";
import { SLUG_PATTERN } from "../leads/schema";
import { getSupabase } from "./supabase";

function database() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

/** Turns a Supabase error into a thrown one. Code only: details can repeat the saved values. */
function check(action: string, error: { code: string } | null) {
  if (error) throw new Error(`${action}: ${error.code}`);
}

export async function saveReport(report: NewReport): Promise<string> {
  const { data, error } = await database().from("reports").insert(report).select("id").single();
  check("save report", error);
  return (data as { id: string }).id;
}

export async function saveLead(lead: NewLead): Promise<void> {
  const { error } = await database().from("leads").insert(lead);
  check("save lead", error);
}

export async function findReport(slug: string) {
  const { data, error } = await database()
    .from("reports")
    .select("id, workload")
    .eq("slug", slug)
    .maybeSingle();
  check("find report", error);
  return data as { id: string; workload: WorkloadLine[] } | null;
}

/** Is there a report with this slug? Asks for the id only, so it is quick. */
export async function reportExists(slug: string): Promise<boolean> {
  if (!SLUG_PATTERN.test(slug)) return false;
  const { data, error } = await database()
    .from("reports")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  check("check report", error);
  return data !== null;
}

/**
 * The report for a public page, or null if there is none. Reads the reports table only;
 * emails and companies are in "leads". cache() makes the page and its meta tags share
 * one database call.
 */
export const getPublicReport = cache(async (slug: string): Promise<PublicReport | null> => {
  if (!SLUG_PATTERN.test(slug)) return null;
  const { data, error } = await database()
    .from("reports")
    .select("workload, results, created_at")
    .eq("slug", slug)
    .maybeSingle();
  check("read report", error);
  return data ? toPublicReport(data as ReportRow) : null;
});
