# Level Format Spec v2 — Side-Scrolling Space Shooter

Update to the original `LEVEL_FORMAT.md`. Give this whole file to the level editor so
it can update itself. Everything below reflects the game as currently implemented.

Changes since v1, in short: **two stages**, five power-up types, three enemy types plus
a boss, a `StageEnd` marker, seven terrain tile ids with real tile art, and sprite art
for every entity (sizes listed in §6 so the editor can preview accurately).

---

## 1. Game basics (unchanged)

| Property | Value |
|---|---|
| Screen | 716 × 700 px |
| Frame rate | 60 FPS fixed — `frame ÷ 60` = seconds |
| Scroll | right to left; terrain moves 2 px/frame |
| Stage length | 18,000 frames = 5 minutes |
| Player | starts near left edge, moves both axes, 5 HP |

## 2. Files — now four (two per stage)

```
src/levels/scene1-terrain.csv    stage 1 terrain
src/levels/scene1-spawns.csv     stage 1 timeline (must end with StageEnd)
src/levels/scene2-terrain.csv    stage 2 terrain
src/levels/scene2-spawns.csv     stage 2 timeline (must contain one Boss)
```

`test-spawns.csv` / `test-terrain.csv` are scratch data — ignore them.

Parsing rules (unchanged): comma-separated, `#` lines and blank lines skipped, no
header row, integers only, no quoting. The parser does not validate; the editor is
responsible for emitting correct files.

### Stage endings — new and important

- **Stage 1** must contain exactly one `StageEnd` line (type `StageEnd`, x/y ignored —
  use `0,0`). When that frame arrives the stage fades out and stage 2 begins. Nothing
  after it matters; keep it last.
- **Stage 2** must contain exactly one `Boss` line and **no** `StageEnd`. The stage ends
  when the boss dies. Leave a quiet stretch (~500+ frames) before the boss and no spawns
  after it — the fight needs the screen.
- Player upgrades carry from stage 1 into stage 2 (HP refills), so stage 2's power-up
  budget can be leaner.

## 3. Terrain file

Same grid format: one line per screen row, **exactly 14 rows**, any number of columns,
all rows equal length, 50 × 50 px tiles, wraps after the last column.

720 columns = one full 5-minute stage with no wrap during play.

### Tile ids — expanded to 7

| id | name | image file | solid? |
|---|---|---|---|
| 0 | empty | — | no |
| 1 | cave block, left edge | `terrain_cave_left.png` | yes |
| 2 | stone | `terrain_stone.png` | yes |
| 3 | cave upper | `terrain_cave_upper.png` | yes |
| 4 | cave lower | `terrain_cave_lower.png` | yes |
| 5 | cave middle | `terrain_cave_middle.png` | yes |
| 6 | cave block, right edge | `terrain_cave_right.png` | yes |
| 7 | cave block, middle | `terrain_cave_mid.png` | yes |

**Every non-zero id is equally solid** — a full 50×50 collision cell regardless of the
art's transparent parts. Ids differ only visually. Authoring convention: cap a run with
`1` (left) and `6` (right), fill with `7`; use `2` for pillars/structures.

Terrain touch now costs the player 1 HP and shoves the ship out (no longer instant
death), but the editor should still warn on impassable full-height columns and on gaps
under 100 px.

## 4. Spawn file

Format per line, unchanged: `frame,type,x,y` — one spawn per frame, unique frames
mandatory (duplicates silently overwrite).

### Valid types — the full current set

| type | what it is | behavior | HP | speed |
|---|---|---|---|---|
| `Alien1` | green dragon | flies straight left, drops bombs (25×14, 4 px/f left) | 1 | 1 px/f |
| `Alien2` | ceiling crawler | hangs from a thread at the top, tracks the player vertically, drops faster bombs (34×16, 7 px/f) | 1 | 1 px/f |
| `Mage` | crystal mage | flies in, wanders the right half, telegraphs with a cast animation, fires a homing-ish fireball (45×44) | 3 | 2 px/f |
| `Obstacle` | asteroid | drifts left, blocks shots, breaks after hits, 1 HP damage on contact | multi | 2 px/f |
| `Boss` | **Mother Adam** (stage 2 only, once) | giant pinned to the right edge; phases: crescents → +3-way bombs → +meteor rain with "!" telegraphs | 50 | static |
| `PowerUp-SpeedUp` | speed +, max 2 | drifts left | — | 2 px/f |
| `PowerUp-MultiShot` | max shots +1, max 4 | drifts left | — | 2 px/f |
| `PowerUp-SplitShot` | adds a satellite pod that fires too, max 2 | drifts left | — | 2 px/f |
| `PowerUp-BigShot` | bigger/stronger shots, max 2 | drifts left | — | 2 px/f |
| `PowerUp-Heal` | +1 HP | drifts left | — | 2 px/f |
| `StageEnd` | stage-1 exit marker (x,y ignored) | fades to stage 2 | — | — |

Spawn `x` should be `716` (right edge) for everything except `StageEnd` (`0,0`).
`y` range: roughly 80–560 for enemies. `Alien2`'s y is where its thread anchors it.

Type list should be data-driven in the editor (config), since types have grown twice
already.

### Sync math (unchanged)

- terrain column at screen x on frame F: `(F × 2 + x) ÷ 50`
- terrain column C reaches the right edge at frame `(C × 50 − 716) ÷ 2`
- `Obstacle` and all power-ups move at terrain speed (stay aligned to terrain);
  `Alien1`/`Alien2` are slower and drift backward relative to terrain.

## 5. Reference: current stage files

The four CSVs in `src/levels/` were generated by `tools/gen_levels.py` (in the game
repo) and are known-good — use them to test import. Stage 1: 120 spawns, StageEnd at
17900. Stage 2: 114 spawns, Boss at 16200, arena open past terrain column 600.

## 6. Sprite inventory

Complete asset list so the editor can render real previews. All in `src/images/`.
"Display" = size the game draws (sheets are sliced then scaled to a target height).

### Entities (what the editor should preview per spawn type)

| spawn type | image | file size | layout | display size |
|---|---|---|---|---|
| `Alien1` | `alien1_packed.png` | 416×240 | 4 cols × 3 rows (IDLE/MOVE/SHOOT) | ~57×44 |
| `Alien2` | `alien_2.png` | 248×245 | sheet | ~56 tall |
| `Mage` | `mage.png` | 717×502 | 6 cols × 4 rows (IDLE/MOVE/SHOOT/DIE) | ~91×96 |
| `Boss` | `boss_packed.png` | 460×380 | 4 cols × 4 rows (TRIPLE/CRESCENT/METEOR/IDLE) | ~290×240 |
| `Obstacle` | `obstacle.png` | 41×42 | single | as-is |
| `PowerUp-SpeedUp` | `powerup_speed.png` | 27×36 | single | as-is |
| `PowerUp-MultiShot` | `powerup_multi.png` | 59×36 | single | as-is |
| `PowerUp-SplitShot` | `powerup_split.png` | 33×36 | single | as-is |
| `PowerUp-BigShot` | `powerup_big.png` | 38×36 | single | as-is |
| `PowerUp-Heal` | `powerup_heal.png` | 36×36 | single | as-is |
| player (for scale) | `player_sheet.png` | 613×407 | sheet | ~36 tall |

### Terrain tiles

`terrain_cave_left/lower/mid/middle/right/upper.png`, `terrain_stone.png` — all
~120×121, drawn at 50×50. Mapping in §3.

### Parallax backgrounds (draw behind the grid for context, optional)

| file | size | role |
|---|---|---|
| `back.png` | 304×240 | farthest layer, 1 px/f |
| `far.png` | 352×240 | middle layer, 2 px/f |
| `middle_top.png` | 142×107 | near ceiling rocks, 3 px/f, top-anchored |
| `middle_bottom.png` | 137×160 | near floor mountain, 3 px/f, bottom-anchored |

### Projectiles & VFX (not placeable — listed for completeness)

`alien_bomb.png` 25×14 · `alien2_bomb.png` 34×16 · `boss_bomb.png` 21×22 ·
`meteor.png` 25×54 · `mage_fireball.png` 45×44 · `crescent_1..3.png` 34×40 ·
`shot_1..3.png` (player shot levels) · `split_1..3.png` (satellite shot levels) ·
`explosion_1..3.png` · `obstacle_explosion_1..4.png` · `player_explosion_1..3.png`

### Full-screen art (not for the editor)

`title.jpg`, `game_start_1..3.jpg`, `game_win_1..4.jpg`, `game_over.jpg` — 716×700.

### Unused/source files the editor should ignore

`boss_upscale.png`, `mage.gif`/`alien1.gif`/`alien2.gif`/`boss.gif`/`player.gif`
(reference gifs), `powerups.png`, `projectiles_vfx.png`, `explosions_obstacles.png`
(source sheets), `spites.png`, `shot.png`, `player.png`, `powerup-s.png` (old starter
art).

## 7. Editor requirements delta (v1 → v2)

1. Type dropdown: the 11 types in §4, loaded from config.
2. Stage tabs or file pairs: scene1 + scene2, each with its terrain + spawn file.
3. Validate: stage 1 has exactly one StageEnd (last); stage 2 exactly one Boss, no
   StageEnd, no spawns after the Boss.
4. Tile palette: ids 0–7 rendered with the real tile images.
5. Spawn markers rendered with the real entity sprites at display size (§6), so
   density and overlap read truthfully.
6. Everything else from v1 (unique frames, equal rows, viewport overlay, frame/second
   ruler, CSV import/export) still applies.
