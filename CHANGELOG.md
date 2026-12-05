# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com), versioning: SemVer.

## [1.0.0] - 2026-12-05

### Added

- Live virtual office on canvas: meeting room, kanban wall, desks, coffee corner and servers, with agents walking between them, activity rings and speech bubbles.
- Deterministic, seeded workflow simulation of a team (product owner, architect, 1–3 developers, tester, DevOps): kickoff, planning, design, build with code review and testing loops, release pipeline with a flaky-test retry, retrospective.
- Kanban board with drag-and-drop (or menu) assignment of stories to developers.
- Live communication timeline; activity indicators for every agent.
- Workflow configuration: brief (three templates or your own), team size, WIP limit, reviewer, bug and change rates, seed.
- Replay of a finished project at any minute, from recorded snapshots; end-of-project summary (duration, bugs, change requests, cycle time, utilisation).
- Optional real AI: Claude rewrites agents' messages with the user's own Anthropic key, clearly labelled; capped calls and automatic fallback.
- English interface by default with a French switch (`?lang=fr`); day and night themes; responsive layout.
