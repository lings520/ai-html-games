# Stillwater Fishing Club

An offline, 16-bit-style fishing game set on Pinefall Lake. Land all six species to fill your catch journal.

![An angler watching the float from a wooden dock on Pinefall Lake at sunrise](assets/dock.jpg)

## Play

Open [the game](index.html) in a modern browser, or select **Stillwater Fishing Club** from [the arcade](../index.html).

- **Cast** with Space, or click or tap **Cast line**.
- **Hook** when the float dips. Press Space again, or click or tap **Hook fish** before the fish lets go.
- **Reel** by holding Space or the on-screen **Hold to reel** button. Release to ease the tension, then hold again as it falls.

Fill the reel progress bar to land the fish. Too much tension snaps the line. Leaving the reel idle for too long lets the fish swim free.

Select a species in the journal to see its catch count and heaviest weight. The browser saves completed catches on the device when local storage is available. **How to play** and journal entries pause the action while open. Switching away from active play opens a resume prompt. **Sound** toggles the synthesized bite, tension, and catch cues.

## Creation record

Created in OpenAI Codex goal mode with **GPT-6.2 Astra Extra High** on December 1, 2026. The built-in image generator produced [the lake background](assets/pinefall-lake.png). JavaScript draws the dock, angler, tackle, fish sprites, and interface artwork. [The arcade preview](assets/dock.jpg) is a still from the game.

The original one-shot prompt produced most of the game. Later bug fixes let the lake redraw after its container collapses, kept the reel gauges clear of the float on landscape phones, and made a held reel respond only to the key that started it.

### Original prompt

> Build a fishing game in a bit style using HTML and JavaScript. Make this compatible for both PC and mobile devices.

<details>
<summary>Lake artwork prompt</summary>

> Use case: stylized-concept. Asset type: the full-bleed playable landscape background of a cozy 16-bit fishing game, landscape panoramic aspect 3:1. A beautifully composed strictly PIXEL ART lakeshore at dawn in a valley in the Pacific Northwest. A wide, calm open lake; eye-level lateral view across water to the far shore; the waterline is just above the vertical middle at about 47% of image height. Layered distant blue lavender jagged mountains, mist, stepped peach and pink pixel clouds across a mint and warm apricot sky. Pale butter yellow rising sun right of center, surrounded by warm sky. Graceful dense evergreen forests in multiple receding blue, jade and teal silhouettes on both headlands which slope down toward the middle. A couple tiny distant bird silhouettes. Water in a beautifully rich gradient of PEACOCK TEAL and warm green with broken horizontal warm cream and peach sun reflections and very selective thin graphic ripples. Dark, lush pixel reed tufts, small mossy rocks and wild grasses frame ONLY the extreme lower corners. Keep entire foreground OPEN WATER from 48% image height to the base except those extreme corner grasses, especially open in lower left quarter where a pier and fisherman will be rendered later. Clear foreground for gameplay. Art direction: a lovingly hand-placed SNES era Japanese fishing RPG scenic background. Crisp square pixel clusters on a consistent virtual 500 pixel wide grid, horizontal stepped shapes, selective dithering, lush yet clean 36-color palette, artful light and shadows. Visible chunky pixels, graphic and fresh. The image fills all edges. NO dock, pier, planks, boats, huts, people, fishing equipment, foreground island, UI, lettering, border, frame, logo or text.

</details>

### Repository submission prompt

The creator requested the pull request on December 6, 2026.

> Okay, can you add/update README.md following the existing style and raise a PR? Ask me if anything is unclear.

## Verification

Run `node stillwater/test-game.cjs` from the repository root to check casting and bite timing, line tension, escapes, catches across all six species, journal records, script syntax, and recovery after the canvas collapses.

With Playwright and its Chromium browser installed, run `node stillwater/test-browser.cjs` to check keyboard reeling, phone gauge placement, long-press text selection, recasting after an interrupted touch, and reel label updates. Set `STILLWATER_BROWSER_CHANNEL` to `msedge` to use an installed copy of Edge, or install Playwright's WebKit browser and set `STILLWATER_BROWSER` to `webkit`.

Browser checks in Edge landed catches with a keyboard, mouse, and emulated phone touchscreen. Portrait and landscape checks kept the action button in view at widths down to 320 pixels. The checks also covered offline entry from the arcade, journal persistence after reload, session-only play with storage blocked, and automatic pausing.
