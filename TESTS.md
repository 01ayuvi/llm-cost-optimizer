# Tests

73 automated tests in 9 files, written with [Vitest](https://vitest.dev). They need no API
keys and no internet: the AI, the database and the email service are replaced with fakes.

## How to run them

```bash
npm install        # once
npm test           # every test
npx vitest         # run again whenever a file changes
```

To run one file, or one test by part of its name:

```bash
npx vitest run src/lib/engine/calculate.test.ts
npx vitest run -t "no double counting"
```

GitHub Actions runs lint, the type check and `npm test` on every push to `main`
(`.github/workflows/ci.yml`).

| File | Tests | Covers |
|---|---|---|
| `src/lib/engine/calculate.test.ts` | 17 | Cost engine, with made-up prices and answers worked out by hand |
| `src/lib/engine/models.test.ts` | 6 | The real model list: prices, tiers, and the engine run on all of it |
| `src/lib/intake/intake.test.ts` | 14 | Plain-English intake: checking the AI's reply, fallback, limits, cost |
| `src/lib/leads/leads.test.ts` | 11 | Lead form, email, and privacy of the public report |
| `src/lib/report.test.ts` | 12 | Totals, reasons and warnings on the results page |
| `src/lib/workload-form.test.ts` | 4 | The manual form and its saved copy in the browser |
| `src/lib/server/client-ip.test.ts` | 3 | Hashing visitor addresses for the rate limit |
| `src/proxy.test.ts` | 4 | Links to missing reports get a real 404 page |
| `src/components/intake-box.test.tsx` | 2 | The plain-English box shows its example as a hint, not as typed text |

## 1. Cost engine (18 tests)

Run: `npx vitest run src/lib/engine`

### ⭐ The no-double-counting test

**`adds lever savings up to exactly current minus optimized (no double counting)`** in
`calculate.test.ts`. Run it alone with `npx vitest run -t "no double counting"`.

It takes one workload that uses routing, caching and batch together, and checks each saving
against a figure worked out by hand ($3.15, $3.2185 and $2.782875). Then, for that workload and
a second one that switches model, it checks that the four savings add up to exactly "cost today
minus cost after". If any dollar were counted twice, the sum would be too big and the test
would fail. It also checks that Meterline's discount is kept out of the sum.

Two more tests back it up: `prices caching with the new model, not the old one` (below) and
`are never negative, and no switch or routing raises the final cost` (the real model list).

### `src/lib/engine/calculate.test.ts`

| Test | What it covers |
|---|---|
| `computes the current monthly cost from list prices` | The basic sum: requests × tokens × price |
| `downgrades to the cheapest model that meets the quality tier for the task` | The cheapest model is skipped if its tier is too low, and tiers differ by task |
| `never drops below frontier when the user must stay frontier` | Only a cheaper frontier model is allowed |
| `never picks a not-suitable model, even for cheapest that works` | Models that fail a task are never suggested for it |
| `routes only must-stay-frontier lines, to the cheapest good-enough model` | When routing applies, where it goes, and the 30% share |
| `does not switch to a model whose final cost is higher` | A lower list price can lose to a model with cheap caching |
| `skips routing when it would not lower the final cost` | Same check for routing |
| `prices caching with the new model, not the old one` | No saving is claimed on a model we just told the user to leave |
| `applies the batch discount only to the deferrable share` | Work that cannot wait gets no batch discount |
| ⭐ `adds lever savings up to exactly current minus optimized (no double counting)` | See above |
| `returns zero savings, never negative, for an already-cheap setup` | Honest zero, and caching is skipped when it would cost more |
| `uses long-context prices only when the input is over the threshold` | Higher prices for very long prompts, exactly at and above the limit |
| `does not stack batch and caching when the model has no cached batch price` | The cheaper of the two is used, not both |
| `never switches or routes to a legacy model` | Old models can be a user's current model but are never suggested |
| `lists the cheapest models that meet the requirement, cheapest first` | The top-three comparison |
| `prefers the current provider when two models cost the same` | Ties go to the provider that needs less work |
| `rejects shares outside 0-1 and unknown models` | Bad input gives an error, not a wrong number |

### `src/lib/engine/models.test.ts`

| Test | What it covers |
|---|---|
| `are never negative, and no switch or routing raises the final cost` | Every real model × every task × every quality level × 9 workload shapes |

## 2. LLM output validation (6 tests)

Run: `npx vitest run src/lib/intake -t "validating LLM output"`

### `src/lib/intake/intake.test.ts`

| Test | What it covers |
|---|---|
| `accepts a valid reply and marks everything not stated as inferred` | A good reply becomes form lines, with guesses marked |
| `rejects text that is not JSON, or JSON of the wrong shape` | Chatty replies, empty replies and wrong structures |
| `rejects a reply with any missing field` | Removes each field in turn |
| `rejects unknown models, wrong types, extra fields and out-of-range numbers` | Includes a reply that tries to supply a cost, and one with more than 10 lines |
| `does not believe a model was stated unless its name is in the text` | The AI's own claim is checked against the visitor's words |
| `removes the badge once the user edits the field` | An edited value is no longer called a guess |

## 3. Fallback when the AI cannot help (4 tests)

Run: `npx vitest run src/lib/intake -t "handleIntake|callGemini"` (also runs one test from
section 4)

### `src/lib/intake/intake.test.ts`

| Test | What it covers |
|---|---|
| `falls back to the manual form whenever the model cannot help` | Timeout, busy, network failure, invalid reply and nothing understood each give their own message code |
| `never calls the model when a limit is hit, a key is missing or the database is down` | No money is spent when the limits say no or cannot be checked |
| `enforces the length limits on the server` | Too long, too short and non-text input |
| `retries once when Gemini is busy, and counts thinking tokens in the cost` | One retry only, then the "busy" fallback |

## 4. AI cost and settings (4 tests)

Run: `npx vitest run src/lib/intake`

### `src/lib/intake/intake.test.ts`

| Test | What it covers |
|---|---|
| `returns form lines, and replaces the reserved amount with the real cost` | The most a call could cost is set aside first, then corrected |
| `uses the cheapest Gemini model rated good enough for extraction` | The model choice follows our own tiers |
| `asks Gemini not to store what visitors type` | The privacy setting is sent |
| `matches the prompt and schema printed in PROMPTS.md` | The document cannot drift from the code |

## 5. Lead form and email (7 tests)

Run: `npx vitest run src/lib/leads`

### `src/lib/leads/leads.test.ts`

| Test | What it covers |
|---|---|
| `accepts a good form, tidies the text, and needs only an email` | Company, role and spend band are optional |
| `rejects bad input` | 20 bad forms, including a filled-in bot trap, made-up savings and an extra address slipped into the email |
| `flags call requests and price alerts` | Each button stores the right flag |
| `reuses a saved report only when the workload is the same` | One link per report, but a new link after a change |
| `keeps the lead and returns the link when the email fails` | Nothing is lost when the email service is down |
| `stores and sends nothing when a check fails` | Bad form, bot, rate limit, database down |
| `links to the report` | The email holds the right link and wording |

## 6. Public report privacy (4 tests)

Run: `npx vitest run src/lib/leads`

### `src/lib/leads/leads.test.ts`

| Test | What it covers |
|---|---|
| `strips email, company and anything else that is not part of the report` | Plants personal details in the database row and checks none come out |
| `saves the report without personal details, then the lead linked to it` | Email and company are never written to the reports table |
| `describes the saving in one line` | The public headline holds only savings |
| `does not put Resend's reply, which can hold an address, in the error` | No addresses in our logs |

## 7. Tiers and pricing consistency (7 tests)

Run: `npx vitest run src/lib/engine/models.test.ts src/lib/report.test.ts`

### `src/lib/engine/models.test.ts`

| Test | What it covers |
|---|---|
| `matches the prices written in PRICING_SOURCES.md` | Input, output, caching and long-prompt prices of every model |
| `has unique ids, and cache reads are always cheaper than normal input` | Catches typing mistakes in the model list |
| `never recommends a model that has no quality tier for the task` | No tier means no recommendation |
| `match the tables in MODEL_TIERS.md` | Every tier and every "thin evidence" mark, for all six tasks |
| `never lets a line recommend a model below its quality requirement` | Every real model × task × quality level |

### `src/lib/report.test.ts`

| Test | What it covers |
|---|---|
| `has every date and link in PRICING_SOURCES.md, and never recommends those models` | Shutdown dates and their official sources |
| `gives every model a display name` | No raw ids on the page |

## 8. Results page (10 tests)

Run: `npx vitest run src/lib/report.test.ts`

### `src/lib/report.test.ts`

| Test | What it covers |
|---|---|
| `adds up the lines, and lever totals equal the total saving` | No double counting across several workloads either |
| `picks the verdict from the size of the saving` | Over $1,000, normal, under $50, and already efficient |
| `names a new provider only when the company is not already in use` | The "new provider" note |
| `flags thin evidence and higher risk on a budget pick` | Risk notes |
| `never calls a setup efficient when the model is below the quality asked for` | No false comfort |
| `warns when the current model is not suitable, and suggests a stronger one` | Warning on weak models |
| `lists each retiring model once, with its workloads` | The shutdown banner |
| `never says to keep a model that is being shut down` | Wording when there is no cheaper switch |
| `counts only switching and routing as savings the Meterline gateway can deliver` | The offer does not overclaim |
| `subtracts the one-off cost from first-year savings` | Payback after engineering time |

## 9. Manual form (4 tests)

Run: `npx vitest run src/lib/workload-form.test.ts`

### `src/lib/workload-form.test.ts`

| Test | What it covers |
|---|---|
| `turns form text into engine numbers` | "1,200 000" becomes 1,200,000 |
| `rejects empty, negative and non-number values` | Form errors |
| `restores what was saved, and gives every new line a fresh id` | The form survives a page reload |
| `survives broken saved data` | Damaged storage never breaks the page |

## 10. Visitor hashing (3 tests)

Run: `npx vitest run src/lib/server/client-ip.test.ts`

### `src/lib/server/client-ip.test.ts`

| Test | What it covers |
|---|---|
| `never contains the IP, and changes with the secret` | Addresses are never stored in readable form |
| `treats one IPv6 network as one visitor` | Switching address inside one network does not avoid the limit |
| `reads the first address in the header` | Which address is used |

## 11. Missing reports (4 tests)

Run: `npx vitest run src/proxy.test.ts`

### `src/proxy.test.ts`

| Test | What it covers |
|---|---|
| `sends a link to a missing report to the 404 page` | The visitor gets the page that always answers with status 404 |
| `lets a saved report through` | Real reports still open |
| `does not call a report missing when the database is down` | A short outage must not look like a deleted report |
| `runs only for report pages` | The check does not slow down the rest of the site |

## 12. Plain-English box (2 tests)

Run: `npx vitest run src/components/intake-box.test.tsx`

### `src/components/intake-box.test.tsx`

| Test | What it covers |
|---|---|
| `starts empty, with the example marked as a hint` | The box is really empty, and the lighter hint starts with "For example:" |
| `has a separate button that fills in the example without sending it` | "Try the example" fills the box but does not submit the form |

## What is not covered

Apart from the plain-English box, the React components, the database functions and the live services have no automated tests. We
checked them by hand, in a real browser and on the live site.
