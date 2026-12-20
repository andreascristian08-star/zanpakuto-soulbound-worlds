// The expanded block set: natural surface and underground materials, building blocks, Bleach's spiritual
// materials, decorations and water. Each block is one entry: its tile id (appended after the original 70, never
// renumbered), the item it gives and places, how it is mined, and its own 16x16 pixel pattern. The pattern is the
// single source for the block in the world (Game.tileTex) and its inventory icon (icons.ts), so they always match.
// Nothing here touches the canvas: patterns are grids of colours ("" = see-through).

export type Pat =
  | "soil" | "mud" | "richsoil" | "darksoil" | "gravel" | "pebbles" | "frozen" | "slate" | "limestone" | "mossstone" | "cracked" | "ancient" | "fossil" | "masonry" | "mineral"
  | "mossbrick" | "marble" | "decotile" | "panel" | "pillar" | "lattice" | "asphalt" | "paving" | "bambooplank" | "crystal" | "condensed" | "spiritstone" | "bone" | "corrupt" | "sealed"
  | "quincy" | "spiritmarble" | "corruptstone"
  // decorations (see-through, no collision)
  | "mushroom" | "flowers" | "tallgrass" | "vine" | "roots" | "leaves" | "bush" | "coral" | "reeds" | "branch" | "hanging" | "spikes" | "bones" | "fern" | "grave" | "slantern"
  | "torii" | "pole" | "lamp" | "mailbox" | "sign" | "bamboo" | "bambooleaf" | "water" | "window" | "remnant" | "wreckwood" | "oyster" | "crate" | "futonr";

export interface BlockDef {
  id: number; key: string; name: string; desc: string; color: string; pat: Pat;
  /** Mining time (seconds at base speed); tool class (default pick). */ hard: number; tool?: "pick" | "axe" | "shovel";
  /** Blocks movement (default true); a decoration is never solid. */ solid?: boolean;
  /** The item mined from it (default: its own key); "" = nothing. Not placeable when `place` is false. */ drop?: string; place?: boolean;
  /** Light it gives: colour and reach in blocks. */ light?: [string, number];
  /** Grass-like: the soil under its turf, and the turf colours [top, mid, edge, blade tips...]. */ turf?: string[];
  /** Hangs from the block above instead of standing on the one below. */ hang?: boolean;
  /** Pickaxe tier needed (1 stone, 2 iron, 3 reishi). */ tier?: number;
  /** Mining particles and sound family. */ sound?: "soft" | "stone" | "wood" | "glass" | "metal" | "bone";
}

let next = 71;
const id = () => next++;
// ---------- natural surface ----------
export const DARK_GRASS = id(), FOREST_GRASS = id(), FLOWER_GRASS = id(), MOSS_GRASS = id(), DRY_GRASS = id(), MUD = id(), RICH_SOIL = id(), DARK_SOIL = id(), GRAVEL = id(), PEBBLES = id(), FROZEN_DIRT = id();
// ---------- underground ----------
export const SLATE = id(), LIMESTONE = id(), MOSS_STONE = id(), CRACKED_STONE = id(), ANCIENT_STONE = id(), FOSSIL = id(), MASONRY = id(), MINERAL = id();
// ---------- building ----------
export const MOSS_BRICK = id(), MARBLE = id(), DECO_TILE = id(), WOOD_PANEL = id(), PILLAR = id(), LATTICE = id(), ASPHALT = id(), PAVING = id(), BAMBOO_PLANK = id();
// ---------- spiritual ----------
export const REISHI_CRYSTAL = id(), CONDENSED_STONE = id(), SPIRITSTONE = id(), BONE_BLOCK = id(), CORRUPT_REISHI = id(), SEALED_STONE = id(), QUINCY_CRYSTAL = id(), SPIRIT_MARBLE = id();
export const CORRUPT_GRASS = id(), CORRUPT_STONE = id();
// ---------- decorations ----------
export const MUSHROOM = id(), FLOWERS = id(), TALLGRASS = id(), VINE = id(), ROOTS = id(), FALLEN_LEAVES = id(), BUSH = id(), CORAL = id(), REEDS = id(), DEAD_BRANCH = id(), HANG_PLANT = id(), CRYSTAL_SPIKES = id(), BONES = id(), FERN = id();
export const GRAVESTONE = id(), STONE_LANTERN = id(), TORII = id(), POLE = id(), STREETLAMP = id(), MAILBOX = id(), SIGNPOST = id(), BAMBOO = id(), BAMBOO_LEAF = id(), WATER = id(), WINDOW = id();
/** Something the land remembers: a broken blade, a mark, a thing left behind. Look closely [T] to learn its story. */
export const REMNANT = id();
/** The sea: the sodden planks of a wreck on the sea floor, and oysters that sometimes hold a pearl. */
export const WRECK_WOOD = id(), OYSTER = id();
/** A fallen player's belongings, in a crate with their name over it (gone after a minute); the right half of a futon. */
export const DEATH_CRATE = id(), FUTON_R = id();
export const LAST_BLOCK = next - 1;

const B = (d: BlockDef) => d;
export const BLOCKS: BlockDef[] = [
  // natural surface: grass kinds keep their own soil under the turf, and their own blades
  B({ id: DARK_GRASS, key: "dark_grass", name: "Dark Grass", desc: "Deep, shaded turf from old forests.", color: "#4a3626", pat: "soil", hard: 0.3, tool: "shovel", drop: "dirt", place: false, turf: ["#2f6a3a", "#225a30", "#173f22", "#3f8a4a"], sound: "soft" }),
  B({ id: FOREST_GRASS, key: "forest_grass", name: "Forest Grass", desc: "Thick turf under a canopy.", color: "#5a3c24", pat: "richsoil", hard: 0.3, tool: "shovel", drop: "soil", place: false, turf: ["#3f9a3c", "#2f7a32", "#21582a", "#6cc458"], sound: "soft" }),
  B({ id: FLOWER_GRASS, key: "flower_grass", name: "Wildflower Grass", desc: "Turf spotted with wildflowers.", color: "#6b4428", pat: "soil", hard: 0.3, tool: "shovel", drop: "dirt", place: false, turf: ["#66c04e", "#4aa23e", "#357a2e", "#ffe680", "#ff8ac0", "#ffffff", "#9fd8ff"], sound: "soft" }),
  B({ id: MOSS_GRASS, key: "moss_grass", name: "Moss-covered Grass", desc: "Soft moss over damp soil.", color: "#4e3a2a", pat: "darksoil", hard: 0.3, tool: "shovel", drop: "dirt", place: false, turf: ["#8ab83a", "#6a9a2e", "#4a7424", "#b8d86a"], sound: "soft" }),
  B({ id: DRY_GRASS, key: "dry_grass", name: "Dry Grass", desc: "Sun-dried straw over hard earth.", color: "#8a6a44", pat: "pebbles", hard: 0.3, tool: "shovel", drop: "dirt", place: false, turf: ["#d8c06a", "#b89a4a", "#8a7234", "#efe09a"], sound: "soft" }),
  B({ id: MUD, key: "mud", name: "Mud", desc: "Wet, heavy earth from riverbanks.", color: "#4a3424", pat: "mud", hard: 0.35, tool: "shovel", sound: "soft" }),
  B({ id: RICH_SOIL, key: "soil", name: "Rich Soil", desc: "Dark, fertile forest earth.", color: "#3e2a1c", pat: "richsoil", hard: 0.3, tool: "shovel", sound: "soft" }),
  B({ id: DARK_SOIL, key: "dark_soil", name: "Dark Soil", desc: "Nearly black earth.", color: "#2c2018", pat: "darksoil", hard: 0.3, tool: "shovel", sound: "soft" }),
  B({ id: GRAVEL, key: "gravel", name: "Gravel", desc: "Loose stones from rivers and mountain paths.", color: "#7a7672", pat: "gravel", hard: 0.35, tool: "shovel", sound: "stone" }),
  B({ id: PEBBLES, key: "pebbles", name: "Stony Earth", desc: "Earth packed with small stones.", color: "#8a6a4a", pat: "pebbles", hard: 0.4, tool: "shovel", sound: "stone" }),
  B({ id: FROZEN_DIRT, key: "frozen_dirt", name: "Frozen Dirt", desc: "Earth frozen hard under the snow.", color: "#6a5a58", pat: "frozen", hard: 0.5, tool: "shovel", sound: "stone" }),
  // underground
  B({ id: SLATE, key: "slate", name: "Slate", desc: "Thin, dark layers of mountain stone.", color: "#4a5262", pat: "slate", hard: 0.7, sound: "stone" }),
  B({ id: LIMESTONE, key: "limestone", name: "Limestone", desc: "Pale, porous stone from shallow caves.", color: "#c9bf9e", pat: "limestone", hard: 0.55, sound: "stone" }),
  B({ id: MOSS_STONE, key: "moss_stone", name: "Mossy Stone", desc: "Stone grown over with moss.", color: "#6c6f78", pat: "mossstone", hard: 0.6, sound: "stone" }),
  B({ id: CRACKED_STONE, key: "cracked_stone", name: "Cracked Stone", desc: "Stone split by old pressure.", color: "#626570", pat: "cracked", hard: 0.45, drop: "stone", place: false, sound: "stone" }),
  B({ id: ANCIENT_STONE, key: "ancient_stone", tier: 1, name: "Ancient Stone", desc: "Carved stone from before the worlds were split.", color: "#6e6656", pat: "ancient", hard: 1.1, sound: "stone" }),
  B({ id: FOSSIL, key: "fossil", name: "Fossil", desc: "The bones of something very old, held in stone.", color: "#7a7468", pat: "fossil", hard: 0.8, sound: "bone" }),
  B({ id: MASONRY, key: "masonry", name: "Ruin Masonry", desc: "Great cut blocks from fallen buildings.", color: "#8a8272", pat: "masonry", hard: 0.9, sound: "stone" }),
  B({ id: MINERAL, key: "mineral", name: "Spirit Mineral", desc: "Green-veined rock. Smelts into building metal and charms.", color: "#5a6460", pat: "mineral", hard: 0.9, light: ["#6affc0", 2], sound: "stone" }),
  // building
  B({ id: MOSS_BRICK, key: "moss_brick", name: "Mossy Bricks", desc: "Old stone bricks gone green.", color: "#7a7e86", pat: "mossbrick", hard: 0.7, sound: "stone" }),
  B({ id: MARBLE, key: "marble", name: "Marble", desc: "White stone with grey veins.", color: "#e8e6e0", pat: "marble", hard: 0.8, sound: "stone" }),
  B({ id: DECO_TILE, key: "deco_tile", name: "Decorative Tiles", desc: "Glazed tiles in a pattern.", color: "#3d6a8a", pat: "decotile", hard: 0.5, sound: "glass" }),
  B({ id: WOOD_PANEL, key: "wood_panel", name: "Wooden Panel", desc: "Framed Japanese panelling.", color: "#6a4428", pat: "panel", hard: 0.4, tool: "axe", sound: "wood" }),
  B({ id: PILLAR, key: "pillar", name: "Stone Pillar", desc: "A fluted column to hold up a hall.", color: "#d6d2c6", pat: "pillar", hard: 0.7, sound: "stone" }),
  B({ id: LATTICE, key: "lattice", name: "Lattice Wall", desc: "A wall of crossed wooden slats.", color: "#5a3a22", pat: "lattice", hard: 0.35, tool: "axe", sound: "wood" }),
  B({ id: ASPHALT, key: "asphalt", name: "Asphalt", desc: "A town road.", color: "#3a3a40", pat: "asphalt", hard: 0.6, sound: "stone" }),
  B({ id: PAVING, key: "paving", name: "Paving Slabs", desc: "Pavement for streets and paths.", color: "#9a9a9e", pat: "paving", hard: 0.6, sound: "stone" }),
  B({ id: BAMBOO_PLANK, key: "bamboo_planks", name: "Bamboo Planks", desc: "Split bamboo, light and strong.", color: "#b8a65a", pat: "bambooplank", hard: 0.35, tool: "axe", sound: "wood" }),
  // spiritual
  B({ id: REISHI_CRYSTAL, key: "reishi_crystal", tier: 2, name: "Reishi Crystal", desc: "Spirit particles grown into crystal. Glows blue.", color: "#2a6a9a", pat: "crystal", hard: 1.2, light: ["#7fe6ff", 4], sound: "glass" }),
  B({ id: CONDENSED_STONE, key: "condensed_stone", tier: 2, name: "Condensed Spiritual Stone", desc: "Stone packed so tight with reiatsu that it hums.", color: "#2e3a6a", pat: "condensed", hard: 1.4, light: ["#7f9fff", 2], sound: "stone" }),
  B({ id: SPIRITSTONE, key: "spiritstone", tier: 2, name: "Ancient Spiritstone", desc: "Old stone written with runes that still glow.", color: "#3a3428", pat: "spiritstone", hard: 1.5, light: ["#ffd98a", 2], sound: "stone" }),
  B({ id: BONE_BLOCK, key: "bone_block", name: "Hollow Bone Block", desc: "Bone from great Hollows, fused into blocks.", color: "#e8e0cc", pat: "bone", hard: 0.8, sound: "bone" }),
  B({ id: CORRUPT_REISHI, key: "corrupt_reishi", tier: 2, name: "Corrupted Reishi", desc: "Reishi gone wrong. It pulses violet.", color: "#2a0e3a", pat: "corrupt", hard: 1.1, light: ["#c04aff", 3], sound: "glass" }),
  B({ id: SEALED_STONE, key: "sealed_stone", tier: 3, name: "Sealed Stone", desc: "Stone bound with paper seals. Very hard to break.", color: "#6a6a70", pat: "sealed", hard: 3, sound: "stone" }),
  B({ id: QUINCY_CRYSTAL, key: "quincy_crystal", tier: 2, name: "Ancient Quincy Crystal", desc: "Crystal marked with the Quincy cross.", color: "#9ad8f4", pat: "quincy", hard: 1.3, light: ["#cfefff", 3], sound: "glass" }),
  B({ id: SPIRIT_MARBLE, key: "spirit_marble", name: "Spiritual Marble", desc: "White marble threaded with pale blue light.", color: "#eef2f6", pat: "spiritmarble", hard: 0.9, light: ["#bfe6ff", 1], sound: "stone" }),
  B({ id: CORRUPT_GRASS, key: "corrupt_grass", name: "Corrupted Grass", desc: "Turf that spiritual pressure has turned black.", color: "#2a1e2a", pat: "darksoil", hard: 0.35, tool: "shovel", drop: "dark_soil", place: false, turf: ["#4a2a5a", "#38204a", "#22142e", "#a45cff"], sound: "soft" }),
  B({ id: CORRUPT_STONE, key: "corrupt_stone", name: "Corrupted Stone", desc: "Stone twisted by a spiritual wound.", color: "#3a2a44", pat: "corruptstone", hard: 0.8, sound: "stone" }),
  // decorations: no collision; broken at a touch
  B({ id: MUSHROOM, key: "mushroom", name: "Mushroom", desc: "Click to eat: restores 8 life. Grows in shade.", color: "#c8402e", pat: "mushroom", hard: 0.05, solid: false, place: false, sound: "soft" }),
  B({ id: FLOWERS, key: "flower", name: "Wildflower", desc: "A small flower. Place it to decorate.", color: "#ff8ac0", pat: "flowers", hard: 0.05, solid: false, sound: "soft" }),
  B({ id: TALLGRASS, key: "tallgrass", name: "Tall Grass", desc: "", color: "#4aa23e", pat: "tallgrass", hard: 0.03, solid: false, drop: "", sound: "soft" }),
  B({ id: VINE, key: "vine", name: "Vine", desc: "Hangs from cave roofs and branches.", color: "#3a8a3a", pat: "vine", hard: 0.05, solid: false, hang: true, sound: "soft" }),
  B({ id: ROOTS, key: "roots", name: "Roots", desc: "", color: "#6a4a2a", pat: "roots", hard: 0.05, solid: false, hang: true, drop: "", sound: "soft" }),
  B({ id: FALLEN_LEAVES, key: "fallen_leaves", name: "Fallen Leaves", desc: "", color: "#c8782e", pat: "leaves", hard: 0.03, solid: false, drop: "", sound: "soft" }),
  B({ id: BUSH, key: "bush", name: "Bush", desc: "A small bush. Place it to decorate.", color: "#2f7a3a", pat: "bush", hard: 0.1, solid: false, tool: "axe", sound: "soft" }),
  B({ id: CORAL, key: "coral", name: "Coral", desc: "From warm shallow water.", color: "#ff7a8a", pat: "coral", hard: 0.1, solid: false, sound: "bone" }),
  B({ id: REEDS, key: "reed", name: "Reeds", desc: "Riverside reeds. Good for paper and thatch.", color: "#7a8a3a", pat: "reeds", hard: 0.05, solid: false, sound: "soft" }),
  B({ id: DEAD_BRANCH, key: "dead_branch", name: "Fallen Branch", desc: "", color: "#6a4a32", pat: "branch", hard: 0.05, solid: false, drop: "wood", place: false, sound: "wood" }),
  B({ id: HANG_PLANT, key: "hanging_plant", name: "Hanging Plant", desc: "", color: "#4a9a4a", pat: "hanging", hard: 0.05, solid: false, hang: true, drop: "", sound: "soft" }),
  B({ id: CRYSTAL_SPIKES, key: "crystal_spikes", name: "Crystal Cluster", desc: "Small crystals. They glow where they grow.", color: "#7fe6ff", pat: "spikes", hard: 0.3, solid: false, light: ["#7fe6ff", 3], sound: "glass" }),
  B({ id: BONES, key: "bone", name: "Bones", desc: "Old bones. Ground into fertiliser or fused into bone blocks.", color: "#e8e0cc", pat: "bones", hard: 0.1, solid: false, sound: "bone" }),
  B({ id: FERN, key: "fern", name: "Fern", desc: "", color: "#3a8a3a", pat: "fern", hard: 0.03, solid: false, drop: "", sound: "soft" }),
  B({ id: GRAVESTONE, key: "gravestone", name: "Gravestone", desc: "A stone for the dead. Place it to decorate.", color: "#8a8a8e", pat: "grave", hard: 0.6, solid: false, sound: "stone" }),
  B({ id: STONE_LANTERN, key: "stone_lantern", name: "Stone Lantern", desc: "A tōrō: a shrine's stone lantern. Gives a soft light.", color: "#8a8a8e", pat: "slantern", hard: 0.6, solid: false, light: ["#ffcf7a", 5], sound: "stone" }),
  B({ id: TORII, key: "torii", name: "Torii Beam", desc: "Red-lacquered wood for shrine gates. You can walk through it.", color: "#c8302e", pat: "torii", hard: 0.4, solid: false, tool: "axe", sound: "wood" }),
  B({ id: POLE, key: "pole", name: "Wooden Pole", desc: "For telephone wires and street lamps.", color: "#5a4a3a", pat: "pole", hard: 0.3, solid: false, tool: "axe", sound: "wood" }),
  B({ id: STREETLAMP, key: "streetlamp", name: "Street Lamp", desc: "A lamp for a pole. Lights the street at night.", color: "#ffe9a0", pat: "lamp", hard: 0.3, solid: false, light: ["#ffe9a0", 7], sound: "metal" }),
  B({ id: MAILBOX, key: "mailbox", name: "Mailbox", desc: "A red postbox from Karakura's streets.", color: "#c8302e", pat: "mailbox", hard: 0.4, solid: false, sound: "metal" }),
  B({ id: SIGNPOST, key: "signpost", name: "Sign", desc: "A shop or street sign.", color: "#a8743f", pat: "sign", hard: 0.3, solid: false, tool: "axe", sound: "wood" }),
  B({ id: BAMBOO, key: "bamboo", name: "Bamboo", desc: "A tall bamboo cane. Split it into planks, or plant it.", color: "#7ab84a", pat: "bamboo", hard: 0.25, solid: false, tool: "axe", sound: "wood" }),
  B({ id: BAMBOO_LEAF, key: "bamboo_leaf", name: "Bamboo Leaves", desc: "", color: "#5aa83a", pat: "bambooleaf", hard: 0.03, solid: false, drop: "", sound: "soft" }),
  B({ id: WATER, key: "water", name: "Water", desc: "", color: "#2a6aa8", pat: "water", hard: 1e9, solid: false, drop: "", place: false, sound: "soft" }),
  B({ id: WINDOW, key: "window", name: "House Window", desc: "A window that glows warm at night.", color: "#ffd27a", pat: "window", hard: 0.2, sound: "glass" }),
  B({ id: REMNANT, key: "remnant", name: "Something left behind", desc: "", color: "#9fe8ff", pat: "remnant", hard: 1e9, solid: false, drop: "", place: false, light: ["#9fe8ff", 2], sound: "metal" }),
  B({ id: WRECK_WOOD, key: "wreck_wood", name: "Waterlogged Planks", desc: "The rotten hull of a ship. Breaks into planks.", color: "#4a3a2c", pat: "wreckwood", hard: 0.5, tool: "axe", drop: "planks", place: false, sound: "wood" }),
  B({ id: OYSTER, key: "oyster", name: "Oyster", desc: "Clinging to the sea floor. Pry it open for a pearl.", color: "#8a8f9a", pat: "oyster", hard: 0.35, solid: false, drop: "pearl", place: false, sound: "bone" }),
  B({ id: DEATH_CRATE, key: "death_crate", name: "Lost Belongings", desc: "", color: "#8a6a3a", pat: "crate", hard: 1e9, solid: false, drop: "", place: false, sound: "wood" }),
  B({ id: FUTON_R, key: "futon_r", name: "Futon", desc: "", color: "#8a2638", pat: "futonr", hard: 0.3, tool: "axe", solid: false, drop: "bed", place: false, sound: "soft" }),
];
export const BLOCK: Record<number, BlockDef> = {};
for (const b of BLOCKS) BLOCK[b.id] = b;
/** Decorations, water and other blocks that never block movement. */
export const DECO = new Set(BLOCKS.filter((b) => b.solid === false).map((b) => b.id));
/** Ground blocks of the new kinds that count as a surface (grass-like: decorations can grow on them). */
export const TURFS = new Set(BLOCKS.filter((b) => b.turf).map((b) => b.id));
/** The new items, by name (the engine's Item type is built from this list). */
export const BLOCK_ITEM_KEYS = ["mud", "soil", "dark_soil", "gravel", "pebbles", "frozen_dirt", "slate", "limestone", "moss_stone", "ancient_stone", "fossil", "masonry", "mineral", "moss_brick", "marble", "deco_tile", "wood_panel", "pillar", "lattice", "asphalt", "paving", "bamboo_planks", "reishi_crystal", "condensed_stone", "spiritstone", "bone_block", "corrupt_reishi", "sealed_stone", "quincy_crystal", "spirit_marble", "corrupt_stone", "mushroom", "flower", "vine", "bush", "coral", "reed", "crystal_spikes", "bone", "gravestone", "stone_lantern", "torii", "pole", "streetlamp", "mailbox", "signpost", "bamboo", "window"] as const;
export type BlockItem = (typeof BLOCK_ITEM_KEYS)[number];
const byKey = (f: (b: BlockDef) => string) => Object.fromEntries(BLOCKS.filter((b) => b.drop === undefined).map((b) => [b.key, f(b)])) as Record<BlockItem, string>;
export const BLOCK_NAME = byKey((b) => b.name), BLOCK_COLOR = byKey((b) => b.color), BLOCK_DESC = byKey((b) => b.desc || "A block you can place.");
/** New items: every block's own drop that is its key. */
export const BLOCK_ITEMS = BLOCKS.filter((b) => b.drop === undefined).map((b) => b.key);

// ---------- pixel patterns ----------
function rng(seed: number) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
export function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16), ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `#${[ch(16), ch(8), ch(0)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
export function mix(a: string, b: string, k: number) {
  const A = parseInt(a.slice(1), 16), Bn = parseInt(b.slice(1), 16), c = (s: number) => Math.round(((A >> s) & 255) * (1 - k) + ((Bn >> s) & 255) * k);
  return `#${[c(16), c(8), c(0)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
export type Grid = string[][];
const grid = (fill: string): Grid => Array.from({ length: 16 }, () => Array<string>(16).fill(fill));
const at = (g: Grid, x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < 16 && y < 16) g[y]![x] = c; };
const rect = (g: Grid, x: number, y: number, w: number, h: number, c: string) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) at(g, x + i, y + j, c); };
/** Five shades of a colour, darkest first. */
const pal = (c: string) => [shade(c, 0.62), shade(c, 0.8), c, shade(c, 1.16), shade(c, 1.34)];

/** The 16x16 picture of a block (variant v: 0..7, so repeated blocks are not all the same). */
export function blockPixels(b: BlockDef, v = 0): Grid {
  const r = rng(b.id * 7919 + v * 104729 + 13), P = pal(b.color), pick = () => Math.floor(r() * 16);
  const solidBg = b.solid !== false;
  const g = grid(solidBg ? b.color : "");
  const speck = (n: number, i: number) => { for (let k = 0; k < n; k++) at(g, pick(), pick(), P[i]!); };
  const stones = (n: number, cols: string[], wmin = 3, wmax = 6) => {
    for (let k = 0; k < n; k++) {
      const w = wmin + Math.floor(r() * (wmax - wmin + 1)), h = Math.max(2, w - 1 - Math.floor(r() * 2)), x = Math.floor(r() * (17 - w)), y = Math.floor(r() * (17 - h)), c = cols[Math.floor(r() * cols.length)]!;
      rect(g, x, y, w, h, c); rect(g, x, y, w - 1, 1, shade(c, 1.25)); rect(g, x + 1, y + h - 1, w - 1, 1, shade(c, 0.6)); at(g, x + w - 1, y + 1, shade(c, 0.6));
    }
  };
  const crackLine = (c: string, len: number) => { let x = Math.floor(r() * 5), y = 2 + Math.floor(r() * 12); for (let i = 0; i < len && x < 16; i++) { at(g, x, y, c); x++; if (r() < 0.45) y += r() < 0.5 ? -1 : 1; y = Math.max(0, Math.min(15, y)); } };
  switch (b.pat) {
    // ----- earth -----
    case "soil": case "richsoil": case "darksoil": {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = r(); if (q < 0.22) at(g, x, y, P[1]!); else if (q > 0.9) at(g, x, y, P[3]!); }
      for (let k = 0; k < 3; k++) { const x = pick() % 13, y = pick() % 13; rect(g, x, y, 3, 1, P[3]!); rect(g, x, y + 1, 3, 1, P[2]!); rect(g, x + 1, y + 2, 2, 1, P[0]!); }
      if (b.pat === "richsoil") for (let k = 0; k < 5; k++) at(g, pick(), pick(), "#c8782e"); // bits of leaf litter
      if (b.pat === "richsoil") { let x = pick(), y = 0; for (let i = 0; i < 12; i++) { at(g, x, y, "#2a180e"); y++; if (r() < 0.5) x += r() < 0.5 ? -1 : 1; } } // a root
      if (b.pat === "darksoil") speck(10, 0);
      break;
    }
    case "mud": {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() < 0.3) at(g, x, y, P[1]!);
      for (let k = 0; k < 3; k++) { const x = pick() % 12, y = pick() % 14; rect(g, x, y, 4, 2, P[0]!); rect(g, x + 1, y, 2, 1, "#8a7a6a"); } // wet hollows that catch the light
      for (let y = 2; y < 16; y += 5) for (let x = 0; x < 16; x++) if (r() < 0.6) at(g, x, y + (x % 5 === 0 ? 1 : 0), P[3]!); // smears
      break;
    }
    case "gravel": { rect(g, 0, 0, 16, 16, P[0]!); stones(16, [P[1]!, P[2]!, P[3]!, "#8a8682", "#6a6460"], 2, 4); break; }
    case "pebbles": { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() < 0.2) at(g, x, y, P[1]!); stones(5, ["#8a8e96", "#6c6f78", "#a8a8a0"], 3, 4); break; }
    case "frozen": {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() < 0.25) at(g, x, y, P[1]!);
      for (let k = 0; k < 2; k++) { let x = 0, y = pick(); for (let i = 0; i < 16; i++) { at(g, x, y, "#bfe0f4"); x++; if (r() < 0.35) y += r() < 0.5 ? -1 : 1; } } // frost veins
      for (let k = 0; k < 6; k++) at(g, pick(), pick(), "#ffffff");
      break;
    }
    // ----- stone -----
    case "slate": {
      for (let y = 0; y < 16; y++) { const c = P[(Math.floor((y + v) / 2) % 3) + 1]!; rect(g, 0, y, 16, 1, c); }
      for (let y = 1; y < 16; y += 3) { const x0 = pick(); rect(g, x0, y, 3 + (pick() % 6), 1, P[0]!); }
      for (let k = 0; k < 4; k++) at(g, pick(), pick(), P[4]!);
      break;
    }
    case "limestone": {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() < 0.18) at(g, x, y, P[3]!);
      for (let k = 0; k < 6; k++) { const x = pick() % 14, y = pick() % 14, s = r() < 0.4 ? 2 : 1; rect(g, x, y, s, s, P[0]!); at(g, x - 1, y - 1, P[4]!); } // pores
      if (r() < 0.5) { const x = pick() % 10, y = pick() % 10; for (let i = 0; i < 5; i++) at(g, x + i, y + Math.round(Math.sin(i) * 1.5), "#f4ecd4"); } // a shell
      break;
    }
    case "mossstone": case "cracked": case "corruptstone": {
      stones(4, [P[1]!, P[2]!, P[3]!], 5, 9);
      speck(10, 1);
      if (b.pat === "mossstone") for (let k = 0; k < 4; k++) { const x = pick() % 12, y = pick() % 6; rect(g, x, y, 4, 2, "#4a8a3a"); rect(g, x + 1, y, 2, 1, "#7ab84a"); at(g, x + 1, y + 2, "#3a6a2e"); }
      if (b.pat === "cracked") { crackLine(P[0]!, 14); crackLine(P[0]!, 10); crackLine("#1e1e24", 8); }
      if (b.pat === "corruptstone") { crackLine("#a45cff", 12); speck(4, 4); for (let k = 0; k < 3; k++) at(g, pick(), pick(), "#d9a8ff"); }
      break;
    }
    case "ancient": {
      rect(g, 0, 0, 16, 16, P[2]!); rect(g, 0, 0, 16, 1, P[4]!); rect(g, 0, 0, 1, 16, P[3]!); rect(g, 0, 15, 16, 1, P[0]!); rect(g, 15, 0, 1, 16, P[0]!);
      rect(g, 3, 3, 10, 10, P[1]!); rect(g, 4, 4, 8, 8, P[2]!);
      const glyph = v % 4; // a carved sign, one of four
      if (glyph === 0) { rect(g, 7, 5, 2, 6, P[0]!); rect(g, 5, 7, 6, 2, P[0]!); }
      else if (glyph === 1) { for (let i = 0; i < 6; i++) { at(g, 5 + i, 5 + i, P[0]!); at(g, 10 - i, 5 + i, P[0]!); } }
      else if (glyph === 2) { rect(g, 5, 5, 6, 1, P[0]!); rect(g, 5, 10, 6, 1, P[0]!); rect(g, 7, 5, 1, 6, P[0]!); }
      else { rect(g, 6, 6, 4, 4, P[0]!); rect(g, 7, 7, 2, 2, P[3]!); }
      speck(6, 1);
      break;
    }
    case "fossil": {
      stones(3, [P[1]!, P[2]!], 6, 9); speck(8, 1);
      const y = 7 + (v % 3) - 1, bone = "#efe6cc", sh = "#b8ac8a";
      rect(g, 2, y, 12, 2, bone); rect(g, 2, y + 2, 12, 1, sh); // a spine
      for (let x = 3; x < 14; x += 2) { rect(g, x, y - 3, 1, 3, bone); rect(g, x, y + 3, 1, 3, bone); } // ribs
      rect(g, 13, y - 1, 3, 4, bone); at(g, 14, y, "#2a2620"); // a skull's end
      break;
    }
    case "masonry": {
      const off = v % 2 ? 4 : 0;
      for (const [x, y, w, h] of [[0, 0, 9, 7], [9, 0, 7, 7], [-off, 8, 6 + off, 8], [6 - off + off, 8, 10, 8]] as const) {
        const c = P[1 + Math.floor(r() * 3)]!; rect(g, x, y, w, h, c); rect(g, x, y, w, 1, shade(c, 1.2)); rect(g, x, y + h - 1, w, 1, shade(c, 0.65)); rect(g, x + w - 1, y, 1, h, shade(c, 0.65));
      }
      for (let k = 0; k < 6; k++) { const x = pick(), y = pick(); at(g, x, y, P[0]!); at(g, x + 1, y + 1, P[0]!); } // chisel marks
      break;
    }
    case "mineral": {
      stones(4, [P[1]!, P[2]!, P[3]!], 4, 8);
      for (let k = 0; k < 2; k++) { let x = 0, y = pick(); for (let i = 0; i < 16; i++) { at(g, x, y, "#2f9a6a"); if (i % 4 === 0) at(g, x, y - 1, "#6affc0"); x++; if (r() < 0.4) y += r() < 0.5 ? -1 : 1; } }
      for (let k = 0; k < 4; k++) { const x = pick(), y = pick(); at(g, x, y, "#bfffe6"); }
      break;
    }
    // ----- building -----
    case "mossbrick": {
      for (let row = 0; row < 4; row++) { const y = row * 4, off = row % 2 ? 4 : 0; rect(g, 0, y + 3, 16, 1, P[0]!); rect(g, 0, y, 16, 1, P[3]!); for (let x = off; x < 16; x += 8) rect(g, x, y, 1, 3, P[0]!); }
      for (let k = 0; k < 5; k++) { const x = pick() % 14, y = (pick() % 4) * 4; rect(g, x, y, 3, 1, "#5a9a3a"); at(g, x + 1, y + 1, "#4a8a2e"); if (r() < 0.5) at(g, x + 1, y + 2, "#3a6a2a"); } // moss in the joints, dripping
      break;
    }
    case "marble": case "spiritmarble": {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() < 0.12) at(g, x, y, P[3]!);
      const vein = b.pat === "marble" ? (v % 2 ? "#a8a6a0" : "#c9b77a") : "#8fd0ff";
      for (let k = 0; k < 2; k++) { let x = pick(), y = 0; for (let i = 0; i < 18; i++) { at(g, x, y, vein); y++; x += r() < 0.6 ? 1 : 0; if (x > 15) x = 0; } }
      if (b.pat === "spiritmarble") for (let k = 0; k < 3; k++) at(g, pick(), pick(), "#ffffff");
      rect(g, 0, 0, 16, 1, "#ffffff");
      break;
    }
    case "decotile": {
      const a = b.color, c2 = "#e8e0c8";
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) at(g, x, y, (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? a : c2);
      for (let i = 0; i < 16; i += 4) { rect(g, i, 0, 1, 16, shade(a, 0.6)); rect(g, 0, i, 16, 1, shade(a, 0.6)); }
      for (let y = 1; y < 16; y += 4) for (let x = 1; x < 16; x += 4) at(g, x, y, "#ffffff"); // glaze shine
      break;
    }
    case "panel": {
      rect(g, 0, 0, 16, 16, P[0]!); rect(g, 1, 1, 6, 6, P[3]!); rect(g, 9, 1, 6, 6, P[3]!); rect(g, 1, 9, 6, 6, P[3]!); rect(g, 9, 9, 6, 6, P[3]!);
      for (const [x, y] of [[1, 1], [9, 1], [1, 9], [9, 9]] as const) { rect(g, x, y, 6, 1, P[4]!); for (let i = 1; i < 6; i += 2) rect(g, x, y + i, 6, 1, P[2]!); }
      break;
    }
    case "pillar": {
      rect(g, 0, 0, 16, 16, P[2]!); for (let x = 1; x < 16; x += 3) { rect(g, x, 0, 1, 16, P[0]!); rect(g, x + 1, 0, 1, 16, P[4]!); }
      rect(g, 0, 0, 16, 1, P[4]!); rect(g, 0, 15, 16, 1, P[0]!);
      break;
    }
    case "lattice": {
      rect(g, 0, 0, 16, 16, "#2a1e14");
      for (let i = -16; i < 16; i += 5) for (let k = 0; k < 16; k++) { at(g, i + k, k, P[3]!); at(g, i + 16 - k, k, P[2]!); }
      rect(g, 0, 0, 16, 1, P[1]!); rect(g, 0, 15, 16, 1, P[1]!); rect(g, 0, 0, 1, 16, P[1]!); rect(g, 15, 0, 1, 16, P[1]!);
      break;
    }
    case "asphalt": { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = r(); if (q < 0.25) at(g, x, y, P[1]!); else if (q > 0.93) at(g, x, y, P[4]!); } if (v % 4 === 0) rect(g, 4, 0, 8, 2, "#e8e4c8"); break; } // a lane mark on some
    case "paving": {
      for (const [x, y] of [[0, 0], [8, 0], [4, 8], [-4, 8], [12, 8]] as const) { rect(g, x, y, 7, 7, P[2 + (Math.abs(x + y) % 2)]!); rect(g, x, y, 7, 1, P[4]!); }
      rect(g, 0, 7, 16, 1, P[0]!); rect(g, 0, 15, 16, 1, P[0]!); rect(g, 7, 0, 1, 7, P[0]!); rect(g, 3, 8, 1, 7, P[0]!); rect(g, 11, 8, 1, 7, P[0]!);
      break;
    }
    case "bambooplank": {
      for (let x = 0; x < 16; x += 4) { rect(g, x, 0, 4, 16, P[2 + (x / 4) % 2]!); rect(g, x, 0, 1, 16, P[4]!); rect(g, x + 3, 0, 1, 16, P[0]!); const n = (x * 3 + v * 5) % 12 + 2; rect(g, x, n, 4, 1, P[0]!); at(g, x + 1, n - 1, P[4]!); }
      break;
    }
    // ----- spiritual -----
    case "crystal": case "quincy": case "corrupt": {
      if (b.pat === "corrupt") { rect(g, 0, 0, 16, 16, "#140818"); speck(20, 1); }
      const face = b.pat === "quincy" ? ["#5aaad4", "#9ad8f4", "#dff6ff"] : b.pat === "corrupt" ? ["#5a1a7a", "#a43cff", "#e8b8ff"] : ["#1e5a8a", "#4aa8d8", "#bff0ff"];
      for (let k = 0; k < 3; k++) { // faceted shards, lit on one face
        const x = 1 + pick() % 11, y = 2 + pick() % 9, w = 3 + (pick() % 3), h = 4 + (pick() % 4);
        for (let j = 0; j < h; j++) { const ww = Math.max(1, Math.round(w * (1 - Math.abs(j - h / 2) / h))); rect(g, x, y + j, ww, 1, face[1]!); at(g, x, y + j, face[2]!); at(g, x + ww - 1, y + j, face[0]!); }
      }
      if (b.pat === "quincy") { rect(g, 7, 2, 2, 12, "#ffffff"); rect(g, 3, 6, 10, 2, "#ffffff"); rect(g, 7, 6, 2, 2, "#8fd8ff"); } // the cross
      speck(3, 4);
      break;
    }
    case "condensed": {
      stones(4, [P[1]!, P[2]!, P[3]!], 5, 8);
      for (let k = 0; k < 3; k++) { let x = pick(), y = 0; for (let i = 0; i < 16; i++) { at(g, x, y, "#7f9fff"); y++; if (r() < 0.3) x += r() < 0.5 ? -1 : 1; } }
      speck(4, 4);
      break;
    }
    case "spiritstone": {
      rect(g, 0, 0, 16, 16, P[1]!); stones(3, [P[1]!, P[2]!], 6, 9);
      const run = "#ffd98a";
      for (let k = 0; k < 2; k++) { const x = 2 + pick() % 10, y = 2 + pick() % 10; rect(g, x, y, 3, 1, run); rect(g, x + 1, y, 1, 3, run); at(g, x + 3, y + 2, run); }
      break;
    }
    case "bone": {
      for (let y = 0; y < 16; y += 5) { rect(g, 0, y, 16, 4, P[3]!); rect(g, 0, y + 3, 16, 1, P[1]!); for (let x = (y / 5) % 2 ? 3 : 0; x < 16; x += 6) { rect(g, x, y, 1, 4, P[1]!); at(g, x + 2, y + 1, P[0]!); } }
      speck(5, 4);
      break;
    }
    case "sealed": {
      stones(3, [P[1]!, P[2]!, P[3]!], 6, 9);
      rect(g, 5, 1, 6, 14, "#f4e9c8"); rect(g, 5, 1, 6, 1, "#ffffff"); rect(g, 10, 1, 1, 14, "#c9bc94"); // a paper seal
      rect(g, 6, 3, 4, 1, "#c8102e"); rect(g, 7, 4, 2, 6, "#c8102e"); rect(g, 6, 11, 4, 1, "#c8102e"); at(g, 6, 7, "#c8102e"); at(g, 9, 7, "#c8102e");
      break;
    }
    // ----- decorations (see-through) -----
    case "mushroom": {
      const caps = [["#c8402e", "#ff7a5a", "#ffffff"], ["#8a5a3a", "#b88a5a", "#f4e0b0"], ["#6a3aa8", "#a45cff", "#e8d0ff"]][v % 3]!;
      for (const [x, s] of [[4, 1], [10, 0]] as const) { const cx = x + (v % 2); rect(g, cx + 1, 11 - s, 2, 5 + s, "#efe6cc"); rect(g, cx - 1, 8 - s, 6, 3, caps[0]!); rect(g, cx, 8 - s, 4, 1, caps[1]!); at(g, cx + 1, 9 - s, caps[2]!); at(g, cx + 3, 9 - s, caps[2]!); }
      break;
    }
    case "flowers": {
      const cols = ["#ff8ac0", "#ffe680", "#9fd8ff", "#ffffff", "#ff6a5a", "#c69bff"];
      for (let k = 0; k < 3; k++) { const x = 2 + k * 5 + (v % 2), h = 4 + ((v + k) % 4), c = cols[(v + k * 2) % cols.length]!; rect(g, x, 16 - h, 1, h, "#3a8a3a"); at(g, x + 1, 16 - h + 2, "#4aa23e"); rect(g, x - 1, 15 - h, 3, 2, c); at(g, x, 15 - h, "#ffe07a"); }
      break;
    }
    case "tallgrass": case "fern": {
      const cols = b.pat === "fern" ? ["#2f7a3a", "#3f9a4a", "#1f5a2a"] : ["#4aa23e", "#6cc458", "#357a2e"];
      for (let k = 0; k < 6; k++) { const x = 1 + k * 2 + (v % 2), h = 6 + ((k * 7 + v) % 8); for (let j = 0; j < h; j++) at(g, x + (b.pat === "fern" ? Math.round(Math.sin(j * 0.5) * (j / 4)) : j > h - 3 ? 1 : 0), 15 - j, cols[k % 3]!); if (b.pat === "fern") for (let j = 2; j < h; j += 2) { at(g, x - 1, 15 - j, cols[1]!); at(g, x + 1, 15 - j, cols[2]!); } }
      break;
    }
    case "vine": case "hanging": case "roots": {
      const cols = b.pat === "roots" ? ["#6a4a2a", "#4a3220"] : ["#3a8a3a", "#5aaa4a"];
      for (let k = 0; k < 3; k++) { const x = 2 + k * 5 + (v % 3), len = 8 + ((v * 3 + k * 5) % 8); let xx = x; for (let j = 0; j < len; j++) { at(g, xx, j, cols[j % 2]!); if (j % 3 === 2) xx += (j % 6 === 2 ? 1 : -1); if (b.pat !== "roots" && j % 3 === 1) at(g, xx + 1, j, "#7ac85a"); } if (b.pat === "hanging") rect(g, x - 1, len - 1, 3, 2, "#e86a8a"); }
      break;
    }
    case "leaves": {
      const cols = [["#c8782e", "#e8a040", "#a8501e"], ["#5a8a2e", "#7aaa3a", "#3a6a1e"], ["#d8b04a", "#c8782e", "#8a4a1e"]][v % 3]!;
      for (let k = 0; k < 10; k++) { const x = pick(), y = 12 + (pick() % 4); rect(g, x, y, 2, 1, cols[k % 3]!); }
      break;
    }
    case "bush": {
      for (let y = 6; y < 16; y++) for (let x = 1; x < 15; x++) { const d = ((x - 8) ** 2) / 49 + ((y - 11) ** 2) / 25; if (d < 1) at(g, x, y, d < 0.35 && x < 9 && y < 11 ? "#4aa23e" : d > 0.75 ? "#1f5a2a" : "#2f7a3a"); }
      for (let k = 0; k < 5; k++) at(g, 3 + pick() % 10, 7 + pick() % 6, "#6cc458");
      if (v % 3 === 0) for (let k = 0; k < 3; k++) at(g, 3 + pick() % 10, 8 + pick() % 6, "#ff4a5a"); // berries
      break;
    }
    case "coral": {
      const c = ["#ff7a8a", "#ffa04a", "#c69bff"][v % 3]!;
      const arm = (x: number, y: number, dx: number, n: number) => { for (let i = 0; i < n; i++) { at(g, x, y - i, c); at(g, x + 1, y - i, shade(c, 0.8)); if (i % 3 === 2) x += dx; } at(g, x, y - n, shade(c, 1.3)); };
      arm(7, 15, 0, 10); arm(6, 11, -1, 6); arm(9, 12, 1, 6); arm(3, 15, 0, 5);
      break;
    }
    case "reeds": {
      for (let k = 0; k < 4; k++) { const x = 2 + k * 4 + (v % 2), h = 10 + ((v + k) % 5); rect(g, x, 16 - h, 1, h, k % 2 ? "#7a8a3a" : "#8a9a4a"); if (k % 2 === 0) rect(g, x, 16 - h, 2, 3, "#6a3a1e"); }
      break;
    }
    case "branch": { for (let x = 1; x < 15; x++) at(g, x, 14 - Math.floor(x / 6), "#6a4a32"); for (let x = 1; x < 15; x++) at(g, x, 15 - Math.floor(x / 6), "#4a3220"); rect(g, 9, 10, 1, 3, "#6a4a32"); at(g, 10, 9, "#6a4a32"); break; }
    case "spikes": {
      const cols = ["#4aa8d8", "#7fe6ff", "#e8ffff"];
      for (const [x, h] of [[3, 6], [7, 10], [11, 7]] as const) for (let j = 0; j < h; j++) { const w = j > h - 3 ? 1 : 2; rect(g, x, 15 - j, w, 1, cols[1]!); at(g, x, 15 - j, cols[2]!); at(g, x + w, 15 - j, cols[0]!); }
      break;
    }
    case "bones": {
      const w = "#efe6cc", s = "#b8ac8a";
      rect(g, 2, 13, 9, 2, w); rect(g, 1, 12, 2, 2, w); rect(g, 10, 12, 2, 2, w); rect(g, 1, 15, 11, 1, s);
      if (v % 2 === 0) { rect(g, 10, 8, 5, 5, w); at(g, 11, 10, "#2a2620"); at(g, 13, 10, "#2a2620"); rect(g, 11, 12, 3, 1, s); } // a skull
      break;
    }
    case "grave": {
      const c = P[2]!; rect(g, 4, 4, 8, 12, c); rect(g, 5, 3, 6, 1, c); rect(g, 4, 4, 8, 1, P[4]!); rect(g, 11, 4, 1, 12, P[0]!);
      rect(g, 7, 6, 2, 6, P[0]!); rect(g, 6, 7, 4, 1, P[0]!); // a carved mark
      if (v % 2) rect(g, 4, 13, 3, 3, "#4a8a3a"); // moss at the foot
      break;
    }
    case "slantern": {
      const c = P[2]!; rect(g, 6, 12, 4, 4, c); rect(g, 7, 9, 2, 3, c); rect(g, 4, 8, 8, 1, P[3]!); rect(g, 5, 5, 6, 3, c); rect(g, 6, 5, 4, 3, "#ffcf7a"); rect(g, 3, 3, 10, 2, P[3]!); rect(g, 6, 1, 4, 2, c); at(g, 7, 0, c);
      break;
    }
    case "torii": { rect(g, 0, 2, 16, 4, "#c8302e"); rect(g, 0, 2, 16, 1, "#e85a4a"); rect(g, 0, 0, 16, 2, "#16161a"); rect(g, 0, 9, 16, 3, "#c8302e"); rect(g, 7, 6, 2, 3, "#c8302e"); break; }
    case "pole": { rect(g, 6, 0, 4, 16, "#5a4a3a"); rect(g, 6, 0, 1, 16, "#7a6a5a"); rect(g, 9, 0, 1, 16, "#3a2e24"); if (v % 3 === 0) { rect(g, 2, 3, 12, 1, "#3a2e24"); at(g, 2, 2, "#c8c8c8"); at(g, 13, 2, "#c8c8c8"); } break; }
    case "lamp": { rect(g, 6, 8, 4, 8, "#3a3a40"); rect(g, 2, 4, 12, 4, "#4a4a52"); rect(g, 3, 7, 10, 2, "#ffe9a0"); rect(g, 5, 9, 6, 1, "#fff6cf"); rect(g, 2, 4, 12, 1, "#6a6a72"); break; }
    case "mailbox": { rect(g, 4, 4, 8, 10, "#c8302e"); rect(g, 4, 4, 8, 1, "#e85a4a"); rect(g, 5, 6, 6, 1, "#16161a"); rect(g, 11, 4, 1, 10, "#8a1a1a"); rect(g, 6, 14, 4, 2, "#3a3a40"); break; }
    case "sign": { rect(g, 7, 9, 2, 7, "#5a3a22"); rect(g, 1, 2, 14, 8, "#a8743f"); rect(g, 1, 2, 14, 1, "#c8945a"); rect(g, 1, 9, 14, 1, "#6a4428"); rect(g, 3, 4, 5, 1, "#2a1e14"); rect(g, 3, 6, 8, 1, "#2a1e14"); break; }
    case "bamboo": {
      const c = v % 2 ? "#7ab84a" : "#6aa83e";
      rect(g, 6, 0, 4, 16, c); rect(g, 6, 0, 1, 16, shade(c, 1.3)); rect(g, 9, 0, 1, 16, shade(c, 0.65));
      const n = 4 + (v % 5) * 2; rect(g, 5, n, 6, 1, shade(c, 0.6)); rect(g, 6, n + 1, 4, 1, shade(c, 1.2)); // a node
      break;
    }
    case "bambooleaf": { for (let k = 0; k < 6; k++) { const x = pick() % 12, y = pick() % 14, c = k % 2 ? "#5aa83a" : "#3a8a2a"; for (let i = 0; i < 5; i++) at(g, x + i, y + (i > 2 ? 1 : 0), c); at(g, x + 5, y + 1, shade(c, 0.7)); } break; }
    case "water": { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) at(g, x, y, y < 1 ? "#9fd8ff" : (x + y * 3 + v) % 11 === 0 ? "#4a8ac8" : b.color); break; }
    case "remnant": { // a broken blade in the ground, a scrap of cloth on its hilt, a faint glow
      rect(g, 7, 3, 2, 11, "#c9ced8"); at(g, 7, 3, "#ffffff"); rect(g, 8, 4, 1, 9, "#8a8e96"); at(g, 8, 2, "#c9ced8");
      rect(g, 5, 13, 6, 1, "#c8a040"); rect(g, 7, 14, 2, 2, "#3a2a1a"); rect(g, 9, 14, 3, 1, "#c8102e"); at(g, 11, 15, "#c8102e");
      rect(g, 3, 15, 10, 1, "#5a4a3a"); at(g, 4, 9, "#9fe8ff"); at(g, 11, 6, "#9fe8ff"); at(g, 12, 11, "#cfefff");
      break;
    }
    case "wreckwood": { // dark, soaked boards with green rot along the seams and rusted nails
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) at(g, x, y, y % 4 === 3 ? "#241a12" : y % 4 === 0 ? "#5e4a36" : (x * 3 + y + v) % 9 === 0 ? "#3e3024" : "#4a3a2c");
      for (let k = 0; k < 4; k++) { const y = k * 4, j = (k * 7 + v * 3) % 12 + 2; at(g, j, y + 3, "#241a12"); at(g, (j + 7) % 16, y + 1, "#8a4a2a"); at(g, (j + 8) % 16, y + 1, "#6a3a22"); } // board ends and rusted nails
      for (let x = 0; x < 16; x++) if ((x * 5 + v) % 7 < 2) at(g, x, 15, "#3f5a3a"); // weed along the lowest seam
      break;
    }
    case "oyster": { // a grey-ridged shell, half open, a pearl gleaming inside
      rect(g, 3, 12, 10, 3, "#6f747e"); rect(g, 4, 11, 8, 1, "#8a8f9a"); rect(g, 2, 14, 12, 2, "#5a5e66");
      for (let x = 3; x < 13; x += 2) at(g, x, 13, "#a9aeb8");
      rect(g, 4, 8, 8, 2, "#8a8f9a"); rect(g, 5, 7, 6, 1, "#a9aeb8"); at(g, 4, 10, "#5a5e66"); at(g, 11, 10, "#5a5e66");
      rect(g, 7, 10, 2, 2, "#f4f0ff"); at(g, 7, 10, "#ffffff"); at(g, 8, 11, "#d8cfee");
      if (v % 2) at(g, 13, 15, "#ff7a8a");
      break;
    }
    case "crate": { // a plain wooden crate, bound with rope, a paper tag on it
      rect(g, 1, 4, 14, 12, "#8a6a3a"); rect(g, 1, 4, 14, 1, "#b08a52"); rect(g, 1, 15, 14, 1, "#4a3418");
      rect(g, 1, 4, 1, 12, "#5a4022"); rect(g, 14, 4, 1, 12, "#5a4022"); rect(g, 1, 9, 14, 1, "#5a4022");
      for (let k = 2; k < 14; k++) at(g, k, 4 + ((k * 7) % 11), "#6a4e2a");
      rect(g, 7, 4, 2, 12, "#c8b48a"); at(g, 7, 9, "#a8946a"); rect(g, 10, 6, 3, 4, "#f1ead8"); at(g, 11, 7, "#8a2638");
      break;
    }
    case "futonr": { rect(g, 0, 10, 16, 6, "#8a2638"); rect(g, 0, 10, 16, 1, "#c8546a"); rect(g, 0, 14, 16, 2, "#f4f1e8"); break; }
    case "window": { rect(g, 0, 0, 16, 16, "#5a4a3a"); rect(g, 2, 2, 12, 12, "#ffd27a"); rect(g, 7, 2, 2, 12, "#5a4a3a"); rect(g, 2, 7, 12, 2, "#5a4a3a"); rect(g, 3, 3, 3, 1, "#fff6cf"); break; }
  }
  return g;
}
/** The turf drawn on top of an uncovered grass-like block (16 wide, 6 high). */
export function turfPixels(b: BlockDef, v = 0): Grid {
  const t = b.turf ?? ["#58b947", "#3f9335", "#2f7a2a"], r = rng(b.id * 31 + v * 7), g: Grid = Array.from({ length: 6 }, () => Array<string>(16).fill(""));
  for (let x = 0; x < 16; x++) {
    const depth = 3 + Math.floor(r() * 3);
    for (let y = 0; y < depth; y++) g[y]![x] = y === 0 ? t[0]! : y < depth - 1 ? t[1]! : t[2]!;
    if (r() < 0.12 && t.length > 4) g[0]![x] = t[4 + Math.floor(r() * (t.length - 4))]!; // flowers in the turf
  }
  return g;
}
