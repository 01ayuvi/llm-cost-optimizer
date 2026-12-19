# Rightsize

Rightsize shows a team what its LLM bill should be. Describe your workload in plain English, and
it works out what you spend today, which changes would cut the bill (a cheaper model, routing,
caching, batch) and what each one risks. It is for engineering leads and CTOs at startups
spending about $2k–$20k a month on LLM APIs, and for non-technical owners who pay the bill.

**Live site:** https://llm-cost-optimizer-khaki.vercel.app

**Demo video:** [LINK]

## Screenshots

![The workload form with the plain-English box](docs/screenshots/1-form.png)

![The results page with monthly spend and annual savings](docs/screenshots/2-results.png)

![A shared public report](docs/screenshots/3-shared-report.png)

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
npm test             # all 67 tests, no keys needed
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

TODO

## Known limitations

- **Report emails only reach the project owner.** We have no verified domain, so we use
  Resend's test sender, which only delivers to the address of the Resend account. For everyone
  else, the report and lead are still saved, and the page says the email failed and shows the
  link to copy. To fix it, verify a domain in Resend and set `RESEND_FROM`.
- **The plain-English box can be busy.** Gemini's free tier allows 15 requests a minute, shared by
  all visitors. Above that, the page says the AI is busy and the manual form still works.
- **"Saved on" uses UTC.** A report saved before 5:30 AM in India shows the previous day.
- **Price alerts and call requests get no follow-up email yet.** They are stored in the `leads`
  table (`price_alert`, `call_requested`). Someone has to read the list and write to people.
- **Very long prompts are priced on the average.** Some models cost more per token above a certain
  prompt length. We compare your average prompt length with that limit, so a workload that
  mixes short and very long prompts is an estimate.
- **A missing report returns status 200, not 404.** The page says the report was not found and
  tells search engines not to index it. Next.js starts sending the page before the database
  answers, so it is too late to change the status.

## Documents

| Engineering | Business |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md): how it works and why | [GTM.md](GTM.md): who it is for and how to reach them |
| [TESTS.md](TESTS.md): every automated test | [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md): what a customer is worth |
| [PRICING_SOURCES.md](PRICING_SOURCES.md): every price, with its official source | [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md): three real conversations |
| [MODEL_TIERS.md](MODEL_TIERS.md): quality tiers, with evidence | [LANDING_COPY.md](LANDING_COPY.md): headline, offer and FAQ |
| [PROMPTS.md](PROMPTS.md): the AI prompt and schema | [METRICS.md](METRICS.md): what we would measure |
| [BUILD_LOG.md](BUILD_LOG.md): what was built each day | [RETRO.md](RETRO.md): what went well and what did not |
