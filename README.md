# Lantern & Fang — a tactical card duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/cholick0/lantern-fang-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/cholick0/lantern-fang-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card game built for the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).
You are the Lantern Bearer, duelling three lantern-keepers — the Wisp Warden,
the Gloam Matron, and the Hollow Lantern — across a moonlit felt table.

![Lantern & Fang cover](screenshots/1-cover.jpg)

## How to play

- The foe's hand is dealt **face-up**: its NEXT move is always readable.
  Counter it — raise Block before a big fang, apply Weak, or race its heal.
- You have 3 Energy per turn and a hand of 5 cards from a 14-card deck.
- Four suits, told apart by colour and shape: **Ember** (flame), **Tide**
  (wave), **Thorn** (leaf), **Star** (star). Chain cards of the same suit in
  one turn for **Resonance +3** damage or Block.
- Statuses matter: Burn sears over time, Weak softens foe hits, Block absorbs
  damage, and a dimmed lantern costs you Energy next turn.
- Win a round and choose 1 of 3 reward cards to add to your deck (+14 HP).
  Beat all 3 keepers to win; if your HP reaches 0, your lantern goes out.

Controls: click cards with the mouse, or keys **1–7** to play, **←/→** to
select, **Enter** to play the selected card, **Space** to end the turn,
**M** to mute, **R** to restart.

## Run it

Static files, no build step, no network requests. Serve `game/` with any
static server, or with Node 22:

```sh
node serve.ts        # then open http://localhost:8080
```

`main.ts` is the make.fun entry program: it copies `game/` and
`screenshots/` to `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader) and
writes `dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.

## Structure

- `game/index.html` — page shell and canvas
- `game/src/config.js` — board geometry, palette, the four suits
- `game/src/cards.js` — card catalogue, starter deck, reward pool
- `game/src/ai.js` — the three bosses and their face-up hand planning
- `game/src/state.js` — duel logic: turns, Resonance, rewards, win/loss
- `game/src/render.js` — table, portraits, cards, HUD, screens, effects
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — WebAudio synth sound effects (no audio files)
- `game/src/shots.js` — deterministic `?shot=` screenshot scenes
- `game/src/main.js` — boot and render loop
- `screenshots/` — cover, title, victory and defeat renders
- `vendor/makefun-game.ts` — make.fun kit library, unchanged

## License

MIT — see [LICENSE](LICENSE).
