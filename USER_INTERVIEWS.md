# User Interviews

Interview notes. The same three write-ups are in CUSTOMER_CONVERSATIONS.md (the name the brief asked for). Six interviews were held over WhatsApp chat on 18 Dec 2026; three are written up in full below.

---

# Customer Conversations

All three conversations were held over WhatsApp chat (~15 min each) on 18 Dec 2026.
Quotes are copied word for word from the chats. Shared with permission, initials only.

## 1. A.M. — CTO, legal-tech startup

Stage: Seed-funded, 9 people, ~40 paying customers · LLM spend: ~$6–9k/month (~22% of revenue)

A.M. runs OpenAI, Anthropic and Gemini side by side: a Sonnet-class model for long documents, a mini model for routing, Flash for OCR cleanup. Routing saved them ~35%. But when they moved extraction to a cheaper model, accuracy dropped 6 points and they rolled it back within a week. A 4,000-page upload plus a retry loop once cost $2.1k in two days. They now cap spend per client, cache prompts (~40% cut) and batch overnight.

> "Moving extraction to a cheaper model cost us 6 points of accuracy. Two customers flagged errors and we rolled it back within a week."

> "A customer uploaded 4,000 pages at once and our retry loop on timeouts tripled the tokens. $2,100 in two days. Now every customer has a spending cap."

> "Show it on my test set, not a public benchmark. Also response time, failures on long documents, and whether it keeps our output format. 60% means nothing if accuracy drops 3 points."

**Most surprising:** A cheaper model "working" in a demo still failed in production. To him, savings only count if accuracy holds on his own test set.

**What it changed:** The results page now flags the quality risk of each switch and recommends testing on your own data before you move, instead of presenting the cheapest model as a sure win.

## 2. R.K. — Head of Product, D2C home-goods brand (agency-built setup)

Stage: Profitable, ~120 staff (non-tech) · LLM spend: $3k budget, spiked to $14k in a sale month

R.K.'s agency defaulted to the top model and nobody watched the bill. Every chat message sent the full history plus the product catalogue, and 20k product descriptions were rewritten daily. Caching and batch pricing were never mentioned to him. After the spike he moved descriptions to a cheaper model, and quality held up.

> "The chatbot sent the full chat history and the whole product catalogue with every message. An agency script also rewrote all 20,000 descriptions daily instead of only changed ones. We found out three weeks later from the card statement."

> (Asked about caching and batch pricing) "Didn't know they existed until after. The agency never mentioned them."

> "Ask who set up the integration and who watches it. Our answer was 'nobody'. That was the real problem."

**Most surprising:** The person paying the bill had never heard of caching or batch pricing. The agency made the choices, and no one owned the cost.

**What it changed:** Each lever gets a one-line plain-English explanation, and the report is written so a non-technical owner can forward it to their agency.

## 3. S.Q. — ML Engineer, B2B SaaS

Stage: Series B, ~200 staff · LLM spend: ~$20k/month team-wide (~$3–5k on her projects), plus self-hosted GPUs

S.Q. already uses caching and the 50% batch discount, and self-hosts some models on GPUs (~70% cheaper at scale, though GPU and engineering time aren't free). An agent loop once ran overnight and cost $1.8k, so she added step limits and caps. She judges any savings tool on its method: does it account for caching, retries and output length?

> "Moving classification to our own GPUs is about 70% cheaper at our volume, but it cost a GPU and an engineer's time. Not free."

> "An agent got stuck calling tools in a loop overnight: $1,800. Now every run has a step limit and a budget cap."

> "Switching models isn't free; the testing often costs more than the saving."

**Most surprising:** Even someone who knows every lever got hit by a $1.8k spike. Big bills came from mistakes, not from list prices.

**What it changed:** The engine's assumptions (cache hit rate, routing share, lever order) are shown on the results page, and a migration/testing-effort estimate is subtracted from savings to show real payback.
