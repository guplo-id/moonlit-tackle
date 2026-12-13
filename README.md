# moonlit-tackle

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/guplo-id/moonlit-tackle/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/guplo-id/moonlit-tackle/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**MOONLIT TACKLE.** Fish a tidal lagoon where the clock is the tackle box:
dawn brings Ember Koi to the mangroves, day runs Comet Tuna through the
deep channel, and at night Moon Rays rise under the lantern. Spot, bait,
depth and tide phase decide who is down there — then the fight is reading,
not mashing: hook on the bite flash (not the nibble), ease off when the
fish surges red, and lean against its pull arrow to tire it before the
line snaps.

3 spots · 12 species with tells · 4 baits · 3 depths · tide clock ·
tackle shop (rod/reel/line, 4 tiers each) · daily orders · catch log
counted and priced · species dex · 8 feats · weather · best-score chase ·
synthesised sound, no assets, fully offline.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Mouse aims, hold SPACE/click to charge the cast, release in the gold.
1/2/3 spot, Z/X bait, Q/E depth, A/D lean in the fight, B shop, H help,
M mute. `?shot=cover|bite|shop|log` stages the screenshots; `?auto=1`
runs a bot playtest of three full days and reports in the title.

## Layout

- `game/` — the static game (`index.html` + ES modules under `game/src/`:
  `config.js` species/spots/gear tables, `state.js` rules and the fight,
  `render.js` lagoon + HUD + shop/log, `audio.js` synth SFX, `main.js` engine)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` out and
  writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real frames staged from play states

Entered in [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)
on make.fun. MIT licensed.
