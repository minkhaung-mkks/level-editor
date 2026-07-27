/* =========================================================================
   Level Editor configuration — matches LEVEL_FORMAT_V2.md.

   Edit this file to add spawn types or point the editor at sprite images.
   No build step — just save and reload the editor.

   Sprites are optional. Any entry with an empty `sprite` (or an image that
   fails to load) falls back to the flat colour + short code used by Simple
   view, so the editor always works even with no art at all.
   ========================================================================= */

window.EDITOR_CONFIG = {

  // Folder holding the sprite images, relative to index.html.
  spriteDir: "images/",

  // ---- Terrain tiles ----------------------------------------------------
  // Keys are the numbers written to the terrain CSV. 0 is always empty and
  // cannot be configured. Every non-zero id is equally solid in-game — a full
  // 50x50 collision cell — the number only picks the look.
  //
  // Authoring convention: cap a run with 1 (left) and 6 (right), fill with 7,
  // use 2 for pillars and structures.
  tiles: {
    1: {
      label:  "Cave left",
      code:   "CL",                       // shown in Simple view
      color:  "rgb(84,63,48)",
      sprite: "terrain_cave_left.png",
    },
    2: {
      label:  "Stone",
      code:   "ST",
      color:  "rgb(95,100,110)",
      sprite: "terrain_stone.png",
    },
    3: {
      label:  "Cave upper",
      code:   "CU",
      color:  "rgb(74,56,43)",
      sprite: "terrain_cave_upper.png",
    },
    4: {
      label:  "Cave lower",
      code:   "CD",
      color:  "rgb(66,50,39)",
      sprite: "terrain_cave_lower.png",
    },
    5: {
      label:  "Cave middle",
      code:   "CM",
      color:  "rgb(58,45,36)",
      sprite: "terrain_cave_middle.png",
    },
    6: {
      label:  "Cave right",
      code:   "CR",
      color:  "rgb(84,63,48)",
      sprite: "terrain_cave_right.png",
    },
    7: {
      label:  "Cave block",
      code:   "CB",
      color:  "rgb(90,68,50)",
      sprite: "terrain_cave_mid.png",
    },
  },

  // ---- Tileset rules ----------------------------------------------------
  // What a tile drags along with it. `below` / `above` fill the cells on that
  // side of the same column, stopping at the first tile that is already solid —
  // so a cap gets its body for free and nothing you painted earlier is
  // overwritten. Each cave cap carries its rock band at one edge, so the filled
  // side is the one the band faces away from.
  tileRules: {
    3: { below: 5 },                  // cave upper -> cave middle underneath
    4: { above: 5 },                  // cave lower -> cave middle above it
  },

  // ---- Composite brushes ------------------------------------------------
  // A brush that caps the block it fills. Rect fill writes `left` down the
  // first column, `right` down the last one and `mid` everywhere between; a
  // one-column-wide fill is all `mid`. The Brush tool paints plain `mid`.
  brushes: [
    {
      label: "Cave platform",
      code:  "CP",
      left:  1,                       // terrain_cave_left.png
      mid:   7,                       // terrain_cave_mid.png
      right: 6,                       // terrain_cave_right.png
    },
  ],

  // ---- Spawn types ------------------------------------------------------
  // `type` is written verbatim into the spawns CSV, so it must match the
  // game's spelling exactly — an unknown type spawns nothing.
  //
  // category  "enemy", "powerup" or "special" — decides which tab it's under.
  // code      short label for Simple view (keep to 1-3 characters).
  // speed     px/frame. Only drives the drift indicator; never exported.
  //           Terrain scrolls at 2, so anything slower drifts backwards.
  // size      [w, h] in world px — the size the game draws the sprite at.
  // unique    only one per level; placing another moves the existing one.
  // marker    not a real entity; drawn as a full-height line, exported x,y = 0.
  spawnTypes: [
    {
      type: "Alien1", code: "A1", category: "enemy",
      color: "#ff6b6b", speed: 1, size: [57, 44], sprite: "alien1.gif",
      hp: 1, note: "green dragon — flies straight left, drops bombs",
    },
    {
      type: "Alien2", code: "A2", category: "enemy",
      color: "#b48bff", speed: 1, size: [61, 56], sprite: "alien2.gif",
      hp: 1, note: "ceiling crawler — hangs from a thread, tracks the player, faster bombs",
    },
    {
      type: "Mage", code: "MG", category: "enemy",
      color: "#4fd1ff", speed: 2, size: [106, 96], sprite: "mage.gif",
      hp: 3, note: "crystal mage — wanders the right half, casts a homing fireball",
    },
    {
      type: "Obstacle", code: "O", category: "enemy",
      color: "#c98b52", speed: 2, size: [41, 42], sprite: "obstacle.png",
      note: "asteroid — drifts at terrain speed, blocks shots, 1 HP on contact",
    },

    {
      type: "PowerUp-SpeedUp", code: "P1", category: "powerup",
      color: "#5ad1a0", speed: 2, size: [27, 36], sprite: "powerup_speed.png",
      note: "speed +, max 2",
    },
    {
      type: "PowerUp-MultiShot", code: "P2", category: "powerup",
      color: "#ffc043", speed: 2, size: [59, 36], sprite: "powerup_multi.png",
      note: "max shots +1, max 4",
    },
    {
      type: "PowerUp-SplitShot", code: "P3", category: "powerup",
      color: "#7ee08a", speed: 2, size: [33, 36], sprite: "powerup_split.png",
      note: "adds a satellite pod, max 2",
    },
    {
      type: "PowerUp-BigShot", code: "P4", category: "powerup",
      color: "#ff9ad5", speed: 2, size: [38, 36], sprite: "powerup_big.png",
      note: "bigger/stronger shots, max 2",
    },
    {
      type: "PowerUp-Heal", code: "P5", category: "powerup",
      color: "#ff6f91", speed: 2, size: [36, 36], sprite: "powerup_heal.png",
      note: "+1 HP",
    },

    {
      type: "Boss", code: "B", category: "special",
      color: "#ff3b6b", speed: 2, size: [266, 240], sprite: "boss.gif",
      hp: 50, unique: true,
      note: "Mother Adam — pinned to the right edge, stage 2 only, ends the game when killed",
    },
    {
      type: "StageEnd", code: "END", category: "special",
      color: "#59a6ff", speed: 2, size: [50, 50], sprite: "",
      unique: true, marker: true,
      note: "stage 1 exit marker — x,y ignored, must be the last line",
    },
  ],

  // ---- Defaults ---------------------------------------------------------
  startInSpriteView: true,    // open in Sprite view when art is present
  defaultColumns: 720,        // 720 columns = 5 minutes
  animateSprites: true,       // redraw a few times a second so the GIFs move
};
