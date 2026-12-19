// Where src/proxy.ts sends links to reports that do not exist. notFound() runs while the site
// is being built, so this page is always served with status 404.

import { notFound } from "next/navigation";

export default function MissingReportPage() {
  notFound();
}
