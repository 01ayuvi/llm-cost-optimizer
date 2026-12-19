// Only here for the browser tab title: Next.js ignores a page's own title when it calls
// notFound().

import type { Metadata } from "next";
import { APP_NAME } from "@/lib/site";

export const metadata: Metadata = { title: `Report not found | ${APP_NAME}` };

export default function MissingReportLayout({ children }: LayoutProps<"/missing-report">) {
  return children;
}
