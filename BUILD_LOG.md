# Build Log

## Day 1 -- 2026-12-15

**Hours worked:** 0

**Shipped today:** Nothing.

**Learned:** --

**Stuck on:** --

**Tomorrow:** --

Reason: Hadn't read the brief yet

## Day 2 -- 2026-12-16

**Hours worked:** 0

Reason: Hadn't opened the brief because I had exams.

## Day 3 -- 2026-12-17

**Hours worked:** 0.5

**Shipped today:** Installed Claude Code, scaffolded Next.js + TypeScript + Tailwind app, created all required doc stubs, first push to GitHub.

**Learned:** How the Next.js App Router maps folders to pages; how to fix PATH on Windows.

**Stuck on:** `claude` not recognized after install (PATH issue), fixed it.

**Tomorrow:** Customer outreach, start the cost engine with tests.

## Day 4 -- 2026-12-18
**Hours worked:** 5
**Shipped today:**
- Ran user interviews over chat with 6 people who use LLM APIs (legal-tech CTO,
  fintech engineering manager, D2C brand, ML engineer, freelancer, IT services dev).
- Started the cost engine: typed models/workload lines, levers applied in a fixed order
  (downgrade → routing → caching → batch → Meterline 20%), with Vitest tests including
  a no-double-counting test.
- Added GitHub Actions CI (lint, typecheck, tests).

**Learned:**
- Nobody trusts a "save 60%" claim. Every person wanted proof on their own data,
  with latency and output format intact.
- The cost of switching (prompt rewrites, retesting, security reviews) can eat the
  savings. One CTO rolled back a cheaper model after a 6-point accuracy drop.
- People will give an email but not prompts, logs or API keys. The tool should only
  ask for numbers.
- Big bill spikes usually came from mistakes (full chat history in every message,
  retry loops), not from the model price itself.

**Stuck on:**
- Getting people to reply or agree to talk.
- One interviewee (IT services dev) had no view of the bill, so I'll leave him out
  of the write-up.

**Tomorrow:**
- Write up 3 conversations (P1, P3, P4) with real quotes.
- Add real prices with official source links (PRICING_SOURCES.md) and model tiers
  (MODEL_TIERS.md).
- Build the workload form and results page.
- Add an honest "don't switch" verdict and a migration-cost line, based on the interviews.

## Day 5 -- 2026-12-19
**Hours worked:** 9
**Shipped today:**
- Wrote up three customer conversations (CUSTOMER_CONVERSATIONS.md).
- Rated 18 models on 6 task types, with a source for every placement (MODEL_TIERS.md).
- Added a "not suitable" floor, so "cheapest that works" never picks a model that fails
  the task. Routing now follows the tiers: only "must stay frontier" lines are routed,
  to a model that is at least good enough.
- Fixed a bug where routing or switching models could raise the bill. One switch took it
  from $0.74 to $2.03. The engine now compares final costs, after caching and batch.
- Built the workload form (saved across reloads) and the results page: savings chart,
  top 3 models per line, risk warnings, migration cost with payback time, and a visible
  assumptions panel.
- Deployed to Vercel. Lighthouse mobile: Performance 98, Accessibility 100,
  Best Practices 100, SEO 91.
- Named the app Rightsize.

**Learned:** Quality tiers need cut-offs set before you look at models, or you end up bending the rules for each one.
Leaderboards don't test classification or summarisation directly, so some tier placements have to be judgment calls, and it's better to say so openly.

**Stuck on:** A commit silently failed because git rejected the public folder, so the
homepage wasn't pushed. Claude Code caught it by checking a clean build; I learned to
check GitHub after every push instead of trusting "done".

**Tomorrow:**
- AI plain-English intake.
- Supabase + Resend email.
- Shareable report URL with OG image.
- Rate limits and spend cap.
- Business docs.
