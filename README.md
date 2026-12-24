# saltline-atlas

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/tukangfitnah/saltline-atlas/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/tukangfitnah/saltline-atlas/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Saltline Atlas — 6 districts, 48 courier tasks, 18 landmarks, 3 vehicles, 12 skies.**
An open-world courier atlas that plays offline in a desktop browser from its own files.

You are the new courier of Saltline, a harbour city of six districts: North Hills,
West Fields, Old Town, Market Rows, Harbor Reach and South Gardens. Collect parcels
from 24 named counters, follow the golden Route Ribbon (Dijkstra over the real road
grid), stamp all 18 landmarks, gather 24 tide shells, and cross the whole atlas on
foot, by depot bicycle, market scooter or harbor pickup — through clear, clouded,
rain and fog skies, dawn to dusk, with traffic, pedestrians, boats and gulls.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or hand the entry in exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- **WASD / arrows** — walk or drive · **Shift** — run / brake
- **E** — ride, park, talk, collect, deliver, refuel
- **M** — parchment atlas map (click to pin a waypoint)
- **T** — courier task board · **J** — journal of stamps and reputation
- **H** — bicycle bell / horn · **N** — mute · mouse wheel — zoom

## Structure

`game/` is plain static files with no network request: `index.html` plus eight ES
modules with one job each — `world-data` (the named city), `world-gen` (seeded
buildings, traffic, walkers), `route` (the Route Ribbon), `quests` (48 tasks),
`render` (oblique city), `hud` (task card, minimap, atlas), `audio` (synthesised
harbour sound) and `main` (state and loop). `main.ts` copies `game/` and
`screenshots/` out and builds `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
