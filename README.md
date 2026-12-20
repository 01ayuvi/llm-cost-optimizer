# Rightsize

Rightsize shows a team what its LLM bill should be. Describe your workload in plain English, and
it works out what you spend today, which changes would cut the bill (a cheaper model, routing,
caching, batch) and what each one risks. It is for engineering leads and CTOs at startups
spending about $2k–$20k a month on LLM APIs, and for non-technical owners who pay the bill.

**Live site:** https://llm-cost-optimizer-khaki.vercel.app

**Demo video:** https://drive.google.com/file/d/1-QF0ieFOzhfGZroLT_XBU7s2o5DU_BIk/view?usp=sharing
(Voiceover generated with Clipchamp text-to-speech; screen recording and script by me.)

**Example public report:** https://llm-cost-optimizer-khaki.vercel.app/r/jQiVPJDxPOF9jQiZ

**Performance:** PageSpeed Insights, mobile, on 20 Dec 2026: 100 Performance, 100 Accessibility,
100 Best Practices, 100 SEO.
[See the report](https://pagespeed.web.dev/analysis/https-llm-cost-optimizer-khaki-vercel-app/cms5rebkjqaff3nki1xbkh?form_factor=mobile)

## Screenshots

**1. The form.** Describe the workload in plain English, and the AI fills in the form below for
you to check. Fields it guessed are marked "inferred".

![The workload form with the plain-English box](docs/screenshots/1-form.png)

**2. The results.** Annual savings, today's bill against the optimized one, and where each dollar
of savings comes from.

![The results page with monthly spend and annual savings](docs/screenshots/2-results.png)

**3. The shared report.** A public link that shows the models, volumes and savings, but never the
email or company.

![A shared public report](docs/screenshots/3-shared-report.png)

**4. The Meterline offer.** Shown with the results: Meterline's gateway does the switching, plus
an extra 20% off for committed usage.

![The Meterline offer and the save-report form](docs/screenshots/4-meterline.png)

## Quick start

You need [Node.js](https://nodejs.org) 22.12 or newer (CI uses version 22).

### Install and run on your computer

```bash
git clone https://github.com/01ayuvi/llm-cost-optimizer.git
cd llm-cost-optimizer
npm install
npm run dev
```

Open http://localhost:3000. The calculator works with no keys at all. The keys below turn on the
plain-English box, saving and emails.

### Environment variables

Put these in a file called `.env.local` on your machine and in the Vercel project settings.
Never commit them. They are only read on the server.

| Name | Used for | If it is missing |
|---|---|---|
| `SUPABASE_URL` | Saved reports, leads, rate limits, the daily AI spend cap | The calculator works; saving and the plain-English box do not |
| `SUPABASE_SECRET_KEY` | Same as above | Same as above |
| `GEMINI_API_KEY` | The plain-English box (the database is needed too) | The manual form still works |
| `RESEND_API_KEY` | Emailing the report link | The report is saved and the link is shown on screen |
| `RESEND_FROM` (optional) | Sender, such as `Rightsize <reports@yourdomain.com>` | Resend's test sender is used |

### Set up the database

1. Create a project on [Supabase](https://supabase.com).
2. Open the SQL editor and run the files in `supabase/migrations`, in this order:
   1. `20261219000000_initial.sql` (run it once)
   2. `20261220000000_lead_requests.sql`
3. Copy the project URL and the secret key into the two `SUPABASE_` variables. Use the secret
   key, not the public one, because the public one cannot read or write anything here.

### Run the tests

```bash
npm test             # all 73 tests, no keys needed
npm run lint
npm run typecheck
```

### Deploy

1. Push the repo to GitHub and import it in [Vercel](https://vercel.com/new). It detects Next.js,
   so the build settings can stay as they are.
2. Add the environment variables above in the project settings, then deploy.
3. If your address is different from ours, change `SITE_URL` in `src/lib/site.ts`. Report links
   and emails use it.
4. Every push to `main` now deploys again.

## Decisions

1. **Subtract the cost of switching from the savings.**
   Two of the people I interviewed said switching models costs real engineering time:
   prompt rewrites, retesting, security reviews. One rolled back a cheaper model after a
   6-point accuracy drop. So the results page has an editable migration estimate (default
   24 hours × $75), subtracts it from the first-year savings and shows payback time.
   Trade-off: the big headline number is still before this cost, so people see a second,
   smaller number below it, but it's one an engineering lead will believe.

2. **Ask for numbers only, never prompts, logs or API keys.**
   Everyone I spoke to would give an email but not their data, and one fintech engineering
   manager I interviewed (not among the 3 written up) needs a 3-month security review for
   any vendor. So the tool works from models, volumes and token counts, or a short
   description that the AI turns into those numbers.
   Trade-off: we can't test real quality on the user's prompts (the live spot-check bonus
   would need that), so we show risk notes and tell people to test before switching.

3. **Routing only for "must stay frontier" workloads, and never below "good enough".**
   Routing sends the easy requests, which we assume are 30% of traffic, to a cheaper model.
   Other workloads are already covered by switching models, and sending traffic below the
   user's quality need would break the tool's main promise. Routing also only applies when
   it lowers the final cost. Trade-off: smaller savings on some workloads, but every number
   is defensible.

4. **Assume list prices for the current bill.**
   We don't know if a user already caches, batches or has a negotiated discount, and
   asking would make the form longer. So "today" is list price, and the Assumptions panel
   says real savings will be lower if they already use these levers. Trade-off: savings
   can be overstated for teams that are already efficient. We say so on the page instead
   of hiding it.

5. **Cap AI spend at $2/day, not the $5 the brief allows.**
   Before each intake call, we set aside the most it could cost, and refuse the call if that
   would pass the cap. The real cost, from token counts and our own prices, replaces it
   afterwards. Estimates can be off, and the cap resets at midnight UTC, so someone could
   spend $2 just before and $2 just after. That is $4, still under $5. When the cap is hit,
   the AI box switches off until midnight UTC and the manual form keeps working.
   Trade-off: on a busy launch day, some visitors won't get the plain-English box.

## Known limitations

- **Report emails only reach the project owner.** We have no verified domain, so we use
  Resend's test sender, which only delivers to the address of the Resend account. For everyone
  else, the report and lead are still saved, and the page says the email failed and shows the
  link to copy. To fix it, verify a domain in Resend and set `RESEND_FROM`.
- **Report emails from Resend's test domain may land in spam.**
- **The plain-English box can be busy.** Gemini's free tier allows 15 requests a minute, shared by
  all visitors. Above that, the page says the AI is busy and the manual form still works.
- **"Saved on" uses UTC.** A report saved before 5:30 AM in India shows the previous day.
- **Price alerts and call requests get no follow-up email yet.** They are stored in the `leads`
  table (`price_alert`, `call_requested`). Someone has to read the list and write to people.
- **Very long prompts are priced on the average.** Some models cost more per token above a certain
  prompt length. We compare your average prompt length with that limit, so a workload that
  mixes short and very long prompts is an estimate.

## Documents

| Engineering | Business |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md): how it works and why | [GTM.md](GTM.md): who it is for and how to reach them |
| [TESTS.md](TESTS.md): every automated test | [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md): what a customer is worth |
| [PRICING_SOURCES.md](PRICING_SOURCES.md): every price, with its official source | [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md): three real conversations |
| [MODEL_TIERS.md](MODEL_TIERS.md): quality tiers, with evidence | [LANDING_COPY.md](LANDING_COPY.md): headline, offer and FAQ |
| [PROMPTS.md](PROMPTS.md): the AI prompt and schema | [METRICS.md](METRICS.md): what we would measure |
| [BUILD_LOG.md](BUILD_LOG.md): what was built each day | [RETRO.md](RETRO.md): what went well and what did not |
| [DEVLOG.md](DEVLOG.md): engineering changes, bugs and fixes, with commits | [USER_INTERVIEWS.md](USER_INTERVIEWS.md): the same interview notes, for the submission form |
