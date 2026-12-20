// Spiritual Breaches: dungeons found in all three realms. Where they are comes from the world's seed (the same for
// every player; some are hidden until sensed); what is inside is laid out anew on every run: a chain of rooms
// (fights, traps, a lantern puzzle, treasure, a hidden chamber, a guardian, the heart of the breach), with one or two
// random modifiers. Plain data and pure generation: the engine runs the dungeon (Game.enterBreach and friends).
import type { Kind, Item } from "./engine";
import type { Realm } from "./story";

export type BreachKind = "lab" | "shrine" | "outpost" | "chamber" | "temple" | "bones" | "settlement" | "menosruin" | "archive" | "grounds" | "sanctum" | "district";
export interface BreachInfo { name: string; realm: Realm; wall: number; gate: number; back: [string, string]; light: number; tint: [number, number, number]; mote: string; foes: Kind[]; boss: Kind; loot: Item }
// tile ids as in engine.ts
const T = { STONE: 3, SANDSTONE: 13, QUARTZ: 18, DARK: 20, BRICK: 23, SANDBRICK: 27, CLAYBRICK: 30, DEEPBRICK: 31, IRONBLOCK: 32, QUARTZBLOCK: 37, WHITEWALL: 51, PLANK_DARK: 68, SHARDBLOCK: 33 };
export const BREACH: Record<BreachKind, BreachInfo> = {
  lab: { name: "Abandoned Research Facility", realm: "living", wall: T.IRONBLOCK, gate: T.SHARDBLOCK, back: ["#0a1014", "#1a2a30"], light: 0.6, tint: [0, 10, 14], mote: "#7fe6ff", foes: ["caster", "hollow", "flyer"], boss: "brute", loot: "core" },
  shrine: { name: "Corrupted Shrine", realm: "living", wall: T.CLAYBRICK, gate: T.SHARDBLOCK, back: ["#140808", "#2a1414"], light: 0.55, tint: [20, 4, 6], mote: "#ff6a5a", foes: ["hollow", "leaper", "swordsman"], boss: "fishbone", loot: "sigil" },
  outpost: { name: "Forgotten Soul Reaper Outpost", realm: "living", wall: T.PLANK_DARK, gate: T.IRONBLOCK, back: ["#0e0c10", "#22202a"], light: 0.6, tint: [6, 6, 12], mote: "#e8e8ee", foes: ["swordsman", "hollow", "caster"], boss: "brute", loot: "thread" },
  chamber: { name: "Ancient Underground Chamber", realm: "living", wall: T.DEEPBRICK, gate: T.QUARTZBLOCK, back: ["#08080a", "#1a1814"], light: 0.45, tint: [10, 8, 4], mote: "#d9b44a", foes: ["leaper", "hollow", "brute"], boss: "fishbone", loot: "relic" },
  temple: { name: "Ancient Hollow Temple", realm: "hueco", wall: T.SANDBRICK, gate: T.QUARTZBLOCK, back: ["#06040a", "#1a1424"], light: 0.5, tint: [14, 4, 24], mote: "#e8e4dc", foes: ["adjuchas", "hollow", "flyer"], boss: "adjuchas", loot: "essence" },
  bones: { name: "Bone Cavern", realm: "hueco", wall: T.QUARTZBLOCK, gate: T.SANDSTONE, back: ["#0a0808", "#22201a"], light: 0.45, tint: [12, 10, 6], mote: "#f1ead8", foes: ["leaper", "fishbone", "hollow"], boss: "fishbone", loot: "fang" },
  settlement: { name: "Abandoned Arrancar Settlement", realm: "hueco", wall: T.WHITEWALL, gate: T.QUARTZBLOCK, back: ["#0a0a10", "#2a2a34"], light: 0.65, tint: [6, 6, 14], mote: "#cfd6ff", foes: ["swordsman", "adjuchas", "caster"], boss: "adjuchas", loot: "moon" },
  menosruin: { name: "Ruins of the Menos Forest", realm: "hueco", wall: T.DARK, gate: T.QUARTZ, back: ["#020104", "#14081e"], light: 0.4, tint: [18, 4, 30], mote: "#a45cff", foes: ["hollow", "flyer", "leaper"], boss: "brute", loot: "gillian" },
  archive: { name: "Sealed Archives", realm: "soul", wall: T.BRICK, gate: T.SHARDBLOCK, back: ["#100c08", "#2a2014"], light: 0.6, tint: [16, 10, 4], mote: "#ffe680", foes: ["swordsman", "caster", "flyer"], boss: "swordsman", loot: "respec" },
  grounds: { name: "Restricted Training Grounds", realm: "soul", wall: T.STONE, gate: T.IRONBLOCK, back: ["#0a0c10", "#202a34"], light: 0.7, tint: [4, 8, 16], mote: "#9fe8ff", foes: ["swordsman", "hollow", "leaper"], boss: "brute", loot: "elixir" },
  sanctum: { name: "Ancient Shrine of the Seireitei", realm: "soul", wall: T.QUARTZBLOCK, gate: T.SHARDBLOCK, back: ["#0c0a12", "#24203a"], light: 0.6, tint: [10, 6, 20], mote: "#c69bff", foes: ["caster", "swordsman", "flyer"], boss: "fishbone", loot: "seal" },
  district: { name: "Abandoned Underground District", realm: "soul", wall: T.CLAYBRICK, gate: T.IRONBLOCK, back: ["#0a0806", "#201a14"], light: 0.5, tint: [10, 8, 4], mote: "#ffb02b", foes: ["hollow", "swordsman", "leaper"], boss: "brute", loot: "butterfly" },
};
/** Breach kinds scattered by the seed in each realm. The Living World's Corrupted Shrines are not among them: there are
 *  always exactly SHRINE_COUNT of those, each with its own name (see shrineSpot). */
export const KINDS_OF: Record<Realm, BreachKind[]> = { living: ["lab", "outpost", "chamber"], hueco: ["temple", "bones", "settlement", "menosruin"], soul: ["archive", "grounds", "sanctum", "district"] };

/** A breach in the world: where its mouth is, what kind, whether it hides until sensed, how hard it is. */
export interface Breach { id: string; realm: Realm; x: number; y: number; kind: BreachKind; hidden: boolean; tier: number;
  /** A named Corrupted Shrine: its name, its difficulty (1 Medium, 2 Hard, 3 Nightmare), and which of the shrines it is. */
  name?: string; stars?: 1 | 2 | 3; slot?: number }

// ---------- the Corrupted Shrines ----------
/** How many Corrupted Shrines stand in a Living World at once: one of each name. */
export const SHRINE_COUNT = 15;
export const SHRINE_NAMES = [
  "Shrine of Weeping Lanterns", "Hollowed Fox Sanctuary", "Shrine of the Severed Bell", "Crimson Torii of Ashes", "Shrine of the Drowned Moon",
  "Sanctuary of Broken Masks", "Shrine of Whispering Bones", "The Ninefold Gate", "Shrine of the Last Petal", "Ember-Crowned Shrine",
  "Shrine of the Silent Crow", "Rotting Lotus Sanctum", "Shrine of Endless Rain", "The Hungering Altar", "Shrine of the Forgotten Blade",
] as const;
export const DIFFICULTY_NAME: Record<1 | 2 | 3, string> = { 1: "Medium", 2: "Hard", 3: "Nightmare" };
/** Roughly where shrine `slot` stands in its `gen`-th life (it moves on each time it is cleared), and how hard it is.
 *  Spread over 9000 columns around the original map; the engine nudges it onto dry, open ground. */
export function shrineSpot(seed: number, slot: number, gen: number): { x: number; stars: 1 | 2 | 3; name: string } {
  const u = hash(seed + 801, slot * 7919 + gen * 104729, 1), d = hash(seed + 802, slot, gen);
  const x = Math.round((u * 2 - 1) * 4500);
  return { x, stars: (1 + Math.floor(d * 3)) as 1 | 2 | 3, name: SHRINE_NAMES[slot] ?? SHRINE_NAMES[0] };
}
/** The layout seed of a breach: fixed for one breach until it is cleared (`clears` counts how often it was). */
export function layoutSeed(b: Breach, clears: number) { let h = 0; for (let i = 0; i < b.id.length; i++) h = Math.imul(h ^ b.id.charCodeAt(i), 16777619) >>> 0; return Math.floor(hash(h, clears, 5) * 1e9); }
/** How strong a breach's foes are for a player: they keep pace with the player's level, and more with each star. */
export function breachPower(b: Breach, level: number): { hp: number; dmg: number } {
  const st = b.stars ?? Math.min(3, b.tier) as 1 | 2 | 3, lv = Math.max(1, level);
  const realm = b.realm === "hueco" ? 1.4 : b.realm === "soul" ? 1.6 : 1;
  return { hp: (1 + (lv - 1) * 0.11) * ({ 1: 1.35, 2: 1.9, 3: 2.7 }[st]) * realm, dmg: (1 + (lv - 1) * 0.06) * ({ 1: 1.1, 2: 1.4, 3: 1.85 }[st]) };
}

function hash(seed: number, a: number, b = 0) {
  let h = Math.imul(seed ^ 0x51ed27, 0x9e3779b1) ^ Math.imul(a + 0x632be5, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
export function rngOf(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const REALM_SALT: Record<Realm, number> = { living: 11, hueco: 23, soul: 37 };

/**
 * Breach mouths in a stretch of a realm [x0, x1): one in every 140 or so columns, on the surface (seen) or in a cave
 * below it (hidden until sensed). `top` gives the surface, `air` whether a block is open. Pure: every player gets the
 * same breaches in the same places.
 */
export function breachesIn(seed: number, realm: Realm, x0: number, x1: number, top: (x: number) => number | undefined, air: (x: number, y: number) => boolean, genOf: (cell: number) => number = () => 0): Breach[] {
  const out: Breach[] = [], step = 140, base = seed + REALM_SALT[realm] * 1013;
  for (let cell = Math.floor(x0 / step); cell * step < x1; cell++) {
    const g = genOf(cell), s = base + g * 7919; // each time a breach here is cleared it closes, and another opens elsewhere in its stretch
    if (g === 0 && hash(s, cell) > 0.55) continue;
    const x = cell * step + 20 + Math.floor(hash(s, cell, 1) * (step - 40));
    if (x < x0 || x >= x1) continue;
    const t = top(x);
    if (t === undefined) continue;
    const hidden = hash(s, cell, 2) < 0.35, kinds = KINDS_OF[realm], kind = kinds[Math.floor(hash(s, cell, 3) * kinds.length)] ?? kinds[0]!;
    let y = t - 2;
    if (hidden) { // in a cave below: the first open pocket going down
      let found = -1;
      for (let yy = t + 12; yy < t + 70; yy++) if (air(x, yy) && air(x, yy - 1) && !air(x, yy + 1)) { found = yy - 1; break; }
      if (found < 0) continue;
      y = found;
    }
    const tier = 1 + Math.min(2, Math.floor(Math.abs(cell) / 6)) + (realm === "living" ? 0 : 1);
    out.push({ id: g ? `${realm}:${x}:${y}:g${g}` : `${realm}:${x}:${y}`, realm, x, y, kind, hidden, tier: Math.min(3, tier) });
  }
  return out;
}

// ---------- inside ----------
export type RoomKind = "entry" | "foes" | "trap" | "puzzle" | "treasure" | "hidden" | "guardian" | "heart";
export interface Room {
  kind: RoomKind; x0: number; x1: number; floor: number; ceil: number;
  /** The doorway out of this room to the next (its gate closes it until the room is done): DOOR_W wide, open at
   *  least DOOR_H above the higher of the two floors, with steps inside when the next floor is higher. */ gate: { x: number; y0: number; y1: number } | null;
  done: boolean; entered: boolean;
  /** Puzzle: lanterns to light within a few seconds of each other. */ lanterns: { x: number; y: number; lit: boolean }[];
  /** Treasure: a chest to open. */ chest: { x: number; y: number; open: boolean } | null;
  /** A hidden chamber above: the false ceiling (opens when sensed) and its own chest. */ secret: { x0: number; x1: number; y: number; open: boolean } | null;
}
export const ROOM_NAME: Record<RoomKind, string> = { entry: "Entrance", foes: "Guarded hall", trap: "Trap hall", puzzle: "Lantern chamber", treasure: "Treasure room", hidden: "Hidden chamber", guardian: "Guardian's hall", heart: "Heart of the breach" };
export type ModId = "swift" | "reinforced" | "dark" | "interference" | "guarded" | "corrupted" | "unstable";
export const MODS: Record<ModId, { name: string; desc: string }> = {
  swift: { name: "Increased enemy speed", desc: "Every foe here moves faster" },
  reinforced: { name: "Reinforced enemies", desc: "Foes wear armour plates" },
  dark: { name: "Reduced visibility", desc: "The breach is darker" },
  interference: { name: "Reiatsu interference", desc: "Spiritual abilities cost half again as much" },
  guarded: { name: "Ancient protection", desc: "An ancient guardian waits by the treasure" },
  corrupted: { name: "Corrupted environment", desc: "The air itself strikes at you" },
  unstable: { name: "Spiritual instability", desc: "Foes burst when they fall" },
};
/** The stretch of land (in blocks) each scattered breach belongs to. */
export const BREACH_STEP = 140;
/** Every doorway is at least this many blocks wide and high above its floor, so anyone fits through. */
export const DOOR_W = 3, DOOR_H = 4;
export interface Layout { w: number; tiles: Uint8Array; top: Int16Array; rooms: Room[]; mods: ModId[]; startX: number; startY: number }

/** Lay out one run of a breach: a different chain of rooms, different modifiers, every time (`run` varies it). */
export function layoutBreach(b: Breach, run: number, wh: number): Layout {
  const info = BREACH[b.kind], r = rngOf(Math.floor(hash(run, b.x, b.y) * 4294967296));
  const middle: RoomKind[] = [];
  const n = 2 + (b.stars ?? b.tier) + Math.floor(r() * 2);
  const pool: RoomKind[] = ["foes", "trap", "puzzle", "foes", "treasure", "foes"];
  for (let i = 0; i < n; i++) middle.push(pool[Math.floor(r() * pool.length)] ?? "foes");
  if (!middle.includes("treasure")) middle[Math.floor(r() * middle.length)] = "treasure";
  const kinds: RoomKind[] = ["entry", ...middle, ...(b.tier >= 2 || n >= 4 ? ["guardian" as const] : []), "heart"];
  const widths = kinds.map((k) => (k === "entry" ? 18 : k === "heart" ? 36 : k === "puzzle" ? 40 : 26 + Math.floor(r() * 10)));
  const w = widths.reduce((a, b2) => a + b2 + 3, 2) + 2, tiles = new Uint8Array(w * wh).fill(info.wall), top = new Int16Array(w);
  const rooms: Room[] = [];
  let x = 3;
  const floors: number[] = [];
  for (let i = 0, f = 200; i < kinds.length; i++) { if (i > 0) f = Math.max(185, Math.min(215, f + Math.floor((r() - 0.5) * 6))); floors.push(f); }
  for (let i = 0; i < kinds.length; i++) {
    const kind = kinds[i]!, rw = widths[i]!, hgt = kind === "heart" ? 18 : kind === "puzzle" ? 20 : 11 + Math.floor(r() * 7), floor = floors[i]!;
    const ceil = floor - hgt;
    for (let xx = x; xx < x + rw; xx++) for (let y = ceil; y < floor; y++) tiles[y * w + xx] = 0;
    const room: Room = { kind, x0: x, x1: x + rw, floor, ceil, gate: null, done: kind === "entry" || kind === "trap" || kind === "treasure", entered: false, lanterns: [], chest: null, secret: null };
    if (kind === "puzzle") for (let k = 0; k < 3; k++) { const lx = x + 4 + Math.floor((rw - 8) * (k / 2)), ly = floor - 2 - (k === 1 ? 10 : Math.floor(r() * 4)); room.lanterns.push({ x: lx, y: ly, lit: false }); if (ly < floor - 4) for (let px = lx - 2; px <= lx + 2; px++) tiles[(ly + 1) * w + px] = info.wall; }
    if (kind === "puzzle") for (let k = 0; k < 2; k++) { const px = x + 10 + k * 14; for (let xx = px; xx < px + 5; xx++) tiles[(floor - 5) * w + xx] = info.wall; } // ledges to climb
    if (kind === "foes" || kind === "trap" || kind === "guardian") { // each hall its own shape: ledges, low pillars or a raised middle
      const style = Math.floor(r() * 4), mid = x + Math.floor(rw / 2);
      if (style === 1) for (let k = 0; k < 1 + Math.floor(r() * 3); k++) { const lx = x + 5 + Math.floor(r() * Math.max(1, rw - 15)), ly = floor - 4 - Math.floor(r() * 2), lw = 4 + Math.floor(r() * 3); for (let xx = lx; xx < lx + lw && xx < x + rw - 5; xx++) tiles[ly * w + xx] = info.wall; }
      else if (style === 2) for (let px = x + 6 + Math.floor(r() * 4); px < x + rw - 7; px += 6 + Math.floor(r() * 5)) { const ph = 1 + Math.floor(r() * 2); for (let y = floor - ph; y < floor; y++) for (let xx = px; xx < px + 2; xx++) tiles[y * w + xx] = info.wall; }
      else if (style === 3 && rw > 20) { for (let xx = mid - 4; xx < mid + 4; xx++) tiles[(floor - 1) * w + xx] = info.wall; for (let xx = mid - 2; xx < mid + 2; xx++) tiles[(floor - 2) * w + xx] = info.wall; }
    }
    if (kind === "treasure" || kind === "heart") room.chest = { x: x + Math.floor(rw / 2), y: floor - 1, open: false };
    if (kind === "treasure" && r() < 0.5) { const cx = x + Math.floor(rw / 2); for (let xx = cx - 2; xx <= cx + 2; xx++) tiles[(floor - 1) * w + xx] = info.wall; room.chest!.y = floor - 2; } // a raised dais
    rooms.push(room);
    // the doorway to the next room: DOOR_W wide, open DOOR_H above the higher floor, steps up when the next is higher
    if (i < kinds.length - 1) {
      const dx = x + rw, nf = floors[i + 1]!, y0 = Math.min(floor, nf) - DOOR_H;
      for (let k = 0; k < DOOR_W; k++) {
        const step = nf < floor ? Math.round(floor - ((floor - nf) * (k + 1)) / (DOOR_W + 1)) : floor; // the floor in this column of the doorway
        for (let y = y0; y < step; y++) tiles[y * w + dx + k] = 0;
      }
      room.gate = { x: dx, y0, y1: Math.max(floor, nf) };
    }
    x += rw + DOOR_W;
  }
  // a hidden chamber above one middle room, behind a false ceiling
  const mids = rooms.filter((rm) => rm.kind === "foes" || rm.kind === "trap");
  if (mids.length && r() < 0.75) {
    const rm = mids[Math.floor(r() * mids.length)]!, cx0 = rm.x0 + 4, cx1 = Math.min(rm.x1 - 4, cx0 + 12), cy = rm.ceil;
    for (let xx = cx0; xx < cx1; xx++) for (let y = cy - 9; y < cy - 1; y++) tiles[y * w + xx] = 0; // the chamber (its floor is the false ceiling, two blocks thick)
    for (let xx = cx0 + 8; xx < cx0 + 12; xx++) tiles[(rm.floor - 4) * w + xx] = info.wall; // ledges up to it
    for (let xx = cx0 + 4; xx < cx0 + 8; xx++) tiles[(rm.floor - 8) * w + xx] = info.wall;
    rm.secret = { x0: cx0, x1: Math.min(cx1, cx0 + 4), y: cy, open: false };
    rooms.push({ kind: "hidden", x0: cx0, x1: cx1, floor: cy - 1, ceil: cy - 9, gate: null, done: true, entered: false, lanterns: [], chest: { x: cx0 + 8, y: cy - 2, open: false }, secret: null });
  }
  // close the gates (opened by the engine as rooms are done)
  for (const rm of rooms) if (rm.gate && !rm.done) for (let xx = rm.gate.x; xx < rm.gate.x + DOOR_W; xx++) for (let y = rm.gate.y0; y < rm.gate.y1; y++) if (tiles[y * w + xx] === 0) tiles[y * w + xx] = info.gate;
  for (let xx = 0; xx < w; xx++) { let y = 0; while (y < wh && tiles[y * w + xx] !== 0) y++; while (y < wh && tiles[y * w + xx] === 0) y++; top[xx] = y; }
  const nm = b.tier >= 2 ? 2 : 1, all = Object.keys(MODS) as ModId[], mods: ModId[] = [];
  while (mods.length < nm) { const m = all[Math.floor(r() * all.length)]!; if (!mods.includes(m)) mods.push(m); }
  const first = rooms[0]!;
  return { w, tiles, top, rooms, mods, startX: first.x0 + 3, startY: first.floor - 2 };
}

/** What a chest in a breach holds: Breach Shards always; embers, inscriptions and this breach's own find by chance
 *  (the heart and hidden chambers are surer). */
export function chestLoot(b: Breach, where: RoomKind, r: () => number): [Item, number][] {
  const info = BREACH[b.kind], t = b.tier, rich = where === "heart" || where === "hidden";
  const out: [Item, number][] = [["breachshard", 3 + Math.floor(r() * 4) * t + (rich ? 4 : 0)]];
  if (rich || r() < 0.4) out.push(["ember", 1]);
  if (where === "hidden" || r() < 0.3) out.push(["inscription", 1]);
  if (where === "heart" || r() < 0.25) out.push([info.loot, 1]);
  if (r() < 0.5) out.push([b.realm === "hueco" ? "essence" : "crystal", 1 + Math.floor(r() * t)]);
  return out;
}

/** Words cut into breach walls, copied onto Ancient Inscriptions. */
export const INSCRIPTIONS = [
  "Before the Soul King, the worlds were one, and souls flowed without end.",
  "The first Hollows were not monsters. They were the hungry, who forgot their names.",
  "A Zanpakuto is not forged. It is found, in the one who carries it.",
  "The Quincy gather what the world gives. The Shinigami return what the world loses.",
  "Every breach is a wound that did not heal. Something on the other side keeps it open.",
  "Masks crack from the inside first.",
  "The Menos Forest was once a sea of sand. The sand remembered being alive.",
  "Who hides their pressure hides their heart. Look with the spirit, not the eyes.",
];
