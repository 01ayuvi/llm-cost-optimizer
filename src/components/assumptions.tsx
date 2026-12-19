// Everything the numbers depend on, always visible. The values are imported from
// the engine, so this panel can never disagree with the calculation.

import { CACHE_HIT_RATE, METERLINE_DISCOUNT, ROUTING_SHARE } from "@/lib/engine/calculate";
import { formatPercent } from "@/lib/format";
import { MODEL_TIERS_URL, PRICES_CHECKED, PRICING_SOURCES_URL } from "@/lib/site";

const LINK = "font-medium text-brand underline underline-offset-2";

export function Assumptions() {
  const items = [
    {
      term: "Your bill today",
      detail:
        "List prices, with no caching, batch or negotiated discount. If you already use these, your real savings will be lower.",
    },
    {
      term: "Order of changes",
      detail:
        "Cheaper model, then routing, then caching, then batch. Each saving is worked out on what is left, so nothing is counted twice.",
    },
    {
      term: `Cache hits: ${formatPercent(CACHE_HIT_RATE)}`,
      detail: `With steady traffic, ${formatPercent(CACHE_HIT_RATE)} of requests find the repeated text in the cache. The rest pay to store it again.`,
    },
    {
      term: `Easy requests: ${formatPercent(ROUTING_SHARE)}`,
      detail:
        "Our careful guess at how many requests a cheaper model can handle. We only route workloads marked “must stay frontier”, and never below our good-enough tier.",
    },
    {
      term: `Meterline discount: ${formatPercent(METERLINE_DISCOUNT)}`,
      detail:
        "A flat rate off list price for committed usage. It is never included in the savings above.",
    },
    {
      term: "Same tokens on every model",
      detail:
        "Models split text differently, and reasoning models can write more. Retries and failed calls are not included.",
    },
  ];

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <h2 className="text-lg font-semibold">Assumptions</h2>
      <dl className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {items.map(({ term, detail }) => (
          <div key={term}>
            <dt className="font-medium">{term}</dt>
            <dd className="mt-0.5 text-sm leading-relaxed text-muted">{detail}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
        See every <a className={LINK} href={PRICING_SOURCES_URL}>price source</a> (checked{" "}
        {PRICES_CHECKED}) and every{" "}
        <a className={LINK} href={MODEL_TIERS_URL}>quality tier source</a>.
      </p>
    </section>
  );
}
