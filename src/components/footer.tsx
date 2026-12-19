import { APP_NAME, MODEL_TIERS_URL, PRICES_CHECKED, PRICING_SOURCES_URL } from "@/lib/site";

const LINK = "font-medium text-brand underline underline-offset-2";

export function Footer() {
  return (
    <footer className="mt-16 space-y-2 border-t border-line py-8 text-sm leading-relaxed text-muted">
      <p className="font-semibold text-ink">{APP_NAME}</p>
      <p>
        Prices come from{" "}
        <a className={LINK} href={PRICING_SOURCES_URL}>
          official pricing pages
        </a>
        , checked {PRICES_CHECKED}. Quality tiers come from{" "}
        <a className={LINK} href={MODEL_TIERS_URL}>
          public benchmarks
        </a>
        .
      </p>
      <p>
        <strong className="text-ink">Your data:</strong> the form stays in your browser until you
        save a report. Then we store the report, your email and any details you add in our
        database, and send your email through Resend. Anyone with the link can open the report, but
        it never shows your email or company. Text in the plain-English box goes to Google Gemini;
        we do not store it.
      </p>
    </footer>
  );
}
