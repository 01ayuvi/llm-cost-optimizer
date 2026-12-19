// The link preview for one saved report, drawn from its own numbers.

import { OG_SIZE, reportImage } from "@/lib/og";
import { getPublicReport } from "@/lib/server/reports";
import { APP_NAME } from "@/lib/site";

export const alt = `${APP_NAME} report: annual savings, with monthly spend today and after the changes`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const saved = await getPublicReport((await params).slug);
  return saved ? reportImage(saved.report) : new Response("Report not found", { status: 404 });
}
