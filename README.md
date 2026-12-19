# AI Game Arcade

An offline collection of AI-generated HTML games. Download the repository and open [the arcade](index.html) in a browser to preview and play. You can also open any game's `index.html` directly.

## Games

| Game | Description | Model | Codex mode |
| --- | --- | --- | --- |
| [Stillwater Fishing Club](stillwater/) | Discover 18 fish species and their shiny variants across three destinations. | GPT-6.2 Astra Extra High | Goal |
| [2048 — Neon Shift](neon_2048/) | Classic 2048 with a neon palette and three undos per game. | GPT 6 Astra High | Unrecorded |
| [Snake — One more bite.](pixel_snake/) | Classic Snake with greyscale pixel graphics and touch controls. | GPT-6 | Unrecorded |

## Repository layout

```text
ai-html-games/
├── index.html
├── LICENSE
├── README.md
├── stillwater/
│   ├── index.html
│   ├── assets/
│   ├── session.js
│   ├── game.js
│   ├── art.js
│   ├── lake.js
│   ├── map.js
│   ├── map.css
│   ├── badges.js
│   ├── badges.css
│   ├── celebration.js
│   ├── celebration.css
│   ├── build-demo.py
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
