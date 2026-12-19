# Performance notes

What has been done to keep Jjaemu Racing fast, and what could still be done. The numbers come from the automated tests (`npm test`), which count what the game asks the graphics card to do. They don't measure real frame rates on a phone.

## Where things stand

| | Before | Now |
|---|---:|---:|
| Draw calls per frame | 704 | about 86 |
| Triangles per frame | 243,000 | about 175,000 |
| Time to build a track | about 220 ms | about 55 ms |
| Racing line data sent to the GPU per frame | 12,000 numbers | about 1,100 |
| Memory leaked when switching tracks | about 80 materials | none |

The game's own JavaScript takes about 0.2 ms a frame. Almost all the cost is in drawing, so that's where the work went.

## Main fixes so far

- **Repeated things are drawn together.** Trees, mountains, rail posts, grass and the start grid each draw as one batch instead of one object each.
- **Tracks build faster.** Road directions are worked out once per track, a grid answers "is this spot near the road" quickly, and the racing line is solved once per track and then reused.
- **Nothing is redone every frame that doesn't need to be.** The minimap road is drawn once, the HUD only updates what changed, and a paused game stops redrawing.
- **Switching tracks frees the old one** instead of keeping it in memory.
- **The glass racing line is drawn in one pass,** not two layers.
- **The tyre gauges** only redraw their glow when it changes noticeably.

## Ideas for later, most useful first

1. **The full-screen blur at top speed** (`backdrop-filter` in `style.css`) is probably the biggest slowdown on low-end phones. A simple darkened edge would look similar and cost far less.
2. **Wheels:** each wheel is three objects, 48 draw calls for four cars. Merging them would bring it to 16.
3. **Terrain:** the ground uses the same detail everywhere. Less detail far from the road would roughly halve its triangles.
4. **Tidy-ups:** split the big `buildTrack` function into smaller ones, and run a code formatter over the long lines.

## Keeping it fast

- Anything that appears many times should be one instanced mesh, not many meshes.
- Anything built for a track must be freed when the track changes. Materials shared by every track go in `KEEP`.
- In code that runs every frame, use the precomputed road data (`TG`, `roadNear()`) instead of asking the curve again.
- The tests have budgets for draw calls, triangles and per-frame work. If one fails, something got slower. Raise a budget only on purpose.
