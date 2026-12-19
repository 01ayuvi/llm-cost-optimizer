# Architecture

## Cost engine notes

### Quality tiers decide which models can be recommended

Each model has a tier for each task type: `frontier`, `good_enough`, `budget` or
`not_suitable`. Each quality requirement accepts its own tier and anything better.

`not_suitable` is below every requirement, so even "cheapest that works" never picks it.
Without it, the engine recommended the cheapest model for everything, including a model
that scored 0% on a coding benchmark. The cut-offs and sources are in `MODEL_TIERS.md`.

Models are compared on final cost, after caching and batch, not on list price. A model with
a lower list price but no caching can cost more in the end, so we do not suggest it.

When two models cost the same, the provider already in use wins, because that is less work
to switch to.

The engine only looks for savings. If someone already uses a model below their
requirement, it does not recommend paying more for a better one.

### Routing follows the tiers

Routing means sending the easy requests to a cheaper model and keeping the rest where they
are. The rules:

- **When:** only for "must stay frontier" lines. With the other requirements, the downgrade
  step has already moved all traffic to the cheapest model they accept.
- **Where to:** the cheapest model, from any provider, that is at least `good_enough` for
  that task. It must also cost less than the line's main model.
- **Only if it helps:** routing is skipped when the final cost, after caching and batch,
  would not be lower. A cheaper model without caching can otherwise cost more.
- **How much:** 30% of requests (`ROUTING_SHARE`), an assumption we keep low on purpose.

A line can get both a downgrade and routing: first it moves to a cheaper frontier model,
then 30% is routed away from that model. Nothing is counted twice, because the routing
saving is measured from the cost after the downgrade.

Trade-off: routing can add a second provider, which means another API to set up and test.

## Results page notes

- **Where the work happens:** the form and the cost engine run in the browser, so results
  are instant and the numbers never leave the user's machine at this stage. The one
  exception is the plain-English box, whose text goes to our server and then to Google.
- **Layers:** `src/lib/engine` does the maths, `src/lib/report.ts` turns it into sentences,
  warnings and totals, and `src/components` only displays it. The first two have no React in
  them, so they can be tested directly.
- **Saved form:** the form is kept in `localStorage`. Everything read back is checked, and the
  page still works when storage is blocked.
- **Chart:** plain HTML and CSS, to avoid sending a chart library to phones.
- **"Already efficient" rule:** the brief says under $50 a month. We also treat a saving below
  5% of the bill as already efficient, unless it is over $1,000 a month.
- **No false comfort:** if a model in use is rated below the quality the user asked for, the
  page never says the setup is efficient, even when there is nothing to save.
- **Models being shut down:** a banner shows the provider's date and a link to its page. We only
  use announced shutdowns, not "not sooner than" dates. The dates are in `models.ts`, with
  sources in PRICING_SOURCES.md, and a test keeps the two the same.
- **Meterline offer:** it leads with the routing gateway only when more than half the saving
  comes from using a cheaper model, because that is the part a gateway can do. The brief does
  not say it handles caching or batch, so the page does not claim that.

## Plain-English intake

```mermaid
flowchart TD
  A[Visitor's description] --> B{Right length?}
  B -->|yes| C{Under 10 tries this hour?}
  C -->|yes| D{Room under today's $2?}
  D -->|yes: set money aside| E[Gemini, 8 seconds at most]
  E --> F[Record the real cost]
  F --> G{Passes the Zod schema?}
  G -->|yes| H[Form filled in, guesses marked]
  H --> I[Visitor checks and edits]
  I --> J[Cost engine, no LLM]
  B -->|no| M[Friendly message + manual form]
  C -->|no| M
  D -->|no| M
  E -->|error, busy or too slow| M
  G -->|no| M
  M --> J
```

The manual form is always on the page, so every failure ends with a tool that still works.
With no Gemini or database key, the app runs normally and only the plain-English box is off.

## Abuse protection

| Protection | Value | What the visitor sees |
|---|---|---|
| Longest description | 2,000 characters, checked on the server | A message asking for a shorter text |
| Visitor limit, intake | 10 an hour | Use the form, or come back later |
| Visitor limit, lead form | 5 an hour | A message asking them to try again later |
| Bot trap, lead form | A hidden field that only bots fill in | The form is refused |
| Lead form text | Email 254 characters, company and role 100 each | The browser stops at the limit, and the server checks again |
| Daily spend cap | $2 a day (UTC) | AI is back at midnight UTC; the form works as normal |

**IP addresses are never stored.** We store a keyed hash (HMAC-SHA256, keyed with the
database secret) and delete it after about a day. A plain hash would not be enough: there are
few enough IPv4 addresses to hash them all and look for a match.

**If the database is down, the AI is off.** We cannot check the limits, so we do not spend.

### Why the cap is $2 when the rule is $5

- **Any 24 hours stays under $5.** Our cap resets at midnight UTC. Someone could spend $2 just
  before midnight and $2 just after. That is $4, still under $5. A $3 cap would allow $6.
- **We count the money before the call, not after.** Each call first sets aside the most it
  could cost (about $0.006), and the real cost (about $0.0006) replaces it afterwards. The
  check and the update are one step in the database, so many calls at once cannot slip past.
- **Failed calls keep the full amount.** Google may still charge for them, so we count high.
- **There is room for mistakes.** The cost is our estimate from token counts and list prices.

$2 pays for roughly 3,000 typical calls a day. The cap only covers calls made by this app, so
the key must not be used anywhere else.

## Database

Supabase (Postgres). The tables are in `supabase/migrations`. Only our server can reach them:
Row Level Security is on with no policies, and the public roles have no permissions at all.
Emails live in `leads`, apart from `reports`, so a public report page never loads them.

## Saved reports and leads

```mermaid
flowchart TD
  A[Results page] -->|workload + email| B[POST /api/leads]
  B --> C{Zod check, bot trap, rate limit}
  C -->|fails| X[Message, nothing stored]
  C -->|passes| D[Server works out the results again]
  D --> E[(reports: random slug, no personal details)]
  E --> F[(leads: email, company, what they asked for)]
  F --> G{Email sent?}
  G -->|yes| H[Link on screen and by email]
  G -->|no| I[Link on screen, with a note]
  E --> J[/r/slug: public page and preview image/]
```

- **The browser sends the workload, never the results.** The server calculates them. Otherwise
  anyone could publish a report on our site with made-up savings.
- **Personal details stay out of public pages in three ways.** They are in a separate table, the
  public page only reads `reports`, and `toPublicReport` copies named fields, so anything
  unexpected is dropped. A test covers the last one.
- **The link is the only protection.** The slug is 96 random bits, so nobody can guess it, but
  anyone who has the link can open the report. Search engines are told not to list it.
- **A saved report is a snapshot.** It keeps its numbers and shows the date prices were checked,
  so a shared link does not change when prices do.
- **The email has nothing the visitor typed.** Anyone can enter anyone's address, so otherwise
  the form could be used to send spam from us. Links use a fixed site address, not the one in
  the request, which can be faked.
- **Same report, saved once.** If someone saves and then asks for a call, both leads point to
  the same report.
