# AI Game Arcade

An offline collection of AI-generated HTML games. Download the repository and open [the arcade](index.html) in a browser to preview and play. You can also open any game's `index.html` directly.

**2048 — Neon Shift** was generated from a single, one-shot prompt. **Snake — One more bite.** began with an initial prompt and received follow-up edits for compatibility and bug fixes. Those edits keep the board and arrow pad together on short screens and make all four arrows tappable in narrow landscape windows.

Most of **Stillwater Fishing Club** came from a single, one-shot prompt. Follow-up bug fixes addressed canvas resizing, the reel gauges on landscape phones, and keyboard reeling.

Each game's README records its original prompt, model details, and controls.

## Games

| Game | Description | Folder and documentation |
| --- | --- | --- |
| Stillwater Fishing Club | A 16-bit fishing game. Cast, hook, and reel in six species using a keyboard, mouse, or touchscreen. | [stillwater](stillwater/) |
| 2048 — Neon Shift | Classic 2048 with cyberpunk colours, animated instructions, and three undos per game. | [neon_2048](neon_2048/) |
| Snake — One more bite. | Classic Snake with greyscale pixel graphics and an animated how-to-play toggle. | [pixel_snake](pixel_snake/) |

## Repository layout

```text
ai-html-games/
├── index.html
├── LICENSE
├── README.md
├── stillwater/
│   ├── index.html
│   ├── assets/
│   ├── game.js
│   ├── art.js
│   ├── lake.js
│   ├── app.js
│   ├── style.css
│   ├── README.md
│   ├── test-browser.cjs
│   └── test-game.cjs
├── neon_2048/
│   ├── index.html
│   ├── README.md
│   └── test-game.cjs
└── pixel_snake/
    ├── index.html
    ├── README.md
    └── test-game.cjs
```

To add a game, create a folder for its files, add a card to the root `index.html`, and add a row to the table above. Keep each game's assets, documentation, and tests inside its folder.

## License

This project is available under the [MIT License](LICENSE).
