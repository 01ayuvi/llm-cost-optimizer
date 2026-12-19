// The three things a visitor can do with their results: talk to Meterline, sign up for
// price alerts, or save and share the report.

import { useState, type ReactNode } from "react";
import { METERLINE_DISCOUNT } from "@/lib/engine/calculate";
import { formatMoney, formatPercent } from "@/lib/format";
import { headline } from "@/lib/leads/public-report";
import type { Report } from "@/lib/report";
import { reportUrl } from "@/lib/site";
import type { SavedLead } from "./lead-form";
import { ShareBar } from "./share-bar";

/** Depends on whether the email really went out. */
function emailNote({ email, emailSent }: SavedLead): string {
  return emailSent
    ? `We sent the link to ${email}.`
    : "We couldn't send the email, so copy your report link below.";
}

interface OfferProps {
  /** Set once the visitor has sent this form. */
  sent: SavedLead | undefined;
  form: ReactNode;
}

export function MeterlineOffer({ report, sent, form }: OfferProps & { report: Report }) {
  const [isOpen, setIsOpen] = useState(false);
  const extra = `${formatMoney(report.meterlineMonthlySaving)} a month`;
  const discount = formatPercent(METERLINE_DISCOUNT);
  // The gateway picks models. It does not set up caching or batch, so we only lead with
  // it when choosing a cheaper model is where most of the saving comes from.
  const gatewayFits = report.gatewayMonthlySaving > report.monthlySavings / 2;
  return (
    <section className="rounded-2xl bg-lime p-6 sm:p-8">
      <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <div className="max-w-2xl space-y-2 leading-relaxed">
          <h3 className="text-balance text-2xl font-semibold tracking-tight">
            {gatewayFits
              ? "Get these savings without the migration work"
              : `Save another ${extra} with Meterline`}
          </h3>
          {gatewayFits && (
            <p>
              Meterline&apos;s routing gateway sends each request to the cheapest model that can
              handle it, so it does the switching and routing for you. That is where{" "}
              {formatMoney(report.gatewayMonthlySaving)} of your{" "}
              {formatMoney(report.monthlySavings)} monthly saving comes from. You would still
              connect your app to it and test the answers.
            </p>
          )}
          <p>
            {gatewayFits && <strong>An extra {discount} off. </strong>}
            Commit to a set amount of API usage and Meterline takes {discount} off list price. On
            your reduced bill, that is {extra} on top of the savings above.
          </p>
        </div>
        {!sent && (
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
            className="h-12 cursor-pointer rounded-lg bg-deep px-6 font-semibold text-white hover:bg-brand"
          >
            Talk to Meterline
          </button>
        )}
      </div>
      <div role="status">
        {sent && (
          <p className="mt-5 rounded-xl bg-surface p-5 leading-relaxed">
            <strong>Request sent.</strong> We&apos;ll email you at {sent.email} to set up a call.{" "}
            {emailNote(sent)}
          </p>
        )}
      </div>
      {isOpen && !sent && (
        <div className="mt-6 rounded-xl bg-surface p-5">
          <p className="mb-4 leading-relaxed">
            Leave your email and we&apos;ll email you to set up a call. We also save this report, so
            we can look at it together.
          </p>
          {form}
        </div>
      )}
    </section>
  );
}

export function PriceAlert({ sent, form }: OfferProps) {
  return (
    <section className="rounded-2xl border border-line bg-brand-soft p-6 sm:p-8">
      <h3 className="text-xl font-semibold">Tell me when prices drop for my stack</h3>
      <div role="status">
        {sent && (
          <p className="mt-2 max-w-2xl leading-relaxed">
            <strong>You&apos;re on the list.</strong> We&apos;ll email you at {sent.email} if a
            price change makes switching worth it. {emailNote(sent)}
          </p>
        )}
      </div>
      {!sent && (
        <>
          <p className="mb-4 mt-1.5 max-w-2xl leading-relaxed text-muted">
            Prices change often. We&apos;ll email you if a change makes switching worth it. We save
            this report so we know which models you use.
          </p>
          {form}
        </>
      )}
    </section>
  );
}

export function SaveReport({ report, sent, form }: OfferProps & { report: Report }) {
  return (
    <section
      id="save-report"
      className="scroll-mt-8 rounded-2xl border border-line bg-surface p-6 sm:p-8"
    >
      <h3 className="text-xl font-semibold">
        {sent ? "Your report is saved" : "Save and share this report"}
      </h3>
      <div role="status">
        {sent && (
          <p className="mb-4 mt-1.5 max-w-2xl leading-relaxed text-muted">
            {emailNote(sent)} Anyone with the link can see your models, volumes and savings, but not
            your email or company.
          </p>
        )}
      </div>
      {sent ? (
        <ShareBar url={reportUrl(sent.slug)} text={`${headline(report)}. Check yours:`} />
      ) : (
        <>
          <p className="mb-4 mt-1.5 max-w-2xl leading-relaxed text-muted">
            Get a link to keep or send to your team. It shows your models, volumes and savings, but
            never your email or company.
          </p>
          {form}
        </>
      )}
    </section>
  );
}
