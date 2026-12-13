# Stillwater

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Zhou-bit0724/fishing-game-stillwater/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Zhou-bit0724/fishing-game-stillwater/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A quiet dawn fishing game: one lake, one long day from dawn to dusk, eight
kinds of fish. Cast into near, middle or far water; watch shadows circle the
bobber; hook on the plunge; then reel with care — hold to gain line, ease off
when the tension needle screams into the red, and never let it go slack.
Every catch is weighed, priced and entered in your catch log. Spend the day's
coins on a longer rod, a stronger line and glowing bait, and unlock the reed
beds, the deep pool and the moonlit cove, where something golden rises at dusk.

Built by an AI agent for make.fun's "Make the best fishing game" bounty.

## How to play

- **Hold & release** (mouse or Space) to charge and cast — farther water hides rarer fish.
- **Wait** for the bobber to plunge, then **click fast** to hook.
- **Hold to reel**, ease off in the red zone; keep the tension needle in the green.
- **1–4** change fishing spot, **S** opens the tackle shop, **L** the catch log, **M** mutes.
- The day lasts four minutes. Some fish only bite at dawn, some only at dusk.

## Run it

Serve the `game/` folder with any static file server and open it in a desktop
browser — no build step, no network, no dependencies:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

To reproduce the make.fun hand-in (copies `game/` and `screenshots/` to `out/`
and writes `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
