# Metrics

Rightsize is a lead-generation tool most people use a few times a year (at a bill spike,
a model retirement, or a pricing change). Daily active users would be the wrong measure.

## North Star: qualified reports per week
**A qualified report = a saved report (email given) showing more than $1,000/month in
savings.**

Why: it captures both sides at once. The user got real value (a big, credible saving
they cared enough to save), and Meterline got a lead worth a sales conversation. Raw
traffic or reports run can grow while neither happens.

## Three input metrics that drive it
1. **Reports run per week** (visitors × completion rate). Driven by distribution (GTM
   channels) and how easy the form and plain-English box are to finish. Target 400 from
   1,500 visitors, ~27% (GTM week-1).
2. **Save rate**: saved reports ÷ reports run. Driven by trust: clear assumptions,
   honest risk notes, sources for every price. Target 15% (GTM week-1).
3. **High-savings share**: reports showing > $1,000/month ÷ reports run. Driven by
   reaching the right audience (teams spending $2k–$20k/month, not hobbyists). Target 15%
   (UNIT_ECONOMICS.md).

Qualified reports ≈ reports run × save rate × high-savings share (roughly, since big
savers are likelier to save). At the week-1 targets: 400 × 15% × 15% = **9 or more**.

## What I'd instrument first
A privacy-friendly event funnel (no prompts, no PII in events):
1. Landing viewed → intake started (plain-English vs manual form)
2. AI intake success / fallback / cap reached (also tells us AI cost and reliability)
3. Results shown, with a savings band (<$50, $50–$1k, >$1k)
4. Report saved → link shared → shared link opened (the growth loop)
5. "Talk to Meterline" requested / price alert signed up

Plus the source of each visit (HN, Reddit, X, warm network, agency, gateway) so CAC per
channel in UNIT_ECONOMICS.md can be checked against reality.

## Numbers that would make me change direction
- **High-savings share below 5% after 4 weeks:** we're reaching hobbyists, not teams
  with real bills. Change channels (more agencies and gateway, fewer Reddit posts).
- **Completion below 10% of visitors:** the landing page or the input is the problem. Lean
  harder on the plain-English box and build the usage CSV import.
- **Save rate below 5%:** people don't trust the numbers. Add the live spot-check
  (compare real outputs on the user's own prompt).
- **10+ calls with zero customers:** the tool works but the Meterline offer doesn't.
  Revisit the pitch before driving more traffic.
