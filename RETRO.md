# Retrospective

## 1. The hardest bug: a "cheaper" model that raised the bill

While checking the routing rules, Claude Code ran a sweep of 1,836 "must stay frontier" cases. It
showed that routing made the final cost higher in 17 of them. I'd assumed that if a model
has a lower list price, moving traffic to it always saves money. So I added a rule:
only apply routing if it lowers the final cost. When Claude Code applied the same check
to model switches, it found a worse case: the engine moved a Claude Haiku 5.5 workload
to Ministral, and the monthly cost went from $0.74 to $2.03.

The cause was the order of the calculation. The engine picked the "cheapest" model by
list price first, and only then applied caching and batch discounts. A model with a
lower list price but weaker or no caching and batch discounts could end up more
expensive once those were counted. The comparison was right on paper and wrong in
reality.

The fix was to compare models on their final cost, after caching and batch, not on list
price. Then we added a test that runs thousands of combinations and fails if any lever
ever has negative savings. What I learned: in a cost tool, "cheaper" has to mean cheaper
at the end of the whole calculation. A test that sweeps many inputs catches what a
handful of hand-written examples miss.

## 2. A decision I reversed: how routing works

My first rule for routing was simple: if the engine didn't switch the model, send 30% of
requests to the provider's smallest model. It looked like free savings. When we added quality
tiers, Claude Code pointed out the problem: a "good enough" workload could still have almost a
third of its traffic sent to a budget model that our own tiers said wasn't good enough, and for
code or agentic tasks some of those models score close to 0% on benchmarks.

That changed my mind because it broke the promise the tool makes: we never recommend
below the quality you ask for. I reversed the rule in three steps. First, routing only
applies to "must stay frontier" workloads, since other workloads are already covered by
switching models. Second, the easy 30% goes to the cheapest model that is at least "good
enough" for that task. Third, routing only happens if it actually lowers the final cost.
Some savings numbers went down. But every number is now one I can defend, and in my
customer conversations every person said they'd distrust a tool that shows big savings
without proof.

## 3. How the intake prompt evolved

The prompt asks Gemini for two things: the workload rows, and a list called "stated", naming the
fields the user gave directly. Everything else gets an "inferred" badge, so people know what to
check. The prompt already said to leave out anything guessed or matched loosely.

This input broke it in our first tests with the real model: "RAG over our docs with Mistral, 2
million queries monthly. Plus gemini flash does OCR cleanup on 10k pages a day". The user only
named a provider, Mistral. Gemini picked Mistral Large 4, which is a fair guess, but then listed
the model as stated. It did the same with "gemini flash", which it turned into Gemini 3.8 Flash.
Both guesses would have appeared as facts, and the model decides the price, so it is the worst
field to get wrong quietly.

We didn't fix it with more prompt wording, because the rule was already there and the model had
ignored it. We fixed it in code. The app now checks that the model's name and version are really
in the user's text. If not, the field is marked as inferred, whatever Gemini says. A test covers
it: "We use Opus 4.8" counts as stated, "We use Opus" does not.

So the honest answer is that the prompt's wording did not change after the first version. What
changed was how far we trust the answer. The same testing made us send Gemini a simpler schema,
because it refused the full one with "too many states", and check the limits in code instead.

## 4. How I used AI coding tools

I used Claude Code in my terminal for most of the code: the cost engine, tests, UI, the
AI intake, database migrations and email. I used Claude in chat to plan each day, break
the brief into steps, draft documents, and review what Claude Code produced.

What I didn't hand over: the customer conversations (I ran them myself; quotes are
copied word for word from the chats), my build log hours and "stuck on" entries, and
the final call on trade-offs. I also didn't trust prices blindly. Prices had to come from
official pages with a link, and Claude checked Anthropic's prices against the official page.
The demo voiceover was generated with Clipchamp text-to-speech; I recorded the screen and wrote
the script.

AI was wrong several times. Claude Code's first commit for the test setup went in without
Vitest installed; it caught and fixed that itself before pushing. My GTM draft quoted "prove it
on my data", words nobody actually said, and mentioned 6 interviewees when only 3 were written
up. Claude Code caught both by comparing it with CUSTOMER_CONVERSATIONS.md. A landing-page FAQ
draft promised a feature the app doesn't have, which we removed. And the one I'm proudest of:
reviewing the live results page, I noticed a workload with 70% repeated input said "cache the 55%
that repeats". The maths was right. The most likely cause was that the arrow key, pressed to
scroll, was still moving a slider. Testing the live site, I also clicked "Fill in the form" on
what looked like a filled-in plain-English box and got "Add a bit more detail". The box was
empty: the example was placeholder text that looked like real input. We made the hint lighter
and italic, started it with "For example:", and added a "Try the example" button that really
fills the box. The habit I built: never trust "done", check it on GitHub and
on the live site.

## 5. Self-rating

- **Discipline: 7/10.** I lost the first two days, one to exams and one because I hadn't read the brief, but committed every day after and kept the build log honest, including the two days with zero hours.
- **Code quality: 7/10.** 73 tests and green CI, with the cost engine kept separate from the UI and the AI, but much of the code was written with AI and I'm still learning parts of it.
- **Design sense: 7/10.** The results page is clear and the site scored 98 for performance and 100 for accessibility on Lighthouse mobile on 19 December, but I relied on AI for the visual design.
- **Problem-solving: 7/10.** I caught real issues by checking the live site, such as the 55% and 70% mismatch, though AI found several of the deepest bugs, including the model switch that raised the bill.
- **Product thinking: 8/10.** The interviews changed the product: migration cost, honest "don't switch" verdicts and a numbers-only privacy promise all came from them.
