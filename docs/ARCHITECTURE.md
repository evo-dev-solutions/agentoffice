# Architecture

AgentOffice is a static TypeScript app bundled by esbuild. No framework, no backend.

```
src/main.ts         controller: loop, board, timeline, team strip, dialogs, replay, AI wiring
src/sim/engine.ts   deterministic tick-based team simulation (1 tick = 1 simulated minute)
src/sim/briefs.ts   project briefs (backlogs) in English and French
src/ui/office.ts    canvas renderer: rooms, desks, walking agents, rings, bubbles
src/ai.ts           optional Claude client (user key), prompt, limits
src/i18n.ts         English / French dictionaries, including every message template
```

## Simulation

Each agent has an activity with a start and an end. Every tick the engine:

1. finishes activities that reached their end and applies their effects (a story is written, a PR opens, a review requests changes, a test finds a bug, a pipeline step passes or flakes);
2. advances the project phase when its exit condition holds (kickoff → planning → design → build → release → retro → done);
3. lets idle agents decide what to do next with simple rules (developers pull from To do within their WIP limit, rework comes back to its author, the architect or a peer reviews, the tester tests, DevOps runs the pipeline).

Randomness (durations, review outcomes, bugs, flaky smoke tests, coffee breaks) comes from a mulberry32 generator **stored inside the state**, so the same brief, configuration and seed always produce the same project, and snapshots replay exactly. A snapshot is taken every five simulated minutes; replay renders the nearest one.

Peer review needs two developers: with one, the architect reviews, so the workflow cannot deadlock. The unit tests run every brief to completion and check phase order, determinism, team-size effects and manual assignment.

## Simulated vs real AI

By default **no language model is involved**: messages are templates filled with real simulation data. With an Anthropic key, selected messages (kickoff, stories, design note, questions, answers, bugs, change requests, wrap-up) are rewritten by Claude from the template draft. Decisions and timing stay simulated, which keeps runs reproducible and comparable. The UI badge says which mode is active, and AI-written messages carry an **AI** tag.
