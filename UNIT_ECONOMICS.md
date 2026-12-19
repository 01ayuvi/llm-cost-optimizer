# Unit Economics

All numbers are assumptions, stated so they can be challenged.

## What a converted customer is worth to Meterline
- Typical customer: a startup spending **$8,000/month** on LLM APIs after optimisation (within
  our $2k–$20k target; our legal-tech interviewee spends $6–9k and already routes, caches and
  batches).
- Meterline sells committed capacity at 20% off list. We assume Meterline buys capacity
  ~30% below list, so its **gross margin is ~10 points of list price**: ~$800/month,
  or **$9,600/year** gross profit per customer.
- Contract: 12-month commitment. Assume 70% renew, so expected lifetime ≈ 1 / (1 − 0.7)
  ≈ 3.3 years.
- **Lifetime gross profit ≈ $9,600 × 3.33 ≈ $32,000 per customer.**
- Note: customers who also adopt the routing gateway spend less over time (that's the
  point), so we use the post-optimisation bill, not today's bill.

## Customer acquisition cost by channel (no paid budget, so CAC = time)
Valued at $40/hour of founder or engineer time.

| Channel (from GTM.md) | Hours/month | Customers/month | CAC |
|---|---|---|---|
| Show HN + Reddit + X posts | 20 | 1 | $800 |
| Answering bill-spike threads | 15 | 0.5 | $1,200 |
| Warm network + referrals | 10 | 0.5 | $800 |
| Agency partnerships | 20 | 1 | $800 |
| Gateway auto-reports (Meterline-only) | 5 (built once) | 1 | $200 |
| Sales calls (all channels) | 2 hours per closed deal | — | +$80 each |

Blended CAC = 70 hours × $40 ÷ 4 customers + $80 ≈ **$780**. LTV:CAC ≈ 41:1. Even if
lifetime value is 3× too high and CAC is 3× too low, it stays above 4:1.

This is the best case: 4 customers a month needs ~890 reports a month at the rates below. At
~160 reports, the same hours bring ~0.7 customers, so CAC is ~$4,000 and LTV:CAC ≈ 8:1.

## Conversion rates needed
Funnel: report run → call booked → paying customer.
- Of reports run, ~15% show savings > $1,000/month (eligible for a call).
- Of those, 15% book a call → **2.25% of reports book a call**.
- Of calls, 20% become paying customers → **0.45% of reports become customers**.
- So **~220 reports = 1 customer**.

Break-even: one customer ($9,600 first-year gross profit) covers the ~$780 CAC and
tool costs (LLM at most ~$60/month at the $2/day cap, plus hosting) many times over.

Minimum viable: at 0.1% report→customer (1 in 1,000), CAC in time stays below
first-year profit only with ~300 or more reports a month.

## What has to be true for $1M ARR in 18 months
$1M ARR in Meterline revenue (not gross profit) at $8,000/month × 80% (after the 20%
discount) = $6,400/month = **$76,800/year per customer → ~13 customers**.
- 13 customers ÷ 0.45% = **~2,900 reports** over 18 months (~160 reports/month).
- Week-1 target is 400 reports, so the launch alone covers ~14% of the total.
- What must be true:
  1. ~1 in 7 eligible users books a call (needs a strong results page + trust).
  2. 1 in 5 calls closes (needs the gateway to remove migration work, and proof on the
     customer's own data, the top objection in GTM.md).
  3. The tool stays visible after launch: model retirements and price changes create
     repeat "moments" (GTM.md triggers).
  4. Average customer spend holds near $8k/month; customers half that size need 2× the volume.

## Biggest risks in these numbers
- **The $8,000 post-optimisation bill is the riskiest number.** Rightsize often shows very
  large cuts, so many customers could end up well below $8,000 after optimising.
- **Churn before month 18.** With 70% renewal, some early customers leave before then. We
  would need to sign ~14–15 customers (~3,200 reports), not 13.
- **The 20% close rate.** GTM.md expects 8 call requests but only 2 qualified conversations
  in week 1. Closing 20% of all calls means winning 1.6 of those 2.
