// Runs before the page for /r/<slug>, so a link to a report that does not exist gets a real
// 404. The page cannot do this itself: Next.js sends status 200 with the first part of the
// page, before the database has answered.

import { NextResponse, type NextRequest } from "next/server";
import { reportExists } from "@/lib/server/reports";

export const config = { matcher: "/r/:slug" };

export async function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  try {
    if (await reportExists(slug)) return NextResponse.next();
  } catch (error) {
    // We don't know if the report exists, so we must not say it is missing. The page tries
    // again, and shows its own error message if the database is still down.
    console.error(`Report check failed: ${error instanceof Error ? error.message : "unknown"}`);
    return NextResponse.next();
  }
  // The address bar keeps the link; only the content comes from the other page.
  return NextResponse.rewrite(new URL("/missing-report", request.url));
}
