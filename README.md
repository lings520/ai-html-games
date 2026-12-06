# AI Game Arcade

An offline collection of AI-generated HTML games. Download the repository and open [the arcade](index.html) in a browser to preview and play. You can also open any game's `index.html` directly.

## Games

| Game | Description | Model | Codex mode |
| --- | --- | --- | --- |
| [Northline](northline/) | Carve down an endless alpine slope and catch air over its crests in first person. | Codex (GPT-6 family) | Goal |
| [Stillwater Fishing Club](stillwater/) | Reel in six lake species and their rare shiny variants. | GPT-6.2 Astra Extra High | Goal |
| [2048 — Neon Shift](neon_2048/) | Classic 2048 with a neon palette and three undos per game. | GPT 6 Astra High | Unrecorded |
| [Snake — One more bite.](pixel_snake/) | Classic Snake with greyscale pixel graphics and touch controls. | GPT-6 | Unrecorded |

## Repository layout

```text
ai-html-games/
├── index.html
├── LICENSE
├── README.md
├── northline/                # First-person skiing, local assets and tests
├── stillwater/
│   ├── index.html
│   ├── assets/
│   ├── session.js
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
