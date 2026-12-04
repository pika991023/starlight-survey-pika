# Starlight Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/pika991023/starlight-survey-pika/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/pika991023/starlight-survey-pika/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete, original 2D space exploration game that runs offline in a desktop browser.
You fly the survey ship **SS Lumen** across a star map, scan seven named worlds for
resources, and mind the two things that make every route a decision: fuel and the
mission clock.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts; thrust adds velocity, drag bleeds it)
- **Hold SPACE** near a planet — scan it; a finished scan pays credits and writes the
  discovery into the log
- **Hold R** docked at Meridian Station — refuel, 0.5 credits per unit of fuel
- **Click a planet** — plot a course to it (dashed line + distance)
- **P** — pause

Fuel burns only while thrusting, so a long detour to a rich site costs real tank.
Scans pay for the fuel, the clock pays for dawdling: the survey ends when the 2:30
mission clock runs out, the hull is lost to asteroids, or the tank runs dry. Chart
all seven sites for a time bonus.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests — `game/` is plain static files. `main.ts`
(Node 22, standard library only) hands the entry in: it copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json`.

## Entry

Built for the make.fun bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
(`best-space-exploration-game-20261204-1200`). MIT licensed.
