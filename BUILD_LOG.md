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
