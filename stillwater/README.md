# Stillwater Fishing Club

An offline, 16-bit-style fishing game set on Pinefall Lake. Land all six species to fill your catch journal.

![An angler watching the float from a wooden dock on Pinefall Lake at sunrise](assets/dock.jpg)

## Play

Open [the game](index.html) in a modern browser, or select **Stillwater Fishing Club** from [the arcade](../index.html).

- **Cast** with Space, or click or tap **Cast line**.
- **Hook** when the float dips. Press Space again, or click or tap **Hook fish** before the fish lets go.
- **Reel** by holding Space or the on-screen **Hold to reel** button. Release to ease the tension, then hold again as it falls.

Fill the reel progress bar to land the fish. Too much tension snaps the line. Leaving the reel idle for too long lets the fish swim free.

Expand **caught** at the top right of the lake to see how many fish and distinct species you have landed this session, with a count for each species. A session lasts for the browser tab and survives a refresh when session storage is available.

Each catch journal card shows the lifetime count and heaviest catch for that species on this device. Every species has a shiny variant with its own palette. Each cast has an independent **1 in 1,024** chance of a shiny. Land one to unlock its artwork and shiny count in the journal. A shiny counts toward its species total.

The session panel, **How to play**, and journal entries pause play while open. Switching away from an active game opens a resume prompt. **Sound** toggles the synthesized bite, tension, and catch cues.

## Creation credits

Model **GPT-6.2 Astra Extra High**. Created in Codex **goal mode**.

## Verification

Run `node stillwater/test-game.cjs` from the repository root to check casting and bite timing, line tension, escapes, catches across all six species, shiny odds, older journal records, script syntax, and recovery after the canvas collapses.

With Playwright and its Chromium browser installed, run `node stillwater/test-browser.cjs` to check keyboard reeling, phone gauge placement, long-press text selection, recasting after an interrupted touch, reel label updates, and a shiny catch across a reload and a fresh tab. Set `STILLWATER_BROWSER_CHANNEL` to `msedge` to use an installed copy of Edge, or install Playwright's WebKit browser and set `STILLWATER_BROWSER` to `webkit`.

Browser checks in Edge landed catches with a keyboard, mouse, and emulated phone touchscreen. Portrait and landscape checks kept the action button in view at widths down to 320 pixels. The checks also covered offline entry from the arcade, journal persistence after reload, session-only play with storage blocked, and automatic pausing.
