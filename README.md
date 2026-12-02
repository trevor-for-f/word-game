# word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/trevor-for-f/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/trevor-for-f/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

LexiChain — a word game with one twist that changes everything: **every word you spell must start with the last letter of the word before it.** Trace words across a 5×5 letter board, keep the chain alive, and watch the multiplier grow: each linked word scores +25% more. Star tiles double a letter, long words earn bonuses, every word adds seconds, and every 4 words you level up to a fresh board with rarer letters. Two modes: Classic (90s) and Blitz (45s). Original game, original word list, synthesized WebAudio sounds, no network, no external assets.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080/ — mouse/touch (tap or drag tiles) and keyboard (type letters, Enter to submit, Backspace to undo, Esc to clear, M to mute).

## Rules in brief

- Spell words of 3+ letters by tracing touching tiles (including diagonals).
- Word 1 can be anything. Every word after it must start with the previous word's last letter — the gold tiles show where you can start.
- Letters score Scrabble-style (Q/Z 10, J/X 8, K 5…); ★ tiles double a letter; 5+ letter words earn +5/+10/+15/+25.
- The chain multiplier grows +25% per linked word. Each accepted word adds seconds (+4s Classic, +3s Blitz); every 4 words you level up (+10s, fresh board).
- Stuck? ⟳ Shuffle rebuilds the board for 5 seconds. When the clock hits zero, the round ends.

---

<sub>Entered on [make.fun](https://make.fun/?ref=94h0zb9b&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
