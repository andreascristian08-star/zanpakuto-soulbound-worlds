import { ELEMENT_COLOR, type Element, type Zanpakuto } from "./zanpakuto";
import { ARM_STEPS, POSE_FRAMES, bodyRects, defaultLook, spritePix, type BodyOpts, type Look, type Pose, type Sprite } from "./look";
import { bankaiEffect, bladePix, bladeStyle, type Stage } from "./blades";
import { iconRects } from "./icons";
import { Ambience, type Env, type Scene, type Spot } from "./audio";
import { FORMS, RACES, RACE_NAME, REVEAL_LEVEL, formById, type FormId, kindName, legacyCharacter, powerById, traitOf, type Character, type FormDef, type Power, type Race } from "./races";
import { ARROWS, MAX_LEVEL, skillPointsAt, gainXp, masteryLevel, newRpg, respec, skillBlock, skillById, spend, statsOf, weaponOf, xpNeed, WEAPONS, type Attr, type Rpg, type Stats, type WType, type Weapon } from "./rpg";
import { Bag, HOTBAR, PACK, cellsFrom, clickCell, quickMove, type Cell } from "./bag";
import { hollowFrame, FRAMES as HOLLOW_FRAMES, type HollowAnim, type HollowLook } from "./hollows";
import { BOSS_FRAMES, bossFrame, type BossAnim, type BossLook } from "./bosses";
import { LinePicker, speak, type VoiceStyle } from "./voice";
import { MOVE_XP, AIR_HITS, ARMOUR_OPEN, ARMOUR_OPEN_MULT, ARMOUR_SOAK, BOSS_POSTURE_GROWTH, BREAK_GUARD, BREAK_MULT, BREAK_TIME, COMBO_LEN, COUNTER_MULT, COUNTER_TIME, GUARD, MOVE_COLOR, MOVE_NAME, MOVE_OF, MOVE_PERKS, PARRY_WINDOW, POSTURE_PER_DMG, POSTURE_REGEN_WAIT, armourFor, moveLevel, moveStats, postureMax, ELITES, ELITE_CHANCE, ELITE_COLOR, ELITE_DMG, ELITE_HP, ELITE_NAME, type EliteId, type HitSrc, type MoveStyle } from "./combat";
import { ABIL_NAME, ABIL_PERKS, ABIL_XP, COMBOS, DEFAULT_SLOTS, MASTERED, MAX_LOADOUTS, SLOTTABLE, SLOT_KEYS, SLOT_LEVEL, SLOT_SHORT, abilCd, abilDmg, abilLevel, type MasteredId, type SlotAbility } from "./abilities";
import { CHAL_NAME, CHAL_DESC, CHALLENGES, TRAILS, chalAtk, chalHp, chalRewards, chalTitles, difficulty, has as chalHas, REMATCH, maskOf, modsOf, type ChalId } from "./challenges";
import { COLLECTIONS, INSCRIPTION_CAT } from "./knowledge";
import { BLOCK, BLOCKS, BLOCK_COLOR, BLOCK_DESC, BLOCK_ITEM_KEYS, BLOCK_NAME, DECO, TURFS, WATER, WINDOW, STREETLAMP, REMNANT, DEATH_CRATE, FUTON_R, TORII as TORII_T, MOSS_GRASS as MOSS_GRASS_T, BAMBOO as BAMBOO_T, ASPHALT as ASPHALT_T, PAVING as PAVING_T, blockPixels, turfPixels, type Grid } from "./blocks";
import { BREACH, DIFFICULTY_NAME, DOOR_H, DOOR_W, INSCRIPTIONS, MODS, ROOM_NAME, SHRINE_COUNT, breachPower, breachesIn, chestLoot, layoutBreach, layoutSeed, shrineSpot, type Breach, type BreachInfo, type ModId, type Room } from "./dungeons";
import { newProg, progFrom, type Prog } from "./progress";
import { HAZARD_NAME, STEP, TRIALS, hashOf, linesFor, personaOf, spiritLook, spiritTitle, themeFor, voiceOf, type Moment, type Theme, type TrialDef } from "./trials";
import { MASK_PANELS, art, drawSheet, maskPanel, preloadSheets, sheetFrame, sheetScale, type SheetName } from "./sheets";
import { CW, chunkIndex, chunkStart, makeChunk, outerBiome, type Chunk } from "./chunks";
import { makeLivingChunk } from "./livingchunk";
import { EVENT_TEXT, REMNANT_TEXT, type WorldEvent } from "./recurring";
import { REGION, regionBiome, regionStart } from "./biomes";
import { SEASON_NAME, WEATHER_NAME, lightningAt, seasonOf, weatherAt, type Climate, type Season, type WeatherNow } from "./weather";
import { LBIOME_NAME, OLD_KIND, biomeAt, type LBiome } from "./biomes";
import { TREE, bareKind, leafColors, paintCrown, paintTrunk, type Pix, type TreeKind } from "./trees";
import { makeTablets, type Tablet, type TabletSlot } from "./tablets";
import { BOSSES, BOSS_ORDER, KEY_BOSSES, NPCS, REALMS, REALM_ORDER, TABLETS, bossBlockers, bossById, chapterOf, condText, holds, loreById, newStory, npcById, questById, questReady, questsDue, questsActive, questsOffered, reportTo,
  type BossDef, type BossId, type Cond, type NpcDef, type Realm, type SiteKind, type StoryState } from "./story";

export const TS = 16;
/** Seconds of breath in one bubble (six bubbles, nine with a Tide Charm). */
export const BREATH_PER_BUBBLE = 1.5;
/** What a sunken chest holds: pearls always, and more of the sea's rarer finds than a chest on land. */
export function seaLoot(r: () => number): [Item, number][] {
  const out: [Item, number][] = [["pearl", 1 + Math.floor(r() * 3)], ["shard", 4 + Math.floor(r() * 6)]];
  if (r() < 0.6) out.push(["ironbar", 2 + Math.floor(r() * 3)]);
  if (r() < 0.5) out.push(["crystal", 2 + Math.floor(r() * 4)]);
  if (r() < 0.4) out.push(["coral", 2 + Math.floor(r() * 3)]);
  if (r() < 0.25) out.push(["core", 1]);
  if (r() < 0.2) out.push(["breachshard", 2 + Math.floor(r() * 3)]);
  if (r() < 0.12) out.push(["tide_charm", 1]);
  return out;
}
export const WW = 900;
export const WH = 260;
/** The world map's cells: MAP_CW × MAP_CH tiles; a whole column of cells fits in one 32-bit mask. */
export const MAP_CW = 8, MAP_CH = 10, MAP_ROWS = Math.ceil(WH / MAP_CH);

const AIR = 0, DIRT = 1, GRASS = 2, STONE = 3, LOG = 4, LEAF = 5, SHARD = 6, CRYSTAL = 7, SEKKI = 8, PLANK = 9, SHRINE = 10, TORCH = 11,
  SAND = 12, SANDSTONE = 13, SNOW = 14, ICE = 15, HEART = 16, CHEST = 17, QUARTZ = 18, PINE = 19, DARK = 20, SAKURA = 21, LANTERN = 22, BRICK = 23,
  BENCH = 24, FURNACE = 25, GLASS = 26, SANDBRICK = 27, SNOWBRICK = 28, ICEBRICK = 29, CLAYBRICK = 30, DEEPBRICK = 31, IRONBLOCK = 32, SHARDBLOCK = 33, CRYSTALBLOCK = 34,
  ROOFTILE = 35, SHOJI = 36, QUARTZBLOCK = 37, PLATFORM = 38, FENCE = 39, DOOR = 40, IRONDOOR = 41, SHOJIDOOR = 42, BED = 43, CAMPFIRE = 44, BOOKSHELF = 45, PAPERLAMP = 46,
  TABLET = 47, GARGANTA = 48, SENKAIMON = 49, MOON = 50, WHITEWALL = 51, RELIC = 52, CHESTBOX = 53, RIFTALTAR = 54,
  CHEST2 = 55, CHEST3 = 56, CHEST4 = 57, CHEST5 = 58,
  // placed logs (solid building blocks) and the planks of each wood
  LOGB_OAK = 59, LOGB_PINE = 60, LOGB_BIRCH = 61, LOGB_DARK = 62, LOGB_ANCIENT = 63, LOGB_DEAD = 64, LOGB_SAKURA = 65,
  PLANK_PINE = 66, PLANK_BIRCH = 67, PLANK_DARK = 68, PLANK_ANCIENT = 69, PLANK_SAKURA = 70;
/** Each wood: its log block, its planks item, colours [bark, cut end, planks]. */
const WOODS = [
  ["wood", LOGB_OAK, "planks", "#6f4a2c", "#c79a63", "#a8743f"], ["pine_wood", LOGB_PINE, "pine_planks", "#4a3222", "#d8b07a", "#c08a52"],
  ["birch_wood", LOGB_BIRCH, "birch_planks", "#dfe3ea", "#e8d6b0", "#e0c896"], ["dark_wood", LOGB_DARK, "dark_planks", "#2e2430", "#7a5a6a", "#4a3448"],
  ["ancient_wood", LOGB_ANCIENT, "ancient_planks", "#5a4030", "#b89a6a", "#7f6248"], ["dead_wood", LOGB_DEAD, "", "#6e4a32", "#a8885e", ""],
  ["sakura_wood", LOGB_SAKURA, "sakura_planks", "#5a3036", "#f3c6d8", "#d98aa8"],
] as const;
const WOOD_PLANK: Record<string, number> = { pine_planks: PLANK_PINE, birch_planks: PLANK_BIRCH, dark_planks: PLANK_DARK, ancient_planks: PLANK_ANCIENT, sakura_planks: PLANK_SAKURA };
/** Storage chests by tile, and how many cells each holds. */
const CHEST_SIZE: Record<number, number> = { [CHESTBOX]: 20, [CHEST2]: 30, [CHEST3]: 40, [CHEST4]: 50, [CHEST5]: 60, [DEATH_CRATE]: 60 };
/** How long a fallen player's crate of belongings lasts (seconds). */
export const CRATE_LIFE = 60;
const isChest = (t: number) => CHEST_SIZE[t] !== undefined;
/** The light an item gives when held (a torch, a lantern...), for any player. */
export function heldLightOf(s: string | null | undefined): { reach: number; color: string } | null {
  return s === "torch" ? { reach: 11, color: "#ff9a3a" } : s === "lantern" ? { reach: 14, color: "#7fe6ff" } : s === "paperlamp" ? { reach: 10, color: "#ffb35a" } : s === "campfire" ? { reach: 9, color: "#ff8a2b" } : null;
}
/** Blocks beyond the screen edge that light is still worked out for. */
const LIGHT_MARGIN = 12;
/** The world shaping version given to new worlds (see Game.reshape). */
const GEN = 2;
const WOOD_TILES = [LOGB_OAK, LOGB_PINE, LOGB_BIRCH, LOGB_DARK, LOGB_ANCIENT, LOGB_DEAD, LOGB_SAKURA, PLANK_PINE, PLANK_BIRCH, PLANK_DARK, PLANK_ANCIENT, PLANK_SAKURA];
const SOLID = new Set([DIRT, GRASS, STONE, SHARD, CRYSTAL, SEKKI, PLANK, SAND, SANDSTONE, SNOW, ICE, DARK, BRICK,
  GLASS, SANDBRICK, SNOWBRICK, ICEBRICK, CLAYBRICK, DEEPBRICK, IRONBLOCK, SHARDBLOCK, CRYSTALBLOCK, ROOFTILE, SHOJI, QUARTZBLOCK, DOOR, IRONDOOR, SHOJIDOOR, MOON, WHITEWALL]);
const DOORS = new Set([DOOR, IRONDOOR, SHOJIDOOR]);
for (const t of WOOD_TILES) SOLID.add(t);
type ToolKind = "pick" | "axe" | "shovel";
/** Which tool suits a block; anything not listed is pickaxe work. */
const TOOL_CLASS: Record<number, ToolKind> = {};
for (const t of [LOG, LEAF, PLANK, CHEST, QUARTZ, PINE, SAKURA, BENCH, SHOJI, PLATFORM, FENCE, DOOR, SHOJIDOOR, BED, CAMPFIRE, BOOKSHELF]) TOOL_CLASS[t] = "axe";
for (const t of [DIRT, GRASS, SAND, SNOW]) TOOL_CLASS[t] = "shovel";
const FOLIAGE = new Set([LEAF, PINE, SAKURA]);
const HARD: Record<number, number> = { 1: 0.25, 2: 0.3, 3: 0.6, 4: 0.5, 5: 0.08, 6: 1, 7: 1.6, 8: 2.6, 9: 0.35, 10: 0.5, 11: 0.05, 12: 0.2, 13: 0.5, 14: 0.2, 15: 0.45, 16: 0.6, 17: 0.4, 18: 0.5, 19: 0.08, 20: 0.9, 21: 0.08, 22: 0.1, 23: 0.7, 24: 0.4, 25: 0.7, 26: 0.15, 27: 0.6, 28: 0.3, 29: 0.45, 30: 0.7, 31: 0.9, 32: 1.2, 33: 0.8, 34: 1, 35: 0.6, 36: 0.2, 37: 0.6, 38: 0.15, 39: 0.2, 40: 0.4, 41: 1.2, 42: 0.25, 43: 0.3, 44: 0.3, 45: 0.35, 46: 0.1, 47: 1e9, 48: 0.6, 49: 0.6, 50: 1.2, 51: 1, 52: 0.4 };
const TILE_COLOR: Record<number, string> = {
  1: "#6b4428", 2: "#6b4428", 3: "#6c6f78", 4: "#5a3a22", 5: "#2f7a3a", 6: "#5d6470", 7: "#3b3550", 8: "#24222c", 9: "#a8743f",
  12: "#e6e2d6", 13: "#b3ac9b", 14: "#eef4fa", 15: "#9fd3ee", 18: "#cfd3da", 19: "#1f5a45", 20: "#2c2838", 21: "#f3a6c8", 23: "#8b8f9a",
  24: "#a8743f", 25: "#7c8089", 26: "#bfe9f5", 27: "#d8cfae", 28: "#e6eef6", 29: "#9fd3ee", 30: "#b5533c", 31: "#3a3550", 32: "#c3c9d4", 33: "#3aa9d8", 34: "#a070e8",
  35: "#3d5a78", 36: "#f1ead8", 37: "#e4e7ee", 38: "#a8743f", 39: "#a8743f", 40: "#a8743f", 41: "#c3c9d4", 42: "#f1ead8", 43: "#8a2638", 44: "#ff8a2b", 45: "#a8743f", 46: "#d7263d",
  47: "#8d8a7a", 48: "#3b1a5a", 49: "#f1ead8", 50: "#8f8ca8", 51: "#ecebe4", 52: "#d9b44a",
};
/** The colour of the dark underground, and how much light a cave holds near the surface, by realm. */
const MAP_SITE_NAME: Record<SiteKind, string> = { house: "House", sky: "Sky island", cave: "Cave", ruin: "Ruins", deepruin: "Deep ruins", rift: "Rift", camp: "Camp", village: "Village", gate: "Gate", hall: "Hall", barracks: "Barracks", lab: "Laboratory", arrival: "Arrival", senkaimon: "Senkaimon" };
/** A teammate's colour on the map, the same on every screen. */
export function teamColor(id: string) { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return `hsl(${h % 360} 85% 62%)`; }
/** Bow draw: three stages, each with its own damage and arrow speed. */
export const bowStage = (charge: number): 1 | 2 | 3 => (charge >= 1 ? 3 : charge >= 0.5 ? 2 : 1);
const BOW_STAGE_DMG = [1, 1, 1.6, 2.5], BOW_STAGE_SPEED = [0.8, 0.8, 1, 1.2];
/** How each bow is drawn in the hand: spirit bows (Quincy) glow; wooden ones do not. */
const BOW_LOOK: Partial<Record<Slot, { spirit: boolean; body: string; dark: string; light: string; grip: string; glow: string }>> = {
  kojaku: { spirit: true, body: "#5fb8ff", dark: "#1d4f86", light: "#d8f2ff", grip: "#e8f6ff", glow: "#7fd0ff" },
  ginrei: { spirit: true, body: "#c3d9ea", dark: "#4a6a86", light: "#ffffff", grip: "#ffffff", glow: "#a8dcff" },
  heilig: { spirit: true, body: "#f2fbff", dark: "#5a8ab0", light: "#ffffff", grip: "#8fd8ff", glow: "#8fd8ff" },
  kingbow: { spirit: true, body: "#ffd23c", dark: "#8a6a10", light: "#fff2b0", grip: "#ffffff", glow: "#ffe680" },
  shortbow: { spirit: false, body: "#a8743f", dark: "#4a2c18", light: "#c99a63", grip: "#3a2616", glow: "#000" },
  longbow: { spirit: false, body: "#7d5129", dark: "#3a2616", light: "#a8743f", grip: "#c8102e", glow: "#000" },
  ancientbow: { spirit: false, body: "#5a4030", dark: "#2a1d14", light: "#b8d86a", grip: "#b8d86a", glow: "#000" },
};
const GRASS_BLADE = ["#4fa83f", "#7ed560", "#3f9335"];
const CAVE_TINT: Record<Realm, [number, number, number]> = { living: [6, 4, 10], hueco: [20, 6, 34], soul: [6, 12, 32] };
const CAVE_AMBIENT: Record<Realm, number> = { living: 0.15, hueco: 0.13, soul: 0.17 };
const WALL_COLOR: Record<number, string> = { 1: "#3a2616", 2: "#2d2f37", 3: "#5c3d22", 4: "#6a6557", 5: "#17141f" };
/** Background walls a player placed carry ids from PWALL up: one per material, so they keep their block's look and
 *  can be told apart from the natural cave walls (1–5), which are never removable. */
export const PWALL = 16;
/** In the shared block-change log, a wall change is sent as WALL_CODE + wall id (tiles are below 256). */
export const WALL_CODE = 1000;
const WALL_ITEMS: Item[] = ["dirt", "stone", "planks", "sand", "brick", "sandstone", "snow", "ice", "shoji", "quartzblock", "rooftile", "deepstone", "sandbrick", "snowbrick", "icebrick", "claybrick", "deepbrick", "glass", "pine_planks", "birch_planks", "dark_planks", "ancient_planks", "sakura_planks", "whitewall"];
/** The wall a block makes when placed with the Builder's Hammer, and back. */
export const WALL_OF: Partial<Record<Item, number>> = Object.fromEntries(WALL_ITEMS.map((it, i) => [it, PWALL + i]));
export const ITEM_OF_WALL = (w: number): Item | undefined => (w >= PWALL ? WALL_ITEMS[w - PWALL] : undefined);

function tint(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
const SHADES: Record<number, string[]> = {};
for (const k of Object.keys(TILE_COLOR)) { const col = TILE_COLOR[Number(k)] ?? "#f0f"; SHADES[Number(k)] = [tint(col, 0.9), col, tint(col, 1.07)]; }
HARD[CHESTBOX] = 0.6; TILE_COLOR[CHESTBOX] = "#a8743f"; TOOL_CLASS[CHESTBOX] = "axe";
for (const [, logT, pk, bark, , plank] of WOODS) {
  HARD[logT] = 0.55; TILE_COLOR[logT] = bark; TOOL_CLASS[logT] = "axe"; SHADES[logT] = [tint(bark, 0.9), bark, tint(bark, 1.07)];
  const t = WOOD_PLANK[pk]; if (t !== undefined) { HARD[t] = 0.35; TILE_COLOR[t] = plank; TOOL_CLASS[t] = "axe"; SHADES[t] = [tint(plank, 0.9), plank, tint(plank, 1.07)]; }
}
for (const [t, h, c] of [[CHEST2, 0.8, "#7a5230"], [CHEST3, 1.1, "#8a929e"], [CHEST4, 1.3, "#3a6f8f"], [CHEST5, 1.6, "#d9b44a"]] as const) {
  HARD[t] = h; TILE_COLOR[t] = c; TOOL_CLASS[t] = t === CHEST2 ? "axe" : "pick"; SHADES[t] = [tint(c, 0.9), c, tint(c, 1.07)];
}
HARD[RIFTALTAR] = 1; TILE_COLOR[RIFTALTAR] = "#3b2a55"; SHADES[RIFTALTAR] = ["#33244b", "#3b2a55", "#46335f"];
/** Natural blocks get a hand-made-looking pixel texture (4 variants each) instead of one flat colour. */
const NATURAL: Partial<Record<number, "soil" | "stone" | "sand" | "snow" | "ice" | "strata" | "dark">> = {
  [DIRT]: "soil", [GRASS]: "soil", [STONE]: "stone", [SHARD]: "stone", [CRYSTAL]: "stone", [MOON]: "stone", [DARK]: "dark", [SAND]: "sand", [SANDSTONE]: "strata", [SNOW]: "snow", [ICE]: "ice",
};
const MINI: Record<number, number[]> = { 2: [88, 185, 71], 6: [95, 212, 255], 7: [198, 155, 255], 10: [230, 30, 60], 11: [255, 190, 60], 16: [255, 93, 143], 17: [230, 190, 80], 22: [120, 230, 255], 44: [255, 138, 43], 46: [255, 196, 90] };
for (const k of Object.keys(TILE_COLOR)) { const n = parseInt((TILE_COLOR[Number(k)] ?? "#000").slice(1), 16); if (!MINI[Number(k)]) MINI[Number(k)] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

export const ITEMS = ["dirt", "stone", "wood", "planks", "torch", "shrine", "shard", "crystal", "mask", "core", "sekki", "sand", "snow", "bait", "hogyoku", "lantern", "brick", "elixir", "candy",
  "coal", "iron", "ironbar", "clay", "sandstone", "ice", "deepstone", "quartz", "glass", "sandbrick", "snowbrick", "icebrick", "claybrick", "deepbrick", "ironblock", "shardblock", "crystalblock",
  "rooftile", "shoji", "quartzblock", "platform", "fence", "bench", "furnace", "bed", "campfire", "bookshelf", "paperlamp", "door", "irondoor", "shojidoor", "bomb",
  "pick_stone", "pick_iron", "pick_reishi", "pick_crystal", "axe_stone", "axe_iron", "axe_reishi", "shovel_stone", "shovel_iron", "shovel_reishi",
  "garganta", "senkaimon", "moon", "whitewall", "relic", "gillian", "horn", "sigil", "butterfly", "thread", "seal", "parcel",
  "claws", "boneclaws", "adjuclaws", "vastoclaws", "kojaku", "ginrei", "heilig", "kingbow", "seele", "knife", "dagger", "fangblade", "ironsword", "reishiblade", "shortbow", "longbow", "arrow",
  "chest", "beacon", "fang", "lure", "respec",
  "frag_menos", "frag_kyoru", "frag_fischer", "frag_living4", "gkey", "altar",
  "chest2", "chest3", "chest4", "chest5", "essence", "ginto",
  "pine_wood", "birch_wood", "dark_wood", "ancient_wood", "dead_wood", "sakura_wood", "pine_planks", "birch_planks", "dark_planks", "ancient_planks", "sakura_planks", "ancientbow", "hammer",
  "breachshard", "ember", "inscription", ...BLOCK_ITEM_KEYS, "boat", "pearl", "tide_charm"] as const;
export type Item = (typeof ITEMS)[number];
export const ITEM_NAME: Record<Item, string> = {
  dirt: "Dirt", stone: "Stone", wood: "Oak Wood", planks: "Planks", torch: "Torch", shrine: "Zanpakuto Shrine",
  shard: "Reishi Shard", crystal: "Spirit Crystal", mask: "Hollow Mask Fragment", core: "Menos Core", sekki: "Sekkiseki",
  sand: "White Sand", snow: "Snow", bait: "Hollow Bait", hogyoku: "Hogyoku Fragment",
  lantern: "Reishi Lantern", brick: "Stone Brick", elixir: "Healing Elixir", candy: "Soul Candy",
  coal: "Coal", iron: "Iron Ore", ironbar: "Iron Bar", clay: "Clay", sandstone: "Sandstone", ice: "Ice", deepstone: "Deepstone", quartz: "Quartz",
  glass: "Glass", sandbrick: "Sandstone Brick", snowbrick: "Snow Brick", icebrick: "Ice Brick", claybrick: "Red Brick", deepbrick: "Deepstone Brick", ironblock: "Iron Plating",
  shardblock: "Reishi Block", crystalblock: "Crystal Block", rooftile: "Roof Tile", shoji: "Shoji Wall", quartzblock: "Quartz Pillar", platform: "Wood Platform", fence: "Fence",
  bench: "Workbench", furnace: "Furnace", bed: "Futon", campfire: "Campfire", bookshelf: "Bookshelf", paperlamp: "Paper Lantern",
  door: "Wooden Door", irondoor: "Iron Door", shojidoor: "Shoji Door", bomb: "Kido Bomb",
  pick_stone: "Stone Pickaxe", pick_iron: "Iron Pickaxe", pick_reishi: "Reishi Pickaxe", pick_crystal: "Crystal Pickaxe",
  axe_stone: "Stone Axe", axe_iron: "Iron Axe", axe_reishi: "Reishi Axe", shovel_stone: "Stone Shovel", shovel_iron: "Iron Shovel", shovel_reishi: "Reishi Shovel",
  garganta: "Garganta", senkaimon: "Senkaimon", moon: "Moonstone", whitewall: "Seireitei Wall", relic: "Lost Memento", gillian: "Gillian Mask", horn: "Hollow King's Horn",
  sigil: "Garganta Sigil", butterfly: "Hell Butterfly", thread: "Reishi Thread", seal: "Court Seal", parcel: "Wrapped Parcel",
  claws: "Hollow Claws", boneclaws: "Bone Claws", adjuclaws: "Adjuchas Talons", vastoclaws: "Vasto Lorde Talons", kojaku: "Kojaku Spirit Bow", ginrei: "Ginrei Kojaku", heilig: "Heilig Bogen", kingbow: "Bow of the Lichtreich",
  seele: "Seele Schneider", knife: "Iron Knife", dagger: "Reishi Dagger", fangblade: "Arrancar Fang", ironsword: "Iron Katana", reishiblade: "Reishi Blade", shortbow: "Short Bow", longbow: "Long Bow", arrow: "Arrow",
  chest: "Wooden Chest", beacon: "Arrancar Beacon", fang: "Kyoru's Fang", lure: "Angler's Lure", respec: "Kikanshinki",
  frag_menos: "Menos Grande Fragment", frag_kyoru: "Kyoru Fragment", frag_fischer: "Grand Fischer Fragment", frag_living4: "Fourth Shadow Fragment", gkey: "Garganta Key", altar: "Rift Altar",
  chest2: "Reinforced Chest", chest3: "Iron Chest", chest4: "Advanced Chest", chest5: "Legendary Chest",
  essence: "Hollow Essence", ginto: "Gintō Tube",
  pine_wood: "Pine Wood", birch_wood: "Birch Wood", dark_wood: "Dark Wood", ancient_wood: "Ancient Wood", dead_wood: "Dead Wood", sakura_wood: "Sakura Wood",
  pine_planks: "Pine Planks", birch_planks: "Birch Planks", dark_planks: "Dark Planks", ancient_planks: "Ancient Planks", sakura_planks: "Sakura Planks", ancientbow: "Ancient Bow", hammer: "Builder's Hammer",
  breachshard: "Breach Shard", ember: "Mastery Ember", inscription: "Ancient Inscription", ...BLOCK_NAME,
  boat: "Wooden Boat", pearl: "Pearl", tide_charm: "Tide Charm",
};
export const ITEM_COLOR: Record<Item, string> = {
  dirt: "#6b4428", stone: "#6c6f78", wood: "#5a3a22", planks: "#a8743f", torch: "#ffb02b", shrine: "#c8102e",
  shard: "#5fd4ff", crystal: "#c69bff", mask: "#f5f5f5", core: "#ff2b4a", sekki: "#3a3846",
  sand: "#e6e2d6", snow: "#eef4fa", bait: "#ff7a2b", hogyoku: "#7b5cff",
  lantern: "#7fe6ff", brick: "#8b8f9a", elixir: "#ff5d8f", candy: "#7dffa0",
  coal: "#2b2b33", iron: "#8a7a70", ironbar: "#c3c9d4", clay: "#b98a78", sandstone: "#b3ac9b", ice: "#9fd3ee", deepstone: "#2c2838", quartz: "#e4e7ee",
  glass: "#bfe9f5", sandbrick: "#d8cfae", snowbrick: "#e6eef6", icebrick: "#9fd3ee", claybrick: "#b5533c", deepbrick: "#3a3550", ironblock: "#c3c9d4",
  shardblock: "#3aa9d8", crystalblock: "#a070e8", rooftile: "#3d5a78", shoji: "#f1ead8", quartzblock: "#e4e7ee", platform: "#a8743f", fence: "#a8743f",
  bench: "#a8743f", furnace: "#7c8089", bed: "#8a2638", campfire: "#ff8a2b", bookshelf: "#a8743f", paperlamp: "#d7263d",
  door: "#a8743f", irondoor: "#c3c9d4", shojidoor: "#f1ead8", bomb: "#2f3340",
  pick_stone: "#9aa3b0", pick_iron: "#dfe3ea", pick_reishi: "#5fd4ff", pick_crystal: "#c69bff",
  axe_stone: "#9aa3b0", axe_iron: "#dfe3ea", axe_reishi: "#5fd4ff", shovel_stone: "#9aa3b0", shovel_iron: "#dfe3ea", shovel_reishi: "#5fd4ff",
  garganta: "#a45cff", senkaimon: "#ffe9a0", moon: "#cfd6ff", whitewall: "#ecebe4", relic: "#d9b44a", gillian: "#f5f5f5", horn: "#f1ead8",
  sigil: "#a45cff", butterfly: "#b45cff", thread: "#7fe6ff", seal: "#d9b44a", parcel: "#8a4fd0",
  claws: "#f0ece0", boneclaws: "#e9e3d2", adjuclaws: "#cfd0dc", vastoclaws: "#ff4b5c", kojaku: "#8fd8ff", ginrei: "#b9e6ff", heilig: "#dff6ff", kingbow: "#ffe07a",
  seele: "#8fd8ff", knife: "#c3c9d4", dagger: "#5fd4ff", fangblade: "#f5f5f5", ironsword: "#dfe3ea", reishiblade: "#5fd4ff", shortbow: "#a8743f", longbow: "#7d5129", arrow: "#c9b48a",
  chest: "#a8743f", beacon: "#ff7ad9", fang: "#f5f5f5", lure: "#ff5d8f", respec: "#9fe8ff",
  frag_menos: "#e8e8e8", frag_kyoru: "#bfe9ff", frag_fischer: "#ff5d8f", frag_living4: "#8d7bd8", gkey: "#a45cff", altar: "#6b4fa0",
  chest2: "#7a5230", chest3: "#8a929e", chest4: "#3a6f8f", chest5: "#d9b44a",
  essence: "#c8102e", ginto: "#9fd8ff",
  pine_wood: "#4a3222", birch_wood: "#dfe3ea", dark_wood: "#3a2a42", ancient_wood: "#5a4030", dead_wood: "#6e4a32", sakura_wood: "#d98aa8",
  pine_planks: "#c08a52", birch_planks: "#e0c896", dark_planks: "#4a3448", ancient_planks: "#7f6248", sakura_planks: "#d98aa8", ancientbow: "#7f6248", hammer: "#b9c0cc",
  breachshard: "#6ae0c8", ember: "#ff9a3a", inscription: "#d9cfb0", ...BLOCK_COLOR,
  boat: "#a8743f", pearl: "#f4f0ff", tide_charm: "#5fd4ff",
};
export interface Tool { kind: ToolKind; power: number; tier: number; all?: boolean }
/** Tools dig their own kind of block `power` times faster than the starting Soul Pick, and other blocks at half speed. */
export const TOOLS: Partial<Record<Item, Tool>> = {
  pick_stone: { kind: "pick", power: 1.6, tier: 1 }, pick_iron: { kind: "pick", power: 2.4, tier: 2 }, pick_reishi: { kind: "pick", power: 3.4, tier: 3 }, pick_crystal: { kind: "pick", power: 5, tier: 4 },
  axe_stone: { kind: "axe", power: 2, tier: 1 }, axe_iron: { kind: "axe", power: 3.5, tier: 2 }, axe_reishi: { kind: "axe", power: 5, tier: 3 },
  shovel_stone: { kind: "shovel", power: 2, tier: 1 }, shovel_iron: { kind: "shovel", power: 3.5, tier: 2 }, shovel_reishi: { kind: "shovel", power: 5, tier: 3 },
};
const SOUL_PICK: Tool = { kind: "pick", power: 1, tier: 0, all: true };
export const toolOf = (s: Slot | null | undefined): Tool | undefined => (s === "pick" ? SOUL_PICK : s && s !== "sword" ? TOOLS[s] : undefined);
export type Station = "bench" | "furnace" | "shrine" | "altar";
export const STATION_NAME: Record<Station, string> = { bench: "Workbench", furnace: "Furnace", shrine: "Zanpakuto Shrine", altar: "Rift Altar" };
const DROP: Record<number, Item> = { 1: "dirt", 2: "dirt", 3: "stone", 4: "wood", 6: "shard", 7: "crystal", 8: "sekki", 9: "planks", 10: "shrine", 11: "torch", 12: "sand", 13: "sandstone", 14: "snow", 15: "ice", 18: "quartz", 20: "deepstone", 22: "lantern", 23: "brick",
  24: "bench", 25: "furnace", 26: "glass", 27: "sandbrick", 28: "snowbrick", 29: "icebrick", 30: "claybrick", 31: "deepbrick", 32: "ironblock", 33: "shardblock", 34: "crystalblock",
  35: "rooftile", 36: "shoji", 37: "quartzblock", 38: "platform", 39: "fence", 40: "door", 41: "irondoor", 42: "shojidoor", 43: "bed", 44: "campfire", 45: "bookshelf", 46: "paperlamp", 48: "garganta", 49: "senkaimon", 50: "moon", 51: "whitewall", 52: "relic", 53: "chest", 54: "altar", 55: "chest2", 56: "chest3", 57: "chest4", 58: "chest5" };
/** Tiles drawn from their item's pixel art. */
const TILE_ART: Record<number, Item> = {};
for (let t = BENCH; t <= PAPERLAMP; t++) { const it = DROP[t]; if (it && !DOORS.has(t)) TILE_ART[t] = it; }
TILE_ART[CHESTBOX] = "chest"; TILE_ART[RIFTALTAR] = "altar";
TILE_ART[CHEST2] = "chest2"; TILE_ART[CHEST3] = "chest3"; TILE_ART[CHEST4] = "chest4"; TILE_ART[CHEST5] = "chest5";
const PLACE: Partial<Record<Item, number>> = { dirt: DIRT, stone: STONE, planks: PLANK, torch: TORCH, shrine: SHRINE, sekki: SEKKI, sand: SAND, snow: SNOW, lantern: LANTERN, brick: BRICK,
  sandstone: SANDSTONE, ice: ICE, deepstone: DARK, glass: GLASS, sandbrick: SANDBRICK, snowbrick: SNOWBRICK, icebrick: ICEBRICK, claybrick: CLAYBRICK, deepbrick: DEEPBRICK, ironblock: IRONBLOCK,
  shardblock: SHARDBLOCK, crystalblock: CRYSTALBLOCK, rooftile: ROOFTILE, shoji: SHOJI, quartzblock: QUARTZBLOCK, platform: PLATFORM, fence: FENCE, bench: BENCH, furnace: FURNACE,
  bed: BED, campfire: CAMPFIRE, bookshelf: BOOKSHELF, paperlamp: PAPERLAMP, door: DOOR, irondoor: IRONDOOR, shojidoor: SHOJIDOOR, garganta: GARGANTA, senkaimon: SENKAIMON, whitewall: WHITEWALL, chest: CHESTBOX, altar: RIFTALTAR,
  chest2: CHEST2, chest3: CHEST3, chest4: CHEST4, chest5: CHEST5 };
for (const [w, logT, pk] of WOODS) { PLACE[w] = logT; DROP[logT] = w; TILE_ART[logT] = w; const t = WOOD_PLANK[pk]; if (t !== undefined) { PLACE[pk as Item] = t; DROP[t] = pk as Item; TILE_ART[t] = pk as Item; } }
// the expanded block set (blocks.ts): each block's mining, drop, placement and collision come from its entry
for (const b of BLOCKS) {
  TILE_COLOR[b.id] = b.color; HARD[b.id] = b.hard; SHADES[b.id] = [tint(b.color, 0.9), b.color, tint(b.color, 1.07)];
  if (b.tool && b.tool !== "pick") TOOL_CLASS[b.id] = b.tool;
  if (b.solid !== false) SOLID.add(b.id);
  const d = b.drop ?? b.key;
  if (d) DROP[b.id] = d as Item;
  if (b.drop === undefined && b.place !== false) PLACE[b.key as Item] = b.id;
  const n = parseInt(b.color.slice(1), 16); MINI[b.id] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** What a placed block may replace: leaves, decorations and water. */
const REPLACE = new Set<number>([...FOLIAGE, ...DECO]);

export type Slot = "sword" | "pick" | Item;
export const ITEM_DESC: Record<Slot, string> = {
  sword: "Your zanpakuto. Click to slash; three hits make a combo.", pick: "Digs anything at a steady pace. Crafted pickaxes, axes and shovels are faster at their own job.",
  dirt: "A block you can place.", stone: "A sturdy block you can place.", wood: "Place it as a log, or turn it into planks and torches.", planks: "A building block.",
  torch: "Place it to light up the dark.", shrine: "Place it, then stand near it to forge abilities.",
  shard: "Blue ore from caves. Used for most abilities.", crystal: "Purple ore from deep below. Used for strong abilities.",
  mask: "Dropped by Hollows.", core: "Dropped by Menos.", sekki: "Almost unbreakable stone.",
  sand: "White sand from the pale dunes and Hueco Mundo.", snow: "Snow from the Frozen Peaks.",
  bait: "Crush it above ground at night to draw out the Menos Grande.", hogyoku: "Left behind by the Vasto Lorde. Unlocks your final technique.",
  lantern: "A bright light that reaches further than a torch.", brick: "A tough, tidy building block.",
  elixir: "Click to drink: restores 60 life.", candy: "Click to eat: refills your reiatsu.",
  coal: "Sometimes falls out of stone. Fuel for torches, bars and bombs.", iron: "Sometimes falls out of stone, more often from Deepstone. Smelt it into bars.",
  ironbar: "Smelted at a Furnace. Makes strong tools.", clay: "Sometimes found when digging dirt. Fire it into bricks and roof tiles.",
  sandstone: "Hard-packed sand from under the dunes.", ice: "Clear ice from the Frozen Peaks.", deepstone: "Dark stone from far below.", quartz: "Cut from the white trees of the dunes and Hueco Mundo.",
  glass: "A see-through block, smelted from sand.", sandbrick: "A warm desert building block.", snowbrick: "A bright building block.", icebrick: "A frosty building block.",
  claybrick: "A classic red building block.", deepbrick: "A dark, heavy building block.", ironblock: "Riveted metal plating.",
  shardblock: "A softly glowing blue block.", crystalblock: "A softly glowing purple block.", rooftile: "Blue-grey tiles for Seireitei roofs.", shoji: "A light paper wall.",
  quartzblock: "A white fluted pillar.", platform: "Jump up through it, stand on it, hold S to drop down.", fence: "A decorative fence you can walk past.",
  bench: "Place it, then stand near it to craft tools, doors and blocks.", furnace: "Place it, then stand near it to smelt bars, glass and bricks.",
  bed: "Place it to make that spot your respawn point.", campfire: "Lights the area and heals you while you stand close.", bookshelf: "Makes a room feel lived in.",
  paperlamp: "A warm hanging light.", door: "Opens for you, keeps Hollows out. Two blocks tall.", irondoor: "A heavy door that opens only for you.", shojidoor: "A sliding paper door.",
  bomb: "Click to throw. Blows up blocks and Hollows.",
  pick_stone: "Mines stone and ore faster than the Soul Pick.", pick_iron: "Mines stone and ore much faster.", pick_reishi: "Very fast, and can break Sekkiseki.", pick_crystal: "The fastest pickaxe there is.",
  axe_stone: "Chops trees and wooden things twice as fast.", axe_iron: "Chops trees and wooden things very fast.", axe_reishi: "Fells a tree in a blink.",
  shovel_stone: "Digs dirt, sand and snow twice as fast.", shovel_iron: "Digs dirt, sand and snow very fast.", shovel_reishi: "Tunnels through soft ground in a blink.",
  garganta: "A tear between worlds. Place it, stand beside it and press T to cross to Hueco Mundo.", senkaimon: "The gate of souls. Place it, stand beside it and press T to cross to Soul Society.",
  moon: "Pale ore found only under Hueco Mundo.", whitewall: "The white plaster blocks of the Seireitei.", relic: "Left behind in old ruins. Some people would like one.",
  gillian: "The mask of the Menos Grande. It still remembers the tear it came through.", horn: "Blow it in Hueco Mundo to challenge the Vasto Lorde.",
  sigil: "Only earned from a quest. Set into a Rift Altar, it lets a Garganta Key be fused there.", butterfly: "Only earned from quests. Hold it and click: it flutters towards the nearest Senkaimon gate.",
  thread: "Only earned from quests. Woven into the finest shihakusho.", seal: "Only earned from quests. Marks you as trusted by the court.", parcel: "Someone is waiting for this. Carry it to them.",
  claws: "A Hollow's own claws. Fast, short, and every hit feeds you.", boneclaws: "Claws layered in bone. Still feed you.", adjuclaws: "Talons of an Adjuchas. Wounds keep bleeding.", vastoclaws: "Talons fit for a Vasto Lorde.",
  kojaku: "A Quincy's bow of gathered spirit. Hold right click to aim, hold left click to draw, release to fire. Spends reiatsu, never arrows.", ginrei: "A finer spirit bow: stronger, faster arrows.",
  heilig: "A great bow of holy light. Its arrows pass through enemies.", kingbow: "The bow carried before the hidden empire's king.",
  seele: "A humming blade of reishi. Quincy call it an arrow. Each hit restores your reiatsu.", knife: "Small and very quick. Anyone can use it.", dagger: "A quick blade that leaves bleeding wounds.",
  fangblade: "Forged from Kyoru's Fang. You move faster while holding it.", ironsword: "A plain, honest sword. Anyone can use it.", reishiblade: "A sword edged with reishi. Its hits slow the target.",
  shortbow: "A wooden bow. Hold right click to aim, left click to draw and release. Uses arrows.", longbow: "A longer bow: harder hits, flatter flight. Uses arrows.", arrow: "Ammunition for wooden bows.",
  chest: "Place it, then right click it (or press T beside it) to store items: 20 slots. It can be renamed.", beacon: "Light it at the scorched crater. Something with a sword will answer.",
  fang: "The broken sword-tip of the Arrancar Kyoru. A smith could use it.", lure: "What is left of Grand Fischer's lure. It still looks a little like someone.", respec: "A memory replacer. Use it to take back every attribute point you have spent.",
  frag_menos: "A shard of the giant's mask, still humming. Only Menos Grande leaves one. One of the fragments of a Garganta Key.",
  frag_kyoru: "A splinter of Kyoru's blade that will not stop vibrating. Only he leaves one. One of the fragments of a Garganta Key.",
  frag_fischer: "A scale from the angler's lure, warm to the touch. Only Grand Fischer leaves one. One of the fragments of a Garganta Key.",
  frag_living4: "A fragment of the fourth shadow. Nobody has seen it yet. One of the fragments of a Garganta Key.",
  gkey: "Forged from the fragments of every great Hollow of the Living World. Use it to tear the sky open: to Hueco Mundo, and back. It never wears out. It cannot open Soul Society's gates.",
  altar: "A stone that remembers the shape of the sky. Place it: Garganta Keys are fused at it.",
  chest2: "Oak boards bound with iron bands. Place it and right click it: 30 slots.",
  chest3: "A riveted iron box that shrugs off Hollow claws. Place it and right click it: 40 slots.",
  chest4: "Reishi-sealed plating, cold to the touch. Place it and right click it: 50 slots.",
  chest5: "Gold and spirit crystal, with a Hogyoku shard set in its lock. Place it and right click it: 60 slots.",
  essence: "What is left when a Hollow devours enough of its kind. The stuff a Hollow evolves from.",
  ginto: "A silver tube of stored reishi. Use it to refill your reiatsu.",
  pine_wood: "Resinous wood from evergreens. Place it as a log, make pine planks, or torches that burn long.",
  birch_wood: "Pale, papery wood. Place it as a log, make birch planks, or shoji paper walls.",
  dark_wood: "Near-black wood from the dark groves. Place it as a log, or make dark planks and sturdy chests.",
  ancient_wood: "Wood from a tree older than the town. Place it as a log, make ancient planks, or a bow.",
  dead_wood: "Dry, grey and brittle. Place it as a log, or burn it into charcoal and torches.",
  sakura_wood: "Pink-hearted cherry wood. Place it as a log, or make sakura planks and Soul Reaper gear.",
  pine_planks: "A warm golden building block.", birch_planks: "A pale, clean building block.", dark_planks: "A dark, elegant building block.",
  ancient_planks: "A deep brown building block, heavy with age.", sakura_planks: "A soft pink building block.",
  ancientbow: "A bow carved from ancient wood. Right click to aim, left click to shoot. Uses arrows.",
  breachshard: "A splinter of a Spiritual Breach, still humming. Found only in breaches; forges rare things.",
  ember: "Use it to feed your mastery: your movement and the ability you use most grow at once.",
  inscription: "A rubbing of words cut into a breach's wall. Use it to read what it remembers.",
  ...BLOCK_DESC,
  boat: "Hold it and click at the water's edge to launch it and sail. A and D to row, jump to step out. You come ashore by yourself at land.",
  pearl: "Pried from an oyster or found in a sunken chest. A rare treasure of the sea.",
  tide_charm: "Carry it to hold your breath longer: three more bubbles under water.",
  hammer: "Builds behind the world. Put a block in its slot (in your inventory) to place it as a background wall; with the slot empty it knocks out walls you placed. Natural cave walls do not move.",
};
export interface SaveData {
  v: 1 | 2; seed: number; wielder: string; diff: number[]; x: number; y: number; hp: number; rei: number; maxHp: number;
  inv: Partial<Record<Item, number>>; hotbar: (Slot | null)[];
  /** The pack, cell by cell (hotbar first). Older saves have only `inv` and `hotbar`. */
  pack?: ([Slot, number] | null)[];
  unlocked: AbilityId[]; time: number; day: number; look?: Look; spawn?: [number, number];
  /** v1 worlds were made before buildings existed: `deco` records that they have since been added. */
  deco?: boolean; realm?: Realm; realms?: Partial<Record<Realm, number[]>>; at?: Partial<Record<Realm, [number, number]>>; beds?: Partial<Record<Realm, [number, number]>>; story?: StoryState;
  /** Every carved tablet written for this world, by its place. Saved so a tablet never changes or repeats. */
  tablets?: Record<string, Tablet>;
  chests?: Record<string, Chest>; rpg?: Rpg; char?: Character; stam?: number; arrow?: number;
  /** Changes to the land past the map's edges: by realm and chunk, [index, tile, ...] against the generated chunk. */
  chunks?: Partial<Record<Realm, Record<string, number[]>>>;
  /** Background walls placed by players (the Builder's Hammer), by realm and "x,y": the wall id (PWALL and up). */
  pwalls?: Partial<Record<Realm, Record<string, number>>>;
  /** Where the map has been explored, per realm: pairs of [map column, bitmask of the rows seen there]. */
  explored?: Partial<Record<Realm, number[]>>;
  /** The chunks made the old way, by realm: [west, east] chunk index. Chunks past them get the new biomes. */
  biomeFront?: Partial<Record<Realm, [number, number]>>;
  /** Chunks inside this range were explored before the deep sea: their coast keeps its old, shallow water. */
  seaFront?: [number, number];
  /** The Corrupted Shrines: how many times each of the SHRINE_COUNT has been cleared and moved on (world state). */
  shrines?: number[];
  /** Rooms won in each standing Corrupted Shrine (by shrine id). */
  shrineProg?: Record<string, number[]>;
  /** Scattered breaches cleared and moved on (by "realm:stretch"). */
  breachGens?: Record<string, number>;
  /** Crates of belongings still lying in the world: chest key, place, realm, seconds left. */
  crates?: { key: string; x: number; y: number; realm: Realm; left: number }[];
  /** The block held in this player's Builder's Hammer slot. */
  hammer?: [Slot, number] | null;
  /** The character's progress in mastery, trials, loadouts, knowledge and challenges (progress.ts). */
  prog?: unknown;
  /** Which version of world shaping made this world (missing: before caves were reshaped). Never changes for a world. */
  gen?: number;
  /** The player already knows their power's name (always true for worlds older than races). */
  known?: boolean;
}
/** A placed storage chest: its name and one cell per slot (20 to 60, by its tier). */
export interface Chest { name: string; cells: Cell<Item>[] }
const isItem = (id: string): id is Item => (ITEMS as readonly string[]).includes(id);
/** Things that never stack (tools, weapons, keys): one per cell. */
export function stackMax(id: Slot): number {
  if (id === "sword" || id === "pick" || id === "gkey" || id === "hammer" || TOOLS[id as Item] || WEAPONS[id as Item]) return 1;
  return 100;
}
const isSlot = (id: string): id is Slot => id === "sword" || id === "pick" || isItem(id);
/** A fresh pack holding these stacks in order. */
function packOf(stacks: [Slot, number][]): Cell<Slot>[] {
  const cells: Cell<Slot>[] = Array.from({ length: PACK }, () => null);
  stacks.forEach(([id, n], i) => { if (i < PACK) cells[i] = { id, n }; });
  return cells;
}
/** A pack built from an older save's item totals and hotbar: hotbar things where they were, the rest in order. */
function legacyPack(inv: Partial<Record<Item, number>>, hotbar: (Slot | null)[]): Cell<Slot>[] {
  const bag = new Bag<Slot>(Array.from({ length: PACK }, () => null), stackMax);
  const left: Partial<Record<Item, number>> = {};
  for (const k of ITEMS) { const n = Math.floor(inv[k] ?? 0); if (n > 0) left[k] = n; }
  hotbar.slice(0, HOTBAR).forEach((id, i) => {
    if (!id) return;
    if (id === "sword" || id === "pick") { bag.cells[i] = { id, n: 1 }; return; }
    const have = left[id] ?? 0;
    if (have <= 0) return;
    const k = Math.min(have, stackMax(id)); bag.cells[i] = { id, n: k }; left[id] = have - k;
  });
  if (!bag.cells.some((c) => c?.id === "pick")) bag.add("pick", 1, 0);
  for (const k of ITEMS) { let n = left[k] ?? 0; if (n > 0) { n = bag.add(k, n, HOTBAR); while (n > 0) { bag.cells.push(null); n = bag.add(k, n, bag.cells.length - 1); } } } // nothing an old save held is lost
  bag.touch();
  return bag.cells;
}
/** How many of `item` a chest holds. */
export function chestCount(c: Chest | null | undefined, item: Item): number { let n = 0; for (const q of c?.cells ?? []) if (q?.id === item) n += q.n; return n; }
/** A chest from a save or the network, in any older shape (item counts), with at least `size` cells; nothing is dropped. */
export function chestFrom(raw: unknown, size: number): Chest {
  const r = (raw && typeof raw === "object" ? raw : {}) as { name?: unknown; cells?: unknown; items?: unknown };
  const name = typeof r.name === "string" ? r.name.slice(0, 24) || "Chest" : "Chest";
  if (Array.isArray(r.cells)) {
    const raw2 = r.cells.map((c) => (c && typeof c === "object" && "id" in c ? [(c as { id: unknown }).id, (c as { n: unknown }).n] : c));
    const cells = cellsFrom<Item>(raw2, Math.max(size, raw2.length), isItem, stackMax);
    return { name, cells };
  }
  const bag = new Bag<Item>(Array.from({ length: size }, () => null), stackMax);
  if (r.items && typeof r.items === "object") for (const [k, v] of Object.entries(r.items as Record<string, unknown>)) {
    if (!isItem(k) || typeof v !== "number" || !(v > 0)) continue;
    let left = bag.add(k, Math.floor(v));
    while (left > 0) { bag.cells.push(null); left = bag.add(k, left, bag.cells.length - 1); } // an old chest held more: it keeps all of it
  }
  return { name, cells: bag.cells };
}

export type AbilityId = "shikai" | "wave" | "shunpo" | "byakurai" | "shakkaho" | "rikujo" | "kaido" | "bankai" | "hollow" | "final" | "pick2" | "armor" | "haori" | "edge1" | "edge2" | "edge3" | "charm" | "royal" | "edge4"
  | "true" | "res" | "segunda" | "voll" | "schrift" | "cero" | "lanza" | "regen" | "sstrike" | "arrow2" | "arrow3" | "lurecharm" | "blend"
  | "zanjutsu" | "badge" | "tenshintai" | "bonemask" | "resseal" | "predator" | "cross" | "halo" | "ink";
export type RecipeCat = "basics" | "tools" | "blocks" | "furniture" | "gear" | "realms" | "weapons"
  // Soul Reaper
  | "zanpakuto" | "kido" | "reaper_gear" | "bankai"
  // Hollow
  | "hollow_arts" | "claws" | "masks" | "hollow_gear" | "res"
  // Quincy
  | "bows" | "arrows" | "quincy_gear" | "voll";
/** Which race a crafting category belongs to (none: everyone's). */
export const CAT_RACE: Partial<Record<RecipeCat, Race>> = {
  zanpakuto: "reaper", kido: "reaper", reaper_gear: "reaper", bankai: "reaper",
  hollow_arts: "hollow", claws: "hollow", masks: "hollow", hollow_gear: "hollow", res: "hollow",
  bows: "quincy", arrows: "quincy", quincy_gear: "quincy", voll: "quincy",
};
export interface Recipe {
  id: string;
  cat: RecipeCat;
  name: string;
  desc: string;
  cost: Partial<Record<Item, number>>;
  station?: Station;
  requires?: AbilityId;
  /** Story progress needed before this can be made. */
  needs?: Cond;
  ability?: AbilityId;
  item?: { item: Item; n: number };
  /** Only these races can make it (default: everyone). */
  races?: Race[];
  /** What other races call the same thing. */
  names?: Partial<Record<Race, string>>;
  /** Only for characters carrying more than one race. */
  hybrid?: boolean;
  /** The category it is filed under for each race (default: `cat`). */
  cats?: Partial<Record<Race, RecipeCat>>;
  /** Ancient knowledge needed (a recipe unlocked by a completed collection, knowledge.ts). */
  know?: string;
}

/** Everything this character can ever make: race-only recipes for other races are left out. */
export function recipes(z: Zanpakuto, c: Character = legacyCharacter(z.wielder)): Recipe[] {
  const all: Recipe[] = [
    { id: "planks", cat: "basics", name: "Planks ×4", desc: "Building material", cost: { wood: 1 }, item: { item: "planks", n: 4 } },
    // ---- every wood has its own uses
    { id: "pine_planks", cat: "blocks", name: "Pine Planks ×4", desc: "A warm golden building block", cost: { pine_wood: 1 }, item: { item: "pine_planks", n: 4 } },
    { id: "birch_planks", cat: "blocks", name: "Birch Planks ×4", desc: "A pale, clean building block", cost: { birch_wood: 1 }, item: { item: "birch_planks", n: 4 } },
    { id: "dark_planks", cat: "blocks", name: "Dark Planks ×4", desc: "A dark, elegant building block", cost: { dark_wood: 1 }, item: { item: "dark_planks", n: 4 } },
    { id: "ancient_planks", cat: "blocks", name: "Ancient Planks ×4", desc: "A deep brown block, heavy with age", cost: { ancient_wood: 1 }, item: { item: "ancient_planks", n: 4 } },
    { id: "sakura_planks", cat: "blocks", name: "Sakura Planks ×4", desc: "A soft pink building block", cost: { sakura_wood: 1 }, item: { item: "sakura_planks", n: 4 } },
    { id: "planks_pine", cat: "basics", name: "Planks ×3 (pine)", desc: "Plain planks, for recipes that ask for planks", cost: { pine_wood: 1 }, item: { item: "planks", n: 3 } },
    { id: "planks_birch", cat: "basics", name: "Planks ×3 (birch)", desc: "Plain planks, for recipes that ask for planks", cost: { birch_wood: 1 }, item: { item: "planks", n: 3 } },
    { id: "planks_dark", cat: "basics", name: "Planks ×3 (dark)", desc: "Plain planks, for recipes that ask for planks", cost: { dark_wood: 1 }, item: { item: "planks", n: 3 } },
    { id: "planks_ancient", cat: "basics", name: "Planks ×3 (ancient)", desc: "Plain planks, for recipes that ask for planks", cost: { ancient_wood: 1 }, item: { item: "planks", n: 3 } },
    { id: "planks_sakura", cat: "basics", name: "Planks ×3 (sakura)", desc: "Plain planks, for recipes that ask for planks", cost: { sakura_wood: 1 }, item: { item: "planks", n: 3 } },
    { id: "pinetorch", cat: "basics", name: "Resin Torch ×6", desc: "Pine resin burns long and bright", cost: { pine_wood: 1 }, item: { item: "torch", n: 6 } },
    { id: "deadtorch", cat: "basics", name: "Torch ×4 (dead wood)", desc: "Dry dead wood catches at once", cost: { dead_wood: 1 }, item: { item: "torch", n: 4 } },
    { id: "charcoal", cat: "basics", name: "Charcoal", desc: "Burn dead wood down into coal", cost: { dead_wood: 2 }, station: "furnace", item: { item: "coal", n: 1 } },
    { id: "birchshoji", cat: "blocks", name: "Shoji Wall ×6 (birch)", desc: "Birch bark makes the best paper", cost: { birch_wood: 1, birch_planks: 1 }, station: "bench", item: { item: "shoji", n: 6 } },
    { id: "pineplatform", cat: "blocks", name: "Wood Platform ×4 (pine)", desc: "Jump up through it, hold S to drop down", cost: { pine_planks: 1 }, station: "bench", item: { item: "platform", n: 4 } },
    { id: "darkchest", cat: "furniture", name: "Reinforced Chest (dark wood)", desc: "30 slots. Dark wood needs less iron", cost: { chest: 1, dark_planks: 10, ironbar: 2 }, station: "bench", item: { item: "chest2", n: 1 } },
    { id: "darkdoor", cat: "furniture", name: "Wooden Door (dark wood)", desc: "Opens for you, keeps Hollows out", cost: { dark_planks: 6 }, station: "bench", item: { item: "door", n: 1 } },
    { id: "sakurashelf", cat: "furniture", name: "Bookshelf (sakura)", desc: "Makes a room feel lived in", cost: { sakura_planks: 6 }, station: "bench", item: { item: "bookshelf", n: 1 } },
    { id: "ancientbench", cat: "furniture", name: "Workbench (ancient wood)", desc: "Place it to craft tools, doors and blocks", cost: { ancient_planks: 4 }, item: { item: "bench", n: 1 } },
    { id: "ancientbow", cat: "weapons", name: "Ancient Bow", desc: "Upgrade of the long bow, strung on ancient wood", cost: { longbow: 1, ancient_wood: 4, crystal: 2 }, station: "bench", item: { item: "ancientbow", n: 1 } },
    { id: "torch", cat: "basics", name: "Torch ×3", desc: "Lights up caves", cost: { wood: 1 }, item: { item: "torch", n: 3 } },
    { id: "brick", cat: "basics", name: "Stone Brick ×4", desc: "A tough, tidy building block", cost: { stone: 2 }, item: { item: "brick", n: 4 } },
    { id: "lantern", cat: "basics", name: "Reishi Lantern ×2", desc: "Much brighter than a torch", cost: { shard: 2, planks: 1 }, item: { item: "lantern", n: 2 } },
    { id: "shrine", cat: "basics", name: "Zanpakuto Shrine", desc: "Place it to forge abilities", cost: { stone: 15, planks: 10 }, item: { item: "shrine", n: 1 } },
    { id: "torch2", cat: "basics", name: "Torch ×8", desc: "Coal burns longer than bare wood", cost: { coal: 1, wood: 1 }, item: { item: "torch", n: 8 } },
    { id: "bench", cat: "basics", name: "Workbench", desc: "Place it to craft tools, doors and blocks", cost: { planks: 8 }, item: { item: "bench", n: 1 } },
    { id: "hammer", cat: "basics", name: "Builder's Hammer", desc: "Place blocks as background walls behind the world, and take back the ones you placed", cost: { wood: 6, stone: 4 }, item: { item: "hammer", n: 1 } },
    { id: "furnace", cat: "basics", name: "Furnace", desc: "Place it to smelt bars, glass and bricks", cost: { stone: 20 }, station: "bench", item: { item: "furnace", n: 1 } },
    { id: "campfire", cat: "basics", name: "Campfire", desc: "Light, and healing while you stand close", cost: { wood: 4, coal: 1 }, item: { item: "campfire", n: 1 } },
    { id: "ironbar", cat: "basics", name: "Iron Bar", desc: "Smelt ore into metal for strong tools", cost: { iron: 2, coal: 1 }, station: "furnace", item: { item: "ironbar", n: 1 } },
    { id: "pick_stone", cat: "tools", name: "Stone Pickaxe", desc: "Mines stone and ore 1.6× faster", cost: { stone: 8, wood: 3 }, station: "bench", item: { item: "pick_stone", n: 1 } },
    { id: "axe_stone", cat: "tools", name: "Stone Axe", desc: "Chops trees and wood 2× faster", cost: { stone: 6, wood: 3 }, station: "bench", item: { item: "axe_stone", n: 1 } },
    { id: "shovel_stone", cat: "tools", name: "Stone Shovel", desc: "Digs dirt, sand and snow 2× faster", cost: { stone: 4, wood: 3 }, station: "bench", item: { item: "shovel_stone", n: 1 } },
    { id: "pick_iron", cat: "tools", name: "Iron Pickaxe", desc: "Mines stone and ore 2.4× faster", cost: { ironbar: 5, wood: 3 }, station: "bench", item: { item: "pick_iron", n: 1 } },
    { id: "axe_iron", cat: "tools", name: "Iron Axe", desc: "Chops trees and wood 3.5× faster", cost: { ironbar: 4, wood: 3 }, station: "bench", item: { item: "axe_iron", n: 1 } },
    { id: "shovel_iron", cat: "tools", name: "Iron Shovel", desc: "Digs dirt, sand and snow 3.5× faster", cost: { ironbar: 3, wood: 3 }, station: "bench", item: { item: "shovel_iron", n: 1 } },
    { id: "pick_reishi", cat: "tools", name: "Reishi Pickaxe", desc: "3.4× faster, and breaks Sekkiseki", cost: { shard: 12, ironbar: 3 }, station: "bench", item: { item: "pick_reishi", n: 1 } },
    { id: "axe_reishi", cat: "tools", name: "Reishi Axe", desc: "Chops trees and wood 5× faster", cost: { shard: 10, ironbar: 2 }, station: "bench", item: { item: "axe_reishi", n: 1 } },
    { id: "shovel_reishi", cat: "tools", name: "Reishi Shovel", desc: "Digs dirt, sand and snow 5× faster", cost: { shard: 8, ironbar: 2 }, station: "bench", item: { item: "shovel_reishi", n: 1 } },
    { id: "pick_crystal", cat: "tools", name: "Crystal Pickaxe", desc: "The fastest pickaxe: 5× faster", cost: { crystal: 12, ironbar: 4 }, station: "shrine", item: { item: "pick_crystal", n: 1 } },
    { id: "bomb", cat: "tools", name: "Kido Bomb ×3", desc: "Throw it to blow up blocks and Hollows", cost: { coal: 2, shard: 1 }, station: "bench", item: { item: "bomb", n: 3 } },
    { id: "glass", cat: "blocks", name: "Glass ×2", desc: "A see-through block", cost: { sand: 2 }, station: "furnace", item: { item: "glass", n: 2 } },
    { id: "bamboo_planks", cat: "blocks", name: "Bamboo Planks ×4", desc: "Light planks split from bamboo", cost: { bamboo: 1 }, item: { item: "bamboo_planks", n: 4 } },
    { id: "moss_brick", cat: "blocks", name: "Mossy Bricks ×2", desc: "Old-looking bricks for ruins and shrines", cost: { brick: 2, vine: 1 }, station: "bench", item: { item: "moss_brick", n: 2 } },
    { id: "marble", cat: "blocks", name: "Marble ×2", desc: "Limestone fired until it turns white", cost: { limestone: 4 }, station: "furnace", item: { item: "marble", n: 2 } },
    { id: "deco_tile", cat: "blocks", name: "Decorative Tiles ×4", desc: "Glazed tiles for floors and walls", cost: { clay: 2, glass: 1 }, station: "furnace", item: { item: "deco_tile", n: 4 } },
    { id: "wood_panel", cat: "blocks", name: "Wooden Panels ×2", desc: "Framed panelling for Japanese rooms", cost: { planks: 2 }, station: "bench", item: { item: "wood_panel", n: 2 } },
    { id: "pillar", cat: "blocks", name: "Stone Pillar", desc: "A fluted column", cost: { stone: 3 }, station: "bench", item: { item: "pillar", n: 1 } },
    { id: "lattice", cat: "blocks", name: "Lattice Wall ×2", desc: "Crossed slats for screens and fences", cost: { planks: 1 }, station: "bench", item: { item: "lattice", n: 2 } },
    { id: "asphalt", cat: "blocks", name: "Asphalt ×4", desc: "Road surface for a town", cost: { gravel: 2, coal: 1 }, station: "furnace", item: { item: "asphalt", n: 4 } },
    { id: "paving", cat: "blocks", name: "Paving Slabs ×2", desc: "Slabs for streets and paths", cost: { stone: 2 }, station: "bench", item: { item: "paving", n: 2 } },
    { id: "window", cat: "blocks", name: "House Window ×2", desc: "A window that glows warm at night", cost: { glass: 1, planks: 1 }, station: "bench", item: { item: "window", n: 2 } },
    { id: "pillar_marble", cat: "blocks", name: "Marble Pillar", desc: "A white column", cost: { marble: 2 }, station: "bench", item: { item: "pillar", n: 2 } },
    { id: "stone_lantern", cat: "furniture", name: "Stone Lantern", desc: "A shrine lantern with a soft light", cost: { stone: 4, torch: 1 }, station: "bench", item: { item: "stone_lantern", n: 1 } },
    { id: "torii", cat: "furniture", name: "Torii Beams ×2", desc: "Red beams for shrine gates", cost: { planks: 2, flower: 1 }, station: "bench", item: { item: "torii", n: 2 } },
    { id: "pole", cat: "furniture", name: "Wooden Poles ×2", desc: "For street lamps and wires", cost: { wood: 1 }, station: "bench", item: { item: "pole", n: 2 } },
    { id: "streetlamp", cat: "furniture", name: "Street Lamp", desc: "Lights the street, brighter at night", cost: { ironbar: 1, glass: 1, torch: 1 }, station: "furnace", item: { item: "streetlamp", n: 1 } },
    { id: "mailbox", cat: "furniture", name: "Mailbox", desc: "A red postbox", cost: { ironbar: 1, flower: 1 }, station: "furnace", item: { item: "mailbox", n: 1 } },
    { id: "signpost", cat: "furniture", name: "Sign", desc: "A shop or street sign", cost: { planks: 2 }, station: "bench", item: { item: "signpost", n: 1 } },
    { id: "gravestone", cat: "furniture", name: "Gravestone", desc: "A stone for the dead", cost: { stone: 3 }, station: "bench", item: { item: "gravestone", n: 1 } },
    { id: "bone_block", cat: "blocks", name: "Hollow Bone Block", desc: "Bones fused into a block", cost: { bone: 4 }, station: "bench", item: { item: "bone_block", n: 1 } },
    { id: "bones_from_fossil", cat: "basics", name: "Bones ×3", desc: "Chip the bones out of a fossil", cost: { fossil: 1 }, item: { item: "bone", n: 3 } },
    { id: "shoji_reed", cat: "blocks", name: "Shoji ×2 (reeds)", desc: "Paper screens from riverside reeds", cost: { reed: 3, planks: 1 }, station: "bench", item: { item: "shoji", n: 2 } },
    { id: "ironbar_mineral", cat: "basics", name: "Iron Bar (from Spirit Mineral)", desc: "Smelt green-veined rock", cost: { mineral: 2 }, station: "furnace", item: { item: "ironbar", n: 1 } },
    { id: "condensed_stone", cat: "blocks", name: "Condensed Spiritual Stone ×2", desc: "Stone packed with reiatsu", cost: { stone: 4, shard: 2 }, station: "shrine", item: { item: "condensed_stone", n: 2 } },
    { id: "spirit_marble", cat: "blocks", name: "Spiritual Marble ×2", desc: "Marble threaded with light", cost: { marble: 2, reishi_crystal: 1 }, station: "shrine", item: { item: "spirit_marble", n: 2 } },
    { id: "quincy_crystal_arrows", cat: "arrows", races: ["quincy"], name: "Arrows ×20 (Quincy Crystal)", desc: "Ancient crystal shaped into arrowheads", cost: { quincy_crystal: 1, wood: 1 }, station: "bench", item: { item: "arrow", n: 20 } },
    { id: "breachshard_corrupt", cat: "gear", name: "Breach Shard (from Corrupted Reishi)", desc: "Purify corrupted reishi into a shard", cost: { corrupt_reishi: 3 }, station: "shrine", item: { item: "breachshard", n: 1 } },
    { id: "claybrick", cat: "blocks", name: "Red Brick ×4", desc: "A classic red building block", cost: { clay: 2 }, station: "furnace", item: { item: "claybrick", n: 4 } },
    { id: "rooftile", cat: "blocks", name: "Roof Tile ×4", desc: "Blue-grey Seireitei roofing", cost: { clay: 2, coal: 1 }, station: "furnace", item: { item: "rooftile", n: 4 } },
    { id: "sandbrick", cat: "blocks", name: "Sandstone Brick ×4", desc: "A warm desert building block", cost: { sandstone: 2 }, station: "bench", item: { item: "sandbrick", n: 4 } },
    { id: "snowbrick", cat: "blocks", name: "Snow Brick ×4", desc: "A bright building block", cost: { snow: 2 }, station: "bench", item: { item: "snowbrick", n: 4 } },
    { id: "icebrick", cat: "blocks", name: "Ice Brick ×4", desc: "A frosty building block", cost: { ice: 2 }, station: "bench", item: { item: "icebrick", n: 4 } },
    { id: "deepbrick", cat: "blocks", name: "Deepstone Brick ×4", desc: "A dark, heavy building block", cost: { deepstone: 2 }, station: "bench", item: { item: "deepbrick", n: 4 } },
    { id: "quartzblock", cat: "blocks", name: "Quartz Pillar ×2", desc: "A white fluted pillar", cost: { quartz: 1 }, station: "bench", item: { item: "quartzblock", n: 2 } },
    { id: "shoji", cat: "blocks", name: "Shoji Wall ×4", desc: "A light paper wall", cost: { planks: 1, wood: 1 }, station: "bench", item: { item: "shoji", n: 4 } },
    { id: "ironblock", cat: "blocks", name: "Iron Plating ×2", desc: "Riveted metal plating", cost: { ironbar: 1 }, station: "bench", item: { item: "ironblock", n: 2 } },
    { id: "shardblock", cat: "blocks", name: "Reishi Block", desc: "A softly glowing blue block", cost: { shard: 2 }, station: "bench", item: { item: "shardblock", n: 1 } },
    { id: "crystalblock", cat: "blocks", name: "Crystal Block", desc: "A softly glowing purple block", cost: { crystal: 2 }, station: "bench", item: { item: "crystalblock", n: 1 } },
    { id: "platform", cat: "blocks", name: "Wood Platform ×4", desc: "Jump up through it, hold S to drop down", cost: { planks: 1 }, station: "bench", item: { item: "platform", n: 4 } },
    { id: "fence", cat: "furniture", name: "Fence ×4", desc: "A decorative fence", cost: { planks: 1 }, station: "bench", item: { item: "fence", n: 4 } },
    { id: "door", cat: "furniture", name: "Wooden Door", desc: "Opens for you, keeps Hollows out", cost: { planks: 6 }, station: "bench", item: { item: "door", n: 1 } },
    { id: "shojidoor", cat: "furniture", name: "Shoji Door", desc: "A sliding paper door", cost: { planks: 3, wood: 2 }, station: "bench", item: { item: "shojidoor", n: 1 } },
    { id: "irondoor", cat: "furniture", name: "Iron Door", desc: "A heavy door that opens only for you", cost: { ironbar: 4 }, station: "bench", item: { item: "irondoor", n: 1 } },
    { id: "bed", cat: "furniture", name: "Futon", desc: "Place it to move your respawn point", cost: { planks: 6, snow: 4 }, station: "bench", item: { item: "bed", n: 1 } },
    { id: "bookshelf", cat: "furniture", name: "Bookshelf", desc: "Makes a room feel lived in", cost: { planks: 6 }, station: "bench", item: { item: "bookshelf", n: 1 } },
    { id: "paperlamp", cat: "furniture", name: "Paper Lantern ×2", desc: "A warm hanging light", cost: { planks: 1, torch: 1 }, station: "bench", item: { item: "paperlamp", n: 2 } },
    { id: "pick2", cat: "gear", name: "Digger's Gloves", desc: "Passive: every tool digs twice as fast", cost: { shard: 6, wood: 4 }, ability: "pick2" },
    { id: "candy", cat: "gear", name: "Soul Candy ×2", desc: "Eat to refill your reiatsu", cost: { shard: 3 }, item: { item: "candy", n: 2 } },
    { id: "elixir", cat: "gear", name: "Healing Elixir", desc: "Drink to restore 60 life", cost: { shard: 3, mask: 2 }, station: "shrine", item: { item: "elixir", n: 1 } },
    { id: "armor", cat: "gear", cats: { reaper: "reaper_gear", hollow: "hollow_gear", quincy: "quincy_gear" }, name: "Reinforced Shihakusho", names: { hollow: "Hierro", quincy: "Blut Vene" }, desc: "Passive: take 25% less damage", cost: { shard: 12, mask: 5 }, station: "shrine", ability: "armor" },
    { id: "charm", cat: "gear", name: "Soul Charm", desc: "Passive: pull items from far away, heal faster", cost: { shard: 20, crystal: 4 }, station: "shrine", ability: "charm" },
    { id: "haori", cat: "gear", cats: { reaper: "reaper_gear", hollow: "hollow_gear", quincy: "quincy_gear" }, name: "Captain's Haori", names: { hollow: "Bone Armour", quincy: "Sanrei Glove" }, desc: "Passive: take 45% less damage, faster reiatsu", cost: { crystal: 15, mask: 15 }, station: "shrine", requires: "armor", ability: "haori" },
    { id: "bait", cat: "realms", name: "Hollow Bait", desc: "Crush it above ground at night to draw out the Menos Grande", cost: { mask: 10, shard: 8 }, station: "shrine", needs: { quest: "rift" }, item: { item: "bait", n: 1 } },
    { id: "altar", cat: "realms", name: "Rift Altar", desc: "Place it: fuse boss fragments into a Garganta Key here", cost: { sigil: 1, sekki: 12, crystal: 8, mask: 6 }, station: "shrine", needs: { boss: "menos" }, item: { item: "altar", n: 1 } },
    { id: "gkey", cat: "realms", name: "Garganta Key", desc: `Fuses one fragment from each great Hollow of the Living World. Use it to travel to Hueco Mundo and back, as often as you like`, cost: Object.fromEntries(KEY_BOSSES.map((b) => [b.fragment, 1])) as Partial<Record<Item, number>>, station: "altar", needs: REALMS.hueco.needs ?? { boss: "fischer" }, item: { item: "gkey", n: 1 } },
    { id: "horn", cat: "realms", name: "Hollow King's Horn", desc: "Blow it in Hueco Mundo to challenge the Vasto Lorde", cost: { mask: 15, core: 2, moon: 8 }, station: "shrine", needs: { realm: "hueco" }, item: { item: "horn", n: 1 } },
    { id: "royal", cat: "gear", cats: { reaper: "reaper_gear", hollow: "hollow_gear", quincy: "quincy_gear" }, name: "Royal Guard Shihakusho", names: { hollow: "Vasto Lorde Carapace", quincy: "Schutzstaffel Mantle" }, desc: "Passive: take 65% less damage", cost: { thread: 3, seal: 1, crystal: 30 }, station: "shrine", requires: "haori", ability: "royal" },
    { id: "whitewall", cat: "blocks", name: "Seireitei Wall ×4", desc: "The white plaster blocks of the Seireitei", cost: { quartz: 1, stone: 1 }, station: "bench", item: { item: "whitewall", n: 4 } },
    { id: "edge4", cat: "zanpakuto", name: "Spirit King's Edge", desc: "Passive: +30% damage. Reforged with reishi thread and a court seal", cost: { seal: 1, thread: 2, moon: 12 }, station: "shrine", requires: "edge3", ability: "edge4" },
    { id: "byakurai", cat: "kido", races: RACES, names: { hollow: "Bala", quincy: "Heizen" }, cats: { reaper: "kido", hollow: "hollow_arts", quincy: "quincy_gear" }, name: "Hado #4: Byakurai", desc: "[X] Piercing lightning beam", cost: { shard: 8, stone: 10 }, station: "shrine", ability: "byakurai" },
    { id: "shakkaho", cat: "kido", races: RACES, names: { hollow: "Cero Cornea", quincy: "Gint: Volcore" }, cats: { reaper: "kido", hollow: "hollow_arts", quincy: "quincy_gear" }, name: "Hado #31: Shakkaho", desc: "[Z] Exploding ball of red fire", cost: { shard: 14, mask: 5 }, station: "shrine", ability: "shakkaho" },
    { id: "kaido", cat: "kido", races: ["reaper", "hollow"], names: { hollow: "Instant Regeneration" }, cats: { reaper: "kido", hollow: "hollow_arts" }, name: "Kaido", desc: "[H] Heal 40 health", cost: { shard: 12, mask: 4 }, station: "shrine", ability: "kaido" },
    { id: "shunpo", cat: "kido", races: RACES, names: { hollow: "Sonido", quincy: "Hirenkyaku" }, cats: { reaper: "kido", hollow: "hollow_arts", quincy: "quincy_gear" }, name: "Shunpo", desc: "[Tap Shift] Training in your race's own movement: your first mastery level at once", cost: { shard: 15, mask: 6 }, station: "shrine", ability: "shunpo" },
    { id: "rikujo", cat: "kido", races: ["reaper", "quincy"], names: { quincy: "Gritz" }, cats: { reaper: "kido", quincy: "quincy_gear" }, name: "Bakudo #61: Rikujokoro", desc: "[C] Six rods of light bind enemies near your cursor", cost: { crystal: 6, shard: 10 }, station: "shrine", ability: "rikujo" },
    { id: "edge1", cat: "zanpakuto", name: "Tempered Edge I", desc: "Passive: +15% damage", cost: { shard: 12, stone: 20 }, station: "shrine", requires: "shikai", ability: "edge1" },
    { id: "edge2", cat: "zanpakuto", name: "Tempered Edge II", desc: "Passive: another +15% damage", cost: { crystal: 8, mask: 8 }, station: "shrine", requires: "edge1", ability: "edge2" },
    { id: "edge3", cat: "zanpakuto", name: "Tempered Edge III", desc: "Passive: another +15% damage", cost: { crystal: 20, core: 2 }, station: "shrine", requires: "edge2", ability: "edge3" },
    { id: "wave", cat: "zanpakuto", name: z.technique, desc: "[Q] Your zanpakuto's signature technique", cost: { crystal: 10, mask: 10 }, station: "shrine", requires: "shikai", ability: "wave" },
    { id: "hollow", cat: "zanpakuto", name: "Hollowfication", desc: "[V] Mask on for 15s: ×1.6 damage, infinite reiatsu", cost: { mask: 30, core: 1 }, station: "shrine", requires: "shikai", ability: "hollow" },
    { id: "final", cat: "bankai", name: `Final ${z.technique}`, desc: "[F] A world-splitting blast. Costs 80 reiatsu", cost: { hogyoku: 1, crystal: 30 }, station: "shrine", requires: "bankai", ability: "final" },
    // ---- Hollow
    { id: "cero", cat: "hollow_arts", races: ["hollow"], name: "Cero", desc: "[Q] A blast of red spirit. In Resurrección it takes your own element and shape", cost: { mask: 8, shard: 6 }, station: "shrine", ability: "cero" },
    { id: "boneclaws", cat: "claws", races: ["hollow"], name: "Bone Claws", desc: "Upgrade: stronger claws that still feed you", cost: { claws: 1, mask: 12, stone: 20 }, station: "shrine", item: { item: "boneclaws", n: 1 } },
    { id: "adjuclaws", cat: "claws", races: ["hollow"], name: "Adjuchas Talons", desc: "Upgrade: wounds keep bleeding", cost: { boneclaws: 1, moon: 10, core: 2 }, station: "shrine", item: { item: "adjuclaws", n: 1 } },
    { id: "vastoclaws", cat: "claws", races: ["hollow"], name: "Vasto Lorde Talons", desc: "Upgrade: the finest claws there are", cost: { adjuclaws: 1, hogyoku: 1, crystal: 25, essence: 3 }, station: "shrine", item: { item: "vastoclaws", n: 1 } },
    // ---- Quincy
    { id: "ginrei", cat: "bows", races: ["quincy"], name: "Ginrei Kojaku", desc: "Upgrade: a stronger, faster spirit bow", cost: { kojaku: 1, shard: 15, ironbar: 4 }, station: "shrine", item: { item: "ginrei", n: 1 } },
    { id: "heilig", cat: "bows", races: ["quincy"], name: "Heilig Bogen", desc: "Upgrade: arrows pass through enemies", cost: { ginrei: 1, crystal: 18, core: 2 }, station: "shrine", item: { item: "heilig", n: 1 } },
    { id: "kingbow", cat: "bows", races: ["quincy"], name: "Bow of the Lichtreich", desc: "Upgrade: the finest bow there is", cost: { heilig: 1, hogyoku: 1, crystal: 25 }, station: "shrine", item: { item: "kingbow", n: 1 } },
    { id: "seele", cat: "bows", races: ["quincy"], name: "Seele Schneider", desc: "A reishi blade for close range. Hits restore reiatsu", cost: { shard: 20, ironbar: 6, crystal: 6 }, station: "shrine", item: { item: "seele", n: 1 } },
    { id: "arrow2", cat: "arrows", races: ["quincy"], name: "Arrow: Licht Zweig", desc: "[Y] to switch arrows. Three arrows in a fan", cost: { shard: 14, crystal: 4 }, station: "shrine", ability: "arrow2" },
    { id: "arrow3", cat: "arrows", races: ["quincy"], name: "Arrow: Durchbohren", desc: "[Y] to switch arrows. A heavy arrow that passes through everything", cost: { crystal: 12, core: 1 }, station: "shrine", requires: "arrow2", ability: "arrow3" },
    // ---- Soul Reaper gear
    { id: "zanjutsu", cat: "zanpakuto", races: ["reaper"], name: "Zanjutsu Scroll", desc: "Passive: +10% damage with your zanpakuto's swings. The first of the four arts", cost: { shard: 10, planks: 6, mask: 4 }, station: "shrine", requires: "shikai", ability: "zanjutsu" },
    { id: "badge", cat: "reaper_gear", races: ["reaper"], name: "Lieutenant's Badge", desc: "Passive: +15% maximum reiatsu. Worn on the arm, with the division's flower", cost: { ironbar: 4, crystal: 6, shard: 8, sakura_wood: 2 }, station: "shrine", ability: "badge" },
    { id: "tenshintai", cat: "bankai", races: ["reaper"], name: "Tenshintai", desc: "Passive: +15% damage while in Bankai. The doll that forces a spirit into the world", cost: { crystal: 18, core: 2, mask: 10 }, station: "shrine", requires: "bankai", ability: "tenshintai" },
    // ---- Hollow gear
    { id: "essence", cat: "res", races: ["hollow"], name: "Hollow Essence", desc: "Devour what is left of other Hollows. The material a Hollow evolves from", cost: { mask: 8, core: 1 }, station: "shrine", item: { item: "essence", n: 1 } },
    { id: "bonemask", cat: "masks", races: ["hollow"], name: "Bone Mask", desc: "Passive: +10% maximum life. A thicker mask over your face", cost: { mask: 20, stone: 15 }, station: "shrine", ability: "bonemask" },
    { id: "predator", cat: "masks", races: ["hollow"], name: "Predator's Mask", desc: "Passive: +10% damage with claws. Its jaw never closes", cost: { mask: 25, essence: 1, crystal: 6 }, station: "shrine", requires: "bonemask", ability: "predator" },
    { id: "resseal", cat: "res", races: ["hollow"], name: "Resurrección Seal", desc: "Passive: +15% damage while released. Sealed into your blade, waiting", cost: { essence: 2, crystal: 18, moon: 6 }, station: "shrine", requires: "res", ability: "resseal" },
    // ---- Quincy gear
    { id: "ginto", cat: "arrows", races: ["quincy"], name: "Gintō Tube ×2", desc: "Silver tubes of stored reishi: use one to refill your reiatsu", cost: { shard: 3, ironbar: 1 }, station: "bench", item: { item: "ginto", n: 2 } },
    { id: "cross", cat: "quincy_gear", races: ["quincy"], name: "Quincy Cross", desc: "Passive: +15% maximum reiatsu. The pentacle that gathers reishi", cost: { ironbar: 4, shard: 12, crystal: 4 }, station: "shrine", ability: "cross" },
    { id: "halo", cat: "voll", races: ["quincy"], name: "Vollständig Halo", desc: "Passive: +15% damage while in Vollständig", cost: { crystal: 18, core: 2, quartz: 10 }, station: "shrine", requires: "voll", ability: "halo" },
    { id: "ink", cat: "voll", races: ["quincy"], name: "Schrift Ink", desc: "Passive: +6% critical chance. Your letter, burned deeper", cost: { crystal: 12, seal: 1 }, station: "shrine", requires: "schrift", ability: "ink" },
    // ---- hybrids only
    { id: "blend", cat: "gear", hybrid: true, name: "Twin-Soul Sigil", desc: "Passive: every ability costs 20% less reiatsu. Only a soul with two natures can bind it", cost: { mask: 15, shard: 15, crystal: 10 }, station: "shrine", ability: "blend" },
    // ---- weapons anyone can make
    { id: "knife", cat: "weapons", name: "Iron Knife", desc: "Small and very quick", cost: { ironbar: 2, wood: 1 }, station: "bench", item: { item: "knife", n: 1 } },
    { id: "dagger", cat: "weapons", name: "Reishi Dagger", desc: "Upgrade of the knife: wounds bleed", cost: { knife: 1, ironbar: 3, shard: 6 }, station: "bench", item: { item: "dagger", n: 1 } },
    { id: "fangblade", cat: "weapons", name: "Arrancar Fang", desc: "Upgrade of the dagger, forged from Kyoru's Fang", cost: { dagger: 1, fang: 1, crystal: 10 }, station: "shrine", item: { item: "fangblade", n: 1 } },
    { id: "ironsword", cat: "weapons", name: "Iron Katana", desc: "A plain, honest sword", cost: { ironbar: 5, wood: 2 }, station: "bench", item: { item: "ironsword", n: 1 } },
    { id: "reishiblade", cat: "weapons", name: "Reishi Blade", desc: "Upgrade of the katana: hits slow the target", cost: { ironsword: 1, shard: 20, crystal: 4 }, station: "shrine", item: { item: "reishiblade", n: 1 } },
    { id: "boat", cat: "tools", name: "Wooden Boat", desc: "Launch it at the water's edge and sail the sea", cost: { planks: 20, wood: 4 }, station: "bench", item: { item: "boat", n: 1 } },
    { id: "tide_charm", cat: "gear", name: "Tide Charm", desc: "Carried: three more breath bubbles under water", cost: { pearl: 4, crystal: 2 }, station: "shrine", item: { item: "tide_charm", n: 1 } },
    { id: "shortbow", cat: "weapons", name: "Short Bow", desc: "Right click to aim, left click to shoot. Uses arrows", cost: { wood: 6, planks: 2 }, station: "bench", item: { item: "shortbow", n: 1 } },
    { id: "longbow", cat: "weapons", name: "Long Bow", desc: "Upgrade of the short bow", cost: { shortbow: 1, ironbar: 3, wood: 6 }, station: "bench", item: { item: "longbow", n: 1 } },
    { id: "arrow", cat: "weapons", name: "Arrows ×10", desc: "For wooden bows", cost: { wood: 1, stone: 1 }, item: { item: "arrow", n: 10 } },
    { id: "chest", cat: "furniture", name: "Wooden Chest", desc: "20 slots. Right click it to store items", cost: { planks: 8, ironbar: 1 }, station: "bench", item: { item: "chest", n: 1 } },
    { id: "chest2", cat: "furniture", name: "Reinforced Chest", desc: "30 slots. Oak bound in iron", cost: { chest: 1, planks: 10, ironbar: 4, coal: 2 }, station: "bench", item: { item: "chest2", n: 1 } },
    { id: "chest3", cat: "furniture", name: "Iron Chest", desc: "40 slots. Riveted iron plates", cost: { chest2: 1, ironbar: 10, ironblock: 4 }, station: "furnace", item: { item: "chest3", n: 1 } },
    { id: "chest4", cat: "furniture", name: "Advanced Chest", desc: "50 slots. Sealed with reishi", cost: { chest3: 1, shard: 20, crystal: 10, sekki: 4 }, station: "shrine", item: { item: "chest4", n: 1 } },
    { id: "chest5", cat: "furniture", name: "Legendary Chest", desc: "60 slots. Gold, moonstone and a sliver of the Hogyoku", cost: { chest4: 1, hogyoku: 1, moon: 12, crystal: 20 }, station: "shrine", needs: { realm: "hueco" }, item: { item: "chest5", n: 1 } },
    { id: "beacon", cat: "realms", name: "Arrancar Beacon", desc: "Light it at the scorched crater to call out Kyoru", cost: { mask: 10, shard: 15, core: 1 }, station: "shrine", needs: { boss: "menos" }, item: { item: "beacon", n: 1 } },
    { id: "respec", cat: "gear", name: "Kikanshinki", desc: "Use it to take back every spent attribute point", cost: { crystal: 20, core: 2 }, station: "shrine", item: { item: "respec", n: 1 } },
    { id: "ember_forge", cat: "gear", name: "Mastery Ember", desc: "Ancient knowledge (Blades and Arts): breach shards burned into mastery", cost: { breachshard: 8, crystal: 2 }, station: "shrine", item: { item: "ember", n: 1 }, know: "ember" },
    { id: "respec_shards", cat: "gear", name: "Kikanshinki (from shards)", desc: "Ancient knowledge (The Archers' Account): the old way to unmake a choice", cost: { breachshard: 12, core: 1 }, station: "shrine", item: { item: "respec", n: 1 }, know: "respec" },
    { id: "lurecharm", cat: "gear", name: "Angler's Charm", desc: "Passive: +8% critical chance. Made from Grand Fischer's lure", cost: { lure: 1, crystal: 10 }, station: "shrine", ability: "lurecharm" },
  ];
  // a recipe several races share is shown once, in the way of the race the character chose (or their other one)
  const order: Race[] = [c.pick, ...c.races.filter((q) => q !== c.pick)].filter((q) => c.races.includes(q));
  const allowed = (r: Recipe): Race[] => r.races ?? (CAT_RACE[r.cat] ? [CAT_RACE[r.cat]!] : RACES);
  const mine = (r: Recipe) => allowed(r).some((q) => c.races.includes(q)) && (!r.hybrid || c.races.length > 1);
  return all.filter(mine).map((r) => {
    const as = order.find((q) => allowed(r).includes(q) && (!r.cats || r.cats[q])) ?? order.find((q) => allowed(r).includes(q)) ?? c.pick;
    const name = as === "reaper" ? r.name : r.names?.[as] ?? r.name, cat = r.cats?.[as] ?? r.cat;
    return { ...r, name, cat };
  });
}

type Biome = "desert" | "forest" | "snow";
const biomeOf = (realm: Realm, tx: number): Biome => (realm === "hueco" ? "desert" : realm === "soul" ? "forest" : tx < WW * 0.27 ? "desert" : tx > WW * 0.73 ? "snow" : "forest");

export type Kind = "hollow" | "flyer" | "leaper" | "caster" | "menos" | "boss" | "adjuchas" | "brute" | "grande" | "kyoru" | "fischer" | "swordsman" | "fishbone" | "rift" | "spirit";
const KIND: Record<Kind, { w: number; h: number; hp: number; dmg: number }> = {
  hollow: { w: 22, h: 26, hp: 60, dmg: 16 }, flyer: { w: 22, h: 18, hp: 40, dmg: 12 }, leaper: { w: 28, h: 20, hp: 110, dmg: 22 },
  caster: { w: 18, h: 30, hp: 70, dmg: 12 }, menos: { w: 40, h: 110, hp: 600, dmg: 30 }, boss: { w: 30, h: 46, hp: 3200, dmg: 34 },
  adjuchas: { w: 36, h: 28, hp: 240, dmg: 28 }, brute: { w: 30, h: 40, hp: 300, dmg: 30 }, grande: { w: 110, h: 440, hp: 300, dmg: 8 }, kyoru: { w: 18, h: 56, hp: 350, dmg: 0 }, fischer: { w: 96, h: 64, hp: 700, dmg: 0 },
  swordsman: { w: 16, h: 34, hp: 90, dmg: 14 }, fishbone: { w: 34, h: 40, hp: 220, dmg: 22 }, rift: { w: 30, h: 30, hp: 120, dmg: 0 },
  spirit: { w: 12, h: 28, hp: 400, dmg: 0 },
};
const isBoss = (e: { kind: Kind }) => e.kind === "boss" || e.kind === "grande" || e.kind === "kyoru" || e.kind === "fischer";
/** A red column that falls from the sky after a warning on the ground. */
interface Hazard { x: number; gy: number; warn: number; fire: number; dmg: number; hit: boolean; c?: string; w?: number }
/** The player's Inner World while a trial runs: its own small arena (tiles, floor), the trial being taken and how
 *  far along, and the world left behind (restored on the way out). */
/** A private place this player steps into (their Inner World, a Spiritual Breach): its own small map, light and
 *  name, and the world left behind (restored on the way out). Nothing done in it touches the shared world. */
interface Pocket {
  w: number; tiles: Uint8Array; top: Int16Array; light: number; tint: [number, number, number]; label: string; mote: string;
  stash: { x: number; y: number; enemies: Enemy[]; projs: Proj[]; drops: Drop[]; hazards: Hazard[]; npcs: Npc[] };
}
interface Inner extends Pocket {
  def: TrialDef; race: Race; power: Power; theme: Theme; look: Look; tune: { pitch: number; rate: number };
  step: number; wave: number; t: number; hazT: number; doneT: number; won: boolean; saidHalf: boolean; hint: boolean;
}
/** A Spiritual Breach while this player is inside: its rooms and modifiers, and how far along. */
interface Dungeon extends Pocket {
  b: Breach; info: BreachInfo; rooms: Room[]; mods: ModId[]; t: number; puzzleT: number; trapT: number; corrT: number; done: boolean; startX: number;
}
const REALM_SEED: Record<Realm, number> = { living: 0, hueco: 7919, soul: 15401 };
function applyDiff(tiles: Uint8Array, d: number[]) { for (let i = 0; i + 1 < d.length; i += 2) { const idx = d[i] ?? -1; if (idx >= 0 && idx < tiles.length) tiles[idx] = d[i + 1] ?? 0; } }
/** A generated place: a house, ruin, cave room, sky island and so on. `y` is its floor row. */
export interface Site { id: string; kind: SiteKind; tag: string; x: number; y: number; w: number; nx: number; npc?: string; lore?: string; relic?: boolean; name?: string; portal?: number }
interface RealmMap { tiles: Uint8Array; walls: Uint8Array; seen: Uint8Array; orig: Uint8Array; top: Int16Array; skyFloor: Int16Array; spawn: { x: number; y: number }; bedSet: boolean }
export interface Npc { id: string; def: NpcDef; x: number; y: number; face: number }
export interface TrialSnap { inside: boolean; form: FormId; formName: string; title: string; place: string; race: Race; step: number; wave: number; waves: number; left: number; hazard: string; mastery: boolean; won: boolean; tries: number;
  spirit: { name: string; hp: number; max: number; guard: boolean; post: number } | null }
export interface Dialog { kind: "talk" | "lore" | "travel" | "chest"; id: string }
type Put = (x: number, y: number, t: number) => void;

const WAVE: Record<Element, { n: number; spread: number; r: number; speed: number; life: number; explode: number; home: boolean }> = {
  fire: { n: 1, spread: 0, r: 16, speed: 480, life: 1.1, explode: 70, home: false },
  ice: { n: 1, spread: 0, r: 15, speed: 520, life: 1.1, explode: 0, home: false },
  lightning: { n: 3, spread: 0.1, r: 8, speed: 950, life: 0.6, explode: 0, home: false },
  wind: { n: 3, spread: 0.26, r: 11, speed: 560, life: 0.9, explode: 0, home: false },
  water: { n: 1, spread: 0, r: 20, speed: 400, life: 1.3, explode: 0, home: false },
  dark: { n: 1, spread: 0, r: 20, speed: 580, life: 1.1, explode: 0, home: false },
  light: { n: 7, spread: 0.3, r: 5, speed: 420, life: 1.6, explode: 0, home: true },
  poison: { n: 1, spread: 0, r: 13, speed: 460, life: 1.1, explode: 64, home: false },
  earth: { n: 1, spread: 0, r: 18, speed: 430, life: 1.1, explode: 52, home: false },
  blood: { n: 2, spread: 0.16, r: 13, speed: 540, life: 1.1, explode: 0, home: false },
};

interface Body { x: number; y: number; vx: number; vy: number; w: number; h: number; ground: boolean }
/** On a guest in the host's realm: the world changes it asks the host to make. The host checks each one. */
export interface NetHooks {
  dig(x: number, y: number, t: number): void;
  place(x: number, y: number, item: Item): void;
  /** Builder's Hammer: put a background wall up, or take a placed one down. */
  wall(x: number, y: number, item: Item): void;
  unwall(x: number, y: number): void;
  chestOpen(key: string): void;
  chestPut(key: string, item: Item, n: number, cell?: number): void;
  chestTake(key: string, item: Item, n: number, cell?: number): void;
  chestName(key: string, name: string): void;
  /** A Corrupted Shrine this player cleared: ask the host to move it on. */
  shrine(slot: number, gen: number): void;
  /** A scattered breach this player cleared: ask the host to close it and open another. */
  breachFall(key: string, gen: number): void;
  /** A room of a Corrupted Shrine this player won: shared with everyone. */
  shrineRoom(id: string, room: number): void;
  /** This player fell: their belongings go into a crate where they lay (or back on the ground if it cannot be made). */
  crate(x: number, y: number, items: [Item, number][]): void;
  summon(boss: BossId, item: Item | null, at: { x: number; y: number } | null, ch?: number): void;
}
/** What the host answers about a change a guest asked for. */
export interface HostResult { ok: boolean; why?: string; drops?: [Item, number][]; heart?: boolean; chest?: Chest }
/** Another player in a shared world, as last heard from. */
export interface Remote { id: string; name: string; realm: Realm; x: number; y: number; w: number; h: number; tx: number; ty: number; face: number; look: Look; hp: number; maxHp: number; level: number; race: string; held: Slot | null; form: string; swing: number; moving: boolean; seen: number;
  /** Shared worlds: wearing a Hollow mask, standing on ground, host of the world, lagging or reconnecting, ms round trip. */
  mask?: boolean; ground?: boolean; host?: boolean; status?: "ok" | "lag" | "away"; ping?: number; anim?: number; vx?: number; vy?: number;
  /** Drawing a bow: how far (0..1), and the aim angle, so everyone sees the draw. */
  bc?: number; aa?: number;
  /** Away in their own Inner World. */
  tr?: boolean;
  /** Sailing a boat. */ bt?: boolean;
  /** Asleep on a futon. */ zz?: boolean;
  /** An action they started (attack, cast, dash, hurt, block), played here for `dur` seconds from `at` (ms). */
  act?: { mode: Pose["mode"]; at: number; dur: number };
  /** When their life reached 0 (ms), for the falling-down animation. */
  downAt?: number }
/** A visible effect one player made, replayed (look only, no damage) on everyone else's screen. */
export type Fx =
  | { k: "s"; x: number; y: number; vx: number; vy: number; r: number; c: string; sh: Proj["shape"]; l: number; pi: boolean; ex: number; b: boolean; tall?: number | undefined; g?: number | undefined }
  | { k: "b"; x: number; y: number; n: number; c: string; sp: number; l: number; s: number; g: number }
  | { k: "x"; x: number; y: number; c: string }
  | { k: "f"; kind: TreeKind; h: number; x: number; y: number; dir: number; cr: boolean }
  | { k: "c"; x: number; y: number; dir: number }
  | { k: "p"; m: "attack" | "ranged" | "dash" | "hurt" | "block"; d: number }
  | { k: "v"; x: number; y: number; t: string; s: VoiceStyle }
  | { k: "m"; s: MoveStyle; x: number; y: number; x2: number; y2: number; c: string };
type Target = { x: number; y: number; w: number; h: number } & ({ id: string; realm: Realm } | object);
interface Enemy extends Body { kind: Kind; hp: number; max: number; cd: number; hurt: number; dot: number; slow: number; bind: number; t: number; state: number; st: number; face: number; aggro: boolean; lost: number; look: number; wdir: number; wt: number; boss?: BossId; aim?: number; ph?: number; tick?: number; id?: number; n?: number; ld?: number;
  /** Boss bookkeeping: low-health line said, a dash that ends behind or in a combo, who phase 2 hunts and for how long. */
  low?: boolean; behind?: boolean; combo?: boolean; tgt?: number; tgtT?: number; st2?: number;
  /** Posture (separate from life): when it runs out the foe is broken for a moment; brkCd keeps it from breaking
   *  again straight away. Armour soaks damage until heavy blows break it open (armOpen). air: launched, juggled. */
  post?: number; postMax?: number; brk?: number; brkCd?: number; lastHit?: number; arm?: number; armMax?: number; armOpen?: number; air?: number;
  /** Part of an awakening trial: gives nothing when it falls, never leaves the Inner World. */
  trial?: boolean;
  /** An elite variant, and its own clock (shots, auras). */ el?: EliteId; elT?: number;
  /** In a Spiritual Breach: the room it guards (its fall opens the way on). */ room?: number;
  /** How much harder it hits than its kind usually does (breach foes keep pace with the player). */ pw?: number;
  /** A Quincy's mark on it (seconds left). */ mark?: number;
  /** A boss rematch: the challenge modifiers (bit mask, challenges.ts), its clock. */ ch?: number; chT?: number }
interface Proj { ab?: string; charged?: boolean; ghost?: boolean; struck?: Set<string>; x: number; y: number; vx: number; vy: number; life: number; dmg: number; friendly: boolean; color: string; r: number; pierce: boolean; hit: Set<Enemy>; explode: number; home: boolean; shape: "wave" | "orb" | "beam" | "slash" | "arrow"; elemental: boolean; bomb: boolean; tall?: number; thru?: boolean; wt?: WType; grav?: number }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; s: number; g: number }
interface Drop { x: number; y: number; vy: number; item: Item; n: number; wait?: number }
/** A standing tree: its kind, trunk height, top and lowest trunk block, and whether it still has its crown. */
interface TreeRef { kind: TreeKind; h: number; top: number; base: number; crown: boolean }
interface FloatText { x: number; y: number; life: number; text: string; color: string }
interface Player extends Body { block?: boolean; face: number; hp: number; rei: number; inv: number; swing: number; swingDur: number; swingA: number; swingDir: number; swingHit: Set<Enemy>; dash: number; combo: number; comboT: number; jumps: number; anim: number; stam: number; stamT: number; aim: boolean; charge: number }

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerpC = (a: number[], b: number[], t: number) => a.map((v, i) => v + ((b[i] ?? 0) - v) * t);
const rgb = (a: number[]) => `rgb(${a.map((v) => Math.round(v)).join(",")})`;
const h1 = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u; };

class Sfx {
  ac: AudioContext | null = null;
  muted = false;
  last: Record<string, number> = {};
  tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number) {
    try {
      if (!this.ac) this.ac = new AudioContext();
      const ac = this.ac, t = ac.currentTime;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur);
    } catch { /* audio unavailable */ }
  }
  play(name: string) {
    if (this.muted) return;
    const now = performance.now();
    if (now - (this.last[name] ?? 0) < 45) return;
    this.last[name] = now;
    if (name === "swing") this.tone("triangle", 520, 180, 0.12, 0.05);
    else if (name === "hit") this.tone("square", 220, 70, 0.09, 0.05);
    else if (name === "mine") this.tone("square", 150, 90, 0.05, 0.025);
    else if (name === "break") this.tone("triangle", 300, 110, 0.08, 0.05);
    else if (name === "dig_soft") this.tone("sine", 180, 90, 0.08, 0.05);
    else if (name === "thunder") { this.tone("sawtooth", 70, 30, 1.6, 0.12); this.tone("square", 110, 40, 0.9, 0.06); }
    else if (name === "dig_stone") { this.tone("square", 260, 120, 0.06, 0.04); this.tone("triangle", 520, 300, 0.04, 0.02); }
    else if (name === "dig_wood") this.tone("triangle", 340, 200, 0.07, 0.05);
    else if (name === "dig_glass") { this.tone("sine", 1400, 2200, 0.12, 0.035); this.tone("sine", 2100, 1600, 0.1, 0.02); }
    else if (name === "dig_metal") this.tone("square", 900, 700, 0.1, 0.03);
    else if (name === "dig_bone") this.tone("triangle", 420, 160, 0.06, 0.05);
    else if (name === "pick") this.tone("sine", 700, 1200, 0.08, 0.04);
    else if (name === "hurt") this.tone("sawtooth", 200, 60, 0.2, 0.06);
    else if (name === "wave") this.tone("sawtooth", 300, 900, 0.25, 0.045);
    else if (name === "boom") this.tone("sawtooth", 120, 30, 0.35, 0.08);
    else if (name === "big") this.tone("sawtooth", 70, 620, 0.8, 0.07);
    else if (name === "heal") this.tone("sine", 500, 1000, 0.3, 0.05);
    else if (name === "jump") this.tone("sine", 300, 480, 0.08, 0.02);
    else if (name === "cero") this.tone("sawtooth", 900, 90, 0.5, 0.05);
    else if (name === "kill") this.tone("square", 400, 40, 0.25, 0.05);
    else if (name === "talk") this.tone("sine", 520, 660, 0.09, 0.035);
    else if (name === "quest") { this.tone("triangle", 523, 523, 0.12, 0.05); setTimeout(() => this.tone("triangle", 784, 784, 0.25, 0.05), 110); }
    else if (name === "portal") this.tone("sine", 90, 900, 1.1, 0.06);
    else if (name === "discover") { this.tone("sine", 660, 660, 0.15, 0.04); setTimeout(() => this.tone("sine", 990, 990, 0.4, 0.04), 140); }
  }
}

export interface KnowSnap { collections: { id: string; name: string; cats: string[]; have: number; need: number; done: boolean; unlock: string }[]; cats: Record<string, number>; inscriptions: string[]; research: string[]; recipes: string[]; titles: string[] }
export interface ChallengeSnap { party: number; bosses: { id: BossId; name: string; beaten: boolean; wins: number; best: number; why: string | null; trail: string }[]; mods: { id: ChalId; name: string; desc: string }[]; trails: { id: string; name: string; color: string }[]; trail: string; canStart: boolean }
export interface SlotSnap { key: string; id: string; name: string; real: string; open: boolean; level: number }
export interface LoadoutSnap { name: string; active: number; names: string[]; slots: SlotSnap[]; choices: { id: string; name: string; has: boolean }[] }
export interface AbilSnap { id: string; name: string; lvl: number; xp: number; next: number; perk: string; nextPerk: string; has: boolean }
export interface BreachSnap { /** Stars (1 Medium, 2 Hard, 3 Nightmare), 0 for an unnamed breach. */ stars: number; diff: string; name: string; room: number; rooms: number; here: string; mods: string[]; foes: number; puzzle: number; done: boolean; secret: boolean }
export interface Snapshot {
  /** The ability loadout in use and the saved ones; mastery of each ability; a race combination under way. */
  loadout: LoadoutSnap; abil: AbilSnap[]; knowledge: KnowSnap; challenge: ChallengeSnap; combo: { name: string; step: number; next: string; t: number } | null; combos: { name: string; steps: string[]; done: number }[];
  /** The weather here now. */ weather: { kind: string; name: string };
  /** The real season in the Living World ("" elsewhere). */ season: string;
  /** Fallen and waiting to choose (respawn or main menu), and where they would come back. */ dead: { bed: boolean } | null;
  /** Asleep on a futon: how many others are still awake (the night passes when none are). */ sleep: { awake: number } | null;
  /** A rare world event touching this place today. */ event: { name: string; text: string } | null;
  /** What the land's remnants have told this player. */ discoveries: string[];
  /** Spiritual sensing: on now, cooldown left, its cost. */ sense: { on: boolean; cd: number; cost: number };
  /** Inside a Spiritual Breach: where, and what is left. */ breach: BreachSnap | null;
  hp: number; maxHp: number; rei: number; maxRei: number;
  inv: Record<Item, number>; sel: number; unlocked: AbilityId[];
  cds: Record<string, number>; bankai: boolean; hollow: number;
  time: string; night: boolean; nearShrine: boolean; near: Record<Station, boolean>; depth: number; log: string[];
  day: number; place: string; invasion: boolean; muted: boolean;
  /** The boss in this realm, for the health bar: its recent hits (newest last, by id) drive the damage numbers. */
  boss: { id: number; hp: number; max: number; name: string; title: string; ph: number; hits: { id: number; dmg: number; crit: boolean }[]; mods: string[] } | null;
  hotbar: (Slot | null)[]; pickups: { item: Item; n: number }[];
  realm: Realm; story: StoryState; dialog: Dialog | null; prompt: string; note: { title: string; sub: string } | null;
  /** Tiles from the player to each person here and to the nearest place of each kind: [east, down]. */
  where: Record<string, [number, number]>;
  /** While a portal is open: why each realm cannot be entered, or null when the way is clear. */
  travel: Record<Realm, string | null> | null;
  level: number; xp: number; xpNeed: number; points: number; attrs: Record<Attr, number>; skills: string[]; skillPoints: number; mastery: Partial<Record<WType, number>>;
  stam: number; maxStam: number; char: Character; revealed: boolean;
  /** An awakening trial: one waiting (the voice calls), or the one being taken in the Inner World. */
  trial: TrialSnap | null;
  /** Race movement for the weapon in hand: name, mastery level, progress to the next, bursts left in the chain, cooldown. */
  move: { style: MoveStyle; name: string; lvl: number; xp: number; next: number; left: number; chains: number; cd: number; perk: string; nextPerk: string };
  /** A counter is ready. */
  counter: boolean;
  /** Each race's power as the player may see it: nameless until it is revealed. */
  powers: { race: Race; name: string; wielder: string; technique: string; element: Element; second: string }[];
  forms: { id: string; race: Race; name: string; level: number; unlocked: boolean; blurb: string }[];
  form: string; aiming: boolean; charge: number; arrow: number; arrows: number[];
  reading: { title: string; text: string; id: string; cat: string; sealed: string } | null;
  tablets: Tablet[]; tabletCount: number;
  chest: { key: string; name: string; cells: Cell<Item>[]; tier: number } | null;
  /** The pack, cell by cell (the first ten are the hotbar), and the stack held on the cursor. */
  pack: Cell<Slot>[]; hand: Cell<Slot>;
  /** The block in the Builder's Hammer's slot. */
  hammer: Cell<Slot>;
  party: { name: string; level: number; race: string; host: boolean }[];
  cine: boolean;
}

export class Game {
  tiles: Uint8Array = new Uint8Array(WW * WH);
  walls: Uint8Array = new Uint8Array(WW * WH);
  seen: Uint8Array = new Uint8Array(WW * WH);
  top: Int16Array = new Int16Array(WW);
  z: Zanpakuto;
  p: Player;
  spawn = { x: 0, y: 0 };
  /** The pack: PACK cells, the first HOTBAR of them the hotbar. Every count in the game comes from here. */
  bag = new Bag<Slot>(packOf([["sword", 1], ["pick", 1], ["torch", 10]]), stackMax);
  /** The stack held on the cursor while the inventory is open (it still counts as carried). */
  hand: Cell<Slot> = null;
  /** Item totals, read and written like plain numbers: `inv.stone -= 1` takes one stone out of the pack. */
  inv: Record<Item, number> = this.invView();
  warm = false;
  bedSet = false;
  sel = 0;
  unlocked = new Set<AbilityId>();
  cds: Record<string, number> = {};
  bankai = false;
  hollow = 0;
  maxHp = 100;
  day = 1;
  invasion = false;
  enemies: Enemy[] = [];
  projs: Proj[] = [];
  parts: Particle[] = [];
  drops: Drop[] = [];
  texts: FloatText[] = [];
  log: string[] = [];
  time = 0.3;
  keys = new Set<string>();
  mouse: { x: number; y: number; down: boolean; right?: boolean } = { x: 0, y: 0, down: false };
  prevDown = false;
  mine = { x: -1, y: -1, p: 0 };
  cam = { x: -1, y: -1 };
  shake = 0;
  hitstop = 0;
  flash = 0;
  spawnT = 0;
  r: () => number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  vw = 0; vh = 0; zoom = 2;
  paused = false;
  light: HTMLCanvasElement | null = null;
  private lightGrid = new Float32Array(0);
  /** Light from every source spread block by block: it fades with distance and fades much faster through solid
   *  blocks, so it fills a cave but does not shine through rock. Two sweeps each way over the screen (plus a
   *  margin, so lights just off screen still reach in). Values are "blocks of reach left". */
  spreadLight(lights: number[][], x0: number, x1: number, y0: number, y1: number, now: number): Float32Array {
    const M = LIGHT_MARGIN, gw = x1 - x0 + 1 + M * 2, gh = y1 - y0 + 1 + M * 2, n = gw * gh;
    if (this.lightGrid.length < n) this.lightGrid = new Float32Array(n);
    const L = this.lightGrid; L.fill(0, 0, n);
    for (const li of lights) {
      const lx = Math.floor(li[0] ?? 0) - x0 + M, ly = Math.floor(li[1] ?? 0) - y0 + M;
      if (lx < 0 || ly < 0 || lx >= gw || ly >= gh) continue;
      const flick = (li[4] ?? 0) ? 0.93 + 0.07 * Math.sin(now * 9 + lx * 1.7) : 1, v = (li[2] ?? 0) * (li[3] ?? 1) * flick, i = ly * gw + lx;
      if (v > (L[i] ?? 0)) L[i] = v;
    }
    const cost = (gx: number, gy: number) => (SOLID.has(this.get(gx + x0 - M, gy + y0 - M)) ? 3 : 1);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { // from the top left
        const i = y * gw + x, c = cost(x, y);
        let v = L[i] ?? 0;
        if (x > 0) v = Math.max(v, (L[i - 1] ?? 0) - c);
        if (y > 0) v = Math.max(v, (L[i - gw] ?? 0) - c);
        if (x > 0 && y > 0) v = Math.max(v, (L[i - gw - 1] ?? 0) - c * 1.41);
        if (x < gw - 1 && y > 0) v = Math.max(v, (L[i - gw + 1] ?? 0) - c * 1.41);
        L[i] = v;
      }
      for (let y = gh - 1; y >= 0; y--) for (let x = gw - 1; x >= 0; x--) { // and back from the bottom right
        const i = y * gw + x, c = cost(x, y);
        let v = L[i] ?? 0;
        if (x < gw - 1) v = Math.max(v, (L[i + 1] ?? 0) - c);
        if (y < gh - 1) v = Math.max(v, (L[i + gw] ?? 0) - c);
        if (x < gw - 1 && y < gh - 1) v = Math.max(v, (L[i + gw + 1] ?? 0) - c * 1.41);
        if (x > 0 && y < gh - 1) v = Math.max(v, (L[i + gw - 1] ?? 0) - c * 1.41);
        L[i] = v;
      }
    }
    return L;
  }
  /** The light the held item gives (a torch, a lantern), if any. */
  heldLight(): { reach: number; color: string } | null { return heldLightOf(this.hotbar[this.sel]); }
  /** Where the player's hand is, in world pixels. */
  /** Where the player's holding hand was last drawn (lights follow it). */
  lastHand: { x: number; y: number } | null = null;
  handPos() { const p = this.p; return this.lastHand ?? { x: p.x + 6 + p.face * 9, y: p.y + 19 }; }
  glows = new Map<string, HTMLCanvasElement>();
  stars: number[][] = [];
  look: Look;
  recs: Recipe[] = [];
  told = new Set<string>();
  craftT = 0;
  ghosts: { x: number; y: number; face: number; life: number; color?: string }[] = [];
  /** The character's long-term progress in mastery, trials, loadouts, knowledge and challenges (saved with them). */
  prog: Prog = newProg();
  /** Race movement: bursts in the current chain, the time left to chain the next, the colour of the trail. */
  moveChain = { n: 0, t: 0 }; private moveStrikeT = 0; private lastMoveT = -9; private dashColor = "";
  /** Hirenkyaku glide: time left and direction. */
  hirenT = 0; private hirenDir = { x: 0, y: 0 };
  /** Hirenkyaku's rails of light (this player's and others'), fading: drawn in render, aged in update. */
  rails: { x1: number; y1: number; x2: number; y2: number; life: number; col: string }[] = [];
  /** A counter is ready (after a parry, a dodge behind a foe, or a broken posture). */
  counterT = 0;
  /** When the guard went up (for the parry), and a guard broken by a heavy blow. */
  private blockAt = -9; private wasBlock = false; guardBrokenT = 0;
  private airDodge = true; private airHits = 0; private dodgeT = 0;
  /** This swing: a dash strike, a launcher, a counter. */
  private swingMods = { dash: false, launch: false };
  sfx = new Sfx();
  dayL = 1;

  char: Character;
  rpg: Rpg = newRpg();
  st: Stats;
  known = false;
  formId = "bankai";
  morph: { t: number; race: Race } | null = null;
  hazards: Hazard[] = [];
  /** A boss cinematic: the camera closes in on (x, y), the fight holds still and a title shows. Kinds: Kyoru's
   *  entrance, the girl becoming Grand Fischer, and Grand Fischer pulling off his mask. */
  cine: { x: number; y: number; t: number; dur: number; kind: "kyoru" | "girl" | "mask" | "awaken"; title: string } | null = null;
  tablets: Record<string, Tablet> = {};
  tabCtx = new Map<string, TabletSlot>();
  chests: Record<string, Chest> = {};
  arrow = 0;
  swapT = 0;
  lastRace: Race | null = null;
  /** How many players share this world: bosses grow with the party. */
  party = 1;
  /** True while this game is part of a shared (multiplayer) world: it never pauses for menus or talk. */
  shared = false;
  /** Shared world, guest side: the world itself (blocks, chests, bosses) changes only on the host for now. */
  readOnly = false;
  /** Animation: a squash after landing and a stretch after taking off (seconds left). */
  landT = 0; jumpT = 0;
  /** Shared world, host side: enemies also hunt the guests in this realm (on while any are here). */
  coop = false;
  /** Guest in the host's realm: world changes go to the host through these. */
  net: NetHooks | null = null;
  /** Blocks a guest has asked the host to change and not heard back about, so they are not asked twice. */
  asked = new Set<string>();
  /** Why this guest cannot change the world, shown when they try. */
  readOnlyWhy = "You can change the world while you are in the same realm as the host, and the host is online.";
  noteReadOnly() { if ((this.cds["ro"] ?? 0) <= 0) { this.cds["ro"] = 3; this.say(this.readOnlyWhy); } }
  eid = 0;
  constructor(canvas: HTMLCanvasElement, z: Zanpakuto, seed: number, save?: SaveData, look?: Look, char?: Character) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    this.ctx = ctx;
    this.z = z;
    this.char = save?.char ?? char ?? legacyCharacter(z.wielder);
    this.st = statsOf(this.rpg, this.char);
    this.r = rng(seed);
    this.seed = seed;
    this.generate();
    this.gen = save ? save.gen ?? 1 : GEN;
    if (!save) { this.biomeFront = { living: [0, 0] }; this.seaFront = [0, 0]; } // a new world: all the land past the map has the new biomes and the deep sea
    this.reshape("living");
    this.legacy = !!save && save.v === 1;
    this.sites.living = this.plan("living");
    this.stamp("living", !this.legacy);
    this.orig = this.tiles.slice();
    this.endless = true;
    if (typeof document !== "undefined") preloadSheets(); // the bosses' frames from the owner's sheets
    const sr = rng(seed + 7);
    for (let i = 0; i < 110; i++) this.stars.push([sr(), sr() * 0.7, sr() < 0.15 ? 2 : 1, sr() * 6]);
    this.look = look ?? defaultLook(z.wielder);
    this.recs = recipes(z, this.char);
    this.p = { x: this.spawn.x, y: this.spawn.y, vx: 0, vy: 0, w: 12, h: 28, ground: false, face: 1, hp: 100, rei: 100, inv: 0, swing: 0, swingDur: 0.25, swingA: 0, swingDir: 1, swingHit: new Set(), dash: 0, combo: 0, comboT: 0, jumps: 1, anim: 0, stam: 100, stamT: 0, aim: false, charge: 0 };
    if (!save) { // a new character starts with their race's own weapon
      const own = this.char.races.map((q): "sword" | "claws" | "kojaku" => (q === "reaper" ? "sword" : q === "hollow" ? "claws" : "kojaku"));
      this.bag = new Bag<Slot>(packOf([[own[0] ?? "sword", 1], ["pick", 1], ["torch", 10], ...own.slice(1).map((w): [Slot, number] => [w, 1])]), stackMax);
      this.say(`You are ${kindName(this.char)}. Your power is still asleep: its name comes to you at level ${REVEAL_LEVEL}.`);
    }
    if (save) this.load(save);
    this.restat();
    this.inscribe();
    this.npcs = this.people();
  }
  biome(tx: number) { if (tx >= 0 && tx < WW) return biomeOf(this.realm, tx); const lb = this.lbiome(tx); return lb ? OLD_KIND[lb] : outerBiome(this.seed, this.realm, tx, WW); }
  // ---------- the Living World's biomes (biomes.ts, livingchunk.ts) ----------
  /** Chunks of each realm made the old way ([west, east]); past them the land has the new biomes. New worlds: none. */
  biomeFront: Partial<Record<Realm, [number, number]>> = {};
  seaFront: [number, number] = [0, 0];
  /** The deep sea and its wrecks, in chunks no one had seen before it came. */
  deepSea(ci: number) { const f = this.seaFront; return ci < f[0] || ci > f[1]; }
  newBiomes(realm: Realm, ci: number) { const f = this.biomeFront[realm]; return realm === "living" && !!f && (ci < f[0] || ci > f[1]); }
  /** How fully the new land applies at x: it eases in over 48 blocks from land made the old way, so there is no cliff. */
  biomeFade(x: number) {
    const f = this.biomeFront.living;
    if (!f || (f[0] === 0 && f[1] === 0)) return 1;
    const d = x < 0 ? chunkStart(f[0], WW) - x : x - chunkStart(f[1] + 1, WW) + 1;
    const k = Math.max(0, Math.min(1, d / 48));
    return k * k * (3 - 2 * k);
  }
  /** The new biome at column x, or null (the original map, other realms, land made the old way). */
  lbiome(x: number): LBiome | null {
    if (this.realm !== "living" || (x >= 0 && x < WW) || !this.newBiomes("living", chunkIndex(x, WW)) || this.biomeFade(x) < 0.35) return null;
    return biomeAt(this.seed, x);
  }
  /** An older world: every chunk explored or changed so far keeps the old land, with a chunk to spare each side. */
  private frontOf(s: SaveData): [number, number] {
    let w = -1, e = 1;
    const note = (x: number) => { if (x < 0) w = Math.min(w, chunkIndex(x, WW)); else if (x >= WW) e = Math.max(e, chunkIndex(x, WW)); };
    const ex = s.explored?.living ?? [];
    for (let i = 0; i + 1 < ex.length; i += 2) { const cx = ex[i] ?? 0; note(cx * MAP_CW); note(cx * MAP_CW + MAP_CW - 1); }
    for (const k of Object.keys(s.chunks?.living ?? {})) { const ci = Number(k); if (Number.isFinite(ci)) { if (ci < 0) w = Math.min(w, ci); else e = Math.max(e, ci); } }
    note(s.x / TS);
    return [w - 1, e + 1];
  }

  destroy() { void this.sfx.ac?.close().catch(() => undefined); }
  say(s: string) { this.log.unshift(s); if (this.log.length > 5) this.log.pop(); }
  maxRei() { return Math.round((this.st.rei + 100 + (this.unlocked.has("bankai") ? 50 : 0) + (this.unlocked.has("final") ? 50 : 0)) * (this.unlocked.has("badge") || this.unlocked.has("cross") ? 1.15 : 1)); }

  get(x: number, y: number) {
    if (y < 0 || y >= WH) return SEKKI;
    const inn = this.pocket;
    if (inn) return x < 0 || x >= inn.w ? SEKKI : inn.tiles[y * inn.w + x] ?? AIR; // a private place has its own ground
    if (x < 0 || x >= WW) { if (!this.endless) return SEKKI; const c = this.chunkAt(x); return c.tiles[y * CW + (x - c.x0)] ?? AIR; }
    return this.tiles[y * WW + x] ?? AIR;
  }
  // ---------- the endless world: land past the map's edges, in chunks (chunks.ts) ----------
  /** On once the original map is built: from then on, the land goes on past its edges. */
  endless = false;
  chunks = new Map<string, Chunk>();
  /** Changes to chunks not in memory (or from the save), by realm and chunk: [index, tile, ...] against the generated chunk. */
  chunkDiffs: Partial<Record<Realm, Record<string, number[]>>> = {};
  inCore(x: number) { return x >= 0 && x < WW; }
  /** The chunk holding column x of this realm (made, with its saved changes, on first need). */
  private hot: [Chunk | null, Chunk | null] = [null, null];
  private hotRealm: Realm = "living";
  chunkAt(x: number, realm: Realm = this.realm): Chunk {
    // the two chunks used last (west and east of the map) answer at once: get() is called thousands of times a frame
    if (realm === this.hotRealm) { const h = this.hot[x < 0 ? 0 : 1]; if (h && x >= h.x0 && x < h.x0 + CW) { h.used = this.clock; return h; } }
    const c = this.chunkFor(x, realm);
    if (realm !== this.hotRealm) { this.hot = [null, null]; this.hotRealm = realm; }
    this.hot[x < 0 ? 0 : 1] = c;
    return c;
  }
  private chunkFor(x: number, realm: Realm): Chunk {
    const ci = chunkIndex(x, WW), key = `${realm}:${ci}`;
    let c = this.chunks.get(key);
    if (!c) {
      const edge = (side: -1 | 1) => { const m = realm === this.realm ? this.top : this.maps[realm]?.top; return (m?.[side < 0 ? 0 : WW - 1] ?? 66); };
      c = this.newBiomes(realm, ci) ? makeLivingChunk(this.seed, ci, WW, WH, edge, { fade: (x) => this.biomeFade(x), deep: this.deepSea(ci) }) : makeChunk(this.seed, realm, ci, WW, WH, edge);
      const d = this.chunkDiffs[realm]?.[ci];
      if (d) { for (let i = 0; i + 1 < d.length; i += 2) c.tiles[d[i] ?? 0] = d[i + 1] ?? 0; for (let lx = 0; lx < CW; lx++) this.chunkTop(c, lx); }
      for (const [k, w] of Object.entries(this.pwalls[realm] ?? {})) { const [wx = 0, wy = 0] = k.split(",").map(Number); if (wx >= c.x0 && wx < c.x0 + CW && wy >= 0 && wy < WH) c.walls[wy * CW + (wx - c.x0)] = w; } // walls players built here
      this.chunks.set(key, c);
    }
    c.used = this.clock;
    return c;
  }
  private chunkTop(c: Chunk, lx: number) { let y = 0; while (y < WH && !SOLID.has(c.tiles[y * CW + lx] ?? AIR)) y++; c.top[lx] = y; }
  /** The surface row of column x (the first solid block from the top). */
  topAt(x: number): number | undefined {
    const pk = this.pocket;
    if (pk) return x >= 0 && x < pk.w ? pk.top[x] : 0;
    if (x >= 0 && x < WW) return this.top[x];
    if (!this.endless || !Number.isFinite(x)) return undefined;
    const c = this.chunkAt(x); return c.top[x - c.x0];
  }
  /** Background walls players placed, by realm and "x,y" (so natural walls can always be told apart and stay put). */
  pwalls: Partial<Record<Realm, Record<string, number>>> = {};
  /** The explored map, per realm: for each column of map cells (MAP_CW tiles wide), a bitmask of the rows of
   *  cells (MAP_CH tiles tall) anyone in this world has seen. Shared with every player and saved with the world. */
  explored: Partial<Record<Realm, Map<number, number>>> = {};
  /** Cells this player revealed that the others have not been told about yet. */
  exploreOut: Partial<Record<Realm, Map<number, number>>> = {};
  private exploreT = 0;
  /** Mark the map around the player as explored (a little wider than the screen). Called from update(). */
  explore() {
    const ptx = Math.floor((this.p.x + 6) / TS), pty = Math.floor((this.p.y + 14) / TS);
    const cx0 = Math.floor((ptx - 34) / MAP_CW), cx1 = Math.floor((ptx + 34) / MAP_CW);
    const cy0 = Math.max(0, Math.floor((pty - 20) / MAP_CH)), cy1 = Math.min(MAP_ROWS - 1, Math.floor((pty + 20) / MAP_CH));
    let bits = 0;
    for (let cy = cy0; cy <= cy1; cy++) bits |= 1 << cy;
    if (!this.endless) { if (cx0 > Math.floor((WW - 1) / MAP_CW) || cx1 < 0) return; }
    const mine = (this.explored[this.realm] ??= new Map()), out = (this.exploreOut[this.realm] ??= new Map());
    for (let cx = cx0; cx <= cx1; cx++) {
      const had = mine.get(cx) ?? 0, add = (bits & ~had) >>> 0;
      if (!add) continue;
      mine.set(cx, (had | add) >>> 0); out.set(cx, ((out.get(cx) ?? 0) | add) >>> 0);
    }
  }
  /** Add cells someone else explored (or from a save). */
  addExplored(realm: Realm, pairs: number[]) {
    const mine = (this.explored[realm] ??= new Map());
    for (let i = 0; i + 1 < pairs.length; i += 2) { const cx = pairs[i]!, b = pairs[i + 1]!; if (Number.isFinite(cx) && Number.isFinite(b)) mine.set(cx, ((mine.get(cx) ?? 0) | b) >>> 0); }
  }
  /** Take up to `max` pairs of newly explored cells for one realm, to send to the other players. */
  takeExplored(max: number): { realm: Realm; c: number[] } | null {
    for (const realm of Object.keys(this.exploreOut) as Realm[]) {
      const out = this.exploreOut[realm];
      if (!out || out.size === 0) continue;
      const c: number[] = [];
      for (const [cx, b] of out) { if (c.length >= max) break; c.push(cx, b); out.delete(cx); }
      return { realm, c };
    }
    return null;
  }
  /** Everything explored in every realm goes out again (a new player has joined). */
  shareAllExplored() { for (const [realm, m] of Object.entries(this.explored) as [Realm, Map<number, number>][]) { const out = (this.exploreOut[realm] ??= new Map()); for (const [cx, b] of m) out.set(cx, ((out.get(cx) ?? 0) | b) >>> 0); } }
  isExplored(x: number, y: number, realm: Realm = this.realm) { if (y < 0 || y >= WH) return false; const b = this.explored[realm]?.get(Math.floor(x / MAP_CW)) ?? 0; return ((b >>> Math.floor(y / MAP_CH)) & 1) === 1; }
  private exploredSave(): Partial<Record<Realm, number[]>> { const o: Partial<Record<Realm, number[]>> = {}; for (const [realm, m] of Object.entries(this.explored) as [Realm, Map<number, number>][]) { const a: number[] = []; for (const [cx, b] of m) a.push(cx, b); o[realm] = a; } return o; }
  /** The block in the Builder's Hammer's slot: what it places as a background wall. */
  hammerCell: Cell<Slot> = null;
  /** Host: tells the session a background wall changed (it numbers it with the block changes). */
  onWall: ((realm: Realm, x: number, y: number, w: number) => void) | null = null;
  /** Write a background wall here (0 removes a placed one). Natural walls are never written by players. */
  setWall(x: number, y: number, w: number, realm: Realm = this.realm) {
    if (y < 0 || y >= WH) return;
    const key = `${x},${y}`, mine = (this.pwalls[realm] ??= {});
    if (w >= PWALL) mine[key] = w; else delete mine[key];
    if (realm === this.realm || this.maps[realm]) {
      const arr = realm === this.realm ? this.walls : this.maps[realm]!.walls;
      if (x >= 0 && x < WW) arr[y * WW + x] = w;
      else if (this.endless) { const c = this.chunks.get(`${realm}:${chunkIndex(x, WW)}`); if (c) c.walls[y * CW + (x - c.x0)] = w; }
    }
    this.onWall?.(realm, x, y, w);
  }
  /** Put the walls players built into a realm's freshly made map. */
  placeWalls(realm: Realm) {
    const arr = realm === this.realm ? this.walls : this.maps[realm]?.walls;
    if (!arr) return;
    for (const [k, w] of Object.entries(this.pwalls[realm] ?? {})) { const [x = 0, y = 0] = k.split(",").map(Number); if (x >= 0 && x < WW && y >= 0 && y < WH) arr[y * WW + x] = w; }
  }
  /** Can something be built at (x, y)? It needs a solid block beside it or a wall behind it: never in thin air.
   *  Leaves, grass, torches and the like hold nothing up. */
  supportAt(x: number, y: number) {
    const holds = (t: number) => t !== AIR && !FOLIAGE.has(t) && t !== TORCH && t !== PAPERLAMP && t !== LANTERN;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx = 0, dy = 0]) => holds(this.get(x + dx, y + dy))) || this.wallAt(x, y) > 0;
  }
  /** Can a background wall go at (x, y)? Only where there is none yet, next to a block or another wall. */
  wallSpot(x: number, y: number): string | null {
    if (y < 1 || y >= WH - 2 || (!this.endless && (x < 0 || x >= WW))) return "Out of reach.";
    if (this.wallAt(x, y) > 0) return "There is already a wall there.";
    const ok = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx = 0, dy = 0]) => this.get(x + dx, y + dy) !== AIR && !FOLIAGE.has(this.get(x + dx, y + dy))) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx = 0, dy = 0]) => this.wallAt(x + dx, y + dy) > 0);
    return ok ? null : "A wall needs a block or another wall next to it.";
  }
  /** A guest wants to place a background wall from their hammer. */
  hostWall(x: number, y: number, item: Item, who: { x: number; y: number }): HostResult {
    const w = WALL_OF[item];
    if (w === undefined) return { ok: false, why: "That cannot be a wall." };
    if (Math.hypot(x * TS + 8 - (who.x + 6), y * TS + 8 - (who.y + 14)) > TS * 10) return { ok: false, why: "Too far away." };
    const why = this.wallSpot(x, y);
    if (why) return { ok: false, why };
    this.setWall(x, y, w);
    return { ok: true };
  }
  /** A guest knocks out a background wall: only walls players placed, and the block comes back. */
  hostUnwall(x: number, y: number, who: { x: number; y: number }): HostResult {
    if (Math.hypot(x * TS + 8 - (who.x + 6), y * TS + 8 - (who.y + 14)) > TS * 10) return { ok: false, why: "Too far away." };
    const w = this.wallAt(x, y), it = ITEM_OF_WALL(w);
    if (!it) return { ok: false, why: w ? "Natural walls cannot be removed." : "There is no wall there." };
    this.setWall(x, y, 0);
    return { ok: true, drops: [[it, 1]] };
  }
  /** The hammer in use at tile (tx, ty): place the slot's block as a wall, or with an empty slot knock out a placed wall. */
  private hammerWork(tx: number, ty: number, click: boolean, dt: number) {
    const cell = this.hammerCell, k = `w${tx},${ty}`;
    if (cell) {
      const w = WALL_OF[cell.id as Item];
      if (w === undefined) return;
      const why = this.wallSpot(tx, ty);
      if (why) { if (click && (this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 1.2; this.say(why); } return; }
      if ((this.cds["wall"] ?? 0) > 0) return;
      this.cds["wall"] = 0.08; this.p.swing = this.p.swingDur = 0.18;
      const take = () => { if (!this.hammerCell) return; this.hammerCell.n--; if (this.hammerCell.n <= 0) this.hammerCell = null; };
      if (this.net) { if (!this.asked.has(k)) { this.asked.add(k); take(); this.net.wall(tx, ty, cell.id as Item); } }
      else { this.setWall(tx, ty, w); take(); this.sfx.play("break"); }
      return;
    }
    const w = this.wallAt(tx, ty);
    if (!w) return;
    if (w < PWALL) { if (click && (this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 1.5; this.say("Natural walls cannot be removed. The hammer only takes back walls you built."); } return; }
    this.p.swing = this.p.swing > 0 ? this.p.swing : (this.p.swingDur = 0.25);
    const m = this.mine.x === tx && this.mine.y === ty + 100000 ? this.mine : (this.mine = { x: tx, y: ty + 100000, p: 0 });
    m.p += dt * 3.2;
    if (Math.random() < 0.3) this.parts.push({ x: tx * TS + 8, y: ty * TS + 8, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 90, life: 0.3, color: "#7a6a5a", s: 2, g: 300 });
    if (m.p < 1) return;
    this.mine = { x: -1, y: -1, p: 0 };
    const it = ITEM_OF_WALL(w)!;
    if (this.net) { if (!this.asked.has(k)) { this.asked.add(k); this.net.unwall(tx, ty); } }
    else { this.setWall(tx, ty, 0); this.drops.push({ x: tx * TS + 4, y: ty * TS + 4, vy: -60, item: it, n: 1 }); this.sfx.play("break"); }
  }
  /** A wall the host refused: its block goes back into the hammer (or the pack if the slot now holds something else). */
  refundWall(item: Item) { const c = this.hammerCell; if (!c) this.hammerCell = { id: item, n: 1 }; else if (c.id === item && c.n < 100) c.n++; else this.store(item, 1); }
  /** Put a block into (or take it out of) the hammer's slot, from the cursor. */
  hammerClick() {
    const h = this.hand, c = this.hammerCell;
    if (h && WALL_OF[h.id as Item] === undefined) { this.say("Only building blocks can go in the hammer."); return; }
    if (h && c && h.id === c.id) { const n = Math.min(h.n, 100 - c.n); c.n += n; h.n -= n; this.hand = h.n > 0 ? h : null; }
    else { this.hammerCell = h; this.hand = c; }
    this.sfx.play("pick");
  }
  wallAt(x: number, y: number) { if (y < 0 || y >= WH || this.pocket) return 0; if (x >= 0 && x < WW) return this.walls[y * WW + x] ?? 0; if (!this.endless) return 0; const c = this.chunkAt(x); return c.walls[y * CW + (x - c.x0)] ?? 0; }
  /** A key for one block (chests, tablets): the map's own blocks by index, blocks past its edges by x,y. */
  tkey(x: number, y: number, realm: Realm = this.realm) { return this.inCore(x) ? `${realm}:${y * WW + x}` : `${realm}:${x},${y}`; }
  /** Seconds since the game started (chunks remember when they were last needed). */
  clock = 0;
  /** Every chunk change, loaded or not, for a save. */
  chunkSave(): Partial<Record<Realm, Record<string, number[]>>> {
    for (const [key, c] of this.chunks) this.keepChunk(key.split(":")[0] as Realm, c);
    return JSON.parse(JSON.stringify(this.chunkDiffs)) as Partial<Record<Realm, Record<string, number[]>>>;
  }
  /** Drop chunks nobody is near, keeping their changes. */
  unloadChunks() {
    const near = [this.p, ...[...this.others.values()].filter((o) => o.realm === this.realm)].map((o) => Math.floor(o.x / TS));
    for (const [key, c] of this.chunks) {
      const [realm] = key.split(":");
      if (realm === this.realm && near.some((x) => Math.abs(x - (c.x0 + CW / 2)) < CW * 6)) continue;
      if (this.clock - c.used < 20) continue;
      this.keepChunk(realm as Realm, c);
      this.chunks.delete(key);
      if (this.hot[0] === c) this.hot[0] = null;
      if (this.hot[1] === c) this.hot[1] = null;
    }
  }
  private keepChunk(realm: Realm, c: Chunk) {
    const d: number[] = [];
    for (let i = 0; i < c.tiles.length; i++) if (c.tiles[i] !== c.orig[i]) d.push(i, c.tiles[i] ?? 0);
    const all = (this.chunkDiffs[realm] ??= {});
    if (d.length) all[c.ci] = d; else delete all[c.ci];
  }
  get hpMax() { return Math.round((this.maxHp + this.st.hp) * (this.unlocked.has("bonemask") ? 1.1 : 1)); }
  /** Called for every block change, so a shared world can pass it on. */
  onSet: ((x: number, y: number, t: number) => void) | null = null;
  set(x: number, y: number, t: number) {
    if (y < 0 || y >= WH) return;
    const pk = this.pocket;
    if (pk) { if (x >= 0 && x < pk.w) pk.tiles[y * pk.w + x] = t; return; } // nothing done here touches the world
    if (this.mapCells.size) this.mapCells.delete(`${this.realm}:${Math.floor(x / MAP_CW)},${Math.floor(y / MAP_CH)}`);
    if (x < 0 || x >= WW) { // past the map's edges
      if (!this.endless) return;
      const c = this.chunkAt(x), i = y * CW + (x - c.x0);
      if (c.tiles[i] === t) return;
      this.onSet?.(x, y, t);
      c.tiles[i] = t; this.chunkTop(c, x - c.x0);
      if (this.treeCols.size) for (let k = x - 4; k <= x + 4; k++) this.treeCols.delete(k);
      return;
    }
    if (this.onSet && this.tiles[y * WW + x] !== t) this.onSet(x, y, t);
    this.tiles[y * WW + x] = t;
    this.recalcTop(x);
    if (this.treeCols.size) for (let k = x - 4; k <= x + 4; k++) this.treeCols.delete(k);
  }
  recalcTop(x: number) { if (x < 0 || x >= WW) { if (this.endless) { const c = this.chunkAt(x); this.chunkTop(c, x - c.x0); } return; } let y = this.skyFloor[x] ?? 0; while (y < WH && !SOLID.has(this.get(x, y))) y++; this.top[x] = y; }
  solid(x: number, y: number) { return SOLID.has(this.get(x, y)); }

  generate() {
    const r = this.r;
    const pts = (n: number) => Array.from({ length: n }, () => r());
    const o1 = pts(WW / 40 + 3), o2 = pts(WW / 12 + 3), o3 = pts(WW / 4 + 3);
    const sm = (a: number[], x: number, s: number) => {
      const i = Math.floor(x / s), f = x / s - i, u = f * f * (3 - 2 * f);
      return (a[i] ?? 0) * (1 - u) + (a[i + 1] ?? 0) * u;
    };
    for (let x = 0; x < WW; x++) {
      const b = this.biome(x);
      const rough = b === "desert" ? 0.55 : b === "snow" ? 1.35 : 1;
      const surf = Math.floor(66 + (sm(o1, x, 40) * 26 - 13) * rough + sm(o2, x, 12) * 8 - 4 + sm(o3, x, 4) * 2);
      const dirtD = 7 + Math.floor(sm(o2, x, 12) * 5);
      const deep = WH - 78 + Math.floor(sm(o2, x, 12) * 12);
      for (let y = 0; y < WH; y++) {
        let t = AIR;
        if (y === surf) t = b === "desert" ? SAND : b === "snow" ? SNOW : GRASS;
        else if (y > surf && y < surf + dirtD) t = b === "desert" ? SAND : b === "snow" && y < surf + 4 ? SNOW : DIRT;
        else if (y >= surf + dirtD) {
          if (b === "desert" && y < surf + dirtD + 14) t = SANDSTONE;
          else if (b === "snow" && y < surf + dirtD + 12 && sm(o3, x + y * 3, 4) > 0.45) t = ICE;
          else t = y > deep ? DARK : STONE;
        }
        if (y >= WH - 4 || (y > WH - 30 && r() < (y - (WH - 30)) / 40)) t = SEKKI;
        this.tiles[y * WW + x] = t;
        if (y > surf + 1) this.walls[y * WW + x] = y < surf + dirtD ? (b === "desert" ? 4 : 1) : y > deep ? 5 : b === "desert" && y < surf + dirtD + 14 ? 4 : 2;
      }
    }
    const carve = (cx: number, cy: number, rad: number, t: number, only?: Set<number>) => {
      for (let y = Math.floor(cy - rad); y <= cy + rad; y++)
        for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
          if (x < 0 || y < 0 || x >= WW || y >= WH - 4) continue;
          if ((x - cx) ** 2 + (y - cy) ** 2 > rad * rad) continue;
          const cur = this.tiles[y * WW + x] ?? 0;
          if (only && !only.has(cur)) continue;
          if (cur === SEKKI && t === AIR) continue;
          this.tiles[y * WW + x] = t;
        }
    };
    for (let i = 0; i < 140; i++) {
      let x = r() * WW, y = 84 + r() * (WH - 94), a = r() * Math.PI * 2;
      const len = 60 + r() * 220, rad = 1.3 + r() * 2.2;
      if (y < 115 && Math.abs(x - WW / 2) < 30) continue;
      for (let s = 0; s < len; s++) { carve(x, y, rad + Math.sin(s * 0.2) * 0.6, AIR); a += (r() - 0.5) * 0.5; x += Math.cos(a); y += Math.sin(a) * 0.7; }
    }
    // a few big caverns
    for (let i = 0; i < 9; i++) { const x = r() * WW, y = 130 + r() * (WH - 170); for (let k = 0; k < 7; k++) carve(x + (r() - 0.5) * 22, y + (r() - 0.5) * 9, 4 + r() * 4, AIR); }
    for (let i = 0; i < 14; i++) {
      let x = r() * WW, y = 50, a = Math.PI / 2 + (r() - 0.5);
      if (Math.abs(x - WW / 2) < 40) x += 80;
      for (let s = 0; s < 90; s++) { if (y > 45) carve(x, y, 1.6, AIR); a += (r() - 0.5) * 0.3; x += Math.cos(a); y += Math.sin(a); }
    }
    const rock = new Set([STONE, SANDSTONE, ICE]), deepRock = new Set([STONE, DARK]);
    for (let i = 0; i < 220; i++) carve(r() * WW, 74 + r() * 80, 1 + r() * 3, DIRT, new Set([STONE]));
    for (let i = 0; i < 460; i++) carve(r() * WW, 76 + r() * (WH - 90), 0.8 + r() * 1.6, SHARD, rock);
    for (let i = 0; i < 240; i++) carve(r() * WW, 140 + r() * (WH - 150), 0.8 + r() * 1.4, CRYSTAL, deepRock);
    for (let i = 0; i < 120; i++) carve(r() * WW, WH - 75 + r() * 60, 1 + r() * 1.6, CRYSTAL, deepRock);
    // buried cabins with chests
    for (let i = 0; i < 18; i++) {
      const cx = 12 + Math.floor(r() * (WW - 36)), cy = 96 + Math.floor(r() * (WH - 150));
      for (let yy = 0; yy <= 6; yy++) for (let xx = 0; xx <= 9; xx++) {
        const edge = yy === 0 || yy === 6 || xx === 0 || xx === 9, idx = (cy + yy) * WW + cx + xx;
        this.tiles[idx] = edge ? PLANK : AIR; this.walls[idx] = 3;
      }
      this.tiles[(cy + 5) * WW + cx + 4 + Math.floor(r() * 2)] = CHEST;
      this.tiles[(cy + 2) * WW + cx + 2] = TORCH; this.tiles[(cy + 2) * WW + cx + 7] = TORCH;
    }
    // soul hearts
    for (let i = 0, n = 0; i < 4000 && n < 30; i++) {
      const x = 4 + Math.floor(r() * (WW - 8)), y = 95 + Math.floor(r() * (WH - 125));
      if (this.get(x, y) === AIR && this.get(x, y - 1) === AIR && this.solid(x, y + 1)) { this.tiles[y * WW + x] = HEART; n++; }
    }
    for (let x = 0; x < WW; x++) this.recalcTop(x);
    // trees
    let last = -10;
    const sx = Math.floor(WW / 2);
    for (let x = 3; x < WW - 3; x++) {
      const y = this.topAt(x) ?? 0, g = this.get(x, y), b = this.biome(x);
      if ((g !== GRASS && g !== SAND && g !== SNOW) || x - last < 5 || Math.abs(x - sx) < 3 || r() > (b === "desert" ? 0.07 : 0.18)) continue;
      last = x;
      const put = (xx: number, yy: number, t: number) => { if (this.get(xx, yy) === AIR) this.tiles[yy * WW + xx] = t; };
      if (b === "desert") {
        const h = 3 + Math.floor(r() * 4);
        for (let i = 1; i <= h; i++) put(x, y - i, QUARTZ);
        const s = r() < 0.5 ? -1 : 1;
        put(x + s, y - h + 1, QUARTZ); put(x + s * 2, y - h, QUARTZ); if (h > 4) { put(x - s, y - h + 2, QUARTZ); put(x - s, y - h - 1, QUARTZ); }
      } else if (b === "snow") {
        const h = 6 + Math.floor(r() * 5);
        for (let i = 1; i <= h; i++) put(x, y - i, LOG);
        for (let i = 2; i <= h + 2; i++) { const w = Math.min(3, Math.floor((h + 3 - i) / 2)); for (let xx = -w; xx <= w; xx++) if (xx !== 0 || i > h) put(x + xx, y - i, PINE); }
      } else {
        const h = 5 + Math.floor(r() * 7), leaf = r() < 0.28 ? SAKURA : LEAF;
        for (let i = 1; i <= h; i++) put(x, y - i, LOG);
        const cy = y - h, rad = 2 + r() * 1.5;
        for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= rad * rad) put(x + xx, cy + yy, leaf);
      }
    }
    this.spawn = { x: sx * TS + 2, y: ((this.topAt(sx) ?? 60) - 3) * TS };
  }

  // ---------- physics ----------
  hits(b: Body) {
    const x0 = Math.floor(b.x / TS), x1 = Math.floor((b.x + b.w - 0.01) / TS);
    const y0 = Math.floor(b.y / TS), y1 = Math.floor((b.y + b.h - 0.01) / TS);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = this.get(x, y); if (SOLID.has(t) && !(b === this.p && DOORS.has(t))) return true; }
    return false;
  }
  move(b: Body, dt: number, step = true) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 6));
    const sdt = dt / steps;
    let wall = false;
    const wasGround = b.ground;
    b.ground = false;
    for (let i = 0; i < steps; i++) {
      b.x += b.vx * sdt;
      if (this.hits(b)) {
        const oy = b.y;
        b.y -= TS + 0.5;
        if (!(step && wasGround && !this.hits(b))) {
          b.y = oy;
          b.x = b.vx > 0 ? Math.floor((b.x + b.w) / TS) * TS - b.w - 0.01 : (Math.floor(b.x / TS) + 1) * TS + 0.01;
          b.vx = 0; wall = true;
        }
      }
      b.y += b.vy * sdt;
      if (this.hits(b)) {
        if (b.vy > 0) { b.y = Math.floor((b.y + b.h) / TS) * TS - b.h - 0.01; b.ground = true; }
        else b.y = (Math.floor(b.y / TS) + 1) * TS + 0.01;
        b.vy = 0;
      } else if (b.vy >= 0 && !(b === this.p && (this.keys.has("s") || this.keys.has("arrowdown")))) {
        // platforms: land on them from above only
        const row = Math.floor((b.y + b.h) / TS), before = b.y + b.h - b.vy * sdt;
        if (before <= row * TS + 0.01) {
          const xa = Math.floor(b.x / TS), xb = Math.floor((b.x + b.w - 0.01) / TS);
          for (let x = xa; x <= xb; x++) if (this.get(x, row) === PLATFORM) { b.y = row * TS - b.h - 0.01; b.vy = 0; b.ground = true; break; }
        }
      }
    }
    return wall;
  }

  // ---------- shared effects ----------
  /** Shared worlds: the effects this player made since the session last sent them. Null when playing alone. */
  fxOut: Fx[] | null = null;
  private fxMute = 0;
  private fx(e: Fx) { if (this.fxOut && !this.fxMute && !this.pocket && this.fxOut.length < 60) this.fxOut.push(e); }
  /** Play effects another player made, look only: their shots hurt nothing here and nothing is sent back. */
  playFx(list: readonly Fx[], from: Remote | null) {
    this.fxMute++;
    try {
      for (const e of list) {
        if (e.k === "s") { if (this.projs.length < 260) this.projs.push({ ghost: true, x: e.x, y: e.y, vx: e.vx, vy: e.vy, r: e.r, color: e.c, shape: e.sh, life: Math.min(8, e.l), pierce: e.pi, explode: e.ex, bomb: e.b, dmg: 0, friendly: true, hit: new Set(), home: false, elemental: false, ...(e.tall !== undefined ? { tall: e.tall } : {}), ...(e.g !== undefined ? { grav: e.g } : {}) }); }
        else if (e.k === "b") this.burst(e.x, e.y, Math.min(60, e.n), e.c, e.sp, e.l, e.s, e.g);
        else if (e.k === "x") this.boomFx(e.x, e.y, e.c);
        else if (e.k === "f") { if (!this.felled.some((f) => f.x === e.x && f.y === e.y)) this.felled.push({ kind: e.kind, h: e.h, v: this.variant(e.x), x: e.x, y: e.y, dir: e.dir, t: 0, crown: e.cr }); }
        else if (e.k === "c") this.chopFx(e.x, e.y, e.dir);
        else if (e.k === "m" && from && e.s === "hirenkyaku") this.rails.push({ x1: e.x + 6, y1: e.y + 30, x2: e.x2 + 6, y2: e.y2 + 30, life: 0.8, col: e.c });
        else if (e.k === "m" && from) { for (let i = 0; i < 5; i++) this.remoteGhosts.push({ id: from.id, x: e.x + (e.x2 - e.x) * i / 5, y: e.y + (e.y2 - e.y) * i / 5, face: Math.sign(e.x2 - e.x) || from.face, life: 0.18 + i * 0.05, color: e.c }); }
        else if (e.k === "v") { this.speech.push({ x: e.x, y: e.y, text: e.t, life: 3.2, style: e.s }); if (this.speech.length > 4) this.speech.shift(); if (!this.mutedVoice) speak(e.t, e.s); }
        else if (e.k === "p" && from) { from.act = { mode: e.m, at: performance.now(), dur: Math.min(2, e.d) }; if (e.m === "dash") this.remoteGhosts.push({ id: from.id, x: from.x, y: from.y, face: from.face, life: 0.3 }); }
      }
    } finally { this.fxMute--; }
  }
  /** Dash afterimages of other players. */
  remoteGhosts: { id: string; x: number; y: number; face: number; life: number; color?: string }[] = [];
  /** The look of an explosion, no damage. */
  boomFx(x: number, y: number, color: string) {
    this.fxMute++;
    this.burst(x, y, 26, color, 320, 0.6, 4, 60); this.burst(x, y, 10, "#ffffff", 200, 0.3, 3, 0);
    this.fxMute--;
    if (Math.hypot(this.p.x - x, this.p.y - y) < 500) this.shake = Math.min(14, this.shake + 4);
    this.sfx.play("boom");
  }
  /** The player's own actions, noticed once a frame (the session calls this) and sent as poses for the others to play. */
  private actWas = { swing: 0, cast: 0, dash: 0, inv: 0, block: 0 };
  noteActs(dt: number) {
    if (!this.fxOut) return;
    const p = this.p, w = this.actWas;
    if (p.swing > 0 && w.swing <= 0) this.fx({ k: "p", m: "attack", d: p.swingDur || 0.3 });
    if (this.castT > 0.3 && w.cast <= 0) this.fx({ k: "p", m: "ranged", d: 0.35 });
    if (p.dash > 0 && w.dash <= 0) this.fx({ k: "p", m: "dash", d: 0.25 });
    if (p.inv > w.inv + 0.3 && p.inv < 1 && p.hp > 0) this.fx({ k: "p", m: "hurt", d: 0.3 });
    w.block -= dt;
    if (p.block && w.block <= 0) { this.fx({ k: "p", m: "block", d: 0.35 }); w.block = 0.25; }
    w.swing = p.swing; w.cast = this.castT; w.dash = p.dash; w.inv = p.inv;
  }

  // ---------- helpers ----------
  burst(x: number, y: number, n: number, color: string, speed: number, life: number, s = 3, g = 200) {
    this.fx({ k: "b", x, y, n, c: color, sp: speed, l: life, s, g });
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.5 + Math.random() * 0.5), color, s, g }); }
  }
  text(x: number, y: number, text: string, color: string) { this.texts.push({ x: x + (Math.random() - 0.5) * 10, y, life: 0.8, text, color }); if (this.texts.length > 40) this.texts.shift(); }
  shoot(o: Pick<Proj, "x" | "y" | "vx" | "vy" | "dmg"> & Partial<Proj>) {
    const pr: Proj = { life: 1, friendly: true, color: "#fff", r: 6, pierce: true, hit: new Set(), explode: 0, home: false, shape: "orb", elemental: false, bomb: false, ...o };
    if (pr.friendly && this.abCur) { pr.dmg *= this.abDmg; pr.ab = this.abCur; } // the ability's mastery
    this.projs.push(pr);
    if (pr.friendly) this.fx({ k: "s", x: pr.x, y: pr.y, vx: pr.vx, vy: pr.vy, r: pr.r, c: pr.color, sh: pr.shape, l: pr.life, pi: pr.pierce || !!pr.thru, ex: pr.explode, b: pr.bomb, ...(pr.tall !== undefined ? { tall: pr.tall } : {}), ...(pr.grav !== undefined ? { g: pr.grav } : {}) });
  }
  mult() {
    let m = this.st.dmg;
    if (this.unlocked.has("shikai")) m *= 1.5;
    if (this.unlocked.has("schrift")) m *= 1.25;
    if (this.bankai) m *= this.formMult();
    if (this.hollow > 0) m *= 1.6;
    for (const id of ["edge1", "edge2", "edge3"] as const) if (this.unlocked.has(id)) m *= 1.15;
    if (this.unlocked.has("edge4")) m *= 1.3;
    if (this.bankai) { const f = formById(this.formId)?.race; if ((f === "reaper" && this.unlocked.has("tenshintai")) || (f === "hollow" && this.unlocked.has("resseal")) || (f === "quincy" && this.unlocked.has("halo"))) m *= 1.15; }
    const held = this.hotbar[this.sel];
    if ((held === "sword" && this.unlocked.has("zanjutsu")) || (weaponOf(held)?.type === "claw" && this.unlocked.has("predator"))) m *= 1.1;
    if (["lightning", "dark"].includes(this.z.element) && this.unlocked.has("shikai")) m *= 1.25;
    if (this.swapT > 0) m *= 1.4; // a hybrid's resonance after changing between their two natures
    return m;
  }
  /** Damage multiplier of the active transformation. Souls with several natures get less from each one. */
  formMult() {
    const f = formById(this.formId), n = this.char.races.length;
    return f ? 1 + (f.mult - 1) * this.st.form * (n === 3 ? 0.72 : n === 2 ? 0.85 : 1) : 1;
  }
  /** Called when the local player damages an enemy, so a shared world can pass it on. */
  /** Guest in the host's realm: a hit is sent to the host, which owns the monster's life. */
  onHit: ((e: Enemy, dmg: number, kx: number, elemental: boolean, crit: boolean, extra?: { po?: number; heavy?: boolean; parry?: boolean }) => void) | null = null;
  hurtEnemy(e: Enemy, dmg: number, kx: number, elemental: boolean, crit = false, extra: { po?: number; heavy?: boolean } = {}) {
    if (e.boss && this.prog.know.research.includes(e.boss)) dmg *= 1.15; // ancient knowledge: you know where it is weak
    if ((e.kind === "fischer" || e.kind === "kyoru") && (e.state === 9 || this.cine)) return; // no damage until an entrance or transformation is over
    if (this.onHit && !this.pocket) this.onHit(e, dmg, kx, elemental, crit, extra); // the host works out armour and posture
    else { dmg = this.foeHit(e, dmg, extra); this.recordBossDmg(e, "", dmg, crit); e.hp -= dmg; }
    if (e.kind === "kyoru" && this.r() < 0.12) this.bossVoice(e, "hurt");
    e.hurt = 0.15; e.aggro = true; e.lost = 6;
    const el = this.z.element;
    let kb = 180;
    if (elemental) {
      if (el === "wind") kb = 480;
      if (el === "fire" || el === "poison") e.dot = 3;
      if (el === "ice" || el === "earth") e.slow = 2.5;
      if (el === "blood" || el === "water") this.p.hp = Math.min(this.hpMax, this.p.hp + dmg * 0.08);
    }
    if (e.kind !== "menos" && !isBoss(e) && !this.onHit) { e.vx = Math.sign(kx || 1) * kb; e.vy = -160; }
    const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
    this.burst(ex, ey, crit ? 12 : 6, elemental ? ELEMENT_COLOR[el] : "#e8e8e8", 220, 0.4);
    this.text(ex, e.y - 4, String(Math.round(dmg)), crit ? "#ffd23c" : "#ffffff");
    this.shake = Math.min(10, this.shake + (crit ? 4 : 1.5));
    this.sfx.play("hit");
  }
  /** `tick` is for beams that burn steadily: it ignores the brief safety after a hit and does not throw the player. */
  hurtPlayer(d: number, fromX: number, tick = false, src?: HitSrc) {
    const p = this.p;
    if (this.deadWait) return;
    if (this.sleeping) this.wake("You wake with a start!");
    if (p.dash > 0 && !tick && this.clock - this.lastMoveT < 0.5) this.moveXp(4); // slipped past a blow by moving: mastery
    if (p.dash > 0 || this.cine || (!tick && p.inv > 0)) return;
    let m = this.st.taken * (p.aim ? 1 - this.st.aimGuard : 1);
    m *= this.unlocked.has("royal") ? 0.35 : this.unlocked.has("haori") ? 0.55 : this.unlocked.has("armor") ? 0.75 : 1;
    if (this.hollow > 0) m *= 0.6;
    if (p.block && !tick && Math.sign(fromX - (p.x + 6)) === p.face && p.stam > 0) { // a guard facing the blow
      if (!src?.heavy && !src?.noParry && this.clock - this.blockAt <= PARRY_WINDOW) { this.parry(src); return; } // raised just in time: a perfect parry
      const guard = GUARD[weaponOf(this.hotbar[this.sel] ?? null)?.type ?? "sword"];
      if (src?.heavy) { // too heavy to hold: most of it comes through, and the guard may break
        m *= 0.7; p.stam -= 35;
        if (p.stam <= 0) { p.stam = 0; this.guardBrokenT = 1.2; p.block = false; this.text(p.x + 6, p.y - 14, "GUARD BROKEN", "#ff9a3a"); }
      } else { m *= guard; p.stam = Math.max(0, p.stam - 12); }
      p.stamT = 1.2;
      this.burst(p.x + 6 + p.face * 10, p.y + 12, 10, "#ffe9a8", 220, 0.25, 2, 0); this.sfx.play("hit");
    }
    const dmg = Math.max(1, Math.round(d * m));
    p.hp -= dmg;
    if (!tick) { p.inv = 0.7; p.vx = Math.sign(p.x - fromX || 1) * 260; p.vy = -220; }
    this.burst(p.x + 6, p.y + 14, 10, "#c0102a", 200, 0.5);
    this.text(p.x + 6, p.y - 6, `-${dmg}`, "#ff5468");
    this.shake = Math.min(12, this.shake + 6); this.sfx.play("hurt");
    if (p.hp <= 0 && this.deadT <= 0) { // the death animation plays first (see update), then the soul reforms
      p.hp = 0; this.deadT = 1.1; p.inv = 9; p.block = false; this.bankai = false; this.hollow = 0;
      this.burst(p.x + 6, p.y + 14, 30, "#c0102a", 240, 0.7, 3, 200);
    }
  }
  /** A perfect parry: the blow is turned aside, the attacker's posture takes it, and a counter is ready. */
  parry(src?: HitSrc) {
    const p = this.p, x = p.x + 6 + p.face * 12, y = p.y + 12;
    this.counterT = COUNTER_TIME; p.inv = Math.max(p.inv, 0.3); this.hitstop = 0.09; this.shake = Math.min(10, this.shake + 4);
    this.burst(x, y, 18, "#ffe680", 300, 0.3, 2, 0); this.burst(x, y, 8, "#ffffff", 180, 0.2, 3, 0);
    this.text(p.x + 6, p.y - 16, "PARRY!", "#ffe680"); this.sfx.play("pick"); this.sfx.play("hit");
    this.fx({ k: "p", m: "block", d: 0.3 });
    this.prog.abil["parry"] = (this.prog.abil["parry"] ?? 0) + 1;
    const e = src?.e as Enemy | undefined;
    if (e && this.enemies.includes(e)) {
      if (this.onHit && !this.pocket) this.onHit(e, 0, e.x - p.x, false, false, { parry: true }); // the host staggers it
      else this.foeHit(e, 0, { parry: true, from: p.x });
    }
  }
  /** Give a foe its posture and armour the first time it is hit (or drawn). */
  initFoe(e: Enemy) {
    if (e.postMax !== undefined) return;
    e.postMax = postureMax(e.max, isBoss(e)); e.post = e.postMax; e.brk = 0; e.brkCd = 0; e.lastHit = -9;
    const a = armourFor(e.kind); e.arm = a; e.armMax = a; e.armOpen = 0;
  }
  /** The host's word on a hit: armour soaks it until broken, a broken posture opens the foe, and posture breaks
   *  (with a guard time after, longer and harder each time for a boss: no stun-lock). Returns the damage dealt. */
  foeHit(e: Enemy, dmg: number, o: { po?: number | undefined; heavy?: boolean | undefined; parry?: boolean | undefined; from?: number } = {}): number {
    this.initFoe(e);
    const boss = isBoss(e);
    if (o.parry) { // a parried blow: its posture takes the shock, and an ordinary foe's attack is knocked aside
      const from = o.from ?? e.x + e.w / 2 - e.face * 20;
      o = { po: (e.postMax ?? 30) * (boss ? 0.22 : 0.4) };
      if (!boss) { e.state = 0; e.cd = Math.max(e.cd, 0.8); e.vx = Math.sign(e.x + e.w / 2 - from || 1) * 220; }
    }
    if ((e.brk ?? 0) > 0) dmg *= BREAK_MULT;
    else if (e.kind === "spirit" && this.inner?.def.mastery && dmg > 0) { // proof of mastery: its guard holds until its posture breaks
      dmg *= 0.25;
      if (!this.inner.hint) { this.inner.hint = true; this.say("Its guard holds. Break its posture: perfect parries, finishers, counters."); }
    }
    if ((e.arm ?? 0) > 0 && dmg > 0) {
      dmg *= ARMOUR_SOAK; e.arm = (e.arm ?? 0) - (o.heavy ? 3 : 1);
      if ((e.arm ?? 0) <= 0) { e.arm = 0; e.armOpen = ARMOUR_OPEN; this.text(e.x + e.w / 2, e.y - 18, "ARMOUR BROKEN", "#c8ccd8"); this.burst(e.x + e.w / 2, e.y + e.h / 2, 16, "#9aa0ae", 240, 0.5, 3, 300); this.sfx.play("break"); }
    } else if ((e.armOpen ?? 0) > 0) dmg *= ARMOUR_OPEN_MULT;
    e.lastHit = this.clock;
    const po = o.po ?? dmg * 0.5;
    if (po > 0 && (e.brk ?? 0) <= 0 && (e.brkCd ?? 0) <= 0 && e.state !== 9 && e.state !== 8 && !this.cine) {
      e.post = (e.post ?? 0) - po;
      if (e.post <= 0) {
        e.brk = boss ? BREAK_TIME.boss : BREAK_TIME.foe; e.brkCd = (boss ? BREAK_GUARD.boss : BREAK_GUARD.foe) + e.brk;
        if (boss) e.postMax = (e.postMax ?? 100) * BOSS_POSTURE_GROWTH;
        e.post = e.postMax ?? 100; e.vx = 0;
        if (e.state !== 9 && e.state !== 8) { e.state = 0; e.st = Math.max(e.st, 0.5); } // whatever it was doing is cut short
        this.counterT = Math.max(this.counterT, e.brk); // the opening: hit it now
        this.text(e.x + e.w / 2, e.y - 10, boss ? "STAGGERED" : "BROKEN", "#ffd23c"); this.burst(e.x + e.w / 2, e.y + Math.min(e.h, 60) / 2, 22, "#ffd23c", 260, 0.5, 2, 0); this.sfx.play("big");
      }
    }
    return dmg;
  }
  /** The race movement for the weapon in hand (a hybrid uses each race's own with its own weapon). */
  moveStyle(): MoveStyle { return MOVE_OF[this.heldRace()]; }
  moveLevelOf(style = this.moveStyle()) { return moveLevel(this.prog.move[style] ?? 0); }
  moveXp(n: number) {
    const style = this.moveStyle(), was = this.moveLevelOf(style);
    this.prog.move[style] = (this.prog.move[style] ?? 0) + n;
    const now = this.moveLevelOf(style);
    if (now > was) { this.banner(`${MOVE_NAME[style]} mastery ${now}`, MOVE_PERKS[style][now] ?? ""); this.sfx.play("quest"); }
  }
  /** [Tap Shift] (hold Shift to run) Shunpo, Sonido or Hirenkyaku: each its own kind of burst, growing with mastery. */
  raceMove() {
    const p = this.p, k = this.keys;
    if (this.paused || this.cine || this.deadT > 0 || this.dialog) return false;
    const style = this.moveStyle(), st = moveStats(style, this.moveLevelOf(style));
    const chain = this.moveChain.t > 0 && this.moveChain.n < st.chains;
    if ((this.cds["move"] ?? 0) > 0 && !chain) return false;
    if (!p.ground && !st.aerial) { if ((this.cds["moveSay"] ?? 0) <= 0) { this.say(`${MOVE_NAME[style]} in the air opens at mastery 1.`); this.cds["moveSay"] = 3; } return false; }
    if (this.hollow <= 0 && p.rei < st.rei) { this.say("Not enough reiatsu."); return false; }
    if (this.hollow <= 0) p.rei -= st.rei;
    let dx = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0);
    let dy = (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0);
    if (!dx && !dy) dx = p.face;
    const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    if (dx) p.face = Math.sign(dx);
    const x0 = p.x, y0 = p.y;
    // a hybrid's trail carries both bloods
    const races = this.char.races, col = this.trailColor() ?? (races.length > 1 ? MOVE_COLOR[MOVE_OF[races[(this.moveChain.n + (chain ? 1 : 0)) % races.length] ?? "reaper"]] : MOVE_COLOR[style]);
    if (style === "shunpo") { // a flash step: there, then here, with nothing in between but afterimages
      let tx = p.x, ty = p.y;
      for (let d = 4; d <= st.dist; d += 4) { const nx = x0 + dx * d, ny = y0 + dy * d; if (this.hits({ ...p, x: nx, y: ny })) break; tx = nx; ty = ny; }
      for (let i = 0; i < 4; i++) this.ghosts.push({ x: x0 + (tx - x0) * i / 4, y: y0 + (ty - y0) * i / 4, face: p.face, life: 0.18 + i * 0.05, color: col });
      p.x = tx; p.y = ty; p.vx = dx * 200; p.vy = dy < 0 ? -120 : 0; p.dash = 0.12; this.dashColor = col;
      for (let i = 0; i < 10; i++) this.parts.push({ x: x0 + 6 + (Math.random() - 0.5) * 14, y: y0 + 14 + (Math.random() - 0.5) * 24, vx: -dx * 120, vy: -dy * 120, life: 0.25, color: "#ffffff", s: 2, g: 0 });
      this.sfx.play("jump");
    } else if (style === "sonido") { // a sharp, buzzing burst: fast, short, dark
      p.vx = dx * 1500; p.vy = dy * 1500; p.dash = st.dist / 1500; this.dashColor = col;
      this.burst(x0 + 6, y0 + 14, 10, "#2a0a4a", 160, 0.3, 3, 0); this.sfx.play("cero");
    } else { // gliding on gathered reishi: a plate of light under the feet, a straight rail of light left behind
      this.hirenT = st.dist / 620; this.hirenDir = { x: dx, y: dy }; p.dash = 0.1; this.dashColor = col;
      this.rails.push({ x1: x0 + 6, y1: y0 + 30, x2: x0 + 6 + dx * st.dist, y2: y0 + 30 + dy * st.dist, life: 0.8, col });
      this.sfx.play("wave");
    }
    if (chain) this.moveChain.n++; else this.moveChain = { n: 1, t: 0 };
    this.moveChain.t = 0.7;
    this.cds["move"] = this.moveChain.n >= st.chains ? st.cd * this.st.dodgeCd : 0.12;
    if (st.strike) this.moveStrikeT = 0.5;
    this.lastMoveT = this.clock;
    this.fx({ k: "m", s: style, x: x0, y: y0, x2: style === "shunpo" ? p.x : x0 + dx * st.dist, y2: style === "shunpo" ? p.y : y0 + dy * st.dist, c: col });
    this.moveXp(1);
    if (style === "sonido") { // aimed at a foe ahead: the first step of the Gran Rey Fang
      const ahead = this.enemies.filter((e) => e.hp > 0 && Math.sign(e.x + e.w / 2 - (x0 + 6)) === Math.sign(dx || p.face) && Math.abs(e.x + e.w / 2 - (x0 + 6)) < st.dist + 60 && Math.abs(e.y + e.h / 2 - (y0 + 14)) < 60)
        .sort((a, b) => Math.abs(a.x - x0) - Math.abs(b.x - x0))[0];
      if (ahead) { this.comboStart("hollow", ahead); if (this.combo) this.combo.side = Math.sign(x0 + 6 - (ahead.x + ahead.w / 2)) || 1; }
    }
    return true;
  }
  /** Keep the story's view of the player current: races, chosen race, awakened forms, the form they are in. */
  syncStory() {
    const s = this.story;
    s.races = [...this.char.races]; s.pick = this.char.pick;
    s.forms = FORMS.filter((f) => this.unlocked.has(f.id)).map((f) => f.id);
    s.form = this.bankai ? this.formId : "";
  }
  /** The soul reforms at the spawn point (or the bed), after the death animation. */
  /** The death animation is over. An Inner World trial is simply lost; anywhere else the player's belongings drop in a
   *  crate where they fell (a breach lets them out first, its progress kept) and they choose: respawn or main menu. */
  fallen() {
    if (this.inner) { this.respawn(); return; }
    if (this.dungeon) this.exitBreach(false, true);
    this.boat = false; this.sleeping = null;
    this.dropBelongings();
    this.deadWait = true; this.p.vx = this.p.vy = 0;
  }
  /** Dead and waiting to choose: respawn, or leave to the main menu (the screen shows the choice). */
  deadWait = false;
  /** Everything in the pack except what is bound to the player (the race's own weapon, the pick), out of the pack. */
  private takeBelongings(): [Item, number][] {
    this.returnHand();
    const out: [Item, number][] = [];
    this.bag.cells.forEach((c, i) => { if (!c || Game.bound(c.id) || !isItem(c.id)) return; out.push([c.id, c.n]); this.bag.cells[i] = null; });
    this.bag.touch();
    const hs = this.hammerCell; if (hs && isItem(hs.id)) { out.push([hs.id, hs.n]); this.hammerCell = null; }
    return out;
  }
  dropBelongings() {
    const items = this.takeBelongings(), p = this.p;
    if (!items.length) return;
    const tx = Math.floor((p.x + 6) / TS), ty = Math.floor((p.y + 20) / TS);
    if (this.net) { this.net.crate(tx, ty, items); return; }
    if (!this.makeCrate(tx, ty, this.playerName, items)) for (const [item, n] of items) this.drops.push({ x: p.x + 6, y: p.y + 10, vy: -120, item, n, wait: 1 });
  }
  /** The name this player goes by (shown on their crate). */
  playerName = "Your";
  /** Crates of belongings left by fallen players (host or single player): their chest key and when they crumble. */
  crates: { key: string; x: number; y: number; realm: Realm; until: number }[] = [];
  /** Crates as this player knows them: seconds left (a guest hears it from the host). */
  crateLeft = new Map<string, number>();
  /** Put a crate of belongings at (x, y) or the nearest open spot on the ground below. Host or single player only. */
  makeCrate(x: number, y: number, name: string, items: [Item, number][]): boolean {
    if (this.pocket || !items.length) return false;
    let yy = Math.max(1, Math.min(WH - 3, y));
    for (let k = 0; k < 30 && this.solid(x, yy); k++) yy--; // out of the ground
    for (let k = 0; k < 60 && !this.solid(x, yy + 1) && this.get(x, yy + 1) !== WATER; k++) yy++; // down to the floor
    let cx = x; for (const dx of [0, 1, -1, 2, -2, 3, -3]) { const t = this.get(x + dx, yy); if ((t === AIR || REPLACE.has(t) || t === WATER) && !isChest(t)) { cx = x + dx; break; } }
    if (this.solid(cx, yy)) return false;
    this.set(cx, yy, DEATH_CRATE);
    const key = this.tkey(cx, yy), ch = chestFrom(null, CHEST_SIZE[DEATH_CRATE] ?? 60);
    ch.name = `${name === "Your" ? "Your" : `${name}'s`} belongings`;
    const bag = new Bag<Item>(ch.cells as Cell<Item>[], stackMax);
    for (const [item, n] of items) bag.add(item, n);
    this.chests[key] = ch; this.onChest?.(key, ch);
    this.crates.push({ key, x: cx, y: yy, realm: this.realm, until: this.clock + CRATE_LIFE });
    this.crateLeft.set(key, CRATE_LIFE);
    this.burst(cx * TS + 8, yy * TS + 8, 16, "#c8b48a", 140, 0.5, 2, 300);
    return true;
  }
  /** Crates crumble after a minute (or as soon as they are empty), and what is left in them is lost. */
  private updateCrates() {
    if (this.guest) return;
    for (const c of this.crates) {
      if (c.realm !== this.realm) continue;
      const ch = this.chests[c.key], left = c.until - this.clock, empty = !ch || !ch.cells.some((q) => q && q.n > 0);
      this.crateLeft.set(c.key, Math.max(0, left));
      if (left > 0 && !empty && this.get(c.x, c.y) === DEATH_CRATE) continue;
      if (this.get(c.x, c.y) === DEATH_CRATE) { this.set(c.x, c.y, AIR); this.burst(c.x * TS + 8, c.y * TS + 8, 14, "#8a6a3a", 120, 0.6, 2, 300); }
      delete this.chests[c.key]; this.crateLeft.delete(c.key);
      if (this.dialog?.kind === "chest" && this.dialog.id === c.key) this.closeDialog();
      c.until = -1;
    }
    this.crates = this.crates.filter((c) => c.until >= 0);
  }
  /** Drop what the cursor holds (from the inventory) at the player's feet. The race's own weapon cannot be dropped. */
  dropHand(): boolean {
    const h = this.hand, p = this.p;
    if (!h) return false;
    if (Game.bound(h.id) || !isItem(h.id)) { this.say("That stays with you: it is bound to your soul."); return false; }
    this.hand = null;
    this.drops.push({ x: p.x + 6 + p.face * 14, y: p.y + 8, vy: -160, item: h.id, n: h.n, wait: 2.5 });
    this.sfx.play("pick");
    return true;
  }
  respawn() {
    const p = this.p;
    this.deadWait = false;
    if (this.inner) { this.trialLost(); return; }
    if (this.dungeon) { this.exitBreach(false); this.p.hp = Math.max(1, Math.round(this.hpMax * 0.5)); this.say("The breach spits you out, broken but alive."); return; }
    {
      this.say(this.bedSet ? "Your soul reforms at your futon." : "Your soul reforms where you first woke.");
      p.hp = this.hpMax; p.rei = this.maxRei(); this.hazards = []; p.x = this.spawn.x; p.y = this.spawn.y; p.vx = p.vy = 0; p.inv = 2;
      this.bankai = false; this.hollow = 0;
      const b = this.enemies.find(isBoss);
      if (b && this.party <= 1) { this.enemies = this.enemies.filter((e) => !isBoss(e)); this.npcs = this.people(); this.say(`The ${(b.boss ? bossById(b.boss)?.name : undefined) ?? "boss"} fades back into the dark.`); }
    }
  }
  explode(x: number, y: number, rad: number, dmg: number, color: string, friendly: boolean) {
    this.fx({ k: "x", x, y, c: color });
    this.fxMute++; this.burst(x, y, 26, color, 320, 0.6, 4, 60); this.burst(x, y, 10, "#ffffff", 200, 0.3, 3, 0); this.fxMute--;
    this.shake = Math.min(14, this.shake + 7); this.sfx.play("boom");
    if (friendly) { for (const e of this.enemies) if (Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y) < rad + e.w / 2) this.hurtEnemy(e, dmg, e.x + e.w / 2 - x, true); }
    else if (Math.hypot(this.p.x + 6 - x, this.p.y + 14 - y) < rad) this.hurtPlayer(dmg, x);
  }

  aim() {
    const p = this.p;
    const wx = this.mouse.x / this.zoom + this.cam.x, wy = this.mouse.y / this.zoom + this.cam.y;
    const dx = wx - (p.x + p.w / 2), dy = wy - (p.y + 10);
    const l = Math.hypot(dx, dy) || 1;
    return { wx, wy, dx: dx / l, dy: dy / l };
  }

  useAbility(id: AbilityId) {
    if (id === "shunpo") { this.raceMove(); return; } // movement is the race's own now (Shunpo, Sonido, Hirenkyaku)
    if (!this.unlocked.has(id) || (this.cds[id] ?? 0) > 0) return;
    const lvl = this.abilLevelOf(id);
    this.abCur = id; this.abDmg = abilDmg(id, lvl);
    try { this.castAbility(id, lvl); } finally { this.abCur = ""; this.abDmg = 1; }
    if ((this.cds[id] ?? 0) <= 0) return; // not cast (no reiatsu, wrong form...)
    this.cds[id] = (this.cds[id] ?? 0) * abilCd(id, lvl);
    if ((MASTERED as string[]).includes(id)) this.abilXp(id as MasteredId, 1);
    this.comboCast(id);
  }
  private castAbility(id: AbilityId, lvl: number) {
    if (id !== "kaido" && id !== "hollow" && id !== "pick2") this.castT = 0.35; // the casting pose: a hand thrown out at the target
    const p = this.p, a = this.aim(), el = this.z.element, col = ELEMENT_COLOR[el];
    const sp = this.st.spirit;
    const pay = (c0: number) => { const c = c0 * this.st.cost * this.costMod() * (this.unlocked.has("blend") ? 0.8 : 1); if (this.hollow > 0) return true; if (p.rei < c) { this.say("Not enough reiatsu."); return false; } p.rei -= c; return true; };
    const cx = p.x + p.w / 2, cy = p.y + 12, base = Math.atan2(a.dy, a.dx);
    if (id === "wave" && pay(25)) {
      const w = WAVE[el], wn = w.n + (lvl >= 2 ? 1 : 0), spread = w.spread || 0.12;
      for (let i = 0; i < wn; i++) {
        const ang = base + (i - (wn - 1) / 2) * spread;
        this.shoot({ x: cx, y: cy, vx: Math.cos(ang) * w.speed, vy: Math.sin(ang) * w.speed, life: w.life, dmg: (w.n > 1 ? 40 / w.n : 28) * this.mult() * sp, color: col, r: w.r * (this.bankai ? 1.5 : 1), explode: w.explode, home: w.home, shape: "wave", elemental: true });
      }
      this.cds[id] = 0.8; p.face = Math.sign(a.dx) || 1; this.sfx.play("wave");
    } else if (id === "byakurai" && pay(15)) {
      for (const o of lvl >= 2 ? [-0.06, 0.06] : [0]) this.shoot({ x: cx, y: cy, vx: Math.cos(base + o) * 950, vy: Math.sin(base + o) * 950, life: 0.5, dmg: 20 * sp * (this.bankai ? 1.5 : 1), color: "#cfeaff", r: 4, shape: "beam", pierce: lvl >= 1 });
      this.cds[id] = 0.5; this.sfx.play("wave");
    } else if (id === "shakkaho" && pay(22)) {
      for (const o of lvl >= 2 ? [-0.15, 0.15] : [0]) this.shoot({ x: cx, y: cy, vx: Math.cos(base + o) * 430, vy: Math.sin(base + o) * 430, life: 1.6, dmg: 38 * sp * (this.bankai ? 1.5 : 1), color: "#ff3b3b", r: 9, pierce: false, explode: lvl >= 4 ? 110 : lvl >= 1 ? 80 : 62, home: lvl >= 3 });
      this.cds[id] = 1.2; this.sfx.play("wave");
    } else if (id === "rikujo" && pay(20)) {
      let n = 0;
      for (const e of this.enemies) if (Math.hypot(e.x + e.w / 2 - a.wx, e.y + e.h / 2 - a.wy) < (lvl >= 1 ? 140 : 100) + e.w / 2) {
        e.bind = (isBoss(e) ? 1.5 : e.kind === "menos" ? 2.5 : 4.5) * (lvl >= 2 ? 1.5 : 1); n++; this.burst(e.x + e.w / 2, e.y + e.h / 2, 10, "#ffe680", 160, 0.5, 3, 0);
        if (lvl >= 4 && !isBoss(e) && e.kind !== "menos") { const nx = a.wx - e.w / 2 + (n % 3 - 1) * 10, ny = a.wy - e.h / 2; if (!this.hits({ ...e, x: nx, y: ny })) { e.x = nx; e.y = ny; } } // pulled together
      }
      this.cds[id] = n ? 7 : 1; this.say(n ? "Bakudo #61: Rikujokoro!" : "No enemy near your cursor."); if (n) this.sfx.play("heal");
    } else if (id === "kaido" && pay(lvl >= 3 ? 20 : 40)) {
      const heal = 40 + (lvl >= 1 ? 20 : 0);
      p.hp = Math.min(this.hpMax, p.hp + heal); this.cds[id] = 6; this.text(cx, p.y - 6, `+${heal}`, "#7dffa0"); this.sfx.play("heal");
      if (lvl >= 2) this.healT = 4;
      if (lvl >= 4) p.stam = this.st.stamina;
      for (let i = 0; i < 24; i++) this.parts.push({ x: cx + (Math.random() - 0.5) * 20, y: cy + 10, vx: 0, vy: -40 - Math.random() * 120, life: 0.8, color: "#7dffa0", s: 3, g: 0 });
    } else if (id === "bankai") {
      this.transform();
    } else if (id === "cero" && pay(22)) {
      // a Hollow's Cero: plain red until Resurrección, when it takes the shape of their own power
      const res = this.bankai && (this.formId === "res" || this.formId === "segunda"), hp = this.power("hollow"), w = WAVE[hp?.element ?? el];
      if (res) for (let i = 0; i < w.n; i++) { const ang = base + (i - (w.n - 1) / 2) * w.spread; this.shoot({ x: cx, y: cy, vx: Math.cos(ang) * w.speed * 1.2, vy: Math.sin(ang) * w.speed * 1.2, life: w.life, dmg: (w.n > 1 ? 60 / w.n : 44) * this.mult() * sp, color: ELEMENT_COLOR[hp?.element ?? el], r: w.r * 1.3, explode: w.explode, home: w.home, shape: "orb", elemental: true }); }
      else for (const o of lvl >= 2 ? [0, 0.08] : [0]) this.shoot({ x: cx, y: cy, vx: Math.cos(base + o) * 700, vy: Math.sin(base + o) * 700, life: 1.1, dmg: 30 * this.mult() * sp, color: "#ff2347", r: 10, shape: "orb" });
      this.cds[id] = 1; p.face = Math.sign(a.dx) || 1; this.sfx.play("cero"); this.shake = Math.min(10, this.shake + 4);
    } else if (id === "lanza") {
      if (!(this.bankai && this.formId === "segunda")) { this.say("The Lanza only forms in Segunda Etapa."); return; }
      if (!pay(60)) return;
      this.shoot({ x: cx, y: cy, vx: a.dx * 900, vy: a.dy * 900, life: 1.4, dmg: 150 * this.mult() * sp, color: "#39ff8a", r: 9, pierce: false, explode: 110, shape: "beam", elemental: true });
      this.cds[id] = 14; this.shake = 14; this.flash = 0.4; this.say("Lanza del Relámpago!"); this.sfx.play("big");
    } else if (id === "regen") {
      if (!(this.bankai && this.formId === "voll")) { this.say("Licht Regen needs the wings of Vollständig."); return; }
      if (!pay(35)) return;
      const nr = lvl >= 2 ? 16 : 12;
      for (let i = 0; i < nr; i++) this.shoot({ x: a.wx + (i - (nr - 1) / 2) * 14 + (Math.random() - 0.5) * 10, y: a.wy - 260 - Math.random() * 60, vx: (Math.random() - 0.5) * 40, vy: 640, life: 0.9, dmg: 14 * this.mult() * sp, color: "#8fd8ff", r: 4, pierce: false, thru: true, shape: "arrow", elemental: this.unlocked.has("schrift"), wt: "bow" });
      this.cds[id] = 6; this.say("Licht Regen!"); this.sfx.play("wave");
    } else if (id === "sstrike" && pay(50)) {
      // the Schrift itself: three volleys in the shape of the player's letter
      const qp = this.power("quincy"), qe = qp?.element ?? el, w = WAVE[qe], n = w.n * 3;
      for (let i = 0; i < n; i++) { const ang = base + (i - (n - 1) / 2) * Math.max(0.09, w.spread * 0.6); this.shoot({ x: cx, y: cy, vx: Math.cos(ang) * w.speed, vy: Math.sin(ang) * w.speed, life: w.life * 1.2, dmg: 150 / n * this.mult() * sp, color: ELEMENT_COLOR[qe], r: w.r, explode: w.explode, home: w.home, shape: "wave", elemental: true, wt: "bow" }); }
      this.cds[id] = 12; this.shake = 12; this.flash = 0.4; this.say(`${qp?.name ?? "Schrift"}: ${qp?.technique ?? "release"}!`); this.sfx.play("big");
    } else if (id === "hollow") {
      this.hollow = 15 + (lvl >= 1 ? 3 : 0) + (lvl >= 2 ? 3 : 0); this.cds[id] = 45; this.say("Your inner Hollow takes over!"); this.burst(cx, cy, 50, "#1a0005", 300, 0.8, 5, 0); this.burst(cx, cy, 20, "#ff2347", 300, 0.6, 3, 0); this.shake = 10; this.sfx.play("cero");
    } else if (id === "final" && pay(80)) {
      this.shoot({ x: cx, y: cy, vx: a.dx * 760, vy: a.dy * 760, life: 1.6, dmg: 160 * this.mult() * sp, color: col, r: 60, shape: "wave", elemental: true });
      this.cds[id] = 20; this.shake = 16; this.flash = 0.7; this.hitstop = 0.3; this.say(`FINAL ${this.z.technique.toUpperCase()}!`); this.sfx.play("big");
      p.vx -= a.dx * 300; p.vy -= a.dy * 200;
    }
  }

  craft(rc: Recipe, times = 1) {
    if (!this.recs.some((q) => q.id === rc.id)) return this.say("Your kind cannot make that."); // race recipes are checked here, not just hidden
    if (rc.needs && !holds(this.story, rc.needs)) return this.say(`Not yet. First: ${condText(rc.needs)}.`);
    if (rc.know && !this.prog.know.recipes.includes(rc.know)) return this.say("This needs ancient knowledge you have not pieced together yet (see the Journal).");
    if (rc.station && !this.nearStation(rc.station)) return this.say(`Stand near a ${STATION_NAME[rc.station]}.`);
    const isTool = !!rc.item && (!!TOOLS[rc.item.item] || !!WEAPONS[rc.item.item]);
    if (rc.item && isTool && this.inv[rc.item.item] > 0) return this.say("You already have one of those.");
    if (rc.requires && !this.unlocked.has(rc.requires)) return;
    if (rc.ability && this.unlocked.has(rc.ability)) return;
    const cost = Object.entries(rc.cost) as [Item, number][];
    let made = 0;
    for (let i = 0; i < (rc.ability || isTool ? 1 : times); i++) {
      if (cost.some(([k, v]) => this.inv[k] < v)) break;
      let at: number | undefined;
      for (const [k, v] of cost) {
        // an upgraded weapon takes the old one's place
        if (rc.item && WEAPONS[k]) { const c = this.bag.cells.findIndex((q) => q?.id === k); if (c >= 0) at = c; }
        this.inv[k] -= v;
      }
      if (rc.item) this.give(rc.item.item, rc.item.n, at);
      made++;
    }
    if (!made) return this.say("Missing materials.");
    if (rc.ability) {
      this.unlocked.add(rc.ability); this.say(`Learned ${rc.name}!`); this.sfx.play("big");
      if (rc.ability === "shunpo") { const st = this.moveStyle(); this.prog.move[st] = Math.max(this.prog.move[st] ?? 0, 15); }
      this.burst(this.p.x + 6, this.p.y + 12, 40, ELEMENT_COLOR[this.z.element], 260, 0.8, 3, 0);
    } else this.sfx.play("pick");
  }

  nearTile(t: number) {
    const px = Math.floor((this.p.x + 6) / TS), py = Math.floor((this.p.y + 14) / TS);
    for (let y = py - 5; y <= py + 5; y++) for (let x = px - 6; x <= px + 6; x++) if (this.get(x, y) === t) return true;
    return false;
  }
  nearStation(st: Station) { return this.nearTile(st === "shrine" ? SHRINE : st === "bench" ? BENCH : st === "altar" ? RIFTALTAR : FURNACE); }
  nearShrine() { return this.nearTile(SHRINE); }
  /** Break every breakable block around a blast. */
  blast(x: number, y: number) {
    if (this.readOnly) return;
    const cx = Math.floor(x / TS), cy = Math.floor(y / TS);
    for (let ty = cy - 2; ty <= cy + 2; ty++) for (let tx = cx - 2; tx <= cx + 2; tx++) {
      if (Math.hypot(tx - cx, ty - cy) > 2.3 || ty < 0 || ty >= WH - 2) continue;
      const t = this.get(tx, ty);
      if (t !== AIR && t !== SEKKI && t !== SHRINE && t !== HEART && t !== CHEST && t !== TABLET && t !== GARGANTA && t !== SENKAIMON && t !== RELIC && t !== CHESTBOX) this.breakTile(tx, ty, t);
    }
  }
  isNight() { return this.realm === "hueco" || this.time > 0.75 || this.time < 0.25; }
  daylight() { const s = Math.sin((this.time - 0.25) * Math.PI * 2); return Math.max(0.12, Math.min(1, s * 2 + 0.6)); }

  // ---------- inventory ----------
  /** What is in each hotbar cell (read only: the hotbar is the first cells of the pack). */
  get hotbar(): (Slot | null)[] { return this.bag.cells.slice(0, HOTBAR).map((c) => c?.id ?? null); }
  pickups: { item: Item; n: number; t: number }[] = [];
  private invView(): Record<Item, number> {
    const get = (k: string) => (isItem(k) ? this.bag.count(k) + (this.hand?.id === k ? this.hand.n : 0) : undefined);
    return new Proxy({} as Record<Item, number>, {
      get: (_, k) => (typeof k === "string" ? get(k) : undefined),
      set: (_, k, v) => {
        if (typeof k !== "string" || !isItem(k) || typeof v !== "number" || !Number.isFinite(v)) return true;
        const cur = get(k) ?? 0, want = Math.max(0, Math.floor(v));
        if (want > cur) this.store(k, want - cur);
        else if (want < cur) {
          this.bag.prefer = this.sel;
          let left = cur - want - this.bag.remove(k, cur - want);
          if (left > 0 && this.hand?.id === k) { const t = Math.min(left, this.hand.n); this.hand.n -= t; left -= t; if (this.hand.n <= 0) this.hand = null; }
        }
        return true;
      },
      has: (_, k) => typeof k === "string" && isItem(k),
      ownKeys: () => [...ITEMS],
      getOwnPropertyDescriptor: (_, k) => (typeof k === "string" && isItem(k) ? { enumerable: true, configurable: true, writable: true, value: get(k) } : undefined),
    });
  }
  /** Things worth keeping at hand go to an empty hotbar cell first; materials go to the pack. */
  private handy(item: Item) {
    return PLACE[item] !== undefined || !!TOOLS[item] || !!WEAPONS[item] || ["beacon", "respec", "bait", "horn", "elixir", "candy", "bomb", "gkey", "butterfly", "ginto", "ember", "inscription", "mushroom", "boat"].includes(item);
  }
  /** Put items in the pack (an empty cell from `at` first, if given). What does not fit falls at the player's feet. */
  private store(item: Item, n: number, at?: number) {
    const left = this.bag.add(item, n, at ?? (this.handy(item) ? 0 : HOTBAR));
    if (left > 0) {
      this.drops.push({ x: this.p.x + 2, y: this.p.y + 4, vy: -120, item, n: left, wait: 1.2 });
      if ((this.cds["full"] ?? 0) <= 0) { this.cds["full"] = 3; this.say("Your pack is full."); }
    }
  }
  give(item: Item, n: number, at?: number) {
    if (!(n > 0)) return;
    this.store(item, n, at);
    const ex = this.pickups.find((q) => q.item === item);
    if (ex) { ex.n += n; ex.t = 2.5; } else { this.pickups.unshift({ item, n, t: 2.5 }); if (this.pickups.length > 6) this.pickups.pop(); }
  }
  /** Put a hotbar thing into hotbar cell `i` (swapping with what was there). Kept for older callers; the UI moves cells directly. */
  assign(i: number, s: Slot | null) {
    if (i < 0 || i >= HOTBAR || !s) return;
    const j = this.bag.cells.findIndex((c) => c?.id === s);
    if (j < 0 || j === i) return;
    const a = this.bag.cells[i] ?? null; this.bag.cells[i] = this.bag.cells[j] ?? null; this.bag.cells[j] = a; this.bag.touch();
  }

  // ---------- slot screens: the pack, and an open chest ----------
  /** Soul-bound things stay with the player: they never go into a chest. */
  static bound(id: Slot) { return id === "sword" || id === "pick" || id === "claws" || id === "kojaku"; }
  /** The open chest's cells as a Bag (it edits the chest's own cells). */
  private chestBag(): Bag<Slot> | null { const c = this.openedChest(); return c ? new Bag<Slot>(c.cells as Cell<Slot>[], stackMax) : null; }
  /** A click on a cell of the pack ("pack") or the open chest ("chest"). `full` is the left button; `shift` moves the whole cell across. */
  slotClick(where: "pack" | "chest" | "hammer", i: number, full = true, shift = false) {
    if (where === "hammer") { this.hammerClick(); return; }
    const d = this.dialog;
    if (where === "chest") {
      const ch = this.openedChest();
      if (!ch || !d) return;
      const cell = ch.cells[i] ?? null;
      if (this.net) { // a shared chest lives on the host: ask it, items move when it says yes
        if (this.hand && !Game.bound(this.hand.id)) { const h = this.hand; this.hand = null; this.net.chestPut(d.id, h.id as Item, h.n, i); this.sfx.play("pick"); }
        else if (!this.hand && cell) { const n = shift || full ? cell.n : Math.ceil(cell.n / 2); if (this.bag.room(cell.id) >= n) this.net.chestTake(d.id, cell.id, n, i); else this.say("Your pack is full."); }
        return;
      }
      const cb = this.chestBag()!;
      if (shift && !this.hand) quickMove(cb, i, this.bag, () => true, HOTBAR);
      else this.hand = clickCell(cb, i, this.hand, full, (id) => !Game.bound(id));
      this.onChest?.(d.id, ch); this.sfx.play("pick");
      return;
    }
    if (shift && !this.hand) {
      const cb = this.chestBag(), c = this.bag.cells[i];
      if (cb && c && !Game.bound(c.id) && d) {
        if (this.net) { const n = Math.min(c.n, cb.room(c.id)); if (n > 0) { this.bag.cells[i] = c.n - n > 0 ? { id: c.id, n: c.n - n } : null; this.bag.touch(); this.net.chestPut(d.id, c.id as Item, n); } }
        else { quickMove(this.bag, i, cb, (id) => !Game.bound(id)); this.onChest?.(d.id, this.openedChest()!); }
      } else if (c) { // no chest: hop between the hotbar and the pack
        const to = new Bag<Slot>(i < HOTBAR ? this.bag.cells.slice(HOTBAR) : this.bag.cells.slice(0, HOTBAR), stackMax);
        const moved = quickMove(this.bag, i, to);
        if (moved) { const off = i < HOTBAR ? HOTBAR : 0; to.cells.forEach((q, k) => { this.bag.cells[off + k] = q; }); this.bag.touch(); }
      }
      this.sfx.play("pick"); return;
    }
    this.hand = clickCell(this.bag, i, this.hand, full);
    this.sfx.play("pick");
  }
  /** Put the cursor's stack back in the pack (closing a slot screen never loses it). */
  returnHand() {
    const h = this.hand;
    if (!h) return;
    this.hand = null;
    if (h.id === "sword" || h.id === "pick") { const left = this.bag.add(h.id, h.n, 0); if (left) this.bag.cells.push({ id: h.id, n: left }); }
    else this.store(h.id, h.n);
  }

  // ---------- update ----------
  update(dt: number) {
    if (this.paused) return;
    if ((this.exploreT -= dt) <= 0 && !this.pocket) { this.exploreT = 0.25; this.explore(); }
    this.shake = Math.max(0, this.shake - dt * 28); this.flash = Math.max(0, this.flash - dt);
    for (const q of this.pickups) q.t -= dt;
    this.pickups = this.pickups.filter((q) => q.t > 0);
    const note = this.notes[0];
    if (note && (note.t -= dt) <= 0) this.notes.shift();
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    for (const q of this.speech) q.life -= dt;
    this.speech = this.speech.filter((q) => q.life > 0);
    if (this.cine) { // a boss cinematic: everyone holds still while spiritual energy gathers where the camera looks
      this.mouse.down = false; this.mouse.right = false;
      const c0 = this.cine, k0 = 1 - c0.t / c0.dur;
      if (Math.random() < dt * (c0.kind === "kyoru" ? 70 : 50)) { const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 60 * (1 - k0); this.parts.push({ x: c0.x + Math.cos(a) * r, y: c0.y + Math.sin(a) * r, vx: -Math.cos(a) * 80, vy: -Math.sin(a) * 80, life: 0.5, color: Math.random() < 0.6 ? "#a45cff" : "#e2c4ff", s: 2, g: 0 }); }
    }
    const p = this.p, dead = this.deadT > 0 || this.deadWait, k = dead || this.cine || this.sleeping ? new Set<string>() : this.keys;
    if (this.deadT > 0) { // falling, kneeling, lying still, fading: no control until the soul reforms
      this.deadT -= dt; p.vx *= 0.85; this.mouse.down = false; this.mouse.right = false;
      if (this.deadT > 0.4 && this.deadT < 0.45) for (let i = 0; i < 20; i++) this.parts.push({ x: p.x + Math.random() * 16 - 2, y: p.y + 20 + Math.random() * 8, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 50, life: 1, color: "#e8f6ff", s: 2, g: -20 });
      if (this.deadT <= 0) { this.deadT = 0; this.fallen(); }
    }
    if (this.deadWait) { p.vx = 0; p.inv = 9; p.hp = 0; this.mouse.down = false; this.mouse.right = false; } // waiting for "Respawn" or "Main menu"
    if (this.sleeping) this.updateSleep(dt);
    // guarding: hold the right button with a blade or claws (not a bow)
    const guardW = weaponOf(this.hotbar[this.sel]);
    p.block = !dead && !!this.mouse.right && !this.dialog && p.swing <= 0 && p.stam > 0 && (this.hotbar[this.sel] === "sword" || (!!guardW && guardW.type !== "bow"));
    if (this.guardBrokenT > 0) { this.guardBrokenT -= dt; p.block = false; } // a broken guard cannot go up at once
    if (p.block && !this.wasBlock) this.blockAt = this.clock; // the moment the guard rises: a parry if a blow lands now
    this.wasBlock = !!p.block;
    if (p.block) { p.stam = Math.max(0, p.stam - 8 * dt); p.stamT = 0.8; }
    this.counterT = Math.max(0, this.counterT - dt); this.moveStrikeT = Math.max(0, this.moveStrikeT - dt);
    if (this.counterT > 0 && Math.random() < dt * 20) this.parts.push({ x: p.x + 6 + (Math.random() - 0.5) * 18, y: p.y + 4 + Math.random() * 22, vx: 0, vy: -50, life: 0.3, color: "#9fe8ff", s: 2, g: 0 }); // a counter is ready
    if ((this.moveChain.t -= dt) <= 0) this.moveChain.n = 0;
    if (p.ground) { this.airDodge = true; this.airHits = 0; }
    if (this.dodgeT > 0 && (this.dodgeT -= dt) <= 0) { // where did the dodge end? behind a foe that faces away: an opening
      for (const e of this.enemies) if (Math.abs(e.x + e.w / 2 - (p.x + 6)) < e.w / 2 + 50 && Math.abs(e.y + e.h - (p.y + p.h)) < 60 && Math.sign(p.x + 6 - (e.x + e.w / 2)) === -Math.sign(e.face || 1)) {
        this.counterT = COUNTER_TIME; this.text(p.x + 6, p.y - 14, "OPENING", "#9fe8ff"); break;
      }
    }
    this.castT = Math.max(0, this.castT - dt);
    if (this.morph && (this.morph.t -= dt) <= 0) this.morph = null;
    this.swapT = Math.max(0, this.swapT - dt);
    if (this.cine && (this.cine.t -= dt) <= 0) this.endCine();
    const prev = this.time;
    this.time = (this.time + dt / 600) % 1;
    if (prev < 0.25 && this.time >= 0.25) { this.day++; if (this.invasion) { this.invasion = false; this.say("The Hollow Invasion is over."); } this.say(`Day ${this.day} dawns.`); }
    if (prev < 0.75 && this.time >= 0.75) {
      if (this.day >= 2 && this.realm === "living" && this.r() < 0.3) { this.invasion = true; this.say("The sky bleeds red... a Hollow Invasion!"); this.sfx.play("cero"); }
      else this.say("Night falls. Hollows roam.");
    }
    for (const id in this.cds) this.cds[id] = Math.max(0, (this.cds[id] ?? 0) - dt);
    p.inv = Math.max(0, p.inv - dt); p.dash = Math.max(0, p.dash - dt); p.comboT = Math.max(0, p.comboT - dt);
    if (this.hollow > 0) { this.hollow = Math.max(0, this.hollow - dt); if (this.abilLevelOf("hollow") >= 4) p.hp = Math.min(this.hpMax, p.hp + this.hpMax * 0.02 * dt); }
    if (this.healT > 0) { this.healT -= dt; p.hp = Math.min(this.hpMax, p.hp + 5 * dt); }
    if (this.combo && (this.combo.t -= dt) <= 0) this.combo = null;
    const maxRei = this.maxRei();
    const form = this.bankai ? formById(this.formId) : undefined;
    if (this.bankai) { p.rei -= (this.formId === "true" ? 2.5 : this.formId === "segunda" || this.formId === "voll" ? 5 : 4) * this.st.drain * dt; if (p.rei <= 0) { p.rei = 0; this.bankai = false; this.say(`Out of reiatsu: ${form?.name ?? "Bankai"} fades.`); } }
    else p.rei = Math.min(maxRei, p.rei + 7 * (this.unlocked.has("haori") ? 1.5 : 1) * this.st.reiRegen * dt);
    p.hp = Math.min(this.hpMax, p.hp + ((this.unlocked.has("charm") ? 2 : 0.8) + (this.warm ? 2.5 : 0) + this.st.hpRegen + (form?.race === "hollow" ? 1.5 : 0)) * dt);
    const held = this.hotbar[this.sel] ?? null, heldW = weaponOf(held);
    // a soul with two natures hits harder for a moment after changing between them
    if (heldW?.race && heldW.race !== this.lastRace) { if (this.lastRace && this.char.races.length > 1 && this.char.races.includes(heldW.race)) { this.swapT = 3; this.text(p.x + 6, p.y - 10, "Resonance", "#ffd23c"); } this.lastRace = heldW.race; }
    const moving = k.has("a") || k.has("d") || k.has("arrowleft") || k.has("arrowright");
    const sprint = k.has("shift") && moving && p.stam > 0 && !p.aim;
    if (sprint) { p.stam = Math.max(0, p.stam - 22 * dt); p.stamT = 0.6; }
    else if ((p.stamT -= dt) <= 0) p.stam = Math.min(this.st.stamina, p.stam + this.st.stamRegen * dt);
    const speed = (this.bankai ? 260 : 190) * this.st.speed * (sprint ? 1.45 : 1) * (p.aim ? 0.45 : 1) * (heldW?.perk === "swift" ? 1.08 : 1);
    let dir = 0;
    if (k.has("a") || k.has("arrowleft")) dir -= 1;
    if (k.has("d") || k.has("arrowright")) dir += 1;
    const jump = k.has(" ") || k.has("w") || k.has("arrowup");
    if (p.dash <= 0) {
      p.vx += (dir * speed - p.vx) * Math.min(1, dt * (p.ground ? 14 : 6));
      if (dir && p.swing <= 0) p.face = dir;
      if (jump && p.ground) {
        p.vy = this.bankai ? -520 : -470; this.sfx.play("jump"); this.jumpT = 0.16;
        const under = TILE_COLOR[this.get(Math.floor((p.x + 6) / TS), Math.floor((p.y + 30) / TS))] ?? "#bbbbbb";
        for (let i = 0; i < 6; i++) this.parts.push({ x: p.x + 6 + (i - 2.5) * 3, y: p.y + 28, vx: (i - 2.5) * 22, vy: -10 - Math.random() * 20, life: 0.3, color: under, s: 2, g: 120 });
      }
      else if (jump && !this.jumpHeld && !p.ground && (p.jumps > 0 || this.winged())) {
        p.jumps--; p.vy = -430; this.sfx.play("jump");
        for (let i = -3; i <= 3; i++) this.parts.push({ x: p.x + 6 + i * 4, y: p.y + 29, vx: i * 12, vy: 10, life: 0.35, color: ELEMENT_COLOR[this.z.element], s: 3, g: 0 });
      }
      if (!jump && p.vy < -200) p.vy = -200;
      if (jump && this.winged() && p.vy > 70) p.vy = 70; // wings: hold jump to glide
      const wet = this.get(Math.floor((p.x + 6) / TS), Math.floor((p.y + 18) / TS)) === WATER;
      if (wet) { // swimming: slow sinking, hold jump to rise, a splash on the way in
        if (!this.inWater && p.vy > 200) { this.burst(p.x + 6, p.y + 18, 14, "#bfe6ff", 160, 0.5, 2, 500); this.sfx.play("dig_soft"); }
        p.vy = Math.min(p.vy + 420 * dt, 130); if (jump) p.vy = Math.max(-230, p.vy - 1100 * dt); p.vx *= 1 - Math.min(1, dt * 3); p.jumps = Math.max(p.jumps, 1);
      } else p.vy = Math.min(p.vy + 1500 * dt, 900);
      this.inWater = wet;
      if (this.boat) this.sail(dt, dir, jump);
    } else if (this.hirenT <= 0) { // a dodge or a flash step leaves afterimages; Hirenkyaku leaves its own trail (below)
      this.ghosts.push({ x: p.x, y: p.y, face: p.face, life: 0.3, ...(this.dashColor ? { color: this.dashColor } : {}) });
    }
    this.jumpHeld = jump;
    if (this.hirenT > 0) { // Hirenkyaku: carried on a plate of reishi, no falling while it lasts
      this.hirenT -= dt; p.vx = this.hirenDir.x * 620; p.vy = this.hirenDir.y * 620;
      if (Math.random() < 0.5) this.parts.push({ x: p.x + 6 + (Math.random() - 0.5) * 22, y: p.y + 30, vx: -this.hirenDir.x * 40, vy: -10 - Math.random() * 20, life: 0.4, color: Math.random() < 0.5 ? "#9fe8ff" : "#ffffff", s: 1, g: -20 }); // reishi motes lifting off the plate
    }
    const vy0 = p.vy, wasGround = p.ground;
    this.move(p, dt);
    if (p.ground) p.jumps = 1;
    const feet = TILE_COLOR[this.get(Math.floor((p.x + 6) / TS), Math.floor((p.y + 30) / TS))] ?? "#bbbbbb";
    if (p.ground && !wasGround && vy0 > 200) this.landT = Math.min(0.16, 0.06 + vy0 / 6000);
    if (this.landT > 0) this.landT -= dt;
    if (this.jumpT > 0) this.jumpT -= dt;
    if (p.ground && !wasGround && vy0 > 320) for (let i = 0; i < 8; i++) this.parts.push({ x: p.x + 6, y: p.y + 27, vx: (Math.random() - 0.5) * 140, vy: -Math.random() * 50, life: 0.4, color: feet, s: 2, g: 200 });
    if (p.ground && Math.abs(p.vx) > 120 && Math.random() < dt * 14) this.parts.push({ x: p.x + 6 - p.face * 4, y: p.y + 27, vx: -p.face * 30, vy: -20 - Math.random() * 30, life: 0.35, color: feet, s: 2, g: 150 });
    if ((this.bankai || this.hollow > 0) && Math.random() < dt * 45) this.parts.push({ x: p.x - 2 + Math.random() * 16, y: p.y + 26, vx: (Math.random() - 0.5) * 20, vy: -50 - Math.random() * 90, life: 0.6, color: this.hollow > 0 ? "#ff2347" : ELEMENT_COLOR[this.z.element], s: 3, g: -60 });
    for (const gh of this.ghosts) gh.life -= dt;
    this.ghosts = this.ghosts.filter((gh) => gh.life > 0);
    for (const gh of this.remoteGhosts) gh.life -= dt;
    this.remoteGhosts = this.remoteGhosts.filter((gh) => gh.life > 0);
    this.craftT -= dt;
    if (this.craftT <= 0) {
      this.craftT = 1;
      this.warm = this.nearTile(CAMPFIRE);
      for (const r of this.recs) {
        if (!r.ability || this.told.has(r.id) || this.unlocked.has(r.ability) || (r.requires && !this.unlocked.has(r.requires)) || !holds(this.story, r.needs)) continue;
        if ((Object.entries(r.cost) as [Item, number][]).some(([k, v]) => this.inv[k] < v)) continue;
        this.told.add(r.id); this.say(`You can now forge ${r.name}${r.station === "shrine" ? " at a shrine" : ""}.`);
      }
    }
    p.anim += dt * Math.abs(p.vx) / 190;
    if (p.dash <= 0 && Math.abs(p.vx) > 400) p.vx *= 0.8;
    if (p.y > WH * TS) { p.x = this.spawn.x; p.y = this.spawn.y; }

    // use item
    const a = this.aim();
    const slot = this.hotbar[this.sel] ?? null;
    const click = this.mouse.down && !this.prevDown, released = !this.mouse.down && this.prevDown;
    this.prevDown = this.mouse.down;
    if ((this.mouse.right && !this.prevRight) || this.rightTaps > 0) this.rightClick();
    this.rightTaps = 0;
    this.prevRight = !!this.mouse.right;
    const wpn = weaponOf(slot);
    if (wpn?.type === "bow" && slot) this.useBow(wpn, slot, dt, click, released); else { p.aim = false; p.charge = 0; }
    if (p.swing > 0) p.swing -= dt;
    const shikai = this.unlocked.has("shikai");
    if (this.mouse.down && slot) {
      if (wpn) {
        if (wpn.type !== "bow" && p.swing <= 0) {
          const len = COMBO_LEN[wpn.type] ?? 3; // each weapon has its own chain; the last swing is the heavy finisher
          p.combo = p.comboT > 0 ? (p.combo + 1) % len : 0;
          const fin = p.combo === len - 1;
          const bk = this.bladeBankai(slot);
          const dur = (fin ? 1.4 : 1) / (wpn.speed * this.st.atkSpeed) * (this.bankai ? 0.75 : 1) / (bk?.speed ?? 1);
          p.swing = p.swingDur = dur; p.swingA = Math.atan2(a.dy, a.dx); p.swingDir = p.combo % 2 === 1 ? -1 : 1;
          p.swingHit = new Set(); p.face = Math.sign(a.dx) || 1; p.comboT = dur + 0.4; this.sfx.play("swing");
          // a swing straight out of a race burst is a dash strike; a finisher on the ground with [W] held launches
          this.swingMods = { dash: this.moveStrikeT > 0, launch: fin && p.ground && (this.keys.has("w") || this.keys.has("arrowup")) };
          if (this.swingMods.dash) { p.vx = p.face * 420; this.moveStrikeT = 0; }
          if (fin) {
            p.vx += a.dx * 240;
            if (this.imbued(slot)) this.shoot({ x: p.x + 6, y: p.y + 12, vx: a.dx * 430, vy: a.dy * 430, life: 0.35, dmg: 9 * this.mult() * this.st.spirit, color: ELEMENT_COLOR[this.z.element], r: 9, shape: "wave", elemental: true });
          }
          // each Bankai fights its own way: a storm of blade petals, or a wave of its element with every cut
          const style = bladeStyle(this.z);
          if (bk && style.bankai === "storm") for (let i = 0; i < 5; i++) { const ang = Math.atan2(a.dy, a.dx) + (i - 2) * 0.22; this.shoot({ x: p.x + 6, y: p.y + 12, vx: Math.cos(ang) * 380, vy: Math.sin(ang) * 380, life: 0.45, dmg: 5 * this.mult() * this.st.spirit, color: ELEMENT_COLOR[this.z.element], r: 4, shape: "orb", elemental: true }); }
          if (bk && style.bankai === "aura" && !fin && this.formId !== "true") this.shoot({ x: p.x + 6, y: p.y + 12, vx: a.dx * 460, vy: a.dy * 460, life: 0.4, dmg: 9 * this.mult() * this.st.spirit, color: ELEMENT_COLOR[this.z.element], r: 9, shape: "wave", elemental: true });
          if (bk && style.bankai === "heavy" && fin) { this.shake = Math.min(12, this.shake + 5); this.explode(p.x + 6 + a.dx * 40, p.y + 12 + a.dy * 40, 50, 18 * this.mult(), ELEMENT_COLOR[this.z.element], true); }
          // True Bankai: every swing throws the blade's element
          if (this.bankai && this.formId === "true" && slot === "sword" && !fin) this.shoot({ x: p.x + 6, y: p.y + 12, vx: a.dx * 520, vy: a.dy * 520, life: 0.5, dmg: 14 * this.mult() * this.st.spirit, color: ELEMENT_COLOR[this.z.element], r: 11, shape: "wave", elemental: true });
        }
      } else if (slot === "elixir" || slot === "candy" || slot === "ginto") {
        if (click && this.inv[slot] > 0 && (this.cds["potion"] ?? 0) <= 0) {
          this.inv[slot]--; this.cds["potion"] = slot === "elixir" ? 8 : 4; this.sfx.play("heal");
          if (slot === "ginto") this.burst(p.x + 6, p.y + 4, 20, "#bfe9ff", 180, 0.5, 2, -40);
          if (slot === "elixir") { p.hp = Math.min(this.hpMax, p.hp + 60); this.text(p.x + 6, p.y - 6, "+60", "#ff7aa5"); }
          else { p.rei = maxRei; this.text(p.x + 6, p.y - 6, "reiatsu full", "#7dffa0"); }
          this.burst(p.x + 6, p.y + 12, 16, ITEM_COLOR[slot], 140, 0.6, 3, -80);
        }
      } else if (slot === "bomb") {
        if (click && this.inv.bomb > 0 && (this.cds["bomb"] ?? 0) <= 0) {
          this.inv.bomb--; this.cds["bomb"] = 0.6; this.sfx.play("swing");
          this.shoot({ x: p.x + 6, y: p.y + 8, vx: a.dx * 380, vy: a.dy * 380 - 80, life: 1.6, dmg: 40, color: "#ffb02b", r: 5, pierce: false, explode: 56, bomb: true });
        }
      } else if (slot === "boat") {
        if (click && (this.cds["boat"] ?? 0) <= 0) { this.cds["boat"] = 0.5; if (this.boat) this.leaveBoat(); else this.boardBoat(); }
      } else if (slot === "respec") {
        if (click && this.inv.respec > 0) this.useRespec();
      } else if (slot === "mushroom" && click && this.inv.mushroom > 0 && (this.cds["eat"] ?? 0) <= 0 && p.hp < this.hpMax) {
        this.inv.mushroom--; this.cds["eat"] = 0.5; p.hp = Math.min(this.hpMax, p.hp + 8); this.text(p.x + 6, p.y - 6, "+8", "#ff7aa5"); this.sfx.play("heal");
      } else if (slot === "ember" || slot === "inscription") {
        if (click && this.inv[slot] > 0 && (this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 0.6; if (slot === "ember") this.useEmber(); else this.readInscription(); }
      } else if (slot === "butterfly") {
        if (click && this.inv.butterfly > 0 && (this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 1.2; this.say(this.nearestGate()); }
      } else if (slot === "gkey") {
        if (click && this.inv.gkey > 0 && (this.cds["key"] ?? 0) <= 0) { this.cds["key"] = 1; this.useKey(); }
      } else if (slot === "bait" || slot === "horn" || slot === "beacon") {
        if (click && this.inv[slot] > 0) this.summon(slot);
      } else if (this.pocket) {
        // nothing is dug or built in a private place
      } else {
        const tx = Math.floor(a.wx / TS), ty = Math.floor(a.wy / TS);
        const reach = Math.hypot(tx * TS + 8 - (p.x + 6), ty * TS + 8 - (p.y + 14)) < TS * 6.5;
        const tool = toolOf(slot);
        if (this.readOnly && reach && (tool || slot === "hammer" || (slot !== "pick" && slot !== "sword" && PLACE[slot] !== undefined))) { if (click) this.noteReadOnly(); }
        else if (slot === "hammer") { if (reach) this.hammerWork(tx, ty, click, dt); }
        else if (reach && tool) {
          const t = this.get(tx, ty);
          const need = BLOCK[t]?.tier ?? 0;
          if (t === SEKKI && tool.tier < 3) {
            if ((this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 4; this.say("Sekkiseki only yields to a Reishi Pickaxe or better."); }
          } else if (need && tool.tier < need && !tool.all) {
            if ((this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 4; this.say(`${BLOCK[t]!.name} needs ${need >= 3 ? "a Reishi" : need >= 2 ? "an Iron" : "a Stone"} Pickaxe or better.`); }
          } else if (t !== AIR && t !== TABLET && t !== WATER && ty >= 0 && ty < WH - 2) {
            if (this.mine.x !== tx || this.mine.y !== ty) this.mine = { x: tx, y: ty, p: 0 };
            const power = tool.all || tool.kind === (TOOL_CLASS[t] ?? "pick") ? tool.power : 0.5;
            this.mine.p += dt * power * (this.bankai ? 2 : 1) * (this.unlocked.has("pick2") ? 2 : 1) / (HARD[t] ?? 0.5);
            if ((t === LOG || t === QUARTZ) && (this.cds["chop"] ?? 0) <= 0) { this.cds["chop"] = 0.2; this.chop(tx, ty); }
            if (Math.random() < 0.35) { this.parts.push({ x: tx * TS + 8, y: ty * TS + 8, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 120, life: 0.3, color: TILE_COLOR[t] ?? "#fff", s: 2, g: 300 }); this.sfx.play("mine"); }
            if (this.mine.p >= 1) {
              if (this.net) { const k = `${tx},${ty}`; this.mine = { x: -1, y: -1, p: 0 }; if (!this.asked.has(k)) { this.asked.add(k); this.net.dig(tx, ty, t); } }
              else this.breakTile(tx, ty, t);
            }
          }
        } else if (reach && slot !== "pick" && slot !== "sword") {
          const item = slot, tile = PLACE[item], cur = this.get(tx, ty);
          const door = tile !== undefined && DOORS.has(tile), above = this.get(tx, ty - 1);
          const futonOk = tile !== BED || ((this.get(tx + 1, ty) === AIR || REPLACE.has(this.get(tx + 1, ty))) && this.solid(tx + 1, ty + 1));
          if (tile !== undefined && this.inv[item] > 0 && (cur === AIR || REPLACE.has(cur)) && (!door || above === AIR || REPLACE.has(above)) && futonOk) {
            const near = this.supportAt(tx, ty);
            const over = (b: Body) => tx * TS < b.x + b.w && tx * TS + TS > b.x && ty * TS < b.y + b.h && ty * TS + TS > b.y;
            if (near && !(SOLID.has(tile) && ((!door && over(p)) || this.enemies.some(over))) && this.net) {
              const k = `${tx},${ty}`;
              if (click && !this.asked.has(k)) { this.asked.add(k); this.net.place(tx, ty, item); }
            } else if (near && !(SOLID.has(tile) && ((!door && over(p)) || this.enemies.some(over)))) {
              this.set(tx, ty, tile); this.inv[item]--; this.sfx.play("break");
              if (door) this.set(tx, ty - 1, tile);
              if (tile === BED) { this.set(tx + 1, ty, FUTON_R); this.say("Right click the futon to make it your spawn point; at night, to sleep."); }
            }
          }
        }
      }
    }
    if (!this.mouse.down || !toolOf(slot)) this.mine.p = Math.max(0, this.mine.p - dt * 2);

    // sword hits
    if (p.swing > 0 && wpn) {
      const imbued = this.imbued(slot), ml = 1 + masteryLevel(this.rpg.mastery[wpn.type]) * 0.02;
      const bk = this.bladeBankai(slot);
      const fin = p.combo === (COMBO_LEN[wpn.type] ?? 3) - 1;
      const reach = (wpn.range + (slot === "sword" && shikai ? 14 : 0)) * (this.bankai ? (bk ? bk.reach * 1.15 : 1.3) : 1) * (this.z.element === "light" ? 1.2 : 1) * (fin ? 1.25 : 1);
      const cx = p.x + p.w / 2, cy = p.y + 12;
      for (const e of this.enemies) {
        if (p.swingHit.has(e)) continue;
        const nx = Math.max(e.x, Math.min(cx, e.x + e.w)), ny = Math.max(e.y, Math.min(cy, e.y + e.h));
        const d = Math.hypot(nx - cx, ny - cy);
        if (d > reach) continue;
        const ea = Math.atan2(e.y + e.h / 2 - cy, e.x + e.w / 2 - cx) - p.swingA;
        if (d > 16 && Math.abs(Math.atan2(Math.sin(ea), Math.cos(ea))) > 1.5) continue;
        p.swingHit.add(e);
        const counter = this.counterT > 0;
        const crit = counter || Math.random() < this.st.crit + (this.unlocked.has("lurecharm") ? 0.08 : 0) + (this.unlocked.has("ink") ? 0.06 : 0);
        const air = !p.ground && this.airHits < AIR_HITS;
        let dealt = wpn.dmg * this.mult() * this.st.melee * ml * (bk?.dmg ?? 1) * (fin ? 1.8 + this.st.finisher : 1) * (0.85 + Math.random() * 0.3) * (crit && !counter ? 2 : 1);
        if (counter) { dealt *= COUNTER_MULT * 1.5; this.counterT = 0; this.text(e.x + e.w / 2, e.y - 16, "COUNTER", "#9fe8ff"); }
        if (this.swingMods.dash) dealt *= 1.4;
        if (air) dealt *= 1.1;
        const po = dealt * (POSTURE_PER_DMG[wpn.type] ?? 0.5) * (fin ? 2 : 1) * (this.swingMods.dash ? 1.5 : 1) * (counter ? 2 : 1);
        this.hurtEnemy(e, dealt, Math.cos(p.swingA), imbued, crit, { po, heavy: fin || counter });
        if (!isBoss(e) && e.kind !== "menos") {
          if (this.swingMods.launch) { e.vy = -470; e.air = 1.6; this.text(e.x + e.w / 2, e.y - 10, "LAUNCH", "#ffffff"); this.comboStart("reaper", e); }
          else if (air && (e.air ?? 0) > 0) { e.vy = Math.min(e.vy, -150); e.air = 0.8; } // juggled in the air
        }
        if (air) { p.vy = Math.min(p.vy, -60); this.airHits++; } // an aerial combo holds you up, for a few hits
        this.comboMelee(e, wpn.type, air, dealt);
        if (this.moveStyle() === "sonido" && moveStats("sonido", this.moveLevelOf("sonido")).refund && this.clock - this.lastMoveT < 1.2) this.cds["move"] = 0; // Sonido comes back on a hit
        this.rpg.mastery[wpn.type] = (this.rpg.mastery[wpn.type] ?? 0) + 1;
        if (wpn.perk === "leech") p.hp = Math.min(this.hpMax, p.hp + dealt * 0.06);
        else if (wpn.perk === "bleed") e.dot = 3;
        else if (wpn.perk === "chill") e.slow = 2;
        else if (wpn.perk === "drain") p.rei = Math.min(maxRei, p.rei + 3);
        if (fin || crit) this.hitstop = 0.05;
      }
    }

    // projectiles (each screen plays its own impacts, so nothing from here is sent)
    this.fxMute++;
    for (const pr of this.projs) {
      if (pr.ghost) { // another player's shot: flies, bursts on walls and monsters, hurts nothing
        if (pr.bomb) pr.vy += 700 * dt;
        if (pr.grav) pr.vy += pr.grav * dt;
        pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
        const wall = !pr.pierce && this.solid(Math.floor(pr.x / TS), Math.floor(pr.y / TS));
        const foe = !pr.pierce && this.enemies.some((e) => pr.x + pr.r > e.x && pr.x - pr.r < e.x + e.w && pr.y + pr.r > e.y && pr.y - pr.r < e.y + e.h);
        if (wall || foe) { pr.life = 0; if (pr.explode) this.boomFx(pr.x, pr.y, pr.color); else this.burst(pr.x, pr.y, 5, pr.color, 120, 0.3); }
        else if (Math.random() < 0.8) this.parts.push({ x: pr.x + (Math.random() - 0.5) * pr.r, y: pr.y + (Math.random() - 0.5) * pr.r, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, life: 0.35, color: pr.color, s: 3, g: 0 });
        continue;
      }
      if (pr.home && pr.friendly) {
        let best: Enemy | null = null, bd = 280;
        for (const e of this.enemies) { const d = Math.hypot(e.x + e.w / 2 - pr.x, e.y + e.h / 2 - pr.y); if (d < bd && !pr.hit.has(e)) { bd = d; best = e; } }
        if (best) { const sp = Math.hypot(pr.vx, pr.vy), dx = best.x + best.w / 2 - pr.x, dy = best.y + best.h / 2 - pr.y, l = Math.hypot(dx, dy) || 1; pr.vx += (dx / l * sp - pr.vx) * Math.min(1, dt * 7); pr.vy += (dy / l * sp - pr.vy) * Math.min(1, dt * 7); }
      }
      if (pr.bomb) pr.vy += 700 * dt;
      if (pr.grav) pr.vy += pr.grav * dt;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      if (!pr.pierce && this.solid(Math.floor(pr.x / TS), Math.floor(pr.y / TS))) {
        pr.life = 0;
        if (pr.explode) { this.explode(pr.x, pr.y, pr.explode, pr.dmg, pr.color, pr.friendly); if (pr.bomb) this.blast(pr.x, pr.y); } else this.burst(pr.x, pr.y, 5, pr.color, 120, 0.3);
        continue;
      }
      if (pr.friendly) {
        for (const e of this.enemies) {
          if (pr.hit.has(e)) continue;
          if (pr.x + pr.r > e.x && pr.x - pr.r < e.x + e.w && pr.y + pr.r > e.y && pr.y - pr.r < e.y + e.h) {
            pr.hit.add(e);
            if (pr.wt) this.rpg.mastery[pr.wt] = (this.rpg.mastery[pr.wt] ?? 0) + 1;
            if (pr.explode) { this.explode(pr.x, pr.y, pr.explode, pr.dmg, pr.color, true); if (pr.bomb) this.blast(pr.x, pr.y); pr.life = 0; break; }
            this.hurtEnemy(e, pr.dmg, pr.vx, pr.elemental);
            if (pr.wt === "bow") this.comboArrow(e, !!pr.charged);
            if (pr.shape === "arrow") this.burst(pr.x, pr.y, pr.r >= 5 ? 9 : 5, pr.color, pr.r >= 5 ? 150 : 100, 0.3, 2, 0); // an arrow's impact
            if ((!pr.pierce && !pr.thru) || pr.home) { pr.life = 0; break; }
          }
        }
        if (Math.random() < 0.8) this.parts.push({ x: pr.x + (Math.random() - 0.5) * pr.r, y: pr.y + (Math.random() - 0.5) * pr.r, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, life: 0.35, color: pr.color, s: 3, g: 0 });
      } else if (!this.guest) {
        for (const t of this.everyone()) {
          if (pr.x + pr.r * 0.6 > t.x && pr.x - pr.r * 0.6 < t.x + t.w && pr.y + (pr.tall ?? pr.r * 0.6) > t.y && pr.y - (pr.tall ?? pr.r * 0.6) < t.y + t.h) {
            if ("id" in t) { const hit = (pr.struck ??= new Set<string>()); if (hit.has(t.id)) continue; hit.add(t.id); }
            this.strike(t, pr.dmg, pr.x - pr.vx, false, { heavy: pr.r >= 10 && !pr.tall }); if (!pr.tall) { pr.life = 0; break; } // small shots and slashes can be parried; big Ceros cannot
          }
        }
      }
    }
    this.fxMute--;
    this.projs = this.projs.filter((x) => x.life > 0);

    if (this.inner) this.updateTrial(dt);
    if (this.dungeon) this.updateDungeon(dt);
    if (this.senseT > 0) this.senseT = Math.max(0, this.senseT - dt);
    this.updateWeather();
    this.updateEvents(dt);
    this.updateBreath(dt);
    this.rails = this.rails.filter((r) => (r.life -= dt) > 0);
    this.updateCrates();
    this.vanishing = this.vanishing.filter((v) => (v.t += dt) < 2.4);
    if (!this.guest || this.pocket) this.updateEnemies(dt); else this.guestEnemies(dt); // a trial's foes are this player's alone
    this.updateHazards(dt);

    // spawning
    this.spawnT -= dt;
    if (this.spawnT <= 0 && !this.pocket) {
      this.spawnT = 1;
      const crowd = this.everyone(), anchor = crowd[Math.floor(this.r() * crowd.length)] ?? p;
      const ptx = Math.floor(anchor.x / TS), depth = Math.floor(anchor.y / TS) - (this.topAt(ptx) ?? 60);
      const under = depth > 12, night = this.isNight(), desert = this.biome(ptx) === "desert";
      const boss = this.enemies.some(isBoss);
      const safe = !under && !!this.safe && ptx > this.safe[0] && ptx < this.safe[1];
      const cap = (boss ? 2 : this.invasion && !under ? 12 : night || under || desert ? 7 : 3) + (crowd.length - 1) * 3;
      const chance = this.invasion && !under ? 0.9 : night ? 0.55 : under || desert ? 0.38 : 0.12;
      if (!safe && !this.guest && this.enemies.length < cap && this.r() < chance) this.spawnEnemy(night, under, desert, depth, boss, anchor);
    }

    // drops
    for (const d of this.drops) {
      const dx = p.x + 6 - d.x, dy = p.y + 14 - d.y, l = Math.hypot(dx, dy) || 1;
      if (d.wait) d.wait = Math.max(0, d.wait - dt);
      const room = d.wait ? 0 : this.bag.room(d.item); // a full pack leaves things lying where they are
      if (room > 0 && l < (this.unlocked.has("charm") ? 170 : 80)) { d.x += dx / l * 320 * dt; d.y += dy / l * 320 * dt; d.vy = 0; }
      else { d.vy = Math.min(d.vy + 900 * dt, 400); const ny = d.y + d.vy * dt; if (this.solid(Math.floor(d.x / TS), Math.floor((ny + 6) / TS))) d.vy = 0; else d.y = ny; }
      if (room > 0 && l < 14) { const k = Math.min(room, d.n); this.give(d.item, k); d.n -= k; this.sfx.play("pick"); }
    }
    this.drops = this.drops.filter((d) => d.n > 0);
    for (const pa of this.parts) { pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.vy += pa.g * dt; pa.life -= dt; }
    this.updateTrees(dt);
    this.clock += dt;
    if (this.endless && !this.pocket && Math.floor(this.clock / 3) !== Math.floor((this.clock - dt) / 3)) this.unloadChunks();
    for (const d of this.deathFx) {
      d.t += dt;
      if (Math.random() < dt * (d.look === "grande" ? 90 : 30)) { const h = d.look === "grande" ? 440 : 30; this.parts.push({ x: d.x + (Math.random() - 0.5) * (d.look === "grande" ? 110 : 26), y: d.y - Math.random() * h, vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 60, life: 0.8, color: Math.random() < 0.5 ? "#a45cff" : "#e8d8ff", s: 2, g: -20 }); }
    }
    this.deathFx = this.deathFx.filter((d) => d.t < (d.look === "grande" || d.boss ? 1.6 : 0.55));
    this.parts = this.parts.filter((x) => x.life > 0);
    if (this.parts.length > 800) this.parts.splice(0, this.parts.length - 800);
    for (const t of this.texts) { t.y -= 34 * dt; t.life -= dt; }
    this.texts = this.texts.filter((t) => t.life > 0);

    // ambient weather
    const ptx = Math.floor(p.x / TS);
    if (Math.floor(p.y / TS) - (this.topAt(ptx) ?? 60) < 10 && Math.random() < dt * 14) {
      const b = this.biome(ptx), x = this.cam.x + Math.random() * (this.vw + 200);
      if (b === "snow") this.parts.push({ x, y: this.cam.y - 4, vx: -25 - Math.random() * 20, vy: 45 + Math.random() * 25, life: 9, color: "#ffffff", s: 2, g: 0 });
      else if (b === "desert") this.parts.push({ x, y: this.cam.y + Math.random() * this.vh, vx: 30 + Math.random() * 30, vy: -6, life: 4, color: "rgba(230,230,245,0.55)", s: 1.5, g: 0 });
      else if (Math.random() < 0.5) this.parts.push({ x, y: this.cam.y - 4, vx: -30 - Math.random() * 25, vy: 28 + Math.random() * 16, life: 10, color: "#f7b4d2", s: 2, g: 0 });
    }
    const dep = Math.floor(p.y / TS) - (this.topAt(ptx) ?? 60);
    if (dep < 10 && this.isNight() && this.biome(ptx) === "forest" && Math.random() < dt * 5) this.parts.push({ x: this.cam.x + Math.random() * this.vw, y: this.cam.y + this.vh * (0.3 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 16, life: 3, color: "#d8ff7a", s: 2, g: 0 });
    if (dep > 14 && Math.random() < dt * 6) this.parts.push({ x: p.x + (Math.random() - 0.5) * 500, y: p.y + (Math.random() - 0.5) * 320, vx: 0, vy: -8 - Math.random() * 10, life: 3, color: "rgba(140,220,255,0.5)", s: 1.5, g: 0 });
    this.storyT -= dt;
    if (this.storyT <= 0) { this.storyT = 0.4; this.discover(); }
    this.amb.tick(this.sfx.ac, this.scene(), this.sfx.muted, dt, this.soundEnv(dt));
  }
  jumpHeld = false;
  prevRight = false;
  /** In a shared world a guest does not run the enemies: the host does, and sends them over. */
  guest = false;

  breakTile(tx: number, ty: number, t: number) {
    const fell = t === LOG || t === QUARTZ ? this.treeOfTile(tx, ty) : null; // what the tree was, before it comes down
    if (isChest(t)) { // a chest with something in it stays where it is, so nothing is lost or copied
      const key = this.tkey(tx, ty), ch = this.chests[key];
      if (ch && ch.cells.some((c) => c && c.n > 0)) { this.mine = { x: -1, y: -1, p: 0 }; if ((this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 2; this.say("Empty the chest before breaking it."); } return; }
      delete this.chests[key];
    }
    this.set(tx, ty, AIR);
    this.mine = { x: -1, y: -1, p: 0 };
    const px = tx * TS + 8, py = ty * TS + 8, snd = BLOCK[t]?.sound;
    this.sfx.play(snd ? `dig_${snd}` : "break");
    if (snd === "glass") { this.burst(px, py, 10, TILE_COLOR[t] ?? "#ccc", 160, 0.5, 2, 300); this.burst(px, py, 4, "#ffffff", 120, 0.4, 1, 0); }
    else if (snd === "soft") this.burst(px, py, 8, TILE_COLOR[t] ?? "#ccc", 70, 0.5, 2, 120);
    else if (snd === "wood") this.burst(px, py, 7, TILE_COLOR[t] ?? "#ccc", 120, 0.45, 2, 500);
    else this.burst(px, py, 6, TILE_COLOR[t] ?? "#ccc", 110, 0.4, 2, 400);
    if (t === HEART) { this.gainHeart(px, py); return; }
    if (t === CHEST && this.wetNear(tx, ty)) { // a chest from a wreck on the sea floor: the sea's own treasure
      const loot = seaLoot(this.r);
      loot.forEach(([item, n], i) => this.drops.push({ x: px + (i - 1) * 6, y: py, vy: -120, item, n }));
      this.say(`A sunken chest: ${loot.map(([it, n]) => `${n} ${ITEM_NAME[it]}`).join(", ")}.`); this.sfx.play("heal"); this.burst(px, py, 18, "#cff4ff", 120, 0.8, 2, -60);
      return;
    }
    if (t === CHEST) {
      const loot: [Item, number][] = [["shard", 4 + Math.floor(this.r() * 6)], ["torch", 5]];
      if (this.r() < 0.5) loot.push(["crystal", 2 + Math.floor(this.r() * 4)]);
      if (this.r() < 0.4) loot.push(["mask", 2 + Math.floor(this.r() * 3)]);
      if (this.r() < 0.12) loot.push(["core", 1]);
      loot.forEach(([item, n], i) => this.drops.push({ x: px + (i - 1) * 6, y: py, vy: -160, item, n }));
      this.say("You opened a lost chest."); this.sfx.play("heal");
      return;
    }
    const d = t === LOG || t === QUARTZ ? undefined : DROP[t];
    if (d) this.drops.push({ x: px - 4, y: py - 4, vy: 0, item: d, n: 1 });
    const luck = Math.random();
    const extra: Item | null = t === STONE ? (luck < 0.1 ? "coal" : luck < 0.16 ? "iron" : null) : t === DARK ? (luck < 0.14 ? "iron" : luck < 0.24 ? "coal" : null) : (t === DIRT || t === GRASS) && luck < 0.08 ? "clay" : null;
    if (extra) this.drops.push({ x: px + 3, y: py - 4, vy: -80, item: extra, n: 1 });
    if (t === BED && this.get(tx + 1, ty) === FUTON_R) this.set(tx + 1, ty, AIR); // a futon is two blocks: its other half goes too
    if (t === FUTON_R && this.get(tx - 1, ty) === BED) this.set(tx - 1, ty, AIR);
    if (DOORS.has(t)) { // a door is two blocks: take its other half too
      let n = 0;
      for (let yy = ty + 1; this.get(tx, yy) === t; yy++) n++;
      const other = n % 2 === 1 ? ty + 1 : ty - 1;
      if (this.get(tx, other) === t) this.set(tx, other, AIR);
    }
    if (t === LOG || t === QUARTZ) { // fell the tree above
      const tr = fell ?? { kind: this.kindAt(tx, ty, t, 0, ty), h: 1, top: ty, base: ty, crown: false };
      const wood = this.woodOf(tr.kind), dir = Math.sign(tx * TS + 8 - (this.p.x + 6)) || 1;
      let yy = ty - 1, n = 0;
      while (this.get(tx, yy) === t) { this.set(tx, yy, AIR); n++; yy--; }
      for (let i = 0; i <= n; i++) this.drops.push({ x: px - 4 + dir * i * 10, y: ty * TS - 4, vy: -120 - i * 10, item: i === 0 ? wood : this.r() < 0.12 && tr.kind === "dead" ? "quartz" : wood, n: 1 });
      if (n > 0) { this.felled.push({ kind: tr.kind, h: n + 1, v: this.variant(tx), x: tx, y: ty + 1, dir, t: 0, crown: tr.crown }); this.fx({ k: "f", kind: tr.kind, h: n + 1, x: tx, y: ty + 1, dir, cr: tr.crown }); }
      this.sfxChop(tr.kind, 0.7);
      for (let y2 = yy - 4; y2 <= ty; y2++) for (let x2 = tx - 3; x2 <= tx + 3; x2++) {
        const q = this.get(x2, y2);
        if (FOLIAGE.has(q) || (t === QUARTZ && q === QUARTZ && x2 !== tx)) { this.set(x2, y2, AIR); if (Math.random() < 0.3) this.burst(x2 * TS + 8, y2 * TS + 8, 2, TILE_COLOR[q] ?? "#fff", 60, 0.8, 2, 120); }
      }
    }
  }

  updateEnemies(dt: number) {
    if (this.cine) return; // the fight holds its breath while Grand Fischer tears off his mask
    const me = this.p;
    for (const e of this.enemies) {
      const p = this.targetOf(e);
      e.t += dt; e.cd -= dt; e.hurt -= dt; e.slow -= dt;
      this.initFoe(e);
      if ((e.brkCd ?? 0) > 0) e.brkCd = (e.brkCd ?? 0) - dt;
      if ((e.armOpen ?? 0) > 0 && (e.armOpen = (e.armOpen ?? 0) - dt) <= 0 && (e.armMax ?? 0) > 0) e.arm = e.armMax ?? 0; // the plates close again
      if ((e.post ?? 0) < (e.postMax ?? 0) && this.clock - (e.lastHit ?? -9) > POSTURE_REGEN_WAIT) e.post = Math.min(e.postMax ?? 0, (e.post ?? 0) + (e.postMax ?? 0) * 0.3 * dt);
      if ((e.air ?? 0) > 0) e.air = (e.air ?? 0) - dt;
      if ((e.mark ?? 0) > 0) e.mark = (e.mark ?? 0) - dt;
      if ((e.brk ?? 0) > 0) { // broken: reeling, open to anything
        e.brk = (e.brk ?? 0) - dt; e.vx *= 0.8;
        if (e.kind === "flyer" || e.kind === "rift" || isBoss(e)) e.vy = 0; else { e.vy = Math.min(e.vy + 1500 * dt, 900); this.move(e, dt); }
        if (Math.random() < dt * 8) this.parts.push({ x: e.x + e.w / 2 + (Math.random() - 0.5) * 16, y: e.y - 6, vx: (Math.random() - 0.5) * 30, vy: -20, life: 0.4, color: "#ffd23c", s: 2, g: 0 });
        continue;
      }
      if (e.dot > 0) { e.dot -= dt; e.hp -= 6 * dt; if (Math.random() < dt * 6) this.parts.push({ x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, vx: 0, vy: -40, life: 0.4, color: ELEMENT_COLOR[this.z.element], s: 2, g: 0 }); }
      const sm = (e.slow > 0 ? 0.45 : 1) * (e.el === "swift" ? 1.6 : 1) * (e.room !== undefined && this.dungeon?.mods.includes("swift") ? 1.35 : 1);
      if (e.el === "swift") e.cd -= dt * 0.6; // and it strikes sooner
      const dx = p.x + p.w / 2 - (e.x + e.w / 2), dy = p.y + p.h / 2 - (e.y + e.h / 2), l = Math.hypot(dx, dy) || 1;
      if (e.el) this.eliteTick(e, dx, dy, l, dt);
      if (e.ch && e.state !== 9) this.challengeTick(e, dt);
      if (e.el === "hunter" || e.room !== undefined) { e.aggro = true; e.lost = Math.max(e.lost, 5); } // it always knows where you are
      if (e.bind > 0) {
        e.bind -= dt; e.vx = 0;
        if (e.kind === "flyer" || e.kind === "rift" || isBoss(e)) e.vy = 0; else { e.vy = Math.min(e.vy + 1500 * dt, 900); this.move(e, dt); }
        continue;
      }
      if (!isBoss(e) && e.kind !== "rift") {
        e.look -= dt;
        if (e.look <= 0) {
          e.look = 0.2;
          if (this.sees(e)) { if (!e.aggro) { e.aggro = true; this.text(e.x + e.w / 2, e.y - 8, "!", "#ffd23c"); } e.lost = Math.max(e.lost, 3); }
        }
        if (e.aggro && (e.lost -= dt) <= 0) e.aggro = false;
        if (!e.aggro) { this.wander(e, dt, sm); continue; }
      }
      if (Math.abs(dx) > 4) e.face = Math.sign(dx);
      if (e.kind === "hollow" || e.kind === "brute") {
        e.vx += (Math.sign(dx) * (e.kind === "brute" ? 72 : 95) * sm - e.vx) * Math.min(1, dt * (e.ground ? 5 : 1));
        e.vy = Math.min(e.vy + 1500 * dt, 900);
        const wall = this.move(e, dt);
        if ((wall || dy < -40) && e.ground && e.cd <= 0) { e.vy = -460; e.cd = 0.8; }
      } else if (e.kind === "leaper" || e.kind === "adjuchas") {
        if (e.ground) e.vx += (Math.sign(dx) * 150 * sm - e.vx) * Math.min(1, dt * 6);
        e.vy = Math.min(e.vy + 1500 * dt, 900);
        const wall = this.move(e, dt);
        if (e.ground && e.cd <= 0 && (wall || Math.abs(dx) < 170)) { e.vx = Math.sign(dx) * (wall ? 120 : 380) * sm; e.vy = wall ? -480 : -360; e.cd = 1.5; }
        if (e.kind === "adjuchas" && (e.st -= dt) <= 0 && l < 380) { e.st = 2.8; this.shoot({ x: e.x + e.w / 2, y: e.y + 8, vx: dx / l * 420, vy: dy / l * 420, life: 1.6, dmg: 18, friendly: false, color: "#ffe680", r: 5, pierce: false }); }
      } else if (e.kind === "spirit") {
        this.spiritAI(e, dx, dy, l, dt);
      } else if (e.kind === "swordsman" || e.kind === "fishbone") {
        this.weaponHollow(e, dx, dt, sm);
      } else if (e.kind === "rift") {
        e.vx = 0; e.vy = 0; e.st -= dt;
        if (e.cd <= 0 && e.st > 2) { // every few seconds another small Hollow climbs through, three at most
          e.cd = 3.5;
          const kids = this.enemies.filter((q) => q.n === e.id && q.hp > 0).length;
          if (kids < 3 && this.enemies.length < 22) { const k = this.mkEnemy("hollow", e.x + e.w / 2 - 11, e.y + 4, true); k.n = e.id ?? 0; k.vy = -200; k.vx = (this.r() - 0.5) * 200; this.burst(e.x + e.w / 2, e.y + e.h / 2, 12, "#a45cff", 160, 0.5, 2, 0); }
        }
        if (e.st <= 0) { e.hp = 0; e.n = -1; } // it closes by itself: no reward
      } else if (e.kind === "caster") {
        const want = Math.abs(dx) < 130 ? -Math.sign(dx) : Math.abs(dx) > 250 ? Math.sign(dx) : 0;
        e.vx += (want * 80 * sm - e.vx) * Math.min(1, dt * 5);
        e.vy = Math.min(e.vy + 1500 * dt, 900);
        const wall = this.move(e, dt);
        if (wall && e.ground) e.vy = -440;
        if (e.cd <= 0 && l < 440) { e.cd = 2.3; this.sfx.play("cero"); this.shoot({ x: e.x + e.w / 2 + e.face * 8, y: e.y + 10, vx: dx / l * 360, vy: dy / l * 360, life: 2, dmg: 14, friendly: false, color: "#c060ff", r: 6, pierce: false }); } // a small Cero
      } else if (e.kind === "flyer") {
        e.vx += (dx / l * 150 * sm - e.vx) * dt * 2;
        e.vy += (dy / l * 150 * sm + Math.sin(e.t * 4) * 60 - e.vy) * dt * 2;
        this.move(e, dt, false);
      } else if (e.kind === "menos") {
        e.vx = Math.sign(dx) * 30 * sm;
        e.vy = Math.min(e.vy + 1500 * dt, 900);
        this.move(e, dt);
        if (e.cd <= 0 && Math.abs(dx) < 600) {
          e.cd = 4; this.sfx.play("cero");
          const ox = e.x + e.w / 2, oy = e.y + 30, ll = Math.hypot(p.x + 6 - ox, p.y + 14 - oy) || 1;
          this.shoot({ x: ox, y: oy, vx: (p.x + 6 - ox) / ll * 380, vy: (p.y + 14 - oy) / ll * 380, life: 2.5, dmg: 35, friendly: false, color: "#ff1d3d", r: 12 });
        }
      } else if (e.kind === "grande") {
        // The Menos Grande. Its numbers come from BOSSES in story.ts.
        const A = this.atkOf(e, "menos"), rage = e.hp < e.max / 2, rest = (A["rest"] ?? 2.2) * (rage ? 0.6 : 1);
        e.st -= dt;
        const ctx0 = Math.floor((e.x + e.w / 2) / TS);
        let gy = WH;
        for (let i = -2; i <= 2; i++) gy = Math.min(gy, this.topAt(ctx0 + i) ?? WH);
        e.y += (gy * TS - e.h - e.y) * Math.min(1, dt * 3);
        const mx = e.x + e.w / 2 + e.face * 30, my = e.y + 20, want = Math.atan2(p.y + 14 - my, p.x + 6 - mx); // the tip of its beak
        if (e.state === 9) { if (e.st <= 0) { e.state = 0; e.st = 1.2; } } // stepping out of the tear
        else if (e.state === 0) { // lumbering after the player
          if (Math.abs(dx) > 50) e.x += Math.sign(dx) * (A["speed"] ?? 24) * (rage ? 1.6 : 1) * sm * dt;
          if (e.st <= 0) {
            const roll = this.r(), far = Math.abs(dx) > 150;
            e.state = roll < (far ? 0.65 : 0.35) ? 1 : roll < 0.8 || !(A["summons"] ?? 0) ? 3 : 5;
            e.st = e.state === 1 ? (A["ceroCharge"] ?? 1.5) : e.state === 3 ? 0.9 : 1;
            if (e.state === 1) this.sfx.play("cero");
          }
        } else if (e.state === 1) { // gathering a Cero at its mouth
          e.aim = want;
          if (e.st <= 0) { e.state = 2; e.st = A["ceroTime"] ?? 0.9; e.cd = 0; this.sfx.play("big"); this.shake = 10; }
        } else if (e.state === 2) { // firing: the beam holds its line, or sweeps after the player once enraged
          const cur = e.aim ?? want;
          if (rage) e.aim = cur + Math.max(-1, Math.min(1, Math.atan2(Math.sin(want - cur), Math.cos(want - cur)) * 4)) * dt * 0.8;
          // the Cero is one steady beam: it burns anyone inside it once every `ceroTick` seconds
          const ang = e.aim ?? want, ca = Math.cos(ang), sa = Math.sin(ang);
          e.tick = (e.tick ?? 0) - dt;
          if (e.tick <= 0) {
            let any = false;
            for (const t of this.everyone()) { const rx = t.x + 6 - mx, ry = t.y + 14 - my, along = rx * ca + ry * sa; if (along > 0 && along < 900 && Math.abs(ry * ca - rx * sa) < 22) { this.strike(t, A["ceroDmg"] ?? 8, mx, true); any = true; } }
            if (any) e.tick = A["ceroTick"] ?? 0.5;
          }
          if (Math.random() < dt * 40) { const d = Math.random() * 600; this.parts.push({ x: mx + ca * d, y: my + sa * d, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, life: 0.4, color: Math.random() < 0.5 ? "#c08cff" : "#ffffff", s: 3, g: 0 }); }
          if (e.st <= 0) { e.state = 0; e.st = rest; }
        } else if (e.state === 3) { // raising a foot, then a shockwave along the ground both ways
          if (e.st <= 0) {
            this.shake = 14; this.sfx.play("boom");
            const fy = e.y + e.h - 12;
            for (const t of this.everyone()) if (Math.abs(t.x + 6 - (e.x + e.w / 2 + e.face * 26)) < 64 && t.y + t.h > e.y + e.h - 56) this.strike(t, A["stompDmg"] ?? 15, e.x + e.w / 2, false, { e, heavy: true });
            for (const sd of [-1, 1]) this.shoot({ x: e.x + e.w / 2 + sd * 30, y: fy, vx: sd * 310, vy: 0, life: 1.7, dmg: A["stompDmg"] ?? 15, friendly: false, color: "#a45cff", r: 11, shape: "wave" });
            this.burst(e.x + e.w / 2, e.y + e.h, 30, "#cfc9b8", 260, 0.7, 3, 300); this.burst(e.x + e.w / 2 + e.face * 30, e.y + e.h, 40, "#b77bff", 340, 0.8, 3, -60);
            e.state = 0; e.st = rest;
          }
        } else if (e.st <= 0) { // a howl that calls lesser Hollows
          const n = (A["summons"] ?? 2) + (rage ? 1 : 0);
          for (let i = 0; i < n; i++) { const fl = this.mkEnemy("flyer", e.x + e.w / 2 + (i - (n - 1) / 2) * 70, e.y + 30, true); fl.vy = -120; }
          this.sfx.play("cero"); this.shake = 8; e.state = 0; e.st = rest;
        }
      } else if (e.kind === "kyoru") {
        this.kyoru(e, p, dt, sm);
      } else if (e.kind === "fischer") {
        this.fischer(e, p, dt, sm);
      } else {
        const rage = e.hp < e.max / 2;
        e.st -= dt;
        if (e.state === 0) {
          const tx = p.x + Math.sin(e.t * 0.8) * 170 - e.w / 2, ty = p.y - 120;
          e.vx += ((tx - e.x) * 2.4 - e.vx) * Math.min(1, dt * 3); e.vy += ((ty - e.y) * 2.4 - e.vy) * Math.min(1, dt * 3);
          const sp = Math.hypot(e.vx, e.vy); if (sp > 430) { e.vx *= 430 / sp; e.vy *= 430 / sp; }
          if (e.st <= 0) { const roll = this.r(); e.state = roll < 0.4 ? 1 : roll < 0.8 ? 3 : 4; e.st = e.state === 1 ? 0.55 : 0.75; }
        } else if (e.state === 1) {
          e.vx *= 0.88; e.vy *= 0.88;
          if (e.st <= 0) { const v = rage ? 840 : 660; e.vx = dx / l * v; e.vy = dy / l * v; e.state = 2; e.st = 0.5; this.sfx.play("swing"); }
        } else if (e.state === 2) {
          this.parts.push({ x: e.x + e.w / 2, y: e.y + e.h / 2, vx: 0, vy: 0, life: 0.3, color: "rgba(255,255,255,0.6)", s: 14, g: 0 });
          if (e.st <= 0) { e.state = 0; e.st = rage ? 0.8 : 1.5; }
        } else {
          e.vx *= 0.9; e.vy *= 0.9;
          if (e.st <= 0) {
            const ox = e.x + e.w / 2, oy = e.y - 4, base = Math.atan2(p.y + 14 - oy, p.x + 6 - ox);
            if (e.state === 3) {
              const n = rage ? 7 : 5;
              for (let i = 0; i < n; i++) { const ang = base + (i - (n - 1) / 2) * 0.17; this.shoot({ x: ox, y: oy, vx: Math.cos(ang) * 410, vy: Math.sin(ang) * 410, life: 2.2, dmg: 26, friendly: false, color: "#ff1d3d", r: 9 }); }
            } else {
              for (let i = 0; i < 14; i++) { const ang = (i / 14) * Math.PI * 2 + e.t; this.shoot({ x: ox, y: oy + 20, vx: Math.cos(ang) * 250, vy: Math.sin(ang) * 250, life: 2.4, dmg: 18, friendly: false, color: "#ff7a2b", r: 6 }); }
              if (rage) for (const s of [-1, 1]) { const f = KIND.flyer; this.enemies.push({ x: e.x + s * 50, y: e.y, vx: s * 200, vy: -100, w: f.w, h: f.h, ground: false, kind: "flyer", hp: f.hp, max: f.hp, cd: 1, hurt: 0, dot: 0, slow: 0, bind: 0, t: 0, state: 0, st: 0, face: 1, aggro: true, lost: 99, look: 0, wdir: 1, wt: 0 }); }
            }
            this.sfx.play("cero"); this.shake = Math.min(12, this.shake + 5); e.state = 0; e.st = rage ? 0.9 : 1.6;
          }
        }
        e.x += e.vx * dt; e.y += e.vy * dt;
        e.y = Math.min(e.y, (WH - 8) * TS);
      }
      const hitTop = e.kind === "grande" ? e.y + e.h - 46 : e.y; // only the giant's feet crush
      const touch = ((e.boss ? bossById(e.boss)?.dmg : undefined) ?? KIND[e.kind].dmg) * (e.kind === "boss" && e.state === 2 ? 1.3 : 1);
      if (touch > 0 && !(e.kind === "grande" && e.state === 9)) for (const t of this.everyone()) if (t.x < e.x + e.w && t.x + t.w > e.x && t.y < e.y + e.h && t.y + t.h > hitTop) this.strike(t, touch, e.x + e.w / 2, false, { e, ...(e.kind === "grande" ? { heavy: true } : {}) });
    }
    for (const e of this.enemies) if (e.hp <= 0) {
      if (e.trial) { if (e.kind === "spirit") this.trialWon(e); else this.burst(e.x + e.w / 2, e.y + e.h / 2, 18, this.inner?.theme.mote ?? "#ffffff", 220, 0.5, 3, 0); continue; } // an echo dissolves; nothing to take from it
      if (e.kind === "fischer" && (e.ph ?? 1) < 2) { this.startCine(e); continue; }
      if (e.kind === "rift" && e.n === -1) { this.burst(e.x + e.w / 2, e.y + e.h / 2, 30, "#a45cff", 220, 0.6, 3, 0); continue; } // closed by itself: nobody is rewarded
      if (e.el === "corrupted" || (e.room !== undefined && this.dungeon?.mods.includes("unstable"))) this.deathBurst(e);
      this.onDeath?.(e);
      if (e.kind === "kyoru") this.bossVoice(e, "defeat");
      this.deathFx.push({ look: this.lookOf(e), boss: e.kind === "kyoru" ? "kyoru" : e.kind === "fischer" ? "fischer2" : undefined, x: e.x + e.w / 2, y: e.y + e.h, face: e.face, t: 0, frame: 0 });
      if (isBoss(e) && this.bossShare) { const share = this.bossShare(e); if (share !== null) this.reward(e, share); else this.say(`${bossById(e.boss ?? "menos")?.name ?? "The boss"} fell too far away for you to share in it.`); }
      else this.reward(e);
      if (e.id) this.bossDmg.delete(e.id);
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0 && (isBoss(e) || this.everyone().some((t) => Math.abs(e.x - t.x) < 1600)));
  }
  /** Called on the host when an enemy dies, so everyone in a shared world gets their own reward. */
  onDeath: ((e: Enemy) => void) | null = null;
  /** What this player gets when an enemy falls: its drops, experience, quest progress and, for a boss, the story moving on. */
  /** `share` (0..1): this player's part of a boss's experience, by damage dealt, in a shared fight. */
  reward(e: Pick<Enemy, "kind" | "max" | "x" | "y" | "w" | "h" | "boss"> & { el?: EliteId | undefined; ch?: number | undefined }, share?: number) {
    const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
    this.burst(ex, ey, isBoss(e) ? 120 : 26, "#ffffff", 320, 0.8, 4, 0); this.burst(ex, ey, 14, "#16161a", 260, 0.7, 4);
    this.sfx.play("kill");
    const drop = (item: Item, n: number) => this.drops.push({ x: ex + (Math.random() - 0.5) * 16, y: ey, vy: -180, item, n });
    this.onKill(e);
    if (this.st.lifeOnKill) this.p.hp = Math.min(this.hpMax, this.p.hp + this.st.lifeOnKill);
    const b = e.boss ? bossById(e.boss) : undefined;
    if (b && e.ch) { this.challengeWon(b, e.ch, share ?? 1, ex, ey); return; } // a rematch pays its own way, never the story's again
    const xp = b ? Math.round(b.xp * (share ?? 1)) : Math.round(e.max / 6);
    if (e.el) { // an elite leaves more than an ordinary foe: breach shards, often an ember, an ancient one an inscription
      this.prog.elites[e.el] = (this.prog.elites[e.el] ?? 0) + 1; this.countQuest("elite");
      drop("breachshard", 1 + Math.floor(this.r() * 3) + (e.el === "ancient" ? 4 : 0));
      if (e.el === "ancient" || this.r() < 0.3) drop("ember", 1);
      if (e.el === "ancient" && this.r() < 0.5) drop("inscription", 1);
      this.text(ex, ey - 22, `${ELITE_NAME[e.el]} foe defeated`, ELITE_COLOR[e.el]);
    }
    if (xp > 0) this.addXp(xp);
    if (b && share !== undefined) this.text(ex, ey - 30, share > 0 ? `${Math.round(share * 100)}% of the damage · +${xp} XP` : "You dealt no damage: no experience", share > 0 ? "#9fe8ff" : "#aaaaaa");
    if (isBoss(e)) {
      for (const [it, n] of b?.drops ?? []) drop(it, n);
      if (b?.fragment) { this.give(b.fragment, 1); this.say(`${ITEM_NAME[b.fragment]} taken. ${this.keyProgress()}`); }
      this.say(b?.defeat ?? "It is purified."); this.shake = 16; this.flash = 0.8; this.hitstop = 0.4; this.sfx.play("big");
      this.pillar = { x: ex, y: e.y + e.h, t: 2.4 }; this.hazards = [];
      if (b) this.bossDown(b);
    } else if (e.kind === "menos") { drop("core", 1); drop("mask", 6); this.say("A Menos was purified!"); this.shake = 12; }
    else if (e.kind === "adjuchas" || e.kind === "brute") { drop("mask", 3); if (this.r() < 0.4) drop(e.kind === "adjuchas" ? "moon" : "crystal", 1); }
    else if (e.kind === "leaper" || e.kind === "caster" || e.kind === "swordsman") { drop("mask", 2 + Math.floor(this.r() * 2)); if (this.r() < 0.3) drop("shard", 2); }
    else if (e.kind === "fishbone") { drop("mask", 4); if (this.r() < 0.25) drop("core", 1); }
    else if (e.kind === "rift") { drop("shard", 3); if (this.r() < 0.5) drop("crystal", 1); this.say("The Garganta seals itself."); }
    else if (this.r() < 0.75) drop("mask", 1 + Math.floor(this.r() * 2));
  }
  /** The pillar of light a boss leaves as it comes apart. */
  pillar: { x: number; y: number; t: number } | null = null;

  /** True when the enemy has a clear line of sight to the player within its vision range. */
  sees(e: Enemy) {
    const p = this.targetOf(e), ex = e.x + e.w / 2, ey = e.y + Math.min(16, e.h / 3);
    const dx = p.x + p.w / 2 - ex, dy = p.y + p.h / 2 - ey, d = Math.hypot(dx, dy);
    if (d > (e.kind === "menos" ? 520 : 360)) return false;
    const n = Math.ceil(d / 8);
    for (let i = 1; i < n; i++) if (this.solid(Math.floor((ex + dx * i / n) / TS), Math.floor((ey + dy * i / n) / TS))) return false;
    return true;
  }
  wander(e: Enemy, dt: number, sm: number) {
    e.wt -= dt;
    if (e.wt <= 0) { e.wt = 1.5 + Math.random() * 3; e.wdir = Math.random() < 0.35 ? 0 : Math.random() < 0.5 ? -1 : 1; }
    if (e.wdir) e.face = e.wdir;
    if (e.kind === "flyer") { e.vx += (e.wdir * 40 * sm - e.vx) * dt * 2; e.vy += (Math.sin(e.t * 2) * 25 - e.vy) * dt * 2; this.move(e, dt, false); return; }
    e.vx += (e.wdir * (e.kind === "menos" ? 14 : 32) * sm - e.vx) * Math.min(1, dt * 5);
    e.vy = Math.min(e.vy + 1500 * dt, 900);
    if (this.move(e, dt)) e.wdir = -e.wdir;
  }
  /** Hollows that carry a weapon: they close in, raise it (a clear warning), then strike. The swordsman lunges
   *  with a slash; the Fishbone brings its club down on the ground in front of it. */
  weaponHollow(e: Enemy, dx: number, dt: number, sm: number) {
    const sword = e.kind === "swordsman", reach = sword ? 62 : 84;
    e.vy = Math.min(e.vy + 1500 * dt, 900);
    if (e.state === 0) {
      e.vx += (Math.sign(dx) * (sword ? 95 : 48) * sm - e.vx) * Math.min(1, dt * (e.ground ? 5 : 1));
      if (Math.abs(dx) < reach && e.cd <= 0 && e.ground) { e.state = 1; e.st = sword ? 0.45 : 0.75; e.vx = 0; }
    } else if (e.state === 1) { // the wind-up
      e.vx *= 0.8; e.st -= dt;
      if (e.st <= 0) { e.state = 2; e.st = sword ? 0.24 : 0.36; e.tick = 0; this.sfx.play("swing"); if (sword) e.vx = e.face * 300; }
    } else { // the blow
      e.st -= dt; if (!sword) e.vx = 0;
      if (!e.tick) {
        const hx = e.x + e.w / 2 + e.face * (sword ? 22 : 34), hw = sword ? 30 : 46;
        for (const t of this.everyone()) if (Math.abs(t.x + 6 - hx) < hw && t.y + t.h > e.y - 6 && t.y < e.y + e.h + 4) { this.strike(t, sword ? 20 : 30, e.x + e.w / 2, false, { e }); e.tick = 1; }
        if (!sword && (e.st < 0.24)) { // the club lands
          e.tick = 1; this.shake = Math.min(12, this.shake + 6); this.sfx.play("boom");
          this.burst(hx, e.y + e.h, 18, "#b8a8e0", 200, 0.5, 3, 400);
          for (const sd of [-1, 1]) this.shoot({ x: hx, y: e.y + e.h - 6, vx: sd * 240, vy: 0, life: 0.7, dmg: 14, friendly: false, color: "#b8a8e0", r: 7, shape: "wave" });
        }
      }
      if (sword && Math.random() < dt * 40) this.parts.push({ x: e.x + e.w / 2 + e.face * 20, y: e.y + 10 + Math.random() * 16, vx: e.face * 60, vy: 0, life: 0.2, color: "#ffffff", s: 2, g: 0 });
      if (e.st <= 0) { e.state = 0; e.cd = sword ? 1.2 : 2.2; }
    }
    const wall = this.move(e, dt);
    if (wall && e.ground && e.state === 0 && (e.ld ?? 0) <= 0) { e.vy = -420; e.ld = 0.8; }
    if (e.ld) e.ld -= dt;
  }
  /** Which Hollow drawing an enemy uses (bosses other than the Menos Grande keep their own). */
  lookOf(e: Enemy): HollowLook | null {
    switch (e.kind) {
      case "hollow": return "small"; case "leaper": return "modified"; case "caster": return "pequeno"; case "swordsman": return "swordsman";
      case "fishbone": return "fishbone"; case "adjuchas": return "adjuchas"; case "brute": return "ayon"; case "rift": return "rift"; case "grande": return "grande";
      case "flyer": return (e.id ?? 0) % 2 ? "winged" : "bat";
      default: return null;
    }
  }
  /** What a Hollow is doing right now, as an animation and frame. */
  private animOf(e: Enemy, look: HollowLook, now: number): [HollowAnim, number] {
    const F = HOLLOW_FRAMES[look], cyc = (a: HollowAnim, fps: number) => Math.floor(now * fps + (e.id ?? 0)) % (F[a] ?? 1);
    if (look === "grande") {
      if (e.hurt > 0 && e.state !== 1 && e.state !== 2) return ["hurt", Math.min(3, Math.floor((1 - clamp01(e.hurt / 0.25)) * 4))];
      if (e.state === 1) return ["cero", Math.min(4, Math.floor((1 - clamp01(e.st / (bossById("menos")?.atk["ceroCharge"] ?? 1.5))) * 5))];
      if (e.state === 2) return ["cero", 5];
      if (e.state === 3) return ["stomp", Math.min(5, Math.floor((1 - clamp01(e.st / 0.9)) * 6))];
      return Math.abs(e.vx) > 4 || (e.state === 0 && Math.abs(this.p.x - e.x) > 50) ? ["move", cyc("move", 6)] : ["idle", cyc("idle", 5)];
    }
    if (look === "rift") return e.t < 0.9 ? ["move", Math.min(4, Math.floor(e.t / 0.18))] : ["idle", cyc("idle", 6)];
    if (look === "swordsman" || look === "fishbone") {
      if (e.state === 1) return ["windup", Math.min(1, Math.floor((1 - e.st / (look === "swordsman" ? 0.45 : 0.75)) * 2))];
      if (e.state === 2) return ["attack", Math.min(2, Math.floor((1 - e.st / (look === "swordsman" ? 0.24 : 0.36)) * 3))];
    }
    if (look === "pequeno") return e.cd < 0.6 && e.aggro ? ["cero", Math.min(4, Math.floor((0.6 - e.cd) / 0.12))] : ["idle", cyc("idle", 5)];
    if (look === "bat" || look === "winged") return [Math.hypot(this.p.x - e.x, this.p.y - e.y) < 46 ? "attack" : "move", cyc("move", 10)];
    if (look === "modified" && !e.ground) return ["attack", cyc("attack", 10)];
    const close = Math.abs(this.p.x + 6 - (e.x + e.w / 2)) < e.w / 2 + 20 && Math.abs(this.p.y - e.y) < 40;
    if (close && F.attack) return ["attack", cyc("attack", 9)];
    return Math.abs(e.vx) > 15 ? ["move", cyc("move", 10)] : ["idle", cyc("idle", 4)];
  }
  private hollowImgs = new Map<string, { cv: HTMLCanvasElement; p: Pix }>();
  private hollowImg(look: HollowLook, anim: HollowAnim, f: number) {
    const key = `${look}:${anim}:${f}`;
    let im = this.hollowImgs.get(key);
    if (!im) {
      const p = hollowFrame(look, anim, f), cv = document.createElement("canvas");
      cv.width = p.w; cv.height = p.h;
      cv.getContext("2d")?.putImageData(new ImageData(p.data, p.w, p.h), 0, 0);
      im = { cv, p }; this.hollowImgs.set(key, im);
    }
    return im;
  }
  // ---------- named bosses (bosses.ts) ----------
  private bossImgs = new Map<string, { cv: HTMLCanvasElement; p: Pix }>();
  bossImg(look: BossLook, anim: BossAnim, f: number) {
    const key = `${look}:${anim}:${f}`;
    let im = this.bossImgs.get(key);
    if (!im) {
      const p = bossFrame(look, anim, f), cv = document.createElement("canvas");
      cv.width = p.w; cv.height = p.h; cv.getContext("2d")?.putImageData(new ImageData(p.data, p.w, p.h), 0, 0);
      im = { cv, p }; this.bossImgs.set(key, im);
    }
    return im;
  }
  /** Which sprite, animation and frame a named boss shows for what it is doing (the same on every screen). */
  namedAnim(e: Enemy, now: number): [BossLook, BossAnim, number] {
    const n = (look: BossLook, a: BossAnim) => BOSS_FRAMES[look][a] ?? 1;
    const cyc = (look: BossLook, a: BossAnim, fps: number) => Math.floor(now * fps + (e.id ?? 0)) % n(look, a);
    const prog = (look: BossLook, a: BossAnim, total: number) => Math.min(n(look, a) - 1, Math.max(0, Math.floor(clamp01(1 - e.st / total) * n(look, a))));
    const cineK = this.cine ? clamp01(1 - this.cine.t / this.cine.dur) : 1;
    if (e.kind === "kyoru") {
      if (e.hurt > 0 && e.state === 0) return ["kyoru", "hurt", Math.min(2, Math.floor((1 - e.hurt / 0.15) * 3))];
      switch (e.state) {
        case 1: return ["kyoru", "dash", cyc("kyoru", "dash", 16)];
        case 2: return ["kyoru", "combo", prog("kyoru", "combo", 0.62)];
        case 3: return ["kyoru", "combo", e.st > 0.12 ? 3 : 4];
        case 4: return ["kyoru", "cero", e.st > 0.05 ? prog("kyoru", "cero", 0.8) : 7];
        case 5: return ["kyoru", "cero", e.st > 0.05 ? prog("kyoru", "cero", 0.9) : 7];
        default: return ["kyoru", "idle", cyc("kyoru", "idle", 7)];
      }
    }
    const two = (e.ph ?? 1) >= 2;
    if (!two) {
      if (e.state === 8) return ["fischer1", "maskoff", Math.min(5, Math.floor(cineK * 6))];
      if (e.hurt > 0 && e.state === 0) return ["fischer1", "hurt", Math.floor(now * 20) % 2];
      if (e.state === 1) return ["fischer1", "charge", prog("fischer1", "charge", bossById("fischer")?.atk["chargeWind"] ?? 0.7) >> 1];
      if (e.state === 2) return ["fischer1", "charge", 3 + (Math.floor(now * 12) % 3)];
      if (e.state === 3) return ["fischer1", "cast", prog("fischer1", "cast", 0.6)];
      return Math.abs(e.vx) > 10 ? ["fischer1", "move", cyc("fischer1", "move", 9)] : ["fischer1", "idle", cyc("fischer1", "idle", 5)];
    }
    if (e.hurt > 0 && e.state === 0) return ["fischer2", "hurt", Math.min(2, Math.floor((1 - e.hurt / 0.15) * 3))];
    if (e.state === 4 || e.state === 5) return ["fischer2", "combo", Math.min(5, (3 - (e.n ?? 3)) * 2 + (e.st < 0.08 ? 1 : 0))];
    if (e.state === 3) return ["fischer2", "cast", prog("fischer2", "cast", 0.6)];
    if (e.state === 6) return ["fischer2", "cast", prog("fischer2", "cast", 0.45)];
    return Math.abs(e.vx) > 10 ? ["fischer2", "move", cyc("fischer2", "move", 10)] : ["fischer2", "idle", cyc("fischer2", "idle", 5)];
  }
  /** Draw Kyoru or Grand Fischer: their own frames, Kyoru's afterimages, his entrance, and the girl's transformation. */
  drawNamed(e: Enemy, now: number) {
    const c = this.ctx, bx = Math.round(e.x + e.w / 2), by = Math.round(e.y + e.h), f = e.face || 1;
    const cineK = this.cine ? clamp01(1 - this.cine.t / this.cine.dur) : 1;
    if (e.kind === "fischer" && e.state === 9) { this.drawGirlChange(bx, by, f, this.cine?.kind === "girl" ? cineK : 1, now); return; }
    const [look, anim, fr] = this.namedAnim(e, now), im = this.bossImg(look, anim, fr);
    const sh = this.sheetFor(e, look, anim, fr, now);
    const put = (x: number, alpha: number, filter = "none") => {
      c.save(); c.globalAlpha = alpha;
      if (sh) { c.filter = filter !== "none" ? filter : sh.flash ? "brightness(2.4) saturate(0.4)" : "none"; drawSheet(c, sh.fr, x, by, f, sheetScale(sh.name)); } // the owner's own frames
      else { c.filter = filter; c.translate(x, by); c.scale(f, 1); c.drawImage(im.cv, -im.p.ox, -im.p.oy); }
      c.restore();
    };
    if (look === "kyoru" && e.state === 1) for (let i = 3; i >= 1; i--) put(bx - f * i * 11, 0.42 / i, "sepia(1) hue-rotate(220deg) saturate(5) brightness(0.8)"); // violet afterimages
    let alpha = 1;
    if (look === "kyoru" && e.state === 9) { // stepping out of a violet seam in the air
      const k = cineK, h = 70 * Math.min(1, k * 2.2), w = 6 + 26 * Math.sin(Math.min(1, k * 1.6) * Math.PI) ;
      c.save(); c.globalCompositeOperation = "lighter";
      c.fillStyle = "rgba(164,92,255,0.55)"; c.beginPath(); c.ellipse(bx, by - 30, w, h, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(240,220,255,0.7)"; c.beginPath(); c.ellipse(bx, by - 30, w * 0.35, h * 0.9, 0, 0, Math.PI * 2); c.fill();
      c.restore();
      alpha = clamp01((k - 0.3) / 0.35);
    }
    if (alpha > 0) put(bx, alpha);
    if (look === "fischer1" && e.state === 8 && cineK > 0.7) { // the mask is off: violet light pours out, then the new body
      const k = (cineK - 0.7) / 0.3;
      c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = `rgba(190,130,255,${(0.7 * k).toFixed(3)})`;
      c.beginPath(); c.ellipse(bx, by - 30, 30 + k * 40, 40 + k * 30, 0, 0, Math.PI * 2); c.fill(); c.restore();
      const im2 = this.bossImg("fischer2", "idle", 0), s2 = sheetFrame("fischer2", "idle", 0);
      if (s2) { c.save(); c.globalAlpha = k; drawSheet(c, s2, bx, by, f, sheetScale("fischer2")); c.restore(); }
      else { c.save(); c.globalAlpha = k; c.translate(bx, by); c.scale(f, 1); c.drawImage(im2.cv, -im2.p.ox, -im2.p.oy); c.restore(); }
      if (k > 0.6) { c.save(); c.globalAlpha = (k - 0.6) / 0.4; c.strokeStyle = "#e2c4ff"; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + f * 6, by - 24); c.lineTo(bx + f * 34, by - 52); c.stroke(); c.restore(); } // the sword appearing
    }
  }
  /** The painted pictures from the owner's Grand Fischer sheet, shown during his two cinematics: the lost girl giving
   *  way to the Hollow; then the six panels of the mask coming off, one after another, and the awakened form. */
  private drawCineArt(W: number, H: number, k: number) {
    const cine = this.cine, c = this.ctx;
    if (!cine || (cine.kind !== "girl" && cine.kind !== "mask")) return;
    const card = (img: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, alpha: number) => {
      if (alpha <= 0) return;
      const maxH = H * 0.5, maxW = W * 0.42, sc = Math.min(maxH / sh, maxW / sw), w = sw * sc, h = sh * sc, x = W / 2 - w / 2, y = H * 0.14;
      c.save(); c.globalAlpha = alpha;
      c.fillStyle = "#0a0612"; c.fillRect(x - 6, y - 6, w + 12, h + 12);
      c.strokeStyle = "#a45cff"; c.lineWidth = 2; c.strokeRect(x - 5, y - 5, w + 10, h + 10);
      c.imageSmoothingEnabled = false; c.drawImage(img, sx, sy, sw, sh, x, y, w, h);
      c.restore();
    };
    const fadeOut = Math.min(1, cine.t * 2.5);
    if (cine.kind === "girl") {
      const g = art("art_girl"), h = art("art_hollow");
      if (g) card(g, 0, 0, g.naturalWidth, g.naturalHeight, Math.min(1, k * 4) * clamp01(1 - (k - 0.4) / 0.15) * fadeOut);
      if (h) card(h, 0, 0, h.naturalWidth, h.naturalHeight, clamp01((k - 0.5) / 0.12) * fadeOut);
      return;
    }
    const span = 0.8 / MASK_PANELS, i = Math.min(MASK_PANELS - 1, Math.floor(k / span)), within = (k - i * span) / span;
    if (k < 0.8) {
      const prev = i > 0 ? maskPanel(i - 1) : null, cur = maskPanel(i);
      if (prev && within < 0.3) card(prev.img, prev.sx, prev.sy, prev.sw, prev.sh, 1 - within / 0.3);
      if (cur) card(cur.img, cur.sx, cur.sy, cur.sw, cur.sh, i === 0 ? Math.min(1, k * 8) : Math.min(1, within / 0.3));
    } else {
      const last = maskPanel(MASK_PANELS - 1), aw = art("art_awakened"), t = clamp01((k - 0.8) / 0.08);
      if (last) card(last.img, last.sx, last.sy, last.sw, last.sh, (1 - t) * fadeOut);
      if (aw) card(aw, 0, 0, aw.naturalWidth, aw.naturalHeight, t * fadeOut);
    }
  }
  /** Posture (a gold bar under the foe once dented), armour plates (grey; cracked red while broken open), and the
   *  dizzy sparks of a broken foe. Bosses show their posture under the big health bar too (snapshot). */
  drawGuardState(e: Enemy, now: number) {
    const c = this.ctx, boss = isBoss(e), top = boss ? e.y + e.h + 6 : e.y - 12, w = boss ? Math.min(120, e.w + 30) : e.w + 2, x0 = e.x + e.w / 2 - w / 2;
    const ratio = e.postMax ? (e.post ?? 0) / e.postMax : 1;
    if ((e.brk ?? 0) > 0) { // broken: circling sparks over its head
      for (let i = 0; i < 3; i++) { const a = now * 6 + i * 2.1, sx = e.x + e.w / 2 + Math.cos(a) * 10, sy = e.y - 8 + Math.sin(a) * 3; c.fillStyle = "#ffd23c"; c.fillRect(sx - 1.5, sy - 1.5, 3, 3); }
    } else if (ratio < 0.999) {
      c.fillStyle = "#000"; c.fillRect(x0, top, w, 3);
      c.fillStyle = ratio < 0.3 ? "#ff9a3a" : "#ffd23c"; c.fillRect(x0 + 0.5, top + 0.5, (w - 1) * Math.max(0, ratio), 2);
    }
    if ((e.armMax ?? 0) > 0) { // a little plate beside the bar
      const px = x0 - 6, py = top - 2, open = (e.armOpen ?? 0) > 0;
      c.fillStyle = open ? "#ff5468" : (e.arm ?? 0) > 0 ? "#c8ccd8" : "#555a66";
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + 5, py); c.lineTo(px + 5, py + 4); c.lineTo(px + 2.5, py + 7); c.lineTo(px, py + 4); c.closePath(); c.fill();
      if (open) { c.strokeStyle = "#2a0006"; c.lineWidth = 1; c.beginPath(); c.moveTo(px + 1, py + 1); c.lineTo(px + 4, py + 5); c.stroke(); }
    }
  }
  /** Which frame of the owner's sheets shows this boss's animation. Where a sheet has no such animation (hurt for
   *  Grand Fischer, his mask coming off), the nearest frame stands in: a flash for hurt; the cinematic shows the
   *  sheet's own mask-removal panels on screen. */
  private sheetFor(e: Enemy, look: BossLook, anim: BossAnim, fr: number, now: number): { name: SheetName; fr: NonNullable<ReturnType<typeof sheetFrame>>; flash: boolean } | null {
    if (typeof document === "undefined") return null;
    const of = BOSS_FRAMES[look][anim] ?? 1, cyc = (fps: number) => Math.floor(now * fps + (e.id ?? 0));
    let name: SheetName = look === "kyoru" ? "kyoru" : look, a: string = anim, i = fr, n: number | undefined = of, flash = false;
    if (look === "kyoru" && anim === "idle" && Math.abs(e.vx) > 8) { a = Math.abs(e.vx) > 90 ? "run" : "walk"; i = cyc(Math.abs(e.vx) > 90 ? 14 : 9); n = undefined; } // he walks and runs on his own frames
    if (look !== "kyoru" && (anim === "hurt" || anim === "maskoff" || anim === "death")) { a = "idle"; i = cyc(5); n = undefined; flash = anim === "hurt"; }
    if (look === "fischer1" && anim === "maskoff") name = "fischer1";
    const got = sheetFrame(name, a, i, n);
    return got ? { name, fr: got, flash } : null;
  }
  /** The girl becoming Grand Fischer: she shakes, darkness pours out of her, the Hollow rises out of it. */
  drawGirlChange(bx: number, by: number, f: number, k: number, now: number) {
    const c = this.ctx, girl = npcById("girl");
    if (k < 0.5 && girl) {
      const shake = k > 0.15 ? Math.sin(now * 60) * (k * 4) : 0, stretch = 1 + Math.max(0, k - 0.3) * 1.2;
      c.save(); c.filter = k > 0.25 ? `brightness(${(1 - (k - 0.25) * 2).toFixed(2)})` : "none";
      const gf = sheetFrame("girl", k < 0.15 ? "talk" : "hurt", Math.floor(now * 8));
      if (gf) { c.translate(bx + shake, by); c.scale(1, stretch); drawSheet(c, gf, 0, 0, f, sheetScale("girl")); } // her own frames, shaking
      else this.drawBody(girl.look, {}, { mode: k < 0.15 ? "talk" : "hurt", phase: 0, t: now, frame: Math.floor(now * 8) % 4 }, bx + shake, by - 28 - (stretch - 1) * 28, f, 1, stretch);
      c.restore();
    }
    const dk = clamp01((k - 0.2) / 0.5), r = 8 + dk * 70;
    if (dk > 0) { // a mass of dark violet energy, swelling, then thinning as the Hollow comes out of it
      const fade = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      c.save(); c.globalAlpha = 0.85 * fade;
      const g = c.createRadialGradient(bx, by - 30, 2, bx, by - 30, r);
      g.addColorStop(0, "#05010a"); g.addColorStop(0.6, "#2a0f4a"); g.addColorStop(1, "rgba(164,92,255,0)");
      c.fillStyle = g; c.beginPath(); c.arc(bx, by - 30, r, 0, Math.PI * 2); c.fill(); c.restore();
    }
    if (k > 0.5) {
      const hk = clamp01((k - 0.5) / 0.4), im = this.bossImg("fischer1", "idle", Math.floor(now * 5) % 4), s0 = 0.35 + 0.65 * hk;
      const hf = sheetFrame("fischer1", "idle", Math.floor(now * 5));
      if (hf) { c.save(); c.globalAlpha = hk; drawSheet(c, hf, bx, by, f, sheetScale("fischer1") * s0); c.restore(); }
      else { c.save(); c.globalAlpha = hk; c.translate(bx, by); c.scale(f * s0, s0); c.drawImage(im.cv, -im.p.ox, -im.p.oy); c.restore(); }
    }
  }
  /** Fading remains of fallen Hollows (the Menos Grande plays its own death frames). */
  deathFx: { look: HollowLook | null; boss?: BossLook | undefined; x: number; y: number; face: number; t: number; frame: number }[] = [];
  /** A fallen Hollow comes apart into spirit particles; the Menos Grande plays its five death frames. */
  drawDeaths(now: number) {
    if (typeof document === "undefined") return;
    const c = this.ctx;
    for (const d of this.deathFx) {
      if (d.boss) {
        const fade = Math.max(0, 1 - Math.max(0, d.t - 1.2) / 0.4);
        if (d.boss === "kyoru") { const fr = sheetFrame("kyoru", "death", Math.min(4, Math.floor((d.t / 1.4) * 5)), 5); if (fr) { c.save(); c.globalAlpha = fade; drawSheet(c, fr, Math.round(d.x), Math.round(d.y), d.face || 1, sheetScale("kyoru")); c.restore(); continue; } }
        if (d.boss === "fischer2") { // his sheet has no death frames: his own standing frame comes apart into violet light
          const fr = sheetFrame("fischer2", "idle", 0);
          if (fr) {
            const k = clamp01(d.t / 1.4);
            c.save(); c.globalAlpha = 1 - k; c.filter = `brightness(${(1 + k * 1.5).toFixed(2)}) sepia(${k.toFixed(2)}) hue-rotate(${Math.round(k * 220)}deg)`;
            drawSheet(c, fr, Math.round(d.x), Math.round(d.y + k * 6), d.face || 1, sheetScale("fischer2") * (1 - k * 0.15));
            c.restore(); continue;
          }
        }
        const im = this.bossImg(d.boss, "death", Math.min(4, Math.floor((d.t / 1.4) * 5)));
        c.save(); c.translate(Math.round(d.x), Math.round(d.y)); c.scale(d.face || 1, 1); c.globalAlpha = Math.max(0, 1 - Math.max(0, d.t - 1.2) / 0.4);
        c.drawImage(im.cv, -im.p.ox, -im.p.oy); c.restore(); continue;
      }
      if (!d.look) continue;
      const grande = d.look === "grande", life = grande ? 1.6 : 0.55;
      if (grande) { const fr = sheetFrame("menos", "death", Math.min(4, Math.floor((d.t / life) * 5)), 5); if (fr) { c.save(); c.globalAlpha = Math.max(0, 1 - Math.max(0, d.t - 1.1) / 0.5); drawSheet(c, fr, Math.round(d.x), Math.round(d.y), d.face || 1, sheetScale("menos")); c.restore(); continue; } }
      const im = grande ? this.hollowImg("grande", "death", Math.min(4, Math.floor((d.t / life) * 5))) : this.hollowImg(d.look, "idle", 0);
      c.save(); c.translate(Math.round(d.x), Math.round(d.y)); c.scale(d.face || 1, 1);
      c.globalAlpha = grande ? Math.max(0, 1 - Math.max(0, d.t - 1.1) / 0.5) : Math.max(0, 1 - d.t / life);
      if (!grande) { c.filter = "brightness(1.8) hue-rotate(220deg)"; c.translate(0, -d.t * 12); } // a pale flicker rising away
      c.drawImage(im.cv, -im.p.ox, -im.p.oy);
      c.filter = "none"; c.restore();
    }
    c.globalAlpha = 1; void now;
  }
  /** Draw a Hollow from its pixel art. Returns false for enemies that are drawn the old way. */
  drawHollow(e: Enemy, now: number): boolean {
    const look = this.lookOf(e);
    if (!look || typeof document === "undefined") return false;
    const c = this.ctx, [anim, f] = this.animOf(e, look, now), im = this.hollowImg(look, anim, f);
    const bx = Math.round(e.x + e.w / 2), by = Math.round(e.y + e.h);
    if (look === "grande" && e.state === 9) { // the tear in the sky it climbs out of
      const k = clamp01(1 - e.st / 3.2), cy = e.y + e.h * 0.45;
      c.fillStyle = "#a45cff"; c.beginPath(); c.ellipse(bx, cy, 24 + 60 * k, e.h * 0.6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#05010a"; c.beginPath(); c.ellipse(bx, cy, 18 + 60 * k, e.h * 0.58, 0, 0, Math.PI * 2); c.fill();
      c.globalAlpha = k;
    }
    const sheet = look === "grande" ? sheetFrame("menos", anim, f, HOLLOW_FRAMES.grande[anim]) : null;
    if (sheet) drawSheet(c, sheet, bx, by, e.face || 1, sheetScale("menos")); // the owner's own Menos Grande frames
    else {
      c.save(); c.translate(bx, by); c.scale(e.face || 1, 1);
      if (e.hurt > 0 && look !== "grande") c.filter = "brightness(2.6) saturate(0.3)";
      const kick = e.hurt > 0 ? -Math.round(e.hurt * 10) : 0; // a little recoil when hit
      c.drawImage(im.cv, -im.p.ox + kick, -im.p.oy);
      c.filter = "none";
      c.restore();
    }
    c.globalAlpha = 1;
    if (look === "grande" && e.state === 2) { // the Cero: one violet beam from its beak
      const mx = e.x + e.w / 2 + (e.face || 1) * 30, my = e.y + 20, a = e.aim ?? 0, w = 16 + Math.sin(now * 40) * 3;
      c.save(); c.translate(mx, my); c.rotate(a);
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "rgba(155,77,255,0.55)"; c.fillRect(0, -w, 900, w * 2);
      c.fillStyle = "rgba(214,180,255,0.8)"; c.fillRect(0, -w * 0.5, 900, w);
      c.fillStyle = "#ffffff"; c.fillRect(0, -w * 0.18, 900, w * 0.36);
      c.globalCompositeOperation = "source-over"; c.restore();
    }
    return true;
  }
  /** The spawn rules, enforced for every enemy that is not a called boss: Adjuchas live only in Hueco Mundo, and
   *  the Menos Grande and the Vasto Lorde never appear as ordinary enemies. */
  allowedKind(kind: Kind): Kind {
    if (kind === "adjuchas" && this.realm !== "hueco") return "fishbone";
    if (kind === "grande" || kind === "boss" || kind === "menos") return "hollow";
    return kind;
  }
  mkEnemy(kind: Kind, x: number, y: number, aggro = false): Enemy {
    if (!this.summoning) kind = this.allowedKind(kind);
    const s = KIND[kind];
    const e: Enemy = { id: ++this.eid, x, y, vx: 0, vy: 0, w: s.w, h: s.h, ground: false, kind, hp: s.hp, max: s.hp, cd: 0, hurt: 0, dot: 0, slow: 0, bind: 0, t: 0, state: 0, st: 0, face: 1, aggro, lost: aggro ? 99 : 0, look: 0, wdir: 0, wt: 2 };
    this.enemies.push(e);
    return e;
  }

  spawnEnemy(night: boolean, under: boolean, desert: boolean, depth: number, boss: boolean, near?: { x: number; y: number }) {
    const p = near ?? this.p;
    for (let tries = 0; tries < 12; tries++) {
      const side = this.r() < 0.5 ? -1 : 1;
      const tx = Math.floor(p.x / TS) + side * (26 + Math.floor(this.r() * 14));
      if (!this.endless && (tx < 2 || tx >= WW - 2)) continue;
      if (!under && this.safe && tx > this.safe[0] - 3 && tx < this.safe[1] + 3) continue;
      // the Menos Grande and the Vasto Lorde never wander in: they only come when called, as bosses (spawnBoss)
      const big = false;
      let kind: Kind = "hollow";
      const roll = this.r(), late = this.day >= 2 || this.invasion;
      if (roll < (under ? 0.34 : 0.24)) kind = "flyer";
      else if (roll < 0.42 && (depth > 60 || desert || this.day >= 3 || this.invasion)) kind = "leaper";
      else if (roll < 0.54 && !under && night && (desert || late)) kind = "caster"; // Menos Pequeño, at night
      else if (roll < 0.66 && (late || depth > 40)) kind = "swordsman";
      else if (roll < 0.74 && (night || depth > 60) && (this.day >= 3 || depth > 90 || this.invasion)) kind = "fishbone";
      else if (roll < 0.77 && !under && night && this.realm === "living" && !this.enemies.some((q) => q.kind === "rift")) kind = "rift"; // a Garganta that lets small Hollows through
      if (!under && this.realm !== "living" && this.r() < 0.4) kind = this.realm === "hueco" ? (this.r() < 0.2 ? "fishbone" : "adjuchas") : "brute";
      kind = this.allowedKind(kind);
      const s = KIND[kind];
      let ty: number;
      if (under) {
        ty = Math.floor(p.y / TS) + Math.floor((this.r() - 0.5) * 20);
        if (this.solid(tx, ty) || this.solid(tx, ty - 1)) continue;
      } else ty = (this.topAt(tx) ?? 60) - 1;
      if (this.wetNear(tx, ty)) continue; // nothing comes out of the sea, or spawns under water
      const hp = Math.round(s.hp * (1 + Math.min(8, this.day - 1) * 0.12) * (kind === "adjuchas" || kind === "brute" ? 1 : this.realm === "hueco" ? 1.5 : this.realm === "soul" ? 1.8 : 1));
      const e: Enemy = { id: ++this.eid, x: tx * TS, y: ty * TS - s.h + TS, vx: 0, vy: 0, w: s.w, h: s.h, ground: false, kind, hp, max: hp, cd: 2, hurt: 0, dot: 0, slow: 0, bind: 0, t: this.r() * 10, state: 0, st: 0, face: 1, aggro: false, lost: 0, look: 0, wdir: 1, wt: 0 };
      if (big) { if (under) continue; e.y = (this.topAt(tx) ?? 60) * TS - s.h - 1; }
      if (kind === "rift") { e.y -= 28; e.st = 22; e.cd = 1.2; e.aggro = true; }
      else if (this.hits(e)) continue;
      this.enemies.push(e);
      if (kind !== "rift" && this.r() < this.eliteChance * (this.invasion ? 1.5 : 1)) { // now and then, an elite
        const pool = ELITES.filter((v) => v !== "ancient" || this.day >= 3 || depth > 60 || this.realm !== "living");
        this.makeElite(e, pool[Math.floor(this.r() * pool.length)] ?? "swift");
      }
      if (big) { this.say("You feel a heavy reiatsu... a Menos is wandering close."); this.sfx.play("cero"); }
      return;
    }
  }

  // ---------- realms, places and people ----------
  realm: Realm = "living";
  story: StoryState = newStory();
  sites: Partial<Record<Realm, Site[]>> = {};
  maps: Partial<Record<Realm, RealmMap>> = {};
  /** Saved changes for realms not visited yet this session. */
  pending: Partial<Record<Realm, number[]>> = {};
  at: Partial<Record<Realm, [number, number]>> = {};
  beds: Partial<Record<Realm, [number, number]>> = {};
  /** Rows above this are a sky island, so they do not count as the ground surface. */
  skyFloor: Int16Array = new Int16Array(WW);
  loreAt = new Map<string, string>();
  court: { C: number; L: number } | null = null;
  /** Columns between which no Hollow appears above ground (inside the Seireitei walls). */
  safe: [number, number] | null = null;
  npcs: Npc[] = [];
  dialog: Dialog | null = null;
  notes: { title: string; sub: string; t: number }[] = [];
  legacy = false;
  /** Set only while a boss is being called, so bosses get past the ordinary spawn rules. */
  private summoning = false;
  /** World shaping version (see GEN). Old worlds keep the shape they were made with. */
  gen = 1;
  /** Shaping for worlds made since version 2: far fewer cave mouths on the surface, spread out, and long tunnels
   *  that join the caves below into larger systems. Runs right after generate(), with its own dice, so a world
   *  is the same on every load; worlds made before it are left exactly as they were. */
  reshape(realm: Realm) {
    if (this.gen < 2) return;
    const r = rng(this.seed + 5151 + REALM_ORDER.indexOf(realm) * 389);
    for (let x = 0; x < WW; x++) this.recalcTop(x);
    // 1. find the mouths: places where the ground drops far below the land around it
    const ground = (x: number) => { const a: number[] = []; for (let k = -8; k <= 8; k++) a.push(this.topAt(Math.max(0, Math.min(WW - 1, x + k))) ?? 0); a.sort((p, q) => p - q); return a[8] ?? 0; };
    const mouths: [number, number, number][] = [];
    for (let x = 4; x < WW - 4; x++) {
      const g = ground(x);
      if ((this.topAt(x) ?? 0) - g < 7) continue;
      const last = mouths[mouths.length - 1];
      if (last && x - last[1] <= 2) { last[1] = x; continue; }
      mouths.push([x, x, g]);
    }
    // 2. keep a few, far apart; close the rest just under the surface (the tunnels below stay)
    const keep: number[] = [];
    for (const [a, b, g] of mouths) {
      const mid = (a + b) / 2;
      if (!keep.some((k) => Math.abs(k - mid) < 120) && r() < 0.8) { keep.push(mid); continue; }
      for (let x = a - 1; x <= b + 1; x++) {
        const bio = this.biome(x);
        for (let y = g; y <= g + 12; y++) {
          const i = y * WW + x;
          if (this.tiles[i] !== AIR) continue;
          const d = y - g;
          this.tiles[i] = d === 0 ? (bio === "desert" ? SAND : bio === "snow" ? SNOW : GRASS) : d < 7 ? (bio === "desert" ? SAND : bio === "snow" && d < 4 ? SNOW : DIRT) : bio === "desert" ? SANDSTONE : STONE;
        }
      }
    }
    // 3. long winding tunnels deep down, joining caverns into systems worth exploring
    for (let i = 0; i < 7; i++) {
      let x = 40 + r() * (WW - 80), y = 110 + r() * (WH - 160), a = r() < 0.5 ? 0 : Math.PI;
      const len = 260 + r() * 220;
      for (let k = 0; k < len; k++) {
        const rad = 1.8 + Math.sin(k * 0.08) * 0.7 + (k % 60 < 6 ? 1.5 : 0); // swells into small chambers now and then
        for (let yy = Math.floor(y - rad); yy <= y + rad; yy++) for (let xx = Math.floor(x - rad); xx <= x + rad; xx++) {
          if (xx < 1 || yy < 90 || xx >= WW - 1 || yy >= WH - 6 || (xx - x) ** 2 + (yy - y) ** 2 > rad * rad) continue;
          const t = this.tiles[yy * WW + xx];
          if (t === STONE || t === DARK || t === DIRT || t === SANDSTONE || t === ICE) this.tiles[yy * WW + xx] = AIR;
        }
        a += (r() - 0.5) * 0.35; a = Math.atan2(Math.sin(a) * 0.6, Math.cos(a)); // mostly level
        x += Math.cos(a); y += Math.sin(a) * 0.8;
        if (x < 4 || x > WW - 4) a = Math.PI - a;
      }
    }
    for (let x = 0; x < WW; x++) this.recalcTop(x);
  }
  chapterSeen = 0;
  storyT = 0;
  amb = new Ambience();

  /** Decide where a realm's buildings, ruins and people go. Reads only the freshly generated terrain. */
  plan(realm: Realm): Site[] {
    const r = rng(this.seed + 101 + REALM_ORDER.indexOf(realm) * 977), mid = Math.floor(WW / 2), out: Site[] = [];
    const taken: [number, number][] = [], caves: [number, number][] = [];
    const free = (x: number, w: number) => x > 8 && x + w < WW - 8 && !taken.some(([a, b]) => x < b + 8 && x + w > a - 8);
    const span = (x: number, w: number) => { let lo = 0, hi = WH; for (let i = -1; i <= w; i++) { const t = this.topAt(x + i) ?? 0; lo = Math.max(lo, t); hi = Math.min(hi, t); } return { lo, hi }; };
    const surface = (w: number, ok: (x: number) => boolean = () => true) => {
      let x = 10;
      for (let i = 0; i < 500; i++) { x = 10 + Math.floor(r() * (WW - 20 - w)); const g = span(x, w); if (free(x, w) && ok(x + w / 2) && g.lo - g.hi <= 3 + Math.floor(i / 60)) break; }
      taken.push([x, x + w]);
      return { x, y: span(x, w).lo };
    };
    const cavern = () => { // a spot that is already open cave, so the room joins the tunnels
      let x = 20, y = 120;
      for (let i = 0; i < 2000; i++) {
        x = 16 + Math.floor(r() * (WW - 32)); y = (this.topAt(x) ?? 66) + 24 + Math.floor(r() * 70);
        if (y < WH - 44 && this.get(x, y) === AIR && (this.walls[y * WW + x] ?? 0) !== 3 && !caves.some(([a, b]) => Math.abs(a - x) < 30 && Math.abs(b - y) < 14)) break;
      }
      y = Math.min(y, WH - 44); caves.push([x, y]);
      return { x: x - 5, y: y + 2 };
    };
    const add = (kind: SiteKind, at: { x: number; y: number }, w: number, extra: Partial<Site> = {}) => {
      const s: Site = { id: `${realm}:${kind}:${out.length}`, kind, tag: `${realm}:${kind}`, x: at.x, y: at.y, w, nx: at.x + Math.floor(w / 2), ...extra };
      out.push(s); return s;
    };
    const far = (d: number) => (x: number) => Math.abs(x - mid) > d;
    const within = (a: number, b: number) => (x: number) => Math.abs(x - mid) > a && Math.abs(x - mid) < b;
    const island = (x: number) => Math.max(14, span(x - 6, 29).hi - 20 - Math.floor(r() * 5));
    const tablets = TABLETS[realm];
    let ti = 0;
    const nextLore = () => tablets[ti++ % tablets.length] ?? "balance";
    if (realm === "hueco") { taken.push([mid - 8, mid + 8]); add("arrival", { x: mid - 2, y: this.topAt(mid) ?? 66 }, 5, { portal: GARGANTA }); }
    if (realm === "soul") { // the Seireitei sits in the middle; the gate of souls opens outside its west wall
      const C = mid, L = this.topAt(C) ?? 66;
      this.court = { C, L };
      taken.push([C - 130, C + 100]);
      add("arrival", { x: C - 114, y: this.topAt(C - 112) ?? L }, 5, { portal: SENKAIMON });
      add("gate", { x: C - 92, y: L }, 8, { npc: "jidanbo", nx: C - 88 });
      add("barracks", { x: C - 66, y: L }, 15, { npc: "unohana" });
      add("barracks", { x: C - 42, y: L }, 15, { npc: "byakuya" });
      add("hall", { x: C - 14, y: L }, 29, { npc: "yamamoto", name: "The great hall" });
      add("lab", { x: C + 42, y: L + 18 }, 19, { npc: "mayuri", name: "A hidden laboratory", nx: C + 47 });
    }
    for (const n of NPCS) {
      if (n.realm !== realm || n.when || n.roam) continue; // travellers are placed by Game.people, never here (and draw no dice)
      if (r() > (n.chance ?? 0.7) && !n.key) continue; // some people only turn up in some worlds
      if (n.site === "house") add("house", surface(9, n.id === "urahara" ? within(16, 70) : far(realm === "soul" ? 0 : 30)), 9, { npc: n.id });
      else if (n.site === "sky") { const a = surface(17, far(40)); add("sky", { x: a.x, y: island(a.x) }, 17, { npc: n.id, name: "A sky island" }); }
      else if (n.site === "cave") add("cave", cavern(), 11, { npc: n.id });
      else if (n.site === "ruin") { const a = surface(12, far(30)); add("ruin", a, 12, { npc: n.id, lore: nextLore(), name: "Ancient ruins", nx: a.x + 2 }); }
      else if (n.site === "camp") add("camp", surface(9, n.id === "nel" ? within(14, 80) : far(30)), 9, { npc: n.id });
    }
    if (realm === "living") {
      add("rift", surface(11, within(50, 200)), 11, { lore: "rift", name: "The scorched crater" });
      const a = surface(17, far(60));
      add("sky", { x: a.x, y: island(a.x) }, 17, { name: "An abandoned sky island", relic: true }).tag = "living:skyruin";
      add("village", surface(31, far(50)), 31, { lore: "village", name: "An empty village" });
    }
    for (let i = 0; i < (realm === "soul" ? 1 : 3); i++) add("ruin", surface(12, far(30)), 12, { lore: nextLore(), relic: i === 0, name: "Ancient ruins" });
    for (let i = 0; i < (realm === "living" ? 3 : 2); i++) add("deepruin", cavern(), 11, { lore: nextLore(), relic: true, name: "Buried ruins" });
    // Soul Society's gates, the Senkaimon: added after everything else with their own dice, so worlds made
    // before them keep every other place exactly where it was
    if (realm === "living" || realm === "soul") {
      const g = rng(this.seed + 4243 + REALM_ORDER.indexOf(realm) * 31), lore = realm === "living" ? ["gate1", "gate2", "gate3"] : ["gate4"];
      const gates: number[] = [];
      for (const lr of lore) for (let i = 0; i < 600; i++) {
        const x = 16 + Math.floor(g() * (WW - 40)), sp = span(x, 9);
        // spread out (when the world has room), so every part of the map has a gate within reach
        const apart = i < 400 ? Math.floor(WW / (lore.length + 2)) : 30;
        if (!free(x, 9) || sp.lo - sp.hi > 3 + Math.floor(i / 100) || (realm === "living" && Math.abs(x - mid) < 40) || gates.some((o) => Math.abs(o - x) < apart)) continue;
        gates.push(x); taken.push([x, x + 9]); add("senkaimon", { x, y: sp.lo }, 9, { lore: lr, name: "A Senkaimon" }); break;
      }
    }
    // homes of the people who come only to one race: also last, with their own dice. Every world has them
    // (so a shared world is the same for everyone); they stand empty for the other races.
    const hr = rng(this.seed + 6007 + REALM_ORDER.indexOf(realm) * 53);
    for (const n of NPCS) {
      if (!n.own || n.realm !== realm) continue;
      const w = n.site === "ruin" ? 12 : 9;
      for (let i = 0; i < 800; i++) {
        const x = 16 + Math.floor(hr() * (WW - 40)), sp = span(x, w);
        if (!free(x, w) || sp.lo - sp.hi > 3 + Math.floor(i / 120) || Math.abs(x - mid) < 30) continue;
        taken.push([x, x + w]);
        if (n.site === "ruin") add("ruin", { x, y: sp.lo }, w, { npc: n.id, name: "Ancient ruins", nx: x + 2 });
        else add("house", { x, y: sp.lo }, w, { npc: n.id });
        break;
      }
    }
    return out;
  }

  /** A walled room with a roof: floor on row y, `h` rows of headroom, doors at both ends. */
  box(put: Put, wl: Put, x: number, y: number, w: number, h: number, m: { wall: number; floor: number; roof: number; door: number }) {
    for (let xx = -2; xx <= w + 1; xx++) for (let yy = y - h - 8; yy < y; yy++) if ((xx >= 0 && xx < w) || yy >= y - 3) put(x + xx, yy, AIR);
    for (let xx = 0; xx < w; xx++) {
      put(x + xx, y, m.floor);
      for (let yy = y + 1; yy < y + 10 && !this.solid(x + xx, yy); yy++) put(x + xx, yy, STONE);
      put(x + xx, y - h - 1, m.wall);
      for (let yy = y - h; yy < y; yy++) { wl(x + xx, yy, 3); if (xx === 0 || xx === w - 1) put(x + xx, yy, yy >= y - 2 ? m.door : m.wall); }
    }
    for (let xx = -1; xx <= w; xx++) put(x + xx, y - h - 2, m.roof);
    for (let xx = 1; xx < w - 1; xx++) put(x + xx, y - h - 3, m.roof);
  }
  /** True when the player has already changed blocks where a site would go. */
  touched(s: Site) {
    for (let y = s.y - 12; y <= s.y + 4; y++) for (let x = s.x - 2; x <= s.x + s.w + 2; x++) { const i = y * WW + x; if (x >= 0 && y >= 0 && x < WW && y < WH && this.tiles[i] !== this.orig[i]) return true; }
    return false;
  }
  /** Write a realm's sites into the map. With `tiles` off only backgrounds and bookkeeping are written (old worlds that already hold the blocks). */
  stamp(realm: Realm, tiles: boolean, gentle = false) {
    const put: Put = (x, y, t) => { if (tiles && x >= 0 && y >= 0 && x < WW && y < WH - 4) this.tiles[y * WW + x] = t; };
    const none: Put = () => undefined;
    const wl: Put = (x, y, w) => { if (x >= 0 && y >= 0 && x < WW && y < WH) this.walls[y * WW + x] = w; };
    if (realm === "soul" && this.court) this.stampCourt(put, wl);
    for (const s of this.sites[realm] ?? []) this.build(s, gentle && this.touched(s) ? none : put, wl, realm);
    for (let x = 0; x < WW; x++) this.recalcTop(x);
  }
  build(s: Site, put: Put, wl: Put, realm: Realm) {
    const r = rng(this.seed + s.x * 131 + s.y * 7), k = s.kind, y = s.y;
    const tab = (x: number, ty: number, lore?: string) => { const key = `${realm}:${ty * WW + x}`; put(x, ty, TABLET); this.loreAt.set(key, lore ?? "balance"); this.tabCtx.set(key, { key, realm, kind: s.kind, biome: biomeOf(realm, x), deep: ty > (this.topAt(x) ?? 0) + 12 }); };
    const ground = (x: number) => { let gy = y - 8; while (gy < WH - 5 && !this.solid(x, gy)) gy++; return gy; };
    const mat = realm === "hueco" ? { wall: SANDBRICK, floor: SANDBRICK, roof: SANDBRICK, door: AIR } : { wall: PLANK, floor: PLANK, roof: ROOFTILE, door: DOOR };
    if (k === "house") { this.box(put, wl, s.x, y, s.w, 4, mat); put(s.x + 2, y - 4, PAPERLAMP); put(s.x + s.w - 2, y - 1, BOOKSHELF); }
    else if (k === "village") {
      for (let i = 0; i < 3; i++) {
        const x = s.x + i * 11;
        this.box(put, wl, x, y, 9, 4, { ...mat, door: AIR });
        for (let n = 0; n < 9; n++) put(x + Math.floor(r() * 9), y - 3 - Math.floor(r() * 5), AIR);
        if (i !== 1) put(x + 6, y - 1, CHEST);
      }
      tab(s.x + 15, y - 1, s.lore);
    } else if (k === "sky") {
      const cx = s.x + 8, ruin = !s.npc;
      for (let dx = -8; dx <= 8; dx++) {
        const d = 1 + Math.round(3 * Math.sqrt(1 - (dx / 8.5) ** 2));
        for (let j = 0; j <= d; j++) put(cx + dx, y + j, j === 0 ? GRASS : j < d ? DIRT : STONE);
        this.skyFloor[cx + dx] = Math.max(this.skyFloor[cx + dx] ?? 0, y + d + 1);
      }
      this.box(put, wl, cx - 3, y, 7, 4, ruin ? { ...mat, door: AIR } : mat);
      if (ruin) { for (let n = 0; n < 7; n++) put(cx - 3 + Math.floor(r() * 7), y - 4 - Math.floor(r() * 4), AIR); put(cx - 1, y - 1, CHEST); put(cx + 1, y - 1, RELIC); }
      else put(cx - 1, y - 4, PAPERLAMP);
      // wooden steps down to the ground: the way up is a climb
      const side = r() < 0.5 ? -1 : 1, gap = ruin ? 6 : 4;
      for (let j = 0, row = y + 1; j < 40; j++, row += gap) {
        const sx = cx + side * (10 + (j % 2) * 5);
        if (row >= (this.topAt(sx) ?? WH) - 2) break;
        for (let i = 0; i < 3; i++) put(sx + i * side, row, PLATFORM);
      }
    } else if (k === "cave" || k === "deepruin") {
      const m = k === "deepruin" ? DEEPBRICK : realm === "hueco" ? SANDBRICK : BRICK, w = s.w;
      for (let xx = -7; xx < w + 7; xx++) {
        const inside = xx >= 0 && xx < w, edge = xx === -1 || xx === w;
        if (inside || edge) { put(s.x + xx, y, m); put(s.x + xx, y - 5, m); }
        else if (!this.solid(s.x + xx, y)) put(s.x + xx, y, m);
        for (let yy = y - 4; yy < y; yy++) {
          if (this.get(s.x + xx, yy) === SEKKI) continue;
          put(s.x + xx, yy, edge && yy === y - 4 ? m : AIR);
          if (inside) wl(s.x + xx, yy, 3);
        }
      }
      put(s.x + 1, y - 4, LANTERN); put(s.x + w - 2, y - 4, LANTERN);
      if (k === "deepruin") { tab(s.x + 5, y - 1, s.lore); put(s.x + 3, y - 1, RELIC); put(s.x + 8, y - 1, CHEST); for (let n = 0; n < 3; n++) put(s.x + Math.floor(r() * w), y - 5, AIR); }
    } else if (k === "ruin") {
      const m = realm === "hueco" ? SANDBRICK : realm === "soul" ? WHITEWALL : BRICK;
      for (const xx of [0, 4, 8, 11]) { const gy = ground(s.x + xx), h = 2 + Math.floor(r() * 4); for (let j = 1; j <= h; j++) put(s.x + xx, gy - j, m); }
      const cx = s.x + 6, gy = ground(cx);
      for (let j = 1; j <= 3; j++) put(cx, gy - j, AIR);
      tab(cx, gy - 1, s.lore);
      if (s.relic) put(s.x + 7, ground(s.x + 7) - 1, RELIC);
    } else if (k === "rift") {
      const cx = s.x + 5;
      for (let dx = -5; dx <= 5; dx++) {
        const d = Math.max(0, Math.round(3 - Math.abs(dx) * 0.55));
        for (let yy = y - 7; yy < y + d; yy++) put(cx + dx, yy, AIR);
        put(cx + dx, y + d, DARK); put(cx + dx, y + d + 1, DARK);
      }
      tab(cx, y + 2, s.lore);
    } else if (k === "camp") {
      for (let xx = -1; xx <= s.w; xx++) { for (let yy = y - 6; yy < y; yy++) put(s.x + xx, yy, AIR); put(s.x + xx, y, SANDBRICK); }
      for (const xx of [0, s.w - 1]) for (let j = 1; j <= 3; j++) put(s.x + xx, y - j, FENCE);
      for (let xx = 0; xx < s.w; xx++) put(s.x + xx, y - 4, PLATFORM);
      put(s.x + 2, y - 1, CAMPFIRE); put(s.x + s.w - 2, y - 3, PAPERLAMP);
    } else if (k === "arrival" && s.portal) {
      for (let xx = 0; xx < s.w; xx++) { for (let yy = y - 7; yy < y; yy++) put(s.x + xx, yy, AIR); put(s.x + xx, y, realm === "hueco" ? SANDBRICK : BRICK); }
      put(s.x + 2, y - 1, s.portal);
      if (s.portal === SENKAIMON) this.gateKeys.add(`${realm}:${(y - 1) * WW + s.x + 2}`);
    } else if (k === "senkaimon") { // a gate of Soul Society: a white stone dais, two lanterns, a sealed gate and a stone explaining it
      for (let xx = -1; xx <= s.w; xx++) {
        for (let yy = y - 9; yy < y; yy++) put(s.x + xx, yy, AIR);
        put(s.x + xx, y, xx < 0 || xx >= s.w ? STONE : QUARTZBLOCK);
        for (let yy = y + 1; yy < y + 7 && !this.solid(s.x + xx, yy); yy++) put(s.x + xx, yy, STONE);
      }
      for (const xx of [0, s.w - 1]) { put(s.x + xx, y - 1, FENCE); put(s.x + xx, y - 2, FENCE); put(s.x + xx, y - 3, LANTERN); }
      put(s.x + 4, y - 1, SENKAIMON); this.gateKeys.add(`${realm}:${(y - 1) * WW + s.x + 4}`);
      tab(s.x + 1, y - 1, s.lore);
    }
  }
  /** The Seireitei: level paved ground between two white walls, barracks, the great hall, and a sealed laboratory below. */
  stampCourt(put: Put, wl: Put) {
    if (!this.court) return;
    const { C, L } = this.court, X0 = C - 82, X1 = C + 82, m = { wall: WHITEWALL, floor: BRICK, roof: ROOFTILE, door: SHOJIDOOR };
    const tab = (x: number, y: number, lore: string) => { const key = `soul:${y * WW + x}`; put(x, y, TABLET); this.loreAt.set(key, lore); this.tabCtx.set(key, { key, realm: "soul", kind: "hall", biome: "forest", deep: false }); };
    for (let x = X0 - 12; x <= X1 + 12; x++) {
      const outd = x < X0 ? X0 - x : x > X1 ? x - X1 : 0, lvl = outd ? Math.round(L + ((this.topAt(x) ?? L) - L) * outd / 12) : L;
      for (let y = 6; y < lvl; y++) put(x, y, AIR);
      for (let y = lvl + 1; y < lvl + 14 && !this.solid(x, y); y++) put(x, y, STONE);
      put(x, lvl, outd ? GRASS : BRICK);
    }
    for (const wx of [X0, X1 - 2]) {
      for (let i = 0; i < 3; i++) for (let y = L - 14; y < L; y++) put(wx + i, y, y >= L - 5 ? AIR : WHITEWALL);
      for (let i = -1; i <= 3; i++) put(wx + i, L - 15, ROOFTILE);
    }
    this.box(put, wl, C - 66, L, 15, 5, m); this.box(put, wl, C - 42, L, 15, 5, m); this.box(put, wl, C + 22, L, 13, 5, m);
    this.box(put, wl, C - 14, L, 29, 8, m);
    for (let xx = 2; xx < 27; xx++) put(C - 14 + xx, L - 12, ROOFTILE);
    for (let xx = 5; xx < 24; xx++) put(C - 14 + xx, L - 13, ROOFTILE);
    for (const xx of [4, 10, 18, 24]) put(C - 14 + xx, L - 8, PAPERLAMP);
    tab(C + 7, L - 1, "sokyoku"); tab(C - 76, L - 1, "gotei");
    put(C - 62, L - 5, PAPERLAMP); put(C - 54, L - 1, BOOKSHELF); put(C - 38, L - 5, PAPERLAMP); put(C - 30, L - 1, BOOKSHELF);
    put(C + 25, L - 1, BOOKSHELF); put(C + 27, L - 1, BOOKSHELF); put(C + 31, L - 1, CHEST); put(C + 28, L - 5, PAPERLAMP);
    for (const lx of [C - 72, C - 46, C - 20, C + 18, C + 40, C + 66]) { put(lx, L - 1, FENCE); put(lx, L - 2, FENCE); put(lx, L - 3, PAPERLAMP); }
    // Twelfth Squad: a hut over a shaft plugged with Sekkiseki, and the laboratory at the bottom
    this.box(put, wl, C + 46, L, 11, 4, { ...m, door: IRONDOOR });
    const sx = C + 51;
    put(sx, L - 4, LANTERN);
    for (let y = L + 13; y <= L + 18; y++) for (let x = C + 41; x <= C + 61; x++) {
      const edge = y === L + 13 || y === L + 18 || x === C + 41 || x === C + 61;
      put(x, y, edge ? DEEPBRICK : AIR); if (!edge) wl(x, y, 5);
    }
    for (let y = L + 2; y <= L + 13; y++) {
      put(sx, y, y < L + 13 && (y - L) % 4 === 0 ? PLATFORM : AIR); wl(sx, y, 2);
      if (y < L + 13) for (const d of [-1, 1]) if (!this.solid(sx + d, y)) put(sx + d, y, STONE);
    }
    put(sx, L, SEKKI); put(sx, L + 1, SEKKI);
    put(C + 43, L + 14, LANTERN); put(C + 59, L + 14, LANTERN); put(C + 57, L + 17, BOOKSHELF); put(C + 56, L + 17, BOOKSHELF); put(C + 44, L + 17, FURNACE);
  }
  /** Realm-only resources, added on top of the shared terrain generator. */
  enrich(realm: Realm) {
    const r = this.r;
    if (realm === "hueco") {
      const rock = new Set([STONE, SANDSTONE, DARK]);
      for (let i = 0; i < 320; i++) {
        const cx = r() * WW, cy = 76 + r() * (WH - 120), rad = 0.8 + r() * 1.4;
        for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++)
          if (x >= 0 && y >= 0 && x < WW && y < WH - 4 && (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad && rock.has(this.tiles[y * WW + x] ?? 0)) this.tiles[y * WW + x] = MOON;
      }
    } else if (realm === "soul") for (let i = 0; i < this.tiles.length; i++) if (this.tiles[i] === LEAF) this.tiles[i] = SAKURA;
  }
  people(): Npc[] {
    const stand = (tx: number, row: number) => { let y = row - 4; while (y > 2 && this.solid(tx, y)) y--; while (y < WH - 1 && !this.solid(tx, y)) y++; return y * TS - 28.01; };
    const sites = this.sites[this.realm] ?? [];
    this.syncStory();
    const settled = sites.flatMap((s) => { const def = s.npc ? npcById(s.npc) : undefined; return def && (!def.own || holds(this.story, def.when)) ? [{ id: def.id, def, x: s.nx * TS + 2, y: stand(s.nx, s.y), face: 1 }] : []; });
    // people the story brings: here only while their condition holds, and gone once their boss has fallen
    const drawn = NPCS.filter((n) => n.when && !n.own && n.realm === this.realm && holds(this.story, n.when) && !(n.until && (this.story.bosses.includes(n.until) || this.enemies.some((e) => e.boss === n.until))))
      .flatMap((def) => { const s = sites.find((q) => q.kind === def.site), tx = s ? s.x + (s.w >> 1) : 0; return s ? [{ id: def.id, def, x: tx * TS + 2, y: stand(tx, s.y), face: 1 }] : []; });
    return [...settled, ...drawn, ...this.travellers()];
  }
  // ---------- recurring people, discoveries and world events (recurring.ts) ----------
  /** Where a traveller stands now: the region of their current biome nearest the map, beyond the old land. Each
   *  traveller has their own spot in it, so two never stand on each other. Their story (this player's) moves them. */
  travellerSpot(id: string): number | null {
    const def = npcById(id);
    if (!def?.roam || this.realm !== "living") return null;
    const stage = [...def.roam].reverse().find((r) => holds(this.story, r.when));
    if (!stage) return null;
    const f = this.biomeFront.living ?? [0, 0], east = Math.max(WW, chunkStart(f[1] + 1, WW) + 60), west = Math.min(0, chunkStart(f[0], WW) - 60);
    const k0 = Math.ceil(east / REGION), k1 = Math.floor(west / REGION) - 1;
    for (let i = 0; i < 600; i++) for (const k of [k0 + i, k1 - i]) {
      if (regionBiome(this.seed, k) !== stage.biome) continue;
      const a = regionStart(this.seed, k), b = regionStart(this.seed, k + 1), mid = Math.round((a + b) / 2);
      if (k >= k0 ? a < east : b > west) continue;
      const slot = NPCS.filter((n) => n.roam).findIndex((n) => n.id === id);
      return mid - 30 + ((slot * 13) % 60);
    }
    return null;
  }
  private travellers(): Npc[] {
    if (this.realm !== "living" || this.pocket) return [];
    const out: Npc[] = [];
    for (const def of NPCS) {
      if (!def.roam || !holds(this.story, def.when)) continue;
      const x = this.travellerSpot(def.id);
      if (x === null) continue;
      let y = Math.max(4, (this.topAt(x) ?? 60) - 4); while (y > 2 && this.solid(x, y)) y--; while (y < WH - 1 && !this.solid(x, y)) y++;
      out.push({ id: def.id, def, x: x * TS + 2, y: y * TS - 28.01, face: 1 });
    }
    return out;
  }
  /** Something the land remembers, looked at closely: its story, a journal entry, and progress for those who asked. */
  discoverRemnant(x: number, y: number) {
    const lb = this.lbiome(x) ?? "forest", key = `rem:${x},${y}:${lb}`, f = this.story.found;
    if (f.some((q) => q.startsWith(`rem:${x},${y}:`))) { this.say(this.remnantText(key)); return; }
    f.push(key); if (!f.includes(`rem@${lb}`)) f.push(`rem@${lb}`);
    this.banner("Discovery", this.remnantText(key)); this.say(this.remnantText(key)); this.sfx.play("discover"); this.addXp(15);
    this.countQuest("remnant");
    this.burst(x * TS + 8, y * TS + 8, 16, "#9fe8ff", 120, 0.6, 2, -60);
  }
  remnantText(key: string) {
    const [, pos = "", lb = "forest"] = key.split(":"), list = REMNANT_TEXT[lb] ?? REMNANT_TEXT["forest"]!, [x = 0, y = 0] = pos.split(",").map(Number);
    return list[Math.floor(this.h01(x * 7 + y, 31) * list.length)] ?? list[0]!;
  }
  /** Something happened that a quest counts (a breach cleared, an elite beaten, a tablet read, a discovery). */
  countQuest(what: "breach" | "elite" | "tablet" | "remnant") {
    for (const q of questsActive(this.story)) if (q.obj.kind === "count" && q.obj.what === what) { const st = this.story.quests[q.id]; if (st) st.n++; }
  }
  /** Today's rare event, if one touches this place: the same day and place give the same event for everyone. */
  worldEvent(): WorldEvent | null {
    if (this.realm !== "living" || this.pocket) return null;
    const u = this.h01(this.day * 131 + (this.seed % 9973), 77), lb = this.lbiome(Math.floor((this.p.x + 6) / TS)), night = this.isNight();
    if (u > 0.3) return null;
    const pick = this.h01(this.day, 78);
    if (lb === "cemetery" && night) return "apparition";
    if (lb === "village" && night) return "whispers";
    if (pick < 0.5 && this.story.bosses.includes("menos") && night) return "surge";
    if (pick >= 0.5 && this.story.bosses.includes("kyoru")) return "sky";
    return null;
  }
  private eventSeen = ""; private apparitionGone = -1;
  private updateEvents(dt: number) {
    const ev = this.worldEvent();
    if (!ev) return;
    const tag = `${this.day}:${ev}`;
    if (this.eventSeen !== tag) { this.eventSeen = tag; const [t, sub] = EVENT_TEXT[ev]; this.banner(t, sub); if (!this.story.found.includes(`event:${ev}`)) { this.story.found.push(`event:${ev}`); this.addXp(10); } }
    if (ev === "surge" && !this.guest && this.enemies.length < 14 && this.r() < dt * 0.6) this.spawnEnemy(true, false, false, 0, false);
    if (ev === "apparition" && this.apparitionGone !== this.day) {
      const a = this.apparitionPos();
      if (Math.hypot(a.x - (this.p.x + 6), a.y - (this.p.y + 14)) < 40) {
        this.apparitionGone = this.day; this.burst(a.x, a.y, 30, "#cfe8ff", 160, 0.9, 2, -80);
        const key = `rem:${Math.floor(a.x / TS)},${Math.floor(a.y / TS)}:cemetery`;
        if (!this.story.found.includes(key)) { this.story.found.push(key); if (!this.story.found.includes("rem@cemetery")) this.story.found.push("rem@cemetery"); this.countQuest("remnant"); }
        this.say("The figure turns, looks straight at you, and is gone. Where it stood, the grass is frost-white.");
      }
    }
    if (ev === "whispers" && this.r() < dt * 0.2) { this.amb.spot(this.sfx.ac, "creak", (this.r() - 0.5) * 2, 0.7); if (this.r() < 0.3) { this.speech.push({ x: this.p.x + 6 + (this.r() - 0.5) * 200, y: this.p.y - 20, text: ["...stay...", "...who's there...", "...it's cold...", "...don't go..."][Math.floor(this.r() * 4)] ?? "...", life: 2.5, style: "spirit" }); if (this.speech.length > 4) this.speech.shift(); } }
  }
  /** Where tonight's figure stands among the graves (near the player, between the stones). */
  apparitionPos() { const x = (Math.floor((this.p.x + 6) / TS / 24) * 24 + 12) * TS + 8, tx = Math.floor(x / TS); return { x, y: ((this.topAt(tx) ?? 60) - 1) * TS }; }
  /** Make another realm the live map, building it on the first visit. The caller places the player. */
  // ---------- the sea: boats and breath ----------
  /** Sailing a boat (the player sits in it on the water). */
  boat = false;
  /** Seconds of breath left (BREATH_PER_BUBBLE each bubble); bubbles that just burst, for their animation. */
  breath = 6 * BREATH_PER_BUBBLE; breathPops: { i: number; t: number }[] = []; headWet = false; private drownT = 1;
  /** Bubbles of breath: six, three more with a Tide Charm in the pack. */
  breathBubbles() { return 6 + (this.inv.tide_charm > 0 ? 3 : 0); }
  /** The top row of water in column x near row y (the first water block with no water above it), or null. */
  waterSurface(x: number, y: number, up = 10, down = 6): number | null {
    for (let yy = y - up; yy <= y + down; yy++) if (this.get(x, yy) === WATER && this.get(x, yy - 1) !== WATER && !this.solid(x, yy - 1)) return yy;
    return null;
  }
  boardBoat(): boolean {
    const p = this.p;
    if (this.pocket || this.inv.boat <= 0 || this.deadT > 0) return false;
    const tx = Math.floor((p.x + 6) / TS), ty = Math.floor((p.y + 28) / TS);
    let best: { x: number; y: number } | null = null;
    for (const dx of [0, 1, -1, 2, -2, 3, -3]) { const y = this.waterSurface(tx + dx, ty); if (y !== null) { best = { x: tx + dx, y }; break; } }
    if (!best) { this.say("Stand at the water's edge to launch the boat."); return false; }
    const ny = best.y * TS + 6 - 28;
    if (this.hits({ ...p, x: best.x * TS + 2, y: ny })) { this.say("No room to launch the boat here."); return false; }
    this.boat = true; p.x = best.x * TS + 2; p.y = ny; p.vx = 0; p.vy = 0; this.breath = this.breathBubbles() * BREATH_PER_BUBBLE;
    this.burst(p.x + 6, p.y + 28, 16, "#bfe6ff", 140, 0.5, 2, 400); this.sfx.play("dig_soft"); this.say("You push the boat out. [A]/[D] to row, jump to step out.");
    return true;
  }
  leaveBoat(why?: string) { if (!this.boat) return; this.boat = false; if (why) this.say(why); this.sfx.play("dig_wood"); }
  private sail(dt: number, dir: number, jump: boolean) {
    const p = this.p, tx = Math.floor((p.x + 6) / TS), surf = this.waterSurface(tx, Math.floor((p.y + 28) / TS), 2, 3);
    if (surf === null) { this.leaveBoat("The boat runs ashore; you step out."); return; }
    p.vy = (surf * TS + 6 - 28 - p.y) * 10 + Math.sin(this.clock * 2.4) * 6; // riding the swell
    p.vx += (dir * 300 - p.vx) * Math.min(1, dt * 2.2); // a boat takes a moment to speed up and to stop
    if (dir) p.face = dir;
    p.jumps = 0;
    const ahead = tx + (Math.sign(p.vx) || p.face);
    if (dir && this.solid(ahead, surf - 1) && Math.abs(p.x + 6 - (ahead * TS + 8)) < 16) { this.leaveBoat("You reach the shore and step out."); p.vy = -380; return; } // landfall
    if (jump && !this.jumpHeld) { this.leaveBoat(); p.vy = -430; this.sfx.play("jump"); return; }
    if (Math.abs(p.vx) > 80 && Math.random() < dt * 14) this.parts.push({ x: p.x + 6 - Math.sign(p.vx) * 14, y: surf * TS + 1, vx: -Math.sign(p.vx) * 30, vy: -20, life: 0.5, color: "#dff4ff", s: 2, g: 60 }); // the wake
  }
  /** Breath under water: a bubble every 1.5 seconds; when they are gone, the sea hurts every second. Back in the air,
   *  breath comes back quickly. Only this player's own state: drawn by drawBreath. */
  updateBreath(dt: number) {
    const p = this.p, max = this.breathBubbles() * BREATH_PER_BUBBLE;
    if (this.pocket || this.deadT > 0 || this.boat && this.realm !== "living") this.boat = false;
    this.headWet = !this.boat && !this.pocket && this.deadT <= 0 && this.get(Math.floor((p.x + 6) / TS), Math.floor((p.y + 3) / TS)) === WATER;
    this.breathPops = this.breathPops.filter((q) => (q.t += dt) < 0.4);
    if (this.headWet) {
      const before = Math.ceil(this.breath / BREATH_PER_BUBBLE - 1e-6);
      this.breath = Math.max(0, this.breath - dt);
      const after = Math.ceil(this.breath / BREATH_PER_BUBBLE - 1e-6);
      if (after < before) { this.breathPops.push({ i: after, t: 0 }); this.sfx.play("dig_glass"); }
      if (this.breath <= 0 && (this.drownT -= dt) <= 0) { this.drownT = 1; this.text(p.x + 6, p.y - 16, "Drowning!", "#9fe8ff"); this.hurtPlayer(Math.max(8, Math.round(this.hpMax * 0.08)), p.x + 6, true); }
    } else { this.breath = Math.min(max, this.breath + dt * 4); this.drownT = 1; }
    if (this.breath > max) this.breath = max;
  }
  /** A small pixel boat under someone's feet (x the middle, y the feet), rocking on the water. */
  drawBoat(x: number, y: number, face: number, now: number, speed = 0) {
    const c = this.ctx, rock = Math.sin(now * 2.4 + x * 0.01) * 0.05 + Math.min(0.06, speed / 4000) * -face;
    c.save(); c.translate(x, y + 2); c.rotate(rock); c.scale(face < 0 ? -1 : 1, 1);
    const R = (ax: number, ay: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(ax, ay, w, h); };
    R(-17, -6, 34, 2, "#3a2414"); // gunwale
    R(-16, -4, 32, 4, "#a8743f"); R(-14, 0, 28, 3, "#8a5a2f"); R(-11, 3, 22, 2, "#6a4426"); // hull, narrowing to the keel
    R(-19, -8, 3, 4, "#a8743f"); R(16, -8, 3, 4, "#a8743f"); R(-20, -9, 2, 2, "#c99a63"); R(18, -9, 2, 2, "#c99a63"); // bow and stern
    for (let k = -12; k <= 12; k += 6) R(k, -4, 1, 6, "#7d5129"); // boards
    R(-15, -4, 30, 1, "#c99a63"); // a light catching the rail
    R(-6, -12, 2, 8, "#5a3a20"); R(-10, -13, 10, 2, "#c99a63"); // the oar
    c.restore();
  }
  /** The breath bubbles over the player's head, while under water or until breath is back: pixel bubbles, the one
   *  being used shrinking and wobbling, each popping into droplets as it runs out. */
  drawBreath(now: number) {
    const max = this.breathBubbles(), full = this.breath >= max * BREATH_PER_BUBBLE - 0.01;
    if ((full && !this.headWet && !this.breathPops.length) || this.pocket) return;
    const c = this.ctx, p = this.p, n = max, gap = 9, x0 = Math.round(p.x + 6 - ((n - 1) * gap) / 2), y0 = Math.round(p.y) - 14;
    const bubble = (cx: number, cy: number, r: 0 | 1 | 2) => { // three pixel sizes: full, smaller, nearly gone
      const P = (dx: number, dy: number, col: string) => { c.fillStyle = col; c.fillRect(cx + dx, cy + dy, 1, 1); };
      const ring = r === 0 ? [[-2, -3], [-1, -3], [0, -3], [1, -3], [-3, -2], [2, -2], [-3, -1], [2, -1], [-3, 0], [2, 0], [-3, 1], [2, 1], [-2, 2], [-1, 2], [0, 2], [1, 2]]
        : r === 1 ? [[-1, -2], [0, -2], [-2, -1], [1, -1], [-2, 0], [1, 0], [-1, 1], [0, 1]] : [[-1, -1], [0, -1], [-1, 0], [0, 0]];
      if (r < 2) { c.fillStyle = "rgba(120,200,255,0.35)"; c.fillRect(cx - (r === 0 ? 2 : 1), cy - (r === 0 ? 2 : 1), r === 0 ? 4 : 2, r === 0 ? 4 : 2); }
      for (const [dx, dy] of ring) P(dx!, dy!, "#bfe6ff");
      P(r === 0 ? -2 : -1, r === 0 ? -2 : -1, "#ffffff"); if (r === 0) P(-1, -2, "#ffffff");
      if (r === 0) P(1, 1, "#5fa8e0");
    };
    for (let i = 0; i < n; i++) {
      const left = this.breath / BREATH_PER_BUBBLE - i; // 1 or more: full; 0..1: being used; 0 or less: gone
      const cx = x0 + i * gap;
      if (left >= 1) bubble(cx, y0, 0);
      else if (left > 0) { const wob = Math.round(Math.sin(now * 18 + i) * (left < 0.35 ? 1 : 0)); bubble(cx + wob, y0, left > 0.6 ? 0 : left > 0.3 ? 1 : 2); }
    }
    for (const q of this.breathPops) { // the burst: four droplets flying apart and fading, and a ring for a moment
      const cx = x0 + q.i * gap, k = q.t / 0.4, d = 2 + k * 6;
      c.globalAlpha = 1 - k; c.fillStyle = "#dff4ff";
      if (k < 0.3) { c.fillRect(cx - 3, y0 - 3, 1, 1); c.fillRect(cx + 2, y0 - 3, 1, 1); c.fillRect(cx - 3, y0 + 2, 1, 1); c.fillRect(cx + 2, y0 + 2, 1, 1); }
      for (const [ax, ay] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) c.fillRect(Math.round(cx + ax * d), Math.round(y0 + ay * d - k * 3), 2, 2);
      c.globalAlpha = 1;
    }
  }
  swap(to: Realm) {
    this.maps[this.realm] = { tiles: this.tiles, walls: this.walls, seen: this.seen, orig: this.orig, top: this.top, skyFloor: this.skyFloor, spawn: this.spawn, bedSet: this.bedSet };
    this.at[this.realm] = [this.p.x, this.p.y];
    this.realm = to;
    const m = this.maps[to];
    if (m) { this.tiles = m.tiles; this.walls = m.walls; this.seen = m.seen; this.orig = m.orig; this.top = m.top; this.skyFloor = m.skyFloor; this.spawn = m.spawn; this.bedSet = m.bedSet; }
    else {
      this.tiles = new Uint8Array(WW * WH); this.walls = new Uint8Array(WW * WH); this.seen = new Uint8Array(WW * WH); this.top = new Int16Array(WW); this.skyFloor = new Int16Array(WW); this.bedSet = false;
      const keep = this.r, hook = this.onSet, wasEndless = this.endless;
      this.onSet = null; // generating a realm is not a player's change: nothing to pass on
      this.endless = false; // a realm is built exactly as it always was; the land past its edges comes after
      this.r = rng(this.seed + REALM_SEED[to]); // its own dice, so the realm is the same on every visit
      this.generate(); this.enrich(to); this.reshape(to);
      this.r = keep;
      this.sites[to] = this.plan(to); this.stamp(to, true); this.inscribe();
      this.orig = this.tiles.slice();
      this.endless = wasEndless;
      const d = this.pending[to];
      if (d) { applyDiff(this.tiles, d); delete this.pending[to]; for (let x = 0; x < WW; x++) this.recalcTop(x); }
      this.placeWalls(to);
      this.onSet = hook;
      const a = this.sites[to]?.find((s) => s.kind === "arrival");
      if (a) this.spawn = { x: (a.x + 3) * TS + 2, y: a.y * TS - 28.1 };
      const bed = this.beds[to];
      if (bed) { this.spawn = { x: bed[0], y: bed[1] }; this.bedSet = true; }
    }
    this.safe = to === "soul" && this.court ? [this.court.C - 82, this.court.C + 82] : null;
    this.enemies = []; this.projs = []; this.drops = []; this.ghosts = []; this.hazards = []; this.cine = null; this.mine = { x: -1, y: -1, p: 0 }; this.cam = { x: -1, y: -1 };
    this.npcs = this.people();
  }

  // ---------- story: talking, quests, bosses, travel ----------
  banner(title: string, sub: string) { this.notes.push({ title, sub, t: 4.5 }); if (this.notes.length > 4) this.notes.shift(); }
  learn(id?: string) { const l = id ? loreById(id) : undefined; if (!l || this.story.lore.includes(l.id)) return; this.story.lore.push(l.id); this.say(`Journal: "${l.title}" recorded.`); }
  know(ids?: string[]) { for (const id of ids ?? []) if (!this.story.known.includes(id)) this.story.known.push(id); }
  chapterCheck() {
    const c = chapterOf(this.story);
    if (c.index <= this.chapterSeen) return;
    this.chapterSeen = c.index;
    this.banner(c.chapter ? `Chapter ${c.index + 1}` : "To be continued", c.chapter ? c.chapter.title : "The three worlds are quiet, for now");
  }
  portalNear(): number | null {
    const px = Math.floor((this.p.x + 6) / TS), py = Math.floor((this.p.y + 14) / TS);
    for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) { const t = this.get(x, y); if (t === GARGANTA || t === SENKAIMON) return t; }
    return null;
  }
  /** What pressing T would do right now. */
  target(): { kind: "npc"; id: string; label: string } | { kind: "lore"; id: string; label: string } | { kind: "portal"; id: Realm; label: string } | { kind: "breach" | "lantern" | "bchest" | "bexit" | "remnant"; id: string; label: string } | null {
    const cx = this.p.x + 6, cy = this.p.y + 14;
    let best: Npc | null = null, bd = 46;
    for (const n of this.npcs) { const d = Math.hypot(n.x + 6 - cx, n.y + 14 - cy); if (d < bd) { bd = d; best = n; } }
    if (best) return { kind: "npc", id: best.id, label: `Talk to ${best.def.name}` };
    const px = Math.floor(cx / TS), py = Math.floor(cy / TS);
    for (let y = py - 2; y <= py + 1; y++) for (let x = px - 2; x <= px + 2; x++) if (this.get(x, y) === TABLET) return { kind: "lore", id: `${this.realm}:${y * WW + x}`, label: "Read the carved stone" };
    if (this.dungeon) return this.dungeonTarget();
    for (let y = py - 2; y <= py + 1; y++) for (let x = px - 2; x <= px + 2; x++) if (this.get(x, y) === REMNANT) return { kind: "remnant", id: `${x},${y}`, label: this.story.found.some((q) => q.startsWith(`rem:${x},${y}:`)) ? "Look again" : "Look closely" };
    const br = this.breachNear();
    if (br) return { kind: "breach", id: br.id, label: br.name ? `Enter ${br.name} ${"★".repeat(br.stars ?? 1)} (${DIFFICULTY_NAME[br.stars ?? 1]})${this.prog.breaches.inside[br.id] ? " · as you left it" : ""}` : `Enter the breach: ${BREACH[br.kind].name}` };
    const via = this.portalNear();
    if (via) return { kind: "portal", id: via === GARGANTA ? "hueco" : "soul", label: via === GARGANTA ? "Step up to the Garganta" : "Step up to the Senkaimon" };
    return null;
  }
  interact() {
    if (this.dialog) return;
    this.syncStory();
    const t = this.target();
    if (!t) return;
    if (t.kind === "breach") { const b = this.breachNear(); if (b) this.enterBreach(b); return; }
    if (t.kind === "remnant") { const [rx = 0, ry = 0] = t.id.split(",").map(Number); this.discoverRemnant(rx, ry); return; }
    if (t.kind === "lantern" || t.kind === "bchest" || t.kind === "bexit") { this.dungeonUse(t.kind, t.id); return; }
    if (t.kind === "npc") {
      if (!this.story.met.includes(t.id)) { this.story.met.push(t.id); this.know([t.id]); }
      this.dialog = { kind: "talk", id: t.id }; this.sfx.play("talk"); this.chapterCheck();
    } else if (t.kind === "lore") {
      const tb = this.tablets[t.id], l = tb ? undefined : loreById(this.loreAt.get(t.id) ?? "balance");
      if (tb && (!tb.needs || this.story.bosses.includes(tb.needs)) && !this.story.tabs.includes(t.id)) { this.story.tabs.push(t.id); this.sfx.play("discover"); this.say(`Journal: tablet ${tb.id}, "${tb.title}", recorded.`); this.addXp(15); this.checkKnowledge(); this.countQuest("tablet"); }
      if (l && holds(this.story, l.when)) { if (!this.story.lore.includes(l.id)) this.sfx.play("discover"); this.learn(l.id); }
      this.dialog = { kind: "lore", id: t.id };
    } else { this.dialog = { kind: "travel", id: t.id }; this.sfx.play("talk"); }
    this.paused = !this.shared; this.keys.clear(); this.mouse.down = false;
  }
  closeDialog() { this.dialog = null; this.paused = false; this.returnHand(); }
  /** Ask the person being talked to about something. */
  topic(id: string) {
    const d = this.dialog, t = d?.kind === "talk" ? npcById(d.id)?.topics.find((q) => q.id === id) : undefined;
    if (!t || !holds(this.story, t.when)) return;
    this.learn(t.lore); this.know(t.knows);
  }
  /** Take a quest from the person being talked to. A quest can only ever be taken once in a world. */
  accept(id: string) {
    this.syncStory();
    const q = questById(id, this.story), d = this.dialog;
    if (!q || this.story.quests[id] || d?.kind !== "talk" || d.id !== q.npc || !holds(this.story, q.when)) return false;
    this.story.quests[id] = { s: "active", n: 0 };
    if (q.obj.kind === "deliver") this.give(q.obj.item, 1);
    this.know([reportTo(q), ...(q.knows ?? [])]);
    this.say(`Quest accepted: ${q.title}.`); this.sfx.play("quest");
    return true;
  }
  /** Hand in a finished quest to the person it ends with, and take the reward. */
  complete(id: string) {
    this.syncStory();
    const q = questById(id, this.story), d = this.dialog, st = this.story.quests[id];
    if (!q || st?.s !== "active" || d?.kind !== "talk" || d.id !== reportTo(q) || !questReady(q, this.story, this.inv)) return false;
    if (q.obj.kind === "collect") this.inv[q.obj.item] -= q.obj.n;
    if (q.obj.kind === "deliver") this.inv[q.obj.item] -= 1;
    st.s = "done";
    for (const [item, n] of q.reward) this.give(item, n);
    this.learn(q.lore);
    this.addXp(60 + this.rpg.level * 4);
    this.say(`Quest complete: ${q.title}.`); this.banner("Quest complete", q.title); this.sfx.play("quest");
    this.chapterCheck();
    return true;
  }
  onKill(e: Pick<Enemy, "kind">) {
    for (const q of questsActive(this.story)) {
      const o = q.obj, st = this.story.quests[q.id];
      if (o.kind !== "kill" || !st || st.n >= o.n || (o.foe !== "any" && o.foe !== e.kind) || (o.realm && o.realm !== this.realm)) continue;
      if (++st.n >= o.n) this.say(`"${q.title}": done. Return to ${npcById(reportTo(q))?.name ?? "them"}.`);
    }
  }
  /** How far the player is towards a Garganta Key. */
  keyProgress() {
    if (this.inv.gkey > 0) return "You already hold a Garganta Key.";
    const have = KEY_BOSSES.filter((b) => b.fragment && this.inv[b.fragment] > 0).length;
    return have >= KEY_BOSSES.length ? "Every fragment is yours: fuse them at a Rift Altar." : `${have} of ${KEY_BOSSES.length} fragments for a Garganta Key.`;
  }
  /** Boss damage per player for the fight in progress, by enemy id ("" is this game's own player). */
  bossDmg = new Map<number, Map<string, number>>();
  /** Recent hits on the boss, for the health bar's numbers (every client sees every hit). */
  bossHits: { id: number; dmg: number; crit: boolean; t: number }[] = [];
  private hitN = 0;
  /** Count damage to a boss once, never more than the life it had left. */
  recordBossDmg(e: Enemy, who: string, dmg: number, crit: boolean) {
    if (!isBoss(e) || !e.id || !(dmg > 0)) return;
    const real = Math.min(dmg, Math.max(0, e.hp));
    let m = this.bossDmg.get(e.id);
    if (!m) { m = new Map(); this.bossDmg.set(e.id, m); }
    m.set(who, (m.get(who) ?? 0) + real);
    this.noteBossHit(dmg, crit);
  }
  noteBossHit(dmg: number, crit: boolean) { this.bossHits.push({ id: ++this.hitN, dmg: Math.round(dmg), crit, t: performance.now() / 1000 }); if (this.bossHits.length > 40) this.bossHits.shift(); }
  private bossBar(e: Enemy) {
    const b = e.boss ? bossById(e.boss) : undefined, now = performance.now() / 1000;
    return {
      id: e.id ?? 0, hp: Math.max(0, Math.round(e.hp)), max: Math.max(1, Math.round(e.max)), name: e.kind === "fischer" && (e.ph ?? 1) >= 2 ? "Awakened Grand Fischer" : b?.name ?? "Vasto Lorde", title: b?.title ?? "", ph: Math.floor(e.ph ?? 1),
      hits: this.bossHits.filter((h) => now - h.t < 1.5).map((h) => ({ id: h.id, dmg: h.dmg, crit: h.crit })),
      mods: modsOf(e.ch ?? 0).map((m) => CHAL_NAME[m]),
    };
  }
  /** Paint the current boss's head and shoulders into a small canvas, for the health bar's portrait. */
  bossPortrait(cv: HTMLCanvasElement) {
    const e = this.enemies.find(isBoss), c = cv.getContext("2d");
    if (!e || !c) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    const show = e.kind === "grande" ? 84 : Math.min(e.h, Math.max(28, e.h * 0.55)), k = cv.height / show * 0.95;
    const was = this.ctx, ghost = { ...e, hurt: 0, state: e.state === 9 ? 0 : e.state, st: 0, x: -e.w / 2, y: 0 } as Enemy;
    c.imageSmoothingEnabled = false;
    c.save(); c.translate(cv.width / 2, cv.height * 0.04); c.scale(k, k);
    this.ctx = c;
    try { this.drawEnemy(ghost, performance.now()); } finally { this.ctx = was; c.restore(); }
  }
  /** Host: decides this player's own share of a boss (null: too far away to be rewarded). Unset: the whole reward. */
  bossShare: ((e: Enemy) => number | null) | null = null;
  bossDown(b: BossDef) {
    if (!this.story.bosses.includes(b.id)) this.story.bosses.push(b.id);
    this.learn(b.lore); this.banner(`${b.name} defeated`, b.title); this.chapterCheck();
    this.npcs = this.people();
  }
  /** Why a boss cannot be called right now, or null. Bosses come in story order and only in their own realm. */
  summonBlock(b: BossDef): string | null {
    if (this.readOnly) return "Bosses can be called while you are in the same realm as the host, and the host is online.";
    if (this.enemies.some(isBoss)) return "A great enemy is already here.";
    const first = bossBlockers(this.story, b)[0];
    if (first) return `Nothing answers. First: ${first}.`;
    if (this.realm !== b.realm) return `${b.name} can only be called in ${REALMS[b.realm].name}.`;
    const ptx = Math.floor(this.p.x / TS);
    if (b.at) { const s = (this.sites[this.realm] ?? []).find((q) => q.tag === b.at); if (!s || ptx < s.x - 14 || ptx > s.x + s.w + 14) return `It will only answer at ${b.atName ?? "its own ground"}.`; }
    if (b.surface && Math.floor(this.p.y / TS) - (this.topAt(ptx) ?? 0) > 12) return "It needs open sky. Go above ground.";
    if (b.night && !this.isNight()) return "The sky is too bright. Wait for night.";
    return null;
  }
  summon(item: Item) {
    if (this.pocket) { this.say("Nothing answers in here."); return; }
    const b = BOSSES.find((q) => q.summon === item), p = this.p;
    if (!b) return false;
    const why = this.summonBlock(b);
    if (why) { if ((this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 1.5; this.say(why); } return false; }
    if (this.net) { if ((this.cds["summon"] ?? 0) <= 0) { this.cds["summon"] = 2; this.net.summon(b.id, item, null); this.say("You call out..."); } return true; } // the host spawns it; the item goes when it answers
    this.inv[item]--;
    this.spawnBoss(b);
    return true;
  }
  /** Bring a boss into the world. Its life grows with the party, so a solo fight is never the hard version. */
  spawnBoss(b: BossDef, at?: { x: number; y: number }, near?: { x: number; y: number; face: number }) {
    this.bossHits.length = 0; // a new fight: its health bar starts clean
    this.summoning = true;
    const p = near ?? this.p, e = this.mkEnemy(b.kind, p.x - 200, p.y - 260, true);
    this.summoning = false;
    e.hp = e.max = b.fixedHp ? b.hp : Math.round(b.hp * (1 + 0.6 * (this.party - 1))); e.boss = b.id; e.st = 2.5;
    const side = p.face > 0 ? 1 : -1, ground = (x: number) => (this.topAt(this.endless ? Math.floor(x / TS) : Math.max(0, Math.min(WW - 1, Math.floor(x / TS)))) ?? Math.floor(p.y / TS)) * TS;
    if (b.kind === "grande") { e.x = p.x + side * 230 - e.w / 2; e.y = ground(p.x + side * 230) - e.h; e.state = 9; e.st = 3.2; e.face = -side; }
    else if (b.kind === "kyoru") {
      e.x = p.x + side * 170; e.y = ground(e.x + e.w / 2) - e.h; e.face = -side;
      const dur = b.atk["entrance"] ?? 3.6; e.state = 9; e.st = dur;
      this.cine = { x: e.x + e.w / 2, y: e.y + e.h / 2, t: dur, dur, kind: "kyoru", title: "KYORU – ARRANCAR" };
      this.bossVoice(e, "intro");
    } else if (b.kind === "fischer") {
      e.x = (at?.x ?? p.x + side * 120) - e.w / 2; e.y = (at ? at.y + 28 : ground(e.x + e.w / 2)) - e.h; e.ph = 1; e.face = Math.sign(p.x - e.x) || 1;
      const dur = b.atk["girlCine"] ?? 4.8; e.state = 9; e.st = dur;
      this.cine = { x: e.x + e.w / 2, y: e.y + e.h / 2, t: dur, dur, kind: "girl", title: "GRAND FISCHER – THE TRUE FORM REVEALED" };
      this.bossVoice(e, "change1");
    }
    if (b.kind !== "kyoru" && b.kind !== "fischer") { this.say(b.intro); this.banner(b.name, b.title); } else this.say(b.intro);
    this.shake = 14; this.flash = 0.4; this.sfx.play("cero");
    return e;
  }
  /** Take the choice a person offers that turns them into a boss (the girl in the empty village). */
  provoke() {
    const d = this.dialog, def = d?.kind === "talk" ? npcById(d.id) : undefined, b = def?.act ? bossById(def.act.boss) : undefined, n = this.npcs.find((q) => q.id === def?.id);
    if (this.readOnly) { this.closeDialog(); this.noteReadOnly(); return false; }
    if (!def || !b || !n || this.enemies.some(isBoss) || bossBlockers(this.story, b).length) return false;
    if (this.net) { this.closeDialog(); this.net.summon(b.id, null, { x: n.x + 6, y: n.y }); return true; }
    this.closeDialog(); this.npcs = this.npcs.filter((q) => q !== n);
    this.spawnBoss(b, { x: n.x + 6, y: n.y });
    return true;
  }
  /** Why the player cannot cross to a realm right now, or null when the way is open. `byKey`: using a Garganta Key. */
  travelBlock(to: Realm, byKey = false): string | null {
    if (to === this.realm) return "You are here.";
    if (byKey) {
      if (this.inv.gkey <= 0) return "You need a Garganta Key.";
      if (this.realm === "soul" || to === "soul") return "No key opens Soul Society. Its gates, the Senkaimon, are the only way in or out.";
    } else {
      const via = this.portalNear();
      if (!via) return "Stand beside a portal.";
      const farSide: Realm = via === GARGANTA ? "hueco" : "soul", dest: Realm = this.realm === farSide ? "living" : farSide;
      if (dest !== to) return `This ${via === GARGANTA ? "Garganta" : "Senkaimon"} does not lead there.`;
      if (via === GARGANTA && to === "hueco" && this.inv.gkey <= 0) return "The tear is sealed. Only a Garganta Key can force it open.";
      if (via === SENKAIMON && !this.gateNear()) return "This gate was not raised by Soul Society. It will not open.";
    }
    if (!holds(this.story, REALMS[to].needs)) return condText(REALMS[to].needs);
    return null;
  }
  /** Soul Society's own gates, by tile position: only these open. */
  gateKeys = new Set<string>();
  gateNear() {
    const px = Math.floor((this.p.x + 6) / TS), py = Math.floor((this.p.y + 14) / TS);
    for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) if (this.get(x, y) === SENKAIMON && this.gateKeys.has(`${this.realm}:${y * WW + x}`)) return true;
    return false;
  }
  /** Where the nearest of Soul Society's gates is, as a Hell Butterfly would show it. */
  nearestGate() {
    const px = Math.floor((this.p.x + 6) / TS);
    let best: Site | null = null;
    for (const s of this.sites[this.realm] ?? []) if ((s.kind === "senkaimon" || (s.kind === "arrival" && s.portal === SENKAIMON)) && (!best || Math.abs(s.x - px) < Math.abs(best.x - px))) best = s;
    if (!best) return "The butterfly circles once and settles. No gate stands in this realm.";
    const d = best.x + 4 - px, far = Math.abs(d);
    this.parts.push(...Array.from({ length: 12 }, (_, i) => ({ x: this.p.x + 6, y: this.p.y + 4, vx: Math.sign(d || 1) * (60 + i * 12), vy: -20 - i * 3, life: 0.9, color: "#b45cff", s: 2, g: -10 })));
    return far < 6 ? "The butterfly settles on the gate in front of you." : `The butterfly flutters ${d > 0 ? "east" : "west"}: a Senkaimon stands about ${far} blocks that way.`;
  }
  /** Use a Garganta Key: tear the sky open to the other side, then step through. */
  useKey() {
    if (this.pocket) { this.say("There is no way out of here but through."); return; }
    const to: Realm = this.realm === "hueco" ? "living" : "hueco", why = this.travelBlock(to, true);
    if (why) { if ((this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 1.5; this.say(why); } return false; }
    const p = this.p;
    this.burst(p.x + 6 + p.face * 30, p.y + 10, 60, "#a45cff", 260, 0.8, 4, 0); this.burst(p.x + 6 + p.face * 30, p.y + 10, 30, "#07020d", 200, 0.7, 4);
    return this.travel(to, true);
  }
  travel(to: Realm, byKey = false) {
    if (this.travelBlock(to, byKey)) return false;
    const first = !this.story.realms.includes(to), p = this.p;
    this.swap(to);
    const pos = this.at[to] ?? [this.spawn.x, this.spawn.y];
    p.x = pos[0]; p.y = pos[1]; p.vx = p.vy = 0; p.inv = 2; this.bankai = false;
    this.closeDialog(); this.flash = 0.7; this.shake = 8; this.sfx.play("portal");
    if (first) { this.story.realms.push(to); this.banner("Realm discovered", REALMS[to].name); this.say(REALMS[to].discover); this.learn(REALMS[to].lore); }
    else this.say(`You cross into ${REALMS[to].name}.`);
    this.chapterCheck();
    return true;
  }
  /** Record places the player has reached. */
  discover() {
    const tx = Math.floor((this.p.x + 6) / TS), ty = Math.floor((this.p.y + 14) / TS), f = this.story.found;
    for (const s of this.sites[this.realm] ?? []) {
      if (f.includes(s.id) || tx < s.x - 4 || tx > s.x + s.w + 4 || Math.abs(ty - s.y) > 8) continue;
      f.push(s.id);
      if (!f.includes(s.tag)) f.push(s.tag);
      if (s.name) { this.banner("Discovered", s.name); this.sfx.play("discover"); }
    }
    const lb = this.lbiome(tx);
    if (lb && !f.includes(`biome:${lb}`)) { f.push(`biome:${lb}`); this.banner("New land", LBIOME_NAME[lb]); this.sfx.play("discover"); }
  }
  /** Which ambience fits where the player is standing. */
  scene(): Scene {
    const boss = this.enemies.find(isBoss);
    if (boss) return boss.kind === "grande" ? "menos" : boss.kind === "kyoru" ? "kyoru" : boss.kind === "fischer" ? (this.cine?.kind === "girl" ? "girl" : (boss.ph ?? 1) >= 2 ? "fischer2" : "fischer1") : "boss";
    if (this.dialog?.kind === "talk" && this.dialog.id === "girl") return "girl";
    const ptx = Math.floor(this.p.x / TS), depth = Math.floor(this.p.y / TS) - (this.topAt(ptx) ?? 0);
    if (this.realm === "hueco") return depth > 12 ? "huecocave" : "hueco";
    if (depth > 12) return depth > 80 ? "deepcave" : "cave";
    if (this.realm === "soul") return "soul";
    if (depth < -14) return "sky";
    const lb = this.lbiome(ptx), night = this.isNight();
    if (lb) {
      if (lb === "town") return night ? "townnight" : "town";
      if (lb === "forest" || lb === "plains" || lb === "river") return night ? "night" : lb === "forest" ? "forest" : lb;
      if (lb === "snow") return "snow";
      if (lb === "desert") return "dunes";
      return lb;
    }
    const b = this.biome(ptx);
    return b === "snow" ? "snow" : b === "desert" ? "dunes" : this.isNight() ? "night" : "forest";
  }

  // ---------- character: race, level, forms, attributes ----------
  restat() { this.st = statsOf(this.rpg, this.char); this.p.hp = Math.min(this.p.hp, this.hpMax); }
  power(race: Race): Power | undefined { return powerById(this.char.powers[race]); }
  /** The player knows their power's name: from level 20, or always in worlds older than races. */
  revealed() { return this.known || this.rpg.level >= REVEAL_LEVEL; }
  /** The race whose weapon is in hand, or the race the player chose. */
  heldRace(): Race { const w = weaponOf(this.hotbar[this.sel]); return w?.race && this.char.races.includes(w.race) ? w.race : this.char.pick; }
  winged() { return this.bankai && (this.formId === "voll" || this.formId === "segunda"); }
  /** True when swings with this weapon carry the player's element. */
  imbued(slot: Slot | null) { return (slot === "sword" && this.unlocked.has("shikai")) || (weaponOf(slot)?.type === "claw" && this.bankai && formById(this.formId)?.race === "hollow"); }
  addXp(n: number) {
    if (n <= 0 || this.rpg.level >= MAX_LEVEL) return;
    const was = this.revealed(), up = gainXp(this.rpg, n);
    if (!up) return;
    this.restat(); this.p.hp = this.hpMax; this.p.rei = this.maxRei();
    this.banner(`Level ${this.rpg.level}`, `${this.rpg.points} attribute ${this.rpg.points === 1 ? "point" : "points"} to spend`);
    this.burst(this.p.x + 6, this.p.y + 12, 40, "#ffd23c", 260, 0.8, 3, -60); this.sfx.play("quest");
    if (!was && this.revealed()) { const pw = this.power(this.char.pick); if (pw) this.say(`Your power has a name: ${pw.name}. It once answered to ${pw.wielder}.`); }
    this.checkForms();
  }
  /** Reaching a form's level opens its awakening trial (the level gates stay as they were); the form itself comes
   *  only from passing the trial. A trial already passed (or a form awakened before trials) is kept. */
  checkForms() {
    for (const f of FORMS) {
      if (!this.char.races.includes(f.race) || this.rpg.level < f.level || this.unlocked.has(f.id)) continue;
      if (this.prog.trials[f.id]?.done) { this.awardForm(f); continue; }
      if (this.prog.trials[f.id]) continue; // already calling
      this.prog.trials[f.id] = { step: STEP.called, done: false, tries: 0 };
      this.banner(f.race === "reaper" ? "A voice calls to you" : f.race === "hollow" ? "Something stirs inside you" : "Your blood is singing", `${f.name}: press [I] to enter your Inner World`);
      const pw = this.power(f.race);
      if (pw) { const lines = linesFor(f.race, pw, "call", TRIALS[f.id].tier, 0, this.char.races.length > 1); for (const l of lines.slice(0, 2)) this.say(`${spiritTitle(f.race)}: "${l}"`); if (lines[0]) speak(lines[0], "spirit", voiceOf(f.race, personaOf(pw))); }
      this.sfx.play("quest");
    }
  }
  // ---------- awakening trials: the Inner World (trials.ts) ----------
  trialSnap(): TrialSnap | null {
    const inn = this.inner;
    if (inn) {
      const sp = this.enemies.find((e) => e.kind === "spirit");
      return { inside: true, form: inn.def.form, formName: formById(inn.def.form)?.name ?? "", title: inn.def.title, place: inn.theme.name, race: inn.race, step: inn.step, wave: inn.wave, waves: inn.def.waves.length,
        left: this.enemies.filter((e) => e.trial && e.hp > 0 && e.kind !== "spirit").length, hazard: HAZARD_NAME[inn.theme.hazard], mastery: inn.def.mastery, won: inn.won, tries: this.prog.trials[inn.def.form]?.tries ?? 0,
        spirit: sp ? { name: spiritTitle(inn.race), hp: Math.max(0, Math.round(sp.hp)), max: sp.max, guard: inn.def.mastery && (sp.brk ?? 0) <= 0, post: sp.postMax ? (sp.post ?? 0) / sp.postMax : 1 } : null };
    }
    const f = this.trialOpen();
    if (!f) return null;
    const st = this.prog.trials[f.id];
    return { inside: false, form: f.id, formName: f.name, title: TRIALS[f.id].title, place: "", race: f.race, step: st?.step ?? 0, wave: 0, waves: TRIALS[f.id].waves.length, left: 0, hazard: "", mastery: TRIALS[f.id].mastery, won: false, tries: st?.tries ?? 0, spirit: null };
  }
  /** The Inner World while a trial runs (null in the world). */
  inner: Inner | null = null;
  /** The next form whose level is reached but whose trial is not yet passed. */
  trialOpen(): FormDef | undefined { return FORMS.find((f) => this.char.races.includes(f.race) && this.rpg.level >= f.level && !this.unlocked.has(f.id) && !this.prog.trials[f.id]?.done); }
  /** Pass a trial (the trial's own ending calls this; tests stand in for the fight with it). */
  passTrial(id: FormId) { const f = formById(id); if (!f || !this.char.races.includes(f.race) || this.rpg.level < f.level || this.unlocked.has(f.id)) return false; this.awardForm(f); return true; }
  /** The world's monsters, shots and hazards (kept aside while this player is in their Inner World). */
  worldEnemies() { return this.pocket ? this.pocket.stash.enemies : this.enemies; }
  worldProjs() { return this.pocket ? this.pocket.stash.projs : this.projs; }
  worldHazards() { return this.pocket ? this.pocket.stash.hazards : this.hazards; }
  /** The private place this player is in (Inner World or Spiritual Breach), if any. */
  get pocket(): Pocket | null { return this.inner ?? this.dungeon; }
  /** [I] Step into the Inner World to take the open trial. Its own arena, shaped by the power; the world waits. */
  enterTrial(): boolean {
    if (this.pocket) return false;
    const f = this.trialOpen();
    if (!f) { this.say("No voice calls to you yet."); return false; }
    if (this.enemies.some(isBoss) || this.cine || this.deadT > 0 || this.dialog) { this.say("Not now: the fight here is not over."); return false; }
    const power = this.power(f.race);
    if (!power) return false;
    const p = this.p, def = TRIALS[f.id], theme = themeFor(f.race, power), st = (this.prog.trials[f.id] ??= { step: STEP.called, done: false, tries: 0 });
    if (st.step < STEP.echoes) st.step = STEP.echoes;
    const w = 120, floor = 200, tiles = new Uint8Array(w * WH), top = new Int16Array(w), r = rng(hashOf(power.id) + def.tier * 7919);
    for (let x = 0; x < w; x++) {
      const wall = x < 2 || x >= w - 2;
      const fl = floor + (theme.deco === "dunes" ? Math.round(Math.sin(x * 0.13) * 2) : (theme.deco === "ruins" || theme.deco === "battlefield") && r() < 0.12 ? -1 : 0);
      for (let y = 0; y < WH; y++) tiles[y * w + x] = wall ? theme.under : y > fl ? theme.under : y === fl ? theme.ground : AIR;
      top[x] = wall ? 0 : fl;
    }
    // ledges in the shape of the place: islands in the sky, rooftops, broken walls
    const plat = theme.deco === "islands" ? 6 : theme.deco === "city" || theme.deco === "cathedral" ? 5 : 3;
    for (let i = 0; i < plat; i++) { const px = 12 + Math.floor(r() * (w - 34)), py = floor - 5 - Math.floor(r() * 8), len = 5 + Math.floor(r() * 6); for (let x = px; x < px + len; x++) tiles[py * w + x] = theme.ground; }
    const robe = f.race === "hollow" ? "#f4f2ee" : f.race === "quincy" ? "#eef4ff" : def.tier >= 3 ? "#0a0a0e" : "#17171d";
    this.inner = { def, race: f.race, power, theme, look: spiritLook(f.race, power, def.tier, robe), tune: voiceOf(f.race, personaOf(power)), w, tiles, top, light: theme.light, tint: theme.tint, label: "Inner World", mote: theme.mote,
      step: st.step, wave: 0, t: 0, hazT: def.hazardEvery, doneT: 0, won: false, saidHalf: false, hint: false,
      stash: { x: p.x, y: p.y, enemies: this.enemies, projs: this.projs, drops: this.drops, hazards: this.hazards, npcs: this.npcs } };
    this.enemies = []; this.projs = this.projs.filter(() => false); this.drops = []; this.hazards = []; this.npcs = [];
    p.x = 8 * TS; p.y = (floor - 2) * TS; p.vx = p.vy = 0; p.hp = this.hpMax; p.rei = this.maxRei(); p.inv = 1.5; this.bankai = false;
    this.cam = { x: -1, y: -1 }; this.flash = 0.8; this.sfx.play("big");
    this.banner(theme.name, `${f.name} · ${def.title}`);
    this.spiritSay(st.tries > 0 ? "retry" : "enter");
    if (st.step >= STEP.duel) this.startDuel();
    return true;
  }
  /** Back to the world, where the player left it. Passing awakens the form, with its own cinematic. */
  exitTrial(passed = false) {
    const inn = this.inner;
    if (!inn) return;
    const p = this.p, s = inn.stash;
    this.inner = null;
    this.enemies = s.enemies; this.projs = s.projs; this.drops = s.drops; this.hazards = s.hazards; this.npcs = s.npcs;
    p.x = s.x; p.y = s.y; p.vx = p.vy = 0; p.inv = 1.5; this.cam = { x: -1, y: -1 }; this.bankai = false;
    const f = formById(inn.def.form);
    if (passed && f) {
      this.awardForm(f);
      this.cine = { x: p.x + 6, y: p.y + 14, t: 3.2, dur: 3.2, kind: "awaken", title: `${inn.power.name.toUpperCase()} – ${f.name.toUpperCase()}` };
    } else this.say("You open your eyes. The trial is still waiting; what you passed is kept.");
  }
  /** One of the spirit's lines for a moment: its words, its voice, over its head (or yours). */
  spiritSay(m: Moment) {
    const inn = this.inner;
    if (!inn) return;
    const st = this.prog.trials[inn.def.form];
    const lines = linesFor(inn.race, inn.power, m, inn.def.tier, st?.tries ?? 0, this.char.races.length > 1);
    const line = m === "win" ? lines[lines.length - 1] : this.picker.pick(`spirit:${m}`, lines, this.r);
    if (!line) return;
    const sp = this.enemies.find((e) => e.kind === "spirit"), x = sp ? sp.x + sp.w / 2 : this.p.x + 6 + 60, y = sp ? sp.y : this.p.y - 10;
    this.speech.push({ x, y, text: line, life: 3.4, style: "spirit" }); if (this.speech.length > 4) this.speech.shift();
    this.say(`${inn.won || m === "win" ? inn.power.name : spiritTitle(inn.race)}: "${line}"`);
    if (!this.mutedVoice) speak(line, "spirit", inn.tune);
  }
  /** The trial's own clock: the place's hazards, the waves of echoes, then the duel; the way out after winning. */
  private updateTrial(dt: number) {
    const inn = this.inner;
    if (!inn) return;
    const st = (this.prog.trials[inn.def.form] ??= { step: STEP.echoes, done: false, tries: 0 });
    inn.t += dt;
    if (inn.won) { if ((inn.doneT -= dt) <= 0) this.exitTrial(true); return; }
    if ((inn.hazT -= dt) <= 0) { inn.hazT = inn.def.hazardEvery * (0.7 + this.r() * 0.6); this.trialHazard(); }
    if (inn.theme.hazard === "drain" && this.deadT <= 0) this.p.hp = Math.max(1, this.p.hp - dt * (1.5 + inn.def.tier)); // every step here costs something
    if (inn.step === STEP.echoes && inn.t > 1.5 && !this.enemies.some((e) => e.trial && e.hp > 0)) {
      if (inn.wave >= inn.def.waves.length) { inn.step = st.step = STEP.duel; this.startDuel(); } // the echoes are behind you: kept even if you leave now
      else { this.spawnEchoes(inn.def.waves[inn.wave] ?? 3); inn.wave++; this.banner(`Echoes ${inn.wave}/${inn.def.waves.length}`, `Beware ${HAZARD_NAME[inn.theme.hazard]}`); if (inn.wave > 1) this.spiritSay("wave"); }
    }
  }
  /** The place fights too: falling strikes in its own colour, gusts, more echoes out of a mirror. */
  private trialHazard() {
    const inn = this.inner;
    if (!inn) return;
    const p = this.p, h = inn.theme.hazard, col = inn.theme.mote, dmg = 8 + inn.def.tier * 7;
    if (h === "gust") { const dir = this.r() < 0.5 ? -1 : 1; p.vx += dir * 560; p.vy = Math.min(p.vy, -120); this.text(p.x + 6, p.y - 16, dir < 0 ? "« GUST" : "GUST »", col); for (let i = 0; i < 16; i++) this.parts.push({ x: p.x - dir * 200 + Math.random() * 60, y: p.y - 40 + Math.random() * 80, vx: dir * 600, vy: 0, life: 0.5, color: "#ffffff", s: 2, g: 0 }); return; }
    if (h === "mirror") { this.spawnEchoes(1); this.text(p.x + 6, p.y - 16, "a mirror breaks", col); return; }
    const n = 1 + inn.def.tier;
    for (let i = 0; i < n; i++) {
      const x = Math.max(3 * TS, Math.min((inn.w - 3) * TS, p.x + 6 + (this.r() - 0.5) * 300)), tx = Math.floor(x / TS);
      this.hazards.push({ x, gy: (this.topAt(tx) ?? 200) * TS, warn: 1.1, fire: 0, dmg, hit: false, c: col, w: h === "tide" ? 64 : 40 });
    }
  }
  /** Echoes: shapes of the player's own doubts, the kind of foe their race knows best, stronger in later trials. */
  private spawnEchoes(n: number) {
    const inn = this.inner;
    if (!inn) return;
    const kinds: Kind[] = inn.race === "hollow" ? ["hollow", "leaper", "brute"] : inn.race === "quincy" ? ["caster", "flyer", "swordsman"] : ["swordsman", "hollow", "leaper"];
    this.summoning = true;
    for (let i = 0; i < n; i++) {
      const kind = kinds[(i + inn.wave) % kinds.length] ?? "hollow", side = i % 2 ? -1 : 1, x = Math.max(4, Math.min(inn.w - 6, Math.floor(this.p.x / TS) + side * (14 + i * 3)));
      const e = this.mkEnemy(kind, x * TS, ((this.topAt(x) ?? 200) - 3) * TS, true);
      e.trial = true; e.lost = 1e9; e.hp = e.max = Math.round(KIND[kind].hp * (1 + inn.def.tier * 0.9 + this.rpg.level * 0.02));
    }
    this.summoning = false;
  }
  /** The spirit itself steps out to fight. */
  private startDuel() {
    const inn = this.inner;
    if (!inn) return;
    this.enemies = this.enemies.filter((e) => !e.trial);
    this.summoning = true;
    const x = inn.w - 16, e = this.mkEnemy("spirit", x * TS, ((this.topAt(x) ?? 200) - 2) * TS, true);
    this.summoning = false;
    e.trial = true; e.lost = 1e9; e.face = -1; e.hp = e.max = Math.round(inn.def.spiritHp * (1 + this.rpg.level * 0.01) * (this.prog.know.research.includes("awaken") ? 0.85 : 1)); e.tick = 2.5; e.st2 = 4;
    this.banner(spiritTitle(inn.race), inn.def.mastery ? "Break its guard to hurt it" : "Prove yourself");
    this.spiritSay("duel");
  }
  /** How the spirit fights: it closes in and cuts (parryable), throws its power from afar, and in later trials
   *  flash-steps behind you, presses harder at half life and calls echoes to its side. */
  private spiritAI(e: Enemy, dx: number, dy: number, l: number, dt: number) {
    const inn = this.inner;
    if (!inn) { e.hp = 0; return; }
    const pw = inn.def.spiritPower, half = e.hp < e.max / 2, sp = (half ? 1.3 : 1) * (1 + (pw - 1) * 0.15);
    if (half && !inn.saidHalf) { inn.saidHalf = true; this.spiritSay("half"); if (inn.def.tier >= 2) this.spawnEchoes(2); }
    e.vy = Math.min(e.vy + 1500 * dt, 900); e.st -= dt;
    if (e.state === 0) {
      e.vx += (Math.sign(dx) * 175 * sp - e.vx) * Math.min(1, dt * 6);
      if (Math.abs(dx) < 44 && Math.abs(dy) < 40 && e.cd <= 0) { e.state = 1; e.st = 0.4 / sp; e.vx = 0; }
      e.tick = (e.tick ?? 2.5) - dt;
      if (e.tick <= 0 && l > 90) { this.spiritRanged(e, dx, dy, l); e.tick = 3.2 / sp; }
      if (inn.def.tier >= 2 && (e.st2 = (e.st2 ?? 4) - dt) <= 0 && l < 320) { // a flash step to your back
        const p = this.p, nx = p.x + 6 - p.face * 36 - e.w / 2;
        if (!this.hits({ ...e, x: nx })) { for (let i = 0; i < 4; i++) this.ghosts.push({ x: e.x + (nx - e.x) * i / 4 - 0, y: e.y, face: e.face, life: 0.25, color: ELEMENT_COLOR[inn.power.element] }); e.x = nx; e.face = p.face; }
        e.st2 = 5.5 / sp;
      }
    } else if (e.state === 1) {
      e.vx = 0;
      if (e.st <= 0) {
        e.state = 2; e.st = 0.2;
        for (const t of this.everyone()) { const tx = t.x + 6 - (e.x + e.w / 2); if (Math.sign(tx || e.face) === e.face && Math.abs(tx) < 50 && Math.abs(t.y + 14 - (e.y + 14)) < 34) this.strike(t, Math.round(12 * pw), e.x + e.w / 2, false, { e }); }
        this.shoot({ x: e.x + e.w / 2 + e.face * 18, y: e.y + 14, vx: e.face * 60, vy: 0, life: 0.15, dmg: 0, friendly: false, color: ELEMENT_COLOR[inn.power.element], r: 14, pierce: true, shape: "slash", tall: 30 });
        this.sfx.play("swing");
      }
    } else if (e.st <= 0) { e.state = 0; e.cd = 0.8 / sp; }
    this.move(e, dt);
  }
  private spiritRanged(e: Enemy, dx: number, dy: number, l: number) {
    const inn = this.inner;
    if (!inn) return;
    const pw = inn.def.spiritPower, col = ELEMENT_COLOR[inn.power.element], x = e.x + e.w / 2, y = e.y + 12;
    if (inn.race === "hollow") this.shoot({ x, y, vx: dx / l * 520, vy: dy / l * 520, life: 1.3, dmg: Math.round(14 * pw), friendly: false, color: "#ff2347", r: 11, pierce: false, shape: "orb" });
    else if (inn.race === "quincy") for (const a of [-0.12, 0, 0.12]) { const an = Math.atan2(dy, dx) + a; this.shoot({ x, y, vx: Math.cos(an) * 640, vy: Math.sin(an) * 640, life: 1.2, dmg: Math.round(7 * pw), friendly: false, color: "#8fd8ff", r: 4, pierce: false, shape: "arrow" }); }
    else this.shoot({ x, y, vx: dx / l * 430, vy: dy / l * 430, life: 1.4, dmg: Math.round(11 * pw), friendly: false, color: col, r: 8, pierce: false, shape: "wave" });
    this.sfx.play(inn.race === "hollow" ? "cero" : "wave");
  }
  /** The spirit kneels: its name is spoken, and the way back opens. */
  private trialWon(e: Enemy) {
    const inn = this.inner;
    if (!inn || inn.won) return;
    inn.won = true; inn.doneT = 3.4;
    this.enemies = []; this.hazards = []; this.projs = this.projs.filter((q) => q.friendly);
    this.burst(e.x + e.w / 2, e.y + 14, 60, ELEMENT_COLOR[inn.power.element], 320, 0.9, 4, 0); this.flash = 0.6; this.sfx.play("big");
    this.spiritSay("win");
  }
  /** Fell in the trial: back to the world with half your life; the steps already passed are kept. */
  private trialLost() {
    const inn = this.inner;
    if (!inn) return;
    const st = this.prog.trials[inn.def.form];
    if (st) st.tries++;
    this.spiritSay("lose");
    this.exitTrial(false);
    this.p.hp = Math.max(1, Math.round(this.hpMax * 0.5));
  }
  // ---------- loadouts, ability mastery and race combinations (abilities.ts) ----------
  private abCur = "";
  private abDmg = 1;
  /** Kaido's healing over time, seconds left. */ healT = 0;
  /** A race combination under way: which, how far, time left for the next step, on which foe. */
  combo: { race: Race; step: number; t: number; foe: Enemy; side: number } | null = null;
  abilLevelOf(id: string) { return abilLevel(this.prog.abil[id] ?? 0); }
  abilXp(id: MasteredId, n: number) {
    const was = this.abilLevelOf(id);
    this.prog.abil[id] = (this.prog.abil[id] ?? 0) + n;
    const now = this.abilLevelOf(id);
    if (now > was) { this.banner(`${ABIL_NAME[id]} mastery ${now}`, ABIL_PERKS[id][now] ?? ""); this.sfx.play("quest"); }
  }
  /** The saved loadouts (made with the default keys the first time). */
  private loadouts() {
    const pr = this.prog;
    if (!pr.loadouts.length) pr.loadouts.push({ name: "Loadout 1", slots: [...DEFAULT_SLOTS] });
    pr.active = Math.max(0, Math.min(pr.loadouts.length - 1, pr.active));
    for (const l of pr.loadouts) { while (l.slots.length < SLOT_KEYS.length) l.slots.push(""); l.slots.length = SLOT_KEYS.length; }
    return pr.loadouts;
  }
  get loadout() { return this.loadouts()[this.prog.active]!; }
  slotOpen(i: number) { return this.rpg.level >= (SLOT_LEVEL[i] ?? 999); }
  /** The ability a slot would use now ("power" and "final" follow the race of the weapon in hand). */
  slotReal(id: string): AbilityId | "" {
    if (id !== "power" && id !== "final") return (SLOTTABLE as readonly string[]).includes(id) ? (id as AbilityId) : "";
    const map: Record<Race, AbilityId> = id === "power" ? { reaper: "wave", hollow: "cero", quincy: "regen" } : { reaper: "final", hollow: "lanza", quincy: "sstrike" };
    const first = this.heldRace();
    for (const r of [first, ...this.char.races.filter((q) => q !== first)]) if (this.unlocked.has(map[r])) return map[r];
    return map[first];
  }
  /** Press a slot's key. */
  useSlot(i: number) {
    if (!this.slotOpen(i)) { if ((this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 1.5; this.say(`This slot opens at level ${SLOT_LEVEL[i]}.`); } return; }
    const id = this.loadout.slots[i] ?? "";
    if (!id) return;
    if (id === "power") this.cast("q"); else if (id === "final") this.cast("f"); else this.useAbility(id as AbilityId);
  }
  setSlot(i: number, id: string) {
    if (i < 0 || i >= SLOT_KEYS.length || (id && !(SLOTTABLE as readonly string[]).includes(id))) return false;
    if (!this.slotOpen(i)) { this.say(`This slot opens at level ${SLOT_LEVEL[i]}.`); return false; }
    const sl = this.loadout.slots, was = sl.indexOf(id);
    if (id && was >= 0 && was !== i) sl[was] = sl[i] ?? ""; // swapped, never on two keys at once
    sl[i] = id;
    return true;
  }
  newLoadout(name?: string) {
    const ls = this.loadouts();
    if (ls.length >= MAX_LOADOUTS) { this.say(`At most ${MAX_LOADOUTS} loadouts.`); return false; }
    ls.push({ name: (name ?? `Loadout ${ls.length + 1}`).slice(0, 24), slots: [...this.loadout.slots] });
    this.prog.active = ls.length - 1;
    return true;
  }
  selectLoadout(n: number) {
    const ls = this.loadouts();
    if (n < 0 || n >= ls.length || n === this.prog.active) return false;
    if ((this.cds["loadout"] ?? 0) > 0) { this.say("You are still changing your stance."); return false; }
    this.prog.active = n; this.cds["loadout"] = 1;
    this.text(this.p.x + 6, this.p.y - 10, ls[n]!.name, "#9fe8ff");
    return true;
  }
  renameLoadout(n: number, name: string) { const l = this.loadouts()[n]; if (!l || !name.trim()) return false; l.name = name.trim().slice(0, 24); return true; }
  deleteLoadout(n: number) {
    const ls = this.loadouts();
    if (ls.length <= 1 || n < 0 || n >= ls.length) return false;
    ls.splice(n, 1); if (this.prog.active >= n) this.prog.active = Math.max(0, this.prog.active - 1);
    return true;
  }
  loadoutSnap(): LoadoutSnap {
    const ls = this.loadouts(), l = this.loadout;
    const has = (id: string) => { const r = this.slotReal(id); return !!r && this.unlocked.has(r); };
    return {
      name: l.name, active: this.prog.active, names: ls.map((q) => q.name),
      slots: SLOT_KEYS.map((k, i) => { const id = l.slots[i] ?? ""; return { key: k.toUpperCase(), id, name: id ? SLOT_SHORT[id as SlotAbility] ?? id : "", real: id ? this.slotReal(id) : "", open: this.slotOpen(i), level: SLOT_LEVEL[i] ?? 1 }; }),
      choices: SLOTTABLE.map((id) => ({ id, name: SLOT_SHORT[id], has: has(id) })),
    };
  }
  abilSnap(): AbilSnap[] {
    return MASTERED.map((id) => { const xp = this.prog.abil[id] ?? 0, lvl = abilLevel(xp); return { id, name: ABIL_NAME[id], lvl, xp, next: ABIL_XP[lvl + 1] ?? 0, perk: ABIL_PERKS[id][lvl] ?? "", nextPerk: ABIL_PERKS[id][lvl + 1] ?? "", has: this.unlocked.has(id as AbilityId) }; });
  }
  /** The first step of this race's combination, on this foe. */
  private comboStart(race: Race, e: Enemy) {
    if (!this.char.races.includes(race) || e.hp <= 0) return;
    this.combo = { race, step: 1, t: COMBOS[race].window, foe: e, side: 0 };
  }
  private comboStep(e: Enemy) { const c = this.combo; if (!c || c.foe !== e) return; c.step++; c.t = COMBOS[c.race].window; this.text(e.x + e.w / 2, e.y - 22, `${COMBOS[c.race].name} ${c.step}/3`, "#ffd23c"); }
  /** An ability was cast: the Soul Reaper's second step, the Hollow's last. */
  private comboCast(id: AbilityId) {
    const c = this.combo;
    if (!c || c.foe.hp <= 0) return;
    if (c.race === "reaper" && c.step === 1 && (id === "byakurai" || id === "shakkaho" || id === "wave") && (c.foe.air ?? 0) > 0) this.comboStep(c.foe);
    else if (c.race === "hollow" && c.step === 2 && id === "cero") {
      const p = this.p, e = c.foe, cx = p.x + 6, cy = p.y + 12, dx = e.x + e.w / 2 - cx, dy = e.y + e.h / 2 - cy, l = Math.hypot(dx, dy) || 1, pw = this.power("hollow");
      this.shoot({ x: cx, y: cy, vx: dx / l * 820, vy: dy / l * 820, life: 1.2, dmg: 70 * this.mult() * this.st.spirit, color: pw ? ELEMENT_COLOR[pw.element] : "#ff2347", r: 18, pierce: true, shape: "orb", elemental: true });
      this.comboDone(e);
    }
  }
  /** A melee blow: the Soul Reaper's aerial finish, the Hollow's claw from behind. */
  private comboMelee(e: Enemy, wt: WType, air: boolean, dealt: number) {
    const c = this.combo;
    if (!c || c.foe !== e) return;
    if (c.race === "reaper" && c.step === 2 && air) {
      this.hurtEnemy(e, dealt * 2, this.p.face, true, true, { po: 60, heavy: true });
      if (!isBoss(e)) { e.vy = 900; e.air = 0; }
      this.comboDone(e);
    } else if (c.race === "hollow" && c.step === 1 && wt === "claw" && Math.sign(this.p.x + 6 - (e.x + e.w / 2)) === -c.side) this.comboStep(e);
  }
  /** An arrow hit: it marks the foe; a fully drawn one on a marked foe makes the mark burst. */
  private comboArrow(e: Enemy, charged: boolean) {
    if (!this.char.races.includes("quincy")) return;
    if (charged && (e.mark ?? 0) > 0) {
      const x = e.x + e.w / 2, y = e.y + e.h / 2;
      e.mark = 0; this.combo = { race: "quincy", step: 2, t: 1, foe: e, side: 0 };
      this.explode(x, y, 90, 45 * this.mult() * this.st.spirit, "#8fd8ff", true);
      for (const q of this.enemies) if (Math.hypot(q.x + q.w / 2 - x, q.y + q.h / 2 - y) < 90 + q.w / 2) q.bind = Math.max(q.bind, isBoss(q) ? 0.6 : 1.5);
      this.comboDone(e);
    } else { e.mark = COMBOS.quincy.window; this.comboStart("quincy", e); }
  }
  private comboDone(e: Enemy) {
    const c = this.combo;
    if (!c) return;
    const name = COMBOS[c.race].name, key = `combo:${c.race}`, first = !this.prog.abil[key];
    this.prog.abil[key] = (this.prog.abil[key] ?? 0) + 1;
    this.combo = null;
    const pw = this.power(c.race), col = pw ? ELEMENT_COLOR[pw.element] : "#ffd23c"; // the finish carries the colour of the player's own power
    this.burst(e.x + e.w / 2, e.y + e.h / 2, 40, col, 300, 0.7, 4, 0); this.burst(e.x + e.w / 2, e.y + e.h / 2, 20, "#ffffff", 220, 0.5, 3, 0);
    this.text(e.x + e.w / 2, e.y - 30, name.toUpperCase(), "#ffd23c");
    this.shake = Math.min(14, this.shake + 8); this.flash = 0.25; this.hitstop = 0.12; this.sfx.play("big");
    if (first) this.banner("Combination mastered", name);
  }

  // ---------- Ancient Knowledge (knowledge.ts) ----------
  /** Tablets and inscriptions read, by category. */
  private knowCats(): Record<string, number> {
    const n: Record<string, number> = {};
    for (const k of this.story.tabs) { const tb = this.tablets[k]; if (tb) n[tb.cat] = (n[tb.cat] ?? 0) + 1; }
    for (const id of this.prog.know.tablets) if (id.startsWith("insc:")) { const c = INSCRIPTION_CAT[Number(id.slice(5))]; if (c) n[c] = (n[c] ?? 0) + 1; }
    return n;
  }
  /** Complete every collection whose tablets are all read, and unlock what each one gives. */
  checkKnowledge() {
    const n = this.knowCats(), kn = this.prog.know;
    for (const col of COLLECTIONS) {
      if (kn.collections.includes(col.id)) continue;
      const have = col.cats.reduce((s, c) => s + (n[c] ?? 0), 0);
      if (have < col.need) continue;
      kn.collections.push(col.id);
      const u = col.unlock;
      if (u.kind === "recipe") kn.recipes.push(u.id);
      else if (u.kind === "boss" || u.kind === "awaken") { for (const id of u.id.split(",")) if (!kn.research.includes(id)) kn.research.push(id); }
      else if (u.kind === "structure" && !kn.places.includes(u.id)) kn.places.push(u.id);
      this.banner(`Knowledge: ${col.name}`, u.text); this.sfx.play("quest"); this.addXp(50);
      if (kn.collections.length >= 3 && !this.prog.titles.includes("Keeper of Old Words")) { this.prog.titles.push("Keeper of Old Words"); this.banner("Title earned", "Keeper of Old Words"); }
    }
    if (kn.places.includes("breaches") && !this.pocket) { // the old words point to where the wounds are
      let n2 = 0;
      for (const b of this.breachesNear(Math.floor(this.p.x / TS), 1000)) if (b.hidden && !this.prog.breaches.found.includes(b.id)) { this.prog.breaches.found.push(b.id); n2++; }
      if (n2) this.say(`The old words point to ${n2} hidden breach${n2 > 1 ? "es" : ""} nearby.`);
    }
  }
  knowSnap(): KnowSnap {
    const n = this.knowCats(), kn = this.prog.know;
    return {
      collections: COLLECTIONS.map((c) => ({ id: c.id, name: c.name, cats: c.cats, have: Math.min(c.need, c.cats.reduce((s, q) => s + (n[q] ?? 0), 0)), need: c.need, done: kn.collections.includes(c.id), unlock: c.unlock.text })),
      cats: n, inscriptions: kn.tablets.filter((t) => t.startsWith("insc:")).map((t) => INSCRIPTIONS[Number(t.slice(5))] ?? ""), research: [...kn.research], recipes: [...kn.recipes], titles: [...this.prog.titles],
    };
  }

  // ---------- boss rematches (challenges.ts) ----------
  /** A boss's attack numbers, made harder in a rematch. */
  private atkOf(e: Enemy, id: BossId): Record<string, number> { const A = bossById(id)?.atk ?? {}; return e.ch ? chalAtk(id, A) : A; }
  /** Why a rematch with this boss cannot start now, or null. */
  challengeBlock(b: BossDef): string | null {
    if (!this.story.bosses.includes(b.id)) return "Defeat it once first.";
    if (this.pocket) return "Not from in here.";
    return this.summonBlock(b);
  }
  /** Call a beaten boss again with challenge modifiers (a guest asks the host). */
  challenge(id: BossId, mods: ChalId[]): boolean {
    const b = bossById(id);
    if (!b) return false;
    const why = this.challengeBlock(b);
    if (why) { this.say(why); return false; }
    const mask = maskOf(mods) | REMATCH;
    if (this.net) { this.net.summon(b.id, null, null, mask); this.say("You call it back..."); return true; }
    this.startChallenge(b, mask, this.p);
    return true;
  }
  /** The host brings the boss back, changed by the modifiers. Its first-fight numbers are left as they were. */
  startChallenge(b: BossDef, mask: number, near: { x: number; y: number; face: number }) {
    const e = this.spawnBoss(b, undefined, near);
    e.ch = mask | REMATCH; e.chT = 4;
    e.hp = e.max = Math.round(e.max * chalHp(e.ch, this.party));
    delete e.postMax; this.initFoe(e);
    if (chalHas(e.ch, "reinforced")) e.arm = e.armMax = 8;
    if (chalHas(e.ch, "relentless")) { e.postMax = (e.postMax ?? 100) * 2.5; e.post = e.postMax; }
    const mods = modsOf(e.ch);
    this.banner(`Challenge: ${b.name}`, mods.length ? mods.map((m) => CHAL_NAME[m]).join(" · ") : "No modifiers");
    return e;
  }
  /** What a challenged boss does besides its own fight. */
  private challengeTick(e: Enemy, dt: number) {
    const m = e.ch ?? 0;
    if (chalHas(m, "aggressive")) e.st -= dt * 0.35; // its attacks come round sooner
    if (chalHas(m, "swift")) { e.cd -= dt * 0.3; e.st -= dt * 0.15; if (e.kind !== "grande") this.move(e, dt * 0.25); }
    if (chalHas(m, "relentless") && this.clock - (e.lastHit ?? -9) > 3 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * 0.01 * dt);
    if (chalHas(m, "unstable") && (e.chT = (e.chT ?? 4) - dt) <= 0) {
      e.chT = 3.5;
      for (const t of this.everyone()) { const x = t.x + 6 + (this.r() - 0.5) * 160, tx = Math.floor(x / TS); this.hazards.push({ x, gy: (this.topAt(tx) ?? Math.floor((t.y + 28) / TS)) * TS, warn: 1.1, fire: 0, dmg: 18, hit: false, c: "#ff2347", w: 44 }); }
    }
  }
  /** A challenge won: materials by how hard it was, titles, the boss's trail the first time it is beaten with two or more modifiers. */
  private challengeWon(b: BossDef, mask: number, share: number, ex: number, ey: number) {
    const mods = modsOf(mask), n = mods.length, rec = (this.prog.challenges[b.id] ??= { wins: 0, best: 0 });
    rec.wins++; const newBest = n > rec.best; rec.best = Math.max(rec.best, n);
    this.addXp(Math.round(b.xp * (0.4 + 0.2 * n) * Math.max(0.25, share)));
    for (const [it, k] of chalRewards(n)) this.drops.push({ x: ex + (Math.random() - 0.5) * 30, y: ey, vy: -200, item: it, n: k });
    for (const t of chalTitles(b.name, n)) if (!this.prog.titles.includes(t)) { this.prog.titles.push(t); this.banner("Title earned", t); }
    if (n >= 2 && TRAILS[b.id] && !this.prog.cosmetics.includes(b.id)) { this.prog.cosmetics.push(b.id); this.banner("Cosmetic won", `${TRAILS[b.id]!.name} movement trail`); }
    this.say(`Challenge won: ${b.name} with ${n} modifier${n === 1 ? "" : "s"}${newBest ? " (a new best)" : ""}.`);
    this.burst(ex, ey, 120, "#ffd23c", 320, 0.8, 4, 0); this.shake = 14; this.flash = 0.6; this.sfx.play("big"); this.hazards = [];
  }
  trailColor(): string | undefined { const t = this.prog.trail; return t ? TRAILS[t as BossId]?.color : undefined; }
  setTrail(id: string) { if (id && !this.prog.cosmetics.includes(id)) return false; this.prog.trail = id; return true; }
  challengeSnap(): ChallengeSnap {
    return {
      party: this.party,
      bosses: BOSSES.filter((b) => !b.reserved).map((b) => { const r = this.prog.challenges[b.id]; return { id: b.id, name: b.name, beaten: this.story.bosses.includes(b.id), wins: r?.wins ?? 0, best: r?.best ?? 0, why: this.challengeBlock(b), trail: TRAILS[b.id]?.name ?? "" }; }),
      mods: CHALLENGES.map((id) => ({ id, name: CHAL_NAME[id], desc: CHAL_DESC[id] })),
      trails: this.prog.cosmetics.flatMap((id) => { const t = TRAILS[id as BossId]; return t ? [{ id, name: t.name, color: t.color }] : []; }), trail: this.prog.trail,
      canStart: !this.enemies.some(isBoss),
    };
  }
  /** The difficulty rating a challenge would have here. */
  challengeDifficulty(mods: ChalId[]) { return difficulty(mods, this.party); }

  // ---------- Spiritual Breaches (dungeons.ts) ----------
  /** The breach this player is inside (null in the world). */
  dungeon: Dungeon | null = null;
  private breachCache = new Map<string, Breach[]>();
  /** Whether a block was solid as the realm was generated (digging and building never move a breach). */
  /** The block as the realm was generated. */
  private origTile(x: number, y: number) {
    if (y < 0 || y >= WH) return AIR;
    if (x >= 0 && x < WW) return this.orig[y * WW + x] ?? AIR;
    if (!this.endless) return AIR;
    const c = this.chunkAt(x); return c.orig[y * CW + (x - c.x0)] ?? AIR;
  }
  /** Water in or just around this block (three columns, the block and two above). */
  wetNear(x: number, y: number) { for (let dx = -1; dx <= 1; dx++) for (let dy = -2; dy <= 0; dy++) if (this.get(x + dx, y + dy) === WATER) return true; return false; }
  private origSolid(x: number, y: number) {
    if (y < 0 || y >= WH) return true;
    if (x >= 0 && x < WW) return SOLID.has(this.orig[y * WW + x] ?? AIR);
    if (!this.endless) return true;
    const c = this.chunkAt(x); return SOLID.has(c.orig[y * CW + (x - c.x0)] ?? AIR);
  }
  private origTop(x: number) { let y = x >= 0 && x < WW ? this.skyFloor[x] ?? 0 : 0; while (y < WH && !this.origSolid(x, y)) y++; return y; }
  /** The breaches of this realm within `range` columns of column x (the same for every player: from the seed). */
  breachesNear(x: number, range = 400): Breach[] {
    const step = 140, out: Breach[] = [];
    if (this.pocket || !this.orig.length) return out;
    for (let cell = Math.floor((x - range) / step); cell <= Math.floor((x + range) / step); cell++) {
      if (!this.endless && (cell * step >= WW || cell * step + step <= 0)) continue;
      const gk = `${this.realm}:${cell}`, gen = this.breachGens[gk] ?? 0, key = `${gk}:${gen}`;
      let list = this.breachCache.get(key);
      if (!list) {
        list = breachesIn(this.seed, this.realm, cell * step, cell * step + step, (cx) => this.origTop(cx), (cx, cy) => !this.origSolid(cx, cy), () => gen)
          .filter((b) => b.y > 4 && b.y < WH - 4 && !(this.safe && b.x > this.safe[0] - 6 && b.x < this.safe[1] + 6) && !this.origWet(b.x, b.y));
        this.breachCache.set(key, list);
      }
      out.push(...list);
    }
    if (this.realm === "living") for (let i = 0; i < SHRINE_COUNT; i++) { const sp = shrineSpot(this.seed, i, this.shrineGens[i] ?? 0); if (Math.abs(sp.x - x) <= range + 400) { const b = this.shrineAt(i); if (b && Math.abs(b.x - x) <= range) out.push(b); } }
    return out;
  }
  // ---------- the Corrupted Shrines: always SHRINE_COUNT of them, each with its own name ----------
  shrineGens: number[] = Array.from({ length: SHRINE_COUNT }, () => 0);
  private shrineCache = new Map<string, Breach | null>();
  /** Shrine `slot` as it stands now: on dry, open ground near its spot (the same for every player). */
  shrineAt(slot: number): Breach | null {
    const gen = this.shrineGens[slot] ?? 0, key = `${slot}:${gen}`;
    if (this.shrineCache.has(key)) return this.shrineCache.get(key) ?? null;
    const sp = shrineSpot(this.seed, slot, gen);
    let found: Breach | null = null;
    for (let k = 0; k < 40 && !found; k++) {
      const x = sp.x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 13;
      if (!this.endless && (x < 4 || x >= WW - 4)) continue;
      if (this.safe && x > this.safe[0] - 12 && x < this.safe[1] + 12) continue;
      const y = this.origTop(x) - 2;
      if (y < 6 || y > WH - 8 || this.origWet(x, y)) continue;
      found = { id: `shrine:${slot}:${gen}`, realm: "living", x, y, kind: "shrine", hidden: false, tier: sp.stars, name: sp.name, stars: sp.stars, slot };
    }
    this.shrineCache.set(key, found);
    return found;
  }
  /** Scattered breaches cleared and moved on, by realm and stretch ("living:12"): world state like shrineGens. */
  breachGens: Record<string, number> = {};
  /** A cleared breach closes with the same collapse as a shrine, and another opens elsewhere in its stretch. */
  applyBreachFall(key: string, gen: number): boolean {
    if (!/^(living|hueco|soul):-?\d+$/.test(key) || (this.breachGens[key] ?? 0) !== gen) return false;
    const [realm = "", cell = "0"] = key.split(":"), old = realm === this.realm ? this.breachesNear(Number(cell) * 140 + 70, 70).find((b) => Math.floor(b.x / 140) === Number(cell) && b.slot === undefined) : undefined;
    this.breachGens[key] = gen + 1;
    if (old) { this.vanishing.push({ x: old.x, y: old.y, t: 0, col: BREACH[old.kind].mote }); this.burst(old.x * TS + 8, old.y * TS + 14, 36, BREACH[old.kind].mote, 240, 0.9, 3, 0); this.sfx.play("big"); this.banner(`The ${BREACH[old.kind].name} closes`, "Another breach tears open somewhere nearby"); }
    return true;
  }
  /** The host's scattered breaches: any that moved on close here too. */
  syncBreachGens(list: [string, number][]) { for (const [k, v] of list) { const cur = this.breachGens[k] ?? 0; if (Number.isInteger(v) && v > cur) { for (let g2 = cur; g2 < v; g2++) this.applyBreachFall(k, g2); } } }
  /** Every shrine standing now (finding their ground on the way). */
  shrines(): Breach[] { const out: Breach[] = []; for (let i = 0; i < SHRINE_COUNT; i++) { const b = this.shrineAt(i); if (b) out.push(b); } return out; }
  /** Shrines collapsing where they stood, after being cleared (drawn for a moment). */
  vanishing: { x: number; y: number; t: number; col: string }[] = [];
  /** A cleared shrine falls and another of its name rises somewhere else. Only if it is still the one that was cleared. */
  applyShrineFall(slot: number, gen: number): boolean {
    if (!Number.isInteger(slot) || slot < 0 || slot >= SHRINE_COUNT || this.shrineGens[slot] !== gen) return false;
    const old = this.shrineAt(slot);
    this.shrineGens[slot] = gen + 1;
    delete this.shrineProg[`shrine:${slot}:${gen}`];
    this.shrineFell(old);
    return true;
  }
  private shrineFell(old: Breach | null) {
    if (!old) return;
    this.vanishing.push({ x: old.x, y: old.y, t: 0, col: BREACH.shrine.mote });
    this.burst(old.x * TS + 8, old.y * TS + 14, 40, BREACH.shrine.mote, 260, 0.9, 3, 0); this.shake = Math.min(10, this.shake + 4); this.sfx.play("big");
    const now = this.shrineAt(old.slot ?? 0);
    this.banner(`${old.name ?? "The shrine"} collapses`, now ? `It rises again far to the ${now.x > old.x ? "east" : "west"}` : "It will rise again somewhere else");
  }
  /** The host's shrines: any that moved on fall here too. */
  syncShrines(list: number[]) {
    for (let i = 0; i < SHRINE_COUNT; i++) { const v = list[i]; if (!Number.isInteger(v) || (v as number) <= (this.shrineGens[i] ?? 0)) continue; const old = this.shrineAt(i); for (let g2 = this.shrineGens[i] ?? 0; g2 < (v as number); g2++) delete this.shrineProg[`shrine:${i}:${g2}`]; this.shrineGens[i] = v as number; this.shrineFell(old); }
  }
  /** A breach mouth never opens in the sea, a lake or a river: water within a few blocks of it, or above it. */
  private origWet(x: number, y: number) { for (let dx = -3; dx <= 3; dx++) for (let dy = -14; dy <= 1; dy++) if (this.origTile(x + dx, y + dy) === WATER) return true; return false; }
  breachShown(b: Breach) { return !b.hidden || this.prog.breaches.found.includes(b.id); }
  /** The breach mouth the player stands at, if one is in sight. */
  breachNear(): Breach | undefined {
    const tx = Math.floor((this.p.x + 6) / TS), ty = Math.floor((this.p.y + 14) / TS);
    return this.breachesNear(tx, 10).find((b) => this.breachShown(b) && Math.abs(b.x - tx) <= 2 && ty >= b.y - 3 && ty <= b.y + 3);
  }
  /** Spiritual abilities cost more in a breach with reiatsu interference. */
  costMod() { return this.dungeon?.mods.includes("interference") ? 1.5 : 1; }
  /** [T] at a breach mouth: step inside. A fresh layout every time; the world waits outside. */
  enterBreach(b: Breach): boolean {
    if (this.pocket) return false;
    if (this.enemies.some(isBoss) || this.cine || this.deadT > 0 || this.dialog) { this.say("Not now: the fight here is not over."); return false; }
    const info = BREACH[b.kind], lay = layoutBreach(b, layoutSeed(b, b.slot !== undefined ? 0 : this.prog.breaches.runs[b.id] ?? 0), WH), p = this.p, title = b.name ?? info.name;
    const own = this.prog.breaches.inside[b.id], shared = b.slot !== undefined ? this.shrineProg[b.id] ?? [] : [];
    const kept = own || shared.length ? { rooms: [...new Set([...(own?.rooms ?? []), ...shared])], chests: own?.chests ?? [] } : undefined; // the rooms already won (by anyone, in a shrine) stay won
    if (kept) for (const ri of kept.rooms) { const rm = lay.rooms[ri]; if (!rm) continue; rm.done = rm.entered = true; if (rm.gate) for (let x = rm.gate.x; x < rm.gate.x + DOOR_W; x++) for (let y = rm.gate.y0; y < rm.gate.y1; y++) if (lay.tiles[y * lay.w + x] === info.gate) lay.tiles[y * lay.w + x] = AIR; }
    if (kept) for (const ri of kept.chests) { const ch = lay.rooms[ri]?.chest; if (ch) ch.open = true; }
    if (kept) for (let x = 0; x < lay.w; x++) { let y = 0; while (y < WH && lay.tiles[y * lay.w + x] !== AIR) y++; while (y < WH && lay.tiles[y * lay.w + x] === AIR) y++; lay.top[x] = y; }
    this.dungeon = { w: lay.w, tiles: lay.tiles, top: lay.top, light: info.light * (lay.mods.includes("dark") ? 0.5 : 1), tint: info.tint, label: title, mote: info.mote,
      b, info, rooms: lay.rooms, mods: lay.mods, t: 0, puzzleT: 0, trapT: 2, corrT: 4, done: false, startX: lay.startX,
      stash: { x: p.x, y: p.y, enemies: this.enemies, projs: this.projs, drops: this.drops, hazards: this.hazards, npcs: this.npcs } };
    this.enemies = []; this.projs = []; this.drops = []; this.hazards = []; this.npcs = [];
    p.x = lay.startX * TS; p.y = lay.startY * TS; p.vx = p.vy = 0; p.inv = 1.5; this.bankai = false;
    this.cam = { x: -1, y: -1 }; this.flash = 0.6; this.sfx.play("portal");
    this.banner(title, [...(b.stars ? [`${"★".repeat(b.stars)} ${DIFFICULTY_NAME[b.stars]}`] : []), ...lay.mods.map((m) => MODS[m].name)].join(" · "));
    this.say(`You step into ${b.name ?? `the ${info.name}`}. ${lay.mods.map((m) => MODS[m].desc).join(". ")}.`);
    if (!this.prog.breaches.firsts.includes(b.id)) { // the first to find this one: a reward, once
      this.prog.breaches.firsts.push(b.id); this.give("breachshard", 3 + b.tier * 2); this.addXp(30 * b.tier);
      this.banner("First discovery", `${title}: +${3 + b.tier * 2} Breach Shards`);
    }
    return true;
  }
  /** Back out to the world where the breach is. Anything left lying inside comes along. */
  exitBreach(cleared = false, died = false) {
    const d = this.dungeon;
    if (!d) return;
    for (const q of this.drops) this.give(q.item, q.n);
    const p = this.p, s = d.stash, bp = this.prog.breaches;
    if (cleared) { delete bp.inside[d.b.id]; bp.runs[d.b.id] = (bp.runs[d.b.id] ?? 0) + 1; } // next time: a new layout
    else this.keepInside(d);
    this.dungeon = null;
    this.enemies = s.enemies; this.projs = s.projs; this.drops = s.drops; this.hazards = s.hazards; this.npcs = s.npcs;
    p.x = s.x; p.y = s.y; p.vx = p.vy = 0; p.inv = 1.5; this.cam = { x: -1, y: -1 }; this.bankai = false; this.flash = 0.5; this.sfx.play("portal");
    this.say(cleared ? `${d.b.name ?? `The ${d.info.name}`} falls quiet behind you.` : died ? "The breach casts your fallen soul out. It waits, as you left it, for you to return and finish it." : "You step back out. The breach will wait for you just as you left it.");
    if (cleared && d.b.slot !== undefined) { // a Corrupted Shrine, defeated: it falls, and rises again elsewhere
      if (this.net) this.net.shrine(d.b.slot, (this.shrineGens[d.b.slot] ?? 0)); else this.applyShrineFall(d.b.slot, this.shrineGens[d.b.slot] ?? 0);
    } else if (cleared) { // any other breach closes too, and a new one opens somewhere else in its stretch
      const key = `${d.b.realm}:${Math.floor(d.b.x / 140)}`, gen = this.breachGens[key] ?? 0;
      if (this.net) this.net.breachFall(key, gen); else this.applyBreachFall(key, gen);
    }
  }
  /** What this player has done in a breach, kept as they go (rooms won, chests opened), so it waits for them. */
  private keepInside(d: Dungeon) {
    this.prog.breaches.inside[d.b.id] = { rooms: d.rooms.map((r, i) => (r.done && r.kind !== "hidden" && r.kind !== "entry" ? i : -1)).filter((i) => i >= 0), chests: d.rooms.map((r, i) => (r.chest?.open ? i : -1)).filter((i) => i >= 0) };
  }
  /** Rooms won in each Corrupted Shrine, shared by everyone in the world (world state; the host's is the truth). */
  shrineProg: Record<string, number[]> = {};
  /** A room of a shrine was won here or by another player: everyone in the shrine sees its door open; the heart's
   *  fall rewards everyone fighting inside. */
  noteShrineRoom(id: string, room: number, mine = false) {
    if (!id.startsWith("shrine:") || !Number.isInteger(room) || room < 0 || room > 63) return;
    const list = (this.shrineProg[id] ??= []);
    if (!list.includes(room)) list.push(room);
    if (mine && this.net) this.net.shrineRoom(id, room);
    const d = this.dungeon;
    if (!mine && d && d.b.id === id) { const rm = d.rooms[room]; if (rm && !rm.done) { this.enemies = this.enemies.filter((e) => e.room !== room); rm.entered = true; this.roomDone(room, true); } }
  }
  /** The host's shrine progress. */
  syncShrineProg(list: [string, number[]][]) {
    for (const [id, rooms] of list) for (const r of rooms) if (!(this.shrineProg[id] ?? []).includes(r)) this.noteShrineRoom(id, r);
  }
  private roomAt(tx: number) { const d = this.dungeon; return d ? d.rooms.findIndex((rm) => rm.kind !== "hidden" && tx >= rm.x0 && tx < rm.x1) : -1; }
  /** The breach's own clock: rooms waking as you enter, gates opening as they are cleared, traps, the lantern timer. */
  private updateDungeon(dt: number) {
    const d = this.dungeon;
    if (!d) return;
    d.t += dt;
    const p = this.p, tx = Math.floor((p.x + 6) / TS), ri = this.roomAt(tx), rm = d.rooms[ri];
    if (rm && !rm.entered) { rm.entered = true; this.roomEnter(ri); }
    for (let i = 0; i < d.rooms.length; i++) { const r = d.rooms[i]!; if (r.entered && !r.done && r.kind !== "puzzle" && !this.enemies.some((e) => e.room === i && e.hp > 0)) this.roomDone(i); }
    const fall = (n: number, col: string) => { for (let i = 0; i < n; i++) { const x = Math.max((rm?.x0 ?? 1) + 1, Math.min((rm?.x1 ?? d.w) - 2, tx + Math.round((this.r() - 0.5) * 14))); this.hazards.push({ x: x * TS + 8, gy: (this.topAt(x) ?? rm?.floor ?? 200) * TS, warn: 1, fire: 0, dmg: 10 + d.b.tier * 6, hit: false, c: col, w: 36 }); } };
    if (rm?.kind === "trap" && (d.trapT -= dt) <= 0) { d.trapT = 1.7 - d.b.tier * 0.2; fall(2, d.info.mote); }
    if (d.mods.includes("corrupted") && (d.corrT -= dt) <= 0) { d.corrT = 4.5; fall(1, "#a43cff"); }
    if (d.puzzleT > 0 && (d.puzzleT -= dt) <= 0) {
      const pr = d.rooms.find((r) => r.kind === "puzzle" && !r.done);
      if (pr) { pr.lanterns.forEach((l) => (l.lit = false)); this.say("The flames gutter out. Light all three before they fade."); this.sfx.play("hurt"); }
    }
  }
  /** A room wakes when you walk in: its foes, its guardian, its trap. */
  private roomEnter(i: number) {
    const d = this.dungeon!, rm = d.rooms[i]!, b = d.b, info = d.info;
    const pw = breachPower(b, this.rpg.level), scale = pw.hp; // as strong as the player is, whatever their level, and more for each star
    const spawn = (kind: Kind, el?: EliteId, hpMul = 1) => {
      const x = rm.x0 + 4 + Math.floor(this.r() * Math.max(1, rm.x1 - rm.x0 - 8)), gy = this.roomGround(rm, x), e = this.mkEnemy(kind, x * TS, gy * TS - KIND[kind].h - 1, true);
      e.room = i; e.lost = 1e9; e.hp = e.max = Math.round(KIND[e.kind].hp * scale * hpMul); e.pw = pw.dmg;
      if (el) this.makeElite(e, el); else if (d.mods.includes("reinforced")) { this.initFoe(e); e.arm = e.armMax = Math.max(e.armMax ?? 0, 6); }
      return e;
    };
    const foe = () => info.foes[Math.floor(this.r() * info.foes.length)] ?? "hollow";
    const variant = (): EliteId | undefined => (this.r() < 0.2 ? (["swift", "armoured", "corrupted", "hunter", "elite"] as const)[Math.floor(this.r() * 5)] : undefined);
    if (rm.kind === "foes") { const n = 2 + (b.stars ?? b.tier) + Math.floor(this.r() * 2); for (let k = 0; k < n; k++) spawn(foe(), variant()); }
    else if (rm.kind === "guardian") { spawn(info.boss, "ancient", 1.2); spawn(foe(), variant()); this.banner(ROOM_NAME.guardian, "An ancient presence hides here: sense it"); }
    else if (rm.kind === "heart") { const h = spawn(info.boss, "elite", 3); h.w = Math.round(h.w * 1.2); spawn(foe()); spawn(foe(), variant()); this.banner(ROOM_NAME.heart, "Defeat what keeps the breach open"); this.sfx.play("big"); }
    else if (rm.kind === "treasure" && d.mods.includes("guarded")) { rm.done = false; spawn(info.boss, "ancient"); this.say("Something ancient guards the treasure."); }
    else if (rm.kind === "trap") this.say("The floor hums. Something falls here: keep moving.");
    else if (rm.kind === "puzzle") this.say("Three lanterns. Light them all [T] before the flames fade.");
  }
  /** Where a foe stands in a room at column x: on the room's own floor, or on top of a low pillar there. Never above
   *  the room's ceiling (a hidden chamber up there is the player's to find, not a place to spawn). */
  private roomGround(rm: Room, x: number) {
    let y = rm.floor;
    while (y > rm.ceil + 4 && this.solid(x, y - 1)) y--;
    return y;
  }
  private pocketTop(x: number) { const d = this.pocket; if (!d) return; let y = 0; while (y < WH && d.tiles[y * d.w + x] !== AIR) y++; while (y < WH && d.tiles[y * d.w + x] === AIR) y++; d.top[x] = y; }
  /** A room is done: its gate opens; the heart's fall clears the breach. */
  private roomDone(i: number, shared = false) {
    const d = this.dungeon!, rm = d.rooms[i]!;
    rm.done = true;
    if (rm.kind !== "hidden") { if (!shared && d.b.slot !== undefined) this.noteShrineRoom(d.b.id, i, true); this.keepInside(d); }
    if (shared) this.say(`${rm.kind === "heart" ? "The heart falls" : "A door opens"}: another soul fights in this shrine.`);
    if (rm.gate) {
      for (let x = rm.gate.x; x < rm.gate.x + DOOR_W; x++) { for (let y = rm.gate.y0; y < rm.gate.y1; y++) if (d.tiles[y * d.w + x] === d.info.gate) d.tiles[y * d.w + x] = AIR; this.pocketTop(x); }
      this.burst(rm.gate.x * TS + 16, (rm.gate.y0 + 2) * TS, 26, d.info.mote, 200, 0.7, 3, 0); this.sfx.play("portal"); this.text(rm.gate.x * TS + 16, rm.gate.y0 * TS - 6, "The way opens", d.info.mote);
    }
    if (rm.kind === "heart" && !d.done) {
      d.done = true; this.prog.breaches.cleared++; this.countQuest("breach"); this.addXp(60 * d.b.tier);
      this.banner("Breach cleared", "Open the heart's chest, then leave [T]");
      const c = this.prog.breaches.cleared;
      for (const [n, t] of [[1, "Breach Walker"], [10, "Breach Breaker"], [30, "Keeper of the Wounds"]] as const) if (c >= n && !this.prog.titles.includes(t)) { this.prog.titles.push(t); this.banner("Title earned", t); }
    }
  }
  private dungeonTarget(): { kind: "lantern" | "bchest" | "bexit"; id: string; label: string } | null {
    const d = this.dungeon!, cx = this.p.x + 6, cy = this.p.y + 14;
    for (let ri = 0; ri < d.rooms.length; ri++) {
      const rm = d.rooms[ri]!;
      for (let li = 0; li < rm.lanterns.length; li++) { const l = rm.lanterns[li]!; if (!l.lit && !rm.done && Math.abs(cx - (l.x * TS + 8)) < 30 && Math.abs(cy - (l.y * TS + 8)) < 40) return { kind: "lantern", id: `${ri}:${li}`, label: "Light the lantern" }; }
      const ch = rm.chest;
      if (ch && !ch.open && Math.abs(cx - (ch.x * TS + 8)) < 30 && Math.abs(cy - (ch.y * TS + 8)) < 36) return { kind: "bchest", id: String(ri), label: rm.done ? "Open the chest" : "The chest is sealed while its guardians stand" };
    }
    const heart = d.rooms.find((r) => r.kind === "heart"), ex = this.breachExit();
    if (d.done && heart && ex && Math.abs(cx - ex[0]) < 34 && Math.abs(cy - ex[1]) < 40) return { kind: "bexit", id: "out", label: "Leave the cleared breach" };
    if (Math.abs(cx - (d.startX * TS)) < 40 && this.roomAt(Math.floor(cx / TS)) === 0) return { kind: "bexit", id: "sealed", label: "The way back is sealed until the heart falls" };
    return null;
  }
  /** Where the way out of a cleared breach opens (world pixels), in the heart's room. */
  breachExit(): [number, number] | null { const h = this.dungeon?.rooms.find((r) => r.kind === "heart"); return h ? [(h.x1 - 4) * TS, (h.floor - 2) * TS] : null; }
  dungeonUse(kind: "lantern" | "bchest" | "bexit", id: string) {
    const d = this.dungeon;
    if (!d) return;
    if (kind === "bexit") { if (!d.done) { this.say("The way back is sealed. Defeat the heart of the breach to leave."); return; } this.exitBreach(true); return; }
    if (kind === "lantern") {
      const [ri = -1, li = -1] = id.split(":").map(Number), rm = d.rooms[ri], l = rm?.lanterns[li];
      if (!rm || !l || l.lit || rm.done) return;
      l.lit = true; this.sfx.play("discover"); this.burst(l.x * TS + 8, l.y * TS + 4, 12, "#ffb02b", 120, 0.5, 2, -60);
      if (!rm.lanterns.some((q) => q !== l && q.lit)) { d.puzzleT = 6; this.say("The flame catches. Quickly, the others!"); }
      if (rm.lanterns.every((q) => q.lit)) { d.puzzleT = 0; this.say("The lanterns burn together. A door grinds open."); this.roomDone(ri); }
      return;
    }
    const ri = Number(id), rm = d.rooms[ri], ch = rm?.chest;
    if (!rm || !ch || ch.open) return;
    if (!rm.done) { this.say("The chest is sealed while its guardians stand."); return; }
    ch.open = true; this.sfx.play("discover"); this.keepInside(d);
    const got = chestLoot(d.b, rm.kind, this.r);
    for (const [it, n] of got) this.give(it, n);
    this.burst(ch.x * TS + 8, ch.y * TS, 30, "#ffd23c", 200, 0.7, 3, -60);
    this.say(`Found: ${got.map(([it, n]) => `${n} ${ITEM_NAME[it]}`).join(", ")}.`);
  }
  breachSnap(): BreachSnap | null {
    const d = this.dungeon;
    if (!d) return null;
    const main = d.rooms.filter((r) => r.kind !== "hidden"), ri = this.roomAt(Math.floor((this.p.x + 6) / TS)), rm = d.rooms[ri];
    return { stars: d.b.stars ?? 0, diff: d.b.stars ? DIFFICULTY_NAME[d.b.stars] : "", name: d.b.name ?? d.info.name, room: Math.max(1, ri + 1), rooms: main.length, here: rm ? ROOM_NAME[rm.kind] : "", mods: d.mods.map((m) => MODS[m].name), foes: this.enemies.filter((e) => e.room === ri && e.hp > 0).length,
      puzzle: d.puzzleT, done: d.done, secret: d.rooms.some((r) => r.secret?.open) };
  }
  /** Over a Corrupted Shrine: its difficulty in stars (one Medium, two Hard, three Nightmare), and its name up close. */
  private drawShrineMark(b: Breach, now: number, near: boolean) {
    const c = this.ctx, n = b.stars ?? 1, cx = b.x * TS + 8, cy = b.y * TS - 14 + Math.sin(now * 2) * 1.5;
    const col = n === 3 ? "#ff4a5a" : n === 2 ? "#ffb02b" : "#ffe680";
    const star = (x: number, y: number) => { // a five-point pixel star
      c.fillStyle = "#2a0a10"; c.fillRect(x - 4, y - 1, 9, 3); c.fillRect(x - 1, y - 4, 3, 9);
      c.fillStyle = col; c.fillRect(x, y - 3, 1, 7); c.fillRect(x - 3, y, 7, 1); c.fillRect(x - 1, y - 1, 3, 3); c.fillRect(x - 2, y + 2, 1, 1); c.fillRect(x + 2, y + 2, 1, 1);
      c.fillStyle = "#ffffff"; c.fillRect(x, y - 1, 1, 1);
    };
    for (let i = 0; i < n; i++) star(Math.round(cx + (i - (n - 1) / 2) * 11), Math.round(cy));
    if (near) {
      c.font = "bold 8px ui-monospace, monospace"; c.textAlign = "center"; c.textBaseline = "bottom";
      const label = `${b.name ?? ""} · ${DIFFICULTY_NAME[n]}`;
      c.fillStyle = "rgba(0,0,0,0.6)"; const w = c.measureText(label).width; c.fillRect(Math.round(cx - w / 2 - 3), Math.round(cy - 17), Math.round(w + 6), 11);
      c.fillStyle = col; c.fillText(label, Math.round(cx), Math.round(cy - 7));
    }
  }
  /** A cleared shrine collapsing: its wound pulls shut into a point, a column of light, then nothing. */
  private drawVanish(v: { x: number; y: number; t: number; col: string }, now: number) {
    const c = this.ctx, k = v.t / 2.4, cx = v.x * TS + 8, cy = v.y * TS + 14;
    const shut = Math.max(0, 1 - k * 1.6);
    if (shut > 0) { c.save(); c.translate(cx, cy); c.scale(shut, shut * (1 + k)); c.translate(-cx, -cy); this.drawBreach(v.x, v.y, v.col, Math.min(1, shut + 0.2), now); c.restore(); }
    const beam = k < 0.6 ? k / 0.6 : Math.max(0, 1 - (k - 0.6) / 0.4);
    c.globalCompositeOperation = "lighter";
    c.fillStyle = v.col; c.globalAlpha = 0.35 * beam; c.fillRect(Math.round(cx - 6 * beam), cy - 240, Math.round(12 * beam) + 1, 260);
    c.fillStyle = "#ffffff"; c.globalAlpha = 0.6 * beam; c.fillRect(Math.round(cx - 2 * beam), cy - 240, Math.round(4 * beam) + 1, 260);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + now, r = 6 + k * 60; c.globalAlpha = 0.7 * (1 - k); c.fillStyle = i % 2 ? v.col : "#ffffff"; c.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.6), 2, 2); }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  /** A breach mouth: a ring of light around a dark wound, swirling. */
  private drawBreach(tx: number, ty: number, col: string, a: number, now: number) {
    const c = this.ctx, cx = tx * TS + 8, cy = ty * TS + 14;
    c.globalAlpha = a;
    c.fillStyle = "#05030a";
    for (let y = -18; y <= 18; y += 2) { const hw = Math.round(Math.sqrt(1 - (y / 19) ** 2) * 9); c.fillRect(cx - hw, cy + y, hw * 2, 2); }
    for (let i = 0; i < 28; i++) {
      const an = (i / 28) * Math.PI * 2 + now * 1.6, wob = Math.sin(now * 4 + i) * 1.5;
      c.fillStyle = i % 3 ? col : "#ffffff";
      c.fillRect(Math.round(cx + Math.cos(an) * (11 + wob)) - 1, Math.round(cy + Math.sin(an) * (20 + wob)) - 1, 2, 2);
    }
    for (let i = 0; i < 4; i++) { const an = now * 2.5 + i * 1.57, r = 4 + ((now * 6 + i * 3) % 7); c.fillStyle = col; c.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r * 1.8), 1, 1); }
    c.globalAlpha = 1;
  }
  /** The breach's own backdrop: its colours, far pillars and arches, drifting motes. */
  private drawBreachSky(vw: number, vh: number, now: number, cx: number) {
    const d = this.dungeon, c = this.ctx;
    if (!d) return;
    const g = c.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, d.info.back[0]); g.addColorStop(1, d.info.back[1]);
    c.fillStyle = g; c.fillRect(0, 0, vw, vh);
    const par = cx * 0.3;
    c.fillStyle = "rgba(255,255,255,0.04)";
    for (let i = Math.floor(par / 90) - 1; i * 90 - par < vw + 90; i++) { const x = i * 90 - par; c.fillRect(x, vh * 0.15, 14, vh); c.fillRect(x - 6, vh * 0.15, 26, 6); }
    c.fillStyle = d.info.mote;
    for (let i = 0; i < 26; i++) { const x = (((i * 137 - cx * 0.5 + now * 8) % vw) + vw) % vw, y = (((i * 89 - now * (10 + (i % 5) * 4)) % vh) + vh) % vh; c.globalAlpha = 0.25 + (i % 4) * 0.1; c.fillRect(Math.round(x), Math.round(y), 2, 2); }
    c.globalAlpha = 1;
  }
  /** Lanterns, chests and the way out of the breach. */
  private drawDungeonBits(now: number, lights: number[][]) {
    const d = this.dungeon, c = this.ctx;
    if (!d) return;
    for (const rm of d.rooms) {
      for (const l of rm.lanterns) {
        const x = l.x * TS, y = l.y * TS;
        c.fillStyle = "#2a2018"; c.fillRect(x + 7, y + 6, 2, 10);
        c.fillStyle = "#4a3a28"; c.fillRect(x + 3, y - 2, 10, 9); c.fillStyle = l.lit ? "#ffd27a" : "#1a140e"; c.fillRect(x + 5, y, 6, 5);
        if (l.lit) { c.fillStyle = "#ff9a3a"; c.fillRect(x + 7, y - 4 - Math.round(Math.sin(now * 9 + l.x) * 1.5), 2, 3); lights.push([l.x + 0.5, l.y, 6, 0.9]); }
      }
      const ch = rm.chest;
      if (ch && (rm.kind !== "hidden" || d.rooms.some((r) => r.secret?.open))) {
        const x = ch.x * TS, y = ch.y * TS + 4;
        c.fillStyle = "#000"; c.fillRect(x - 1, y - 1, 18, 14);
        c.fillStyle = rm.kind === "heart" ? "#c9a23a" : "#7a4a2a"; c.fillRect(x, y + (ch.open ? 4 : 0), 16, ch.open ? 8 : 12);
        c.fillStyle = "#e8d6a0"; c.fillRect(x, y + (ch.open ? 4 : 4), 16, 2);
        if (ch.open) { c.fillStyle = "#3a2414"; c.fillRect(x, y - 3, 16, 4); }
        else { c.fillStyle = rm.done ? "#ffd23c" : "#666"; c.fillRect(x + 7, y + 5, 2, 3); }
        if (!ch.open && rm.done) lights.push([ch.x + 0.5, ch.y, 4, 0.6]);
      }
    }
    const ex = this.breachExit();
    if (d.done && ex) { this.drawBreach(Math.floor(ex[0] / TS), Math.floor(ex[1] / TS) - 0, "#ffffff", 1, now); lights.push([ex[0] / TS, ex[1] / TS, 6, 0.9]); }
    this.drawBreach(d.startX - 1, (d.rooms[0]?.floor ?? 200) - 3, d.info.mote, 0.5, now); // the way you came in
  }

  // ---------- spiritual sensing ----------
  /** Sensing: on for this many seconds more. */
  senseT = 0;
  senseRange() { return 260 * this.st.spirit; }
  /** [U] Feel for spiritual pressure: foes (through walls), hidden breaches and chambers, treasure, people. Each race
   *  feels it its own way; a stronger Spiritual Pressure reaches further and sees through an ancient one's hiding. */
  sense(): boolean {
    if (this.senseT > 0 || this.deadT > 0) return false;
    if ((this.cds["sense"] ?? 0) > 0) { this.say("Your senses are still settling."); return false; }
    const cost = Math.round(15 * this.costMod());
    if (this.hollow <= 0 && this.p.rei < cost) { this.say("Not enough reiatsu to sense."); return false; }
    if (this.hollow <= 0) this.p.rei -= cost;
    this.senseT = 3 + Math.min(4, Math.max(0, (this.st.spirit - 1) * 6)); this.cds["sense"] = 10;
    if (this.realm === "living" && !this.pocket) { // the nearest Corrupted Shrine, felt from afar
      const px = (this.p.x + 6) / TS; let best: { x: number; name: string; stars: number } | null = null;
      for (let i = 0; i < SHRINE_COUNT; i++) { const sp = shrineSpot(this.seed, i, this.shrineGens[i] ?? 0); if (!best || Math.abs(sp.x - px) < Math.abs(best.x - px)) best = sp; }
      if (best && Math.abs(best.x - px) > 30) this.say(`You feel a corrupted shrine ${Math.abs(best.x - px) > 1500 ? "far" : Math.abs(best.x - px) > 400 ? "some way" : "not far"} to the ${best.x > px ? "east" : "west"} (${"★".repeat(best.stars)}).`);
    }
    const p = this.p, range = this.senseRange();
    this.burst(p.x + 6, p.y + 14, 30, this.char.races.includes("hollow") ? "#ff3a5a" : this.char.races.includes("quincy") ? "#8fd8ff" : "#e8f0ff", 360, 0.5, 2, 0);
    this.sfx.play("discover");
    for (const b of this.breachesNear(Math.floor((p.x + 6) / TS), Math.ceil(range / TS) + 2)) {
      if (!b.hidden || this.prog.breaches.found.includes(b.id) || Math.hypot(b.x * TS - p.x, b.y * TS - p.y) > range) continue;
      this.prog.breaches.found.push(b.id); this.banner("Hidden breach sensed", BREACH[b.kind].name);
    }
    const d = this.dungeon;
    if (d) {
      const ri = this.roomAt(Math.floor((p.x + 6) / TS)), rm = d.rooms[ri], sc = rm?.secret;
      if (sc && !sc.open) {
        sc.open = true;
        for (let x = sc.x0; x < sc.x1; x++) { d.tiles[(sc.y - 1) * d.w + x] = AIR; this.pocketTop(x); }
        this.burst((sc.x0 + 2) * TS, (sc.y - 1) * TS, 20, d.info.mote, 160, 0.6, 2, 0);
        this.banner(ROOM_NAME.hidden, "Your senses find a hollow above");
      }
    }
    return true;
  }
  /** An ancient elite hides its pressure: unseen unless sensed by someone strong enough, or very close. */
  concealed(e: Enemy) {
    if (e.el !== "ancient") return false;
    const close = Math.hypot(e.x - this.p.x, e.y - this.p.y) < 70;
    return !close && !(this.senseT > 0 && this.st.spirit >= 1.2) && e.hurt <= 0;
  }
  private drawSense(now: number, cx: number, cy: number, vw: number, vh: number) {
    const c = this.ctx, p = this.p, range = this.senseRange(), races = this.char.races, px = p.x + 6, py = p.y + 14;
    const a = Math.min(1, this.senseT * 2), t0 = (now * 0.001) % 1;
    c.globalAlpha = 0.25 * a; c.strokeStyle = races.includes("hollow") ? "#ff3a5a" : races.includes("quincy") ? "#8fd8ff" : "#e8f0ff"; c.lineWidth = 1;
    c.beginPath(); c.arc(px, py, range * t0, 0, Math.PI * 2); c.stroke();
    const mark = (x: number, y: number, col: string, label = "", r = 6) => {
      const inView = x > cx + 8 && x < cx + vw - 8 && y > cy + 8 && y < cy + vh - 8;
      c.globalAlpha = a;
      if (inView) { c.strokeStyle = col; c.lineWidth = 1; c.strokeRect(Math.round(x - r), Math.round(y - r), r * 2, r * 2); if (label) { c.font = "8px 'Pixel Digits', 'Pixelify Sans', monospace"; c.textAlign = "center"; c.fillStyle = col; c.fillText(label, x, y - r - 3); } return; }
      const ex = Math.max(cx + 12, Math.min(cx + vw - 12, x)), ey = Math.max(cy + 12, Math.min(cy + vh - 12, y)), an = Math.atan2(y - ey, x - ex);
      c.fillStyle = col; c.save(); c.translate(ex, ey); c.rotate(an); c.beginPath(); c.moveTo(7, 0); c.lineTo(-4, -4); c.lineTo(-4, 4); c.closePath(); c.fill(); c.restore();
    };
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      if (Math.hypot(ex - px, ey - py) > range * (isBoss(e) ? 2.5 : 1)) continue;
      if (e.el === "ancient" && this.st.spirit < 1.2 && !isBoss(e)) continue; // it hides from the weak
      const col = isBoss(e) ? "#ffd23c" : e.el ? ELITE_COLOR[e.el] : "#ff4a5a";
      if (races.includes("reaper")) { c.globalAlpha = 0.45 * a; c.fillStyle = "#e8f0ff"; c.fillRect(e.x, e.y, e.w, e.h); } // a Shinigami sees their shapes
      if (races.includes("hollow")) { c.globalAlpha = 0.35 * a; c.strokeStyle = e.hp < e.max / 2 ? "#ff1d3d" : "#a43cff"; c.setLineDash([3, 4]); c.lineDashOffset = -now * 0.02; c.beginPath(); c.moveTo(px, py); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]); } // a Hollow smells the trail
      mark(ex, ey, col, races.includes("reaper") && isBoss(e) ? "!!" : e.hp < e.max / 2 && races.includes("hollow") ? "prey" : "", Math.max(6, Math.min(16, e.w / 2 + 2)));
    }
    for (const n of this.npcs) if (Math.hypot(n.x - px, n.y - py) < range) mark(n.x + 6, n.y + 14, "#7dffa0");
    for (const b of this.breachesNear(Math.floor(px / TS), Math.ceil(range / TS) + 2)) if (Math.hypot(b.x * TS - px, b.y * TS - py) < range * 1.5) mark(b.x * TS + 8, b.y * TS + 14, BREACH[b.kind].mote, "breach", 10);
    // the reishi in things: a Quincy feels treasure and ore from further away; others only what is close
    const tr = Math.ceil((races.includes("quincy") ? range * 1.4 : range * 0.6) / TS), tx0 = Math.floor(px / TS), ty0 = Math.floor(py / TS);
    for (let y = ty0 - tr; y <= ty0 + tr; y++) for (let x = tx0 - tr; x <= tx0 + tr; x++) {
      const t = this.get(x, y);
      if (isChest(t) || t === TABLET || t === RELIC) mark(x * TS + 8, y * TS + 8, t === TABLET ? "#d9cfb0" : "#ffd23c", "", 7);
      else if (races.includes("quincy") && (t === SHARD || t === CRYSTAL || t === HEART || t === MOON)) { c.globalAlpha = 0.6 * a; c.strokeStyle = "#8fd8ff"; c.strokeRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4); }
    }
    if (this.dungeon) for (const rm of this.dungeon.rooms) if (rm.secret && !rm.secret.open) mark((rm.secret.x0 + 2) * TS, (rm.secret.y - 2) * TS, this.dungeon.info.mote, "?", 8);
    c.globalAlpha = 1;
  }

  // ---------- elite foes ----------
  /** How often a wandering foe is an elite (tests set it). */
  eliteChance = ELITE_CHANCE;
  /** Make a foe an elite of a variant: stronger, its own way of fighting, its own look. Never a boss. */
  makeElite(e: Enemy, el: EliteId) {
    if (isBoss(e) || e.kind === "rift" || e.kind === "spirit" || e.el) return;
    e.el = el; e.elT = 1.5 + this.r() * 2;
    e.hp = e.max = Math.round(e.max * ELITE_HP[el]);
    delete e.postMax; this.initFoe(e);
    if (el === "armoured") { e.arm = e.armMax = Math.max(e.armMax ?? 0, 10); }
    else if (el === "ancient") { e.arm = e.armMax = Math.max(e.armMax ?? 0, 6); e.w = Math.round(e.w * 1.15); }
    else if (el === "hunter") { e.aggro = true; e.lost = 99; }
  }
  /** What an elite does besides its kind's own fighting. */
  private eliteTick(e: Enemy, dx: number, dy: number, l: number, dt: number) {
    e.elT = (e.elT ?? 2) - dt;
    if (e.el === "corrupted") { // a poisoned air around it
      for (const t of this.everyone()) if (Math.hypot(t.x + 6 - (e.x + e.w / 2), t.y + 14 - (e.y + e.h / 2)) < 64) { this.strike(t, 5 * dt, e.x + e.w / 2, true, { e }); if (t === this.p) this.p.rei = Math.max(0, this.p.rei - 6 * dt); }
      if (Math.random() < dt * 10) this.parts.push({ x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, vx: (Math.random() - 0.5) * 30, vy: -30, life: 0.6, color: "#a43cff", s: 2, g: 0 });
    }
    if (e.el === "elite" && e.aggro && e.elT <= 0 && l < 420) { // its power, in a spread
      e.elT = 3;
      const an = Math.atan2(dy, dx);
      for (const o of [-0.25, 0, 0.25]) this.shoot({ x: e.x + e.w / 2, y: e.y + e.h / 3, vx: Math.cos(an + o) * 380, vy: Math.sin(an + o) * 380, life: 1.4, dmg: 12, friendly: false, color: "#ffd23c", r: 5, pierce: false });
    }
    if (e.el === "ancient" && e.aggro && e.elT <= 0 && l < 300) { // a heavy wave of old pressure
      e.elT = 4.5;
      this.shoot({ x: e.x + e.w / 2, y: e.y + e.h / 2, vx: Math.sign(dx || 1) * 300, vy: 0, life: 1.4, dmg: 20, friendly: false, color: "#e8e4dc", r: 11, pierce: true, shape: "wave" });
    }
  }
  /** Corrupted foes (and every foe in an unstable breach) burst when they fall. */
  private deathBurst(e: Enemy) {
    const x = e.x + e.w / 2, y = e.y + e.h / 2, col = e.el === "corrupted" ? "#a43cff" : this.dungeon?.info.mote ?? "#ff6a5a";
    for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI * 2; this.shoot({ x, y, vx: Math.cos(an) * 230, vy: Math.sin(an) * 230, life: 0.8, dmg: 9, friendly: false, color: col, r: 4, pierce: false, shape: "orb" }); }
    this.burst(x, y, 20, col, 220, 0.5, 3, 0);
  }
  /** An elite's aura and name. */
  private drawElite(e: Enemy, now: number) {
    const c = this.ctx, el = e.el;
    if (!el) return;
    const col = ELITE_COLOR[el], cx = e.x + e.w / 2, pulse = 0.35 + Math.sin(now * 0.006 + e.x) * 0.15;
    c.globalAlpha = pulse; c.fillStyle = col;
    for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2 + now * 0.003; c.fillRect(Math.round(cx + Math.cos(an) * (e.w / 2 + 5)) - 1, Math.round(e.y + e.h / 2 + Math.sin(an) * (e.h / 2 + 4)) - 1, 2, 2); }
    if (el === "swift" && Math.abs(e.vx) > 60) { c.globalAlpha = 0.25; c.fillRect(e.x - Math.sign(e.vx) * 8, e.y + 4, e.w, e.h - 8); }
    c.globalAlpha = 1;
    c.font = "bold 8px 'Pixel Digits', 'Pixelify Sans', monospace"; c.textAlign = "center"; c.lineWidth = 2; c.strokeStyle = "#000"; c.fillStyle = col;
    const tag = `${ELITE_NAME[el]}${e.room !== undefined && this.dungeon?.rooms[e.room]?.kind === "heart" ? " · Heart" : ""}`;
    c.strokeText(tag, cx, e.y - 11); c.fillText(tag, cx, e.y - 11);
  }

  // ---------- breach finds ----------
  /** A Mastery Ember: movement mastery and the most used ability's mastery grow at once. */
  useEmber() {
    if (this.inv.ember <= 0) return;
    this.inv.ember--;
    this.moveXp(40);
    const top = Object.entries(this.prog.abil).sort((a, b) => b[1] - a[1])[0];
    if (top) this.prog.abil[top[0]] = top[1] + 40;
    this.text(this.p.x + 6, this.p.y - 8, "mastery +40", "#ff9a3a"); this.burst(this.p.x + 6, this.p.y + 14, 16, "#ff9a3a", 140, 0.6, 3, -80);
  }
  /** An Ancient Inscription: read what the breach remembered. Each new one adds to your knowledge. */
  readInscription() {
    if (this.inv.inscription <= 0) return;
    this.inv.inscription--;
    const read = this.prog.know.tablets, unread = INSCRIPTIONS.map((_, i) => i).filter((i) => !read.includes(`insc:${i}`));
    const i = unread.length ? unread[Math.floor(this.r() * unread.length)]! : Math.floor(this.r() * INSCRIPTIONS.length);
    if (unread.length) { read.push(`insc:${i}`); this.addXp(20); this.checkKnowledge(); }
    this.banner(unread.length ? "Inscription deciphered" : "A familiar inscription", INSCRIPTIONS[i] ?? "");
    this.say(`"${INSCRIPTIONS[i] ?? ""}"`); this.sfx.play("discover");
  }

  /** The Inner World's sky: its own colours and far shapes, drifting motes. Drawn over the world's backdrop. */
  private drawInnerSky(vw: number, vh: number, now: number, cx: number) {
    const inn = this.inner, c = this.ctx;
    if (!inn) return;
    const th = inn.theme, g = c.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, vw, vh);
    const r = rng(hashOf(th.id)), par = cx * 0.25, base = vh * 0.78;
    c.fillStyle = th.far;
    if (th.deco === "dunes" || th.deco === "snowfield" || th.deco === "garden") { // a moon over pale hills
      c.globalAlpha = 0.9; c.beginPath(); c.arc(vw * 0.72, vh * 0.22, 34, 0, Math.PI * 2); c.fillStyle = th.deco === "dunes" ? "#f1efe4" : "#ffffff"; c.fill(); if (th.deco === "dunes") { c.fillStyle = th.sky[0]; c.beginPath(); c.arc(vw * 0.72 + 12, vh * 0.22 - 6, 30, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1; c.fillStyle = th.far;
      for (let x = -40; x < vw + 40; x += 6) { const hh = 40 + Math.sin((x + par) * 0.008) * 26 + Math.sin((x + par) * 0.021) * 10; c.fillRect(x, base - hh, 6, hh + vh); }
    } else if (th.deco === "islands") { // islands drifting in the sky, clouds below
      for (let i = 0; i < 7; i++) { const x = ((r() * vw * 1.6 - par * (0.5 + i * 0.1)) % (vw + 200) + vw + 200) % (vw + 200) - 100, y = vh * (0.2 + r() * 0.45) + Math.sin(now * 0.5 + i) * 6, w2 = 50 + r() * 70; c.fillStyle = "#6a8a5a"; c.fillRect(x - w2 / 2, y, w2, 8); c.fillStyle = "#8a6a4a"; c.beginPath(); c.moveTo(x - w2 / 2, y + 8); c.lineTo(x + w2 / 2, y + 8); c.lineTo(x, y + 8 + w2 * 0.5); c.fill(); }
      c.fillStyle = "rgba(255,255,255,0.85)"; for (let x = -60; x < vw + 60; x += 40) c.beginPath(), c.arc(x + ((now * 6) % 40), vh * 0.92 + Math.sin(x) * 6, 34, 0, Math.PI * 2), c.fill();
    } else if (th.deco === "city" || th.deco === "cathedral") { // towers (lit windows), or arches of light
      for (let x = -80; x < vw + 80; ) { const w2 = 26 + r() * 40, hh = 80 + r() * 160, sx = ((x - par) % (vw + 160) + vw + 160) % (vw + 160) - 80; c.fillStyle = th.far; c.globalAlpha = th.deco === "cathedral" ? 0.35 : 1;
        if (th.deco === "cathedral") { c.fillRect(sx, base - hh, w2 * 0.3, hh); c.fillRect(sx + w2 * 0.7, base - hh, w2 * 0.3, hh); c.beginPath(); c.arc(sx + w2 / 2, base - hh, w2 / 2, Math.PI, 0); c.fill(); }
        else { c.fillRect(sx, base - hh, w2, hh + vh); c.fillStyle = th.mote; for (let wy = base - hh + 8; wy < base - 6; wy += 12) for (let wx = sx + 4; wx < sx + w2 - 4; wx += 8) if (r() < 0.25) c.fillRect(wx, wy, 3, 4); }
        c.globalAlpha = 1; x += w2 + 6 + r() * 20; }
      if (th.hazard === "tide") { c.fillStyle = "rgba(20,80,140,0.55)"; c.fillRect(0, base - 30 + Math.sin(now) * 4, vw, vh); }
    } else if (th.deco === "spires") { // black spires under a storm, lightning now and then
      for (let i = 0; i < 9; i++) { const x = ((r() * vw * 1.4 - par) % (vw + 100) + vw + 100) % (vw + 100) - 50, hh = 120 + r() * 160; c.beginPath(); c.moveTo(x - 18, base); c.lineTo(x, base - hh); c.lineTo(x + 18, base); c.fill(); }
      if (Math.sin(now * 1.7) > 0.985) { c.fillStyle = "rgba(255,240,160,0.35)"; c.fillRect(0, 0, vw, vh); }
    } else if (th.deco === "swamp") { // dead trees in a low fog
      for (let i = 0; i < 8; i++) { const x = ((r() * vw * 1.4 - par) % (vw + 100) + vw + 100) % (vw + 100) - 50, hh = 60 + r() * 90; c.fillRect(x - 3, base - hh, 6, hh + 40); c.fillRect(x - 18, base - hh * 0.7, 18, 3); c.fillRect(x, base - hh * 0.85, 16, 3); }
      c.fillStyle = "rgba(120,60,140,0.25)"; c.fillRect(0, base - 30, vw, vh);
    } else { // ruins and battlefields: broken pillars, swords standing in the ground
      for (let i = 0; i < 10; i++) { const x = ((r() * vw * 1.5 - par) % (vw + 120) + vw + 120) % (vw + 120) - 60, hh = 40 + r() * 120; if (th.deco === "battlefield" && i % 2) { c.fillRect(x - 1, base - hh * 0.5, 3, hh * 0.5); c.fillRect(x - 6, base - hh * 0.38, 13, 2); } else { c.fillRect(x - 10, base - hh, 20, hh + 40); c.fillRect(x - 14, base - hh, 28, 6); } }
    }
    // motes drifting through the air
    for (let i = 0; i < 40; i++) {
      const a = hashOf(th.id + i), mx = ((a % 1000) / 1000 * vw + now * (8 + (a % 13)) * (th.hazard === "frost" ? 0.4 : 1)) % vw, my = (((a >> 10) % 1000) / 1000 * vh + now * (th.hazard === "embers" ? -18 : th.hazard === "frost" ? 22 : 4)) % vh;
      c.globalAlpha = 0.55 + 0.4 * Math.sin(now * 2 + i); c.fillStyle = th.mote; c.fillRect(mx, (my + vh) % vh, 2, 2);
    }
    c.globalAlpha = 1;
  }
  /** Falling strikes (a boss's Ceros, a trial's hazards): a ring on the ground while the warning lasts, then the column. */
  drawHazards(now: number) {
    const c = this.ctx;
    for (const h of this.hazards) {
      const col = h.c ?? "#b45cff", w = h.w ?? 40;
      c.save();
      if (h.warn > 0) {
        const k = clamp01(1 - h.warn / 1.1), pulse = 1 + Math.sin(now * 18) * 0.06;
        c.globalAlpha = 0.35 + 0.5 * k; c.strokeStyle = col; c.lineWidth = 2;
        c.beginPath(); c.ellipse(h.x, h.gy, (w / 2) * pulse, 5 * pulse, 0, 0, Math.PI * 2); c.stroke();
        c.globalAlpha = 0.2 + 0.3 * k; c.fillStyle = col; c.beginPath(); c.ellipse(h.x, h.gy, (w / 2) * k, 4 * k, 0, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 0.25 * k; c.fillRect(h.x - 1, h.gy - 220, 2, 220); // a thin line of light marks where it will fall
      } else {
        const k = clamp01(h.fire / 0.3);
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.65 * k; c.fillStyle = col; c.fillRect(h.x - w / 2, h.gy - 600, w, 600);
        c.globalAlpha = 0.9 * k; c.fillStyle = "#ffffff"; c.fillRect(h.x - w * 0.14, h.gy - 600, w * 0.28, 600);
        c.globalAlpha = 0.7 * k; c.fillStyle = col; c.beginPath(); c.ellipse(h.x, h.gy, w * 0.8, 8, 0, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
  }
  /** The spirit: drawn on the same base model as everyone, with its own look, an aura of its power and its weapon. */
  drawSpirit(e: Enemy, now: number) {
    const inn = this.inner;
    if (!inn || typeof document === "undefined") return;
    const c = this.ctx, col = ELEMENT_COLOR[inn.power.element], bx = Math.round(e.x + e.w / 2), by = Math.round(e.y), f = e.face || 1;
    c.save(); c.globalAlpha = 0.22 + 0.08 * Math.sin(now * 5); c.fillStyle = col; c.beginPath(); c.ellipse(bx, by + 15, 15 + inn.def.tier * 3, 21 + inn.def.tier * 3, 0, 0, Math.PI * 2); c.fill(); c.restore();
    const mode = e.state === 1 || e.state === 2 ? "attack" as const : Math.abs(e.vx) > 30 ? "run" as const : "idle" as const;
    c.save(); if (e.hurt > 0) c.filter = "brightness(2.2)";
    this.drawBody(inn.look, { arm: true }, this.framed({ mode, phase: e.state === 1 ? 0.25 : e.state === 2 ? 0.85 : 0, t: now + e.t }), bx, by, f);
    c.restore();
    const hx = bx + f * 6, hy = by + 16;
    c.save(); c.translate(hx, hy); c.scale(f, 1);
    if (inn.race === "reaper") { const sw = e.state === 2 ? 0.6 : e.state === 1 ? -1.4 : -0.5; c.rotate(sw); c.fillStyle = inn.def.tier >= 3 ? "#0a0a0e" : "#d8dce6"; c.fillRect(0, -1, 20 + inn.def.tier * 3, 2); c.fillStyle = inn.def.tier >= 2 ? col : "#c8a040"; c.fillRect(-1, -2.5, 3, 5); }
    else if (inn.race === "quincy") this.drawBow("kojaku", e.state === 0 && (e.tick ?? 9) < 0.6 ? 0.8 : -1, now);
    else { c.strokeStyle = "#f4f2ee"; c.lineWidth = 1.2; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(0, i * 2); c.lineTo(7, i * 3 - 2); c.stroke(); } }
    c.restore();
    if (inn.def.mastery && (e.brk ?? 0) <= 0) { c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(now * 6); c.strokeStyle = "#ffffff"; c.lineWidth = 1; c.beginPath(); c.ellipse(bx, by + 14, 13, 19, 0, 0, Math.PI * 2); c.stroke(); c.restore(); } // its guard: only a broken posture opens it
  }
  /** Awaken a form (its trial is passed). */
  awardForm(f: FormDef) {
    {
      this.prog.trials[f.id] = { step: STEP.duel, tries: this.prog.trials[f.id]?.tries ?? 0, done: true };
      if (this.unlocked.has(f.id)) return;
      this.unlocked.add(f.id);
      const extra: AbilityId | undefined = f.id === "segunda" ? "lanza" : f.id === "voll" ? "regen" : f.id === "schrift" ? "sstrike" : undefined;
      if (extra) this.unlocked.add(extra);
      const pw = this.power(f.race);
      this.banner(`${f.name} awakened`, pw ? `${pw.name}${f.id === "schrift" && pw.second ? ` · "${pw.second}"` : ""}` : RACE_NAME[f.race]);
      this.say(f.blurb); this.flash = 0.5; this.shake = 10; this.morph = { t: 1.4, race: f.race }; this.sfx.play("big");
    }
  }
  /** [R] Release or seal the strongest transformation of the race whose weapon is in hand. */
  transform() {
    if ((this.cds["form"] ?? 0) > 0) return;
    const p = this.p, cx = p.x + 6, cy = p.y + 12;
    if (this.bankai) { this.bankai = false; this.cds["form"] = 3; this.say(`${formById(this.formId)?.name ?? "Bankai"} sealed.`); return; }
    const first = this.heldRace(), pick = (r: Race) => [...FORMS].reverse().find((q) => q.toggle && q.race === r && this.unlocked.has(q.id));
    let f: FormDef | undefined = pick(first);
    for (const r of this.char.races) f ??= pick(r);
    if (!f) { const next = FORMS.find((q) => q.toggle && this.char.races.includes(q.race) && !this.unlocked.has(q.id)); this.say(next ? `${next.name} awakens at level ${next.level}. You are level ${this.rpg.level}.` : "Nothing answers."); this.cds["form"] = 1; return; }
    if (p.rei < 30) { this.say("Not enough reiatsu."); return; }
    p.rei -= 30; this.bankai = true; this.formId = f.id; this.cds["form"] = 1;
    const pw = this.power(f.race), col = ELEMENT_COLOR[pw?.element ?? this.z.element];
    this.say(f.race === "reaper" ? `${f.name.toUpperCase()}! ${pw?.name ?? "Your blade"} unleashed!` : f.race === "hollow" ? `${f.id === "segunda" ? "Resurrección: Segunda Etapa" : `${pw?.name ?? "Return"}. Resurrección`}!` : `Quincy: Vollständig! ${pw?.name ?? ""}`);
    this.morph = { t: 1.4, race: f.race }; this.shake = 14; this.flash = 0.5; this.hitstop = 0.25; this.sfx.play("big");
    // each race changes in its own way: a pillar of the blade's element, a closing storm of black and red, or rising light and feathers
    if (f.race === "reaper") this.burst(cx, cy, 80, col, 420, 0.9, 4, 0);
    else if (f.race === "hollow") for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 60; this.parts.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, vx: -Math.cos(a) * d * 2, vy: -Math.sin(a) * d * 2, life: 0.5, color: i % 3 ? "#0a0006" : "#ff2347", s: 4, g: 0 }); }
    else for (let i = 0; i < 60; i++) this.parts.push({ x: cx + (Math.random() - 0.5) * 70, y: cy + 16, vx: (Math.random() - 0.5) * 30, vy: -120 - Math.random() * 260, life: 1, color: i % 4 ? "#bfe9ff" : "#ffffff", s: 3, g: -40 });
    for (const e of this.enemies) if (!isBoss(e) && Math.hypot(e.x - p.x, e.y - p.y) < 160) { e.vx = Math.sign(e.x - p.x || 1) * 500; e.vy = -250; }
  }
  /** [Q] and [F]: each race has its own power on these keys. The race whose weapon is in hand goes first. */
  cast(k: "q" | "f") {
    this.castT = 0.35;
    const map: Record<Race, AbilityId> = k === "q" ? { reaper: "wave", hollow: "cero", quincy: "regen" } : { reaper: "final", hollow: "lanza", quincy: "sstrike" };
    const first = this.heldRace();
    for (const r of [first, ...this.char.races.filter((q) => q !== first)]) if (this.unlocked.has(map[r])) { this.useAbility(map[r]); return; }
  }
  /** A quick dash that cannot be hit, paid for with stamina. */
  /** [Ctrl] A dodge in any direction, on the ground or once in the air; brief safety while it lasts. Ending up
   *  behind a foe opens it for a counter. */
  dodge() {
    const p = this.p, k = this.keys;
    if (this.paused || (this.cds["dodge"] ?? 0) > 0 || p.stam < 25 || p.dash > 0) return false;
    if (!p.ground && !this.airDodge) return false;
    const dir = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0) || p.face;
    const up = (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0);
    p.stam -= 25; p.stamT = 0.6; p.dash = 0.2; p.vx = dir * 520; p.vy = p.ground ? 0 : up * 380; this.cds["dodge"] = 0.8 * this.st.dodgeCd; this.sfx.play("jump");
    if (!p.ground) this.airDodge = false;
    this.dodgeT = 0.25; this.dashColor = "";
    this.fx({ k: "p", m: "dash", d: 0.2 });
    return true;
  }
  /** Spend attribute points as planned. All or nothing. */
  spendPoints(plan: Partial<Record<Attr, number>>) { const ok = spend(this.rpg, plan); if (ok) { this.restat(); this.sfx.play("quest"); } return ok; }
  learnSkill(id: string) {
    const why = skillBlock(this.rpg, this.char, id);
    if (why) { this.say(why); return false; }
    this.rpg.skills.push(id); this.restat(); this.say(`Learned ${skillById(id)?.name ?? "a skill"}.`); this.sfx.play("quest");
    return true;
  }
  useRespec() {
    if (this.inv.respec <= 0) return false;
    this.inv.respec--; respec(this.rpg); this.restat(); this.say("Your attribute points have been returned."); this.sfx.play("heal");
    return true;
  }
  arrowsKnown() { return [0, ...(this.unlocked.has("arrow2") ? [1] : []), ...(this.unlocked.has("arrow3") ? [2] : [])]; }
  /** [Y] Switch to the next kind of spirit arrow the player has learned. */
  cycleArrow() { const k = this.arrowsKnown(); this.arrow = k[(k.indexOf(this.arrow) + 1) % k.length] ?? 0; this.say(`Arrow: ${ARROWS[this.arrow]?.name ?? ""}.`); }
  /** Bows: hold right click to aim, hold left click to draw, release to fire. Spirit bows spend reiatsu, wooden bows spend arrows. */
  useBow(w: Weapon, _slot: Slot, dt: number, click: boolean, released: boolean) {
    const p = this.p, a = this.aim();
    p.aim = !!this.mouse.right;
    if (!p.aim) { if (click && (this.cds["hint"] ?? 0) <= 0) { this.cds["hint"] = 2; this.say("Hold right click to aim, then left click to shoot."); } p.charge = 0; return; }
    p.face = Math.sign(a.dx) || 1;
    if (this.mouse.down) {
      const was = p.charge;
      p.charge = Math.min(1, p.charge + dt * 1.1 * this.st.charge);
      if (was < 1 && p.charge >= 1) { // fully drawn: a chime and a flash of light at the arrowhead
        this.sfx.play("pick");
        const hp = this.handPos(), an = Math.atan2(a.dy, a.dx);
        this.burst(hp.x + Math.cos(an) * 14, hp.y + Math.sin(an) * 14, 10, w.rei ? "#bfeaff" : "#fff2b0", 70, 0.35, 2, 0);
      }
      return;
    }
    const charge = p.charge;
    p.charge = 0;
    if (!released || (this.cds["bow"] ?? 0) > 0) return;
    const type = ARROWS[w.rei ? this.arrow : 0] ?? ARROWS[0];
    if (w.rei) {
      const cost = w.rei * type.cost * (1 + charge) * this.st.cost * this.costMod() * (this.unlocked.has("blend") ? 0.8 : 1);
      if (p.rei < cost) { this.say("Not enough reiatsu to form an arrow."); return; }
      p.rei -= cost;
    } else if (w.ammo) {
      if (this.inv[w.ammo] <= 0) { this.say("Out of arrows."); return; }
      this.inv[w.ammo]--;
    }
    const voll = this.bankai && this.formId === "voll" && !!w.rei, n = type.n + this.st.arrows + (voll ? 2 : 0);
    const schrift = !!w.rei && this.unlocked.has("schrift"), el = this.power("quincy")?.element ?? this.z.element;
    const crit = Math.random() < this.st.crit + (this.unlocked.has("lurecharm") ? 0.08 : 0) + (this.unlocked.has("ink") ? 0.06 : 0);
    // three stages of draw: forming (light), half drawn (more damage and speed), full (the most)
    const stage = bowStage(charge);
    const dmg = w.dmg * (BOW_STAGE_DMG[stage] ?? 1) * type.dmg * this.mult() * (w.rei ? this.st.spirit : this.st.melee) * (1 + masteryLevel(this.rpg.mastery.bow) * 0.02) * (crit ? 2 : 1);
    const base = Math.atan2(a.dy, a.dx), v = w.range * (BOW_STAGE_SPEED[stage] ?? 1);
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * 0.09;
      this.shoot({ charged: charge >= 0.7, x: p.x + 6 + a.dx * 10, y: p.y + 11 + a.dy * 10, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: 1.2, dmg, color: schrift ? ELEMENT_COLOR[el] : w.rei ? "#8fd8ff" : "#e6d6a8", r: charge >= 1 ? 5 : 4, pierce: false,
        thru: type.pierce || w.perk === "pierce" || (charge >= 1 && this.st.pierce > 0), shape: "arrow", elemental: schrift, wt: "bow", grav: w.rei ? 0 : 260 });
    }
    // the release: a snap of light off the string
    const hp = this.handPos();
    this.burst(hp.x + Math.cos(base) * 6, hp.y + Math.sin(base) * 6, stage === 3 ? 12 : 5, w.rei ? "#8fd8ff" : "#e6d6a8", stage === 3 ? 160 : 90, 0.25, 2, 0);
    this.cds["bow"] = 1 / (w.speed * this.st.atkSpeed); this.sfx.play(w.rei ? "wave" : "swing");
  }

  // ---------- right click, storage chests ----------
  /** Right clicks, counted when the button goes down: a tap shorter than one frame still counts. */
  rightTaps = 0;
  /** The storage chest at or right around a block (chests are easy to miss by a pixel). */
  chestNear(tx: number, ty: number): [number, number] | null {
    if (isChest(this.get(tx, ty))) return [tx, ty];
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1]] as const) if (isChest(this.get(tx + dx, ty + dy))) return [tx + dx, ty + dy];
    return null;
  }
  rightClick() {
    if (this.dialog || this.paused) return;
    const a = this.aim(), tx = Math.floor(a.wx / TS), ty = Math.floor(a.wy / TS), p = this.p;
    if (Math.hypot(tx * TS + 8 - (p.x + 6), ty * TS + 8 - (p.y + 14)) > TS * 6.5) return;
    const t = this.get(tx, ty), c = this.chestNear(tx, ty);
    if (t === BED || t === FUTON_R) { this.useFuton(t === FUTON_R ? tx - 1 : tx, ty); return; }
    if (t === CHEST) this.breakTile(tx, ty, t);
    else if (c) this.openChest(this.tkey(c[0], c[1]));
  }
  // ---------- futons: a spawn point, and sleep through the night ----------
  /** Asleep on the futon at (x, y) (its left half). */
  sleeping: { x: number; y: number } | null = null;
  private sleepT = 0;
  useFuton(x: number, y: number) {
    const p = this.p;
    if (this.pocket || this.deadT > 0 || this.deadWait) return;
    this.spawn = { x: x * TS + 4, y: (y + 1) * TS - 28.1 }; this.bedSet = true;
    if (!this.isNight() || this.realm !== "living") { this.say("This futon is now your spawn point. You can sleep in it at night."); this.sfx.play("talk"); return; }
    if (this.enemies.some((e) => e.aggro && e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 420) || this.enemies.some(isBoss)) { this.say("You cannot sleep with Hollows nearby. (Spawn point set.)"); return; }
    this.sleeping = { x, y }; this.sleepT = 0; this.boat = false;
    p.x = x * TS + 4; p.y = (y + 1) * TS - 28.1; p.vx = p.vy = 0;
    this.say(this.party > 1 ? "You lie down. The night passes when everyone is asleep." : "You lie down and close your eyes...");
  }
  wake(why?: string) { if (!this.sleeping) return; this.sleeping = null; this.sleepT = 0; if (why) this.say(why); }
  /** Everyone in the world asleep (just this player when alone). */
  allAsleep() { return !!this.sleeping && [...this.others.values()].every((o) => o.zz); }
  /** How many others are still awake. */
  awake() { return [...this.others.values()].filter((o) => !o.zz).length; }
  private updateSleep(dt: number) {
    const k = this.keys;
    if (["a", "d", "w", " ", "s", "arrowleft", "arrowright", "arrowup"].some((q) => k.has(q))) { this.wake("You get up."); return; }
    const f = this.sleeping!;
    if (this.get(f.x, f.y) !== BED) { this.wake("Your futon is gone."); return; }
    this.p.vx = 0;
    if (!this.isNight()) { this.wake("You wake at dawn, rested."); this.p.hp = this.hpMax; return; }
    if (this.guest) return; // the host moves the night on for everyone
    this.sleepT = this.allAsleep() ? this.sleepT + dt : 0;
    if (this.sleepT >= 2) { // the night passes
      if (this.time > 0.5) this.day++;
      this.time = 0.26; this.sleepT = 0;
      if (this.invasion) { this.invasion = false; }
      this.say(`Day ${this.day} dawns.`);
      this.wake("You wake at dawn, rested."); this.p.hp = this.hpMax;
    }
  }
  /** The tile a chest key points at, in this realm. */
  tileAtKey(key: string) {
    const [realm, idx = ""] = key.split(":");
    if (realm !== this.realm) return AIR;
    if (idx.includes(",")) { const [a, b] = idx.split(",").map(Number); return Number.isInteger(a) && Number.isInteger(b) && this.endless ? this.get(a!, b!) : AIR; }
    const i = Number(idx); return Number.isInteger(i) && i >= 0 && i < WW * WH ? this.tiles[i] ?? AIR : AIR;
  }
  openChest(key: string) {
    if (this.readOnly) { this.say("Chests can be used while you are in the same realm as the host, and the host is online."); return; }
    if (this.net) { this.net.chestOpen(key); this.say("Opening the chest..."); return; } // opens when the host sends what is inside
    this.showChest(key);
  }
  /** Open the chest window (on a guest, once the host has sent what is inside). */
  showChest(key: string) {
    const size = CHEST_SIZE[this.tileAtKey(key)] ?? 20, old = this.chests[key];
    this.chests[key] = old && old.cells.length >= size ? old : chestFrom(old, size);
    this.dialog = { kind: "chest", id: key }; this.keys.clear(); // the world keeps moving while a chest or crate is open (a crate's minute keeps running too) this.mouse.down = false; this.mouse.right = false; this.sfx.play("talk");
  }
  openedChest() { const d = this.dialog; return d?.kind === "chest" ? this.chests[d.id] : undefined; }
  /** Called after a chest changes, so a shared world can pass it on. */
  onChest: ((key: string, c: Chest) => void) | null = null;
  /** Move items from the pack into the open chest. The count leaves one side before it reaches the other, so nothing is copied. */
  stash(item: Item, n: number) {
    const ch = this.openedChest(), d = this.dialog;
    n = Math.floor(n);
    if (!ch || !d || !(n > 0) || this.inv[item] < n || Game.bound(item)) return false;
    const cb = new Bag<Item>(ch.cells, stackMax);
    n = Math.min(n, cb.room(item));
    if (n <= 0) { this.say("The chest is full."); return false; }
    this.inv[item] -= n;
    if (this.net) { this.net.chestPut(d.id, item, n); this.sfx.play("pick"); return true; } // set aside: the host puts them in, or they come back
    cb.add(item, n);
    this.onChest?.(d.id, ch); this.sfx.play("pick");
    return true;
  }
  unstash(item: Item, n: number) {
    const ch = this.openedChest(), d = this.dialog, have = chestCount(ch, item);
    n = Math.min(Math.floor(n), this.bag.room(item));
    if (!ch || !d || !(n > 0) || have < n) return false;
    if (this.net) { this.net.chestTake(d.id, item, n); return true; } // the items arrive when the host hands them over
    new Bag<Item>(ch.cells, stackMax).remove(item, n);
    this.give(item, n); this.onChest?.(d.id, ch); this.sfx.play("pick");
    return true;
  }
  renameChest(name: string) { const ch = this.openedChest(), d = this.dialog; if (!ch || !d) return; ch.name = name.trim().slice(0, 24) || "Chest"; if (this.net) this.net.chestName(d.id, ch.name); else this.onChest?.(d.id, ch); }

  /** A guest's block went in (the host said yes): pay for it, and a bed becomes this player's place to wake. */
  placed(x: number, y: number, item: Item) {
    this.inv[item] = Math.max(0, this.inv[item] - 1); this.sfx.play("break");
    if (PLACE[item] === BED) this.say("Right click the futon to make it your spawn point; at night, to sleep.");
  }
  /** The player found a Soul Heart (a guest gets this from the host's answer). */
  gainHeart(px = this.p.x + 6, py = this.p.y) {
    if (this.maxHp < 200) { this.maxHp += 20; this.p.hp = Math.min(this.hpMax, this.p.hp + 20); this.say(`A Soul Heart! Max life is now ${this.maxHp}.`); this.text(px, py - 8, "+20 max life", "#ff7aa5"); }
    else this.drops.push({ x: px, y: py, vy: -100, item: "crystal", n: 3 });
    this.burst(px, py, 24, "#ff5d8f", 200, 0.7, 3, 0); this.sfx.play("heal");
  }

  // ---------- the host's side of a guest's requests: every one is checked here, and only here ----------
  /** A guest finished digging a block. */
  hostDig(x: number, y: number, t: number, who: { x: number; y: number }): HostResult {
    if (y < 0 || y >= WH - 2 || (!this.endless && (x < 0 || x >= WW))) return { ok: false, why: "Out of the world." };
    if (this.get(x, y) !== t || t === AIR || t === TABLET) return { ok: false, why: "That block has already changed." };
    if (Math.hypot(x * TS + 8 - (who.x + 6), y * TS + 8 - (who.y + 14)) > TS * 10) return { ok: false, why: "Too far away." };
    if (t === HEART) { this.set(x, y, AIR); return { ok: true, heart: true, drops: [] }; }
    const mine = this.mine, before = this.drops.length, hint = this.cds["hint"];
    this.cds["hint"] = 9; // the host should not see the guest's hints
    this.breakTile(x, y, t);
    this.mine = mine; if (hint === undefined) delete this.cds["hint"]; else this.cds["hint"] = hint;
    if (this.get(x, y) === t) { this.drops.length = before; return { ok: false, why: "Empty the chest before breaking it." }; }
    const got = this.drops.splice(before), drops: [Item, number][] = [];
    for (const d of got) { const e = drops.find((q) => q[0] === d.item); if (e) e[1] += d.n; else drops.push([d.item, d.n]); }
    return { ok: true, drops };
  }
  /** A guest wants to place a block. */
  hostPlace(x: number, y: number, item: Item, who: { x: number; y: number }): HostResult {
    const tile = PLACE[item];
    if (tile === undefined || y < 1 || y >= WH - 2 || (!this.endless && (x < 0 || x >= WW))) return { ok: false, why: "That cannot be placed." };
    if (Math.hypot(x * TS + 8 - (who.x + 6), y * TS + 8 - (who.y + 14)) > TS * 10) return { ok: false, why: "Too far away." };
    const cur = this.get(x, y), door = DOORS.has(tile), above = this.get(x, y - 1);
    if (!(cur === AIR || REPLACE.has(cur)) || (door && !(above === AIR || REPLACE.has(above)))) return { ok: false, why: "Something is already there." };
    if (tile === BED && !((this.get(x + 1, y) === AIR || REPLACE.has(this.get(x + 1, y))) && this.solid(x + 1, y + 1))) return { ok: false, why: "A futon needs two blocks of floor." };
    const near = this.supportAt(x, y);
    if (!near) return { ok: false, why: "It needs something next to it." };
    const over = (b: { x: number; y: number; w: number; h: number }) => x * TS < b.x + b.w && x * TS + TS > b.x && y * TS < b.y + b.h && y * TS + TS > b.y;
    if (SOLID.has(tile) && !door && ([this.p, ...this.others.values()].some((b) => (!("realm" in b) || b.realm === this.realm) && over(b)) || this.enemies.some(over))) return { ok: false, why: "Someone is standing there." };
    this.set(x, y, tile);
    if (door) this.set(x, y - 1, tile);
    if (tile === BED) this.set(x + 1, y, FUTON_R); // a futon is two blocks wide
    return { ok: true };
  }
  /** The chest at `key`, if one stands there in the host's current realm. */
  hostChest(key: string): Chest | null {
    const t = this.tileAtKey(key);
    if (!isChest(t)) return null;
    const size = CHEST_SIZE[t] ?? 20, old = this.chests[key];
    return (this.chests[key] = old && old.cells.length >= size ? old : chestFrom(old, size));
  }
  private chestCopy(ch: Chest): Chest { return { name: ch.name, cells: ch.cells.map((c) => (c ? { ...c } : null)) }; }
  /** A guest puts `n` of `item` in (into `cell` if it fits there). All of it goes in, or none. */
  hostChestPut(key: string, item: Item, n: number, cell?: number): HostResult {
    const ch = this.hostChest(key);
    if (!ch || !ITEMS.includes(item) || !Number.isInteger(n) || n <= 0 || n > 9999 || Game.bound(item)) return { ok: false, why: "That chest is gone." };
    const cb = new Bag<Item>(ch.cells, stackMax);
    if (cb.room(item) < n) return { ok: false, why: "The chest is full.", chest: this.chestCopy(ch) };
    let left = n;
    if (cell !== undefined && Number.isInteger(cell) && cell >= 0 && cell < ch.cells.length) {
      const c = ch.cells[cell], lim = cb.limit(item);
      if (!c) { const k = Math.min(lim, left); ch.cells[cell] = { id: item, n: k }; left -= k; }
      else if (c.id === item) { const k = Math.min(lim - c.n, left); c.n += k; left -= k; }
    }
    cb.add(item, left);
    this.onChest?.(key, ch);
    return { ok: true, chest: this.chestCopy(ch) };
  }
  /** A guest takes `n` of `item` out (from `cell` first). */
  hostChestTake(key: string, item: Item, n: number, cell?: number): HostResult {
    const ch = this.hostChest(key), have = chestCount(ch, item);
    if (!ch || !Number.isInteger(n) || n <= 0 || have < n) return { ok: false, why: "Someone else took it first.", ...(ch ? { chest: this.chestCopy(ch) } : {}) };
    let left = n;
    const c = cell !== undefined ? ch.cells[cell] : undefined;
    if (c && c.id === item) { const k = Math.min(c.n, left); c.n -= k; left -= k; if (c.n <= 0) ch.cells[cell!] = null; }
    if (left > 0) new Bag<Item>(ch.cells, stackMax).remove(item, left);
    this.onChest?.(key, ch);
    return { ok: true, chest: this.chestCopy(ch) };
  }
  /** A guest calls a boss (with its item, or by the girl in the village). The host checks the boss can come now. */
  hostSummon(id: BossId, who: { x: number; y: number; face: number; realm: Realm }, at: { x: number; y: number } | null, ch = 0): HostResult {
    const b = bossById(id);
    if (!b || b.reserved) return { ok: false, why: "Nothing answers." };
    if (who.realm !== this.realm || b.realm !== this.realm) return { ok: false, why: `${b.name} can only be called in ${REALMS[b.realm].name}.` };
    if (this.enemies.some(isBoss)) return { ok: false, why: "A great enemy is already here." };
    if (ch) { this.startChallenge(b, ch, who); return { ok: true }; }
    this.spawnBoss(b, at ?? undefined, who);
    return { ok: true };
  }

  // ---------- tablets ----------
  /** Write every tablet that has no inscription yet. The first stone to carry each fixed story text keeps it; every other stone gets its own. */
  inscribe() {
    const claimed = new Set<string>(), slots: TabletSlot[] = [];
    for (const [key, lore] of this.loreAt) {
      if (this.tablets[key]) continue;
      const realm = key.split(":")[0] ?? "";
      if (!claimed.has(`${realm}:${lore}`)) { claimed.add(`${realm}:${lore}`); continue; }
      const ctx = this.tabCtx.get(key);
      if (ctx) slots.push(ctx);
    }
    if (slots.length) Object.assign(this.tablets, makeTablets(this.seed, slots, Object.values(this.tablets)));
  }
  /** What a tablet says, wherever it stands. */
  tabletAt(key: string): { title: string; text: string; id: string; cat: string; sealed: string } | null {
    const tb = this.tablets[key];
    if (tb) { const need = tb.needs && !this.story.bosses.includes(tb.needs) ? bossById(tb.needs) : undefined; return { title: tb.title, text: tb.text, id: tb.id, cat: tb.cat, sealed: need ? `Defeat ${need.name}` : "" }; }
    const l = loreById(this.loreAt.get(key) ?? "balance");
    return l ? { title: l.title, text: l.text, id: "", cat: "Story", sealed: holds(this.story, l.when) ? "" : condText(l.when) } : null;
  }

  // ---------- shared worlds ----------
  others = new Map<string, Remote>();
  /** Everyone an enemy can hurt: this player and, on the host, the rest of the party. */
  everyone(): Target[] { if (this.pocket) return [this.p]; return this.coop && this.others.size ? [this.p, ...this.others.values()].filter((t) => !("realm" in t) || t.realm === this.realm) : [this.p]; }
  targetOf(e: Body): Target {
    let best: Target = this.p, bd = Infinity;
    for (const t of this.everyone()) { const d = Math.abs(t.x - e.x) + Math.abs(t.y - e.y); if (d < bd) { bd = d; best = t; } }
    return best;
  }
  /** Called on the host when an enemy hurts another player: that player's game takes the damage. */
  onStrike: ((id: string, dmg: number, fromX: number, tick: boolean, src?: { e?: number | undefined; heavy: boolean }) => void) | null = null;
  strike(t: Target, dmg: number, fromX: number, tick = false, src?: HitSrc) { const el = (src?.e as Enemy | undefined)?.el, pw = (src?.e as Enemy | undefined)?.pw; if (el) dmg *= ELITE_DMG[el]; if (pw) dmg *= pw; if (chalHas((src?.e as Enemy | undefined)?.ch, "enhanced")) dmg *= 1.35; if (t === this.p) this.hurtPlayer(dmg, fromX, tick, src); else if ("id" in t) this.onStrike?.(t.id, dmg, fromX, tick, src ? { e: (src.e as Enemy | undefined)?.id, heavy: !!src.heavy || !!src.noParry } : undefined); }
  /** A guest only carries the host's enemies forward between updates. */
  guestEnemies(dt: number) { for (const e of this.enemies) { e.x += e.vx * dt; e.y += e.vy * dt; e.t += dt; e.hurt -= dt; } }

  // ---------- bosses: Kyoru and Grand Fischer ----------
  updateHazards(dt: number) {
    for (const h of this.hazards) {
      if (h.warn > 0) {
        h.warn -= dt;
        if (h.warn <= 0) { // the warning is over: the Cero lands
          h.fire = 0.3; this.sfx.play("boom"); this.shake = Math.min(12, this.shake + 5);
          this.burst(h.x, h.gy, 18, h.c ?? "#b45cff", 240, 0.5); this.burst(h.x, h.gy, 8, "#ffffff", 160, 0.3, 3, 0);
          if (!this.guest || this.pocket) for (const t of this.everyone()) if (Math.abs(t.x + 6 - h.x) < (h.w ?? 44) / 2 && t.y < h.gy + 8) this.strike(t, h.dmg, h.x, false, { heavy: true }); // a falling Cero: dodge it, a guard will not stop it
        }
      } else h.fire -= dt;
    }
    this.hazards = this.hazards.filter((h) => h.warn > 0 || h.fire > 0);
    if (this.pillar && (this.pillar.t -= dt) <= 0) this.pillar = null;
  }
  /** Mark the ground where Ceros will fall. Each mark shows for exactly `ceroWarn` seconds first. */
  ceros(n: number, t: Target, A: Record<string, number>) {
    for (let i = 0; i < n; i++) {
      const x = t.x + 6 + (i === 0 ? 0 : (this.r() - 0.5) * 300), tx = this.endless ? Math.floor(x / TS) : Math.max(0, Math.min(WW - 1, Math.floor(x / TS)));
      this.hazards.push({ x, gy: (this.topAt(tx) ?? 0) * TS, warn: A["ceroWarn"] ?? 1, fire: 0, dmg: A["ceroDmg"] ?? 40, hit: false });
    }
    this.sfx.play("cero");
  }
  /** Kyoru: fast and unpredictable. He never stands still for long: dash barrages that cut on contact, six-cut sword
   *  combos, tall travelling slashes, Cero volleys, a Cross Cero, and flash-steps behind the player. States:
   *  9 entrance, 0 deciding, 1 dashing, 2 sword combo, 3 travelling slash, 4 Cero volley, 5 Cross Cero, 6 running. */
  kyoru(e: Enemy, p: Target, dt: number, sm: number) {
    const b = bossById("kyoru"), A = this.atkOf(e, "kyoru"), cx = e.x + e.w / 2, dx = p.x + 6 - cx;
    const ground = (x: number) => (this.topAt(this.endless ? Math.floor(x / TS) : Math.max(0, Math.min(WW - 1, Math.floor(x / TS)))) ?? 0) * TS - e.h;
    e.st -= dt; e.cd = Math.max(0, e.cd - dt);
    if (e.state === 9) { if (e.st <= 0) { e.state = 0; e.st = 0.3; } return; } // the entrance: untouchable until it ends
    if (e.hp < e.max * 0.3 && !e.low) { e.low = true; this.bossVoice(e, "low"); e.state = 1; e.n = 5; e.aim = p.x + (this.r() < 0.5 ? -1 : 1) * 160; e.st = 0.5; }
    const go = (state: number, st: number) => { e.state = state; e.st = st; };
    if (e.state === 0) {
      e.face = Math.sign(dx) || 1;
      if (e.st <= 0) {
        const far = Math.abs(dx) > 150, roll = this.r();
        if (roll < 0.22) { e.n = 3 + Math.floor(this.r() * 3); e.aim = p.x + 6 + (this.r() < 0.5 ? -1 : 1) * (120 + this.r() * 120); go(1, 0.6); } // dash barrage
        else if (roll < 0.42) { e.aim = p.x + 6 - (Math.sign(dx) || 1) * -30; e.n = 0; e.behind = true; go(1, 0.35); } // flash-step behind, then cut
        else if (roll < (far ? 0.55 : 0.68)) { e.aim = p.x + 6 - Math.sign(dx || 1) * 40; e.n = 0; e.combo = true; go(1, 0.5); } // close in and combo
        else if (roll < 0.8) go(3, A["windup"] ?? 0.3); // travelling slash
        else if (roll < 0.92) { go(4, 0.8); this.bossVoice(e, "cero"); } // Cero volley
        else { go(5, 0.9); this.bossVoice(e, "cero"); } // Cross Cero
        if (this.r() < 0.18) this.bossVoice(e, "combat");
      }
    } else if (e.state === 1) { // dashing: purple afterimages, cuts anyone it passes through
      const tx = e.aim ?? e.x, d = tx - cx, step = (A["dash"] ?? 720) * sm * dt;
      e.face = Math.sign(d) || e.face;
      if (Math.random() < dt * 60) this.parts.push({ x: cx - e.face * 6, y: e.y + 10 + Math.random() * e.h * 0.8, vx: -e.face * 120, vy: 0, life: 0.25, color: Math.random() < 0.5 ? "#a45cff" : "#e2c4ff", s: 2, g: 0 });
      for (const t of this.everyone()) if (e.cd <= 0 && t.x < e.x + e.w && t.x + t.w > e.x && t.y < e.y + e.h && t.y + t.h > e.y) { this.strike(t, A["dashDmg"] ?? 12, cx, false, { e }); e.cd = 0.4; }
      if (Math.abs(d) <= step || e.st <= 0) {
        if (Math.abs(d) <= step) e.x = tx - e.w / 2;
        e.n = (e.n ?? 0) - 1;
        if (e.behind || e.combo) { e.behind = false; e.combo = false; e.face = Math.sign(p.x + 6 - (e.x + e.w / 2)) || 1; go(2, 0.62); }
        else if ((e.n ?? 0) > 0) { e.aim = p.x + 6 + (this.r() < 0.5 ? -1 : 1) * (90 + this.r() * 140); e.st = 0.6; }
        else go(0, 0.25 + this.r() * 0.35);
      } else e.x += Math.sign(d) * step;
    } else if (e.state === 2) { // the six-cut combo: hits on the second, third and fifth cuts
      const f = Math.min(5, Math.floor((1 - e.st / 0.62) * 6));
      if ((f === 1 || f === 2 || f === 4) && e.n !== f) {
        e.n = f; this.sfx.play("swing");
        for (const t of this.everyone()) { const tx = t.x + 6 - (e.x + e.w / 2); if (Math.sign(tx || e.face) === e.face && Math.abs(tx) < 46 && Math.abs(t.y + 14 - (e.y + e.h / 2)) < 44) this.strike(t, A["swordDmg"] ?? 20, e.x + e.w / 2, false, { e }); }
        if (f === 4) this.shoot({ x: e.x + e.w / 2 + e.face * 18, y: e.y + e.h * 0.45, vx: e.face * 60, vy: 0, life: 0.25, dmg: 0, friendly: false, color: "#c08cff", r: 14, tall: 30, shape: "slash" });
      }
      e.x += e.face * 40 * dt;
      if (e.st <= 0) { e.n = 0; go(0, 0.3 + this.r() * 0.4); }
    } else if (e.state === 3) { // a tall purple crescent that travels 20 blocks along the ground
      e.face = Math.sign(dx) || 1;
      if (e.st <= 0) {
        const sp = A["slashSpeed"] ?? 520, tall = ((A["slashHigh"] ?? 7) * TS) / 2;
        this.shoot({ x: e.x + e.w / 2 + e.face * 14, y: e.y + e.h - tall, vx: e.face * sp, vy: 0, life: ((A["slashLen"] ?? 20) * TS) / sp, dmg: A["slashDmg"] ?? 20, friendly: false, color: "#a45cff", r: 12, tall, shape: "slash" });
        this.sfx.play("swing"); go(0, (A["rest"] ?? 0.35) + this.r() * 0.3);
      }
    } else if (e.state === 4) { // a volley of five to nine Ceros, fanned out
      e.face = Math.sign(dx) || 1;
      if (e.st <= 0) {
        const ox = e.x + e.w / 2 + e.face * 14, oy = e.y + e.h * 0.4, base = Math.atan2(p.y + 14 - oy, p.x + 6 - ox), k = 5 + Math.floor(this.r() * 5);
        for (let i = 0; i < k; i++) { const a = base + (i - (k - 1) / 2) * 0.13, v = 380 + (i % 2) * 60; this.shoot({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2, dmg: A["ceroDmg"] ?? 14, friendly: false, color: "#a45cff", r: 7 }); }
        this.sfx.play("cero"); this.shake = Math.min(10, this.shake + 4); go(0, 0.5 + this.r() * 0.4);
      }
    } else if (e.state === 5) { // the Cross Cero: two great beams from above and below that cross where the player stands
      e.face = Math.sign(dx) || 1;
      if (e.st <= 0) {
        const tx = p.x + 6, ty = p.y + 14;
        for (const sy of [-1, 1]) { const ox = e.x + e.w / 2 + e.face * 10, oy = ty + sy * 90, a = Math.atan2(ty - oy, tx - ox); this.shoot({ x: ox, y: oy, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, life: 1.4, dmg: A["crossDmg"] ?? 22, friendly: false, color: "#c08cff", r: 12, shape: "beam" }); }
        this.sfx.play("big"); this.shake = Math.min(12, this.shake + 6); go(0, 0.7);
      }
    } else go(0, 0.2);
    if (!this.endless) e.x = Math.max(TS * 2, Math.min((WW - 3) * TS, e.x));
    e.y += (ground(e.x + e.w / 2) - e.y) * Math.min(1, dt * 16);
  }
  /** Grand Fischer. Phase 1 (the Hollow): charges and falling Ceros. Phase 2 (Awakened, after the mask comes off): faster;
   *  sword combos with purple crescents, falling Ceros, Ceros from his hand, and his signature sword-then-Cero assault;
   *  he switches between players. States: 9 transformation, 0 moving, 1 crouch, 2 charge, 3 calling Ceros, 4 sword,
   *  5 sword then Cero, 6 Cero shot, 8 mask cinematic. */
  fischer(e: Enemy, p: Target, dt: number, sm: number) {
    const b = bossById("fischer"), A = this.atkOf(e, "fischer"), two = (e.ph ?? 1) >= 2, cx = e.x + e.w / 2;
    if (two && (e.tgtT = (e.tgtT ?? 0) - dt) <= 0) { const all = this.everyone(); e.tgt = Math.floor(this.r() * all.length); e.tgtT = 4 + this.r() * 3; } // phase 2 picks a new prey now and then
    if (two) { const all = this.everyone(); p = all[(e.tgt ?? 0) % Math.max(1, all.length)] ?? p; }
    const dx = p.x + 6 - cx, dy = p.y + 14 - (e.y + e.h / 2);
    e.st -= dt; e.tick = (e.tick ?? 2) - dt; e.cd = Math.max(0, e.cd - dt);
    e.vy = Math.min(e.vy + 1500 * dt, 900);
    if (e.state === 9) { e.vx = 0; this.move(e, dt); if (e.st <= 0) { e.state = 0; e.st = 1; } return; } // the girl coming apart
    if (e.state !== 2) e.face = Math.sign(dx) || 1;
    if (two && e.tick <= 0) { this.ceros(3, p, A); e.tick = 3.6; } // phase 2 never stops raining
    const talk = (k: "combat" | "phase2") => { if (this.r() < 0.3) this.bossVoice(e, k); };
    if (e.state === 0) {
      e.vx += (Math.sign(dx) * (two ? 150 : 45) * sm - e.vx) * Math.min(1, dt * 5);
      if (this.move(e, dt) && e.ground) e.vy = -480;
      if (two) {
        const close = Math.abs(dx) < (A["swordReach"] ?? 70) && Math.abs(dy) < 60;
        if (close && e.cd <= 0) { e.state = this.r() < 0.45 ? 5 : 4; e.st = 0.12; e.n = 3; talk("phase2"); }
        else if (!close && e.st <= 0) { e.state = this.r() < 0.6 ? 6 : 3; e.st = e.state === 6 ? 0.45 : 0.6; e.st2 = 0; talk("phase2"); }
      } else if (e.st <= 0) { if (this.r() < 0.5) { e.state = 1; e.st = A["chargeWind"] ?? 0.7; } else { e.state = 3; e.st = 0.6; } talk("combat"); }
    } else if (e.state === 1) { // crouching before the charge
      e.vx = 0; this.move(e, dt);
      if (e.st <= 0) { e.state = 2; e.st = 0.85; e.vx = e.face * (A["chargeSpeed"] ?? 560) * sm; this.sfx.play("swing"); }
    } else if (e.state === 2) { // charging: only now does touching him hurt
      const wall = this.move(e, dt);
      for (const t of this.everyone()) if (e.cd <= 0 && t.x < e.x + e.w && t.x + t.w > e.x && t.y < e.y + e.h && t.y + t.h > e.y) { this.strike(t, A["chargeDmg"] ?? 25, cx, false, { e, heavy: true }); e.cd = 0.5; }
      if (Math.random() < dt * 40) this.parts.push({ x: cx - e.face * 30, y: e.y + e.h - 2, vx: -e.face * 60, vy: -40, life: 0.4, color: "#cfc9b8", s: 3, g: 200 });
      if (wall || e.st <= 0) { if (wall) this.shake = Math.min(12, this.shake + 6); e.state = 0; e.st = wall ? 1.6 : 1.2; e.vx = 0; }
    } else if (e.state === 3) { // a roar, then the sky answers
      e.vx = 0; this.move(e, dt);
      if (e.st <= 0) { this.ceros(A["ceros"] ?? 4, p, A); e.state = 0; e.st = two ? 1.2 : 2.2; }
    } else if (e.state === 6) { // a Cero from his open hand, while still moving
      e.vx += (-Math.sign(dx) * 60 * sm - e.vx) * Math.min(1, dt * 4); this.move(e, dt);
      if (e.st <= 0) { this.fischerCero(e, p, A); e.state = 0; e.st = 0.9 + this.r() * 0.5; }
    } else { // 4 sword, 5 sword then Cero: three quick cuts, purple crescents
      e.vx += (Math.sign(dx) * 90 * sm - e.vx) * Math.min(1, dt * 5); this.move(e, dt);
      if (e.st <= 0) {
        const reach = A["swordReach"] ?? 70;
        for (const t of this.everyone()) { const tx = t.x + 6 - cx; if (Math.sign(tx || e.face) === e.face && Math.abs(tx) < reach + 12 && Math.abs(t.y + 14 - (e.y + e.h / 2)) < 60) this.strike(t, A["swordDmg"] ?? 8, cx, false, { e }); }
        this.shoot({ x: cx + e.face * 22, y: e.y + e.h * 0.45, vx: e.face * 90, vy: 0, life: 0.22, dmg: 0, friendly: false, color: "#c08cff", r: 14, tall: 26, shape: "slash" });
        this.sfx.play("swing");
        e.n = (e.n ?? 1) - 1;
        if (e.n > 0) e.st = 0.2;
        else if (e.state === 5) { e.state = 6; e.st = 0.35; } // the signature follow-up: a Cero straight after the cuts
        else { e.state = 0; e.cd = 0.6; e.st = 0.4; }
      }
    }
  }
  fischerCero(e: Enemy, p: Target, A: Record<string, number>) {
    const ox = e.x + e.w / 2 + e.face * 16, oy = e.y + e.h * 0.4, a = Math.atan2(p.y + 14 - oy, p.x + 6 - ox);
    this.shoot({ x: ox, y: oy, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, life: 1.8, dmg: A["shotDmg"] ?? 14, friendly: false, color: "#a45cff", r: 10 });
    this.sfx.play("cero"); this.shake = Math.min(10, this.shake + 3);
  }
  /** Phase 1 has run out of life: stop the fight, clear the air, and let him take the mask off (the cinematic). */
  startCine(e: Enemy) {
    const dur = bossById("fischer")?.atk["cine"] ?? 5.2;
    e.hp = 1; e.ph = 1.5; e.state = 8; e.st = dur; e.vx = 0; e.hurt = 0;
    this.hazards = []; this.projs = this.projs.filter((q) => q.friendly);
    this.cine = { x: e.x + e.w / 2, y: e.y + e.h / 2, t: dur, dur, kind: "mask", title: "GRAND FISCHER – AWAKENED FORM" };
    this.say("Grand Fischer stops. His claws close on the edge of his own mask."); this.sfx.play("cero"); this.shake = 6;
    this.bossVoice(e, "change2");
  }
  endCine() {
    const k = this.cine?.kind;
    this.cine = null;
    if (k === "awaken") return; // an awakening's cinematic: nothing more to do
    if (this.guest) return; // the host decides what happens next; its state arrives with the boss
    const e = this.enemies.find((q) => isBoss(q));
    if (!e) return;
    if (k === "kyoru" || k === "girl") { e.state = 0; e.st = 0.4; return; } // the title was shown in the cinematic
    const b = bossById("fischer");
    if (!b || e.kind !== "fischer") return;
    // the Awakened form: a man-sized body, its own life
    const feet = e.y + e.h, mid = e.x + e.w / 2;
    e.w = 18; e.h = 58; e.x = mid - e.w / 2; e.y = feet - e.h;
    e.ph = 2; e.hp = e.max = (b.atk["hp2"] ?? 900) * (e.ch ? chalHp(e.ch, this.party) : 1); e.state = 0; e.st = 1; e.cd = 1; e.tick = 2.2;
    this.say("The mask is gone. He has a sword.");
    this.flash = 0.8; this.shake = 16; this.hitstop = 0.3; this.sfx.play("big");
    this.burst(mid, e.y + 10, 60, "#c08cff", 360, 0.9, 4, 300); this.burst(mid, e.y + 10, 30, "#ffffff", 240, 0.6, 3, 0);
  }
  /** A boss speaks: one line from a moment's pool (never the same twice running), shown above it and spoken aloud. */
  private picker = new LinePicker();
  bossVoice(e: Enemy, moment: "intro" | "combat" | "cero" | "hurt" | "low" | "defeat" | "phase2" | "change1" | "change2") {
    const b = e.boss ? bossById(e.boss) : undefined, lines = b?.voice?.[moment];
    if (!b || !lines) return;
    if (moment !== "intro" && moment !== "defeat" && moment !== "change1" && moment !== "change2" && (this.cds["voice"] ?? 0) > 0) return;
    const line = this.picker.pick(`${b.id}:${moment}`, lines, () => this.r());
    if (!line) return;
    this.cds["voice"] = 3.5;
    const style: VoiceStyle = b.id === "kyoru" ? "kyoru" : b.id === "fischer" ? (moment === "change1" ? "girl" : (e.ph ?? 1) >= 2 || moment === "change2" || moment === "phase2" ? "fischer2" : "fischer1") : "menos";
    this.sayLine(e.x + e.w / 2, e.y - 10, line, style);
  }
  /** Show a spoken line over a speaker and say it aloud, here and on every other player's screen. */
  sayLine(x: number, y: number, line: string, style: VoiceStyle) {
    this.speech.push({ x, y, text: line, life: 3.2, style });
    if (this.speech.length > 4) this.speech.shift();
    this.fx({ k: "v", x, y, t: line.slice(0, 120), s: style });
    if (!this.mutedVoice) speak(line, style);
  }
  speech: { x: number; y: number; text: string; life: number; style: VoiceStyle }[] = [];
  mutedVoice = false;

  // ---------- saving ----------
  seed = 0;
  orig: Uint8Array = new Uint8Array(0);
  serialize(): SaveData {
    const diffOf = (tiles: Uint8Array, orig: Uint8Array) => { const d: number[] = []; for (let i = 0; i < tiles.length; i++) if (tiles[i] !== orig[i]) d.push(i, tiles[i] ?? 0); return d; };
    const live = (r: Realm) => (r === this.realm ? { tiles: this.tiles, orig: this.orig, spawn: this.spawn, bedSet: this.bedSet } : this.maps[r]);
    const realms: Partial<Record<Realm, number[]>> = { ...this.pending }, beds: Partial<Record<Realm, [number, number]>> = { ...this.beds };
    for (const r of REALM_ORDER) {
      const m = live(r);
      if (!m) continue;
      if (r !== "living") realms[r] = diffOf(m.tiles, m.orig);
      if (m.bedSet) beds[r] = [Math.round(m.spawn.x), Math.round(m.spawn.y)];
    }
    const home = live("living");
    return {
      v: this.legacy ? 1 : 2, deco: true, gen: this.gen, seed: this.seed, wielder: this.z.wielder, diff: home ? diffOf(home.tiles, home.orig) : [], x: Math.round(this.deadWait ? this.spawn.x : this.pocket ? this.pocket.stash.x : this.p.x), y: Math.round(this.deadWait ? this.spawn.y : this.pocket ? this.pocket.stash.y : this.p.y), hp: Math.round(this.deadWait ? this.hpMax : this.p.hp), rei: Math.round(this.p.rei),
      maxHp: this.maxHp, inv: { ...this.inv }, hotbar: [...this.hotbar], pack: this.packSave(), unlocked: [...this.unlocked], time: this.time, day: this.day, look: this.look,
      ...(beds.living ? { spawn: beds.living } : {}),
      realm: this.realm, realms, beds, at: { ...this.at, [this.realm]: [Math.round(this.p.x), Math.round(this.p.y)] },
      story: JSON.parse(JSON.stringify(this.story)) as StoryState,
      tablets: this.tablets, chests: JSON.parse(JSON.stringify(this.chests)) as Record<string, Chest>, rpg: JSON.parse(JSON.stringify(this.rpg)) as Rpg, char: this.char,
      stam: Math.round(this.p.stam), arrow: this.arrow, known: this.revealed(), chunks: this.chunkSave(), biomeFront: JSON.parse(JSON.stringify(this.biomeFront)) as typeof this.biomeFront, seaFront: [this.seaFront[0], this.seaFront[1]], shrines: [...this.shrineGens], shrineProg: JSON.parse(JSON.stringify(this.shrineProg)) as Record<string, number[]>, breachGens: { ...this.breachGens }, crates: this.crates.map((c) => ({ key: c.key, x: c.x, y: c.y, realm: c.realm, left: Math.max(0, Math.round(c.until - this.clock)) })), pwalls: JSON.parse(JSON.stringify(this.pwalls)) as typeof this.pwalls, explored: this.exploredSave(),
      hammer: this.hammerCell ? [this.hammerCell.id, this.hammerCell.n] : null,
      prog: JSON.parse(JSON.stringify(this.prog)) as unknown,
    };
  }
  load(s: SaveData) {
    this.tablets = { ...(s.tablets ?? {}) };
    this.chests = {};
    for (const [k, c] of Object.entries(s.chests ?? {})) this.chests[k] = chestFrom(c, 20); // older saves held item counts: they become cells, nothing lost
    this.loadPlayer(s);
    applyDiff(this.tiles, s.diff);
    if (this.legacy && !s.deco) { this.endless = false; this.stamp("living", true, true); this.endless = true; } // an older world: add the new buildings around what the player built
    this.biomeFront = s.biomeFront ? JSON.parse(JSON.stringify(s.biomeFront)) as typeof this.biomeFront : { living: this.frontOf(s) }; // decided once, then saved: explored land never changes
    this.seaFront = s.seaFront ? [s.seaFront[0], s.seaFront[1]] : this.frontOf(s); // the same for the deep sea
    this.shrineGens = Array.from({ length: SHRINE_COUNT }, (_, i) => { const v = s.shrines?.[i]; return Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0; });
    this.breachGens = {};
    for (const [k, v] of Object.entries(s.breachGens ?? {}).slice(0, 5000)) if (/^(living|hueco|soul):-?\d+$/.test(k) && Number.isInteger(v) && v > 0) this.breachGens[k] = v;
    this.shrineProg = {};
    for (const [id, rooms] of Object.entries(s.shrineProg ?? {}).slice(0, 40)) if (typeof id === "string" && id.startsWith("shrine:") && Array.isArray(rooms)) this.shrineProg[id] = rooms.filter((r) => Number.isInteger(r) && r >= 0 && r < 64).slice(0, 64);
    this.crates = (s.crates ?? []).filter((c) => c && typeof c.key === "string" && Number.isInteger(c.x) && Number.isInteger(c.y)).slice(0, 40).map((c) => ({ key: c.key, x: c.x, y: c.y, realm: c.realm, until: this.clock + Math.min(CRATE_LIFE, Math.max(0, c.left)) }));
    this.chunks.clear(); this.hot = [null, null]; this.chunkDiffs = JSON.parse(JSON.stringify(s.chunks ?? {})) as typeof this.chunkDiffs; // the land past the edges, as the player left it
    this.pwalls = JSON.parse(JSON.stringify(s.pwalls ?? {})) as typeof this.pwalls; this.placeWalls("living");
    this.explored = {}; for (const [realm, a] of Object.entries(s.explored ?? {}) as [Realm, number[]][]) if (Array.isArray(a) && (realm === "living" || realm === "hueco" || realm === "soul")) this.addExplored(realm, a.slice(0, 200000));
    for (let x = 0; x < WW; x++) this.recalcTop(x);
    this.time = s.time; this.day = s.day;
    if (s.look) this.look = s.look;
    if (s.spawn) { this.spawn = { x: s.spawn[0], y: s.spawn[1] }; this.bedSet = true; }
    this.pending = { ...(s.realms ?? {}) }; this.at = { ...(s.at ?? {}) }; this.beds = { ...(s.beds ?? {}) };
    const here = s.realm ?? "living";
    if (here !== "living") { const a = s.at?.living ?? [this.spawn.x, this.spawn.y]; this.p.x = a[0]; this.p.y = a[1]; this.swap(here); }
    this.p.x = s.x; this.p.y = s.y;
    this.chapterSeen = chapterOf(this.story).index;
    this.log = []; this.say(`Welcome back. Day ${this.day}.`);
  }

  /** The part of a save that belongs to one player: in a shared world each player keeps their own. */
  loadPlayer(s: Pick<SaveData, "hp" | "rei" | "maxHp" | "inv" | "hotbar" | "unlocked" | "story" | "rpg" | "known" | "stam" | "arrow" | "pack" | "hammer" | "prog">) {
    this.prog = progFrom(s.prog);
    this.hammerCell = s.hammer && ITEMS.includes(s.hammer[0] as Item) && WALL_OF[s.hammer[0] as Item] && s.hammer[1] > 0 ? { id: s.hammer[0], n: Math.min(100, Math.floor(s.hammer[1])) } : null;
    const empty = newRpg();
    this.rpg = s.rpg ? { ...empty, ...s.rpg, attrs: { ...empty.attrs, ...s.rpg.attrs } } : empty;
    this.known = s.known ?? !s.rpg; // a world older than races: the blade's name was never hidden
    this.unlocked = new Set(s.unlocked);
    // a transformation can never be held below its level (worlds older than levels keep what they had forged)
    if (s.rpg) for (const f of FORMS) if (this.rpg.level < f.level) { this.unlocked.delete(f.id); if (f.id === "segunda") this.unlocked.delete("lanza"); if (f.id === "voll") this.unlocked.delete("regen"); if (f.id === "schrift") this.unlocked.delete("sstrike"); }
    { const own = MOVE_OF[this.char.pick]; if (this.unlocked.has("shunpo") && !this.prog.move[own]) this.prog.move[own] = 15; } // the old training counts as the first mastery level
    for (const f of FORMS) if (this.unlocked.has(f.id) && !this.prog.trials[f.id]?.done) this.prog.trials[f.id] = { step: STEP.duel, done: true, tries: 0 }; // awakened before trials existed: kept
    this.st = statsOf(this.rpg, this.char);
    this.maxHp = s.maxHp; this.p.hp = s.hp; this.p.rei = s.rei; this.p.stam = s.stam ?? 100; this.arrow = s.arrow ?? 0;
    this.hand = null;
    this.bag = new Bag<Slot>(s.pack ? cellsFrom<Slot>(s.pack, PACK, isSlot, stackMax) : legacyPack(s.inv, s.hotbar), stackMax);
    this.story = { ...newStory(), ...(s.story ?? {}) };
    this.checkForms();
  }
  /** What other players need to draw this player. Read by the network session; never touches the canvas. */
  netState() {
    const p = this.p, slot = this.hotbar[this.sel] ?? null;
    const inn = this.pocket;
    return {
      realm: this.realm, x: inn ? inn.stash.x : p.x, y: inn ? inn.stash.y : p.y, vx: inn ? 0 : p.vx, vy: inn ? 0 : p.vy, face: (p.face < 0 ? -1 : 1) as 1 | -1, ground: p.ground,
      ...(inn ? { tr: true } : {}), ...(this.boat && !inn ? { bt: true } : {}), ...(this.sleeping && !inn ? { zz: true } : {}),
      moving: Math.abs(p.vx) > 25 || Math.abs(p.vy) > 25, swing: p.swing > 0 && p.swingDur > 0 ? Math.min(1, Math.max(0, 1 - p.swing / p.swingDur)) : 0,
      held: slot, form: this.bankai ? this.formId : "", mask: this.hollow > 0, hp: Math.max(0, p.hp), maxHp: Math.max(1, this.hpMax),
      level: this.rpg.level, race: kindName(this.char), look: this.look,
      ...(p.aim ? { bc: Math.round(p.charge * 100) / 100, aa: Math.round(Math.atan2(this.aim().dy, this.aim().dx) * 100) / 100 } : {}),
    };
  }
  /** A block change that happened in the host's world. Applied quietly: it is not passed on again. */
  applyTile(realm: Realm, x: number, y: number, t: number) {
    if (y < 0 || y >= WH) return;
    if (t >= WALL_CODE) { const hook = this.onWall; this.onWall = null; this.setWall(x, y, t - WALL_CODE, realm); this.onWall = hook; return; } // a background wall
    if (x < 0 || x >= WW) { // past the map's edges
      const hook = this.onSet; this.onSet = null;
      if (realm === this.realm) this.set(x, y, t);
      else { const ci = chunkIndex(x, WW), c = this.chunks.get(`${realm}:${ci}`); if (c) c.tiles[y * CW + (x - c.x0)] = t; else ((this.chunkDiffs[realm] ??= {})[ci] ??= []).push(y * CW + (x - (ci < 0 ? ci * CW : WW + (ci - 1) * CW)), t); }
      this.onSet = hook; return;
    }
    const hook = this.onSet; this.onSet = null;
    if (realm === this.realm) this.set(x, y, t);
    else {
      const m = this.maps[realm];
      if (!m) { (this.pending[realm] ??= []).push(y * WW + x, t); this.onSet = hook; return; }
      m.tiles[y * WW + x] = t;
      let yy = m.skyFloor[x] ?? 0; while (yy < WH && !SOLID.has(m.tiles[yy * WW + x] ?? AIR)) yy++; m.top[x] = yy;
    }
    this.onSet = hook;
  }
  /** One player's part of the save. */
  /** The pack for a save, with whatever is on the cursor put back in. */
  packSave(): ([Slot, number] | null)[] {
    const b = new Bag<Slot>(this.bag.cells.map((c) => (c ? { ...c } : null)), stackMax);
    if (this.hand) { const left = b.add(this.hand.id, this.hand.n, HOTBAR); if (left) b.cells.push({ id: this.hand.id, n: left }); }
    return b.toJSON();
  }
  savePlayer() { const s = this.serialize(); return { hp: s.hp, rei: s.rei, maxHp: s.maxHp, inv: s.inv, hotbar: s.hotbar, pack: s.pack, unlocked: s.unlocked, story: s.story, rpg: s.rpg, known: s.known, stam: s.stam, arrow: s.arrow, look: s.look, char: s.char }; }

  // ---------- render ----------
  resize(w: number, h: number) {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = w * dpr; this.canvas.height = h * dpr;
    this.canvas.style.width = w + "px"; this.canvas.style.height = h + "px";
    this.baseZoom = w < 900 ? 1.5 : 2; this.sw = w; this.sh = h;
    this.zoom = this.baseZoom;
    this.vw = w / this.zoom; this.vh = h / this.zoom;
  }
  baseZoom = 2; sw = 0; sh = 0; giantNear = false;
  /** The camera pulls back while the Menos Grande is close, so the whole giant (and its Cero) fits on screen. */
  private frameZoom() {
    const giant = this.enemies.some((e) => e.kind === "grande" && Math.abs(e.x + e.w / 2 - this.p.x) < 1100);
    this.giantNear = giant;
    const want = this.baseZoom * (this.cine ? 1.7 : giant ? 0.5 : 1);
    if (Math.abs(want - this.zoom) < 0.002 || !this.sw) return;
    this.zoom += (want - this.zoom) * 0.06;
    this.vw = this.sw / this.zoom; this.vh = this.sh / this.zoom;
  }
  glowSprite(color: string) {
    let s = this.glows.get(color);
    if (!s) {
      s = document.createElement("canvas"); s.width = s.height = 64;
      const g = s.getContext("2d");
      if (g) { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
      this.glows.set(color, s);
    }
    return s;
  }
  glow(x: number, y: number, r: number, color: string, a: number) { const c = this.ctx; c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(this.glowSprite(color), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }

  render() {
    this.frameZoom();
    const c = this.ctx, p = this.p, dpr = window.devicePixelRatio || 1, now = performance.now() / 1000;
    const fx0 = this.cine ? this.cine.x : p.x + 6, fy0 = this.cine ? this.cine.y : p.y + 10;
    const pkt = this.pocket, tcx = pkt ? Math.max(0, Math.min(Math.max(0, pkt.w * TS - this.vw), fx0 - this.vw / 2)) : this.endless ? fx0 - this.vw / 2 : Math.max(0, Math.min(WW * TS - this.vw, fx0 - this.vw / 2)), tcy = Math.max(0, Math.min(WH * TS - this.vh, fy0 - this.vh / 2 - (this.giantNear && !this.cine ? this.vh * 0.3 : 0))); // look up at a giant
    if (this.cam.x < 0 || Math.abs(tcx - this.cam.x) > 400 || Math.abs(tcy - this.cam.y) > 400) { this.cam.x = tcx; this.cam.y = tcy; }
    else { this.cam.x += (tcx - this.cam.x) * 0.18; this.cam.y += (tcy - this.cam.y) * 0.18; }
    const cx = Math.floor(this.cam.x + (Math.random() - 0.5) * this.shake), cy = Math.floor(this.cam.y + (Math.random() - 0.5) * this.shake);
    c.setTransform(dpr * this.zoom, 0, 0, dpr * this.zoom, 0, 0);
    c.imageSmoothingEnabled = false;
    const vw = this.vw, vh = this.vh;
    const ptx = (p.x + 6) / TS, pty = (p.y + 14) / TS;
    const outer = this.endless && (ptx < 0 || ptx >= WW) ? this.biome(Math.floor(ptx)) : null;
    const tgtWd = this.realm === "hueco" ? 1 : this.realm === "soul" ? 0 : outer ? (outer === "desert" ? 1 : 0) : clamp01((WW * 0.27 - ptx) / 16 + 0.5), tgtWs = this.realm !== "living" ? 0 : outer ? (outer === "snow" ? 1 : 0) : clamp01((ptx - WW * 0.73) / 16 + 0.5);
    // the sky eases from one land's colours to the next over a few seconds (at once when changing realm)
    const rdt = Math.min(0.1, Math.max(0, now - this.skyNow)), inPocket = !!this.pocket, snapSky = this.skyRealm !== this.realm || this.skyWasPocket; this.skyNow = now; this.skyRealm = this.realm; this.skyWasPocket = inPocket;
    if (!inPocket) { this.skyWd = snapSky ? tgtWd : this.skyWd + (tgtWd - this.skyWd) * Math.min(1, rdt * 0.6); this.skyWs = snapSky ? tgtWs : this.skyWs + (tgtWs - this.skyWs) * Math.min(1, rdt * 0.6); }
    const wd = inPocket ? tgtWd : this.skyWd, ws = inPocket ? tgtWs : this.skyWs; // a breach or an Inner World has its own sky
    const dr = this.daylight(), wx = this.weather, day = (dr * (1 - wd) + 0.42 * wd) * wx.dim, dn = clamp01((dr - 0.12) / 0.88);
    this.dayL = day;
    // sky
    const sunset = clamp01(1 - Math.abs(dr - 0.45) / 0.35);
    let topC = lerpC(lerpC([6, 8, 26], [86, 150, 226], dn), [120, 90, 150], sunset * 0.25);
    let botC = lerpC(lerpC([28, 22, 54], [196, 226, 246], dn), [255, 150, 90], sunset * 0.55);
    topC = lerpC(topC, [3, 3, 9], wd); botC = lerpC(botC, [40, 42, 62], wd);
    if (this.invasion) { topC = lerpC(topC, [60, 0, 8], 0.7); botC = lerpC(botC, [120, 10, 20], 0.5); }
    { // weather and place colour the sky: grey under rain and fog, violet over the corruption, warm over the dunes in a sandstorm
      const over = Math.min(1, wx.rain * 0.8 + wx.fog * 0.6 + wx.storm * 0.4), grey = [98, 104, 116].map((v) => v * (0.3 + 0.7 * dn));
      topC = lerpC(topC, grey, over * 0.75); botC = lerpC(botC, grey.map((v) => v * 1.25), over * 0.6);
      if (wx.sand) { topC = lerpC(topC, [180, 150, 100], wx.sand * 0.5); botC = lerpC(botC, [220, 190, 140], wx.sand * 0.5); }
      const lbS = this.lbiome(Math.floor(ptx));
      if (lbS === "corruption" || wx.spirit) { const k = lbS === "corruption" ? 0.55 : wx.spirit * 0.4; topC = lerpC(topC, [40, 10, 60], k); botC = lerpC(botC, [110, 50, 140], k); }
    }
    const g = c.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, rgb(topC)); g.addColorStop(1, rgb(botC));
    c.fillStyle = g; c.fillRect(0, 0, vw, vh);
    const starA = Math.max((1 - dn) * (1 - wd), wd);
    if (starA > 0.05) {
      c.fillStyle = "#ffffff";
      for (const s of this.stars) { c.globalAlpha = starA * (0.5 + 0.5 * Math.sin(now * 1.5 + (s[3] ?? 0))); c.fillRect((s[0] ?? 0) * vw, (s[1] ?? 0) * vh, s[2] ?? 1, s[2] ?? 1); }
      c.globalAlpha = 1;
    }
    if (ws > 0.05 && dn < 0.5) { // aurora over the Frozen Peaks
      for (let b = 0; b < 3; b++) {
        c.fillStyle = ["#5dffb0", "#6ad0ff", "#b98cff"][b] ?? "#ffffff"; c.globalAlpha = 0.07 * ws * (1 - dn * 2);
        for (let x = 0; x < vw; x += 10) { const yy = vh * (0.12 + b * 0.07) + Math.sin(x * 0.012 + now * 0.3 + b * 2) * 22 + Math.sin(x * 0.031 - now * 0.2) * 8; c.fillRect(x, yy, 10, 50 + Math.sin(x * 0.02 + now + b) * 18); c.fillRect(x, yy + 8, 10, 22); }
      }
      c.globalAlpha = 1;
    }
    const sa = (this.time - 0.25) * Math.PI * 2, sx = vw / 2 - Math.cos(sa) * vw * 0.45, sy = vh * 0.62 - Math.sin(sa) * vh * 0.5;
    c.globalCompositeOperation = "lighter";
    if (wd < 1 && Math.sin(sa) > -0.25) this.glow(sx, sy, 90, "#ffe9a0", 0.6 * (1 - wd));
    c.globalCompositeOperation = "source-over";
    if (wd < 1) {
      c.globalAlpha = 1 - wd;
      c.fillStyle = "#fff6cf"; c.beginPath(); c.arc(sx, sy, 18, 0, Math.PI * 2); c.fill();
      const mx = vw - sx, my = vh * 0.62 + Math.sin(sa) * vh * 0.5;
      c.fillStyle = this.invasion ? "#ff4a4a" : "#f1efe4"; c.beginPath(); c.arc(mx, my, 15, 0, Math.PI * 2); c.fill();
      c.fillStyle = this.invasion ? "#c22a2a" : "#d5d2c4"; c.fillRect(mx - 7, my - 4, 5, 4); c.fillRect(mx + 3, my + 3, 4, 3); c.fillRect(mx + 2, my - 8, 3, 3);
      c.globalAlpha = 1;
    }
    if (wd > 0) { // Hueco Mundo crescent
      c.globalAlpha = wd; c.fillStyle = "#f4f4f8"; c.beginPath(); c.arc(vw * 0.72, vh * 0.2, 26, 0, Math.PI * 2); c.fill();
      c.fillStyle = rgb(lerpC(topC, botC, 0.2)); c.beginPath(); c.arc(vw * 0.72 + 11, vh * 0.2 - 5, 23, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    }
    // clouds
    const cloudA = Math.min(0.95, (1 - wd) * (0.25 + 0.6 * day) + wx.rain * 0.4 + wx.storm * 0.3);
    if (cloudA > 0.05) {
      c.fillStyle = rgb(lerpC(lerpC([255, 255, 255], botC, 0.25), [70, 74, 86], Math.min(1, wx.rain + wx.storm * 0.5)));
      for (let i = 0; i < 7; i++) {
        const span = vw + 320, x = (((i * 397 + now * (5 + (i % 3) * 3) - cx * 0.04) % span) + span) % span - 160, y = 24 + ((i * 53) % 130) - cy * 0.02 + 20;
        c.globalAlpha = cloudA * (0.55 + (i % 3) * 0.15);
        c.fillRect(x, y, 90, 12); c.fillRect(x + 14, y - 8, 54, 10); c.fillRect(x + 30, y - 14, 26, 8); c.fillRect(x - 12, y + 5, 116, 7);
      }
      c.globalAlpha = 1;
    }
    // parallax
    const lit = (col: number[], haze: number) => rgb(lerpC(col.map((v) => v * (0.18 + 0.82 * day)), botC, haze));
    const ridge = (par: number, base: number, amp: number, col: string, off: number) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, vh + 2);
      for (let x = 0; x <= vw + 8; x += 8) { const wx = x + cx * par; c.lineTo(x, base - vnoise(wx * 0.004 + off) * amp - vnoise(wx * 0.017 + off * 3) * amp * 0.3); }
      c.lineTo(vw + 8, vh + 2); c.fill();
    };
    const vy0 = cy - (66 * TS - vh * 0.55);
    ridge(0.06, vh * 0.74 - vy0 * 0.05, 150, lit(lerpC(lerpC([110, 140, 185], [62, 64, 84], wd), [190, 208, 232], ws), 0.45), 3);
    const by = vh * 0.7 - vy0 * 0.09;
    const seiA = this.realm === "soul" ? 1 : 0;
    if (seiA > 0.02) {
      c.globalAlpha = seiA;
      const wall = lit([228, 222, 205], 0.3), roof = lit([196, 104, 58], 0.3);
      for (let i = 0; i < 10; i++) {
        const bx = (((i * 230 - cx * 0.1) % 2300) + 2300) % 2300 - 220, hh = 30 + h1(i + 2) * 80;
        c.fillStyle = wall; c.fillRect(bx, by - hh, 72, 400); c.fillRect(bx + 22, by - hh - 34, 28, 34);
        c.fillStyle = roof;
        c.beginPath(); c.moveTo(bx - 10, by - hh); c.lineTo(bx + 36, by - hh - 14); c.lineTo(bx + 82, by - hh); c.fill();
        c.beginPath(); c.moveTo(bx + 14, by - hh - 34); c.lineTo(bx + 36, by - hh - 46); c.lineTo(bx + 58, by - hh - 34); c.fill();
        c.fillStyle = "rgba(0,0,0,0.18)"; c.fillRect(bx + 10, by - hh + 14, 6, 10); c.fillRect(bx + 54, by - hh + 14, 6, 10);
      }
      c.globalAlpha = 1;
    }
    if (this.realm === "hueco") { // Las Noches
      c.globalAlpha = 1; c.fillStyle = lit([214, 214, 226], 0.3);
      const bx = (((700 - cx * 0.1) % 1500) + 1500) % 1500 - 320;
      c.beginPath(); c.arc(bx + 160, by + 70, 170, Math.PI, 0); c.fill();
      c.fillRect(bx - 40, by - 90, 18, 300); c.fillRect(bx + 350, by - 130, 22, 300); c.fillRect(bx + 300, by - 60, 14, 300); c.fillRect(bx - 80, by - 20, 30, 300);
      c.globalAlpha = 1;
    }
    const nearCol = lit(lerpC(lerpC([62, 104, 96], [128, 128, 142], wd), [150, 175, 205], ws), 0.18), nb = vh * 0.9 - vy0 * 0.12, npx = cx * 0.16;
    c.fillStyle = nearCol;
    for (let i = Math.floor(npx / 34) - 1; i * 34 - npx < vw + 40; i++) { // silhouette trees on the near hills
      if (h1(i * 7.3 + 1) < 0.3) continue;
      const wx = i * 34 + h1(i + 9) * 18, tx2 = wx - npx, th = 20 + h1(i + 50) * 26;
      const gy = nb - vnoise(wx * 0.004 + 11) * 90 - vnoise(wx * 0.017 + 33) * 27 + 3;
      if (wd > 0.5) { c.fillRect(tx2 - 1, gy - th, 2, th); c.fillRect(tx2 - 7, gy - th * 0.7, 7, 2); c.fillRect(tx2, gy - th * 0.9, 8, 2); c.fillRect(tx2 + 7, gy - th * 0.9 - 5, 2, 6); }
      else if (ws > 0.5) { c.beginPath(); c.moveTo(tx2 - 8, gy - 4); c.lineTo(tx2, gy - th - 8); c.lineTo(tx2 + 8, gy - 4); c.fill(); c.beginPath(); c.moveTo(tx2 - 6, gy - th * 0.5); c.lineTo(tx2, gy - th - 14); c.lineTo(tx2 + 6, gy - th * 0.5); c.fill(); c.fillRect(tx2 - 1, gy - 4, 2, 6); }
      else { c.fillRect(tx2 - 1.5, gy - th * 0.6, 3, th * 0.6 + 2); for (const [ox, oy, rr] of [[0, 0.8, 0.36], [-0.26, 0.62, 0.26], [0.26, 0.62, 0.26]] as const) { c.beginPath(); c.arc(tx2 + ox * th, gy - oy * th, rr * th, 0, Math.PI * 2); c.fill(); } }
    }
    ridge(0.16, nb, 90, nearCol, 11);
    if (!this.pocket && this.realm === "living") this.drawBiomeBack(vw, vh, now, cx, cy, day, dn, botC);
    if (this.inner) this.drawInnerSky(vw, vh, now, cx); // the Inner World's own sky over everything behind
    else if (this.dungeon) this.drawBreachSky(vw, vh, now, cx);

    c.translate(-cx, -cy);
    const open = this.endless || !!this.pocket;
    const x0 = open ? Math.floor(cx / TS) : Math.max(0, Math.floor(cx / TS)), x1 = open ? Math.ceil((cx + vw) / TS) : Math.min(WW - 1, Math.ceil((cx + vw) / TS));
    const y0 = Math.max(0, Math.floor(cy / TS)), y1 = Math.min(WH - 1, Math.ceil((cy + vh) / TS));
    const lights: number[][] = [[ptx, pty, this.bankai ? 10 : 6, this.bankai || this.hollow > 0 ? 0.9 : 0.55]];
    const glowTiles: number[][] = [];
    if (!this.pocket) this.drawTrees(x0, x1, y0, y1, now);
    // tiles
    for (let y = y0 - 9; y <= y1 + 9; y++) for (let x = x0 - 9; x <= x1 + 9; x++) {
      const t = this.get(x, y);
      const bl = BLOCK[t]?.light; if (bl) lights.push([x + 0.5, y + 0.5, t === STREETLAMP ? (this.isNight() ? bl[1] * 1.6 : bl[1] * 0.6) : bl[1], 0.85]);
      else if (t === WINDOW && this.isNight()) lights.push([x + 0.5, y + 0.5, 6, 0.8]);
      if (t === TORCH) lights.push([x + 0.5, y + 0.5, 10 + Math.sin(now * 9 + x * 3.1) * 0.5 + Math.sin(now * 23 + y) * 0.25, 1, 1]); // flickers else if (t === LANTERN) lights.push([x + 0.5, y + 0.5, 14, 1]); else if (t === HEART) lights.push([x + 0.5, y + 0.5, 4, 0.7]); else if (t === SHRINE || t === FURNACE || t === SHARDBLOCK || t === CRYSTALBLOCK) lights.push([x + 0.5, y + 0.5, 5, 0.7]); else if (t === CAMPFIRE || t === PAPERLAMP) lights.push([x + 0.5, y + 0.5, 11, 1]); else if (t === GARGANTA || t === SENKAIMON) lights.push([x + 0.5, y - 0.5, 9, 0.9]); else if (t === TABLET || t === RELIC || t === MOON) lights.push([x + 0.5, y + 0.5, 3, 0.6]);
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const px = x * TS, py = y * TS;
      const hh = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;
      const w = this.wallAt(x, y);
      if (w >= PWALL && !SOLID.has(t)) { // a wall a player built: its block's look, set back in shadow
        const wt = this.wallTex(w);
        if (wt) c.drawImage(wt, px, py, TS + 0.5, TS + 0.5); else { c.fillStyle = "#333"; c.fillRect(px, py, TS + 0.5, TS + 0.5); }
        if (this.solid(x, y - 1)) { c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(px, py, TS + 0.5, 3); }
      } else if (w && !SOLID.has(t)) {
        c.fillStyle = WALL_COLOR[w] ?? "#222"; c.fillRect(px, py, TS + 0.5, TS + 0.5);
        c.fillStyle = "rgba(0,0,0,0.16)";
        if (w === 3) { c.fillRect(px, py + 7, TS, 1); c.fillRect(px + (y % 2 ? 4 : 11), py, 1, 7); }
        else { c.fillRect(px + (hh % 9), py + ((hh >> 5) % 9), 6, 4); c.fillRect(px + ((hh >> 9) % 12), py + ((hh >> 13) % 12), 3, 3); }
        if (this.solid(x, y - 1)) { c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(px, py, TS + 0.5, 3); c.fillStyle = "rgba(0,0,0,0.14)"; c.fillRect(px, py + 3, TS + 0.5, 4); }
        c.fillStyle = "rgba(0,0,0,0.2)";
        if (this.solid(x - 1, y)) c.fillRect(px, py, 3, TS + 0.5);
        if (this.solid(x + 1, y)) c.fillRect(px + 13, py, 3.5, TS + 0.5);
      }
      if (t === AIR) { if (!w) { const b = this.get(x, y + 1); if (b === GRASS || b === SAND || b === SNOW) this.drawDecor(b, px, py, hh, now); } continue; }
      this.drawTile(t, x, y, px, py, hh, now);
      if (BLOCK[t]?.light || (t === WINDOW && this.isNight())) glowTiles.push([px + 8, py + 8, t]);
      if (t === SHARD || t === CRYSTAL || t === HEART || t === TORCH || t === SHRINE || t === LANTERN || t === CAMPFIRE || t === PAPERLAMP || t === FURNACE || t === SHARDBLOCK || t === CRYSTALBLOCK || t === GARGANTA || t === SENKAIMON || t === TABLET || t === RELIC || t === MOON) glowTiles.push([px + 8, py + 8, t]);
    }
    // mining crack
    if (this.mine.p > 0 && this.mine.x >= 0) {
      const mx = this.mine.x * TS, my = this.mine.y * TS, mp = this.mine.p;
      c.fillStyle = `rgba(0,0,0,${0.15 + mp * 0.3})`; c.fillRect(mx, my, TS, TS);
      c.fillStyle = "rgba(0,0,0,0.75)";
      c.fillRect(mx + 7, my + 2, 1, 5); c.fillRect(mx + 8, my + 6, 3, 1);
      if (mp > 0.33) { c.fillRect(mx + 3, my + 8, 5, 1); c.fillRect(mx + 3, my + 9, 1, 4); c.fillRect(mx + 10, my + 7, 1, 5); }
      if (mp > 0.66) { c.fillRect(mx + 11, my + 11, 3, 1); c.fillRect(mx + 5, my + 12, 1, 3); c.fillRect(mx + 2, my + 3, 4, 1); c.fillRect(mx + 12, my + 2, 1, 4); }
    }
    for (const d of this.drops) this.drawDrop(d, now);
    for (const e of this.enemies) { const hid = this.concealed(e); if (hid) c.globalAlpha = 0.1; this.drawEnemy(e, now); c.globalAlpha = 1; }
    this.drawDeaths(now);
    this.drawHazards(now);
    if (!this.pocket) for (const b of this.breachesNear(Math.floor((cx + vw / 2) / TS), Math.ceil(vw / TS / 2) + 20)) {
      const shown = this.breachShown(b); if (!shown && this.senseT <= 0) continue;
      this.drawBreach(b.x, b.y, BREACH[b.kind].mote, shown ? 1 : 0.45, now); if (shown) lights.push([b.x + 0.5, b.y + 1, 6, 0.85]);
      if (b.stars && shown) this.drawShrineMark(b, now, Math.abs(b.x - ptx) < 16 && Math.abs(b.y - pty) < 12);
    }
    if (!this.pocket) for (const v of this.vanishing) this.drawVanish(v, now);
    if (!this.pocket) for (const [key, left] of this.crateLeft) { // a fallen player's crate: their name, and how long it lasts
      const [rl, idx = ""] = key.split(":"); if (rl !== this.realm) continue;
      let x = 0, y = 0; if (idx.includes(",")) { const [a = 0, b2 = 0] = idx.split(",").map(Number); x = a; y = b2; } else { const i = Number(idx); x = i % WW; y = Math.floor(i / WW); }
      if (this.get(x, y) !== DEATH_CRATE || Math.abs(x - ptx) > 60) continue;
      const name = this.chests[key]?.name ?? "Lost belongings", cxp = x * TS + 8, cyp = y * TS - 6 + Math.sin(now * 2) * 1.5;
      c.font = "bold 8px ui-monospace, monospace"; c.textAlign = "center"; c.textBaseline = "bottom";
      const label = `${name} · ${Math.ceil(left)}s`, w = c.measureText(label).width;
      c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(Math.round(cxp - w / 2 - 3), Math.round(cyp - 10), Math.round(w + 6), 11);
      c.fillStyle = left < 10 && Math.floor(now * 4) % 2 ? "#ff5468" : "#f1ead8"; c.fillText(label, Math.round(cxp), Math.round(cyp));
      lights.push([x + 0.5, y + 0.5, 3, 0.5]);
    }
    if (this.dungeon) this.drawDungeonBits(now, lights);
    for (const n of this.npcs) {
      if (n.x < cx - 40 || n.x > cx + vw + 40) continue;
      if (Math.abs(p.x - n.x) > 8) n.face = p.x > n.x ? 1 : -1;
      lights.push([(n.x + 6) / TS, (n.y + 14) / TS, 5, 0.75]);
      const talking = this.dialog?.kind === "talk" && this.dialog.id === n.id;
      const own = n.id === "girl" && typeof document !== "undefined" ? sheetFrame("girl", talking ? "talk" : "idle", Math.floor(now * (talking ? 6 : 4) + n.x)) : null;
      if (own) drawSheet(c, own, Math.round(n.x) + 6, Math.round(n.y) + 28, n.face, sheetScale("girl")); // the lost girl, from the owner's sheet
      else if (typeof document !== "undefined") this.drawBody(n.def.look, { arm: true }, this.framed({ mode: talking ? "talk" : "idle", phase: 0, t: now + n.x * 0.37 }), Math.round(n.x) + 6, Math.round(n.y) + 1, n.face); // people talk while you talk to them
    }
    for (const gh of this.ghosts) {
      const b = bodyRects(this.look, 0, {}, { mode: "dash", phase: 0, t: 0 });
      c.save(); c.translate(Math.round(gh.x) + 6, Math.round(gh.y)); c.scale(gh.face, 1);
      c.globalAlpha = Math.min(0.6, gh.life * 2); c.fillStyle = gh.color ?? ELEMENT_COLOR[this.z.element];
      for (const q of [...b.legs, ...b.upper]) c.fillRect(q[0], q[1], q[2], q[3]);
      c.restore(); c.globalAlpha = 1;
    }
    for (const gh of this.remoteGhosts) { // other players' dash afterimages
      const o = this.others.get(gh.id);
      if (!o || o.realm !== this.realm) continue;
      const b = bodyRects(o.look, 0, {}, { mode: "dash", phase: 0, t: 0 });
      c.save(); c.translate(Math.round(gh.x) + 6, Math.round(gh.y)); c.scale(gh.face < 0 ? -1 : 1, 1);
      c.globalAlpha = Math.min(0.5, gh.life * 2); c.fillStyle = gh.color ?? "#cfe8ff";
      for (const q of gh.color ? [...b.legs, ...b.upper] : b.upper) c.fillRect(q[0], q[1], q[2], q[3]);
      c.restore(); c.globalAlpha = 1;
    }
    if (!this.pocket) for (const o of this.others.values()) if (o.realm === this.realm && !o.tr) { if (o.zz) { const fx = Math.floor((o.x - 4) / TS), fy = Math.floor((o.y + 20) / TS); if (this.get(fx, fy) === BED) { this.drawSleeper(fx, fy, o.look, now); continue; } } this.drawRemote(o, now); if (o.bt) this.drawBoat(Math.round(o.x) + 6, Math.round(o.y) + 28, o.face < 0 ? -1 : 1, now, Math.abs(o.vx ?? 0)); } // someone in their Inner World is not here
    for (const r of this.rails) this.drawRail(r, now);
    if (this.hirenT > 0 && !this.pocket) this.drawHirenPlate(Math.round(this.p.x) + 6, Math.round(this.p.y) + 30, now);
    this.drawPlayer(now);
    if (this.boat && !this.pocket) this.drawBoat(Math.round(this.p.x) + 6, Math.round(this.p.y) + 28, this.p.face, now, Math.abs(this.p.vx));
    this.drawBreath(now);
    // lighting
    for (const pr of this.projs) lights.push([pr.x / TS, pr.y / TS, 3 + pr.r / 5, 0.8]);
    for (const e of this.enemies) if (isBoss(e)) lights.push([(e.x + e.w / 2) / TS, (e.y + Math.min(60, e.h / 2)) / TS, e.kind === "grande" ? 18 : 7, e.kind === "grande" ? 1 : 0.8]);
    // a torch or lantern in hand lights the way, wherever the player goes
    const heldLight = this.heldLight();
    if (heldLight) { const hp = this.handPos(); lights.push([hp.x / TS, hp.y / TS, heldLight.reach * (0.96 + 0.04 * Math.sin(now * 11)), 1]); }
    // every other player gives light too: their own glow, a released form, and a torch or lantern in hand
    for (const o of this.others.values()) {
      if (o.realm !== this.realm || o.tr || this.pocket) continue;
      lights.push([(o.x + 6) / TS, (o.y + 14) / TS, o.form ? 10 : 6, o.form || o.mask ? 0.9 : 0.55]);
      const hl = heldLightOf(o.held);
      if (hl) { const hx = o.x + 6 + o.face * 9, hy = o.y + 19; lights.push([hx / TS, hy / TS, hl.reach * (0.96 + 0.04 * Math.sin(now * 11 + o.x)), 1]); }
    }
    const lw = x1 - x0 + 1, lh = y1 - y0 + 1;
    if (!this.light) this.light = document.createElement("canvas");
    if (this.light.width !== lw || this.light.height !== lh) { this.light.width = lw; this.light.height = lh; }
    const lc = this.light.getContext("2d");
    if (lc && lw > 0 && lh > 0) {
      const img = lc.createImageData(lw, lh);
      const emit = this.spreadLight(lights, x0, x1, y0, y1, now);
      const M = LIGHT_MARGIN, gw = lw + M * 2;
      // the dark itself has a colour: violet in Hueco Mundo, deep blue in Soul Society, near-black at home
      const [ar, ag, ab] = this.pocket ? this.pocket.tint : CAVE_TINT[this.realm], pcx = ptx, pcy = pty;
      const lbN = this.lbiome(Math.floor(ptx)), nightC = this.realm !== "living" ? [ar, ag, ab] : lbN === "corruption" ? [34, 8, 48] : lbN === "cemetery" ? [14, 16, 26] : [10, 14, 44];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        let dep = 99;
        for (let dx = -5; dx <= 5; dx++) { const d = y - (this.topAt(x + dx) ?? 0) + Math.abs(dx) * 1.2; if (d < dep) dep = d; }
        const sky = this.pocket ? this.pocket.light : day;
        let L = dep <= 0 ? sky : Math.max(0, 1 - dep / 9) * sky;
        if (dep > 0) {
          // cave ambience: underground is never pitch black right away. Rock a few blocks from you stays faintly
          // visible, and it gets darker the deeper you go; open cave air holds a little more light than rock.
          const deep = Math.max(0.035, CAVE_AMBIENT[this.realm] - dep * 0.0016);
          const near = Math.max(0, 1 - Math.hypot(x + 0.5 - pcx, y + 0.5 - pcy) / 9) * 0.16;
          const open = this.get(x, y) === AIR ? 0.03 : 0;
          L = Math.max(L, deep + open + near);
        }
        const v = emit[(y - y0 + M) * gw + (x - x0 + M)] ?? 0;
        if (v > 0) L = Math.max(L, Math.pow(Math.min(1, v / 8), 0.75));
        const t = this.get(x, y);
        if (t === CRYSTAL || t === SHARD || t === MOON) L = Math.max(L, 0.38);
        const o = ((y - y0) * lw + (x - x0)) * 4;
        if (dep <= 0 && !this.pocket) { img.data[o] = nightC[0]!; img.data[o + 1] = nightC[1]!; img.data[o + 2] = nightC[2]!; } // open air at night: blue and violet, not cave black
        else { img.data[o] = ar; img.data[o + 1] = ag; img.data[o + 2] = ab; }
        img.data[o + 3] = Math.round((1 - Math.max(0.02, Math.min(1, L))) * 255);
      }
      lc.putImageData(img, 0, 0);
      c.imageSmoothingEnabled = true;
      c.drawImage(this.light, x0 * TS - TS / 2, y0 * TS - TS / 2, lw * TS + TS, lh * TS + TS);
      c.imageSmoothingEnabled = false;
    }
    // glows and effects on top of the darkness
    const el = this.z.element, col = ELEMENT_COLOR[el];
    c.globalCompositeOperation = "lighter";
    if (heldLight) { const hp = this.handPos(); this.glow(hp.x, hp.y - 4, heldLight.reach * 4.2 + Math.sin(now * 11) * 3, heldLight.color, 0.34); }
    for (const o of this.others.values()) { const hl = o.realm === this.realm && !o.tr && !this.pocket ? heldLightOf(o.held) : null; if (hl) this.glow(o.x + 6 + o.face * 7, o.y + 8, hl.reach * 4.2 + Math.sin(now * 11 + o.x) * 3, hl.color, 0.34); }
    for (const gt of glowTiles) {
      const t = gt[2], gx = gt[0] ?? 0, gy = gt[1] ?? 0;
      if (t === LANTERN) this.glow(gx, gy, 58, "#7fe6ff", 0.36);
      else if (t === TORCH) this.glow(gx, gy - 3, 44 + Math.sin(now * 9 + gx) * 3, "#ff9a3a", 0.38);
      else if (t === CAMPFIRE || t === PAPERLAMP) this.glow(gx, gy, 50 + (t === CAMPFIRE ? Math.sin(now * 9 + gx) * 4 : 0), "#ff9a3a", 0.36);
      else if (t === FURNACE) this.glow(gx, gy, 20, "#ff7a2b", 0.3);
      else if (t === SHARDBLOCK) this.glow(gx, gy, 18, "#5fd4ff", 0.22);
      else if (t === CRYSTALBLOCK) this.glow(gx, gy, 18, "#c69bff", 0.24);
      else if (t === SHARD) this.glow(gx, gy, 15, "#5fd4ff", 0.22 + Math.sin(now * 2 + gx * 0.3) * 0.06);
      else if (t === CRYSTAL) this.glow(gx, gy, 16, "#c69bff", 0.25 + Math.sin(now * 2 + gy * 0.3) * 0.06);
      else if (t === HEART) this.glow(gx, gy, 26, "#ff5d8f", 0.45 + Math.sin(now * 3) * 0.12);
      else if (t === GARGANTA) this.glow(gx, gy - 14, 64 + Math.sin(now * 2) * 6, "#a45cff", 0.5);
      else if (t === SENKAIMON) this.glow(gx, gy - 14, 64 + Math.sin(now * 2) * 6, "#ffe9a0", 0.5);
      else if (t === MOON) this.glow(gx, gy, 15, "#cfd6ff", 0.2 + Math.sin(now * 2 + gx * 0.3) * 0.06);
      else if (t === TABLET) this.glow(gx, gy, 20, "#9fe8ff", 0.16 + Math.sin(now * 2) * 0.05);
      else if (t === RELIC) this.glow(gx, gy, 18, "#ffd98a", 0.3);
      else if (t === WINDOW) this.glow(gx, gy, 22, "#ffd27a", 0.3);
      else if (t !== undefined && BLOCK[t]?.light) { const [lc, lr] = BLOCK[t]!.light!; this.glow(gx, gy, lr * 5 * (t === STREETLAMP && this.isNight() ? 1.5 : 1), lc, 0.22 + Math.sin(now * 2 + gx * 0.2) * 0.04); }
      else this.glow(gx, gy, 30, "#ff3050", 0.3);
    }
    for (const d of this.drops) this.glow(d.x, d.y, 11, ITEM_COLOR[d.item], 0.35);
    if (this.bankai || this.hollow > 0) this.glow(p.x + 6, p.y + 14, 46 + Math.sin(now * 10) * 4, this.hollow > 0 ? "#ff2347" : col, 0.4);
    for (const o of this.others.values()) if (o.realm === this.realm && !o.tr && !this.pocket && (o.form || o.mask)) this.glow(o.x + 6, o.y + 14, 40 + Math.sin(now * 10) * 4, o.mask ? "#ff2347" : "#c9d4ff", 0.35);
    for (const pr of this.projs) this.glow(pr.x, pr.y, pr.r * 3.2, pr.color, 0.6);
    if (!this.pocket) this.drawAtmosphere(cx, cy, vw, vh, now, dn, sunset);
    c.globalCompositeOperation = "source-over";
    // eyes that shine in the dark: yellow while unaware, red once they have seen you
    for (const e of this.enemies) {
      if (e.hurt > 0 || this.lookOf(e) || e.kind === "kyoru" || e.kind === "fischer" || e.kind === "spirit") continue; // drawn sprites have their own eyes
      const ec = e.aggro ? "#ff3838" : "#ffd23c", mx = e.x + e.w / 2;
      const eyes = e.kind === "grande" ? (e.state === 9 ? [] : [[-3.5, 22.5], [5.5, 22.5]]) : e.kind === "adjuchas" ? [[15.5, 7.5]] : e.kind === "brute" ? [[11.5, 5.5]] : e.kind === "menos" ? [[-5, 18], [6, 18]] : e.kind === "boss" ? [[-3.5, 5.5], [3.5, 5.5]] : e.kind === "flyer" ? [[3.5, 4.5]] : e.kind === "leaper" ? [[11.5, 5.5]] : e.kind === "caster" ? [[2.5, 3.5]] : [[7.5, 3.5]];
      for (const [ox = 0, oy = 0] of eyes) { this.glow(mx + ox * e.face, e.y + oy, 6, ec, 0.8); c.fillStyle = ec; c.fillRect(mx + ox * e.face - 1, e.y + oy - 1, 2, 2); }
    }
    this.drawNameTags();
    // sword trail
    if (p.swing > 0 && this.hotbar[this.sel] === "sword") {
      const sh = this.unlocked.has("shikai"), t = 1 - p.swing / p.swingDur, e = 1 - (1 - t) ** 3, d = p.swingDir * p.face;
      const rad = (sh ? 46 : 34) * (this.bankai ? 1.3 : 1) * (p.combo === 2 ? 1.25 : 1);
      const a1 = p.swingA + d * (-1.4 + 2.8 * e), a0 = p.swingA + d * (-1.4 + 2.8 * Math.max(0, e - 0.55));
      const ox = p.x + 6, oy = p.y + 12;
      c.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        c.globalAlpha = [0.25, 0.45, 0.9][i] ?? 1; c.strokeStyle = i === 2 ? "#ffffff" : sh ? col : "#dfe6f0"; c.lineWidth = [11, 6, 1.5][i] ?? 1;
        c.beginPath(); c.arc(ox, oy, rad - i * 1.5, a0, a1, d < 0); c.stroke();
      }
      c.globalAlpha = 1;
    }
    for (const pr of this.projs) {
      const ang = Math.atan2(pr.vy, pr.vx);
      c.save(); c.translate(pr.x, pr.y); c.rotate(ang); c.fillStyle = pr.color;
      if (pr.shape === "wave") {
        c.globalAlpha = 0.9; c.beginPath(); c.ellipse(0, 0, pr.r * 0.7, pr.r * 1.7, 0, -Math.PI / 2, Math.PI / 2); c.ellipse(-pr.r * 0.5, 0, pr.r * 0.5, pr.r * 1.7, 0, Math.PI / 2, -Math.PI / 2, true); c.fill();
        c.fillStyle = "#fff"; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(0, 0, pr.r * 0.5, pr.r * 1.45, 0, -Math.PI / 2, Math.PI / 2); c.ellipse(-pr.r * 0.2, 0, pr.r * 0.45, pr.r * 1.45, 0, Math.PI / 2, -Math.PI / 2, true); c.fill();
      } else if (pr.shape === "beam") {
        c.globalAlpha = 0.5; c.fillRect(-70, -3, 76, 6); c.globalAlpha = 1; c.fillStyle = "#fff"; c.fillRect(-60, -1, 66, 2);
      } else if (pr.shape === "arrow") { // a real arrow: head, shaft, fletching; spirit arrows glow and leave a trail
        const spirit = !pr.grav, full = pr.r >= 5, L = full ? 20 : 16;
        if (spirit) {
          for (let i = 1; i <= 5; i++) { c.globalAlpha = 0.16 * (6 - i) / 5 * (full ? 1.6 : 1); c.fillRect(-L - i * 7, -1.5, 7, 3); }
          c.globalAlpha = 0.55; c.fillRect(-L, -2, L, 4); c.globalAlpha = 1;
          c.fillStyle = "#ffffff"; c.fillRect(-L, -0.6, L, 1.2);
          c.fillStyle = pr.color; c.beginPath(); c.moveTo(6, 0); c.lineTo(-1, -4); c.lineTo(-1, 4); c.closePath(); c.fill();
          c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(4, 0); c.lineTo(0, -1.8); c.lineTo(0, 1.8); c.closePath(); c.fill();
          c.fillStyle = pr.color; c.fillRect(-L - 1, -3, 4, 1.2); c.fillRect(-L - 1, 1.8, 4, 1.2);
          if (full) { c.globalAlpha = 0.6; c.strokeStyle = "#ffffff"; c.lineWidth = 1; c.beginPath(); c.arc(1, 0, 5, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
        } else {
          c.fillStyle = "#8a5a2f"; c.fillRect(-L, -0.75, L, 1.5);
          c.fillStyle = "#c3c9d4"; c.beginPath(); c.moveTo(5, 0); c.lineTo(-1, -3); c.lineTo(-1, 3); c.closePath(); c.fill();
          c.fillStyle = "#f4f1e8"; c.fillRect(-L - 1, -3, 5, 2); c.fillRect(-L - 1, 1, 5, 2); c.fillStyle = "#c8102e"; c.fillRect(-L + 1, -3, 1, 2); c.fillRect(-L + 1, 1, 1, 2);
        }
      } else {
        c.beginPath(); c.arc(0, 0, pr.r, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fff"; c.globalAlpha = 0.8; c.beginPath(); c.arc(0, 0, pr.r * 0.5, 0, Math.PI * 2); c.fill();
      }
      c.restore(); c.globalAlpha = 1;
    }
    for (const pa of this.parts) { c.globalAlpha = Math.min(1, pa.life * 2.5); c.fillStyle = pa.color; c.fillRect(pa.x - pa.s / 2, pa.y - pa.s / 2, pa.s, pa.s); }
    this.drawLeaves();
    c.globalAlpha = 1;
    // enemy bars and binds
    for (const e of this.enemies) {
      if (e.bind > 0) {
        c.fillStyle = "#ffe680"; c.globalAlpha = 0.85; const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
        for (let i = 0; i < 6; i++) { c.save(); c.translate(ex, ey); c.rotate((i / 6) * Math.PI * 2 + 0.3); c.fillRect(4, -2, e.w * 0.5 + 12, 4); c.restore(); }
        c.globalAlpha = 1;
      }
      if (this.concealed(e)) continue;
      if (e.hp < e.max && !isBoss(e)) { c.fillStyle = "#000"; c.fillRect(e.x - 1, e.y - 8, e.w + 2, 4); c.fillStyle = "#e0253f"; c.fillRect(e.x, e.y - 7, e.w * Math.max(0, e.hp / e.max), 2); }
      this.drawGuardState(e, now);
      if (e.el) this.drawElite(e, now);
      if ((e.mark ?? 0) > 0) { const mx = e.x + e.w / 2, my = e.y - 16 - Math.sin(now * 0.008) * 2; c.fillStyle = "#8fd8ff"; c.fillRect(mx - 1, my - 5, 2, 10); c.fillRect(mx - 5, my - 1, 10, 2); c.fillStyle = "#ffffff"; c.fillRect(mx - 1, my - 1, 2, 2); }
    }
    if (this.senseT > 0) this.drawSense(now, cx, cy, vw, vh);
    c.font = "bold 9px 'Pixel Digits', 'Pixelify Sans', monospace"; c.textAlign = "center"; c.lineWidth = 2; c.strokeStyle = "#000";
    for (const t of this.texts) { c.globalAlpha = Math.min(1, t.life * 3); c.strokeText(t.text, t.x, t.y); c.fillStyle = t.color; c.fillText(t.text, t.x, t.y); }
    c.globalAlpha = 1;
    // spoken lines: over the speaker (bosses move, so the line follows the boss that said it)
    c.font = "bold 10px 'Pixel Digits', 'Pixelify Sans', monospace";
    for (const q of this.speech) {
      if (this.cine?.kind === "girl" || this.cine?.kind === "mask") continue; // shown as a subtitle under the picture instead
      const b = this.enemies.find((e) => isBoss(e) && Math.abs(e.x + e.w / 2 - q.x) < 400);
      const x = b ? b.x + b.w / 2 : q.x, y = (b ? b.y : q.y) - 14, w = c.measureText(q.text).width + 10;
      c.globalAlpha = Math.min(1, q.life * 2);
      c.fillStyle = "rgba(10,6,20,0.82)"; c.fillRect(x - w / 2, y - 11, w, 15);
      c.fillStyle = q.style === "spirit" ? "#bfe9ff" : q.style === "kyoru" ? "#e2c4ff" : q.style === "girl" ? "#f4e8ff" : q.style === "menos" ? "#c0a8ff" : "#ff9ac0";
      c.fillText(q.text, x, y);
    }
    c.globalAlpha = 1;
    for (const n of this.npcs) { // names, and a mark over anyone with a quest to give (!) or to finish (?)
      if (n.x < cx - 40 || n.x > cx + vw + 40) continue;
      const mark = questsDue(n.id, this.story).some((q) => questReady(q, this.story, this.inv)) ? "?" : questsOffered(n.id, this.story).length ? "!" : "";
      if (mark) { c.font = "bold 13px 'Pixel Digits', 'Pixelify Sans', monospace"; const my = n.y - 15 + Math.sin(now * 4) * 2; c.strokeText(mark, n.x + 6, my); c.fillStyle = mark === "?" ? "#7dffa0" : "#ffd23c"; c.fillText(mark, n.x + 6, my); }
      if (Math.hypot(n.x - p.x, n.y - p.y) < 150) { c.font = "bold 8px 'Pixel Digits', 'Pixelify Sans', monospace"; c.strokeText(n.def.name, n.x + 6, n.y - 4); c.fillStyle = "#ffffff"; c.fillText(n.def.name, n.x + 6, n.y - 4); }
    }
    // cursor tile highlight
    const a = this.aim(), slot = this.hotbar[this.sel];
    if (slot && (toolOf(slot) || (slot !== "sword" && slot !== "pick" && PLACE[slot] !== undefined))) { c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 1; c.strokeRect(Math.floor(a.wx / TS) * TS + 0.5, Math.floor(a.wy / TS) * TS + 0.5, TS - 1, TS - 1); }
    if (slot === "hammer") { // the Builder's Hammer: a see-through preview of the wall it would place, or the wall it would take down
      const hx = Math.floor(a.wx / TS), hy = Math.floor(a.wy / TS), hc = this.hammerCell, w = hc ? WALL_OF[hc.id as Item] : undefined;
      if (w !== undefined) { const ok = !this.wallSpot(hx, hy), wt = this.wallTex(w); c.globalAlpha = ok ? 0.55 : 0.25; if (wt) c.drawImage(wt, hx * TS, hy * TS); c.globalAlpha = 1; c.strokeStyle = ok ? "rgba(125,255,160,0.9)" : "rgba(255,90,110,0.9)"; c.strokeRect(hx * TS + 0.5, hy * TS + 0.5, TS - 1, TS - 1); }
      else { const ww = this.wallAt(hx, hy); c.strokeStyle = ww >= PWALL ? "rgba(255,210,60,0.9)" : "rgba(255,255,255,0.35)"; c.strokeRect(hx * TS + 0.5, hy * TS + 0.5, TS - 1, TS - 1); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const W = this.canvas.width, H = this.canvas.height;
    const edge = (inner: number, color: string) => {
      const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * inner, W / 2, H / 2, Math.hypot(W, H) * 0.6);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, color);
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
    };
    edge(0.45, "rgba(0,0,0,0.5)");
    const low = 1 - p.hp / (this.maxHp * 0.3);
    if (low > 0) edge(0.3, `rgba(200,0,20,${(low * (0.4 + Math.sin(now * 6) * 0.12)).toFixed(3)})`);
    if (this.flash > 0) { c.fillStyle = `rgba(255,255,255,${Math.min(0.7, this.flash)})`; c.fillRect(0, 0, W, H); }
    if (this.cine) { // letterbox bars slide in; the title rises in the last part
      const k = 1 - this.cine.t / this.cine.dur, bar = H * 0.11 * Math.min(1, k * 5, this.cine.t * 3);
      this.drawCineArt(W, H, k);
      const line = (this.cine.kind === "girl" || this.cine.kind === "mask") ? this.speech[this.speech.length - 1] : undefined;
      if (line) { // the spoken line, as a subtitle under the picture
        const fs = Math.round(Math.min(W / 40, 22));
        c.save(); c.globalAlpha = Math.min(1, line.life * 2); c.textAlign = "center"; c.font = `bold ${fs}px 'Pixel Digits', 'Pixelify Sans', monospace`;
        c.lineWidth = 5; c.strokeStyle = "#0a0612"; c.strokeText(line.text, W / 2, H * 0.69);
        c.fillStyle = line.style === "girl" ? "#f4e8ff" : "#ff9ac0"; c.fillText(line.text, W / 2, H * 0.69); c.restore();
      }
      c.fillStyle = "#000"; c.fillRect(0, 0, W, bar); c.fillRect(0, H - bar, W, bar);
      const tk = clamp01((k - 0.5) / 0.2);
      if (tk > 0) {
        const fs = Math.round(Math.min(W / 22, 46) * (window.devicePixelRatio || 1) / (window.devicePixelRatio || 1));
        c.globalAlpha = tk * Math.min(1, this.cine.t * 3); c.textAlign = "center";
        c.font = `bold ${fs}px 'Pixel Digits', 'Pixelify Sans', monospace`; c.lineWidth = 6; c.strokeStyle = "#12051f"; c.strokeText(this.cine.title, W / 2, H * 0.78);
        c.fillStyle = "#e9d6ff"; c.fillText(this.cine.title, W / 2, H * 0.78);
        c.globalAlpha = 1;
      }
    }
  }

  // ---------- trees ----------
  /** Trees found in each column (cleared when blocks near it change). */
  treeCols = new Map<number, TreeRef[]>();
  private treeImgs = new Map<string, { trunk: HTMLCanvasElement; tp: Pix; crown: HTMLCanvasElement | null; cp: Pix | null }>();
  /** Crowns shaking from an axe: by trunk column. */
  treeShake = new Map<number, { t: number; dir: number }>();
  felled: { kind: TreeKind; h: number; v: number; x: number; y: number; dir: number; t: number; crown: boolean }[] = [];
  leaves: { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; ph: number }[] = [];
  /** Wind: -1 (west) to 1 (east), always changing; gusts now and then. */
  wind = 0.3; windT = 0; gust = 0;
  variant(x: number) { return (Math.imul(x + 1, 2654435761) ^ this.seed) >>> 0 & 3; }
  private h01(x: number, k: number) { const n = Math.imul(x * 7919 + k * 104729, 2246822519) ^ Math.imul(this.seed + k, 3266489917); return ((n ^ (n >>> 15)) >>> 0) / 4294967295; }
  /** What kind of tree stands at column x (trunk tile t, crown tile leaf). The world was generated with three
   *  kinds of tree; their kinds now come from the place, the leaves and the column, the same on every visit. */
  kindAt(x: number, y: number, t: number, leaf: number, base: number): TreeKind {
    if (this.realm === "hueco") return "hueco";
    const lb = this.lbiome(x);
    if (lb && t !== QUARTZ) { // the new biomes choose their own trees
      const u = this.h01(x, 7), tall = base - y + 1;
      if (leaf === PINE) return lb === "snow" || lb === "mountain" && base < 40 ? "snowpine" : "pine";
      if (leaf === SAKURA) return "cherry";
      switch (lb) {
        case "corruption": return "corrupt";
        case "coast": case "desert": return "palm";
        case "cemetery": return u < 0.45 ? "dark" : u < 0.75 ? "willow" : "dead";
        case "village": return u < 0.5 ? "autumn" : u < 0.8 ? "dead" : "oak";
        case "river": return u < 0.6 ? "willow" : "oak";
        case "plains": return this.h01(Math.floor(x / 150), 5) < 0.4 ? "autumn" : u < 0.7 ? "oak" : "birch";
        case "forest": return this.h01(Math.floor(x / 64), 3) < 0.25 ? "dark" : u < 0.32 ? "oak" : u < 0.52 ? "birch" : u < 0.66 ? "bushy" : u < 0.78 ? "willow" : tall >= 8 ? "ancient" : "autumn";
        case "snow": case "mountain": return "snowpine";
        default: return u < 0.6 ? "oak" : "birch";
      }
    }
    if (t === QUARTZ) return "dead"; // the bleached trees of the Living World's dunes
    if (leaf === PINE) return this.biome(x) === "snow" ? "snowpine" : "pine";
    if (leaf === SAKURA) return this.realm === "soul" ? "spirit" : "cherry";
    if (this.realm === "soul") return "spirit";
    if (this.biome(x) === "snow") return "snowpine";
    if (this.h01(Math.floor(x / 64), 3) < 0.2) return "dark"; // dark groves, a few dozen blocks wide
    const u = this.h01(x, 7), tall = base - y + 1;
    return u < 0.42 ? "oak" : u < 0.62 ? "birch" : u < 0.78 ? "bushy" : u < 0.86 ? "pine" : u < 0.92 ? "dead" : tall >= 8 ? "ancient" : "oak";
  }
  woodOf(k: TreeKind): Item { return TREE[k].wood as Item; }
  /** The tree whose trunk has its lowest block at (x, base), if there is one. */
  private treeAtBase(x: number, base: number): TreeRef | null {
    const t = this.get(x, base);
    if (t !== LOG && t !== QUARTZ) return null;
    let top = base;
    while (this.get(x, top - 1) === t) top--;
    let leaf = 0, side = false;
    for (let yy = top - 4; yy <= top + 2 && !leaf; yy++) for (let xx = x - 3; xx <= x + 3; xx++) { const q = this.get(xx, yy); if (FOLIAGE.has(q)) { leaf = q; break; } if (q === QUARTZ && xx !== x) side = true; }
    const kind = this.kindAt(x, top, t, leaf, base);
    return { kind, h: base - top + 1, top, base, crown: !!leaf || side || (kind === "hueco" && base - top >= 2) };
  }
  /** The tree a trunk block belongs to. */
  treeOfTile(x: number, y: number): TreeRef | null {
    const t = this.get(x, y);
    if (t !== LOG && t !== QUARTZ) return null;
    let base = y;
    while (this.get(x, base + 1) === t) base++;
    return this.treeAtBase(x, base);
  }
  /** Every tree with its trunk in column x. */
  treesIn(x: number): TreeRef[] {
    let list = this.treeCols.get(x);
    if (list) return list;
    list = [];
    for (let y = 1; y < WH - 1; y++) {
      const t = this.inCore(x) ? this.tiles[y * WW + x] : this.get(x, y);
      if ((t === LOG || t === QUARTZ) && this.get(x, y + 1) !== t && this.solid(x, y + 1)) { const tr = this.treeAtBase(x, y); if (tr) list.push(tr); }
    }
    this.treeCols.set(x, list);
    return list;
  }
  /** One swing of an axe into a trunk: the tree shakes, leaves and chips fly. */
  chop(tx: number, ty: number) {
    const dir = Math.sign(tx * TS + 8 - (this.p.x + 6)) || 1;
    if (this.treeOfTile(tx, ty)) this.fx({ k: "c", x: tx, y: ty, dir });
    this.chopFx(tx, ty, dir);
  }
  /** How a chop looks (also for another player's chop). */
  chopFx(tx: number, ty: number, dir: number) {
    const tr = this.treeOfTile(tx, ty);
    if (!tr) return;
    const info = TREE[tr.kind];
    this.treeShake.set(tx, { t: 0.35, dir });
    this.sfxChop(tr.kind, 1);
    for (let i = 0; i < 5; i++) this.parts.push({ x: tx * TS + 8 - dir * 5, y: ty * TS + 6 + i * 2, vx: -dir * (40 + Math.random() * 90), vy: -60 - Math.random() * 90, life: 0.45, color: info.bark, s: 2, g: 500 });
    const lc = leafColors(tr.kind, this.landSeason());
    if (tr.crown && lc.length) for (let i = 0; i < 4; i++) this.addLeaf(tx * TS + 8 + (Math.random() - 0.5) * 40, (tr.top - 1) * TS + Math.random() * 30, lc);
  }
  sfxChop(k: TreeKind, v: number) {
    if (this.sfx.muted) return;
    const f = TREE[k].chop;
    this.sfx.tone("square", f, f * 0.45, 0.07, 0.035 * v); this.sfx.tone("triangle", f * 2.2, f, 0.04, 0.02 * v);
  }
  addLeaf(x: number, y: number, cols: string[]) {
    if (this.leaves.length >= 90) return; // a cap keeps it cheap
    const life = 4 + Math.random() * 3;
    this.leaves.push({ x, y, vx: this.wind * 30, vy: 8 + Math.random() * 10, life, max: life, c: cols[Math.floor(Math.random() * cols.length)] ?? "#3f9c45", ph: Math.random() * 6.28 });
  }
  updateTrees(dt: number) {
    // wind: slow swells, gusts now and then, stronger on the peaks and dunes, calm in Hueco Mundo's dead air
    this.windT += dt;
    if (this.gust <= 0 && Math.random() < dt * 0.04) this.gust = 3 + Math.random() * 3;
    this.gust = Math.max(0, this.gust - dt);
    const b = this.biome(Math.floor(this.p.x / TS)), place = this.realm === "hueco" ? 0.35 : b === "snow" ? 1.4 : b === "desert" ? 1.1 : this.realm === "soul" ? 0.7 : 0.9;
    const target = (Math.sin(this.windT * 0.07) * 0.55 + Math.sin(this.windT * 0.23 + 2) * 0.3 + (this.gust > 0 ? Math.sign(Math.sin(this.windT * 0.07) || 1) * 0.8 : 0)) * place * (1 + this.weather.wind * 1.6);
    this.wind += (target - this.wind) * Math.min(1, dt * 1.5);
    for (const [k, s] of this.treeShake) { s.t -= dt; if (s.t <= 0) this.treeShake.delete(k); }
    for (const f of this.felled) {
      f.t += dt;
      if (f.t > 1.05 && f.t - dt <= 1.05) { // it lands: a thud and a burst of leaves
        this.shake = Math.min(10, this.shake + 3); this.sfxChop(f.kind, 1.4);
        const info = TREE[f.kind], len = f.h * TS, lc = leafColors(f.kind, this.landSeason());
        for (let i = 0; i < 18 && lc.length && f.crown; i++) this.addLeaf(f.x * TS + 8 + f.dir * (len * 0.6 + Math.random() * len * 0.6), f.y * TS - 10 - Math.random() * 20, lc);
        for (let i = 0; i < 10; i++) this.parts.push({ x: f.x * TS + 8 + f.dir * Math.random() * len, y: f.y * TS - 4, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 140, life: 0.6, color: info.bark, s: 2, g: 500 });
      }
    }
    this.felled = this.felled.filter((f) => f.t < 1.6);
    // falling leaves from trees on screen
    if (this.vw > 0) {
      const x0 = Math.floor(this.cam.x / TS) - 2, x1 = Math.ceil((this.cam.x + this.vw) / TS) + 2, ytop = this.cam.y / TS - 12, ybot = (this.cam.y + this.vh) / TS + 14;
      const sea = this.landSeason(), shedMul = (1 + Math.abs(this.wind) * 2.5) * (sea === "autumn" ? 4 : sea === "spring" ? 1.5 : 1); // autumn: leaves come down all the time
      for (let x = x0; x <= x1; x++) for (const tr of this.treesIn(x)) {
        if (!tr.crown || tr.base < ytop || tr.top > ybot) continue;
        const info = TREE[tr.kind], lc = leafColors(tr.kind, sea);
        if (lc.length && Math.random() < Math.max(info.shed, sea === "autumn" ? 0.05 : 0) * shedMul * dt) this.addLeaf(x * TS + 8 + (Math.random() - 0.5) * 50, (tr.top + 1) * TS + Math.random() * tr.h * 6, lc);
      }
    }
    for (const l of this.leaves) {
      l.ph += dt * 3;
      l.vx += (this.wind * 45 - l.vx) * dt * 1.2;
      l.x += (l.vx + Math.sin(l.ph) * 14) * dt; l.y += (l.vy + Math.cos(l.ph * 0.7) * 6) * dt;
      l.life -= dt;
      if (this.solid(Math.floor(l.x / TS), Math.floor((l.y + 1) / TS))) { l.vy = 0; l.vx *= 0.9; l.life = Math.min(l.life, 1.2); } // settles, then fades
    }
    this.leaves = this.leaves.filter((l) => l.life > 0);
  }
  /** The season on open ground: snow lying in winter (never on the dunes), fallen leaves in autumn, little flowers in
   *  spring. Drawn over the block only; the land itself never changes. The snow biome is snowy all year anyway. */
  private drawSeasonTop(t: number, x: number, px: number, py: number, h: number) {
    const sea = this.season();
    if (sea === "summer" || t === SNOW || !SOLID.has(t)) return;
    const c = this.ctx, grassy = t === GRASS || TURFS.has(t);
    if (sea === "winter") {
      if (this.biome(x) === "desert") return;
      c.fillStyle = "#f4f8fc"; c.fillRect(px, py - 2, TS + 0.5, 4);
      c.fillStyle = "#ffffff"; c.fillRect(px, py - 2, TS + 0.5, 1);
      c.fillStyle = "#dfe9f2"; c.fillRect(px + (h % 7), py + 2, 4 + (h >> 3) % 4, 1); c.fillRect(px + 9 + ((h >> 5) % 5), py + 2, 2, 1); // a ragged lower edge
      c.fillStyle = "#ffffff"; for (let i = 0; i < 3; i++) c.fillRect(px + ((h >> (i * 4)) % 15), py - 3, 2, 1); // little drifts
      return;
    }
    if (!grassy) return;
    if (sea === "autumn") { // fallen leaves in the grass
      const cols = ["#c45a22", "#e08a30", "#b0301c", "#f0c050"];
      for (let i = 0; i < 4; i++) { c.fillStyle = cols[(h >> (i * 2)) % 4] ?? "#c45a22"; c.fillRect(px + ((h >> (i * 4 + 1)) % 14), py - 1 + ((h >> (i + 9)) % 2), 2, 1); }
      return;
    }
    if ((h >> 6) % 3 === 0) { // spring: a few small flowers on stems
      const cols = ["#ffd0e4", "#ffffff", "#ffe066", "#c69bff"];
      for (let i = 0; i < 2; i++) { const fx = px + 2 + ((h >> (i * 5 + 2)) % 12); c.fillStyle = "#3f9335"; c.fillRect(fx, py - 3, 1, 3); c.fillStyle = cols[(h >> (i * 3 + 11)) % 4] ?? "#ffffff"; c.fillRect(fx - 1, py - 4, 3, 1); c.fillRect(fx, py - 5, 1, 3); c.fillStyle = "#ffd23c"; c.fillRect(fx, py - 4, 1, 1); }
    }
  }
  /** A tree's pixel art as images (made once per kind, height and variant). */
  private treeImg(kind: TreeKind, h: number, v: number) {
    const season = this.landSeason(), key = `${kind}:${h}:${v}:${season}`;
    let im = this.treeImgs.get(key);
    if (im) return im;
    const toCanvas = (p: Pix) => {
      const cv = document.createElement("canvas"); cv.width = p.w; cv.height = p.h;
      const g = cv.getContext("2d"); if (g) g.putImageData(new ImageData(p.data, p.w, p.h), 0, 0);
      return cv;
    };
    const tp = paintTrunk(kind, h, v), cp = paintCrown(kind, h, v, season);
    im = { trunk: toCanvas(tp), tp, crown: toCanvas(cp), cp };
    this.treeImgs.set(key, im);
    return im;
  }
  drawTrees(x0: number, x1: number, y0: number, y1: number, now: number) {
    if (typeof document === "undefined") return;
    const c = this.ctx, t = now;
    for (let x = x0 - 5; x <= x1 + 5; x++) for (const tr of this.treesIn(x)) {
      if (tr.base < y0 - 1 || tr.top > y1 + 14) continue;
      const v = this.variant(x), im = this.treeImg(tr.kind, tr.h, v), bx = x * TS + 8, gy = (tr.base + 1) * TS;
      c.drawImage(im.trunk, bx - im.tp.ox, gy - im.tp.oy);
      if (!tr.crown) { c.fillStyle = TREE[tr.kind].bark; c.fillRect(bx - 4, gy - tr.h * TS, 8, 2); continue; } // a stump
      const sh = this.treeShake.get(x), info = TREE[tr.kind];
      const sway = info.sway * this.wind * (0.65 + 0.35 * Math.sin(t * 1.6 + x * 0.9)) + (sh ? sh.dir * Math.sin(sh.t * 60) * 3 * (sh.t / 0.35) : 0);
      if (im.crown && im.cp) c.drawImage(im.crown, Math.round(bx - im.cp.ox + sway), gy - tr.h * TS - im.cp.oy);
    }
    // trees on their way down: the whole tree tips over its cut, faster and faster
    for (const f of this.felled) {
      const im = this.treeImg(f.kind, f.h, f.v), a = Math.min(Math.PI / 2, (f.t * f.t) * 1.45) * f.dir;
      c.save(); c.globalAlpha = f.t > 1.05 ? Math.max(0, 1 - (f.t - 1.05) / 0.5) : 1;
      c.translate(f.x * TS + 8, f.y * TS); c.rotate(a);
      c.drawImage(im.trunk, -im.tp.ox, -im.tp.oy);
      if (f.crown && im.crown && im.cp) c.drawImage(im.crown, -im.cp.ox, -f.h * TS - im.cp.oy);
      c.restore();
    }
  }
  drawLeaves() {
    const c = this.ctx;
    for (const l of this.leaves) {
      c.globalAlpha = Math.min(1, l.life / 1.2, (l.max - l.life) * 4);
      c.fillStyle = l.c;
      const flip = Math.sin(l.ph) > 0;
      c.fillRect(Math.round(l.x), Math.round(l.y), flip ? 2 : 3, flip ? 2 : 1);
      if (flip) c.fillRect(Math.round(l.x) + 1, Math.round(l.y) - 1, 1, 1);
    }
    c.globalAlpha = 1;
  }
  drawTile(t: number, x: number, y: number, px: number, py: number, h: number, now: number) {
    const c = this.ctx, artItem = TILE_ART[t];
    if (DOORS.has(t)) return this.drawDoor(t, x, y, px, py);
    if (t === BED && this.get(x + 1, y) === FUTON_R) { // the left half of a two-block futon: mat, pillow, the blanket's edge
      c.fillStyle = "#f4f1e8"; c.fillRect(px, py + 14, TS + 0.5, 2); c.fillStyle = "#cfc9b8"; c.fillRect(px, py + 15, TS + 0.5, 1);
      c.fillStyle = "#f4f1e8"; c.fillRect(px + 1, py + 10, 8, 4); c.fillStyle = "#cfc9b8"; c.fillRect(px + 1, py + 13, 8, 1); c.fillRect(px + 2, py + 11, 1, 1);
      c.fillStyle = "#8a2638"; c.fillRect(px + 9, py + 10, 7.5, 4); c.fillStyle = "#c8546a"; c.fillRect(px + 9, py + 10, 7.5, 1); c.fillRect(px + 12, py + 12, 2, 1);
      return;
    }
    if (t === RELIC) return this.drawArt("relic", px, py);
    if (t === TABLET) {
      c.fillStyle = "#5e5b50"; c.fillRect(px + 2, py + 2, 12, 14); c.fillStyle = "#8d8a7a"; c.fillRect(px + 3, py + 1, 10, 14); c.fillStyle = "#a9a695"; c.fillRect(px + 3, py + 1, 10, 1);
      c.fillStyle = "#9fe8ff"; c.fillRect(px + 5, py + 4, 6, 1); c.fillRect(px + 5, py + 7, 4, 1); c.fillRect(px + 5, py + 10, 6, 1); c.fillRect(px + 10, py + 7, 1, 1);
      return;
    }
    if (t === GARGANTA) { // a ragged black tear with teeth of light, taller than the player
      const w = (yy: number) => 3 + 9 * Math.sin(Math.PI * (yy + 34) / 50) + Math.sin(yy * 0.9 + now * 3) * 1.5;
      c.fillStyle = "#a45cff"; c.beginPath(); c.moveTo(px + 8, py - 36);
      for (let yy = -34; yy <= 16; yy += 5) c.lineTo(px + 8 + w(yy) + 2 + (yy % 10 ? 3 : 0), py + yy);
      for (let yy = 16; yy >= -34; yy -= 5) c.lineTo(px + 8 - w(yy) - 2 - (yy % 10 ? 0 : 3), py + yy);
      c.fill();
      c.fillStyle = "#07020d"; c.beginPath(); c.moveTo(px + 8, py - 33);
      for (let yy = -32; yy <= 15; yy += 4) c.lineTo(px + 8 + w(yy), py + yy);
      for (let yy = 15; yy >= -32; yy -= 4) c.lineTo(px + 8 - w(yy), py + yy);
      c.fill();
      c.fillStyle = "#d9b8ff"; for (let i = 0; i < 4; i++) { const yy = -26 + ((now * 14 + i * 12) % 40); c.fillRect(px + 7 + Math.sin(yy + i) * 4, py + yy, 1, 2); }
      return;
    }
    if (t === SENKAIMON) { // a wooden gate with paper doors and light between them
      const real = this.gateKeys.has(`${this.realm}:${y * WW + x}`), sealed = !real || !holds(this.story, REALMS.soul.needs);
      const open = sealed ? 0 : 2 + Math.sin(now * 1.5) * 1;
      c.fillStyle = "#5a3a22"; c.fillRect(px - 8, py - 34, 3, 50); c.fillRect(px + 21, py - 34, 3, 50); c.fillStyle = "#c8102e"; c.fillRect(px - 11, py - 38, 38, 4); c.fillStyle = "#16161a"; c.fillRect(px - 13, py - 41, 42, 3);
      c.fillStyle = "#fff6cf"; c.fillRect(px - 5, py - 34, 26, 50);
      c.fillStyle = "#f1ead8"; c.fillRect(px - 5, py - 34, 13 - open, 50); c.fillRect(px + 8 + open, py - 34, 13 - open, 50);
      c.fillStyle = "#7d5129"; for (let yy = -34; yy < 16; yy += 10) { c.fillRect(px - 5, py + yy, 13 - open, 1); c.fillRect(px + 8 + open, py + yy, 13 - open, 1); }
      c.fillRect(px + 1, py - 34, 1, 50); c.fillRect(px + 14, py - 34, 1, 50);
      if (real && sealed) { // chains across the doors and a paper seal: it opens once the desert's king has fallen
        c.fillStyle = "#3a3d4a"; for (let i = 0; i < 13; i++) { c.fillRect(px - 5 + i * 2, py - 24 + i * 2, 2, 2); c.fillRect(px + 19 - i * 2, py - 24 + i * 2, 2, 2); }
        c.fillStyle = "#f4e9c8"; c.fillRect(px + 4, py - 16, 8, 14); c.fillStyle = "#c8102e"; c.fillRect(px + 5, py - 14, 6, 1); c.fillRect(px + 7, py - 12, 2, 8); c.fillRect(px + 5, py - 6, 6, 1);
      } else if (!real) { c.fillStyle = "rgba(20,18,24,0.45)"; c.fillRect(px - 5, py - 34, 26, 50); }
      return;
    }
    if (artItem && (!SOLID.has(t) || t === GLASS)) {
      this.drawArt(artItem, px, py);
      if (t === CAMPFIRE) { const f = Math.floor(now * 9 + h) % 3; c.fillStyle = "#ffe07a"; c.fillRect(px + 6 + f, py + 3 - f, 2, 2); c.fillStyle = "#ff8a2b"; c.fillRect(px + 9 - f, py + 2 + f, 1, 2); }
      return;
    }
    if (t === SHRINE) {
      c.fillStyle = "#c8102e"; c.fillRect(px + 1, py + 3, 14, 2); c.fillRect(px + 3, py + 3, 2, 13); c.fillRect(px + 11, py + 3, 2, 13); c.fillRect(px + 2, py + 7, 12, 2);
      c.fillStyle = "#16161a"; c.fillRect(px, py + 1, 16, 2); c.fillRect(px - 1, py, 2, 2); c.fillRect(px + 15, py, 2, 2);
      c.fillStyle = "#ffd98a"; c.fillRect(px + 7, py + 10, 2, 3); return;
    }
    if (t === TORCH) {
      c.fillStyle = "#6b4428"; c.fillRect(px + 7, py + 6, 2, 10);
      const f = Math.floor(now * 9 + h) % 3;
      c.fillStyle = "#ff8a2b"; c.fillRect(px + 5, py + 2 + (f === 0 ? 1 : 0), 6, 5);
      c.fillStyle = "#ffe07a"; c.fillRect(px + 6, py + 3, 4, 3); c.fillStyle = "#fff"; c.fillRect(px + 7, py + 4, 2, 2);
      c.fillStyle = "#ff8a2b"; c.fillRect(px + 6 + f, py, 2, 2); return;
    }
    if (t === LANTERN) {
      c.fillStyle = "#2a2d38"; c.fillRect(px + 7, py, 2, 4); c.fillRect(px + 4, py + 4, 8, 2); c.fillRect(px + 4, py + 12, 8, 2);
      c.fillStyle = "#7fe6ff"; c.fillRect(px + 5, py + 6, 6, 6); c.fillStyle = "#eaffff"; c.fillRect(px + 7, py + 7, 2, 4); return;
    }
    if (t === HEART) {
      const b = Math.sin(now * 3) > 0.6 ? 1 : 0;
      c.fillStyle = "#b3204f"; c.fillRect(px + 2, py + 3 - b, 5, 5); c.fillRect(px + 9, py + 3 - b, 5, 5); c.fillRect(px + 2, py + 6 - b, 12, 4); c.fillRect(px + 4, py + 10 - b, 8, 2); c.fillRect(px + 6, py + 12 - b, 4, 2);
      c.fillStyle = "#ff5d8f"; c.fillRect(px + 3, py + 4 - b, 3, 4); c.fillRect(px + 10, py + 4 - b, 3, 4); c.fillRect(px + 3, py + 6 - b, 10, 3); c.fillRect(px + 5, py + 9 - b, 6, 2); c.fillRect(px + 7, py + 11 - b, 2, 2);
      c.fillStyle = "#ffd0de"; c.fillRect(px + 4, py + 5 - b, 2, 1); return;
    }
    if (t === CHEST) {
      c.fillStyle = "#3d2613"; c.fillRect(px + 1, py + 4, 14, 12);
      c.fillStyle = "#8a5a2f"; c.fillRect(px + 2, py + 9, 12, 6); c.fillStyle = "#a8743f"; c.fillRect(px + 2, py + 5, 12, 4);
      c.fillStyle = "#e6be50"; c.fillRect(px + 7, py + 8, 2, 4); c.fillRect(px + 2, py + 8, 12, 1); return;
    }
    if (t === LOG || t === QUARTZ || FOLIAGE.has(t)) return; // trees are drawn whole, by drawTrees()
    if (t === WATER) return this.drawWater(x, y, px, py, now);
    if (t === TORII_T) return this.drawTorii(x, y, px, py);
    if (DECO.has(t)) { // a decoration: its picture, swaying a little if it is a plant, nothing to stand on
      if (this.get(x, y - 1) === WATER || this.get(x - 1, y) === WATER || this.get(x + 1, y) === WATER) this.drawWater(x, y, px, py, now); // under water: water behind it
      const cv = this.blockCanvas(t, h % 4);
      if (cv) { const plant = BLOCK[t]?.sound === "soft" && !BLOCK[t]?.hang, sway = plant ? Math.round(Math.sin(now * 1.6 + x * 0.7) * this.windNow()) : 0; c.drawImage(cv, px + sway, py, TS + 0.5, TS + 0.5); }
      return;
    }
    if (t === LOG || t === QUARTZ) {
      const q = t === QUARTZ, inset = q ? 5 : 2, w = TS - inset * 2;
      c.fillStyle = q ? "#cfd3da" : "#5a3a22"; c.fillRect(px + inset, py, w, TS + 0.5);
      c.fillStyle = q ? "#f2f4f8" : "#6f4a2c"; c.fillRect(px + inset + 1, py, 2, TS + 0.5);
      c.fillStyle = q ? "#9da3ae" : "#3f2715"; c.fillRect(px + inset + w - 2, py, 2, TS + 0.5); c.fillRect(px + inset + 3, py + (h % 11), 1, 4);
      if (!q && h % 5 === 0) c.fillRect(px + 7, py + 6, 3, 3);
      return;
    }
    if (FOLIAGE.has(t)) {
      const sh = SHADES[t];
      c.fillStyle = sh?.[0] ?? "#000"; c.fillRect(px - 1, py - 1, TS + 2, TS + 2);
      c.fillStyle = sh?.[1] ?? "#000"; c.fillRect(px + (h % 6), py + ((h >> 3) % 6), 9, 8);
      c.fillStyle = sh?.[2] ?? "#000"; c.fillRect(px + ((h >> 6) % 10), py + ((h >> 9) % 9), 5, 4); c.fillRect(px + ((h >> 12) % 12), py + ((h >> 15) % 12), 3, 2);
      if (t === PINE && !FOLIAGE.has(this.get(x, y - 1)) && this.get(x, y - 1) !== LOG) { c.fillStyle = "#f4f8fc"; c.fillRect(px - 1, py - 1, TS + 2, 3); }
      return;
    }
    const sh = SHADES[t], tex = this.tileTex(t, h);
    if (tex) c.drawImage(tex, px, py, TS + 0.5, TS + 0.5);
    else {
      c.fillStyle = sh?.[h % 3] ?? "#f0f"; c.fillRect(px, py, TS + 0.5, TS + 0.5);
      c.fillStyle = "rgba(0,0,0,0.13)"; c.fillRect(px + ((h >> 3) % 11), py + ((h >> 7) % 11), 4, 3);
      c.fillStyle = "rgba(255,255,255,0.07)"; c.fillRect(px + ((h >> 11) % 12), py + ((h >> 15) % 12), 3, 2);
    }
    if (artItem) this.drawArt(artItem, px, py);
    if ((t === SHARD || t === CRYSTAL || t === MOON) && Math.sin(now * 2.3 + h * 0.37) > 0.93) { c.fillStyle = "#ffffff"; c.fillRect(px + 3 + (h % 9), py + 3 + ((h >> 4) % 9), 1, 1); c.fillRect(px + 2 + (h % 9), py + 4 + ((h >> 4) % 9), 3, 1); }
    if (artItem) { /* its picture is drawn above */ }
    else if (t === SHARD) { c.fillStyle = "#2f9fd0"; c.fillRect(px + 2 + (h % 3), py + 3, 5, 5); c.fillRect(px + 9, py + 8 + ((h >> 2) % 3), 4, 4); c.fillStyle = "#5fd4ff"; c.fillRect(px + 3 + (h % 3), py + 3, 3, 4); c.fillRect(px + 10, py + 8 + ((h >> 2) % 3), 2, 3); c.fillStyle = "#e6fbff"; c.fillRect(px + 3 + (h % 3), py + 3, 1, 2); }
    else if (t === CRYSTAL) { c.fillStyle = "#8a55d8"; c.fillRect(px + 3, py + 4, 4, 8); c.fillRect(px + 9, py + 6, 4, 7); c.fillRect(px + 4, py + 2, 2, 2); c.fillStyle = "#c69bff"; c.fillRect(px + 4, py + 4, 2, 7); c.fillRect(px + 10, py + 7, 2, 5); c.fillStyle = "#f6ecff"; c.fillRect(px + 4, py + 4, 1, 3); c.fillRect(px + 10, py + 7, 1, 2); }
    else if (t === SEKKI) { c.fillStyle = "#3a3846"; c.fillRect(px, py, TS, 1); c.fillRect(px, py, 1, TS); c.fillStyle = "#121118"; c.fillRect(px, py + 15, TS, 1); c.fillRect(px + 15, py, 1, TS); }
    else if (t === PLANK) { c.fillStyle = "#7d5129"; c.fillRect(px, py + 7, TS, 1); c.fillRect(px, py + 15, TS, 1); c.fillRect(px + (y % 2 ? 4 : 11), py, 1, 7); c.fillRect(px + (y % 2 ? 11 : 4), py + 8, 1, 7); }
    else if (t === BRICK) { c.fillStyle = "#5d616c"; c.fillRect(px, py + 7, TS, 1); c.fillRect(px, py + 15, TS, 1); c.fillRect(px + 7, py, 1, 7); c.fillRect(px + (x % 2 ? 3 : 12), py + 8, 1, 7); c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(px, py, TS, 1); c.fillRect(px, py + 8, TS, 1); }
    else if (t === ICE) { c.fillStyle = "rgba(255,255,255,0.45)"; c.fillRect(px + 2, py + 2, 5, 1); c.fillRect(px + 2, py + 2, 1, 4); c.fillRect(px + 9, py + 10, 4, 1); }
    else if (t === MOON) { c.fillStyle = "#9aa6e8"; c.fillRect(px + 2 + (h % 3), py + 3, 5, 4); c.fillRect(px + 9, py + 9 + ((h >> 2) % 3), 4, 3); c.fillStyle = "#e9edff"; c.fillRect(px + 3 + (h % 3), py + 3, 3, 3); c.fillRect(px + 10, py + 9 + ((h >> 2) % 3), 2, 2); c.fillStyle = "#ffffff"; c.fillRect(px + 3 + (h % 3), py + 3, 1, 1); }
    else if (t === WHITEWALL) { c.fillStyle = "#cfcdc2"; c.fillRect(px, py + 15, TS, 1); c.fillRect(px + (y % 2 ? 4 : 12), py, 1, TS); c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(px, py, TS, 1); }
    const up = this.solid(x, y - 1);
    if (!up && TURFS.has(t)) { // a grass of the new kinds: its own turf and blades
      const turf = this.turfCanvas(t, h % 4), b = BLOCK[t]!, tc = b.turf ?? [];
      if (turf) c.drawImage(turf, px, py, TS + 0.5, 6);
      for (let i = 0; i < 5; i++) {
        const bx = px + 1 + ((h >> (i * 4)) % 14), tall = 2 + ((h >> (i * 3 + 1)) % (t === MOSS_GRASS_T ? 2 : 5)), sway = Math.round(Math.sin(now * 1.8 + x * 0.7 + i * 1.3) * this.windNow());
        c.fillStyle = tc[i % 3] ?? "#58b947"; c.fillRect(bx, py - tall + 1, 1, tall - 1); c.fillStyle = tc[3] ?? "#a6e57e"; c.fillRect(bx + sway, py - tall, 1, 1);
      }
    } else if (!up) {
      if (t === GRASS) {
        // turf: a lit top, a mid green, and a ragged edge where the roots run down into the dirt
        const turf = this.grassTex(h);
        if (turf) c.drawImage(turf, px, py, TS + 0.5, 8);
        else { c.fillStyle = "#58b947"; c.fillRect(px, py, TS + 0.5, 4); c.fillStyle = "#7ed560"; c.fillRect(px, py, TS + 0.5, 1); }
        c.fillStyle = "#58b947"; if (!this.solid(x - 1, y)) c.fillRect(px - 2, py + 1, 2, 4); if (!this.solid(x + 1, y)) c.fillRect(px + 16, py + 1, 2, 4);
        for (let i = 0; i < 6; i++) { // blades of grass in three greens, leaning in the breeze
          const bx = px + 1 + ((h >> (i * 4)) % 14), tall = 2 + ((h >> (i * 3 + 1)) % 4), sway = Math.round(Math.sin(now * 1.8 + x * 0.7 + i * 1.3) * 0.8);
          c.fillStyle = GRASS_BLADE[i % 3] ?? "#58b947"; c.fillRect(bx, py - tall + 1, 1, tall - 1); c.fillRect(bx + sway, py - tall, 1, 1);
          if (tall >= 4) { c.fillStyle = "#a6e57e"; c.fillRect(bx + sway, py - tall, 1, 1); } // a sunlit tip on the tall ones
        }
      } else if (t === SNOW) { c.fillStyle = "#ffffff"; c.fillRect(px, py, TS + 0.5, 3); }
      else if (t === SAND) { c.fillStyle = "#f7f5ee"; c.fillRect(px, py, TS + 0.5, 2); }
      else { c.fillStyle = "rgba(255,255,255,0.13)"; c.fillRect(px, py, TS + 0.5, 2); }
    } else if (t === GRASS) { c.fillStyle = "#3f9335"; c.fillRect(px, py, TS + 0.5, 2); }
    if (!up && this.realm === "living" && !this.pocket && this.topAt(x) === y && this.get(x, y - 1) !== WATER) this.drawSeasonTop(t, x, px, py, h);
    c.fillStyle = "rgba(0,0,0,0.28)";
    if (!this.solid(x, y + 1)) c.fillRect(px, py + 14, TS + 0.5, 2);
    if (!this.solid(x - 1, y)) c.fillRect(px, py, 1, TS);
    if (!this.solid(x + 1, y)) c.fillRect(px + 15, py, 1, TS);
  }

  drawArt(id: Slot, px: number, py: number, s = 1) {
    const c = this.ctx, pad = s === 1 ? 0 : 0.2;
    for (const q of iconRects(id)) { c.fillStyle = q[4] === "sword" ? "#d8dde6" : q[4]; c.fillRect(px + q[0] * s, py + q[1] * s, q[2] * s + pad, q[3] * s + pad); }
  }
  drawDoor(t: number, x: number, y: number, px: number, py: number) {
    const c = this.ctx, p = this.p;
    let n = 0;
    for (let yy = y + 1; this.get(x, yy) === t; yy++) n++;
    const top = n % 2 === 1, y0 = top ? py : py - TS;
    const open = p.x + p.w > px - 8 && p.x < px + TS + 8 && p.y + p.h > y0 && p.y < y0 + TS * 2;
    const [frame, panel, inset] = t === IRONDOOR ? ["#4a4f60", "#c3c9d4", "#8a92a2"] : t === SHOJIDOOR ? ["#5a3a22", "#8a5a2f", "#f1ead8"] : ["#4a2f1a", "#a8743f", "#7d5129"];
    if (open) { c.fillStyle = frame; c.fillRect(px, py, 3, TS + 0.5); c.fillStyle = panel; c.fillRect(px + 1, py, 1, TS + 0.5); return; }
    c.fillStyle = frame; c.fillRect(px + 4, py, 8, TS + 0.5);
    c.fillStyle = panel; c.fillRect(px + 5, py + (top ? 1 : 0), 6, TS + 0.5 - 1);
    c.fillStyle = inset; c.fillRect(px + 6, py + 3, 4, 10);
    if (t === SHOJIDOOR) { c.fillStyle = panel; c.fillRect(px + 8, py + 3, 0.5, 10); c.fillRect(px + 6, py + 7.5, 4, 0.5); }
    else if (t === IRONDOOR) { c.fillStyle = "#ffffff"; c.fillRect(px + 6, py + 3, 4, 1); c.fillStyle = frame; c.fillRect(px + 6, py + 8, 4, 1); }
    if (!top) { c.fillStyle = t === IRONDOOR ? "#2a2d38" : "#e6be50"; c.fillRect(px + 9, py + 1, 1, 2); }
  }

  drawDecor(below: number, px: number, py: number, h: number, now: number) {
    const c = this.ctx, v = h % 11, sway = Math.round(Math.sin(now * 2 + px * 0.05));
    if (below === GRASS) {
      if (v < 5) { c.fillStyle = "#58b947"; c.fillRect(px + 2 + sway, py + 10, 1, 6); c.fillRect(px + 6, py + 12, 1, 4); c.fillRect(px + 10 + sway, py + 9, 1, 7); c.fillRect(px + 13, py + 13, 1, 3); }
      else if (v < 8) {
        c.fillStyle = "#3f9335"; c.fillRect(px + 7, py + 9, 1, 7);
        c.fillStyle = v === 5 ? "#e0253f" : v === 6 ? "#ffd23c" : "#f4f4ff"; c.fillRect(px + 6 + sway, py + 6, 3, 3);
        c.fillStyle = v === 6 ? "#b3741a" : "#ffe680"; c.fillRect(px + 7 + sway, py + 7, 1, 1);
      }
    } else if (below === SAND) {
      if (v === 0) { c.fillStyle = "#d5d8e0"; c.fillRect(px + 5, py + 9, 2, 7); c.fillRect(px + 9, py + 12, 2, 4); c.fillStyle = "#f6f7fa"; c.fillRect(px + 5, py + 9, 1, 6); }
      else if (v === 1) { c.fillStyle = "#c9c4b4"; c.fillRect(px + 3, py + 14, 9, 2); c.fillRect(px + 2, py + 13, 2, 1); c.fillRect(px + 11, py + 13, 2, 1); }
    } else if (v < 2) { c.fillStyle = "#cfe8f7"; c.fillRect(px + 4, py + 11, 2, 5); c.fillRect(px + 8, py + 8, 2, 8); c.fillStyle = "#fff"; c.fillRect(px + 8, py + 8, 1, 6); }
  }

  drawDrop(d: Drop, now: number) {
    const c = this.ctx, x = Math.round(d.x), y = Math.round(d.y + Math.sin(now * 4 + d.x) * 1.5);
    c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(x - 4, y + 6, 8, 1);
    this.drawArt(d.item, x - 6, y - 6, 0.75);
  }

  drawEnemy(e: Enemy, now: number) {
    if (e.kind === "spirit") { this.drawSpirit(e, now); return; }
    if ((e.kind === "kyoru" || e.kind === "fischer") && typeof document !== "undefined") { this.drawNamed(e, now); return; }
    if (this.drawHollow(e, now)) return;
    const c = this.ctx, flash = e.hurt > 0, f = e.face;
    const dark = flash ? "#fff" : e.kind === "adjuchas" ? "#cfd0dc" : e.kind === "brute" ? "#2a1a1a" : "#17171c", bone = flash ? "#fff" : "#efefef";
    c.save(); c.translate(Math.round(e.x + e.w / 2), Math.round(e.y)); c.scale(f, 1);
    if (e.kind === "adjuchas") c.scale(1.35, 1.35); else if (e.kind === "brute") c.scale(1.5, 1.5);
    const R = (x: number, y: number, w: number, h: number) => c.fillRect(x, y, w, h);
    if (e.kind === "grande") {
      const sway = Math.sin(e.t * 1.2) * 3, k = e.state === 9 ? clamp01(1 - e.st / 3.2) : 1;
      if (e.state === 9) { // the tear in the sky it climbs out of
        c.fillStyle = "#a45cff"; c.beginPath(); c.ellipse(0, 96, 16 + 34 * k, 150, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#05010a"; c.beginPath(); c.ellipse(0, 96, 12 + 34 * k, 144, 0, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = k;
      c.fillStyle = dark; // robe: narrow shoulders spreading to a ragged hem
      c.beginPath(); c.moveTo(-16, 52); c.lineTo(16, 52); c.lineTo(30 + sway * 0.3, 150); c.lineTo(36, 222);
      for (let i = 6; i >= -6; i--) c.lineTo(i * 6, 232 - ((i + 6) % 2) * 10);
      c.lineTo(-36, 222); c.lineTo(-30 + sway * 0.3, 150); c.closePath(); c.fill();
      c.strokeStyle = flash ? "#fff" : "#6b5a94"; c.lineWidth = 1.5; c.stroke(); // a rim of reiatsu, so the black robe reads against a night sky
      c.beginPath(); c.moveTo(-19, 58); c.lineTo(-13, 8); c.lineTo(0, -2); c.lineTo(13, 8); c.lineTo(19, 58); c.fill(); c.stroke(); // cowl
      c.fillStyle = flash ? "#fff" : "#26262f"; for (const fx of [-20, -8, 6, 19]) R(fx + sway * 0.25, 84, 2, 128); // folds
      c.fillStyle = bone;
      for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 5 - 3, 52); c.lineTo(i * 5, 67 + (4 - Math.abs(i)) * 2); c.lineTo(i * 5 + 3, 52); c.fill(); } // collar of spikes
      c.beginPath(); c.moveTo(-9, 11); c.lineTo(9, 11); c.lineTo(11, 30); c.lineTo(6, 47); c.lineTo(-5, 47); c.lineTo(-10, 30); c.fill(); // mask
      c.beginPath(); c.moveTo(4, 25); c.lineTo(27, 37); c.lineTo(5, 37); c.fill(); // the long nose
      for (const sd of [-1, 1]) { const hx = sd * 31 + sway * sd; R(hx - 4, 116, 8, 15); for (let j = 0; j < 4; j++) R(hx - 4 + j * 2.2, 130, 1.6, 9 + (j % 2) * 4); } // hands
      const lift = e.state === 3 ? (1 - clamp01(e.st / 0.9)) * 18 : 0;
      c.beginPath(); c.moveTo(-26, 232); c.lineTo(-6, 232); c.lineTo(-13, 219); c.fill();
      c.beginPath(); c.moveTo(6, 232 - lift); c.lineTo(30, 232 - lift); c.lineTo(15, 217 - lift); c.fill();
      c.fillStyle = "#000"; R(-6, 20, 5, 5); R(3, 20, 5, 5); R(-4, 41, 11, 1); for (let j = 0; j < 4; j++) R(-3 + j * 3, 39, 1, 5);
      c.fillStyle = e.aggro ? "#ff3838" : "#ffd23c"; R(-4, 22, 2, 2); R(5, 22, 2, 2);
      if (e.state === 1 || e.state === 2) {
        const q = e.state === 2 ? 1 : 1 - clamp01(e.st / 1.5);
        c.fillStyle = "#ff1d3d"; c.beginPath(); c.arc(8, 40, 3 + q * 14 + Math.sin(now * 30) * 1.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(8, 40, 1 + q * 6, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
    } else if (e.kind === "menos") {
      const sway = Math.sin(e.t * 1.5) * 2;
      c.fillStyle = dark; R(-18, 16, 36, 94);
      c.beginPath(); c.moveTo(-20, 22); c.lineTo(0, -8); c.lineTo(20, 22); c.fill();
      for (let i = -4; i < 4; i++) R(i * 5 + sway * 0.3, 104, 4, 6 + ((i + 8) % 3) * 2);
      c.fillStyle = bone; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 6 - 3, 40); c.lineTo(i * 6, 50 + Math.abs(i)); c.lineTo(i * 6 + 3, 40); c.fill(); }
      R(-12, 6, 24, 30); R(-2, 34, 6, 20); R(-10, 2, 20, 6);
      c.fillStyle = "#000"; R(-8, 16, 6, 5); R(3, 16, 6, 5); c.fillStyle = "#ffd23c"; R(-6, 18, 2, 2); R(5, 18, 2, 2);
      c.fillStyle = bone; R(-22 + sway, 60, 5, 12); R(17 - sway, 60, 5, 12);
      if (e.cd < 0.8) { c.fillStyle = "#ff1d3d"; c.beginPath(); c.arc(0, 32, 9 * (1 - e.cd / 0.8) + 1, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 32, 3 * (1 - e.cd / 0.8), 0, Math.PI * 2); c.fill(); }
    } else if (e.kind === "boss") {
      const hov = Math.sin(e.t * 3) * 2, sw = Math.sin(e.t * 4) * 2;
      c.translate(0, hov);
      c.fillStyle = flash ? "#fff" : "#e8712a"; R(-10 - sw * 0.5, 3, 5, 26); R(-8, 2, 4, 20);
      c.fillStyle = bone; R(-7, 30, 5, 14); R(2, 30, 5, 14); R(-8, 12, 16, 19); R(-13, 13, 4, 15); R(9, 13, 4, 15);
      c.fillStyle = flash ? "#fff" : "#8f1022"; R(-9, 10, 18, 4); R(-14, 26, 6, 3); R(8, 26, 6, 3); R(-8, 28, 16, 3);
      c.fillStyle = "#0a0a0c"; R(-13, 29, 1, 4); R(-11, 29, 1, 4); R(10, 29, 1, 4); R(12, 29, 1, 4); R(-7, 44, 6, 2); R(2, 44, 6, 2);
      c.beginPath(); c.arc(0, 20, 3, 0, Math.PI * 2); c.fill();
      c.fillStyle = bone; R(-6, 0, 12, 11);
      c.beginPath(); c.moveTo(-5, 2); c.lineTo(-7, -8); c.lineTo(4, -12); c.lineTo(-3, -6); c.lineTo(-2, 1); c.fill();
      c.beginPath(); c.moveTo(4, 2); c.lineTo(5, -7); c.lineTo(15, -10); c.lineTo(8, -4); c.lineTo(7, 1); c.fill();
      c.fillStyle = "#0a0a0c"; R(-2, 1, 1, 9); R(3, 1, 1, 9); R(-5, 4, 3, 3); R(2, 4, 3, 3); R(-3, 9, 7, 1);
      c.fillStyle = "#ffd23c"; R(-4, 5, 1, 1); R(3, 5, 1, 1);
      if (e.state === 3 || e.state === 4 || e.state === 1) {
        const k = 1 - clamp01(e.st / 0.75);
        c.fillStyle = e.state === 1 ? "#ffffff" : e.state === 3 ? "#ff1d3d" : "#ff7a2b"; c.globalAlpha = 0.9;
        c.beginPath(); c.arc(4, -8, 2 + k * 9, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
      }
    } else if (e.kind === "flyer") {
      const flap = Math.sin(e.t * 14) * 7;
      c.fillStyle = dark; R(-6, 4, 12, 10);
      c.beginPath(); c.moveTo(-5, 7); c.lineTo(-17, flap); c.lineTo(-13, 9 + flap * 0.3); c.lineTo(-5, 13); c.fill();
      c.beginPath(); c.moveTo(5, 7); c.lineTo(17, flap); c.lineTo(13, 9 + flap * 0.3); c.lineTo(5, 13); c.fill();
      R(-3, 14, 2, 3); R(1, 14, 2, 3);
      c.fillStyle = bone; R(-3, 1, 10, 9); R(6, 6, 3, 2);
      c.fillStyle = "#000"; R(2, 3, 3, 3); c.fillStyle = "#ff3b3b"; R(3, 4, 1, 1);
    } else if (e.kind === "leaper" || e.kind === "adjuchas") {
      const run = e.ground ? Math.sin(e.t * 16) * 3 : 3;
      c.fillStyle = dark; R(-12, 6, 22, 9); R(-14, 4, 4, 4); R(-16, 2, 3, 3);
      R(-11, 14, 4, 6 + run * 0.6); R(-5, 14, 4, 6 - run * 0.6); R(3, 14, 4, 6 - run * 0.6); R(8, 14, 4, 6 + run * 0.6);
      c.fillStyle = "#5a0d0d"; R(-3, 8, 4, 4);
      c.fillStyle = bone; R(5, 1, 10, 10); R(13, -3, 2, 5); R(9, -2, 2, 3); R(8, 11, 6, 2);
      c.fillStyle = "#000"; R(10, 4, 3, 3); c.fillStyle = "#ff3b3b"; R(11, 5, 1, 1); c.fillStyle = "#900"; R(7, 9, 8, 1);
    } else if (e.kind === "caster") {
      const bob = Math.sin(e.t * 3) * 1;
      c.fillStyle = dark; c.beginPath(); c.moveTo(-4, 8 + bob); c.lineTo(5, 8 + bob); c.lineTo(8, 30); c.lineTo(-8, 30); c.fill();
      R(4, 12 + bob, 8, 3); R(-9, 13 + bob, 5, 3);
      c.fillStyle = bone; R(-4, bob, 9, 10); R(-5, bob - 3, 2, 5); R(4, bob - 3, 2, 5); R(11, 11 + bob, 3, 4);
      c.fillStyle = "#000"; R(0, 3 + bob, 4, 2); c.fillStyle = "#b45cff"; R(2, 3 + bob, 1, 1); c.fillStyle = "#000"; R(-2, 7 + bob, 6, 1);
      if (e.cd < 0.6) { c.fillStyle = "#ff3b5c"; c.beginPath(); c.arc(13, 12 + bob, 5 * (1 - e.cd / 0.6) + 1, 0, Math.PI * 2); c.fill(); }
    } else {
      const step = e.ground ? Math.sin(e.t * 10) * 2 : 2;
      c.fillStyle = dark; R(-9, 8, 18, 12); R(-7, 20, 5, 6 + step); R(2, 20, 5, 6 - step);
      R(7, 11, 4, 9 + step); R(-12, 11, 4, 9 - step);
      c.fillStyle = bone; R(7, 20 + step, 1, 3); R(9, 20 + step, 1, 3); R(-12, 20 - step, 1, 3); R(-10, 20 - step, 1, 3);
      c.fillStyle = "#5a0d0d"; R(-3, 11, 6, 6); c.fillStyle = "#000"; R(-2, 12, 4, 4);
      c.fillStyle = bone; R(-1, -1, 12, 10); R(1, 9, 9, 2); R(0, -3, 2, 3);
      c.fillStyle = "#000"; R(5, 2, 4, 3); c.fillStyle = "#ffd23c"; R(7, 3, 1, 1); c.fillStyle = "#900"; R(2, 8, 9, 1);
      c.fillStyle = "#000"; R(4, 8, 1, 2); R(7, 8, 1, 2);
    }
    c.restore();
    if (e.slow > 0 && !flash) { c.fillStyle = "rgba(159,232,255,0.3)"; c.fillRect(e.x, e.y, e.w, e.h); }
  }

  // ---------- characters: every humanoid is drawn from the same base model (look.ts), as cached outlined frames ----------
  private charImgs = new Map<string, { cv: HTMLCanvasElement; sp: Sprite }>();
  private spriteImg(sp: Sprite) { const cv = document.createElement("canvas"); cv.width = sp.w; cv.height = sp.h; cv.getContext("2d")?.putImageData(new ImageData(sp.data, sp.w, sp.h), 0, 0); return cv; }
  /** Pick the frame of an animation (the reference sheet's frame counts) for a pose. */
  framed(pose: Pose): Pose {
    const n = POSE_FRAMES[pose.mode];
    let f: number;
    if (pose.mode === "walk" || pose.mode === "run") f = Math.floor((((pose.phase / (Math.PI * 2)) % 1) + 1) % 1 * n);
    else if (pose.mode === "attack" || pose.mode === "ranged" || pose.mode === "death") f = Math.min(n - 1, Math.floor(pose.phase * n));
    else if (pose.mode === "jump") f = Math.min(3, Math.floor(pose.phase));
    else f = Math.floor(pose.t * (pose.mode === "idle" ? 2.5 : 8)) % n;
    return { ...pose, frame: f };
  }
  /** One character frame as an image, made once and kept. */
  charImg(look: Look, o: BodyOpts, pose: Pose) {
    const key = `${look.hair}${look.style}${look.skin}${look.robe}${look.sash}${look.outfit ?? 0}${(look.gear ?? []).join()}|${o.armor ? 1 : 0}${o.haori ? 1 : 0}${o.bankai ? 1 : 0}${(o.races ?? []).join()}${o.armAng ?? ""}|${pose.mode}${pose.frame ?? 0}`;
    let im = this.charImgs.get(key);
    if (!im) { const sp = spritePix(look, o, pose); im = { cv: this.spriteImg(sp), sp }; if (this.charImgs.size > 600) this.charImgs.clear(); this.charImgs.set(key, im); }
    return im;
  }
  /** Draw a character: feet at (x, y + 28), facing f. */
  drawBody(look: Look, o: BodyOpts, pose: Pose, x: number, y: number, f: number, sx = 1, sy = 1) {
    const c = this.ctx, im = this.charImg(look, o, pose);
    c.save(); c.translate(x, y + 28); c.scale(f * sx, sy); c.translate(0, -28);
    c.drawImage(im.cv, -im.sp.ox, -im.sp.oy);
    c.restore();
  }
  /** The zanpakuto's stage right now. */
  stage(): Stage { return this.bankai && this.formId === "true" ? "true" : this.bankai && formById(this.formId)?.race === "reaper" ? "bankai" : this.unlocked.has("shikai") ? "shikai" : "sealed"; }
  private bladeImgs = new Map<string, { cv: HTMLCanvasElement; sp: Sprite }>();
  bladeImg(stage: Stage) {
    const st = bladeStyle(this.z), col = ELEMENT_COLOR[this.z.element], key = `${stage}:${st.shikai}:${col}`;
    let im = this.bladeImgs.get(key);
    if (!im) { const sp = bladePix(st.shikai, stage, col, st.bankai); im = { cv: this.spriteImg(sp), sp }; this.bladeImgs.set(key, im); }
    return im;
  }
  /** How this zanpakuto's Bankai changes a swing (only while in a Soul Reaper Bankai, sword in hand). */
  bladeBankai(slot: Slot | null) {
    if (slot !== "sword" || !this.bankai || formById(this.formId)?.race !== "reaper") return null;
    const e = bankaiEffect(bladeStyle(this.z).bankai);
    return this.formId === "true" ? { speed: e.speed * 1.1, reach: e.reach * 1.1, dmg: e.dmg * 1.1 } : e;
  }
  /** Seconds left in a ranged attack pose (a Cero, a kido, a shot). */
  castT = 0;
  /** Seconds left of the death animation before the soul reforms. */
  deadT = 0;
  /** A torii built of blocks, drawn as one gate: posts where torii blocks stand in a column, the black-capped lintel
   *  (kasagi) along the top row with upturned ends, the tie beam (nuki) just under it between the posts. A torii block
   *  standing alone is a little gate of its own. */
  drawTorii(x: number, y: number, px: number, py: number) {
    const c = this.ctx, T2 = TORII_T, is = (dx: number, dy: number) => this.get(x + dx, y + dy) === T2;
    const up = is(0, -1), down = is(0, 1), left = is(-1, 0), right = is(1, 0);
    const R = (ax: number, ay: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(px + ax, py + ay, w, h); };
    if (!up && !down && !left && !right) { // alone: a small gate
      R(0, 2, 16, 4, "#c8302e"); R(0, 2, 16, 1, "#e85a4a"); R(0, 0, 16, 2, "#16161a"); R(2, 8, 12, 2, "#c8302e"); R(3, 6, 3, 10, "#c8302e"); R(10, 6, 3, 10, "#c8302e"); R(5, 6, 1, 10, "#8a1a1a"); R(12, 6, 1, 10, "#8a1a1a");
      return;
    }
    if ((left || right) && !up) { // the lintel
      R(0, 6, 16.5, 6, "#c8302e"); R(0, 6, 16.5, 1, "#e85a4a"); R(0, 11, 16.5, 1, "#8a1a1a");
      R(0, 3, 16.5, 3, "#16161a"); R(0, 3, 16.5, 1, "#3a3a44");
      if (!left) { R(-3, 1, 5, 3, "#16161a"); R(-3, 1, 2, 1, "#3a3a44"); R(-1, 6, 2, 5, "#c8302e"); } // the upturned ends
      if (!right) { R(14, 1, 5, 3, "#16161a"); R(17, 1, 2, 1, "#3a3a44"); R(15, 6, 2, 5, "#c8302e"); }
      if (down) { R(4, 12, 8, 4.5, "#c8302e"); R(4, 12, 2, 4.5, "#e85a4a"); R(10, 12, 2, 4.5, "#8a1a1a"); } // a post meets it
      return;
    }
    // a post: shaded red, with a black foot on the ground
    R(4, 0, 8, 16.5, "#c8302e"); R(4, 0, 2, 16.5, "#e85a4a"); R(10, 0, 2, 16.5, "#8a1a1a");
    if (!down) { R(3, 12, 10, 4, "#16161a"); R(3, 12, 10, 1, "#3a3a44"); }
    const top = up && (is(-1, -1) || is(1, -1)); // just under the lintel
    if (top) { // the tie beam: across to the other post, and a little past this one on the outside
      let gap = 0; for (let k = 1; k < 10; k++) if (this.get(x + k, y) === T2) { gap = k; break; }
      if (gap) { R(-2, 4, gap * 16 + 4, 4, "#c8302e"); R(-2, 4, gap * 16 + 4, 1, "#e85a4a"); R(-2, 7, gap * 16 + 4, 1, "#8a1a1a"); R(gap * 8 + 6, -2, 4, 6, "#c8302e"); } // and the plaque post
      else R(-2, 4, 4, 4, "#c8302e");
    }
  }
  /** Hirenkyaku's rail: two thin parallel lines of reishi, a brighter core and small pentacle sparks along it,
   *  fading from the far end. Nothing like a dodge's afterimages: the Quincy glide on light, they do not blur. */
  private drawRail(r: { x1: number; y1: number; x2: number; y2: number; life: number; col: string }, now: number) {
    const c = this.ctx, k = Math.min(1, r.life / 0.8), dx = r.x2 - r.x1, dy = r.y2 - r.y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    c.save(); c.globalCompositeOperation = "lighter";
    for (const [off, a, w] of [[-3, 0.35, 1], [3, 0.35, 1], [0, 0.6, 2]] as const) {
      c.globalAlpha = a * k; c.strokeStyle = off === 0 ? "#e6fbff" : r.col; c.lineWidth = w; c.beginPath();
      c.moveTo(r.x1 + nx * off, r.y1 + ny * off); c.lineTo(r.x1 + dx * (0.2 + 0.8 * k) + nx * off, r.y1 + dy * (0.2 + 0.8 * k) + ny * off); c.stroke();
    }
    c.globalAlpha = k; c.fillStyle = "#ffffff";
    for (let d = 10; d < len * k; d += 22) { const x = Math.round(r.x1 + (dx * d) / len), y = Math.round(r.y1 + (dy * d) / len), tw = Math.sin(now * 14 + d) > 0 ? 2 : 1; c.fillRect(x - tw, y, tw * 2 + 1, 1); c.fillRect(x, y - tw, 1, tw * 2 + 1); }
    c.restore();
  }
  /** The plate of gathered reishi a Quincy stands on while gliding: a flat, glowing disc with a turning pentacle. */
  private drawHirenPlate(x: number, y: number, now: number) {
    const c = this.ctx;
    c.save(); c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.35; c.fillStyle = "#5fd4ff"; c.fillRect(x - 15, y - 1, 30, 4);
    c.globalAlpha = 0.8; c.fillStyle = "#9fe8ff"; c.fillRect(x - 12, y, 24, 2); c.fillStyle = "#ffffff"; c.fillRect(x - 12, y, 24, 1);
    c.globalAlpha = 0.9; c.fillStyle = "#e6fbff";
    for (let i = 0; i < 5; i++) { const a = now * 3 + (i * Math.PI * 2) / 5; c.fillRect(Math.round(x + Math.cos(a) * 11), Math.round(y + 1 + Math.sin(a) * 1.5), 1, 1); } // the points of the pentacle turning
    c.restore();
  }
  /** Someone asleep on a futon (x the futon's left block, y its row): head on the pillow, the blanket over them, Zz. */
  drawSleeper(x: number, y: number, look: Look, now: number) {
    const c = this.ctx, px = x * TS, py = y * TS;
    c.fillStyle = look.skin; c.fillRect(px + 3, py + 7, 6, 5); c.fillStyle = look.hair; c.fillRect(px + 2, py + 5, 7, 3); c.fillRect(px + 2, py + 5, 2, 6);
    c.fillStyle = "#1a1020"; c.fillRect(px + 7, py + 9, 1, 1);
    c.fillStyle = "#8a2638"; c.fillRect(px + 9, py + 8, 21, 6); c.fillStyle = "#c8546a"; c.fillRect(px + 9, py + 8, 21, 1); c.fillRect(px + 16, py + 10, 2, 1); c.fillRect(px + 24, py + 11, 2, 1);
    const k = (now * 0.6) % 1; c.globalAlpha = 1 - k; c.fillStyle = "#e8f0ff"; c.font = "bold 7px ui-monospace, monospace"; c.textAlign = "left"; c.textBaseline = "bottom";
    c.fillText("z", px + 8 + k * 6, py + 4 - k * 10); c.globalAlpha = Math.max(0, 1 - ((now * 0.6 + 0.5) % 1)); c.fillText("Z", px + 11 + ((now * 0.6 + 0.5) % 1) * 6, py + 2 - ((now * 0.6 + 0.5) % 1) * 10);
    c.globalAlpha = 1;
  }
  drawPlayer(now: number) {
    const c = this.ctx, p = this.p, f = p.face;
    if (this.deadWait) return; // gone until they choose to come back
    if (this.sleeping) { this.drawSleeper(this.sleeping.x, this.sleeping.y, this.look, now); return; }
    if (p.inv > 0 && this.deadT <= 0 && Math.floor(p.inv * 20) % 2) return;
    const col = ELEMENT_COLOR[this.z.element], shikai = this.unlocked.has("shikai");
    const x = Math.round(p.x) + 6, y = Math.round(p.y);
    const moving = Math.abs(p.vx) > 25 && p.ground;
    const slot = this.hotbar[this.sel];
    const pose = this.deadT > 0 ? { mode: "death" as const, phase: 1 - this.deadT / 1.1, t: now }
      : p.block ? { mode: "block" as const, phase: 0, t: now }
      : p.swing > 0 && weaponOf(slot) && weaponOf(slot)?.type !== "bow" ? { mode: "attack" as const, phase: 1 - p.swing / p.swingDur, t: now }
      : this.castT > 0 || p.aim ? { mode: "ranged" as const, phase: p.aim ? 0.5 : 1 - this.castT / 0.35, t: now }
      : this.boat ? { mode: "idle" as const, phase: 0, t: now }
      : this.poseOf(p.ground, p.vx, p.vy, p.dash > 0, p.inv > 0.45, p.anim, now);
    const cyc = moving ? Math.sin(p.anim * 13) : !p.ground ? 0.8 : 0;
    // squash on landing, stretch on take-off, pivoting at the feet
    const sq = this.landT > 0 ? this.landT / 0.16 : 0, st = this.jumpT > 0 ? this.jumpT / 0.16 : 0;
    const sx = 1 + sq * 0.14 - st * 0.08, sy = 1 - sq * 0.16 + st * 0.1;
    c.save(); c.translate(x, y + 28); c.scale(f * sx, sy); c.translate(0, -28);
    const R = (ax: number, ay: number, w: number, h: number) => c.fillRect(ax, ay, w, h);
    // coat tails
    const flow = Math.sin(now * 8) * 2 + Math.min(6, Math.abs(p.vx) / 40);
    if (this.bankai) {
      c.fillStyle = "#08080b"; c.beginPath(); c.moveTo(-4, 14); c.lineTo(-9 - flow, 27); c.lineTo(-13 - flow, 30); c.lineTo(-2, 26); c.lineTo(2, 15); c.fill();
      c.fillStyle = "#a01020"; c.beginPath(); c.moveTo(-5, 20); c.lineTo(-9 - flow, 27); c.lineTo(-6 - flow, 27); c.fill();
    } else if (this.unlocked.has("haori")) {
      c.fillStyle = "#f4f1e8"; c.beginPath(); c.moveTo(-5, 14); c.lineTo(-8 - flow * 0.6, 26); c.lineTo(-2, 25); c.lineTo(-1, 14); c.fill();
    }
    // the holding arm: joined to the shoulder and drawn as part of the body, pointing where the item is held
    let ang: number | null = null;
    if (this.deadT > 0) ang = null;
    else if (p.swing > 0 && slot === "sword") { const t = 1 - p.swing / p.swingDur, e = 1 - (1 - t) ** 3; ang = p.swingA + p.swingDir * f * (-1.4 + 2.8 * e); }
    else if (toolOf(slot) && this.mouse.down) { const a = this.aim(); ang = Math.atan2(a.dy, a.dx) + Math.sin(now * 16) * 0.7; }
    else if (p.block && slot) ang = f > 0 ? -1.35 : Math.PI + 1.35; // the blade held up across the body
    else if (p.aim && weaponOf(slot)?.type === "bow") { const a = this.aim(); ang = Math.atan2(a.dy, a.dx); } // the bow points where you aim
    else if (slot) ang = this.armAngle(pose, f, slot === "sword" || !!weaponOf(slot));
    const armAng = ang === null ? undefined : Game.armStep(ang, f);
    const opts: BodyOpts = { armor: this.unlocked.has("armor"), haori: this.unlocked.has("haori"), bankai: this.bankai, races: this.char.races, armAng };
    const fp = this.framed(pose), body = bodyRects(this.look, cyc, opts, fp), bob = body.bob;
    const im = this.charImg(this.look, opts, fp);
    c.drawImage(im.cv, -im.sp.ox, -im.sp.oy);
    c.translate(body.lean, -bob);
    if (this.hollow > 0) {
      c.fillStyle = "#fafafa"; R(-3, 5, 8, 7); c.fillStyle = "#c00010"; R(-3, 6, 4, 1); R(-3, 8, 3, 1); R(-3, 10, 4, 1);
      c.fillStyle = "#000"; R(1, 7, 4, 2); R(0, 11, 5, 1); c.fillStyle = "#ffd400"; R(2, 7, 1, 1);
    }
    c.restore();
    const hand = im.sp.hand ?? [5, 19];
    const hx = x + f * sx * hand[0], hy = y + 28 + (hand[1] - 28) * sy;
    this.lastHand = { x: hx, y: hy };
    if (armAng === undefined) return;
    ang = Game.armWorld(armAng, f);
    c.save(); c.translate(hx, hy); c.rotate(ang);
    if (slot === "sword") { // the same sealed blade for every Soul Reaper; its own shape from Shikai on
      const bi = this.bladeImg(this.stage());
      c.drawImage(bi.cv, -2, -bi.sp.oy);
    } else if (slot && toolOf(slot)) {
      c.rotate(Math.PI / 4); this.drawArt(slot, -3, -13, 1);
    } else if (slot === "torch") {
      c.fillStyle = "#6b4428"; c.fillRect(0, -1, 9, 2); c.fillStyle = "#ffb02b"; c.fillRect(8, -2.5, 4, 5); c.fillStyle = "#fff2b0"; c.fillRect(9, -1, 2, 2);
    } else if (slot && weaponOf(slot)?.type === "bow") { this.drawBow(slot, p.aim ? p.charge : -1, now); }
    else if (slot) { this.drawArt(slot, 2, -5, 0.6); }
    c.restore();
    if (p.aim && weaponOf(slot)?.type === "bow" && p.charge > 0) this.drawChargePips(x, y - 12, p.charge, now);
  }
  /** A bow in the hand, drawn along +x (the aim). charge < 0: carried, not drawn. 0..1: the string pulled back,
   *  a spirit arrow forming on it, brighter with each stage; full: the string at its furthest and a ring of light. */
  drawBow(slot: Slot, charge: number, now: number) {
    const c = this.ctx, look = BOW_LOOK[slot] ?? BOW_LOOK["shortbow"]!, spirit = look.spirit;
    const drawn = Math.max(0, charge), pull = drawn * 8, stage = charge > 0 ? bowStage(drawn) : 0;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 6 - 1; pts.push([4 - 5 * t * t - drawn * 1.5 * t * t, t * 12]); } // the limbs bend more as it is drawn
    // a spirit bow's glow
    if (spirit) { c.globalAlpha = 0.35 + 0.25 * drawn; c.strokeStyle = look.glow; c.lineWidth = 5; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.globalAlpha = 1; }
    c.strokeStyle = look.dark; c.lineWidth = 3; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.strokeStyle = look.body; c.lineWidth = 1.6; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.strokeStyle = look.light; c.lineWidth = 0.8; c.beginPath(); pts.slice(1, 6).forEach(([x, y], i) => (i ? c.lineTo(x, y - 0.6) : c.moveTo(x, y - 0.6))); c.stroke();
    // the grip, and on spirit bows the Quincy cross over it
    c.fillStyle = look.grip; c.fillRect(2.5, -2.5, 3, 5);
    if (spirit) { c.fillStyle = "#ffffff"; c.fillRect(6.5, -3, 1, 6); c.fillRect(5, -0.5, 4, 1); c.fillStyle = look.glow; c.fillRect(7.5, -2, 1, 1); c.fillRect(5, 0.5, 1, 1); }
    // tips
    const [tx0, ty0] = pts[0]!, [tx1, ty1] = pts[12]!;
    c.fillStyle = spirit ? "#ffffff" : look.dark; c.fillRect(tx0 - 1, ty0 - 1, 2, 2); c.fillRect(tx1 - 1, ty1 - 1, 2, 2);
    // the string, pulled back to the nock
    const nx = tx0 - pull;
    c.strokeStyle = spirit ? (stage === 3 ? "#ffffff" : "#bfeaff") : "#e8e4d8"; c.lineWidth = stage === 3 ? 1.2 : 0.8;
    if (spirit) { c.shadowColor = look.glow; c.shadowBlur = 3 + 5 * drawn; }
    c.beginPath(); c.moveTo(tx0, ty0); c.lineTo(nx, 0); c.lineTo(tx1, ty1); c.stroke();
    c.shadowBlur = 0;
    if (charge <= 0) return;
    // the arrow on the string
    const L = 18, head = nx + L;
    if (spirit) {
      const formed = Math.min(1, drawn * 3); // it gathers from the nock forward in the first stage
      const flick = 0.8 + 0.2 * Math.sin(now * 40);
      c.globalAlpha = (0.35 + 0.65 * drawn) * flick; c.fillStyle = look.glow; c.fillRect(nx, -1.5, L * formed, 3);
      c.globalAlpha = 0.6 + 0.4 * drawn; c.fillStyle = "#ffffff"; c.fillRect(nx, -0.5, L * formed, 1);
      if (formed >= 1) { c.fillStyle = look.glow; c.beginPath(); c.moveTo(head + 5, 0); c.lineTo(head - 1, -3.5); c.lineTo(head - 1, 3.5); c.closePath(); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(head + 3.5, 0); c.lineTo(head, -1.5); c.lineTo(head, 1.5); c.closePath(); c.fill(); }
      c.fillStyle = look.glow; c.fillRect(nx - 1, -2.5, 3, 1); c.fillRect(nx - 1, 1.5, 3, 1); // fletching of light
      c.globalAlpha = 1;
    } else {
      c.fillStyle = "#8a5a2f"; c.fillRect(nx, -0.6, L, 1.2);
      c.fillStyle = "#c3c9d4"; c.beginPath(); c.moveTo(head + 4, 0); c.lineTo(head - 1, -2.5); c.lineTo(head - 1, 2.5); c.closePath(); c.fill();
      c.fillStyle = "#f4f1e8"; c.fillRect(nx - 1, -2.5, 4, 1.5); c.fillRect(nx - 1, 1, 4, 1.5);
    }
    // stage 2 on: energy gathers in to the arrowhead; stage 3: a ring of light pulses around it
    if (stage >= 2) for (let i = 0; i < 5; i++) {
      const a = now * 6 + i * 1.26, rad = 9 - ((now * 14 + i * 3) % 9);
      c.fillStyle = spirit ? look.glow : "#fff2b0"; c.globalAlpha = 0.85; c.fillRect(head + Math.cos(a) * rad - 0.75, Math.sin(a) * rad - 0.75, 1.5, 1.5);
    }
    if (stage === 3) {
      const pulse = 4 + Math.sin(now * 12) * 1.2;
      c.globalAlpha = 0.9; c.strokeStyle = "#ffffff"; c.lineWidth = 1; c.beginPath(); c.arc(head + 1, 0, pulse, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 0.5; c.strokeStyle = spirit ? look.glow : "#ffd27a"; c.lineWidth = 2; c.beginPath(); c.arc(head + 1, 0, pulse + 2.5, 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = 1;
  }
  /** Three pips over the archer: how far the bow is drawn; the last turns white and pulses when it is full. */
  drawChargePips(x: number, y: number, charge: number, now: number) {
    const c = this.ctx, stage = bowStage(charge);
    for (let i = 0; i < 3; i++) {
      const on = i < stage, full = stage === 3;
      c.fillStyle = "#000"; c.fillRect(x - 10 + i * 7, y - 1, 6, 4);
      c.fillStyle = on ? (full ? (Math.sin(now * 14) > 0 ? "#ffffff" : "#bfeaff") : "#5fd4ff") : "#2a3340";
      c.fillRect(x - 9 + i * 7, y, 4, 2);
    }
  }

  /** A cached 16x16 texture for a natural block: 4 variants, chosen by the tile's hash. Built once, drawn as an image. */
  private texCache = new Map<number, HTMLCanvasElement>();
  private wallTexs = new Map<number, HTMLCanvasElement>();
  /** A placed wall's texture: the block's colours, darker, with its own pattern (planks, bricks, panes or stone). */
  wallTex(w: number): HTMLCanvasElement | null {
    if (typeof document === "undefined") return null;
    const hit = this.wallTexs.get(w);
    if (hit) return hit;
    const it = ITEM_OF_WALL(w), tile = it ? PLACE[it] : undefined;
    if (!it || tile === undefined) return null;
    const cv = document.createElement("canvas"); cv.width = cv.height = 16;
    const g = cv.getContext("2d");
    if (!g) return null;
    const base = tint(TILE_COLOR[tile] ?? "#888888", 0.5), dark = tint(base, 0.72), light = tint(base, 1.18), r = rng(w * 131 + 7);
    g.fillStyle = base; g.fillRect(0, 0, 16, 16);
    const wood = it.includes("plank"), brick = it.includes("brick") || it === "quartzblock" || it === "sandstone" || it === "rooftile" || it === "whitewall", pane = it === "shoji" || it === "glass";
    g.fillStyle = dark;
    if (wood) { for (const y of [0, 5, 10, 15]) g.fillRect(0, y, 16, 1); g.fillRect(6, 1, 1, 4); g.fillRect(12, 6, 1, 4); g.fillRect(3, 11, 1, 4); g.fillStyle = light; g.fillRect(0, 1, 16, 1); g.fillRect(0, 6, 16, 1); g.fillRect(0, 11, 16, 1); }
    else if (brick) { for (const y of [0, 4, 8, 12]) g.fillRect(0, y, 16, 1); for (let row = 0; row < 4; row++) for (let x = (row % 2) * 4; x < 16; x += 8) g.fillRect(x, row * 4, 1, 4); g.fillStyle = light; for (let row = 0; row < 4; row++) g.fillRect(1, row * 4 + 1, 15, 1); }
    else if (pane) { g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); g.fillRect(7, 0, 2, 16); g.fillRect(0, 7, 16, 2); g.fillStyle = light; g.fillRect(2, 2, 4, 4); g.fillRect(10, 10, 4, 4); }
    else { for (let i = 0; i < 18; i++) { g.fillStyle = r() < 0.5 ? dark : light; g.fillRect(Math.floor(r() * 15), Math.floor(r() * 15), 1 + Math.floor(r() * 2), 1); } g.fillStyle = dark; g.fillRect(0, 15, 16, 1); g.fillRect(15, 0, 1, 16); }
    this.wallTexs.set(w, cv);
    return cv;
  }
  private grassTexs = new Map<number, HTMLCanvasElement>();
  /** The grass top of a block (8 variants): bright top row, shaded turf, and an uneven edge dripping into the dirt. */
  grassTex(h: number): HTMLCanvasElement | null {
    if (typeof document === "undefined") return null;
    const v = h % 8, hit = this.grassTexs.get(v);
    if (hit) return hit;
    const cv = document.createElement("canvas"); cv.width = 16; cv.height = 8;
    const g = cv.getContext("2d");
    if (!g) return null;
    const r = rng(9001 + v * 31);
    for (let x = 0; x < 16; x++) {
      const deep = 3 + Math.floor(r() * 3) + (r() < 0.15 ? 2 : 0); // how far the turf reaches down in this column
      g.fillStyle = "#7ed560"; g.fillRect(x, 0, 1, 1);
      g.fillStyle = r() < 0.3 ? "#6cc455" : "#58b947"; g.fillRect(x, 1, 1, 2);
      g.fillStyle = "#4aa23c"; g.fillRect(x, 3, 1, Math.max(0, deep - 3));
      g.fillStyle = "#3f9335"; g.fillRect(x, deep, 1, 1);
      g.fillStyle = "#2f6e2a"; if (r() < 0.5) g.fillRect(x, deep + 1, 1, 1); // the shadow under the turf
    }
    for (let n = 0; n < 4; n++) { g.fillStyle = r() < 0.5 ? "#8fe06c" : "#3f9335"; g.fillRect(Math.floor(r() * 16), 1 + Math.floor(r() * 2), 1, 1); }
    this.grassTexs.set(v, cv);
    return cv;
  }
  /** The far scenery of the Living World's biomes, between the hills and the land: a town's skyline with lit windows,
   *  great peaks, bamboo stems, a pagoda over the graves, the sea's horizon, violet shards drifting over corruption. */
  private drawBiomeBack(vw: number, vh: number, now: number, cx: number, cy: number, day: number, dn: number, botC: number[]) {
    const c = this.ctx, evNow = this.worldEvent();
    if (evNow === "sky") { // spiritual energy across the sky: slow violet ribbons
      c.globalCompositeOperation = "lighter";
      for (let b = 0; b < 3; b++) { c.fillStyle = ["#a45cff", "#6a3aff", "#ff5ad8"][b] ?? "#a45cff"; c.globalAlpha = 0.17; for (let x = 0; x < vw; x += 8) { const yy = vh * (0.1 + b * 0.08) + Math.sin(x * 0.01 + now * 0.4 + b) * 26; c.fillRect(x, yy, 8, 40 + Math.sin(x * 0.03 + now) * 12); } }
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    }
    const f = this.biomeFadeStep(now), e = f.mix * f.mix * (3 - 2 * f.mix);
    if (f.prev && e < 1) this.drawBiomeLayer(f.prev, 1 - e, vw, vh, now, cx, cy, day, dn, botC);
    if (f.cur) this.drawBiomeLayer(f.cur, e, vw, vh, now, cx, cy, day, dn, botC);
  }
  /** Which land's scenery is behind the player, and how far the change from the last one has gone (0..1, over ~2.5 s). */
  private bgCur: LBiome | null = null; private bgPrev: LBiome | null = null; private bgMix = 1; private bgNow = 0;
  private skyWd = 0; private skyWs = 0; private skyNow = 0; private skyRealm: Realm | "" = ""; private skyWasPocket = false;
  private biomeFadeStep(now: number) {
    const lb = this.lbiome(Math.floor((this.p.x + 6) / TS)), dt = Math.min(0.1, Math.max(0, now - this.bgNow)); this.bgNow = now;
    if (lb !== this.bgCur) { this.bgPrev = this.bgMix > 0.5 ? this.bgCur : this.bgPrev; this.bgCur = lb; this.bgMix = this.bgPrev === null && lb === null ? 1 : 0; }
    this.bgMix = Math.min(1, this.bgMix + dt / 2.5);
    return { cur: this.bgCur, prev: this.bgPrev, mix: this.bgMix };
  }
  private drawBiomeLayer(lb: LBiome, alpha: number, vw: number, vh: number, now: number, cx: number, cy: number, day: number, dn: number, botC: number[]) {
    if (alpha <= 0.01) return;
    const c = this.ctx;
    const par = cx * 0.22, base = vh * 0.86 - (cy - (66 * TS - vh * 0.55)) * 0.14;
    const sil = (col: number[], haze: number) => rgb(lerpC(col.map((v) => v * (0.2 + 0.8 * day)), botC, haze));
    c.globalAlpha = 0.95 * alpha;
    if (lb === "town") {
      for (let i = Math.floor(par / 46) - 1; i * 46 - par < vw + 50; i++) {
        const h = 40 + Math.floor(this.h01(i, 41) * 90), w = 30 + Math.floor(this.h01(i, 42) * 14), x = i * 46 - par;
        c.fillStyle = sil([70, 78, 98], 0.35); c.fillRect(x, base - h, w, h + vh);
        if (this.h01(i, 44) < 0.4) c.fillRect(x + w / 2 - 1, base - h - 12, 2, 12); // an antenna
        for (let wy = base - h + 6; wy < base - 6; wy += 9) for (let wxx = x + 4; wxx < x + w - 5; wxx += 7) if (this.h01(Math.floor(wxx), Math.floor(wy)) < (dn < 0.5 ? 0.45 : 0.12)) { c.fillStyle = dn < 0.5 ? "#ffd27a" : "rgba(200,220,240,0.5)"; c.fillRect(wxx, wy, 3, 4); }
      }
    } else if (lb === "mountain" || lb === "snow") {
      c.fillStyle = sil([96, 108, 136], 0.4); c.beginPath(); c.moveTo(0, vh);
      for (let x = 0; x <= vw + 10; x += 10) { const wxx = x + par * 0.8; c.lineTo(x, base - 40 - Math.abs(Math.sin(wxx * 0.006)) * 170 - vnoise(wxx * 0.02) * 40); }
      c.lineTo(vw + 10, vh); c.fill();
      c.fillStyle = "rgba(240,246,252,0.7)"; // snow on the high peaks
      for (let x = 0; x <= vw; x += 10) { const wxx = x + par * 0.8, y = base - 40 - Math.abs(Math.sin(wxx * 0.006)) * 170 - vnoise(wxx * 0.02) * 40; if (y < base - 150) c.fillRect(x, y, 10, 10); }
    } else if (lb === "bamboo") {
      c.fillStyle = sil([40, 96, 52], 0.3);
      for (let i = Math.floor(par / 14) - 1; i * 14 - par < vw + 20; i++) { const x = i * 14 - par + Math.sin(now * 0.8 + i) * 2 * this.windNow(); c.fillRect(x, base - 220 - this.h01(i, 45) * 60, 4, vh); for (let y = base - 200; y < base; y += 34) c.fillRect(x - 1, y, 6, 2); }
    } else if (lb === "cemetery" || lb === "village") { // a far pagoda or a broken roofline in the mist
      const x = vw * 0.65 - (par * 0.5) % (vw + 200) + 100;
      c.fillStyle = sil([52, 48, 60], 0.45);
      for (let k = 0; k < (lb === "cemetery" ? 4 : 2); k++) { const w = 70 - k * 14, y = base - 30 - k * 26; c.fillRect(x - w / 2, y, w, 26); c.fillRect(x - w / 2 - 8, y, w + 16, 4); }
      c.fillRect(x - 2, base - 30 - 4 * 26 - 14, 4, 18);
    } else if (lb === "coast") { // the sea to the horizon
      const sy = base - 30;
      c.fillStyle = sil([40, 96, 150], 0.25); c.fillRect(0, sy, vw, vh);
      c.fillStyle = "rgba(255,255,255,0.25)"; for (let i = 0; i < 20; i++) c.fillRect(((i * 97 + now * 6) % (vw + 40)) - 20, sy + 6 + (i * 13) % 50, 12, 1);
    } else if (lb === "corruption") {
      for (let i = 0; i < 16; i++) { const x = ((i * 131 - par * 0.3 + now * 4) % (vw + 40) + vw + 40) % (vw + 40) - 20, y = base - 80 - (i * 37) % 140 + Math.sin(now + i) * 6; c.fillStyle = i % 3 ? "#5a1a7a" : "#a43cff"; c.globalAlpha = 0.5 * alpha; c.fillRect(x, y, 4, 6); c.fillRect(x + 1, y - 2, 2, 2); }
    }
    c.globalAlpha = 1;
  }
  /** Soft fog textures (made once per light level): wisps of cloud, faded at top and bottom, tiling left to right. */
  private fogTex = new Map<number, HTMLCanvasElement>();
  private fogTexture(level: number): HTMLCanvasElement | null {
    if (typeof document === "undefined") return null;
    let cv = this.fogTex.get(level);
    if (cv) return cv;
    const W = 256, H = 72, d = level / 6, col = [58 + (192 - 58) * d, 66 + (200 - 66) * d, 88 + (214 - 88) * d].map(Math.round);
    cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"); if (!g) return null;
    const img = g.createImageData(W, H), lat = (gx: number, gy: number, period: number) => this.h01(((gx % period) + period) % period, gy * 7 + period);
    const noise = (x: number, y: number, cell: number) => { // smooth value noise, periodic across the width
      const period = W / cell, gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = lat(gx, gy, period), b = lat(gx + 1, gy, period), c2 = lat(gx, gy + 1, period), e = lat(gx + 1, gy + 1, period);
      return (a * (1 - sx) + b * sx) * (1 - sy) + (c2 * (1 - sx) + e * sx) * sy;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = noise(x, y, 64) * 0.5 + noise(x, y, 32) * 0.28 + noise(x, y, 16) * 0.14 + noise(x, y, 8) * 0.08;
      const band = Math.pow(Math.sin(Math.PI * (y + 0.5) / H), 1.4), a = Math.max(0, Math.min(1, (n - 0.32) * 2.2)) * band;
      const i = (y * W + x) * 4; img.data[i] = col[0]!; img.data[i + 1] = col[1]!; img.data[i + 2] = col[2]!; img.data[i + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0);
    this.fogTex.set(level, cv);
    return cv;
  }
  /** Fog: a light haze over everything, then three layers of soft drifting cloud that thicken towards the ground,
   *  each moving with the wind at its own depth. Coloured by the light: pale by day, blue-grey at night. */
  private drawFog(cx: number, cy: number, vw: number, vh: number, now: number, dn: number, f: number) {
    const c = this.ctx, tex = this.fogTexture(Math.round(dn * 6)), d = dn, col = [58 + (206 - 58) * d, 66 + (212 - 66) * d, 88 + (226 - 88) * d].map(Math.round);
    c.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.12 * f})`; c.fillRect(cx, cy, vw, vh);
    if (!tex) return;
    const ptx = Math.floor((this.p.x + 6) / TS), ground = (this.topAt(ptx) ?? 66) * TS - cy, dir = Math.sign(this.wind) || 1;
    const prevSmooth = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true;
    const layers = [ // far, middle, near the ground
      { s: 4, par: 0.2, sp: 5, y: ground - 150, a: 0.32 },
      { s: 3, par: 0.5, sp: 11, y: ground - 90, a: 0.4 },
      { s: 2.4, par: 0.85, sp: 19, y: ground - 40, a: 0.5 },
    ];
    for (const L of layers) {
      const tw = tex.width * L.s, th = tex.height * L.s, off = ((cx * L.par + now * L.sp * dir) % tw + tw) % tw;
      const y = cy + Math.max(-th * 0.3, Math.min(vh - th * 0.5, L.y)) + Math.sin(now * 0.25 + L.s) * 6;
      c.globalAlpha = Math.min(1, L.a * f * (1 - 0.3 * dn)); // bright fog by day is thinner to the eye than grey fog at night
      for (let x = cx - off; x < cx + vw; x += tw) c.drawImage(tex, x, Math.round(y), tw, th); // the texture tiles seamlessly
    }
    c.globalAlpha = 1; c.imageSmoothingEnabled = prevSmooth;
  }
  /** Weather and light over the scene: rain, snow, sand, spirit motes, fog, lightning; the colour of evening and
   *  night; each biome's own light (sun through the forest canopy, green bamboo shade, violet corruption). */
  private drawAtmosphere(cx: number, cy: number, vw: number, vh: number, now: number, dn: number, sunset: number) {
    const c = this.ctx, w = this.weather, ptx = Math.floor((this.p.x + 6) / TS), dep = (this.p.y + 14) / TS - (this.topAt(ptx) ?? 0), open = clamp01(1 - (dep - 2) / 8);
    const lb = this.lbiome(ptx), wind = this.wind;
    if (this.worldEvent() === "apparition" && this.apparitionGone !== this.day) { // a pale figure among the graves, flickering
      const a = this.apparitionPos(), f = 0.35 + Math.sin(now * 3) * 0.15 + (Math.sin(now * 17) > 0.9 ? -0.2 : 0);
      c.globalAlpha = Math.max(0.1, f); c.fillStyle = "#dfeeff"; c.fillRect(a.x - 5, a.y - 28, 10, 22); c.fillRect(a.x - 3, a.y - 34, 6, 6); c.fillRect(a.x - 6, a.y - 6, 12, 6);
      c.fillStyle = "#0a0a14"; c.fillRect(a.x - 2, a.y - 32, 1, 1); c.fillRect(a.x + 1, a.y - 32, 1, 1); c.globalAlpha = 1;
    }
    // place light
    if (open > 0) {
      c.globalAlpha = open;
      if (sunset > 0.1) { c.fillStyle = `rgba(255,140,60,${0.1 * sunset})`; c.fillRect(cx, cy, vw, vh); }
      if (dn < 0.6) { c.fillStyle = `rgba(30,40,110,${0.14 * (1 - dn / 0.6)})`; c.fillRect(cx, cy, vw, vh); }
      const tintOf = (b: LBiome | null) => b === "bamboo" ? "rgba(60,140,60,0.07)" : b === "mountain" ? "rgba(120,150,200,0.06)" : b === "corruption" ? "rgba(120,40,160,0.12)" : b === "cemetery" ? "rgba(40,44,60,0.12)" : b === "forest" ? "rgba(40,110,50,0.05)" : "";
      const em = this.bgMix * this.bgMix * (3 - 2 * this.bgMix); // the land's own light changes as smoothly as its scenery
      for (const [b, a] of [[this.bgPrev, 1 - em], [this.bgCur, em]] as const) { const t2 = tintOf(b); if (t2 && a > 0.01) { c.globalAlpha = open * a; c.fillStyle = t2; c.fillRect(cx, cy, vw, vh); } }
      c.globalAlpha = open;
      if (lb === "forest" && dn > 0.6 && w.rain < 0.3) { // sun through the canopy: shafts that move with the leaves
        c.globalCompositeOperation = "lighter"; c.fillStyle = "rgba(255,240,180,0.05)";
        for (let i = 0; i < 6; i++) { const x = cx + ((i * 173 + Math.sin(now * 0.3 + i) * 20 + wind * 10) % vw); c.beginPath(); c.moveTo(x, cy); c.lineTo(x + 30, cy); c.lineTo(x + 110, cy + vh); c.lineTo(x + 60, cy + vh); c.fill(); }
        c.globalCompositeOperation = "source-over";
      }
      c.globalAlpha = 1;
    }
    if (open <= 0) return;
    const R = (i: number, k: number) => this.h01(i, k);
    // rain and its splashes
    if (w.rain > 0.02) {
      const n = Math.round(260 * w.rain), slant = wind * 6 + 2;
      c.strokeStyle = `rgba(175,205,240,${0.45 * open})`; c.lineWidth = 1; c.beginPath();
      for (let i = 0; i < n; i++) { const x = cx + ((R(i, 1) * (vw + 100) - now * slant * 40) % (vw + 100) + vw + 100) % (vw + 100) - 50, y = cy + (R(i, 2) * vh + now * (700 + R(i, 3) * 200)) % vh; c.moveTo(x, y); c.lineTo(x + slant, y + 10); }
      c.stroke();
      c.fillStyle = `rgba(200,225,255,${0.5 * open})`;
      for (let i = 0; i < n / 6; i++) { const tx = Math.floor((cx + R(i, 4) * vw) / TS), ty = this.topAt(tx); if (ty === undefined) continue; const ph = (now * 3 + R(i, 5)) % 1; if (ph < 0.3) { const sx = tx * TS + R(i, 6) * 14, sy = ty * TS; c.fillRect(sx - ph * 8, sy - 2 - ph * 4, 1, 1); c.fillRect(sx + ph * 8, sy - 2 - ph * 4, 1, 1); } }
    }
    if (w.snow > 0.02) { // snowflakes drift down slowly, swaying; bigger (nearer) ones fall a little faster
      for (let i = 0; i < 170 * w.snow; i++) {
        const big = R(i, 10) < 0.3, fall = (big ? 20 : 11) + R(i, 9) * 9, sway = Math.sin(now * (0.6 + R(i, 11) * 0.5) + i) * (big ? 9 : 6);
        const x = cx + ((R(i, 7) * vw + sway + now * wind * (big ? 10 : 6) - cx * (big ? 0 : 0.15)) % vw + vw) % vw, y = cy + ((R(i, 8) * vh + now * fall - cy * (big ? 0 : 0.15)) % vh + vh) % vh;
        c.fillStyle = big ? `rgba(255,255,255,${0.9 * open})` : `rgba(235,242,250,${0.7 * open})`; c.fillRect(Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1);
      }
    }
    if (w.sand > 0.02) { c.fillStyle = `rgba(220,190,140,${0.35 * w.sand * open})`; c.fillRect(cx, cy, vw, vh); c.fillStyle = `rgba(240,215,170,${0.6 * open})`; for (let i = 0; i < 120 * w.sand; i++) { const x = cx + ((R(i, 11) * vw + now * 600 * Math.sign(wind || 1)) % vw + vw) % vw, y = cy + R(i, 12) * vh; c.fillRect(x, y, 6, 1); } }
    if (w.spirit > 0.02) { for (let i = 0; i < 70 * w.spirit; i++) { const x = cx + R(i, 13) * vw + Math.sin(now * 0.7 + i) * 10, y = cy + vh - ((R(i, 14) * vh + now * 30) % vh); c.fillStyle = i % 3 ? "rgba(164,60,255,0.6)" : "rgba(232,184,255,0.7)"; c.fillRect(x, y, 2, 2); } }
    if (w.fog > 0.02) this.drawFog(cx, cy, vw, vh, now, dn, w.fog * open);
    // lightning: the same second for everyone (world time), a bolt and a flash, thunder close behind
    if (w.storm > 0.5) {
      const sec = Math.floor((this.day + this.time) * 2400);
      if (lightningAt(this.seed, sec, w.storm) && this.boltAt !== sec) { this.boltAt = sec; this.boltX = cx + this.h01(sec, 15) * vw; this.flashW = 1; this.sfx.play("thunder"); this.shake = Math.max(this.shake, 3); }
      if (this.flashW > 0) {
        c.fillStyle = `rgba(230,235,255,${0.45 * this.flashW * open})`; c.fillRect(cx, cy, vw, vh);
        if (this.flashW > 0.6) { c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.beginPath(); let x = this.boltX, y = cy; c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (this.h01(this.boltAt, k + 20) - 0.5) * 40; y += vh * 0.07; c.lineTo(x, y); } c.stroke(); }
        this.flashW = Math.max(0, this.flashW - 0.06);
      }
    }
  }
  /** A block of the expanded set as an image (cached by tile and variant). */
  blockCanvas(t: number, v: number): HTMLCanvasElement | null {
    const b = BLOCK[t];
    if (!b || typeof document === "undefined") return null;
    const key = -(t * 16 + v), hit = this.texCache.get(key);
    if (hit) return hit;
    const cv = this.gridCanvas(blockPixels(b, v));
    if (cv) this.texCache.set(key, cv);
    return cv;
  }
  turfCanvas(t: number, v: number): HTMLCanvasElement | null {
    const b = BLOCK[t];
    if (!b || typeof document === "undefined") return null;
    const key = -(t * 16 + v) - 100000, hit = this.texCache.get(key);
    if (hit) return hit;
    const cv = this.gridCanvas(turfPixels(b, v));
    if (cv) this.texCache.set(key, cv);
    return cv;
  }
  private gridCanvas(gr: Grid): HTMLCanvasElement | null {
    const cv = document.createElement("canvas"); cv.width = gr[0]?.length ?? 16; cv.height = gr.length;
    const g = cv.getContext("2d");
    if (!g) return null;
    gr.forEach((row, y) => row.forEach((col, x) => { if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } }));
    return cv;
  }
  /** The player was in water last frame (for the splash). */ inWater = false;
  /** How hard the wind blows now, in pixels of sway (the weather can raise it). */
  windNow() { return 0.6 + Math.abs(this.wind) * 1.2; }
  // ---------- the sound of the place (audio.ts) ----------
  private envT = 0; private envWater = 0; private stepT = 0;
  /** What the ambience needs to hear: weather, how deep, water nearby; and the sounds of things near the player. */
  soundEnv(dt: number): Env {
    const p = this.p, ptx = Math.floor((p.x + 6) / TS), pty = Math.floor((p.y + 14) / TS), depth = pty - (this.topAt(ptx) ?? 0), ac = this.sfx.ac;
    this.envT -= dt;
    if (this.envT <= 0 && !this.pocket) { // look around every so often: water to hear, things that make a sound
      this.envT = 0.5;
      let water = 0, best: { kind: Spot; d: number; dx: number } | null = null;
      const near = (kind: Spot, x: number, y: number) => { const dx = x - ptx, d = Math.hypot(dx, y - pty); if (!best || d < best.d) best = { kind, d, dx }; };
      for (let y = pty - 10; y <= pty + 10; y += 2) for (let x = ptx - 16; x <= ptx + 16; x += 2) {
        const t = this.get(x, y);
        if (t === WATER) { water++; if (this.get(x, y + 1) === WATER && this.get(x + 1, y) === AIR) near("waterfall", x, y); else if (this.get(x, y - 1) === AIR) near("stream", x, y); }
        else if (t === SHRINE) near("bell", x, y);
        else if (t === CAMPFIRE) near("fire", x, y);
        else if (t === BAMBOO_T && Math.abs(this.wind) > 0.5) near("creak", x, y);
        else if (t === STREETLAMP && this.isNight()) near("hum", x, y);
      }
      this.envWater = Math.min(1, water / 30);
      const b = best as { kind: Spot; d: number; dx: number } | null;
      if (b && ac) this.amb.spot(ac, b.kind, b.dx / 16, Math.max(0, 1 - b.d / 18), depth > 12);
    }
    // footsteps: the ground decides the sound; caves give them an echo
    if (this.p.ground && Math.abs(p.vx) > 40 && (this.stepT -= dt * Math.abs(p.vx) / 190) <= 0 && ac && !this.sfx.muted) {
      this.stepT = 0.38;
      const under = this.get(ptx, Math.floor((p.y + 30) / TS)), wet = this.get(ptx, pty) === WATER;
      const kind: Spot = wet ? "step_water" : under === ASPHALT_T || under === PAVING_T ? "step_road" : under === SAND || under === SNOW ? "step_sand" : TOOL_CLASS[under] === "axe" ? "step_wood" : TOOL_CLASS[under] === "shovel" || TURFS.has(under) ? "step_soft" : "step_stone";
      this.amb.spot(ac, kind, 0, 0.8, depth > 12);
    }
    return { rain: this.weather.rain + this.weather.storm * 0.4, wind: this.weather.wind, depth, water: this.envWater, waves: this.lbiome(ptx) === "coast", duck: !!this.dialog || this.speech.length > 0 };
  }
  // ---------- weather (weather.ts) ----------
  weather: WeatherNow = weatherAt(0, "living", 1, 0.3);
  /** The climate here: a pocket has none (clear), the Living World's biomes have their own. */
  climate(): Climate | null {
    if (this.pocket) return null; if (this.realm !== "living") return this.realm;
    const tx = Math.floor((this.p.x + 6) / TS), lb = this.lbiome(tx);
    if (lb) return lb;
    const old = this.biome(tx); return old === "forest" ? "living" : old; // the original land's snowfields and desert count too
  }
  /** The real season (from today's date, the same for every player). Tests and tools may pin it. */
  seasonPin: Season | null = null;
  season(): Season { return this.seasonPin ?? seasonOf(new Date()); }
  /** The season as the Living World shows it (the other realms have none). */
  private landSeason(): Season { return this.realm === "living" && !this.pocket ? this.season() : "summer"; }
  updateWeather() { const cl = this.climate(); this.weather = cl ? weatherAt(this.seed, cl, this.day, this.time, this.season()) : { kind: "clear", rain: 0, snow: 0, fog: 0, wind: 0, storm: 0, spirit: 0, sand: 0, dim: 1 }; }
  private boltAt = -1; private boltX = 0; private flashW = 0;
  /** Water: translucent, its surface rippling, a little lighter at the top. */
  private drawWater(x: number, y: number, px: number, py: number, now: number) {
    const c = this.ctx, surf = this.get(x, y - 1) !== WATER;
    c.fillStyle = "rgba(42,106,168,0.62)"; c.fillRect(px, py, TS + 0.5, TS + 0.5);
    c.fillStyle = "rgba(90,160,220,0.35)";
    for (let i = 0; i < 3; i++) { const yy = (Math.floor(now * 6 + x * 3 + i * 5 + y * 7) % 16); c.fillRect(px + ((x * 5 + i * 6) % 12), py + yy, 4, 1); }
    if (surf) { const w = Math.round(Math.sin(now * 2.5 + x * 0.9) * 1); c.fillStyle = "rgba(200,235,255,0.8)"; c.fillRect(px, py + 1 + w, TS + 0.5, 1); c.fillStyle = "rgba(160,210,250,0.5)"; c.fillRect(px, py + 2 + w, TS + 0.5, 2); }
  }
  tileTex(t: number, h: number): HTMLCanvasElement | null {
    if (BLOCK[t]) return this.blockCanvas(t, h % 8);
    const kind = NATURAL[t];
    if (!kind || typeof document === "undefined") return null;
    const v = h % 8, key = t * 16 + v, hit = this.texCache.get(key);
    if (hit) return hit;
    const cv = document.createElement("canvas"); cv.width = cv.height = 16;
    const g = cv.getContext("2d");
    if (!g) return null;
    const base = TILE_COLOR[t] ?? "#888888", r = rng(t * 977 + v * 131 + 7);
    const P = [tint(base, 0.72), tint(base, 0.86), base, tint(base, 1.12), tint(base, 1.26)];
    const px = (x: number, y: number, i: number) => { g.fillStyle = P[Math.max(0, Math.min(4, i))] ?? base; g.fillRect(x, y, 1, 1); };
    g.fillStyle = base; g.fillRect(0, 0, 16, 16);
    if (kind === "soil" || kind === "sand" || kind === "snow") {
      // grain: a dither of darker and lighter specks, finer for sand and snow
      const dark = kind === "soil" ? 0.2 : 0.1, light = kind === "soil" ? 0.1 : 0.14;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = r(); if (q < dark) px(x, y, 1); else if (q > 1 - light) px(x, y, 3); }
      if (kind === "soil") {
        // clods: soft lumps lit from the top-left, the way the trees' leaves are shaded
        for (let n = 0; n < 4; n++) { const x = Math.floor(r() * 13), y = Math.floor(r() * 13), w = 2 + Math.floor(r() * 2); for (let i = 0; i < w; i++) { px(x + i, y, 3); px(x + i, y + 1, 2); px(x + i, y + 2, 1); } px(x + w, y + 1, 0); px(x + w - 1, y + 2, 0); }
        // a thin root wandering through
        if (r() < 0.6) { let x = Math.floor(r() * 16), y = Math.floor(r() * 4); for (let i = 0; i < 9; i++) { g.fillStyle = "#4a2c18"; g.fillRect(x, y, 1, 1); y++; if (r() < 0.45) x += r() < 0.5 ? -1 : 1; x = Math.max(0, Math.min(15, x)); } }
        // one or two small stones, grey against the brown
        for (let n = 0; n < (r() < 0.5 ? 1 : 2); n++) { const x = Math.floor(r() * 13), y = Math.floor(r() * 13); g.fillStyle = "#6c6f78"; g.fillRect(x, y, 2, 2); g.fillStyle = "#8b8f9a"; g.fillRect(x, y, 1, 1); g.fillStyle = "#45474e"; g.fillRect(x + 1, y + 1, 1, 1); }
      }
      if (kind === "sand") for (let n = 0; n < 2; n++) { const y = 3 + Math.floor(r() * 10), x = Math.floor(r() * 8); for (let i = 0; i < 6; i++) px(x + i, y + (i > 2 ? 1 : 0), 1); } // wind ripples
      if (kind === "snow") {
        // packed drifts with blue shadow under each layer, and a few sparkles
        for (let y = 4 + (v % 3); y < 16; y += 5) { g.fillStyle = "#d4e4f2"; for (let x = 0; x < 16; x++) if (r() < 0.75) g.fillRect(x, y + (r() < 0.25 ? 1 : 0), 1, 1); }
        for (let n = 0; n < 3; n++) { g.fillStyle = "#cfe3f5"; g.fillRect(Math.floor(r() * 15), Math.floor(r() * 15), 1, 1); g.fillStyle = "#ffffff"; g.fillRect(Math.floor(r() * 15), Math.floor(r() * 15), 1, 1); }
      }
      if (kind === "sand") for (let n = 0; n < 3; n++) { const x = Math.floor(r() * 15), y = Math.floor(r() * 15); px(x, y, r() < 0.5 ? 0 : 4); } // a darker or brighter grain here and there
    } else if (kind === "stone" || kind === "dark") {
      // fitted rocks: each a lit top-left edge and a shadowed bottom-right, with cracks between
      for (let n = 0; n < 4; n++) {
        const w = 5 + Math.floor(r() * 5), hh = 4 + Math.floor(r() * 4), x = Math.floor(r() * (17 - w)), y = Math.floor(r() * (17 - hh)), shade = r() < 0.5 ? 2 : r() < 0.5 ? 3 : 1;
        g.fillStyle = P[shade] ?? base; g.fillRect(x, y, w, hh);
        g.fillStyle = P[Math.min(4, shade + 1)] ?? base; g.fillRect(x, y, w - 1, 1); g.fillRect(x, y, 1, hh - 1);
        g.fillStyle = P[0] ?? base; g.fillRect(x + 1, y + hh - 1, w - 1, 1); g.fillRect(x + w - 1, y + 1, 1, hh - 1);
      }
      for (let n = 0; n < 10; n++) px(Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.5 ? 1 : 3);
      // a hairline crack running across some of the stones
      if (r() < 0.5) { let x = Math.floor(r() * 4), y = 3 + Math.floor(r() * 10); for (let i = 0; i < 7 + Math.floor(r() * 6) && x < 16; i++) { px(x, y, 0); x++; if (r() < 0.4) y += r() < 0.5 ? -1 : 1; y = Math.max(0, Math.min(15, y)); } }
      if (kind === "dark") for (let n = 0; n < 2; n++) { g.fillStyle = "rgba(150,110,220,0.35)"; g.fillRect(Math.floor(r() * 15), Math.floor(r() * 15), 1, 1); }
    } else if (kind === "strata") {
      // layered sandstone: soft bands with a darker seam
      for (let y = 0; y < 16; y++) { const band = Math.floor((y + v * 2) / 4) % 3; g.fillStyle = P[band === 0 ? 2 : band === 1 ? 3 : 1] ?? base; g.fillRect(0, y, 16, 1); }
      for (let y = 3; y < 16; y += 5) { g.fillStyle = P[0] ?? base; for (let x = 0; x < 16; x++) if (r() < 0.7) g.fillRect(x, y + (r() < 0.2 ? 1 : 0), 1, 1); }
      for (let n = 0; n < 12; n++) px(Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.5 ? 1 : 4);
    } else if (kind === "ice") {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() < 0.12) px(x, y, 3);
      g.fillStyle = "rgba(255,255,255,0.55)"; for (let i = 0; i < 6; i++) g.fillRect(2 + i, 9 - i, 1, 1); for (let i = 0; i < 4; i++) g.fillRect(9 + i, 13 - i, 1, 1);
      g.fillStyle = "rgba(40,90,130,0.25)"; g.fillRect(0, 15, 16, 1); g.fillRect(15, 0, 1, 16);
    }
    this.texCache.set(key, cv);
    return cv;
  }

  /** Which animation a body is in. */
  poseOf(ground: boolean, vx: number, vy: number, dashing: boolean, hurt: boolean, anim: number, t: number): Pose {
    const phase = anim * 13;
    if (dashing) return { mode: "dash", phase, t };
    if (hurt) return { mode: "hurt", phase, t };
    if (!ground) return { mode: vy < -60 ? "jump" : "fall", phase, t };
    if (Math.abs(vx) > 235) return { mode: "run", phase, t };
    if (Math.abs(vx) > 25) return { mode: "walk", phase, t };
    return { mode: "idle", phase, t };
  }
  /** The free arm: swings against the legs when walking, reaches up when jumping, out when falling. */
  /** A world angle (facing f) as one of the body's arm directions, and back. */
  static armStep(ang: number, f: number): number { const la = f > 0 ? ang : Math.PI - ang; return ((Math.round((la / (Math.PI * 2)) * ARM_STEPS) % ARM_STEPS) + ARM_STEPS) % ARM_STEPS; }
  static armWorld(step: number, f: number): number { const la = (step / ARM_STEPS) * Math.PI * 2; return f > 0 ? la : Math.PI - la; }
  armAngle(pose: Pose, f: number, armed = false) {
    if (armed) { // a blade is held forward and up, ready, and rocks with the step
      const sway = pose.mode === "walk" ? Math.cos(pose.phase) * 0.12 : pose.mode === "run" ? Math.cos(pose.phase) * 0.2 - 0.15 : pose.mode === "jump" ? -0.5 : pose.mode === "fall" ? 0.25 : pose.mode === "dash" ? 0.6 : Math.sin(pose.t * 2.4) * 0.04;
      return f > 0 ? -0.55 + sway : Math.PI + 0.55 - sway;
    }
    const down = f > 0 ? 1.15 : Math.PI - 1.15, swing = Math.cos(pose.phase);
    const off = pose.mode === "walk" ? swing * 0.55 : pose.mode === "run" ? swing * 0.95 : pose.mode === "jump" ? -1.9 : pose.mode === "fall" ? -1.1 : pose.mode === "dash" ? 1.6 : pose.mode === "hurt" ? -0.9 : Math.sin(pose.t * 2.4) * 0.06;
    return f > 0 ? down + off : down - off;
  }
  /** Another player in a shared world, drawn from the same sprite source as everyone else (bodyRects). */
  drawRemote(o: Remote, now: number) {
    const c = this.ctx, f = o.face < 0 ? -1 : 1, x = Math.round(o.x) + 6, y = Math.round(o.y);
    let pose = this.poseOf(o.ground !== false, o.vx ?? (o.moving ? 150 * f : 0), o.vy ?? 0, false, false, o.anim ?? 0, now + o.x * 0.01);
    // what they are doing, as they did it: falling when their life is gone, else the action they started
    const ms = performance.now();
    if (o.hp <= 0) { o.downAt ??= ms; pose = { mode: "death", phase: Math.min(0.99, (ms - o.downAt) / 1100), t: now }; }
    else { delete o.downAt; if (o.act && ms - o.act.at < o.act.dur * 1000) pose = { mode: o.act.mode, phase: (ms - o.act.at) / (o.act.dur * 1000), t: now }; }
    const cyc = o.moving && o.ground ? Math.sin((o.anim ?? 0) * 13) : o.ground === false ? 0.8 : 0;
    const big = !!o.form;
    c.save();
    if (o.status === "away") c.globalAlpha = 0.45;
    c.translate(x, y); c.scale(f, 1);
    const R = (ax: number, ay: number, w: number, h: number) => c.fillRect(ax, ay, w, h);
    if (big) { const flow = Math.sin(now * 8) * 2 + (o.moving ? 4 : 0); c.fillStyle = "#08080b"; c.beginPath(); c.moveTo(-4, 14); c.lineTo(-9 - flow, 27); c.lineTo(-13 - flow, 30); c.lineTo(-2, 26); c.lineTo(2, 15); c.fill(); }
    const rr = ["reaper", "hollow", "quincy"].filter((q) => (o.race ?? "").toLowerCase().includes(q === "reaper" ? "reaper" : q));
    const held = o.held;
    let ang: number | null = null;
    if (o.swing > 0 && held === "sword") { const e = 1 - (1 - o.swing) ** 3, base = f > 0 ? 0 : Math.PI; ang = base + f * (-1.4 + 2.8 * e); }
    else if (held && o.aa !== undefined && weaponOf(held as Slot)?.type === "bow") { ang = o.aa; pose = { mode: "ranged", phase: 0.5, t: now }; }
    else if (held) ang = this.armAngle(pose, f, held === "sword" || !!weaponOf(held as Slot | null));
    const armAng = ang === null ? undefined : Game.armStep(ang, f);
    const fp = this.framed(pose), ro: BodyOpts = { armor: false, haori: false, bankai: big, races: rr, armAng }, body = bodyRects(o.look, cyc, ro, fp), bob = body.bob;
    const im = this.charImg(o.look, ro, fp);
    c.drawImage(im.cv, -im.sp.ox, -im.sp.oy);
    c.translate(body.lean, -bob);
    if (o.mask) { c.fillStyle = "#fafafa"; R(-3, 5, 8, 7); c.fillStyle = "#c00010"; R(-3, 6, 4, 1); R(-3, 8, 3, 1); R(-3, 10, 4, 1); c.fillStyle = "#000"; R(1, 7, 4, 2); R(0, 11, 5, 1); }
    c.restore();
    c.save();
    if (o.status === "away") c.globalAlpha = 0.45;
    if (armAng === undefined) { c.restore(); return; }
    const hand = im.sp.hand ?? [5, 19], hx = x + f * hand[0], hy = y + hand[1];
    if (o.aa !== undefined && (o.bc ?? 0) > 0 && weaponOf(held as Slot)?.type === "bow") this.drawChargePips(x, y - 12, o.bc ?? 0, now);
    c.translate(hx, hy); c.rotate(Game.armWorld(armAng, f));
    if (held === "sword") {
      const len = big ? 32 : 22;
      c.fillStyle = "#3a1010"; c.fillRect(-4, -1.5, 6, 3); c.fillStyle = "#d9b44a"; c.fillRect(2, -3.5, 2, 7);
      c.fillStyle = big ? "#050507" : "#b9c0cc"; c.fillRect(4, -1.5, len, 3); c.fillStyle = "#fff"; c.fillRect(4, -1.5, len, 1);
    } else if (held && weaponOf(held as Slot)?.type === "bow") {
      this.drawBow(held as Slot, o.aa !== undefined ? o.bc ?? 0 : -1, now);
    } else if (held && held !== "pick" && (ITEMS as readonly string[]).includes(held)) {
      if (toolOf(held as Slot)) { c.rotate(Math.PI / 4); this.drawArt(held as Slot, -3, -13, 1); } else this.drawArt(held as Slot, 2, -5, 0.6);
    } else if (held === "pick") { c.rotate(Math.PI / 4); this.drawArt("pick", -3, -13, 1); }
    c.restore();
  }
  /** Names, levels and life over the other players, drawn above the darkness so they stay readable. */
  drawNameTags() {
    if (!this.others.size) return;
    const c = this.ctx;
    c.font = "bold 8px 'Pixel Digits', 'Pixelify Sans', monospace"; c.textAlign = "center"; c.lineWidth = 2; c.strokeStyle = "#000";
    for (const o of this.others.values()) {
      if (o.realm !== this.realm) continue;
      const cx = Math.round(o.x) + 6, top = Math.round(o.y) - 6;
      const tag = `${o.host ? "★ " : ""}${o.name} · ${o.level}`;
      c.globalAlpha = o.status === "away" ? 0.6 : 1;
      c.strokeText(tag, cx, top - 4); c.fillStyle = o.host ? "#ffd23c" : "#ffffff"; c.fillText(tag, cx, top - 4);
      if (o.status && o.status !== "ok") { const s = o.status === "away" ? "reconnecting…" : "lagging"; c.strokeText(s, cx, top - 13); c.fillStyle = "#ff9a3a"; c.fillText(s, cx, top - 13); }
      const w = 18, k = Math.max(0, Math.min(1, o.hp / Math.max(1, o.maxHp)));
      c.fillStyle = "rgba(0,0,0,0.7)"; c.fillRect(cx - w / 2 - 1, top - 1, w + 2, 4);
      c.fillStyle = k > 0.35 ? "#4cd964" : "#d7263d"; c.fillRect(cx - w / 2, top, w * k, 2);
      c.globalAlpha = 1;
    }
  }

  /** The blocks of one map cell, remembered for the world map (forgotten when one of them changes). */
  private mapCells = new Map<string, Uint8Array>();
  private mapCell(cx: number, cy: number): Uint8Array {
    const key = `${this.realm}:${cx},${cy}`, hit = this.mapCells.get(key);
    if (hit) return hit;
    const a = new Uint8Array(MAP_CW * MAP_CH);
    for (let j = 0; j < MAP_CH; j++) for (let i = 0; i < MAP_CW; i++) {
      const x = cx * MAP_CW + i, y = cy * MAP_CH + j;
      if (y >= WH || (!this.endless && (x < 0 || x >= WW))) { a[j * MAP_CW + i] = 254; continue; }
      const t = this.get(x, y);
      a[j * MAP_CW + i] = t !== AIR ? t : this.wallAt(x, y) ? 255 : y < (this.topAt(x) ?? 0) ? 253 : 0;
    }
    if (this.mapCells.size > 6000) this.mapCells.clear();
    this.mapCells.set(key, a);
    return a;
  }
  private mapBuf: HTMLCanvasElement | null = null;
  /** The full world map: explored land in its real colours, everything else black; landmarks, people and bosses
   *  only where someone has been. view: the tile at the centre and pixels per tile. Render side only. */
  drawWorldMap(cv: HTMLCanvasElement, view: { cx: number; cy: number; s: number }, now = performance.now() / 1000) {
    const m = cv.getContext("2d");
    if (!m) return;
    const W = cv.width, H = cv.height, s = view.s;
    let x0 = Math.floor(view.cx - W / 2 / s), x1 = Math.ceil(view.cx + W / 2 / s);
    if (!this.endless) { x0 = Math.max(0, x0); x1 = Math.min(WW - 1, x1); }
    const y0 = Math.max(0, Math.floor(view.cy - H / 2 / s)), y1 = Math.min(WH - 1, Math.ceil(view.cy + H / 2 / s));
    m.fillStyle = "#000"; m.fillRect(0, 0, W, H);
    if (x1 < x0 || y1 < y0) return;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const buf = (this.mapBuf ??= document.createElement("canvas"));
    if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
    const b = buf.getContext("2d");
    if (!b) return;
    const img = b.createImageData(bw, bh), d = img.data;
    const sky = this.realm === "hueco" ? [26, 20, 40] : this.realm === "soul" ? [70, 110, 160] : [92, 150, 215];
    for (let cx = Math.floor(x0 / MAP_CW); cx <= Math.floor(x1 / MAP_CW); cx++) for (let cy = Math.floor(y0 / MAP_CH); cy <= Math.floor(y1 / MAP_CH); cy++) {
      if (!this.isExplored(cx * MAP_CW, cy * MAP_CH)) continue;
      const cell = this.mapCell(cx, cy);
      for (let j = 0; j < MAP_CH; j++) for (let i = 0; i < MAP_CW; i++) {
        const x = cx * MAP_CW + i, y = cy * MAP_CH + j;
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        const t = cell[j * MAP_CW + i] ?? 0, o = ((y - y0) * bw + (x - x0)) * 4;
        let r = 0, g = 0, bb = 0;
        if (t === 254) continue;
        if (t === 253) { const k = 1 - (y / WH) * 0.35; r = sky[0]! * k; g = sky[1]! * k; bb = sky[2]! * k; }
        else if (t === 255) { r = 34; g = 28; bb = 36; }
        else if (t === 0) { r = 52; g = 44; bb = 58; } // cave air
        else { const mc = MINI[t]; if (mc) { r = mc[0] ?? 0; g = mc[1] ?? 0; bb = mc[2] ?? 0; } else { r = g = bb = 120; } }
        if (t !== 253 && t !== 0 && t !== 255 && (y + x) % 2 === 0) { r *= 0.92; g *= 0.92; bb *= 0.92; } // a faint pixel grain
        d[o] = r; d[o + 1] = g; d[o + 2] = bb; d[o + 3] = 255;
      }
    }
    b.putImageData(img, 0, 0);
    const sx = (x: number) => (x - view.cx) * s + W / 2, sy = (y: number) => (y - view.cy) * s + H / 2;
    m.imageSmoothingEnabled = false;
    m.drawImage(buf, sx(x0), sy(y0), bw * s, bh * s);
    // landmarks the team has found
    m.font = "bold 11px ui-monospace, monospace"; m.textAlign = "center"; m.textBaseline = "bottom";
    for (const st of this.sites[this.realm] ?? []) {
      const lx = st.x + st.w / 2;
      if (!this.isExplored(lx, st.y)) continue;
      const X = sx(lx), Y = sy(st.y);
      if (X < -40 || X > W + 40 || Y < -20 || Y > H + 20) continue;
      const gate = st.kind === "gate" || st.kind === "senkaimon" || st.kind === "rift" || !!st.portal;
      m.fillStyle = gate ? "#c084ff" : st.kind === "village" || st.kind === "house" || st.kind === "camp" ? "#ffd27a" : "#e8e2d0";
      m.beginPath(); m.moveTo(X, Y - 7); m.lineTo(X + 5, Y); m.lineTo(X, Y + 7); m.lineTo(X - 5, Y); m.closePath(); m.fill();
      m.strokeStyle = "#000"; m.lineWidth = 1.5; m.stroke();
      if (s >= 1.5) { const label = st.name ?? MAP_SITE_NAME[st.kind]; m.lineWidth = 3; m.strokeText(label, X, Y - 9); m.fillText(label, X, Y - 9); }
    }
    if (this.realm === "living") for (let i = 0; i < SHRINE_COUNT; i++) { // the Corrupted Shrines the team has seen
      const b = this.shrineCache.get(`${i}:${this.shrineGens[i] ?? 0}`);
      if (!b || !this.isExplored(b.x, b.y)) continue;
      const X = sx(b.x), Y = sy(b.y), col = b.stars === 3 ? "#ff4a5a" : b.stars === 2 ? "#ffb02b" : "#ffe680";
      m.fillStyle = "#a43cff"; m.beginPath(); m.arc(X, Y, 6, 0, Math.PI * 2); m.fill(); m.strokeStyle = "#000"; m.lineWidth = 1.5; m.stroke();
      m.fillStyle = col; m.fillText("★".repeat(b.stars ?? 1), X, Y - 8);
      if (s >= 1.5) { m.lineWidth = 3; m.strokeText(b.name ?? "", X, Y - 20); m.fillStyle = "#e3c8ff"; m.fillText(b.name ?? "", X, Y - 20); }
    }
    for (const n of this.npcs) { const tx = n.x / TS, ty = n.y / TS; if (!this.isExplored(tx, ty)) continue; m.fillStyle = "#7dffa0"; m.fillRect(sx(tx) - 2, sy(ty) - 3, 4, 5); }
    for (const e of this.enemies) if (isBoss(e)) {
      const tx = (e.x + e.w / 2) / TS, ty = (e.y + e.h / 2) / TS;
      if (!this.isExplored(tx, ty)) continue;
      const X = sx(tx), Y = sy(ty), pulse = 6 + Math.sin(now * 5) * 2;
      m.fillStyle = "#ff3b5c"; m.beginPath(); m.arc(X, Y, pulse, 0, Math.PI * 2); m.fill(); m.strokeStyle = "#fff"; m.lineWidth = 2; m.stroke();
    }
    // teammates, each in their own colour, then you
    for (const o of this.others.values()) {
      if (o.realm !== this.realm) continue;
      const X = sx((o.x + 6) / TS), Y = sy((o.y + 14) / TS);
      m.fillStyle = teamColor(o.id); m.strokeStyle = "#000"; m.lineWidth = 2;
      m.beginPath(); m.arc(X, Y, 5, 0, Math.PI * 2); m.fill(); m.stroke();
      m.lineWidth = 3; m.strokeText(o.name, X, Y - 8); m.fillText(o.name, X, Y - 8);
    }
    const X = sx((this.p.x + 6) / TS), Y = sy((this.p.y + 14) / TS);
    m.fillStyle = "#ffffff"; m.strokeStyle = "#a45cff"; m.lineWidth = 3;
    m.beginPath(); m.arc(X, Y, 6, 0, Math.PI * 2); m.fill(); m.stroke();
  }
  /** Where the map view should start: on the player. */
  mapHome() { return { cx: (this.p.x + 6) / TS, cy: (this.p.y + 14) / TS }; }
  drawMini(cv: HTMLCanvasElement) {
    const m = cv.getContext("2d");
    if (!m) return;
    const pk = this.pocket;
    if (pk) { m.fillStyle = "#05030a"; m.fillRect(0, 0, cv.width, cv.height); m.fillStyle = pk.mote; m.font = "9px monospace"; m.textAlign = "center"; m.fillText(pk.label, cv.width / 2, cv.height / 2 + 3); return; }
    const w = cv.width, h = cv.height, p = this.p;
    const ptx = Math.floor((p.x + 6) / TS), pty = Math.floor((p.y + 14) / TS);
    const ox = this.endless ? ptx - (w >> 1) : Math.max(0, Math.min(WW - w, ptx - (w >> 1))), oy = Math.max(0, Math.min(WH - h, pty - (h >> 1)));
    const img = m.createImageData(w, h), d = img.data;
    const sky = this.dayL;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const tx = ox + x, ty = oy + y, i = (y * w + x) * 4, idx = ty * WW + tx, core = tx >= 0 && tx < WW;
      let r = 0, g = 0, b = 0;
      if (this.isExplored(tx, ty)) {
        const t = core ? this.tiles[idx] ?? 0 : this.get(tx, ty), mc = MINI[t];
        if (mc) { r = mc[0] ?? 0; g = mc[1] ?? 0; b = mc[2] ?? 0; }
        else if (this.wallAt(tx, ty)) { r = 30; g = 26; b = 30; }
        else { r = 40 + 60 * sky; g = 60 + 100 * sky; b = 90 + 130 * sky; }
      } else if (ty < (this.topAt(tx) ?? 0)) { r = 20 + 30 * sky; g = 30 + 50 * sky; b = 50 + 70 * sky; }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
    m.putImageData(img, 0, 0);
    m.fillStyle = "#ff3b3b";
    for (const e of this.enemies) m.fillRect(Math.floor(e.x / TS) - ox - (isBoss(e) ? 1 : 0), Math.floor(e.y / TS) - oy, isBoss(e) || e.kind === "menos" ? 3 : 2, e.kind === "grande" ? 14 : isBoss(e) || e.kind === "menos" ? 3 : 2);
    m.fillStyle = "#7dffa0";
    for (const n of this.npcs) m.fillRect(Math.floor(n.x / TS) - ox, Math.floor(n.y / TS) - oy, 2, 3);
    m.fillStyle = "#5fd4ff";
    for (const o of this.others.values()) if (o.realm === this.realm) m.fillRect(Math.floor((o.x + 6) / TS) - ox - 1, Math.floor((o.y + 14) / TS) - oy - 1, 3, 3);
    m.fillStyle = "#ffffff"; m.fillRect(ptx - ox - 1, pty - oy - 1, 3, 3);
  }

  snapshot(): Snapshot {
    const h = Math.floor(this.time * 24), m = Math.floor((this.time * 24 - h) * 60);
    const ptx = Math.floor(this.p.x / TS), depth = Math.floor(this.p.y / TS) - (this.topAt(ptx) ?? 0), b = this.biome(ptx);
    const boss = this.enemies.find(isBoss), known = this.revealed(), chest = this.openedChest();
    const where: Record<string, [number, number]> = {}, px = Math.floor((this.p.x + 6) / TS), py = Math.floor((this.p.y + 14) / TS);
    for (const n of this.npcs) where[n.id] = [Math.floor(n.x / TS) - px, Math.floor(n.y / TS) - py];
    for (const s of this.sites[this.realm] ?? []) { const d: [number, number] = [s.x + (s.w >> 1) - px, s.y - py], o = where[s.tag]; if (!o || Math.abs(d[0]) + Math.abs(d[1]) < Math.abs(o[0]) + Math.abs(o[1])) where[s.tag] = d; }
    const safe = !!this.safe && px > this.safe[0] && px < this.safe[1];
    const lbHere = this.lbiome(ptx);
    const place = this.pocket ? this.pocket.label : lbHere && depth <= 12 ? LBIOME_NAME[lbHere] : this.realm === "hueco" ? (depth > 12 ? "Menos Forest" : "Hueco Mundo") : depth > 90 ? "The Depths" : depth > 12 ? "Underground"
      : this.realm === "soul" ? (safe ? "Seireitei" : "Rukongai") : depth < -14 ? "Above the clouds" : b === "desert" ? "Pale Dunes" : b === "snow" ? "Frozen Peaks" : "Karakura Woods";
    return {
      hp: this.p.hp, maxHp: this.hpMax, rei: this.p.rei, maxRei: this.maxRei(), inv: { ...this.inv }, sel: this.sel, hotbar: [...this.hotbar],
      unlocked: [...this.unlocked], cds: { ...this.cds }, bankai: this.bankai, hollow: this.hollow,
      time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, night: this.isNight(),
      nearShrine: this.nearShrine(), near: { bench: this.nearStation("bench"), furnace: this.nearStation("furnace"), shrine: this.nearShrine(), altar: this.nearStation("altar") }, depth, log: [...this.log], day: this.day, invasion: this.invasion, muted: this.sfx.muted,
      place, boss: boss ? this.bossBar(boss) : null,
      realm: this.realm, story: (this.syncStory(), { ...this.story, quests: { ...this.story.quests } }), dialog: this.dialog, prompt: this.dialog ? "" : this.target()?.label ?? "",
      note: this.notes[0] ? { title: this.notes[0].title, sub: this.notes[0].sub } : null, where,
      travel: this.dialog?.kind === "travel" ? { living: this.travelBlock("living"), hueco: this.travelBlock("hueco"), soul: this.travelBlock("soul") } : null,
      pickups: this.pickups.map((q) => ({ item: q.item, n: q.n })),
      level: this.rpg.level, xp: this.rpg.xp, xpNeed: xpNeed(this.rpg.level), points: this.rpg.points, attrs: { ...this.rpg.attrs }, skills: [...this.rpg.skills], skillPoints: Math.max(0, skillPointsAt(this.rpg.level) - this.rpg.skills.length),
      mastery: { ...this.rpg.mastery }, stam: this.p.stam, maxStam: this.st.stamina, char: this.char, revealed: known,
      move: (() => { const st = this.moveStyle(), lvl = this.moveLevelOf(st), ms = moveStats(st, lvl), chainLeft = this.moveChain.t > 0 ? ms.chains - this.moveChain.n : ms.chains;
        return { style: st, name: MOVE_NAME[st], lvl, xp: this.prog.move[st] ?? 0, next: MOVE_XP[lvl + 1] ?? 0, left: (this.cds["move"] ?? 0) > 0.15 ? 0 : Math.max(0, chainLeft), chains: ms.chains, cd: Math.max(0, this.cds["move"] ?? 0), perk: MOVE_PERKS[st][lvl] ?? "", nextPerk: MOVE_PERKS[st][lvl + 1] ?? "" }; })(),
      counter: this.counterT > 0,
      trial: this.trialSnap(),
      loadout: this.loadoutSnap(), abil: this.abilSnap(), knowledge: this.knowSnap(), challenge: this.challengeSnap(),
      combo: this.combo && this.combo.step > 0 ? { name: COMBOS[this.combo.race].name, step: this.combo.step, next: COMBOS[this.combo.race].steps[this.combo.step] ?? "", t: this.combo.t } : null,
      combos: this.char.races.map((r) => ({ name: COMBOS[r].name, steps: [...COMBOS[r].steps], done: this.prog.abil[`combo:${r}`] ?? 0 })),
      weather: { kind: this.weather.kind, name: WEATHER_NAME[this.weather.kind] }, season: this.realm === "living" ? SEASON_NAME[this.season()] : "", dead: this.deadWait ? { bed: this.bedSet } : null, sleep: this.sleeping ? { awake: this.awake() } : null,
      event: (() => { const ev = this.worldEvent(); return ev ? { name: EVENT_TEXT[ev][0], text: EVENT_TEXT[ev][1] } : null; })(),
      discoveries: this.story.found.filter((q) => q.startsWith("rem:")).map((q) => this.remnantText(q)),
      sense: { on: this.senseT > 0, cd: Math.max(0, this.cds["sense"] ?? 0), cost: Math.round(15 * this.costMod()) },
      breach: this.breachSnap(),
      powers: this.char.races.flatMap((r) => { const pw = this.power(r); return pw ? [{ race: r, name: known ? pw.name : "???", wielder: known ? pw.wielder : "???", technique: known ? pw.technique : "???", element: pw.element, second: this.unlocked.has("schrift") || r !== "quincy" ? pw.second ?? "" : "" }] : []; }),
      forms: FORMS.filter((f) => this.char.races.includes(f.race)).map((f) => ({ id: f.id, race: f.race, name: f.name, level: f.level, unlocked: this.unlocked.has(f.id), blurb: f.blurb })),
      form: this.bankai ? formById(this.formId)?.name ?? "Bankai" : "", aiming: this.p.aim, charge: this.p.charge, arrow: this.arrow, arrows: this.arrowsKnown(),
      reading: this.dialog?.kind === "lore" ? this.tabletAt(this.dialog.id) : null,
      tablets: this.story.tabs.flatMap((k) => (this.tablets[k] ? [this.tablets[k]] : [])), tabletCount: Object.keys(this.tablets).length,
      chest: chest && this.dialog ? { key: this.dialog.id, name: chest.name, cells: chest.cells.map((c) => (c ? { ...c } : null)), tier: CHEST_SIZE[this.tileAtKey(this.dialog.id)] ?? 20 } : null,
      pack: this.bag.cells.map((c) => (c ? { ...c } : null)), hand: this.hand ? { ...this.hand } : null, hammer: this.hammerCell ? { ...this.hammerCell } : null,
      party: [{ name: "You", level: this.rpg.level, race: kindName(this.char), host: !this.guest }, ...[...this.others.values()].map((o) => ({ name: o.name, level: o.level, race: o.race, host: false }))],
      cine: !!this.cine,
    };
  }
}
