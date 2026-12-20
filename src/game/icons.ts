// Pixel art for every item, on a 16x16 grid. The HUD (SVG), dropped items, the held item and
// placed furniture/blocks all draw from these rects, so an item looks the same everywhere.
import type { Slot } from "./engine";
import { BLOCKS, blockPixels, type BlockItem } from "./blocks";

export type Rect = [number, number, number, number, string];
export type IconId = Slot | "scroll" | "robe";

export function tint(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

const O = "#15141c";
type Pal = Record<string, string>;
function art(rows: string[], pal: Pal, y0 = 0): Rect[] {
  const out: Rect[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x] ?? ".";
      let n = 1;
      while (row[x + n] === ch) n++;
      const col = ch === "o" ? O : pal[ch];
      if (col) out.push([x, y + y0, n, 1, col]);
      x += n;
    }
  });
  return out;
}

const WOOD: Pal = { W: "#a8743f", w: "#7d5129", S: "#a8743f", s: "#6f4a2c" };
const HEAD = {
  soul: { H: "#b9c0cc", h: "#7c8494", L: "#ffffff", S: "#7a2a2a", s: "#3a1010" },
  stone: { H: "#9aa3b0", h: "#6c6f78", L: "#c9d0da", ...WOOD },
  iron: { H: "#dfe3ea", h: "#9099a8", L: "#ffffff", ...WOOD },
  reishi: { H: "#5fd4ff", h: "#2f9fd0", L: "#e6fbff", ...WOOD },
  crystal: { H: "#c69bff", h: "#8a55d8", L: "#f6ecff", S: "#d9dde6", s: "#9099a8" },
} satisfies Record<string, Pal>;

const PICK = [
  "................", "....ooooooo.....", "...oHHHHHHHo....", "..oHhhhhhhLHo...", "..oho...oShLHo..", "...o...oSsohLo..", "......oSso.ohHo.", ".....oSso..ohHo.",
  "....oSso...ohHo.", "...oSso.....oho.", "..oSso.......o..", ".oSso...........", "oSso............", "oso.............", ".o..............",
];
const HAMMER = [
  "................", ".....oooooo.....", "....oHHHHHHo....", "...oHLLLLLhHo...", "...oHhhhhhhHo...", "...oHHHHHHHHo...", "....ooooSoooo...", ".......oSso.....",
  "......oSso......", ".....oSso.......", "....oSso........", "...oSso.........", "..oSso..........", ".oSso...........", "oSo.............", ".o..............",
];
const AXE = [
  "................", "........oooo....", ".......oHHLHo...", "......oHhhSsHo..", "......oHhSsoLHo.", "......ohSsohhLo.", ".....ooSsoohhHo.", "....oSsoo..oho..",
  "...oSso.....o...", "..oSso..........", ".oSso...........", "oSso............", "oso.............", ".o..............",
];
const SHOVEL = [
  "................", "..........ooo...", ".........oHLHo..", "........oHhLLHo.", "........ohhhLHo.", "........oShhhHo.", ".......oSsohho..", "......oSso.oo...",
  ".....oSso.......", "....oSso........", "...oSso.........", ".ooSso..........", "oSSso...........", "osSo............", ".oo.............",
];
const DOOR = [
  "...oooooooooo...", "...oDDDDDDDDo...", "...oDddDDddDo...", "...oDddDDddDo...", "...oDddDDddDo...", "...oDDDDDDDDo...", "...oDDDDDDDDo...", "...oDDDDDDkDo...",
  "...oDDDDDDDDo...", "...oDddDDddDo...", "...oDddDDddDo...", "...oDddDDddDo...", "...oDddDDddDo...", "...oDDDDDDDDo...", "...oooooooooo...",
];
const GEM = [
  ".......oo.......", "......oLLo......", ".....oLWLCo.....", "....oLWLCCCo....", "...oLWLCCCCCo...", "..oLLLCCCCCCCo..", "..oCCCCCCCCDDo..", "...oCCCCCCDDo...",
  "....oCCCCDDo....", ".....oCCDDo.....", "......oDDo......", ".......oo.......",
];
const LUMP = [
  ".....ooooo......", "...ooCCCCCoo....", "..oCCLLCCCCCo...", ".oCLLCCCCDCCCo..", ".oCLCCCCCCDCCo..", ".oCCCCDCCCCCDo..", ".oCCCDDCCCCDDo..", "..oCCCCCCDDDo...", "...ooDDDDDoo....", ".....ooooo......",
];
const INGOT = ["....oooooooooo..", "...oLLLLLLLLLCo.", "..oLLLLLLLLLCCo.", ".oooooooooooCCo.", ".oCCCCCCCCCoCDo.", ".oCCCCCCCCCoDo..", ".oCDDDDDDDDoo...", ".ooooooooooo...."];
const shade = (c: string): Pal => ({ C: c, L: tint(c, 1.3), D: tint(c, 0.65), W: "#ffffff" });
const gem = (c: string) => art(GEM, shade(c), 2);
const lump = (c: string) => art(LUMP, shade(c), 3);

type Pattern = "plain" | "brick" | "plank" | "metal" | "gem" | "tile" | "paper" | "pillar" | "bark" | "glass" | "smooth";
/** A log seen from the side: bark with grooves, the cut end showing its rings on top. */
function logIcon(bark: string, end: string, mark?: string): Rect[] {
  const d = tint(bark, 0.7), l = tint(bark, 1.2), out: Rect[] = [[0, 0, 16, 16, bark]];
  const R = (x: number, y: number, w: number, h: number, c: string) => out.push([x, y, w, h, c]);
  R(0, 0, 16, 3, end); R(2, 0, 12, 1, tint(end, 1.12)); R(6, 1, 4, 1, tint(end, 0.85)); R(0, 3, 16, 1, d);
  for (const [x, y, h] of [[2, 5, 5], [6, 4, 8], [10, 7, 6], [13, 4, 4], [4, 12, 3]] as const) R(x, y, 1, h, mark ?? d);
  R(8, 5, 1, 3, l); R(0, 4, 1, 12, l); R(15, 4, 1, 12, d);
  return out;
}
function block(col: string, p: Pattern): Rect[] {
  const d = tint(col, 0.7), l = tint(col, 1.18), out: Rect[] = [[0, 0, 16, 16, col]];
  const R = (x: number, y: number, w: number, h: number, c: string) => out.push([x, y, w, h, c]);
  if (p === "glass") return [[0, 0, 16, 16, "rgba(190,235,250,0.22)"], [0, 0, 16, 1, "#e6fbff"], [0, 15, 16, 1, "#8fc4d6"], [0, 0, 1, 16, "#e6fbff"], [15, 0, 1, 16, "#8fc4d6"], [3, 5, 1, 1, "#fff"], [4, 4, 1, 1, "#fff"], [5, 3, 1, 1, "#fff"], [9, 11, 1, 1, "#fff"], [10, 10, 1, 1, "#fff"], [11, 9, 1, 1, "#fff"], [12, 8, 1, 1, "#fff"]];
  if (p === "brick") { R(0, 0, 16, 1, l); R(0, 8, 16, 1, l); R(0, 7, 16, 1, d); R(0, 15, 16, 1, d); R(7, 0, 1, 7, d); R(3, 8, 1, 7, d); R(11, 8, 1, 7, d); }
  else if (p === "plank") { R(0, 0, 16, 1, l); R(0, 8, 16, 1, l); R(0, 7, 16, 1, d); R(0, 15, 16, 1, d); R(4, 0, 1, 7, d); R(11, 8, 1, 7, d); R(8, 3, 3, 1, d); R(2, 11, 4, 1, d); }
  else if (p === "metal") { R(0, 0, 16, 1, l); R(0, 0, 1, 16, l); R(0, 15, 16, 1, d); R(15, 0, 1, 16, d); R(2, 2, 12, 1, l); R(2, 13, 12, 1, d); for (const [x, y] of [[2, 2], [12, 2], [2, 12], [12, 12]] as const) { R(x, y, 2, 2, d); R(x, y, 1, 1, "#ffffff"); } }
  else if (p === "gem") { R(0, 0, 16, 1, l); R(0, 0, 1, 16, l); R(0, 15, 16, 1, d); R(15, 0, 1, 16, d); R(3, 3, 5, 5, l); R(4, 4, 2, 2, "#ffffff"); R(9, 8, 4, 5, d); R(9, 3, 3, 3, l); R(3, 10, 4, 3, d); }
  else if (p === "tile") { for (let y = 0; y < 16; y += 4) { R(0, y + 3, 16, 1, d); R(0, y, 16, 1, l); for (let x = (y / 4) % 2 ? 0 : 4; x < 16; x += 8) R(x, y, 1, 3, d); } }
  else if (p === "paper") { const f = "#7d5129"; R(0, 0, 16, 1, f); R(0, 8, 16, 1, f); R(0, 15, 16, 1, f); R(0, 0, 1, 16, f); R(8, 0, 1, 16, f); R(15, 0, 1, 16, f); }
  else if (p === "pillar") { R(0, 0, 16, 2, l); R(0, 14, 16, 2, d); for (const x of [3, 7, 11]) R(x, 2, 1, 12, d); for (const x of [1, 5, 9, 13]) R(x, 2, 1, 12, l); }
  else if (p === "bark") { R(0, 0, 16, 2, "#c79a63"); R(2, 0, 12, 1, "#e3bd88"); for (const [x, y, h] of [[2, 4, 5], [6, 3, 8], [10, 6, 6], [13, 3, 4], [4, 11, 4]] as const) R(x, y, 1, h, d); R(8, 4, 1, 3, l); }
  else if (p === "smooth") { R(0, 0, 16, 1, l); R(0, 15, 16, 1, d); R(3, 4, 4, 1, l); R(9, 10, 4, 1, d); }
  else { R(0, 0, 16, 1, l); R(0, 15, 16, 1, d); R(3, 4, 3, 2, d); R(10, 9, 3, 2, d); R(8, 3, 2, 1, l); R(4, 11, 2, 1, l); R(12, 5, 1, 1, d); }
  return out;
}
const ore = (base: string, c: string) => [...block(base, "plain"), ...([[2, 3, 5, 5, tint(c, 0.7)], [3, 3, 3, 4, c], [3, 3, 1, 2, "#ffffff"], [9, 8, 4, 5, tint(c, 0.7)], [10, 8, 2, 4, c]] as Rect[])];
const tool = (rows: string[], pal: Pal) => () => art(rows, pal);
const door = (D: string, d: string, k: string) => () => art(DOOR, { D, d, k });

const BLADE = [
  "..............oL", ".............oLC", "............oLCo", "...........oLCo.", "..........oLCo..", ".........oLCo...", "........oLCo....", ".......oLCo.....",
  "...oo.oLCo......", "...oGoLCo.......", "....oGGo........", "...oHoGGo.......", "..oHho.oo.......", ".oHho...........", ".oho............", "..o.............",
];
const KNIFE = [
  "................", "................", "...........oL...", "..........oLCo..", ".........oLCo...", "........oLCo....", ".......oLCo.....", "....oooLCo......",
  "....oGGoo.......", "...oHoGo........", "..oHho.o........", ".oHho...........", ".oho............", "..o.............",
];
const BOW = [
  "......ooo.......", ".....oBBBs......", "....oBBo.s......", "...oBBo..s......", "...oBo...s......", "..oBBo...s......", "..oBo....s......", "..oBoAAAAsAAAAL.",
  "..oBo....s......", "..oBBo...s......", "...oBo...s......", "...oBBo..s......", "....oBBo.s......", ".....oBBBs......", "......ooo.......",
];
const CLAW = [
  "..L....L....L...", "..CL...CL...CL..", "..CC...CC...CC..", "..oCC..oCC..oCC.", "...oCC..oCC..oCo", "...oCCo.oCCo.oCo", "....oCCooCCooCCo", "....oDDDDDDDDDDo",
  "....oDDDDDDDDDo.", ".....oDDDDDDDo..", "......oDDDDDo...", "......oHHHHHo...", "......oHhhhHo...", "......ooooooo...",
];
const blade = (c: string, rows = BLADE, G = "#d9b44a") => () => art(rows, { L: "#ffffff", C: c, G, H: "#7a2a2a", h: "#3a1010" });
const bow = (B: string, A: string) => () => art(BOW, { B, s: "#e8e8ee", A, L: "#ffffff" });
const claw = (c: string) => () => art(CLAW, { ...shade(c), H: "#2a2a34", h: "#15141c" }, 1);
// fragments: each boss's own shape. Menos: a mask shard; Kyoru: a blade splinter; Fischer: a lure scale; the fourth: a void shard
const FRAG_MASK = [
  "......oooo......", "....ooWWWWoo....", "...oWWLLLLWWo...", "..oWLLoLLoLLWo..", "..oWLoooLoooLo..", "..oWLLoLLLoLLo..", "...oWLLLLLLLo...", "...oWLDoDoDLo...",
  "....oLDoDoDo....", ".....oLLLLo.....", "......oooo......",
];
const FRAG_BLADE = [
  "............oo..", "...........oLo..", "..........oLCo..", ".........oLCo...", "........oLCo....", ".......oLCo.....", "......oLCo......", ".....oLCo.......",
  "....oLCDo.......", "....oCDo........", "...oDDo.........", "...ooo..........",
];
const FRAG_SCALE = [
  ".......oo.......", "......oLLo......", ".....oLWLLo.....", "....oLWLCCLo....", "...oLLLCCCCLo...", "...oLCCCCCDCo...", "...oCCCCCDDCo...", "....oCCCDDCo....",
  ".....oCDDCo.....", "......oDDo......", ".......oo.......",
];
const FRAG_VOID = [
  "........o.......", ".......oLo......", "......oLCo......", ".....oLCCDo.....", "....oLCWCDo.....", "....oCCCCDDo....", "...oLCCCDDDo....", "...oCCCDDDo.....",
  "....oCDDDo......", ".....oDDo.......", "......oo........",
];
const KEY = [
  "....oooo........", "...oLLLLo.......", "..oLCooCLo......", "..oCo..oCo......", "..oCo..oCo......", "..oLCooCDo......", "...oCCCDo.......", "....oCDo........",
  "....oCDo........", "....oCDooo......", "....oCDDDo......", "....oCDoo.......", "....oCDooo......", "....oCDDDo......", ".....ooo........",
];
const ALTAR = [
  "......oPPo......", ".....oPWWPo.....", "......oPPo......", "...oooooooooo...", "..oLLLLLLLLLLo..", "..oCCCCPCCCCCo..", "...oCCCPCCCCo...", "...oCCPCPCCCo...",
  "...oCCCCCCCCo...", "..oLLLLLLLLLLo..", "..oCCCCCCCCCCo..", "..oDDDDDDDDDDo..", "..oooooooooooo..",
];
/** A block of the expanded set: its icon is its own world picture, row by row (runs of one colour as one rect). */
function gridRects(key: string): Rect[] {
  const b = BLOCKS.find((q) => q.key === key);
  if (!b) return [];
  const out: Rect[] = [];
  blockPixels(b, 0).forEach((row, y) => { let x = 0; while (x < 16) { const c = row[x] ?? ""; let w = 1; while (x + w < 16 && row[x + w] === c) w++; if (c) out.push([x, y, w, 1, c]); x += w; } });
  return out;
}
const BLOCK_ICONS = Object.fromEntries(BLOCKS.filter((b) => b.drop === undefined).map((b) => [b.key, () => gridRects(b.key)])) as Record<BlockItem, () => Rect[]>;
const BUILD: Record<IconId, () => Rect[]> = {
  ...BLOCK_ICONS,
  frag_menos: () => art(FRAG_MASK, { W: "#ffffff", L: "#e8e8e8", D: "#c00010" }, 3),
  frag_kyoru: () => art(FRAG_BLADE, { L: "#ffffff", C: "#bfe9ff", D: "#5a8aa8" }, 2),
  frag_fischer: () => art(FRAG_SCALE, { W: "#ffffff", L: "#ffb3c8", C: "#ff5d8f", D: "#a8264f" }, 3),
  frag_living4: () => art(FRAG_VOID, { W: "#ffffff", L: "#c9b8ff", C: "#8d7bd8", D: "#3b2a6b" }, 3),
  gkey: () => art(KEY, { L: "#e3c6ff", C: "#a45cff", D: "#4b1f7a" }, 1),
  altar: () => art(ALTAR, { L: "#6b5a88", C: "#3b2a55", D: "#1d1430", P: "#a45cff", W: "#ffffff" }, 2),
  sword: () => art([
    "..............oL", ".............oLC", "............oLCo", "...........oLCo.", "..........oLCo..", ".........oLCo...", "........oLCo....", ".......oLCo.....",
    "...oo.oLCo......", "...oGoLCo.......", "....oGGo........", "...oHoGGo.......", "..oHho.oo.......", ".oHho...........", ".oho............", "..o.............",
  ], { L: "#ffffff", C: "sword", G: "#d9b44a", H: "#7a2a2a", h: "#3a1010" }),
  pick: tool(PICK, HEAD.soul),
  hammer: tool(HAMMER, HEAD.iron), pick_stone: tool(PICK, HEAD.stone), pick_iron: tool(PICK, HEAD.iron), pick_reishi: tool(PICK, HEAD.reishi), pick_crystal: tool(PICK, HEAD.crystal),
  axe_stone: tool(AXE, HEAD.stone), axe_iron: tool(AXE, HEAD.iron), axe_reishi: tool(AXE, HEAD.reishi),
  shovel_stone: tool(SHOVEL, HEAD.stone), shovel_iron: tool(SHOVEL, HEAD.iron), shovel_reishi: tool(SHOVEL, HEAD.reishi),
  claws: claw("#f0ece0"), boneclaws: claw("#d9cfae"), adjuclaws: claw("#b9bccc"), vastoclaws: claw("#ff4b5c"),
  kojaku: bow("#5fb8ff", "#bfe9ff"), ginrei: bow("#c3d9ea", "#dff6ff"), heilig: bow("#f2fbff", "#8fd8ff"), kingbow: bow("#ffd23c", "#fff2b0"),
  shortbow: bow("#a8743f", "#c9b48a"), longbow: bow("#7d5129", "#c9b48a"), ancientbow: bow("#5a4030", "#b8d86a"),
  pine_wood: () => logIcon("#4a3222", "#d8b07a"), birch_wood: () => logIcon("#dfe3ea", "#e8d6b0", "#2a2a30"), dark_wood: () => logIcon("#2e2430", "#7a5a6a"),
  ancient_wood: () => logIcon("#5a4030", "#b89a6a", "#8fb04a"), dead_wood: () => logIcon("#6e4a32", "#a8885e"), sakura_wood: () => logIcon("#5a3036", "#f3c6d8"),
  pine_planks: () => block("#c08a52", "plank"), birch_planks: () => block("#e0c896", "plank"), dark_planks: () => block("#4a3448", "plank"),
  ancient_planks: () => block("#7f6248", "plank"), sakura_planks: () => block("#d98aa8", "plank"),
  seele: blade("#8fd8ff", BLADE, "#e8e8ee"), ironsword: blade("#c3c9d4"), reishiblade: blade("#5fd4ff"),
  knife: blade("#c3c9d4", KNIFE), dagger: blade("#5fd4ff", KNIFE), fangblade: blade("#f5f5f5", KNIFE, "#ff4b5c"), fang: blade("#f5f5f5", KNIFE, "#8a8a94"),
  arrow: () => art([
    "............ooo.", "...........oLLo.", "..........oSLLo.", ".........oSooo..", "........oSo.....", ".......oSo......", "......oSo.......", ".....oSo........", "..o.oSo.........", ".oFoSo..........", ".oFFo...........", "oFFFFo..........", ".oooFo..........", "....o...........",
  ], { L: "#c3c9d4", S: "#a8743f", F: "#e8e8ee" }, 1),
  chest: () => art([
    "..oooooooooooo..", ".oWWWWWWWWWWWWo.", ".oWwwwwwwwwwwWo.", ".oWWWWWWWWWWWWo.", ".oooooookkooooo.", ".oWWWWWokkoWWWo.", ".oWwwwwwkkwwwWo.", ".oWwwwwwwwwwwWo.", ".oWWWWWWWWWWWWo.", ".oooooooooooooo.",
  ], { ...WOOD, k: "#e6be50" }, 6),
  // reinforced: darker oak with iron bands and corner rivets
  chest2: () => art([
    "..oooooooooooo..", ".oWiWWWWWWWWiWo.", ".oiwwwwwwwwwwio.", ".oWiWWWWWWWWiWo.", ".oooooookkooooo.", ".oWiWWWokkoWiWo.", ".oiwwwwwkkwwwio.", ".oWiwwwwwwwwiWo.", ".oriWWWWWWWWiro.", ".oooooooooooooo.",
  ], { W: "#7a5230", w: "#5a3a20", i: "#8a929e", r: "#c3c9d4", k: "#c3c9d4" }, 6),
  // iron: riveted grey plates and a heavy lock
  chest3: () => art([
    ".oooooooooooooo.", "oMMMMMMMMMMMMMMo", "oMrmmmmmmmmmmrMo", "oMMMMMMMMMMMMMMo", "oooooookkkoooooo", "oMMMMMokKkoMMMMo", "oMrmmmmkkkmmmrMo", "oMmmmmmmmmmmmmMo", "oMrMMMMMMMMMMrMo", "oooooooooooooooo",
  ], { M: "#a9b1bd", m: "#7b8390", r: "#e8ecf2", k: "#3a3d46", K: "#e6be50" }, 5),
  // advanced: deep blue steel with glowing reishi seams
  chest4: () => art([
    ".oooooooooooooo.", "oBBBBBBBBBBBBBBo", "oBccccccccccccBo", "oBbbbbbbbbbbbbBo", "oooooooCCooooooo", "oBBBBBBoCCoBBBBo", "oBbbbbbbCCbbbbBo", "oBccccccccccccBo", "oBbbbbbbbbbbbbBo", "oooooooooooooooo",
  ], { B: "#3a6f8f", b: "#24495e", c: "#5fd4ff", C: "#bff4ff" }, 5),
  // legendary: gold trim, crimson lid, a hogyoku in the lock, little crown on top
  chest5: () => art([
    "......oGGo......", ".....oGooGo.....", ".oooooooooooooo.", "oGGGGGGGGGGGGGGo", "oGRRRRRRRRRRRRGo", "oGRrrrrrrrrrrRGo", "ooooooGHHGoooooo", "oGRRRRGHHGRRRRGo", "oGRrrrrGGrrrrRGo", "oGRRRRRRRRRRRRGo", "oGGGGGGGGGGGGGGo", "oooooooooooooooo",
  ], { G: "#e6be50", R: "#8a1f2e", r: "#5e1420", H: "#7b5cff" }, 3),
  essence: () => art([
    "......oooo......", "....ooRRRRoo....", "...oRRrrrrRRo...", "..oRrrWWWWrrRo..", "..oRrWoWWoWrRo..", "..oRrWWWWWWrRo..", "..oRrWoooWWrRo..", "...oRrrrrrrRo...", "....ooRRRRoo....", "......oooo......",
  ], { R: "#c8102e", r: "#5e0a18", W: "#f5f5f5" }, 3),
  ginto: () => art([
    "......oo........", ".....oSSo.......", ".....oLSo.......", ".....oLSo.......", ".....oLSo.......", ".....oLSo.......", ".....oLSo.......", ".....oLSo.......", ".....oBBo.......", ".....oBBo.......", "......oo........",
  ], { S: "#c3c9d4", L: "#e6fbff", B: "#5fd4ff" }, 2),
  beacon: () => [...gem("#ff7ad9"), [7, 14, 2, 2, "#3a1010"]], lure: () => lump("#ff5d8f"), respec: () => gem("#9fe8ff"),
  dirt: () => block("#6b4428", "plain"), stone: () => block("#6c6f78", "plain"), wood: () => logIcon("#6f4a2c", "#c79a63"), planks: () => block("#a8743f", "plank"),
  sand: () => block("#e6e2d6", "smooth"), snow: () => block("#eef4fa", "smooth"), sekki: () => block("#24222c", "metal"), brick: () => block("#8b8f9a", "brick"),
  sandstone: () => block("#b3ac9b", "plain"), ice: () => block("#9fd3ee", "smooth"), deepstone: () => block("#2c2838", "plain"),
  glass: () => block("#bfe9f5", "glass"), sandbrick: () => block("#d8cfae", "brick"), snowbrick: () => block("#e6eef6", "brick"), icebrick: () => block("#9fd3ee", "brick"),
  claybrick: () => block("#b5533c", "brick"), deepbrick: () => block("#3a3550", "brick"), ironblock: () => block("#c3c9d4", "metal"),
  shardblock: () => block("#3aa9d8", "gem"), crystalblock: () => block("#a070e8", "gem"), rooftile: () => block("#3d5a78", "tile"), shoji: () => block("#f1ead8", "paper"),
  quartzblock: () => block("#e4e7ee", "pillar"),
  shard: () => gem("#5fd4ff"), crystal: () => gem("#c69bff"), core: () => gem("#ff2b4a"), hogyoku: () => gem("#7b5cff"), quartz: () => gem("#e4e7ee"),
  coal: () => lump("#2b2b33"), iron: () => [...lump("#8a7a70"), [5, 6, 2, 1, "#e9c9a8"], [9, 8, 2, 1, "#e9c9a8"], [7, 10, 1, 1, "#e9c9a8"]], clay: () => lump("#b98a78"), bait: () => lump("#ff7a2b"),
  ironbar: () => art(INGOT, shade("#c3c9d4"), 4),
  mask: () => art([
    "....oooooooo....", "...oWWWWWWWWo...", "..oWWWWWWWWWWo..", "..oWooWWWWooWo..", "..oWoRWWWWRoWo..", "..oWWWWWWWWWWo..", "..oWRRWWWWWWWo..", "..oWWWWooWWWWo..", "..oWoWoWoWoWWo..", "...oWWWWWWWWo...", "....oooooooo....",
  ], { W: "#f5f5f5", R: "#c8102e" }, 2),
  torch: () => art([
    ".......F........", "......FYF.......", "......FYYF......", ".....FYWYF......", ".....FYWYF......", "......FYF.......", "......oWo.......", "......oWo.......", "......owo.......", "......owo.......", "......owo.......", "......owo.......", "......ooo.......",
  ], { F: "#ff8a2b", Y: "#ffe07a", W: "#a8743f", w: "#6f4a2c" }, 1),
  lantern: () => art([
    ".......oo.......", ".......oo.......", ".....oooooo.....", "....okkkkkko....", "....oCLLLLCo....", "....oCLWWLCo....", "....oCLWWLCo....", "....oCLWWLCo....", "....oCLLLLCo....", "....okkkkkko....", ".....oooooo.....",
  ], { k: "#4a4f60", C: "#2f9fd0", L: "#7fe6ff", W: "#eaffff" }, 2),
  paperlamp: () => art([
    ".......oo.......", ".......oo.......", ".....oooooo.....", "....oRRRRRRo....", "...oRrYYYYrRo...", "...oRYYWWYYRo...", "...oRrYWWYrRo...", "...oRYYWWYYRo...", "...oRrYYYYrRo...", "....oRRRRRRo....", ".....oooooo.....", ".......kk.......", ".......kk.......",
  ], { R: "#d7263d", r: "#a01020", Y: "#ffc45a", W: "#fff2b0", k: "#d9b44a" }),
  shrine: () => art([
    "oooooooooooooooo", "okkkkkkkkkkkkkko", ".oooooooooooooo.", "..oRRo....oRRo..", ".ooRRooooooRRoo.", ".oRRRRRRRRRRRRo.", ".ooRRooooooRRoo.", "..oRRo....oRRo..", "..oRRo.YY.oRRo..", "..oRRo.YY.oRRo..", "..oRRo....oRRo..", "..oRRo....oRRo..", "..oRRo....oRRo..", "..oRRo....oRRo..", "..oooo....oooo..",
  ], { k: "#2a2a34", R: "#c8102e", Y: "#ffd98a" }, 1),
  bench: () => art([
    "oooooooooooooooo", "oWWWWWWWWWWWWWWo", "owwwwwwwwwwwwwwo", "oooooooooooooooo", ".oWo.ohhho..oWo.", ".oWo.ooooo..oWo.", ".oWo........oWo.", ".oWwwwwwwwwwwWo.", ".oWoooooooooowo.", ".oWo........oWo.", ".oWo........oWo.", ".ooo........ooo.",
  ], { ...WOOD, h: "#9aa3b0" }, 4),
  furnace: () => art([
    "..oooooooooooo..", ".oGGGGGGGGGGGGo.", ".oGgGGGGGGGgGGo.", ".oGGGGGGGGGGGGo.", ".oGGooooooooGGo.", ".oGoffFFFFffoGo.", ".oGofFYYYYFfoGo.", ".oGofFYWWYFfoGo.", ".oGooooooooooGo.", ".oGGGGGGGGGGGGo.", ".oGgooooooooGGo.", ".oGGokkkkkkoGGo.", ".oGGooooooooGgo.", ".oGGGGGGGGGGGGo.", ".oooooooooooooo.",
  ], { G: "#7c8089", g: "#565a64", f: "#b3341a", F: "#ff8a2b", Y: "#ffe07a", W: "#ffffff", k: "#2b2b33" }, 1),
  bed: () => art([
    ".ooooooooooooooo", "oPPPoBBBBBBBBBBo", "oPpPoBbBBBbBBBBo", "oooooBBBBBBBBBBo", "oWWWWWWWWWWWWWWo", "owwwwwwwwwwwwwwo", "oooooooooooooooo",
  ], { P: "#f4f1e8", p: "#cfc9b8", B: "#8a2638", b: "#c8546a", ...WOOD }, 9),
  campfire: () => art([
    ".......F........", "......FF.F......", "......FYFF......", ".....FYYYF......", ".....FYWYFF.....", "....FFYWWYF.....", "....FYYWWYF.....", "..oo.FYYYF.oo...", ".oWWooFFFooWWo..", "oWwwwWooWWwwwWo.", "oooooooooooooooo",
  ], { F: "#ff8a2b", Y: "#ffe07a", ...WOOD, W: "#a8743f" }, 5),
  bookshelf: () => art([
    "oooooooooooooooo", "oWWWWWWWWWWWWWWo", "oraabbcrraacbbro", "oraabbcrraacbbro", "oraabbcrraacbbro", "oraabbcrraacbbro", "oWWWWWWWWWWWWWWo", "owwwwwwwwwwwwwwo",
    "ocbbraaccbraabco", "ocbbraaccbraabco", "ocbbraaccbraabco", "ocbbraaccbraabco", "oWWWWWWWWWWWWWWo", "owwwwwwwwwwwwwwo", "oWWWWWWWWWWWWWWo", "oooooooooooooooo",
  ], { ...WOOD, r: "#c8102e", a: "#2f7a3a", b: "#2f6fd0", c: "#d9b44a" }),
  fence: () => art([
    "..oo........oo..", ".oWWo......oWWo.", ".oWwo......oWwo.", "ooWwooooooooWwoo", "WWWwWWWWWWWWWwWW", "wwWwwwwwwwwwWwww", "ooWwooooooooWwoo", ".oWwo......oWwo.", "ooWwooooooooWwoo", "WWWwWWWWWWWWWwWW", "wwWwwwwwwwwwWwww", "ooWwooooooooWwoo", ".oWwo......oWwo.", ".oWwo......oWwo.",
  ], WOOD, 2),
  platform: () => art(["oooooooooooooooo", "WWWWWWWoWWWWWWWW", "WWWWWWWoWWWWWWWW", "wwwwwwwowwwwwwww", "oooooooooooooooo", ".ow..........wo.", "..o..........o.."], WOOD),
  door: door("#a8743f", "#7d5129", "#e6be50"), irondoor: door("#c3c9d4", "#8a92a2", "#3a3f4c"), shojidoor: door("#8a5a2f", "#f1ead8", "#2a2a34"),
  bomb: () => art([
    "..........YF....", ".........sF.....", "........s.......", ".....ooss.......", "....oooooo......", "...oKKKKKKo.....", "..oKKLLKKKKo....", "..oKLLKKKKKo....", "..oKLKKKKKKo....", "..oKKKKKKKKo....", "..oKKKKKKKKo....", "...oKKKKKKo.....", "....oooooo......",
  ], { Y: "#ffe07a", F: "#ff8a2b", s: "#c9b48a", K: "#2f3340", L: "#7c8494" }, 1),
  elixir: () => art([
    "......oooo......", "......oWWo......", ".......oo.......", "......oGGo......", "......oGGo......", ".....oGGGGo.....", "....oGGGGGGo....", "...oGLLLLLLGo...", "...oLLWLLLLLo...", "...oLWLLLLLLo...", "...oLLLLLLLLo...", "....oLLLLLLo....", ".....oooooo.....",
  ], { W: "#a8743f", G: "#dff6ff", L: "#ff5d8f" }, 1),
  candy: () => art([
    "..o..........o..", ".oCo.oooooo.oCo.", ".oCCoCCLLCCoCCo.", ".oCCCCLLCCCCCCo.", ".oCCCCLCCCCCCCo.", ".oCCoCCCCCCoCCo.", ".oCo.oooooo.oCo.", "..o..........o..",
  ], { C: "#4fd67a", L: "#d6ffe2" }, 4),
  garganta: () => art([
    "......oo........", ".....oKKo.......", "....oPKKo..o....", "...oPKKKKooKo...", "..oPKKKKKKKKPo..", "..oKKKKKKKKKKo..", ".oPKKKKKKKKKPo..", ".oKKKKKKKKKKKKo.",
    ".oPKKKKKKKKKKPo.", "..oKKKKKKKKKKo..", "..oPKKKKKKKKPo..", "...oKKKoKKKKo...", "...oPKo.oKKPo...", "....oo...oKo....", "..........o.....",
  ], { K: "#0a0410", P: "#a45cff" }),
  senkaimon: () => art([
    "oooooooooooooooo", "oRRRRRRRRRRRRRRo", "oooooooooooooooo", "oWoPPPPkkPPPPoWo", "oWoPPPPkkPPPPoWo", "oWokkkkkkkkkkoWo", "oWoPPPPkkPPPPoWo", "oWoPPPPkkPPPPoWo",
    "oWoPPPPkkPPPPoWo", "oWokkkkkkkkkkoWo", "oWoPPPPkkPPPPoWo", "oWoPPPPkkPPPPoWo", "oWoPPPPkkPPPPoWo", "oWokkkkkkkkkkoWo", "oWoPPPPkkPPPPoWo", "oooooooooooooooo",
  ], { R: "#c8102e", P: "#f1ead8", k: "#7d5129", W: "#8a5a2f" }),
  moon: () => gem("#cfd6ff"), whitewall: () => block("#ecebe4", "brick"),
  boat: () => art([
    "................", ".......o........", ".......oS.......", ".......oSS......", ".......oSSS.....", ".......oSSSS....", ".......oSSSSS...", ".......o........", "oooooooooooooooo", "oWWWWWWWWWWWWWWo", ".oWDWWDWWDWWDWo.", "..oWWWWWWWWWWo..", "...oooooooooo...",
  ], { S: "#f1ead8", W: "#a8743f", D: "#7d5129" }, 1),
  pearl: () => art([
    ".....oooooo.....", "....oWWWWLLo....", "...oWWWWWWLLo...", "...oWWWWWWWLo...", "...oLWWWWWWWo...", "...oLLWWWWWWo...", "....oLLLWWWo....", ".....oooooo.....",
  ], { W: "#f4f0ff", L: "#cfc6ea" }, 4),
  tide_charm: () => art([
    "......oooo......", ".....o....o.....", "......oooo......", ".....oBBBBo.....", "....oBWBBBBo....", "...oBWBBBBBBo...", "...oBBBBPBBBo...", "...oBBBPPPBBo...", "...oBBBBPBBBo...", "....oBBBBBBo....", ".....oBBBBo.....", "......oooo......",
  ], { B: "#3aa9d8", W: "#cff4ff", P: "#f4f0ff" }, 2),
  breachshard: () => art([
    "......oo........", ".....oTTo.......", "....oTLTTo......", "....oTLTTo...oo.", "...oTTLTTDo.oTTo", "...oTTTTTDooTLTo", "..oTTLTTTDDoTTDo", "..oTTTTTTTDoTDo.", "..oTTTTTDDo.oo..", "...oTTTDDo......", "....oooooo......",
  ], { T: "#6ae0c8", L: "#e8fff8", D: "#2a8a78" }, 2),
  ember: () => art([
    ".......oo.......", "......oYYo......", ".....oYWYo......", "....oYWWYYo.....", "....oYWWWYo..o..", "...oOYYWYYOooYo.", "...oOOYYYOOoYYo.", "..oROOOOOOOROoo.", "..oRROOOOORRo...", "...oRRRRRRRo....", "....ooooooo.....",
  ], { Y: "#ffd23c", W: "#fff6cf", O: "#ff9a3a", R: "#c8381a" }, 2),
  inscription: () => art([
    "..oooooooooooo..", "..oPPPPPPPPPPo..", "..oPKKPKPKKPPo..", "..oPPPPPPPPPPo..", "..oPKPKKKPKKPo..", "..oPPPPPPPPPPo..", "..oPKKPKPPKKPo..", "..oPPPPPPPPPPo..", "..oPKPKKKKPKPo..", "..oPPPPPPPPPDo..", "..oooooooooooo..",
  ], { P: "#e8dfc0", K: "#5a4a30", D: "#b0a480" }, 2),
  relic: () => art([
    ".......oo.......", "......oRRo......", "......oRRo......", ".....oGGGGo.....", "....oGLGGGGo....", "....oGLGGGDo....", "...oGGLGGGDGo...", "...oGGGGGGDGo...", "..oGGGGGGGGDGo..", "..oooooooooooo..", "......oGGo......", ".......oo.......",
  ], { G: "#d9b44a", L: "#fff2b0", D: "#a8802a", R: "#c8102e" }, 2),
  gillian: () => art([
    "....oooooo......", "...oWWWWWWo.....", "..oWWWWWWWWo....", "..oWooWWooWo....", "..oWoYWWoYWo....", "..oWWWWWWWWoo...", "..oWWWWWWWWWWoo.", "..oWWWWWWWWWWWWo", "..oWWWWWWWWoooo.", "..oWoWoWoWWo....", "..oWoWoWoWWo....", "...oWWWWWWo.....", "....oooooo......",
  ], { W: "#f5f5f5", Y: "#ffd23c" }, 1),
  horn: () => art([
    "............oo..", "...........oWWo.", "..........oWWo..", ".........oWWHo..", "........oWWHo...", ".......oWWHo....", "......oWWHo.....", ".....oWWHHo.....", "....oWWHHo......", "...oRRRHo.......", "..oWWHHo........", "..oWHHo.........", "...ooo..........",
  ], { W: "#f1ead8", H: "#c9c0a4", R: "#c8102e" }, 1),
  sigil: () => art([
    "...oooooooooo...", "...oPPPPPPPPo...", "...oPPPRRPPPo...", "...oPPRPPRPPo...", "...oPPRPPRPPo...", "...oPPPRRPPPo...", "...oPPPPRPPPo...", "...oPRRRRRRPo...", "...oPPPPRPPPo...", "...oPPPRPRPPo...", "...oPPRPPPRPo...", "...oPPPPPPPPo...", "...oooooooooo...",
  ], { P: "#f1ead8", R: "#a45cff" }, 1),
  butterfly: () => art([
    "..oo........oo..", ".oKKo......oKKo.", ".oKPKo....oKPKo.", ".oKPPKo..oKPPKo.", "..oKPPKooKPPKo..", "...oKKKKKKKKo...", "....oKKooKKo....", "...oKKKKKKKKo...", "..oKPPKooKPPKo..", "..oKPKo..oKPKo..", "...oKo....oKo...", "....o......o....",
  ], { K: "#1a1a22", P: "#b45cff" }, 2),
  thread: () => art([
    "....oooooooo....", "...oWWWWWWWWo...", "....oooooooo....", "....oCLCCCCo....", "....oCCLCCDo....", "....oCLCCCCo....", "....oCCLCCDo....", "....oCLCCCCo....", "....oCCLCCDo....", "....oooooooo....", "...oWWWWWWWWo...", "....oooooooo....",
  ], { W: "#a8743f", C: "#7fe6ff", L: "#eaffff", D: "#2f9fd0" }, 2),
  seal: () => art([
    ".....oooooo.....", "...ooGGGGGGoo...", "..oGGLLGGGGGGo..", ".oGGLGGRRGGGGGo.", ".oGLGGRGGRGGGGo.", ".oGGGGRGGRGGGDo.", ".oGGGGGRRGGGDDo.", ".oGGGGRGGRGGDGo.", "..oGGGRGGRGDGo..", "...ooGGRRGGoo...", ".....oooooo.....",
  ], { G: "#d9b44a", L: "#fff2b0", D: "#a8802a", R: "#8a1020" }, 2),
  parcel: () => art([
    "......o..o......", ".....oPo.oPo....", "......oPoPo.....", "...ooooPPoooo...", "..oPPPPppPPPPo..", "..oPPPppppPPPo..", "..oPPppPPppPPo..", "..oPppPPPPppPo..", "..oPPPPPPPPPPo..", "..oPPPPPPPPPPo..", "..oooooooooooo..",
  ], { P: "#8a4fd0", p: "#c9a6ff" }, 3),
  scroll: () => art([
    "..oooooooooooo..", ".oYYYYYYYYYYYYo.", ".oyyyyyyyyyyyyo.", "..oPPPPPPPPPPo..", "..oPkkkkPPkkPo..", "..oPPPPPPPPPPo..", "..oPkkPkkkkkPo..", "..oPPPPPPPPPPo..", "..oPkkkkkPkkPo..", "..oPPPPPPPPPPo..", ".oYYYYYYYYYYYYo.", ".oyyyyyyyyyyyyo.", "..oooooooooooo..",
  ], { Y: "#d9b44a", y: "#a8802a", P: "#f1ead8", k: "#5a4a3a" }, 1),
  robe: () => art([
    "....ooo..ooo....", "..ooKKWooWKKoo..", ".oKKKKKWWKKKKKo.", "oKKKKKKWWKKKKKKo", "oKKoKKKKKKKKoKKo", "oKo.oKKKKKKo.oKo", ".o..oSSSSSSo..o.", "....oKKKKKKo....", "....oKKKKKKo....", "....oKKKKKKo....", "....oKKKKKKo....", "....oooooooo....",
  ], { K: "#2a2a34", W: "#f5f5f5", S: "#f1ead8" }, 2),
};

const cache = new Map<IconId, Rect[]>();
export function iconRects(id: IconId): Rect[] {
  let r = cache.get(id);
  if (!r) { r = BUILD[id](); cache.set(id, r); }
  return r;
}

/** An icon as a small image (made once per icon and blade colour): far cheaper to show in long lists than hundreds of
 *  SVG rectangles. Null where there is no canvas (then the SVG is used). */
const urls = new Map<string, string | null>();
export function iconUrl(id: IconId, color: string): string | null {
  const key = `${id}|${color}`;
  if (urls.has(key)) return urls.get(key) ?? null;
  let url: string | null = null;
  try {
    if (typeof document !== "undefined") {
      const cv = document.createElement("canvas"); cv.width = 16; cv.height = 16;
      const g = cv.getContext("2d");
      if (g) { for (const q of iconRects(id)) { g.fillStyle = q[4] === "sword" ? color : q[4]; g.fillRect(q[0], q[1], q[2], q[3]); } url = cv.toDataURL(); }
    }
  } catch { url = null; }
  urls.set(key, url);
  return url;
}
