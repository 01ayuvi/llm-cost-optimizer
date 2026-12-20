# Dev log

Daily progress and hours are in BUILD_LOG.md (format required by the brief). This file is the technical log: key engineering changes, bugs and fixes, in order, with commit hashes.

Dates are commit dates. Test counts are the number of automated tests in the repo after
that commit.

## 2026-12-17: setup

- `3cfc347` Next.js app (App Router, TypeScript, Tailwind) with the required docs as stubs.
  The assignment PDF is git-ignored.
- `a431ca6` Build log for days 1–3.

## 2026-12-18: cost engine and CI

- `641b021` Vitest, plus `test`, `lint` and `typecheck` scripts. Vitest 5 needed
  `@types/node` 22 to match the Node 22 runtime.
- `aba5a77`, `1339aaa` Deterministic cost engine. Levers are applied in a fixed order: cheaper
  model, routing, caching, batch. No LLM is involved in any calculation.
- `f950d74` First tests, including the no-double-counting test: the lever savings must add
  up to exactly current cost minus optimized cost. **8 tests.**
- `17cb2f5` GitHub Actions CI: lint, typecheck and tests on every push to `main`.
- `c6999fd` Real model prices, each with a link to the official pricing page. **11 tests.**
- `1d6bc22` **Fix:** some models charge more per token above a prompt-length threshold. The
  engine now uses the long-context price when the average input is over it. **12 tests.**
- `a3ac99e` More current models. **14 tests.**

## 2026-12-19: quality tiers, UI, AI intake

- `308bf94` Quality tiers per model and task type, with sources. **16 tests.**
- `dd2344e` A "not suitable" tier: "cheapest that works" never picks a model that fails the
  task. **17 tests.**
- `dabf8df` Routing changed: only "must stay frontier" lines are routed, and only to a
  model that is at least "good enough" for the task. **18 tests.**
- `95d0e50` **Bug:** routing could make the final cost higher (17 of 1,836 "must stay
  frontier" cases in a sweep). **Fix:** routing is applied only when it lowers the final
  cost. **20 tests.**
- `b694283` **Bug:** the same problem in model switches, and worse. The engine moved a
  Claude Haiku 5.5 workload to Ministral and the monthly cost went from $0.74 to $2.03,
  because it picked the model by list price and applied caching and batch afterwards.
  **Fix:** compare models on final cost, after caching and batch. A test runs every model ×
  task × quality level × 9 workload shapes and fails if any lever has negative savings.
  **21 tests.**
- `9038cc5` Top three model options per line, with a flag for thin benchmark evidence.
  **22 tests.**
- `8373db1` Workload form logic and report totals, with tests. **33 tests.**
- `fcb5bd8` **Fix:** ties in cost now go to the current provider, and models below the
  needed quality are flagged. **35 tests.**
- `71f3a52`, `8ed1dcc` Results page (savings chart, risk notes, migration payback) and the
  workload form, saved across reloads. **Bug:** a commit silently failed because git
  rejected the public folder, so the homepage was not pushed with the results page. It was
  caught because `git status` still showed the homepage files as uncommitted; they went in
  with `8ed1dcc`.
- `5ed700a` App named Rightsize.
- `1193418` Supabase migration with row level security: only the server can read or write.
- `9f461d7` Plain-English intake: Gemini's reply is validated before it fills the form.
  The model's name and version must really appear in the user's text to count as "stated";
  otherwise the field is marked "inferred". **49 tests.**
- `0f028d1` Intake API route with a per-visitor rate limit and a $2 daily AI spend cap.
  **52 tests.**
- `5c6a796` The plain-English box, with a review step and "inferred" badges.
- `7fe9c21` **Bug (found on the live site):** a workload with 70% repeated input said
  "cache the 55% that repeats". The arrow key pressed to scroll the page was still moving a
  focused slider. **Fix:** the slider lets go of focus after a drag; keyboard use still
  works. Each workload card now also shows its inputs.
- `140f6bf` Warning when a model in use is being shut down. **56 tests.**

## 2026-12-20: leads, sharing, 404, performance

- `a237bae`, `87243d8` Lead capture: save a report, ask for a call, or sign up for price
  alerts. Stored in Supabase; the report link is emailed with Resend. **67 tests.**
- `3c08719`, `db3963d` Public report page with share buttons, link preview images and
  social meta tags. It never shows the email or company.
- `4eaa942` **Bug:** a link to a missing report showed the "not found" page but answered
  "200 OK", because Next.js streams the page and sends the status before it knows the report
  is missing. **Fix:** a check in `src/proxy.ts` runs before the page renders and sends
  missing reports to a page that always answers 404. A database outage is not treated as a
  missing report. **71 tests.**
- `bacbe0f` **Performance:** the cost engine, results, chart, lead form and sharing are now a
  separate download, which starts when someone first scrolls, taps or types. Side-by-side
  Lighthouse runs of the old and new code gave the same median, so the earlier drop was
  mostly the test machine being busy.
- Business and engineering docs (`1e7529c` to `7765fd0`, `471268a`).

## 2026-12-21: final fixes

- `542e481` Product screenshots.
- `1295682` **Bug (found testing the live site):** the example in the plain-English box
  looked like real input, so "Fill in the form" was clicked on an empty box. **Fix:** the
  hint is lighter, italic and starts with "For example:", and a "Try the example" button
  fills the box without sending it. **73 tests.**
- `4c144b1`, `5c705c0`, `4861049` README (screenshots, demo video, PageSpeed results), retro
  and build log.

## CI and tests over time

| Date | Tests at end of day |
|---|---|
| 2026-12-17 | 0 |
| 2026-12-18 | 14 |
| 2026-12-19 | 56 |
| 2026-12-20 | 71 |
| 2026-12-21 | 73 |

CI has run on every push since `17cb2f5` (18 December): 35 runs before this file, all
passing.
