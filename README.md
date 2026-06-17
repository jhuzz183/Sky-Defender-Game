# Sky Defender

A browser-based space shooter I made for my 1701ICT Creative Coding Assessment 3 at Griffith University.

You control a spaceship, shoot down enemies, and try to survive as long as possible. Enemies spawn faster as your level increases. Tank enemies take multiple hits to destroy. Pick up power-ups for a triple shot.

## Controls

| Key | Action |
|-----|--------|
| Arrow keys | Move ship |
| Space | Shoot |
| Enter | Start game |
| M | Toggle music on/off |
| R | Restart (from game over screen) |
| M | Back to menu (from game over screen) |

## Features

- Regular and tank enemy types
- Triple shot power-up
- Scoring, lives, and level tracking
- Leaderboard on the game over screen
- Background music with on/off toggle
- Loading screen with intro video
- Scrolling star background

## Technologies

- [p5.js](https://p5js.org/) — canvas drawing and game loop
- [p5.play](https://molleindustria.github.io/p5.play/) — sprite handling
- p5.sound — audio playback
- Plain HTML and JavaScript

## How to run

This won't work by opening `index.html` directly in a browser because browsers block local file loading for audio and images.

**Option 1 — Python (if installed):**
```
cd sky-defender
python3 -m http.server
```
Then open `http://localhost:8000` in your browser.

**Option 2 — VS Code Live Server:**
Install the Live Server extension, right-click `index.html`, and choose *Open with Live Server*.

## Project structure

```
sky-defender/
├── index.html
├── sketch.js
├── lib/p5/          # p5.js library files
├── images/          # sprite images
├── sounds/          # sound effects and background music
├── videos/          # loading screen video
└── data/            # leaderboard data
```

## Notes

Background music is sourced from Pixabay (royalty-free). Sound effects were provided as part of the assessment resources.

The collision detection uses a manual bounding box check instead of the built-in p5.play collider, because the collider was scaling down to near-zero when applied to small sprites — so I wrote a simple function that compares sprite centre positions and half-widths directly instead.
