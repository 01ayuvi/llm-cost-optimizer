# Architecture

Rightsize is one Next.js app on Vercel with a Postgres database on Supabase. One rule shapes
it: **the AI only reads the visitor's description. Plain code does all the maths.**

## System diagram

```mermaid
flowchart LR
  subgraph Browser
    BOX[Plain-English box]
    FORM[Workload form]
    ENGINE[Cost engine]
    RESULTS[Results page]
  end
  subgraph Vercel["Vercel: Next.js server"]
    INTAKE["/api/intake"]
    LEADS["/api/leads"]
    PUBLIC["/r/slug: public report and preview image"]
  end
  DB[(Supabase Postgres)]
  GEMINI[Google Gemini]
  RESEND[Resend email]
  VISITOR[Anyone with the link]

  BOX -->|description| INTAKE
  INTAKE -->|rate limit, spend cap| DB
  INTAKE -->|description| GEMINI
  INTAKE -->|checked form lines| FORM
  FORM --> ENGINE --> RESULTS
  RESULTS -->|workload and email| LEADS
  LEADS -->|report and lead| DB
  LEADS -->|report link| RESEND
  VISITOR --> PUBLIC
  PUBLIC -->|report only| DB
```

The cost engine is shared code. It runs in the browser for instant results, and again on the
server when a report is saved.

## Data flow: from plain English to a shared report

1. **Describe.** The visitor types a description. The browser sends it to `/api/intake`.
2. **Check the limits.** The server checks the length, the visitor limit and the daily spend cap.
3. **Extract.** Gemini turns the text into JSON lines. It is never asked for a price or a cost.
4. **Validate.** A Zod schema checks every field. Anything wrong is rejected whole, and the visitor
   gets the manual form with a message.
5. **Review.** The lines fill in the form, with guesses marked. Nothing is calculated until the
   visitor presses "Show my savings".
6. **Calculate.** The cost engine works out the savings in the browser. `report.ts` adds the reasons,
   risks and totals from fixed rules.
7. **Save.** The visitor enters an email. The browser sends the workload, not the results, to
   `/api/leads`, and the server calculates the results again.
8. **Store.** The report gets a random link. The email and company go in a separate table.
9. **Share.** Resend emails the link. Anyone who opens `/r/<slug>` sees models, volumes and savings,
   and social sites show a preview image with the savings figure.

Visitors who skip the plain-English box start at step 5.

## Why this stack

| Choice | Why | What we give up |
|---|---|---|
| **Next.js (React)** | The page, the two API routes, the public report and the preview image live in one project with one deploy. Public reports are built on the server, so social sites can read their title and image. | More to learn than a plain React page, and this version is new enough that we had to read its docs often |
| **TypeScript** | The same types describe a workload in the form, the engine, the API and the database code. Renaming a field shows every place to fix. | Types vanish at run time, so Zod still has to check data from outside |
| **Supabase** | Real Postgres. The spend cap needs "check and add" to be one step, and a database function does that. Leads are easy to read in its dashboard. | Free projects pause after a week without use |
| **Resend** | One HTTP request sends an email, so there is no extra library | Without our own domain, emails only reach the account owner |
| **Vercel** | Made by the team behind Next.js, deploys on every push, and keeps keys on the server | Harder to move away from than a plain server |
| **Gemini 3.5 Flash-Lite** | Cheapest Gemini model our own tiers rate good enough for extraction, and it has a free tier | 15 requests a minute on the free tier |

No chart library, login system or state library: the app did not need them.

## Cost engine

The engine (`src/lib/engine/calculate.ts`) is plain functions. The same input always gives the
same answer, with no AI, network or randomness.

### Order of the levers, and why

| Step | Lever | Why it comes here |
|---|---|---|
| 1 | **Cheaper model** | Every later saving depends on which model runs, so this is decided first |
| 2 | **Routing** | Splits the traffic that is left between the chosen model and a cheaper one |
| 3 | **Caching** | Priced with the chosen models. Caching savings on a model we just replaced are not real |
| 4 | **Batch** | A discount on what is left, for the share of work that can wait |
| 5 | **Meterline** | A flat 20% off the final cost. Shown separately, never added to our savings |

Each step starts from the cost the step before left behind, and its saving is "cost before
minus cost after". So the savings always add up to exactly "today minus optimised". The test
for this is marked with a star in TESTS.md.

**Example:** a $100 bill drops to $40 with a cheaper model, then to $30 with caching. The savings are
$60 and $10. Working out caching on the original $100 would claim money that was never there.

### Assumptions

| Assumption | Value | Why |
|---|---|---|
| Today's bill | List price, with no caching, batch or private discount | We cannot see the visitor's contract. If they already use these, real savings are lower |
| Cache hits | 90% of requests | Steady traffic keeps the cache warm. The other 10% pay to write it |
| Easy requests for routing | 30% | A careful guess, not a measurement. Kept low on purpose |
| Meterline discount | 20% off list price | Given in the brief |
| Tokens | The same count on every model | Models split text differently, so real counts vary |
| Very long prompts | Priced on the average length | We ask for an average, so mixed lengths are an estimate |
| Retries and failed calls | Not counted | They depend on the visitor's own code |

The main ones are shown on the results page, with the percentages read from the engine, so the
page cannot disagree with the maths.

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
- **Two downloads:** the first screen loads only the two forms. The cost engine, results, chart,
  lead form and sharing are a second download. It starts when someone first scrolls, taps or
  types, so it is normally ready before they ask for results.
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

### How AI cost and waiting time are kept small

| Limit | Value | What it controls |
|---|---|---|
| Model | Cheapest Gemini model rated good enough for extraction | Cost and speed |
| Longest description | 2,000 characters | Cost of reading |
| Longest reply | 2,048 tokens, with minimal thinking | Cost of writing, and speed |
| Gemini time limit | 8 seconds, including one retry if it is busy | Waiting |
| Database time limit | 4 seconds for each call | Waiting |
| Browser time limit | 20 seconds for the whole request | The longest a visitor can ever wait |
| Visitor limit | 10 tries an hour | One person's spending |
| Daily cap | $2 for everyone together | Total spending |

A typical call takes about 1 second and costs about **$0.0006**. The most one call can cost is
under $0.01, even with the longest description. At the cap, the page says the AI is back at midnight UTC, and the manual form
still works. The details are in "Abuse protection" below.

### What happens at each step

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
  could cost (under $0.01), and the real cost (about $0.0006) replaces it afterwards. The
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
  E --> J["/r/slug: public page and preview image"]
```

- **The browser sends the workload, never the results.** The server calculates them. Otherwise
  anyone could publish a report on our site with made-up savings.
- **Personal details stay out of public pages in three ways.** They are in a separate table, the
  public page only reads `reports`, and `toPublicReport` copies named fields, so anything
  unexpected is dropped. A test covers the last one.
- **The link is the only protection.** The slug is 96 random bits, so nobody can guess it, but
  anyone who has the link can open the report. Search engines are told not to list it.
- **A missing report is a real 404.** Next.js sends status 200 with the first part of a page,
  before the database answers. So `src/proxy.ts` checks the link first and sends missing ones to
  a page that is always a 404. The cost is one small extra database read per visit. If the
  database is down, it lets the visitor through to the normal error message.
- **A saved report is a snapshot.** It keeps its numbers and shows the date prices were checked,
  so a shared link does not change when prices do.
- **The email has nothing the visitor typed.** Anyone can enter anyone's address, so otherwise
  the form could be used to send spam from us. Links use a fixed site address, not the one in
  the request, which can be faked.
- **Same report, saved once.** If someone saves and then asks for a call, both leads point to
  the same report.

## What we would change for 10,000 reports a day

10,000 reports a day is about 7 a minute on average. Traffic is never even, so we plan for 10% of
the day in one hour: about 17 a minute. The calculator itself needs no change, because it runs
in each visitor's browser. The services around it do.

We assume every visitor uses the AI box, which is the worst case, and that 15% save their report
(the target in METRICS.md), which is 1,500 a day.

| What breaks first | Today | At 10,000 a day | Change |
|---|---|---|---|
| Emails | 100 a day on [Resend's free plan](https://resend.com/pricing) | 1,500 a day, 45,000 a month | Our own domain and the $20 plan (50,000 a month), with a queue that retries failed emails |
| Gemini speed limit | 15 requests a minute | About 17 a minute in a busy hour, more in a spike | Paid Gemini tier, and a second provider when the first is busy |
| AI daily cap | $2, about 3,300 calls | 10,000 calls, about $6 | Raise the cap (see below) |
| Database size | 500 MB on [Supabase's free plan](https://supabase.com/pricing) | About 10 MB a day, full in about 7 weeks | The $25 plan (8 GB), and delete old reports nobody opens |
| Public report pages | Every visit reads the database | A popular link means thousands of reads | Cache the page and image. A saved report never changes, so this is safe |
| Rate limits | A table in Postgres, tidied up on every request | More writes on one busy table | Move counters to Redis, and tidy up on a schedule |
| Finding problems | Reading Vercel's logs | Too many to read | Error alerts, and a daily view of AI cost and fallback rate |

**Raising the cap safely.** The brief says no visitor may cost us more than $5 a day. One visitor
can make 10 calls an hour at under $0.01 each, which is under $2.40 a day. So the total cap
could go to about $10 without one address passing $5. Someone using many addresses could still
spend up to the cap, so we would add a bot check such as Cloudflare Turnstile first. We
would also reuse the answer when two descriptions are the same.

**What we would do first:** the email domain, then the paid Gemini tier. Those two limits are hit
on the first busy day. The rest can wait for real numbers.

Report sizes are measured from the code: about 2.5 KB for one workload and 7 KB for three. The
plan limits were checked on 2026-12-20.
