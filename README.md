# Water Campus Challenge

A multi-phase browser game with cylinder sorting, hidden pipeline puzzles, and a victory animation.

## Game flow

### Phase 1 — Cylinder Sort
- The 4×4 grid above is **locked** (grayed out).
- Sort colors in the **6 cylinders** at the bottom.
- Tap a cylinder to select its top color, then tap another to pour.
- Goal: each cylinder holds only one matching color.

### Phase 2 — Unlock the Grid
- When all cylinders are sorted, power animates up to the grid.
- The grid becomes active.

### Phase 3 — Reveal the Pipeline
- A **90-second timer** starts.
- Tap blank tiles to **reveal** hidden pipes and **rotate** them 90° per tap.
- Connect the 💧 water source (top-left) to the 🟡 jerrycan (bottom-right).

### Phase 4 — Victory
- Timer freezes.
- A boy appears, pumps the valve, water flows through the grid, fills his bucket.
- He waves and walks off screen.
- **Session Complete** screen awards campus reward points (bonus for time left).

## How to play

Open `index.html` in your browser:

`C:\Users\ms206\Projects\well-pipe-game\index.html`

## Files

- `index.html` — layout and screens
- `style.css` — visuals and animations
- `game.js` — all game logic
