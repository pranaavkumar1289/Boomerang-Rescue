# Boomerang Rescue (G0319)

A small, browser-playable 2D action game built with HTML5 Canvas and vanilla JavaScript.

## Play

Open `index.html` in a modern browser. No build step, package installation, or external assets are required.

## Mission

Defeat every enemy and rescue both trapped objects to clear each level.

- **Level 1 — Sunny Clearing:** learn movement, jumping, and the boomerang.
- **Level 2 — Shifting Ruins:** moving platforms and a 75-second timer add pressure.

## Controls

| Action | Keyboard | Pointer |
|---|---|---|
| Move | A / D or ← / → | — |
| Jump | W / ↑ / Space | — |
| Throw boomerang | J | Click or tap |
| Restart level | R | Restart level button |

The boomerang flies outward, damages enemies and collects rescue items, then returns automatically. Catch it to throw again.

## Features

- Two complete levels with win/lose states
- Score, rescue count, level, and timer HUD
- Enemy patrol movement and collision
- Moving platforms in level 2
- Restart controls and optional synthesized sound
- Responsive canvas layout for desktop and mobile screens
- No external libraries or image assets

## Project files

- `index.html` — markup, styling, canvas rendering, and game logic

## Development note

This project is intentionally kept lightweight so it can be opened and edited in VS Code by beginners. Test the game in your browser after making changes.
