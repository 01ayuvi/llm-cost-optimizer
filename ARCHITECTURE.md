# Architecture

## Cost engine notes

### Quality tiers decide which models can be recommended

Each model has a tier for each task type: `frontier`, `good_enough`, `budget` or
`not_suitable`. Each quality requirement accepts its own tier and anything better.

`not_suitable` is below every requirement, so even "cheapest that works" never picks it.
Without it, the engine recommended the cheapest model for everything, including a model
that scored 0% on a coding benchmark. The cut-offs and sources are in `MODEL_TIERS.md`.

Models are compared on final cost, after caching and batch, not on list price. A model with
a lower list price but no caching can cost more in the end, so we do not suggest it.

The engine only looks for savings. If someone already uses a model below their
requirement, it does not recommend paying more for a better one.

### Routing follows the tiers

Routing means sending the easy requests to a cheaper model and keeping the rest where they
are. The rules:

- **When:** only for "must stay frontier" lines. With the other requirements, the downgrade
  step has already moved all traffic to the cheapest model they accept.
- **Where to:** the cheapest model, from any provider, that is at least `good_enough` for
  that task. It must also cost less than the line's main model.
- **Only if it helps:** routing is skipped when the final cost, after caching and batch,
  would not be lower. A cheaper model without caching can otherwise cost more.
- **How much:** 30% of requests (`ROUTING_SHARE`), an assumption we keep low on purpose.

A line can get both a downgrade and routing: first it moves to a cheaper frontier model,
then 30% is routed away from that model. Nothing is counted twice, because the routing
saving is measured from the cost after the downgrade.

Trade-off: routing can add a second provider, which means another API to set up and test.
