import { Calculator } from "@/components/calculator";
import { MODELS } from "@/lib/engine/models";
import {
  APP_NAME,
  MODEL_TIERS_URL,
  PRICES_CHECKED,
  PRICING_SOURCES_URL,
  TAGLINE,
} from "@/lib/site";

// A Server Component: this text is plain HTML, so it shows before any JavaScript
// loads. Only <Calculator> needs JavaScript in the browser.
export default function Home() {
  const providers = new Set(MODELS.map((m) => m.provider)).size;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <header className="pt-6 sm:pt-8">
        <p className="font-semibold">{APP_NAME}</p>
      </header>

      <main>
        <div className="max-w-3xl pb-8 pt-10 sm:pb-10 sm:pt-16">
          <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            {TAGLINE}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            Tell us what you run today. We check {MODELS.length} models from {providers} providers
            and show which changes would cut your bill, and what each one risks. No login.
          </p>
        </div>
        <Calculator />
      </main>

      <footer className="mt-16 border-t border-line py-8 text-sm leading-relaxed text-muted">
        <p className="font-semibold text-ink">{APP_NAME}</p>
        <p className="mt-1">
          Prices come from{" "}
          <a className="font-medium text-brand underline underline-offset-2" href={PRICING_SOURCES_URL}>
            official pricing pages
          </a>
          , checked {PRICES_CHECKED}. Quality tiers come from{" "}
          <a className="font-medium text-brand underline underline-offset-2" href={MODEL_TIERS_URL}>
            public benchmarks
          </a>
          . The form stays in your browser. If you use the plain-English box, its text goes
          to Google Gemini; we do not store it.
        </p>
      </footer>
    </div>
  );
}
