# Stillwater Fishing Club

The Explorer Demo is an offline, 16-bit-style fishing game. Start at Pinefall Lake, visit Glacier Bay and explore Emerald Rainforest. Catch six species in each destination to complete the 18-species journal.

![An angler watching the float from a wooden dock on Pinefall Lake at sunrise](assets/dock.jpg)

## Play

Open [the game](index.html) in a modern browser, or select **Stillwater Fishing Club** from [the arcade](../index.html).

- **Cast** with Space, or click or tap **Cast line**.
- **Hook** when the float dips. Press Space again, or click or tap **Hook fish** before the fish lets go.
- **Reel** by holding Space or the on-screen **Hold to reel** button. Release to ease the tension, then hold again as it falls.

Fill the reel progress bar to land the fish. Too much tension snaps the line. Leaving the reel idle for too long lets the fish swim free.

Open the **World Map** or tap the location on the scene. Select a pin to see where you are, how many fish you have discovered there and what you still need to unlock the destination. Discover three distinct species to reach Glacier Bay and eight across any destinations to reach Emerald Rainforest. Returning from the map resumes your cast. Travelling ends it and remembers your selected location in the tab when session storage is available.

Choose a region in the **Catch journal** to browse its six entries without travelling, including fish you have yet to catch. The top count tracks the whole collection. The best catch is shared across the three places.

Uncaught fish appear as silhouettes. Land a species to reveal its colors. A short ribbon celebrates discoveries, personal bests, legendary catches and shinies. You can cast again immediately. Catch at least one fish in each of the three waters for **Explorer** and collect all 18 species for **Master Angler**. Both badges count catches already in your journal, including catches from earlier versions.

Expand **caught** at the top right of the lake to see how many fish and distinct species you have landed this session, with a count for each species. A session lasts for the browser tab and survives a refresh when session storage is available.

Each catch journal card shows the lifetime count and heaviest catch for that species on this device. Every species has a shiny variant with its own palette. Each cast has an independent **1 in 1,024** chance of a shiny. Land one to unlock its artwork and shiny count in the journal. A shiny counts toward its species total.

The session panel, **How to play**, and journal entries pause play while open. Switching away from an active game opens a resume prompt. **Sound** toggles synthesized water, wind, rain and fishing cues. Reduced motion disables snowfall, rain and idle animation.

## Creation credits

Model **GPT-6.2 Astra Extra High**. Created in Codex **goal mode**.

Explorer Demo adds original pixel landscapes, a hand-coded map, 12 new species and synthesized ambience. Original Stillwater Fishing Club by lings520.

## Verification

Run `node stillwater/test-game.cjs` from the repository root to check casting and bite timing, line tension, escapes, catches across all 18 species, shiny odds, older journal records, script syntax, and recovery after the canvas collapses.

With Playwright and its Chromium browser installed, run `node stillwater/test-browser.cjs` to check keyboard reeling, phone gauge placement, long-press text selection, recasting after an interrupted touch, reel label updates, silhouette reveals, catch ribbons, both badges, and a shiny catch across a reload and a fresh tab. Set `STILLWATER_BROWSER_CHANNEL` to `msedge` to use an installed copy of Edge, or install Playwright's WebKit browser and set `STILLWATER_BROWSER` to `webkit`.

Original Pinefall build checks in Edge landed catches with a keyboard, mouse, and emulated phone touchscreen. Portrait and landscape checks kept the action button in view at widths down to 320 pixels. The checks also covered offline entry from the arcade, journal persistence after reload, session-only play with storage blocked, and automatic pausing.

## Private itch.io demo

Run `python3 stillwater/build-demo.py` with Pillow and lossless WebP support from the repository root. The upload ZIP includes the MIT notice, model credit and game assets. The build checks decoded pixels against the original and combines the eight classic scripts in load order. The arcade continues to use the source files.

1. Select HTML Game on a draft project and upload Stillwater-Explorer.zip as the browser build.
2. Start with a 960 × 720 embed, Click to Play, fullscreen button and scrollbars for the journal on smaller screens.
3. Check the private preview on a phone in both orientations before marking Mobile Friendly. Verify cast, hook, hold and release, journal scrolling, pause, sound and reload. Review the AI disclosure and artwork rights before publishing.
4. See [itch.io HTML5 instructions](https://itch.io/docs/creators/html5).

The journal is local to the browser and storage partition. A hosted embed can have a separate journal from a direct visit. Blocked writes switch the game to visit-only play. Explorer imports old catches without overwriting the original journal. Each new catch is saved separately before confirmation. Web Locks let tabs safely combine records to save space. Where locks are unavailable, individual records remain readable and use more browser storage.

Run both test commands above. The new browser regression holds a competing journal write across a landing, then verifies the total, best weight, shiny count and separate tab tallies. Set STILLWATER_CHROMIUM to a local executable path if needed. For a release check, extract the ZIP, serve its index.html under a subdirectory inside a different-origin iframe, and repeat the play flow with and without allow-same-origin in a sandbox that permits scripts. Also open the extracted index.html offline.
