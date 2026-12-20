// The universal character base model, after the "Character Base Model (Terraria Style)" reference sheet.
// One body (head, torso, legs, a far arm) and layers on top of it: hair, clothing/robe, belt or sash,
// haori or cape, accessories and race features (a Hollow's mask fragment and hole, a Quincy's cross).
// Every character in the game is built from it: the player, other players, NPCs and the creator preview.
// bodyRects is the single source; the engine rasterises it with a dark outline (spritePix) and caches the frames.

export interface Look {
  hair: string; style: number; skin: string; robe: string; sash: string;
  /** Accessories (see ACCESSORIES): headband, scarf, glasses, hair pieces, a sword on the back, mask pieces, cape... */
  gear?: string[] | undefined;
  /** The clothing layer (see OUTFITS): 0 shihakusho, 1 with a captain's haori, 2 Arrancar whites, 3 open jacket, 4 Quincy coat, 5 Hollow form. */
  outfit?: number | undefined;
}
/** The outfit layer an NPC's gear implies: a haori is a captain, Arrancar pieces are whites, a Quincy is a coat. */
export function outfitFor(gear?: string[]): number {
  const g = gear ?? [];
  return g.includes("haori") ? 1 : g.includes("quincy") ? 4 : g.includes("arrancar") || g.includes("hollow") ? 2 : 0;
}
export const HAIR_COLORS = ["#e8712a", "#1a1a22", "#e9e9f0", "#b3202c", "#7a4a2a", "#f1d67a", "#3d2a55", "#2f6f8f", "#ff8fc0", "#3fae6a"];
export const HAIR_STYLES = ["Spiky", "Short", "Long", "Ponytail", "Bald", "Bob", "Pineapple", "Noble", "Swept", "Wild"];
export const SKINS = ["#f8dcc0", "#f1c9a5", "#c98f62", "#8a5a3c", "#5c3a26"];
export const ROBES = ["#17171d", "#e9e6dc", "#5a1420", "#1c2450", "#173a2a", "#3a2a4f"];
export const SASHES = ["#f2f2f2", "#c8102e", "#d9b44a", "#3fa0ff", "#16161a"];
export type Rect = [number, number, number, number, string];

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `#${[ch(16), ch(8), ch(0)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function defaultLook(wielder: string): Look {
  let h = 0;
  for (const ch of wielder) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { hair: HAIR_COLORS[h % 8] ?? "#1a1a22", style: (h >> 4) % 4, skin: SKINS[1] ?? "#f1c9a5", robe: ROBES[0] ?? "#17171d", sash: SASHES[0] ?? "#f2f2f2" };
}
export function randomLook(): Look {
  const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)] ?? a[0] ?? "#000000";
  return { hair: pick(HAIR_COLORS), style: Math.floor(Math.random() * HAIR_STYLES.length), skin: pick(SKINS), robe: pick(ROBES), sash: pick(SASHES), outfit: Math.random() < 0.6 ? 0 : Math.floor(Math.random() * OUTFITS.length) };
}

/** How the body is moving. `phase` runs with distance walked (or the progress of an attack), `t` is time.
 *  `frame` is set by the engine to pick one of the fixed animation frames. */
export interface Pose {
  mode: "idle" | "walk" | "run" | "jump" | "fall" | "dash" | "hurt" | "attack" | "ranged" | "block" | "death" | "talk";
  phase: number; t: number; frame?: number;
}
export const IDLE: Pose = { mode: "idle", phase: 0, t: 0 };
/** Frames in each animation (as on the reference sheet). */
export const POSE_FRAMES: Record<Pose["mode"], number> = { idle: 4, walk: 6, run: 6, jump: 4, fall: 2, dash: 2, hurt: 3, attack: 6, ranged: 6, block: 2, death: 5, talk: 4 };

export interface BodyOpts { armor?: boolean; haori?: boolean; bankai?: boolean; races?: string[];
  /** Kept for callers; both arms are always part of the body now. */
  arm?: boolean | undefined;
  /** The front arm reaches out at this angle (one of ARM_STEPS directions, facing right; 0 = straight ahead) to hold
   *  something; it stays joined to the shoulder. Unset: the arm hangs as on the reference. */
  armAng?: number | undefined }
/** How many directions the holding arm can point in. */
export const ARM_STEPS = 24;

/** Outfits: the clothing layer over the base body. */
export const OUTFITS = ["Shihakusho", "Captain's haori", "Arrancar whites", "Open jacket", "Quincy coat", "Hollow form", "Dress"];
/** Accessories, any number of them. */
export const ACCESSORIES: [string, string][] = [
  ["headband", "Headband"], ["scarf", "Scarf"], ["glasses", "Glasses"], ["hairpieces", "Hair pieces"], ["swordback", "Sword on back"],
  ["maskside", "Mask fragment"], ["jawmask", "Jaw mask"], ["hornhelm", "Horned helmet"], ["tearmarks", "Tear marks"], ["cape", "Cape"], ["hat", "Hat"], ["beard", "Beard"],
];
const ALIAS: Record<string, string> = { kenseikan: "hairpieces", bandana: "headband", mask: "maskside", arrancar: "jawmask" };


/* ---------------------------------------------------------------------------------------------------------------
 * The body, copied pixel for pixel from the owner's reference ("Base Model, neutral / no details", 17 x 27 pixels).
 * Coordinates: x = 0 is the middle of the body, the character faces right, the feet stand on y = 27.
 * Each part is a small map; letters are colour roles:
 *   S skin  s skin shade  E eye  O dark line   T clothing top  t its shade   W sash   L trousers  l their shade
 * Animations move whole parts (legs bend at the hip, arms swing at the shoulder, the upper body bobs and leans),
 * so every frame is the same drawing.
 * ------------------------------------------------------------------------------------------------------------- */
type Part = { x: number; y: number; rows: string[] };
const HEAD: Part = { x: -4, y: 2, rows: [
  "..SSSSS..",
  ".SSSSSSS.",
  "SSSSSSSSS",
  "SSSSSSSSS",
  "SSSSSSSSS",
  "sSSSSSESE",
  "sSSSSSESE",
  "sSsSSSESE",
  ".sSsSSSS.",
  "..sSSSSS.",
  "...sSSSs.",
  "...OOOOO.", // the line under the chin
] };
const TORSO: Part = { x: -5, y: 13, rows: [
  ".TTT.....", // the shoulder
  "tTTTTTTTt",
  "..TTTTTTt",
  "..tTTTTT.",
  "..tTTTTT.",
  "..WWWWWW.", // the waist line
  "..tTTTTT.",
  "..tTTTTT.",
] };
/** The big arm on the back side, crossing in front of the body to a round hand (H = hand). */
const ARM_BACK: Part = { x: -8, y: 15, rows: [
  "...TTTO",
  ".tTTO..",
  ".tTtO..",
  ".hHHOO.",
  ".HHHHO.",
  ".hHHhO.",
  "..hhOO.",
] };
/** The thin arm on the facing side, half behind the body, its line along the body's edge. */
const ARM_FRONT: Part = { x: 3, y: 16, rows: [
  "Ot.",
  "OT.",
  "OhH",
  "OhH",
  "OhH",
] };
const HIPS: Part = { x: -2, y: 21, rows: ["LLllL"] };
/** Legs: F foot, f its shade. Rows from y = 22. */
const LEG_BACK: Part = { x: -5, y: 22, rows: [
  "..lLL",
  "..LLL",
  ".lLL.",
  ".lLl.",
  "fFFf.",
  "FFFFf",
] };
const LEG_FRONT: Part = { x: 0, y: 22, rows: [
  ".lL...",
  ".LL...",
  "lLL...",
  "lLL...",
  ".FFFF.",
  ".FFFFF",
] };
/** Hair maps: columns from x = -8, rows from y = 0. # hair, h its shadow, O dark line. Spiky is the reference's own. */
const HAIR: string[][] = [
  [ // 0 spiky (the reference)
    ".................", ".......hH..H.....", "....hhhHHhHH.....", "....hHHHHHHHHh...", ".hhHHHHHHHHHHHh..", "...hHHHHHHHHHHh..",
    "..hhHHHHHHHHHHh..", ".HhhhhHhHO.H.hh..", "..hhhhhOh........", "..hhOOOO.........", "...hO.O..........", ".....O...........",
  ],
  [ // 1 short
    ".................", ".................", "......###........", "....#########....", "...h##########...", "...h##########h..",
    "...hh#########h..", "...hhh#h#.#.#h...", "...hh............", "....h............",
  ],
  [ // 2 long
    ".................", ".................", "......#####......", "....#########....", "...###########...", "..h############..",
    "..hh##########h..", "..hhh##h##.#.#h..", "..hhh........#h..", "..hhh........#...", "..hhh............", "..hhh............",
    "..hhh............", "...hh............", "...h.............",
  ],
  [ // 3 ponytail
    ".................", ".................", "......#####......", "....#########....", "..hh##########...", ".hhh##########h..",
    ".h.hh#########h..", "hh.hhh#h##.#.h...", "hh..h............", "h................", "h................",
  ],
  [], // 4 bald
  [ // 5 bob
    ".................", "......#####......", "....#########....", "...###########...", "..h############..", "..h############..",
    "..hh###########..", "..hh######.#.##..", "..hhh........##..", "..hhh........#...", "..hhh............", "...h.............",
  ],
  [ // 6 pineapple
    "....h..#..#......", ".....h##.##......", "......h####......", ".....h######.....", "....h########....", "...hh#########...",
    "...hh#########h..", "...hhh#h#.#.#h...", "...hh............", "....h............",
  ],
  [ // 7 noble
    ".................", "......#####......", "....#########....", "...###########...", "..h############..", "..h############..",
    "..hh###########..", "..hh####.#.#.##..", "..hhh........##..", "..hhh........##..", "..hhh........#...", "..hhh............",
    "..hhh............", "..hh.............", "...h.............",
  ],
  [ // 8 swept back
    ".................", "....hh###........", "..hhh######......", ".hhh#########....", "hhh###########...", ".hh###########h..",
    "..hh#########h...", "..hhh...#........", "...h....#........",
  ],
  [ // 9 wild
    ".h...h...........", "hh..h#..h........", ".hhh#####.#......", "hhh#########.#...", ".hh###########h..", "hh############h..",
    ".hhh##########hh.", "hhhhh#h#hO.#.hh..", ".hhhh............", "hhhh.............", ".hh..............",
  ],
];

type Px = [number, number, string];
/** Every pixel of a character in one pose, facing right, and where the holding hand is. */
function bodyPix(l: Look, o: BodyOpts, ps: Pose): { px: Px[]; hand: [number, number]; bob: number; lean: number } {
  const gear = new Set([...(l.gear ?? []).map((g) => ALIAS[g] ?? g), ...(o.races?.includes("hollow") ? ["hollow"] : []), ...(o.races?.includes("quincy") ? ["quincy"] : [])]);
  const outfit = l.outfit ?? 0, white = "#f2f2f2", whiteD = "#c9c7c0", line = "#0e0c14", eye = "#0a0a10";
  const base = o.bankai ? shade(l.robe, 0.6) : l.robe;
  const top = outfit === 2 || outfit === 3 ? "#ecebe4" : outfit === 4 ? "#f2f4f8" : outfit === 5 ? "#f0f0f0" : outfit === 6 ? shade(l.robe, 1) : base;
  const topD = shade(top, top === base ? 0.7 : 0.82);
  const pant = outfit === 6 ? l.skin : outfit >= 2 ? (outfit === 4 ? "#e8eaf0" : "#e2e0d8") : shade(l.robe, 0.62), pantD = shade(pant, outfit === 6 ? 0.84 : 0.75);
  const sk = l.skin, skD = shade(sk, 0.84), hr = l.hair, hrD = shade(hr, 0.72), hrL = shade(hr, 1.25);
  const n = POSE_FRAMES[ps.mode], fr = (ps.frame ?? 0) % n, m = ps.mode;

  // ---- the frame: how far each part moves (dx forward, lift up), the upper body's bob (down) and lean (forward)
  let fdx = 0, bdx = 0, flift = 0, blift = 0, down = 0, lean = 0, armB = 0, armF = 0, eyes: "open" | "shut" | "hurt" = "open", mouth = false;
  const k6 = (a: number[]) => a[fr] ?? 0;
  switch (m) {
    case "idle": down = fr === 1 || fr === 2 ? 1 : 0; eyes = fr === 3 ? "shut" : "open"; break; // breathing, a blink
    case "walk": fdx = k6([0, 1, 2, 0, -1, -2]); bdx = -fdx; flift = k6([1, 0, 0, 0, 0, 0]); blift = k6([0, 0, 0, 1, 0, 0]); down = fr === 2 || fr === 5 ? 1 : 0; armB = fdx > 0 ? 1 : fdx < 0 ? -1 : 0; armF = -armB; eyes = fr === 4 ? "shut" : "open"; break;
    case "run": fdx = k6([0, 2, 3, 0, -2, -3]); bdx = -fdx; flift = k6([2, 1, 0, 0, 0, 0]); blift = k6([0, 0, 0, 2, 1, 0]); down = fr === 2 || fr === 5 ? 1 : 0; lean = 1; armB = fdx > 0 ? 2 : fdx < 0 ? -2 : 0; armF = -armB; break;
    case "jump": // crouch, rise, tuck, land (as on the sheet)
      if (fr === 0) { down = 2; fdx = 1; bdx = -1; armB = -1; }
      else if (fr === 1) { fdx = -1; bdx = 1; blift = 1; armB = 1; armF = 1; }
      else if (fr === 2) { flift = 2; blift = 2; fdx = 1; armB = 1; armF = 1; }
      else { fdx = 2; bdx = -1; down = 1; armB = -1; }
      break;
    case "fall": flift = fr ? 1 : 0; blift = fr ? 0 : 1; fdx = 1; armB = 1; armF = 1; break;
    case "dash": lean = 2; fdx = 2; bdx = -2; blift = 1; armB = -2; break;
    case "hurt": lean = fr === 1 ? -2 : -1; down = fr === 1 ? 1 : 0; eyes = "hurt"; mouth = true; armB = 1; break;
    case "attack": { const k = k6([0, 1, 2, 2, 1, 0]); fdx = k; bdx = -k; lean = k > 1 ? 1 : 0; down = k > 1 ? 1 : 0; mouth = k > 1; armB = -k; break; }
    case "ranged": lean = fr > 3 ? -1 : 0; fdx = 1; bdx = -1; armB = -1; break;
    case "block": down = 1; lean = -1; fdx = 1; bdx = -1; break;
    case "talk": mouth = fr === 1 || fr === 3; down = fr === 2 ? 1 : 0; armB = fr === 1 ? -1 : fr === 2 ? 1 : 0; eyes = "open"; break; // speaking: the mouth moves, a small gesture
    case "death": eyes = "hurt"; if (fr === 0) lean = -1; else if (fr === 1) { down = 3; fdx = 1; bdx = -1; } else if (fr === 2) { down = 5; lean = 1; fdx = 2; bdx = -2; } break;
  }
  const lying = m === "death" && fr >= 3;

  const px: Px[] = [], put = (x: number, y: number, c: string) => px.push([x, y, c]);
  const U = (x: number, y: number, c: string) => put(x + lean, y + down, c); // upper body
  const role = (ch: string): string | null => ch === "S" ? sk : ch === "s" ? skD : ch === "E" ? eye : ch === "O" ? line : ch === "T" ? top : ch === "t" ? topD
    : ch === "W" ? l.sash : ch === "L" ? pant : ch === "l" ? pantD : ch === "H" || ch === "F" ? (outfit === 5 && ch === "F" ? whiteD : sk) : ch === "h" || ch === "f" ? skD : null;
  const part = (pt: Part, f: (x: number, y: number, c: string) => void, mapCh?: (ch: string, x: number, y: number) => string) =>
    pt.rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { let ch = row[i] ?? "."; if (mapCh) ch = mapCh(ch, pt.x + i, pt.y + j); const c = role(ch); if (c) f(pt.x + i, pt.y + j, c); } });
  /** A leg bends at the hip: the further down a pixel, the more it moves with the foot; a lifted foot rises. */
  const leg = (pt: Part, dx: number, lift: number) => part(pt, (x, y, c) => { const t = (y - 21) / 6; put(x + Math.round(dx * t), y - (y >= 24 ? lift : y >= 23 ? Math.min(1, lift) : 0), c); });
  /** An arm swings at the shoulder: the hand moves by `sw`. */
  const arm = (pt: Part, sw: number) => part(pt, (x, y, c) => U(x + Math.round(sw * Math.max(0, y - pt.y) / 5), y - (sw > 1 && y > pt.y + 3 ? 1 : 0), c));

  // ---- behind everything: capes, a sword on the back, a scarf's tail
  if (gear.has("cape") || outfit === 4) { // a cape from the shoulders, widening and lifting behind as it falls
    const cl = outfit === 4 ? "#e6e8ee" : "#f4f1e8", cd = outfit === 4 ? "#c9ccd6" : "#d8d2c0";
    for (let y = 13; y <= 25; y++) { const left = -5 - Math.floor((y - 13) / 2), right = y < 16 ? 2 : -2; for (let x = left; x <= right; x++) U(x, y, x === left || y === 25 ? cd : cl); }
  }
  if (gear.has("swordback")) { // a sheathed sword across the back: the hilt over the far shoulder, the end of the sheath at the hip
    for (let i = 0; i < 4; i++) { U(-10 + i, 8 + i, i % 2 ? "#3a1010" : "#7a2a2a"); U(-9 + i, 8 + i, "#5a1a1a"); }
    U(-6, 12, "#d9b44a"); U(-5, 12, "#d9b44a"); U(-6, 13, "#d9b44a");
    for (let i = 0; i < 13; i++) { U(-5 + i, 13 + i, i === 12 ? "#d9b44a" : "#1a1a22"); U(-4 + i, 13 + i, "#2a2a34"); }
  }
  if (gear.has("scarf")) for (let y = 13; y <= 20; y++) { U(-6 - Math.floor((y - 13) / 3), y, y % 2 ? "#e8f0e8" : "#c9d6c9"); U(-5 - Math.floor((y - 13) / 3), y, "#e8f0e8"); } // its tail, flying behind
  if (l.style === 2 || l.style === 7) for (let y = 12; y <= 15; y++) U(-6, y, hrD); // long hair falls behind the shoulders

  // ---- legs and hips (drawn before the upper body)
  if (!lying) {
    leg(LEG_BACK, bdx, blift);
    part(HIPS, (x, y, c) => put(x, y, c));
    leg(LEG_FRONT, fdx, flift);
  } else {
    leg(LEG_BACK, 0, 0); part(HIPS, (x, y, c) => put(x, y, c)); leg(LEG_FRONT, 0, 0);
  }
  // ---- the body and its clothing
  part(TORSO, U);
  if (outfit === 3) { for (let y = 14; y <= 17; y++) for (let x = -1; x <= 1; x++) U(x, y, sk); U(0, 16, skD); U(-1, 15, skD); } // open jacket: chest
  else if (outfit === 5) { U(-1, 15, l.sash); U(0, 15, l.sash); U(1, 17, l.sash); U(2, 17, l.sash); U(-2, 19, l.sash); U(-1, 20, l.sash); for (let x = -3; x <= 2; x++) U(x, 13, "#ffffff"); } // markings, a ruff
  else if (outfit === 2) { for (let x = -1; x <= 2; x++) { U(x, 13, top); U(x, 14, topD); } } // a high collar
  else if (outfit === 6) { U(-1, 14, topD); U(0, 14, topD); U(1, 14, topD); for (let x = -3; x <= 2; x++) U(x, 17, topD); } // a plain dress: a round neck, a seam at the waist
  else { U(0, 14, white); U(1, 14, white); U(1, 15, white); U(0, 15, topD); U(-1, 16, topD); } // the crossed collar
  if (outfit === 4) { // the Quincy coat: a blue cross, a long hem over the thighs
    U(1, 15, l.sash); U(0, 16, l.sash); U(1, 16, l.sash); U(2, 16, l.sash); U(1, 17, l.sash);
    for (let y = 21; y <= 23; y++) for (let x = -3 - (y - 21); x <= 3; x++) U(x, y, y === 23 ? l.sash : top);
  }
  const haori = outfit === 1 || gear.has("haori") || (!!o.haori && !o.bankai);
  if (haori) { // the captain's white coat over both sides, open at the front, to the knee
    for (let y = 13; y <= 24; y++) { U(-4, y, "#f4f1e8"); U(-3, y, y > 20 ? "#d8d2c0" : "#f4f1e8"); if (y >= 14) U(2, y, "#f4f1e8"); if (y >= 14 && y <= 15) U(3, y, "#e4dfcf"); }
    U(-5, 14, "#f4f1e8");
  } else if (o.armor) { U(-5, 14, "#3a3d4a"); U(-4, 13, "#5a5e6e"); U(-3, 13, "#3a3d4a"); U(2, 14, "#3a3d4a"); U(3, 14, "#3a3d4a"); }
  if (gear.has("quincy") && outfit !== 4) { U(1, 15, "#3fa0ff"); U(0, 16, "#3fa0ff"); U(1, 16, "#3fa0ff"); U(2, 16, "#3fa0ff"); U(1, 17, "#3fa0ff"); }
  if (gear.has("hollow")) { U(0, 15, "#000000"); U(1, 15, "#000000"); U(0, 16, "#000000"); U(1, 16, "#3a0010"); } // the hole

  if (outfit === 6) for (let y = 18; y <= 24; y++) { const w = Math.floor((y - 18) / 2); for (let x = -4 - w; x <= 3 + w; x++) U(x, y, y === 24 ? shade(top, 0.8) : x === -4 - w ? shade(top, 0.85) : top); } // the skirt, flaring to the knee
  // ---- the facing-side arm: hanging as on the reference, or reaching out (joined at the shoulder) to hold something
  let hand: [number, number] = [5 + lean, 19 + down];
  if (o.armAng === undefined) {
    part(ARM_FRONT, (x, y, c) => U(x + Math.round(armF * Math.max(0, y - 16) / 4), y, c), (ch) => ch);
    hand = [5 + lean + armF, 19 + down];
  } else {
    const a = (o.armAng / ARM_STEPS) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), sx = 3, sy = 15;
    const sl = haori ? "#f4f1e8" : top, slD = haori ? "#d8d2c0" : topD;
    for (let t = 0; t <= 5; t++) {
      const x = Math.round(sx + ca * t), y = Math.round(sy + sa * t), c = t >= 4 ? sk : t >= 3 ? slD : sl;
      U(x, y, c); U(x + 1, y, c); U(x, y + 1, c); U(x + 1, y + 1, t >= 4 ? skD : c === sl ? slD : c);
    }
    hand = [sx + 0.5 + ca * 6 + lean, sy + 0.5 + sa * 6 + down];
  }

  // ---- the big arm, crossing in front
  part(ARM_BACK, (x, y, c) => U(x + Math.round(armB * Math.max(0, y - 15) / 6), y, c), (ch) => ch);

  if (gear.has("scarf")) { for (let x = -4; x <= 3; x++) { U(x, 13, x % 2 ? "#e8f0e8" : "#d6e2d6"); U(x, 14, x === 3 ? "#c9d6c9" : "#e8f0e8"); } U(-5, 14, "#c9d6c9"); U(1, 15, "#e8f0e8"); U(1, 16, "#c9d6c9"); } // wound round the neck, an end hanging
  // ---- the head, its face, the hair and what is worn on the head
  part(HEAD, U, (ch, x, y) => {
    if (ch !== "E") return ch;
    if (eyes === "shut") return y === 9 ? "E" : "S";
    if (eyes === "hurt") return y === 8 ? "E" : "S";
    return ch;
  });
  if (mouth) U(3, 11, "#7a2a2a");
  if (l.style === 4) { U(-2, 8, skD); U(-2, 9, skD); } // an ear shows without hair
  (HAIR[l.style] ?? []).forEach((row, y) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === "#" || ch === "H") U(i - 8, y, hr); else if (ch === "h") U(i - 8, y, hrD); else if (ch === "O") U(i - 8, y, line); } });
  if (l.style !== 4) { const hl: [number, number][] = [[-1, 3], [0, 3], [0, 4], [1, 4]]; for (const [x, y] of hl) if ((HAIR[l.style]?.[y]?.[x + 8] ?? ".") === "#" || HAIR[l.style]?.[y]?.[x + 8] === "H") U(x, y, hrL); }
  const W1 = "#f4f4f8", W2 = "#c9c9d2", W3 = "#9a9aa8";
  if (gear.has("hairpieces")) { // white clips holding the hair at the side of the head
    for (const [x, y0] of [[-5, 2], [-3, 1]] as [number, number][]) for (let y = y0; y < y0 + 4; y++) U(x, y, y === y0 + 3 ? W3 : y % 2 ? W1 : W2);
  }
  if (gear.has("headband")) { // a band round the forehead under the fringe, knotted at the back with two tails
    for (let x = -4; x <= 4; x++) U(x, 5, white); for (let x = -4; x <= 4; x++) U(x, 6, x === 4 ? "#d6d6d6" : "#e9e9ee");
    U(-5, 5, white); U(-6, 6, white); U(-7, 7, white); U(-6, 7, "#d6d6d6"); U(-7, 8, "#d6d6d6"); U(-8, 8, white);
  }
  if (gear.has("hat")) { // a striped bucket hat over the hair, its brim shading the eyes
    for (let y = 1; y <= 4; y++) for (let x = -5 + (y === 1 ? 1 : 0); x <= 4 - (y === 1 ? 1 : 0); x++) U(x, y, y === 3 ? white : x === -5 || x === -4 && y === 1 ? "#2f5a2b" : "#3f6a3a");
    for (let x = -7; x <= 6; x++) U(x, 5, x === -7 || x === 6 ? "#2f5a2b" : "#4f7a48");
    for (let x = -3; x <= 4; x++) U(x, 6, "#1e3a1c");
  }
  if (gear.has("hornhelm")) { // a Hollow's horned skull helmet: a rounded cap to the brow, one horn sweeping back
    const rows: [number, number, number][] = [[2, -2, 2], [3, -4, 3], [4, -5, 4], [5, -5, 4], [6, -5, 4]];
    for (const [y, a, b] of rows) for (let x = a; x <= b; x++) U(x, y, y === 6 ? W2 : x <= a + 1 ? W2 : W1);
    for (let x = 0; x <= 4; x += 2) U(x, 6, W3);
    U(-5, 7, W1); U(-5, 8, W2); U(-4, 7, W2);
    const horn: [number, number][] = [[-3, 1], [-4, 0], [-5, -1], [-6, -2], [-6, -3], [-7, -4]];
    horn.forEach(([x, y], i) => { U(x, y, W1); if (i < 4) U(x + 1, y, W2); });
  }
  if (gear.has("tearmarks")) { for (const x of [2, 4]) { U(x, 10, "#3aa36a"); U(x, 11, "#3aa36a"); } U(4, 12, "#2c8a56"); }
  if (gear.has("glasses")) { // two glinting lenses over the eyes, a bridge and an arm back to the ear
    const fr = "#5a6170", ln = "#d8e6f4", gl = "#ffffff";
    for (const x0 of [1, 4]) { U(x0, 7, gl); U(x0 + 1, 7, ln); U(x0, 8, ln); U(x0 + 1, 8, ln); U(x0, 9, fr); U(x0 + 1, 9, fr); }
    U(3, 8, fr); for (let x = -1; x <= 0; x++) U(x, 8, fr);
  }
  if (gear.has("beard")) { // a long white beard from the jaw, a moustache above it, tied at the end
    const rows: [number, number, number][] = [[10, 0, 4], [11, -1, 4], [12, -1, 4], [13, -1, 3], [14, 0, 3], [15, 0, 3], [16, 1, 2], [17, 1, 2], [19, 1, 2]];
    for (const [y, a, b] of rows) for (let x = a; x <= b; x++) U(x, y, x === a ? whiteD : white);
    U(1, 18, "#8a6a3a"); U(2, 18, "#8a6a3a"); // the tie
    U(2, 10, whiteD); U(3, 10, whiteD);
  }
  if (gear.has("maskside") || gear.has("hollow")) { // a fragment of a Hollow mask over the near side of the face, a red stripe down it
    const rows: [number, number, number][] = [[5, 1, 4], [6, 0, 4], [7, 0, 4], [8, 0, 4], [9, 1, 4], [10, 2, 4]];
    for (const [y, a, b] of rows) for (let x = a; x <= b; x++) U(x, y, x === a ? W2 : W1);
    for (let y = 5; y <= 10; y++) U(3, y, "#c8102e");
    U(4, 7, eye); U(4, 8, eye); // the eye looks through
    U(2, 9, W3);
  }
  if (gear.has("jawmask")) { // the jawbone of a Hollow mask over the chin, teeth along its edge
    const rows: [number, number, number][] = [[10, -1, 5], [11, -1, 5], [12, 0, 4]];
    for (const [y, a, b] of rows) for (let x = a; x <= b; x++) U(x, y, y === 12 || x === a ? W2 : W1);
    for (let x = 0; x <= 5; x += 2) U(x, 10, W3);
    U(5, 9, W1); U(-1, 9, W2);
  }

  // the haori recolours the big arm's sleeve
  if (haori) for (const q of px) if (q[1] >= 15 + down && q[1] <= 17 + down && q[0] <= -3 + lean && q[0] >= -8 + lean && (q[2] === top || q[2] === topD)) q[2] = q[2] === top ? "#f4f1e8" : "#d8d2c0";

  if (lying) { // lying on the back: the whole drawing turned, head behind, face up
    for (const q of px) { const x = q[0], y = q[1]; q[0] = y - 14; q[1] = 27 - (x + 8); }
    hand = [0, 20];
    return { px, hand, bob: 0, lean: 0 };
  }
  return { px, hand, bob: -down, lean };
}

/** The body as 1-pixel rects (for flat silhouettes such as dash afterimages). */
export function bodyRects(l: Look, _cyc = 0, o: BodyOpts = {}, pose?: Pose): { legs: Rect[]; upper: Rect[]; bob: number; lean: number } {
  const b = bodyPix(l, o, pose ?? IDLE);
  return { legs: [], upper: b.px.map(([x, y, c]) => [x, y, 1, 1, c] as Rect), bob: b.bob, lean: b.lean };
}

/** The pixel buffer of a whole character in one pose, with the reference's dark one-pixel outline around it.
 *  Origin (ox, oy) is the body's (0, 0); `hand` is where the holding hand is, in the same coordinates. */
export interface Sprite { w: number; h: number; data: Uint8ClampedArray<ArrayBuffer>; ox: number; oy: number; hand?: [number, number] }
export function spritePix(l: Look, o: BodyOpts, pose: Pose): Sprite {
  const b = bodyPix(l, o, pose), W = 40, H = 46, ox = 20, oy = 15;
  const data = new Uint8ClampedArray(W * H * 4);
  for (const [x, y, col] of b.px) {
    const X = ox + x, Y = oy + y;
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const n = parseInt(col.slice(1), 16), i = (Y * W + X) * 4;
    data[i] = (n >> 16) & 255; data[i + 1] = (n >> 8) & 255; data[i + 2] = n & 255; data[i + 3] = 255;
  }
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && (data[(y * W + x) * 4 + 3] ?? 0) > 0;
  const edge: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) edge.push(x, y);
  for (let i = 0; i < edge.length; i += 2) { const k = ((edge[i + 1] ?? 0) * W + (edge[i] ?? 0)) * 4; data[k] = 14; data[k + 1] = 12; data[k + 2] = 20; data[k + 3] = 255; }
  return { w: W, h: H, data, ox, oy, hand: b.hand };
}
