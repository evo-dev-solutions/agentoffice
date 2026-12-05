<div align="center">

# AgentOffice

**A software company run by agents, live in your browser.**

Watch a product owner, an architect, developers, a tester and DevOps plan, build, review, test and ship a project in a virtual office. Assign stories yourself, then replay the whole project.

[**▶ Open the live demo**](https://evo-dev-solutions.netlify.app/agentoffice/) · [Architecture](docs/ARCHITECTURE.md) · [Changelog](CHANGELOG.md)

[![CI](https://github.com/evo-dev-solutions/agentoffice/actions/workflows/ci.yml/badge.svg)](https://github.com/evo-dev-solutions/agentoffice/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-e2643c.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)
![Runtime dependencies](https://img.shields.io/badge/runtime%20deps-0-138a5b.svg)

<img src="docs/screenshot-office.jpg" alt="AgentOffice: the virtual office mid-build, with the kanban board and the team" width="100%">

</div>

> **Agents are simulated by default.** They follow deterministic rules with seeded randomness; no language model is involved. An optional mode lets Claude write their messages with your own API key, and it is clearly labelled.

## Features

|                         |                                                                                                                  |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 🏢 **Live office**      | Meeting room, kanban wall, desks, coffee corner and servers. Agents walk, work, talk and show their progress.    |
| 👥 **Five roles**       | Product owner, architect, 1–3 developers, tester and DevOps, each with its own behaviour.                        |
| 🗂 **Kanban**           | Backlog → To do → In progress → Review → Testing → Done, with rework loops for review changes and bugs.          |
| 🖱 **Assign work**      | Drag a story onto a developer (or use its menu): it goes to them next.                                           |
| 💬 **Timeline**         | Every message, who to whom, when.                                                                                |
| ⚙️ **Configure**        | Pick a brief or write your own; team size, WIP, reviewer, bug and change rates, seed.                            |
| ⏪ **Replay**           | Scrub through a finished project minute by minute, with a summary of duration, bugs, cycle time and utilisation. |
| 🤖 **Optional real AI** | Claude rewrites agents' messages using your Anthropic key; decisions stay simulated.                             |
| 🌍 **English & French** | English by default, one click to switch to French (`?lang=fr`).                                                  |
| 🌓 **Day & night**      | Two themes, keyboard support, responsive down to phones.                                                         |

<img src="docs/screenshot-shipped.jpg" alt="A shipped project: summary, replay slider and the conversation timeline" width="100%">

## How it works

A tick-based engine (`src/sim/engine.ts`) advances one simulated minute at a time: activities finish, phases advance, idle agents pick their next action. Randomness lives inside the state, so the same brief, settings and seed always give the same project, and snapshots make replay exact. Details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Real AI mode

Open **AI provider**, choose Anthropic and paste your key. The browser calls `api.anthropic.com` directly; the key stays in memory, or in this tab's `sessionStorage` only if you ask. Calls are capped per run and errors fall back to simulated messages. See [SECURITY.md](SECURITY.md).

## Development

Requires Node.js 22+.

```bash
npm install
npm run build        # bundles to dist/
npm test             # unit tests (engine)
npm run test:e2e     # browser tests with Playwright (run `npx playwright install chromium` once)
npm run check        # everything CI runs
```

| Script                               | Purpose                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------- |
| `npm run dev`                        | Rebuild on change                                                          |
| `npm run lint` / `npm run typecheck` | ESLint (typescript-eslint) and `tsc --noEmit`                              |
| `npx tsx scripts/screenshots.ts`     | Regenerates the README screenshots and social card (after `npm run build`) |

## Contributing & security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Evo Dev Solutions. Part of the [Evo Dev Solutions](https://evo-dev-solutions.netlify.app/) open-source collection.
