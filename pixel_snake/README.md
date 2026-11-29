# Snake — One more bite.

A classic Snake game in black, white, and greyscale, with a pixel title, a square grid, and an animated how-to-play toggle. The standalone HTML works offline without dependencies or external assets.

## Play

Open `index.html` in a modern browser and select **Start game**.

- **Arrow keys / WASD:** steer. The snake moves automatically at eight squares per second.
- **Space:** pause or resume. It can also start a game when the board has focus.
- **Touch:** swipe the board or use the on-screen arrows.
- **Restart:** reset to the start screen. Your personal best stays.
- **How to play:** toggle a looping animated guide for moving, eating, and avoiding collisions. Select a chapter to replay it. Opening the guide pauses an active game; select Resume game when ready.

Eat food to grow one square and gain 10 points. Reversing directly into yourself is blocked. Hitting a wall or your body ends the run; filling all 576 squares wins. Two upcoming turns can be buffered so quick inputs are applied on separate game ticks.

The game pauses when the tab is hidden or the window loses focus. The browser saves your personal best when local storage is available. Reduced-motion preferences replace the tutorial animation with still examples and manual chapter selection.

## Credits

Pixel Snake follows the classic Snake tradition, whose roots include Gremlin Industries’ *Blockade* (1976). [History of Snake](https://blogs.windows.com/devices/2010/11/25/the-evolution-of-snake/)

## Creation record

- Created with OpenAI Codex, based on GPT-6. The exact model variant and reasoning setting were not supplied in this task.
- Date: September 15, 2026.
- Requested skill: `task-quality-control`.

### Original prompt

> Make a Snake game in HTML. Follow the traditional gameplay but use black & white, greyscale, bit-style. Add a toggle to illustrate rules and how-to-play in animation.

### Repository submission prompt

On November 8, 2026:

> Nice, can you raise a PR to add this game to the repository alongside the prompts I used.

## Verification

The original checks below were recorded on September 15, 2026. Follow-up layout fixes keep the board and arrow pad together on short screens. Edge browser tests verified mouse and keyboard play at 1280×650 and touch input at all four corners of every arrow in an emulated 360×320 viewport.

Run `node pixel_snake/test-game.cjs` from the repository root. All 12 checks passed, covering movement, growth, scoring, input buffering, reversal prevention, all four walls, body collisions, moving into the departing tail, paused and terminal states, a full-board win, restart, and randomized invariants. Both embedded scripts also passed syntax checks.

Browser checks verified start, keyboard input, spacebar pause, guide-triggered pause, guide chapter selection, resume, and restart. Phone layouts at 390px and 320px had no horizontal overflow. No browser warnings or errors were observed during those checks.
