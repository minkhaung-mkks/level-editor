# Level Format Spec — Side-Scrolling Space Shooter

This document fully describes the level data format for a Java/Swing side-scrolling
shoot-'em-up. It is written so that a level editor can be built against it **without
access to the game's source code**.

Everything here is already implemented and working in the game. The editor's job is to
produce these two CSV files; the game reads them at startup.

---

## 1. Game basics

| Property | Value |
|---|---|
| Screen size | 716 × 700 px |
| Frame rate | 60 FPS (fixed) |
| Scroll direction | Right to left (player faces right) |
| Player position | Fixed near the left edge, `x = 40` at start; player can move on both axes |
| Player sprite size | 30 × 45 px |

The player flies on the left, enemies enter from the right edge and travel left, and the
terrain scrolls past underneath and overhead.

**Time is measured in frames.** Frame 0 is the moment the stage starts. Frame `N` happens
at `N / 60` seconds. A five-minute stage is **18,000 frames**.

---

## 2. Files

A stage is two CSV files:

```
src/levels/<stage>-terrain.csv    the solid terrain grid
src/levels/<stage>-spawns.csv     the timeline of enemies and pickups
```

e.g. `scene1-terrain.csv`, `scene1-spawns.csv`.

**Shared parsing rules for both files:**

- Plain commas as separators. No quoting, no escaping — values never contain commas.
- Lines beginning with `#` are comments and ignored.
- Blank lines are ignored.
- No header row (use a `#` comment instead if you want column labels).
- Values are parsed with `Integer.parseInt`, so **no spaces around numbers** and no
  decimals. `716` is fine, ` 716` is not, `716.0` is not.
- The parser is deliberately minimal and does **not** validate. Malformed data will
  either throw and abort the load or produce a silently wrong level. The editor is
  responsible for emitting correct files.

---

## 3. Terrain file

A grid of integers. One line per **screen row**, one value per **tile**.

```
# 0 = empty, 1 = rock, 2 = metal
0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,0,0,0,0
0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0
...
1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1
```

### Dimensions

| | |
|---|---|
| Tile size | **50 × 50 px** |
| Rows | **exactly 14** (700 px ÷ 50). Row 0 is the top of the screen, row 13 the bottom. Extra rows are never drawn. |
| Columns | Any number. This is the level's length. |
| **All rows must have the same number of columns** | Not validated. Unequal rows do not crash — each row wraps independently, so the level silently shears apart as it scrolls. This is the single most important thing for the editor to guarantee. |

### Tile values

| Value | Meaning | Appearance |
|---|---|---|
| `0` | Empty — open space, player flies through freely | nothing drawn |
| `1` | Rock — **solid** | flat brown block `RGB(90, 65, 45)` |
| `2` | Metal — **solid** | flat grey-blue block `RGB(95, 100, 110)` |

**Any non-zero value is solid.** The number only selects the colour. `1` and `2` behave
identically in gameplay. (Both are placeholder art and will be replaced by sprites later,
so the editor should treat them as two interchangeable "material" labels rather than
anything mechanically distinct.)

### Terrain behaviour

- Scrolls left at **2 px per frame**.
- Solid tiles **kill the player on contact** and **destroy player shots** on contact.
- Enemies ignore terrain entirely — they fly straight through it.
- The grid **wraps**: after the last column it repeats from the first. Make the file long
  enough to cover the stage and the wrap never happens during play.

### Level length

```
columns = (stage length in frames × 2) ÷ 50
```

| Stage length | Frames | Terrain columns |
|---|---|---|
| 30 seconds | 1,800 | 72 |
| 1 minute | 3,600 | 144 |
| **5 minutes** | **18,000** | **720** |

A 14 × 720 grid is about 10,000 numbers and ~20 KB. There is no performance cost to a
long level — the game only draws the ~16 columns currently on screen.

### Playability constraints the editor should enforce or warn about

- The player sprite is **30 × 45 px**, so a vertical gap of one tile (50 px) is
  *technically* passable but brutal. **Three tiles (150 px) is a comfortable minimum**
  for a corridor; two (100 px) is tight-but-fair.
- Collision uses the player's full bounding box against tile cells — there is no
  forgiveness margin, no sub-tile shapes, no slopes. A tile is either fully solid or
  fully empty.
- A column that is solid from row 0 to row 13 is an impassable wall and softlocks the
  stage. The editor should flag this.
- The player's vertical movement is clamped to roughly `y = 2` … `y = 640`, so a gap that
  exists only below y=640 is unreachable.

---

## 4. Spawn file

One spawn per line: `frame,type,x,y`

```
# frame,type,x,y
50,PowerUp-SpeedUp,716,100
200,Alien1,716,200
450,Obstacle,716,150
```

| Column | Type | Meaning |
|---|---|---|
| `frame` | int | When it appears, in frames from stage start. `frame ÷ 60` = seconds. |
| `type` | string | What to create — see the table below. Case-sensitive, no spaces. |
| `x` | int | Spawn X position. **Use `716`** (the right screen edge) so things enter from off-screen. |
| `y` | int | Spawn Y position, `0` = top of screen. Range roughly `0`–`650`. |

### Valid types

| Type | Behaviour | Speed | Notes |
|---|---|---|---|
| `Alien1` | Flies straight left, randomly drops bombs that travel left and kill the player | 1 px/frame | Worth 10 points |
| `Obstacle` | Inert asteroid. Kills player on contact, blocks shots. Cannot be destroyed. | 2 px/frame | Drawn as a brown circle, 60 × 60 px |
| `PowerUp-SpeedUp` | Pickup, increases player movement speed | 2 px/frame | Max 2 can be collected |

An unrecognised type prints `Unknown enemy type: <name>` to the console and spawns
nothing. **The editor should offer these as a fixed dropdown, not free text.**

Additional types (`Alien2`, `PowerUp-MultiShot`, a boss) are planned. Ideally the editor
reads its type list from a config file so new types can be added without changing the tool.

### ⚠ Critical constraint: one spawn per frame

Spawns are stored in a `HashMap` keyed by frame number. **Two lines with the same frame
number means the second silently replaces the first** — no error, the first enemy simply
never appears.

The editor **must** guarantee unique frame numbers across the whole file. To place a
group of enemies "simultaneously", use consecutive frames:

```
400,Alien1,716,400
401,Alien1,716,450
402,Alien1,716,500
403,Alien1,716,550
```

At 60 FPS these are 16.7 ms apart — visually identical to a simultaneous spawn.

### Speeds and terrain sync

This matters for previewing:

- `Obstacle` and `PowerUp-SpeedUp` move at **2 px/frame — the same speed as the terrain**,
  so they stay locked to their terrain position. An obstacle placed to sit in a gap will
  stay in that gap.
- `Alien1` moves at **1 px/frame — slower than the terrain**, so it *drifts backwards
  relative to the terrain* as the level scrolls. Do not assume an alien stays aligned with
  the terrain feature it spawned next to.
- Player shots travel **right at 20 px/frame**.

To find which terrain column is at a given screen position on a given frame:

```
terrain_column = (frame × 2 + screen_x) ÷ 50
```

So an object spawning at `x = 716` on frame `F` enters alongside terrain column
`(F × 2 + 716) ÷ 50`. Inverting it — terrain column `C` reaches the spawn edge at:

```
frame = (C × 50 − 716) ÷ 2
```

---

## 5. What the editor should do

Core requirements:

1. **Visual terrain painting.** A 14-row grid, horizontally scrollable across hundreds of
   columns. Click/drag to paint tile values, with a palette for `0`/`1`/`2`. Show the
   tiles in their real colours at real proportions.
2. **A screen-viewport overlay.** Since only ~14 columns (716 px) are visible at once,
   show a frame that indicates what the player actually sees, so the designer can judge
   pacing.
3. **A spawn timeline** aligned to the same horizontal axis as the terrain, so enemies can
   be placed relative to terrain features. The X axis is frames; the mapping to terrain
   columns is `column = frame × 2 ÷ 50`.
4. **Unique-frame enforcement** on spawns. Auto-nudge to the next free frame when a
   collision would occur, or refuse the placement.
5. **Equal-length row enforcement** on terrain. Pad with `0` when the grid is extended.
6. **Export both CSVs** in exactly the format above.
7. **Import existing CSVs**, so current levels can be opened and edited.

Nice to have:

- Ruler showing seconds as well as frames (`frame ÷ 60`).
- Copy/paste of column ranges, for repeating motifs.
- Warning for impassable columns and for gaps under 100 px.
- Preview scrub: drag through frames and watch terrain scroll with spawns appearing.
- Undo/redo.

**Suggested implementation:** a single self-contained HTML file with inline CSS and JS,
using a `<canvas>` for the grid. No build step, no server, opens by double-clicking; use
the File System Access API or plain download/upload for the CSVs. This keeps the tool
completely separate from the game project, which matters — see below.

---

## 6. Rules for the editor project

- The editor is a **separate tool**. It must not be placed inside the game project
  directory, and it must not import from or modify the game's source.
- Its only interface with the game is the two CSV files described above.
- It must not add any file to the game project other than files under `src/levels/`.
- It must not change the CSV format — the game's parser is fixed and minimal.

---

## 7. Reference: a working terrain file

This is a real, playable 14 × 40 terrain. Opening stretch of flat ground, a corridor
around columns 16–23 (gap of five tiles), an open section, then a tall mountain at
columns 32–39.

```
# 0 = empty, 1 = rock, 2 = metal
0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2
0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1
0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1
0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1
0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1
2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1
1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1
```

And its matching spawn file:

```
# frame,type,x,y
50,PowerUp-SpeedUp,716,100
150,PowerUp-SpeedUp,716,100
200,Alien1,716,200
250,PowerUp-SpeedUp,716,100
300,Alien1,716,300
350,PowerUp-SpeedUp,716,100
400,Alien1,716,400
401,Alien1,716,450
402,Alien1,716,500
403,Alien1,716,550
450,Obstacle,716,150
470,Obstacle,716,400
500,Alien1,716,100
501,Alien1,716,150
502,Alien1,716,200
503,Alien1,716,350
600,Obstacle,716,250
700,Obstacle,716,500
800,Obstacle,716,100
```
