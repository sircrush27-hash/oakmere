# Oakmere

A browser village builder: raise a village into a town of renown. Keep your people fed,
employed, warm and healthy through the seasons, fight off raids, and build a castle keep
with 1,000 people.

**Play:** open `index.html` in any modern browser. No install. Games save in that browser.

## Files
- `src/sim.js`: the rules and numbers (start here; `CONFIG` is at the top)
- `src/ui.js`: drawing, input, panels
- `src/art.js`: the pixel art
- `src/menu.js`, `title_art.js`: title screen, save slots, tutorial
- `src/lights.js`, `health.js`: night windows, apothecary art
- `src/audio.js`, `intro.js`: music and sound effects made in code, opening cutscene
- `src/head.html`: page layout and style

## Rebuild after editing
    cd src && python3 build.py

## Tests (need Node and Playwright)
    cp src/*.js tests/ && node tests/check.js
