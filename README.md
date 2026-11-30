# makefun-fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lacolavietnam/makefun-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lacolavietnam/makefun-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Clash of Embers** — a two-player fighting game for one shared keyboard, written as a fully offline static web app (vanilla HTML/CSS/JS on a canvas, no libraries, no network). Blaze, the Ember Fist, faces Volt, the Azure Storm, on a sunset dojo mat: walk, jump, block, punch and kick with real ranges, hit-stun, knockback, chip damage through a guard, impact sparks, hitstop and screen shake. Rounds last 60 seconds under a big centre clock, health bars carry lagging damage ghosts, and the first fighter to take 2 rounds wins the match. Player 1: A/D move, W jump, S block, F punch, G kick. Player 2: arrow keys to move, jump and block, K punch, L kick. The `main.ts` hand-in program copies `game/` and `screenshots/` to `/output` and writes the judge's `dossier.json` with the vendored make.fun library.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser and press Enter to fight
# hand the entry in locally with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
