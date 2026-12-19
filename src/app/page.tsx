import { Calculator } from "@/components/calculator";
import { Footer } from "@/components/footer";
import { MODELS } from "@/lib/engine/models";
import { APP_NAME, TAGLINE } from "@/lib/site";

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

      <Footer />
    </div>
  );
}
