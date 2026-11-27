[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/angelomlbb07-cyber/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/angelomlbb07-cyber/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# FEATHER & FLEE — The Great Thanksgiving Escape

A top-down stealth turkey escape game for the [make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01). You are the turkey. The farmer wants you for Thanksgiving dinner. Do not be dinner.

## How to play

- **Move:** WASD or arrow keys. **Sprint:** Shift (drains stamina — and sprinting is loud).
- **Hide:** step into a hay bale or a bush. The farmer cannot see you while you are hidden.
- **Goal:** reach the green EXIT on each of three levels — the Farmyard, the Barn & Garden, and the Kitchen — then escape through the window.
- **Dangers:** the farmer patrols with a vision cone; let his alert meter fill and he chases you. The kitchen oven burns and the carving knife slides back and forth. Three lives; getting caught costs one.
- **Score:** corn +50, golden feather +200, pumpkin pie +1 life, plus a time bonus for finishing a level under par.
- **Keys:** M mute, P pause, R restart on the end screen. Click or Enter starts.

The game is a deliberate break from the side-runner flood: stealth, hiding spots, patrol AI with vision cones and search behaviour, and hazards that grow from the farmyard to the kitchen.

## Screenshots

Real renders of the game's own code, taken headless in Chrome:

1. `1-start.png` — title screen.
2. `2-play.png` — level 2, mid-chase: the farmer closing in, alert meter nearly full.
3. `3-hide.png` — the turkey hidden in a hay bale while the farmer patrols past, his vision cone sweeping over the bale.
4. `4-end.png` — the escaped end screen.

The `?shot=` states are visual-only staging for these photos: they do not change score, lives or level progress. The staged chase in `2-play.png` and the staged hide in `3-hide.png` show real game states (farmer AI, vision cone, hiding) arranged for the camera.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files. `main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## Structure

- `game/src/config.js` — tuning and the three level layouts
- `game/src/world.js` — tile map, collision, line of sight, hiding spots
- `game/src/farmer.js` — patrol / suspicious / chase / search AI
- `game/src/turkey.js` — movement, sprint stamina, hiding, lives
- `game/src/render.js` — all canvas drawing: farm, turkey, farmer, HUD, screens
- `game/src/audio.js` — procedural WebAudio sounds (gobble, alert, pickup, win/lose)
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — screenshot staging and the headless playtest handle
- `game/src/main.js` — game loop and state machine

Play the game: https://make.fun/r/zeyxtczn
