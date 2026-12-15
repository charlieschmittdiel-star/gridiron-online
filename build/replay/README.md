# Replay test (football)

Proves a code change did not change how the game plays. `replay.js` plays a game in a hidden browser with fixed dice,
a frozen clock and a scripted player (it moves, jukes, throws, calls plays, takes the coin toss), and records a
fingerprint of the game's state after every frame. Run it before and after a change, compare, and any difference shows
the first frame where the game went another way.

Not part of the game download. Needs Node and Playwright with Chromium (`npm i -g playwright` then
`npx playwright install chromium`, or any setup where `require('playwright')` works).

```bash
# from the repo root
node build/replay/replay.js before.json            # 7200 frames = 2 minutes of game time, about 3-5 minutes to run
# ...change the code...
node build/replay/replay.js after.json
node build/replay/compare.js before.json after.json
```

The checks that matter for online play:

| Check | Command | Must say |
|---|---|---|
| Same code, same game | run twice, compare | SAME GAME |
| Drawing never changes the game | `replay.js a.json` and `replay.js b.json --nodraw`, compare | SAME GAME |
| Built page = source pages | `--page index.html` vs the default `index.src.html` | SAME GAME |
| Two-player couch mode | add `--p2` to both runs | SAME GAME |

A run also warns if drawing rolled the game's dice (`rnd`). Effects must use `vrnd`.

When two runs differ: run both again with `--dumpAt FRAME --dumpFile x.json` (the frame `compare.js` printed), then
`node build/replay/compare.js --why a_state.json b_state.json` lists the values that differ.

Notes:
- Values that only matter on screen are left out of the fingerprint: names starting with `_`, `pbT`, `cv` and `rin`.
  Add a name to `VIEW` in `replay.js` only if it is truly display-only (nothing in the rules reads it).
- A difference only in the last decimals (like 0.015999999999998 vs 0.016) after moving code from drawing into
  `gameTick` is timing dust, not a real change; check that both runs still end with the same score, clock and ball spot.
