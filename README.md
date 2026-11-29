# AI Game Arcade

An offline collection of AI-generated HTML games. Download the repository and open [the arcade](index.html) in a browser to see animated previews and play. You can also open either game's `index.html` directly.

Each game's README records its original prompt, model details, and controls. Follow-up edits address compatibility issues and bugs. For example, Snake's arrow pad was repositioned for short screens, and the board was resized to keep all four arrows tappable in narrow landscape windows.

## Games

| Game | Description | Folder and documentation |
| --- | --- | --- |
| 2048 — Neon Shift | Classic 2048 with cyberpunk colours, animated instructions, and three undos per game. | [neon_2048](neon_2048/) |
| Snake — One more bite. | Classic Snake with greyscale pixel graphics and an animated how-to-play toggle. | [pixel_snake](pixel_snake/) |

## Repository layout

```text
ai-html-games/
├── index.html
├── LICENSE
├── README.md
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
