# Level Editor

<p align="center">
  <img src="src/images/example_ui.png" height="600" alt="Level Editor">
</p>

## Remarks
This was heavily inspired by the Unity tile-map editor and reuses the stuff I liked about it like tileset rules. Made this for my game dev course project. Honestly wasn't expecting this to work as well as it did but honestly its pretty finished. 

Its very scary cuz this was like 3-5 hours of work on claude over 4-5 days. ( we are so fucked TwT )

My existential dread aside, I am very happy with how this turned out.

## DISCLIAMER
Please note the assets in this repo is **NOT MINE**. They are subject to the original creator's copyright most of which is restrictive.

## License
MIT License

Feel Free to modify and do whatever you want with this code.

**THE ASSETS ARE IN THEIR LICENSE AND COPYRIGHT**

## Introduction
Click-to-place editor for the side-scrolling shooter. Produces the two CSV files a stage needs,
per `LEVEL_FORMAT_V2.md`.

**Open it:** double-click `index.html`. No install, no server, no build step. Works offline.

Files:

```
index.html    the editor
config.js     tiles, tileset rules, brushes, spawn types, sprite paths — edit this, not index.html
images/       the game's art, already wired up in config.js
```

---

## Workflow

1. Type the stage name (`scene1` or `scene2`) in the toolbar — it only names the saved files.
2. **Terrain tab** — paint the cave. See [Terrain](#terrain) below.
3. **Enemy tab** — Alien1, Alien2, Mage, Obstacle.
4. **PowerUp tab** — the five pickups.
5. **Special tab** — `StageEnd` (ends stage 1) and `Boss` (ends stage 2). One of each per level:
   placing a second moves the existing one instead of duplicating it.
6. **Save CSVs** — downloads `<stage>-terrain.csv` and `<stage>-spawns.csv`.
7. Copy both into the game's `src/levels/`.

Enemies, power-ups and specials live on separate tabs but export into the **same** spawns CSV — that's
the format the game reads. Whichever tab you're on, the other categories are still drawn, just faded,
so you can see how they interleave.

The browser will ask about the second download the first time ("allow multiple downloads") — say yes,
otherwise only the terrain file arrives.

## Loading existing levels

**Load CSVs…** opens a file picker. Select **both** files of one stage (`Cmd`-click to multi-select)
and open them together:

```
GameDev/p1/src/levels/
  scene1-terrain.csv   scene1-spawns.csv
  scene2-terrain.csv   scene2-spawns.csv
```

Nothing is routed or auto-detected — what you load is what you edit, one stage at a time. Terrain
length and the stage name are read from the files, so **Save CSVs** writes the same names back.
Loading just one of the two files is fine; the other keeps whatever is already in the editor.

Order doesn't matter: terrain and spawns are told apart by content, not only by filename. Rows
shorter than the rest are padded with `0`; duplicate frames in a hand-written spawn file are merged
(the last one wins, matching the game's own `HashMap` behaviour).

## Terrain

Two tools, on the Terrain tab only:

- **Brush** (`B`) — click and drag to paint single tiles.
- **Rect fill** (`R`) — click a start corner, click an end corner, and the whole block between fills.
  Dragging corner to corner works too. Right-click does the same but erases. The block is previewed
  as you move, with its size shown, and `Esc` cancels a pending corner.

### Tiles

| id | tile | carries |
|---|---|---|
| 0 | empty | — |
| 1 | cave left | — |
| 2 | stone | — |
| 3 | cave upper | cave middle *below* it |
| 4 | cave lower | cave middle *above* it |
| 5 | cave middle | — |
| 6 | cave right | — |
| 7 | cave block | — |

Every non-zero id is a full 50×50 solid cell in game — the number only picks the look. Convention:
cap a run with `1` and `6`, fill with `7`, use `2` for pillars and structures.

### Tileset rules

The two cave caps carry their rock band at one edge and flat interior at the other, so the column on
the interior side has to be filled or the background shows through. The editor does that for you,
with either tool:

```
place 3 (cave upper)     place 4 (cave lower)     and it stops at what's there
row0  .                  row0  5                  row0  .
row1  3   <- you          ...  5                  row1  3   <- you
row2  5                  row11 5                  row2  5
...   5                  row12 4   <- you         row3  5
row13 5                  row13 .                  row4  2   <- untouched
```

Existing terrain is never overwritten — the fill stops at the first solid cell. Erasing never
triggers a rule. On rect fill only the block's outer edges spread, since everything inside is already
solid. All of it is one undo step.

Edit the rules in `config.js`; `below`, `above`, or both:

```js
tileRules: {
  3: { below: 5 },     // cave upper -> cave middle underneath
  4: { above: 5 },     // cave lower -> cave middle above it
},
```

### Composite brushes

The last palette entry, **Cave platform**, is one brush that writes three tiles. Rect fill with it
caps the block automatically: `cave left` down the first column, `cave block` between, `cave right`
down the last.

```
rect fill 6 columns wide, Cave platform selected

1 7 7 7 7 6
1 7 7 7 7 6
```

A one-column fill is all middle; a two-column fill is just the two caps. Erasing ignores the pattern.
The Brush tool paints plain `mid`. Add your own in `config.js`:

```js
brushes: [
  { label: "Cave platform", code: "CP", left: 1, mid: 7, right: 6 },
],
```

Composite brushes are mouse-only — the number keys pick plain tiles.

## Stage endings

There is no stage switch to set. The editor works out which stage you're building from what's in it:

| what's in the level | read as | rules applied |
|---|---|---|
| a `StageEnd` | stage 1 | exactly one, and nothing after it |
| a `Boss` | stage 2 | exactly one, nothing after it, 500+ quiet frames before it, open arena |
| both | mistake | ERROR — stage 1 ends on the marker, stage 2 on the boss |
| neither | unfinished | WARN — no ending yet |

Power-ups carry from stage 1 into stage 2 (and HP refills), so stage 2's power-up budget can be
leaner.

## Simple view and Sprite view

The **Simple view / Sprite view** button (or `V`) toggles how things are drawn.

- **Simple** — flat colours with short codes: `A1` Alien1, `A2` Alien2, `MG` Mage, `O` Obstacle,
  `B` Boss, `P1`–`P5` power-ups, `CL`/`ST`/`CU`/`CD`/`CM`/`CR`/`CB` for tiles 1–7. Fastest to read
  and edit.
- **Sprite** — the real game art from `images/`, drawn at the size the game draws it, so density and
  overlap read truthfully. Sprite view is the default. The animated GIFs (Alien1, Alien2, Mage, Boss)
  actually animate; set `animateSprites: false` in `config.js` to stop the repaint tick.

Simple is also the fallback: any type with no sprite configured, or whose image fails to load, keeps
drawing as a coloured code even in Sprite view. So the editor works fine with no art at all.

`StageEnd` has no art — it always draws as a full-height dashed line with a label, since it's a
timeline marker, not an entity. The `Boss` draws with a tinted band showing the screen it takes over.

## Adding or changing spawn types

Add an entry to `spawnTypes` in `config.js`. Nothing else to change.

```js
{ type: "Alien2", code: "A2", category: "enemy",
  color: "#b48bff", speed: 1, size: [61, 56], sprite: "alien2.gif" },
```

- `type` is written verbatim into the CSV — it must match the game's spelling exactly. An unknown
  type spawns nothing; the editor flags that as an ERROR.
- `category` is `"enemy"`, `"powerup"` or `"special"` — that's what decides the tab.
- `speed` is px/frame and only drives the drift indicator; it's never exported.
- `size` is the draw size in world px, taken from §6 of `LEVEL_FORMAT_V2.md`.
- `unique: true` — one per level; placing another moves it.
- `marker: true` — not an entity: drawn as a full-height line, exported with `x,y = 0,0`.
- `note` — the tooltip on the palette button.

`config.js` is loaded with a plain `<script>` tag, so it works straight off the filesystem. If it ever
fails to load, the editor falls back to a built-in copy of the same defaults and keeps working.

## Controls

| | |
|---|---|
| Left drag | Paint tile (Terrain) / place spawn (other tabs) |
| Right drag | Erase to empty (Terrain) / delete spawn |
| `B` / `R` | Brush tool / Rect fill tool (Terrain) |
| Click, click (Rect) | Set start corner, then end corner — fills the block between |
| Drag a marker | Move a spawn |
| Drag on the ruler | Select a column range |
| `Ctrl/Cmd+C` / `Ctrl/Cmd+V` | Copy selected columns / paste at the cursor column |
| `Delete` | Clear selected columns, or delete the selected spawn |
| `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` | Undo / redo |
| `Ctrl/Cmd+S` | Save |
| `Tab` | Cycle Terrain → Enemy → PowerUp → Special |
| `V` | Toggle Simple / Sprite view |
| `0` | Empty tile (Terrain) |
| `1` `2` `3` … | Pick the nth tile, or the nth spawn type on a spawn tab |
| `Esc` | Clear selection, or cancel a pending rect corner |
| Scroll wheel | Pan horizontally · `+` / `−` buttons zoom |

## Things the editor guarantees

- **Every terrain row has the same column count.** Rows are stored as one flat array, so the shearing
  bug described in the spec cannot happen.
- **No two spawns share a frame.** Spawns are keyed by frame. Placing on a taken frame auto-nudges to
  the nearest free one (a 1-frame shift is 16 ms — visually identical).
- **No spawn outside the valid range.** The red band on the left is world x < 716, which maps to a
  negative frame. Clicks there are refused.
- **One StageEnd and one Boss at most** — placing a second moves the first.
- **Output format is exact** — no spaces, no decimals, no header row, `#` comments only, and markers
  export as `frame,StageEnd,0,0`.

## Reading the canvas

- **Dashed white box** — one screen (716 px). What the player sees at once.
- **Dashed orange line** — `y = 640`, the lowest the player can fly. A gap below it is unreachable.
- **Dashed tail on a marker** — that type moves slower than the terrain, so it drifts backwards
  relative to the tiles. Alien1 and Alien2 move 1 px/frame against the terrain's 2. The tail shows
  roughly where it is 2 seconds after entering. Obstacle, Mage and power-ups match terrain speed.
- **Blue band at the far right** — the last screen's worth of the stage. The frame numbers there run
  past the last terrain column, where the game wraps the terrain back to column 0. Spawns are still
  legal (that's where `StageEnd` at frame 17900 lives); terrain painting is not.
- **Ruler** — column number on top, seconds below.

## Warnings panel

Appears under the canvas when something is wrong. Click a row to jump there.

Terrain:

- `ERROR` impassable column (solid rows 0–13) — softlocks the stage.
- `ERROR` widest gap is 1 tile — the player is 45 px tall in a 50 px hole.
- `ERROR` the only opening is below `y = 640` — unreachable.
- `WARN` widest gap is 2 tiles (100 px) — tight but fair. Three tiles is comfortable.

Spawns and stage structure:

- `ERROR` spawn type not in `config.js` — the game will spawn nothing there.
- `ERROR` a `StageEnd` and a `Boss` in the same level — those are two different stages.
- `ERROR` more than one `StageEnd` or `Boss`, or spawns after either of them.
- `WARN` no `StageEnd` and no `Boss` — the level has no ending yet.
- `WARN` less than 500 frames of quiet before the Boss — the fight needs room to start.
- `WARN` terrain left standing in the boss arena.
- `INFO` enemies outside the usual `y` 80–560 band.
- `INFO` 10+ seconds with no spawns and unchanging terrain — dead air. The stretch after the
  Boss/StageEnd is ignored, since that silence is deliberate.

## Length

720 columns = 5 minutes = 18000 frames, the default (`defaultColumns` in `config.js`). The math is
`columns = frames × 2 ÷ 50`. Change the Columns field to resize; growing pads with empty tiles,
shrinking asks first and drops anything past the end.
