# Go-To-Market

## Target user
**Engineering lead or CTO at a seed-to-Series-A startup (5–50 people) where LLM calls are
part of the product, spending $2k–$20k a month on APIs.** At this stage the bill is big
enough to hurt gross margin but nobody owns it full time. One interview matched this
closely: a legal-tech CTO spending ~22% of revenue on APIs. An ML engineer at a larger
Series B company (~$20k/month) had the same problems.

Secondary user: a **non-technical owner whose AI features were built by an agency**. One
D2C head of product went from a $3k budget to a $14k bill and found out from the card
statement. These users don't know the levers exist, so a plain-English tool helps most.

## The moment they need this
Three triggers came up repeatedly:
1. **A bill spike.** Every interviewee had one ($1.8k agent loop, $2.1k retry storm, $14k
   sale month). The next morning they search "OpenAI bill too high", "reduce LLM API cost",
   "LLM cost calculator".
2. **A model retirement notice.** GPT-4o and GPT-4.1 shut down on 14 Jan 2027, so teams must
   switch anyway. They search "GPT-4o replacement", "GPT-4o deprecation what to use".
3. **A margin question** from a founder or investor: "what does each customer cost us?"

## Where they spend time
- Hacker News (Show HN), r/OpenAI, r/LocalLLaMA, r/LangChain
- Latent Space (newsletter + Discord), TLDR AI newsletter
- LangChain and LlamaIndex Discord servers
- X lists of AI engineers and founders building in public
- India: Bengaluru AI/GenAI meetups and Hasgeek events (many of our users are here)

## First 100 users in 30 days, no paid budget
1. **Week 1, retirement hook:** "Show HN: GPT-4o shuts down 14 Jan. See the cheapest
   replacement for your workload." Same post adapted for r/OpenAI and X. Timely, useful,
   not an ad. Target: 40 users.
2. **Answer bill-spike threads** on Reddit, HN and Discord with a real worked example and a
   link to a shared report (not a sales pitch). Target: 20 users.
3. **Warm network:** our 6 interviewees (3 written up in CUSTOMER_CONVERSATIONS.md) plus
   their teams run their real workloads and get their report. Ask each to forward it to one
   peer. Target: 15 users.
4. **Agencies:** one AI agency manages many client bills (our D2C case). Offer agencies a
   free report to show clients. Target: 3 agencies, 15 users.
5. **Built-in growth loop:** every saved report has a public link and a preview image
   showing the savings figure. Users who find big savings share it. Target: 10+ users.

## A channel only Meterline can use
**Meterline's routing gateway already sees real traffic.** Every gateway trial user gets an
automatic Rightsize report built from their actual request volumes and token counts, with
no manual input. This answers the top objection from our interviews ("Show it on my test
set, not a public benchmark.") without anyone uploading prompts to an unknown website,
because the data already sits with a vendor they chose. No independent calculator can do this.

## Good week-1 numbers (targets, not results)
| Metric | Target |
|---|---|
| Visitors | 1,500 |
| Reports run | 400 (~27% of visitors) |
| Reports saved with email | 60 (15% of reports) |
| Shared report links | 20 |
| "Talk to Meterline" requests | 8 |
| Qualified sales conversations | 2 |

If fewer than 10% of visitors run a report, the landing page or the input form is the
problem, not distribution.
