// The public page for a saved report. Never loads or shows an email or company.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Assumptions } from "@/components/assumptions";
import { Footer } from "@/components/footer";
import { LeverChart } from "@/components/lever-chart";
import { LineCard } from "@/components/line-card";
import { Headline, Panel, RetirementBanner } from "@/components/report-summary";
import { ShareBar } from "@/components/share-bar";
import { formatDate, formatMoney } from "@/lib/format";
import { headline } from "@/lib/leads/public-report";
import { getPublicReport } from "@/lib/server/reports";
import { APP_NAME, reportUrl, TAGLINE } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const saved = await getPublicReport(slug);
  if (!saved) return { title: `Report not found | ${APP_NAME}` };

  const { report } = saved;
  const title = headline(report);
  const description = `From ${formatMoney(report.currentMonthlyCost)} to ${formatMoney(report.optimizedMonthlyCost)} a month at list prices. See how, then check your own LLM bill for free.`;
  return {
    title: `${title} | ${APP_NAME}`,
    description,
    // People share the link themselves. Search engines should not list someone's usage.
    robots: { index: false },
    openGraph: { type: "website", siteName: APP_NAME, title, description, url: reportUrl(slug) },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function ReportPage({ params }: PageProps<"/r/[slug]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <header className="flex items-center justify-between gap-4 pt-6 sm:pt-8">
        <Link href="/" className="font-semibold">
          {APP_NAME}
        </Link>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-lg bg-brand px-5 font-semibold text-white hover:bg-deep"
        >
          Check my bill
        </Link>
      </header>
      <main className="min-h-screen pt-10 sm:pt-14">
        {/* The report is read when someone opens the link, so the rest can show first. */}
        <Suspense fallback={<p className="text-muted">Loading the report…</p>}>
          {params.then(({ slug }) => (
            <SavedReport slug={slug} />
          ))}
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

async function SavedReport({ slug }: { slug: string }) {
  const saved = await getPublicReport(slug);
  if (!saved) notFound();
  const { report, savedAt, pricesChecked } = saved;

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">LLM cost report</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">
        Saved on {formatDate(savedAt)}, using prices checked on {pricesChecked}. &quot;You&quot;
        below means the team that made this report.
      </p>
      <section aria-labelledby="results-heading" className="mt-8 space-y-4">
        <Headline report={report} />
        <div className="pt-2">
          <ShareBar url={reportUrl(slug)} text={`${headline(report)}. Check yours:`} />
        </div>
        {report.retiring.length > 0 && <RetirementBanner models={report.retiring} />}
        {report.monthlySavings >= 0.005 && (
          <Panel title="Where the savings come from">
            <LeverChart report={report} />
          </Panel>
        )}

        <section className="flex flex-col gap-5 rounded-2xl bg-lime p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{TAGLINE}</h2>
            <p className="mt-1.5 max-w-xl leading-relaxed">
              Describe what you run in plain English and get a report like this one. Free, no login.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-deep px-6 font-semibold text-white hover:bg-brand"
          >
            Check my bill
          </Link>
        </section>

        <h2 className="pt-8 text-2xl font-semibold tracking-tight">Workload by workload</h2>
        {report.lines.map((line, index) => (
          <LineCard key={index} report={line} number={index + 1} />
        ))}
        <Assumptions />
      </section>
    </>
  );
}
