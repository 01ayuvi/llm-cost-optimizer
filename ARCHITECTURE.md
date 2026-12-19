# Architecture

## Cost engine notes

### Quality tiers decide which models can be recommended

Each model has a tier for each task type: `frontier`, `good_enough`, `budget` or
`not_suitable`. Each quality requirement accepts its own tier and anything better.

`not_suitable` is below every requirement, so even "cheapest that works" never picks it.
Without it, the engine recommended the cheapest model for everything, including a model
that scored 0% on a coding benchmark. The cut-offs and sources are in `MODEL_TIERS.md`.

The engine only looks for savings. If someone already uses a model below their
requirement, it does not recommend paying more for a better one.
