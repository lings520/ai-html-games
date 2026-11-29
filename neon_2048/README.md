# 2048 — Neon Shift

A standalone, offline HTML 2048 game with a neon/cyberpunk palette, sliding and merging tiles, and an animated how-to-play toggle. No downloads, external assets, or build step are required.

## Play

Open `index.html` in a modern browser.

- **Arrow keys / WASD:** slide all tiles in that direction.
- **Touch:** swipe on the board. Mouse drags also work.
- **How to play:** expand the animated slide → merge → spawn example and game rules.
- **Undo:** withdraw the previous successful move, including its spawned tile and score changes. You have **3 uses in total per game**, even if you make new moves between undos.
- **Restart:** start over with two random tiles, zero score, and three undos. Your best score stays.

## Classic rules

The grid is 4×4. Matching tiles combine; each tile can merge once per move. The merged value is added to the score. After a move changes the board, one random tile appears: 2 with 90% probability, or 4 with 10% probability. A blocked move adds nothing. Reach 2048 to win, then choose to keep playing. The game ends when no spaces or adjacent matching tiles remain.

Your current game, undo allowance, and best score are saved in this browser when local storage is available. If storage is blocked, the game still works, but progress is lost when the page closes. Reduced-motion preferences are respected; the tutorial shows a static example in that mode.

## Credits

Neon 2048 is inspired by Gabriele Cirulli’s *2048* (2014). [Original 2048 project](https://github.com/gabrielecirulli/2048)

## Creation record

- Tool: OpenAI Codex desktop app.
- AI model and reasoning setting: **GPT 6 Astra High**, as confirmed by the creator.
- Date: September 14, 2026.
- Requested skill: `task-quality-control`.

### Original game prompt

The creator invoked the `task-quality-control` skill and supplied this prompt:

> Make a 2048 game in HTML. Preserver the same gameplay experience and add a info/how-to-play toggle with animation showcasing how to play. Use neon/cyberpunk coloured themes. Allow restart and withdrawing a move but only for 3 times.

### Repository and documentation prompt

The creator invoked GitHub and supplied this follow-up prompt, including confirmation of the model and reasoning setting:

> push the game to GitHub under neon_2048 and add a README inside to document the prompts I used  and AI model I used (GPT 6 Astra High) to create this game

## Verification

Run `node neon_2048/test-game.cjs` from the repository root. The dependency-free checks cover classic merges in all directions, single-merge rules, scoring, spawning, invalid moves, undo restoration and limits, restart defaults, game over, continued play, and randomized invariants.

All 15 checks passed during creation, including 2,000 randomized directional moves. Browser checks verified keyboard/WASD input, swipe/drag merging and scoring, exact board restoration, the three-undo cap across new moves and reloads, restart, saved progress, and the animated guide. Phone layouts were checked at 390px and 320px; the final narrow layout had no horizontal overflow. No browser warnings or errors were observed during these checks.
