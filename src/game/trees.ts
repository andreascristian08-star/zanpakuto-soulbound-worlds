// Trees: their kinds, wood, and pixel art. Each tree is painted once per kind/size/variant into a small
// pixel buffer (16 px to a block, crisp pixels, a dark outline and 4–5 shades like hand-made pixel art),
// split into a trunk and a crown so the crown can sway in the wind and shake when the trunk is chopped.
// Nothing here touches the canvas: the engine turns the buffers into images when it draws.

export type TreeKind = "oak" | "birch" | "bushy" | "pine" | "snowpine" | "dead" | "ancient" | "dark" | "cherry" | "spirit" | "hueco" | "willow" | "autumn" | "palm" | "corrupt";

export interface TreeInfo {
  /** Wood it gives (an item id). */
  wood: string;
  /** Leaf colours for falling leaves (none for bare trees). */
  leaves: string[];
  /** Falling leaves per second while on screen. */
  shed: number;
  /** How far the crown moves in the wind (pixels at full wind). */
  sway: number;
  /** Pitch of the chop sound (Hz). */
  chop: number;
  /** Chips that fly when chopped. */
  bark: string;
}

export const TREE: Record<TreeKind, TreeInfo> = {
  oak: { wood: "wood", leaves: ["#2f8a3e", "#4fae4a", "#1f6a32"], shed: 0.05, sway: 2, chop: 210, bark: "#8a5a2f" },
  birch: { wood: "birch_wood", leaves: ["#4cb35a", "#7fd06a", "#2f8a3e"], shed: 0.07, sway: 3, chop: 260, bark: "#e8e8e2" },
  bushy: { wood: "wood", leaves: ["#2a7a38", "#43a046", "#1a5a2c"], shed: 0.06, sway: 2, chop: 200, bark: "#7a4e28" },
  pine: { wood: "pine_wood", leaves: ["#1f6a3c", "#2f8a4a"], shed: 0.015, sway: 1, chop: 280, bark: "#5a3c26" },
  snowpine: { wood: "pine_wood", leaves: ["#f4f8fc", "#dfe9f2"], shed: 0.04, sway: 1, chop: 290, bark: "#4a3222" },
  dead: { wood: "dead_wood", leaves: [], shed: 0, sway: 1, chop: 330, bark: "#6e4a32" },
  ancient: { wood: "ancient_wood", leaves: ["#1e5a2e", "#2f7a3a", "#b8d86a"], shed: 0.09, sway: 1, chop: 150, bark: "#5a4030" },
  dark: { wood: "dark_wood", leaves: ["#3a2a5a", "#56407a", "#241a38"], shed: 0.05, sway: 2, chop: 180, bark: "#2e2430" },
  cherry: { wood: "sakura_wood", leaves: ["#f3a6c8", "#ffd0e4", "#d97aa6"], shed: 0.18, sway: 3, chop: 240, bark: "#5a3036" },
  spirit: { wood: "sakura_wood", leaves: ["#ffc2dd", "#fff0f6", "#e88ab4"], shed: 0.25, sway: 3, chop: 250, bark: "#3a2a30" },
  hueco: { wood: "quartz", leaves: [], shed: 0, sway: 0, chop: 520, bark: "#e6e9ef" },
  willow: { wood: "dark_wood", leaves: ["#5a9a3a", "#7ab84a", "#3a7a2a"], shed: 0.08, sway: 4, chop: 200, bark: "#5a4a32" },
  autumn: { wood: "wood", leaves: ["#d8782e", "#e8a040", "#b8401e", "#f0c050"], shed: 0.3, sway: 2, chop: 215, bark: "#6a4428" },
  palm: { wood: "bamboo", leaves: ["#4a9a3a", "#6aba4a"], shed: 0.01, sway: 4, chop: 260, bark: "#a8865a" },
  corrupt: { wood: "dead_wood", leaves: ["#a43cff", "#5a1a7a"], shed: 0.12, sway: 1, chop: 160, bark: "#2a1a34" },
};

/** A small deterministic hash for pixel noise. */
function hash(a: number, b: number, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}
const rgb = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** A pixel buffer: width, height and RGBA bytes, plus where the tree's base (trunk centre, ground) sits in it. */
export interface Pix { w: number; h: number; data: Uint8ClampedArray<ArrayBuffer>; ox: number; oy: number }
const pix = (w: number, h: number, ox: number, oy: number): Pix => ({ w, h, data: new Uint8ClampedArray(w * h * 4), ox, oy });
function put(p: Pix, x: number, y: number, hex: string, a = 255) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
  const [r, g, b] = rgb(hex), i = (y * p.w + x) * 4;
  p.data[i] = r; p.data[i + 1] = g; p.data[i + 2] = b; p.data[i + 3] = a;
}
const filled = (p: Pix, x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && (p.data[(y * p.w + x) * 4 + 3] ?? 0) > 0;
/** A one-pixel dark outline around everything drawn so far. */
function outline(p: Pix, hex: string) {
  const edge: [number, number][] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (filled(p, x, y)) continue;
    if (filled(p, x + 1, y) || filled(p, x - 1, y) || filled(p, x, y + 1) || filled(p, x, y - 1)) edge.push([x, y]);
  }
  for (const [x, y] of edge) put(p, x, y, hex);
}

// ---------- palettes: [outline, dark, mid, light, highlight] ----------
const LEAF: Record<string, string[]> = {
  oak: ["#0c2a16", "#1a5a2a", "#2b7c38", "#3f9c45", "#6cc35a"],
  birch: ["#0e3018", "#21692f", "#33923f", "#4cb35a", "#8ad66c"],
  bushy: ["#0a2614", "#174f26", "#246d33", "#33893d", "#5aae4c"],
  pine: ["#06200f", "#0f4422", "#17602f", "#21793a", "#3a9a4c"],
  ancient: ["#071c10", "#123e22", "#1d5a2e", "#2b7638", "#a8c85c"],
  dark: ["#120a1e", "#2a1d44", "#3c2b5e", "#56407a", "#8a6ab8"],
  cherry: ["#5a1a36", "#c2668f", "#e08ab0", "#f3a6c8", "#ffd8ea"],
  spirit: ["#5a2040", "#d47aa4", "#f0a2c6", "#ffc8df", "#fff4fa"],
  willow: ["#123a14", "#2f6a2a", "#4a8a34", "#6aaa44", "#a8d870"],
  autumn: ["#3a1a08", "#a8401e", "#d8702e", "#e8a040", "#f8d070"],
  palm: ["#0e3014", "#2a6a2a", "#3f8a34", "#5aaa44", "#8ad06a"],
};
const BARK: Record<string, string[]> = { // [outline, dark, mid, light]
  oak: ["#2a1608", "#5a3418", "#8a5a2f", "#b07a44"],
  birch: ["#3a3a40", "#9aa0ac", "#dfe3ea", "#ffffff"],
  bushy: ["#26140a", "#55331a", "#7a4e28", "#a06a38"],
  pine: ["#1e1208", "#3e2816", "#5a3c26", "#7a5636"],
  snowpine: ["#1a1008", "#32200f", "#4a3222", "#6a4a32"],
  dead: ["#24160c", "#4a3020", "#6e4a32", "#93684a"],
  ancient: ["#1a1008", "#3a2818", "#5a4030", "#7f6248"],
  dark: ["#0c080e", "#1e1820", "#2e2430", "#4a3a4e"],
  cherry: ["#24100e", "#3e1e1e", "#5a3036", "#7a4a4e"],
  spirit: ["#140c10", "#2a1c24", "#3a2a30", "#5a4450"],
  hueco: ["#7d8594", "#b9c0cc", "#e6e9ef", "#ffffff"],
  willow: ["#1e160c", "#3a2e1e", "#5a4a32", "#7a6a4a"],
  autumn: ["#24140a", "#4a2c18", "#6a4428", "#8a6038"],
  palm: ["#3a2a14", "#7a5e3a", "#a8865a", "#c8a87a"],
  corrupt: ["#0a0410", "#1e1028", "#2a1a34", "#4a2a5a"],
};

// ---------- the seasons ----------
export type TreeSeason = "spring" | "summer" | "autumn" | "winter";
/** Spring: fresh, light greens. Autumn: each kind turns its own colour. Summer is the usual palette. */
const SEASON_LEAF: Record<"spring" | "autumn", Record<string, string[]>> = {
  spring: {
    oak: ["#0c2a16", "#2a6a2a", "#3f8f3c", "#5fb24e", "#9ade78"], birch: ["#0e3018", "#2f7a34", "#4ca448", "#72c860", "#b4ec8c"],
    bushy: ["#0a2614", "#226026", "#348238", "#4aa448", "#86d06a"], willow: ["#123a14", "#3a7a2a", "#5a9a38", "#80bc4e", "#c0e888"],
    ancient: ["#071c10", "#1a4e26", "#2a6c32", "#3e8a3e", "#b8dc70"],
  },
  autumn: {
    oak: ["#2a1206", "#8a3416", "#c45a22", "#e08a30", "#f4c050"], birch: ["#2a2008", "#a8801e", "#d8b030", "#f0d050", "#fff0a0"],
    bushy: ["#2a0a06", "#7a1a12", "#b0301c", "#d85a2a", "#f09a48"], willow: ["#2a2a08", "#7a7a20", "#a8a030", "#c8c048", "#e8e080"],
    ancient: ["#1e1206", "#6a4a14", "#9a7020", "#c09a38", "#e8d070"], cherry: ["#3a1008", "#a03a1e", "#c85a2a", "#e08040", "#f8b070"],
  },
};
/** Trees that drop their leaves for winter (the rest keep them, under snow). */
const WINTER_BARE = new Set<TreeKind>(["oak", "birch", "bushy", "willow", "autumn", "cherry"]);
/** The colours of leaves falling from a tree in a season (none from a bare winter tree). */
export function leafColors(kind: TreeKind, season: TreeSeason): string[] {
  if (season === "winter" && WINTER_BARE.has(kind)) return [];
  if (season === "autumn" || season === "spring") { const pal = SEASON_LEAF[season][kind]; if (pal) return season === "spring" && (kind === "oak" || kind === "bushy") ? [...pal.slice(2), "#ffd0e4", "#ffffff"] : pal.slice(1); }
  return TREE[kind].leaves;
}
/** Snow lying on every upper edge of a picture: the first pixel under open sky white, often the one below too. */
function snowCap(p: Pix) {
  const tops: [number, number][] = [];
  for (let x = 0; x < p.w; x++) for (let y = 1; y < p.h; y++) if (filled(p, x, y) && !filled(p, x, y - 1)) tops.push([x, y]);
  for (const [x, y] of tops) { put(p, x, y - 1, "#ffffff"); put(p, x, y, hash(x, y, 9) < 0.5 ? "#ffffff" : "#dfe9f2"); }
}

/** The trunk: `h` blocks tall, with bark texture and a flared foot. */
export function paintTrunk(kind: TreeKind, h: number, variant: number): Pix {
  const tall = h * 16, wide = kind === "palm" ? 7 : kind === "ancient" ? 14 : kind === "birch" || kind === "pine" || kind === "snowpine" ? 8 : kind === "hueco" ? 6 : kind === "dead" ? 9 : 10;
  const flare = kind === "ancient" ? 7 : kind === "dead" || kind === "pine" || kind === "snowpine" ? 4 : 3;
  const W = wide + flare * 2 + 4, p = pix(W, tall + 1, Math.floor(W / 2), tall);
  const pal = BARK[kind] ?? BARK["oak"]!, cx = p.ox, r = rng(variant * 977 + h);
  for (let y = 0; y < tall; y++) {
    const fromFoot = tall - y, f = fromFoot < flare * 2 ? Math.round((flare * 2 - fromFoot) / 2) : 0;
    const lean = kind === "dead" || kind === "corrupt" ? Math.round(Math.sin(y / 14 + variant) * 1.5) : kind === "palm" ? Math.round(((tall - y) / tall) ** 2 * (variant % 2 ? 8 : -8)) : 0;
    const half = Math.floor(wide / 2) + f;
    for (let x = -half; x < wide - Math.floor(wide / 2) + f; x++) {
      const u = (x + half) / (half * 2), n = hash(x + variant, Math.floor(y / 3));
      let col = u < 0.22 ? pal[3]! : u > 0.72 ? pal[1]! : pal[2]!;
      if (kind === "birch") { col = u > 0.75 ? pal[1]! : pal[2]!; if (hash(Math.floor(y / 2), variant) < 0.12 && u > 0.2 && u < 0.85) col = "#2a2a30"; }
      else if (kind === "palm") { if (y % 6 === 0) col = pal[1]!; else if (y % 6 === 1) col = pal[3]!; } // ringed palm bark
      else if (n < 0.14) col = pal[1]!; // bark grooves
      else if (n > 0.93 && u < 0.5) col = pal[3]!;
      put(p, cx + x + lean, y, col);
    }
  }
  // a knot or two
  if (kind !== "birch" && kind !== "hueco") for (let i = 0; i < 1 + Math.floor(h / 5); i++) { const ky = 8 + Math.floor(r() * (tall - 20)); put(p, cx, ky, pal[0]!); put(p, cx + 1, ky, pal[1]!); put(p, cx, ky + 1, pal[1]!); }
  // roots
  for (const s of [-1, 1]) for (let i = 0; i < flare + 2; i++) put(p, cx + s * (Math.floor(wide / 2) + flare + i - 1), tall - 1, pal[1]!);
  outline(p, pal[0]!);
  return p;
}

/** The crown (leaves or branches), positioned so its (ox, oy) is the top of the trunk. */
export function paintCrown(kind: TreeKind, h: number, variant: number, season: TreeSeason = "summer"): Pix {
  const r = rng(variant * 7919 + h * 31 + kind.length);
  if (season === "winter") { // bare branches or evergreen leaves, under snow
    if (kind === "pine") return pine("snowpine", h, r);
    if (WINTER_BARE.has(kind)) { const p = bare(kind, h, r); snowCap(p); return p; }
    if (kind !== "snowpine" && kind !== "dead" && kind !== "hueco" && kind !== "corrupt") { const p = paintCrown(kind, h, variant, "summer"); snowCap(p); return p; }
  }
  if (kind === "pine" || kind === "snowpine") return pine(kind, h, r);
  if (kind === "dead" || kind === "hueco" || kind === "corrupt") return bare(kind, h, r);
  if (kind === "palm") return palm(h, variant, r);
  // leafy crowns: overlapping round clumps, lit from the upper left
  // like the reference art: a big crown that hangs well down over the trunk, the bare trunk showing below it
  const size = { oak: 1, birch: 0.9, bushy: 1.25, ancient: 1.45, dark: 1.05, cherry: 1.05, spirit: 1.1, willow: 0.95, autumn: 1.05 }[kind] ?? 1;
  const tall = h * 16, above = Math.round(22 * size), below = Math.round(tall * (kind === "birch" ? 0.62 : 0.55));
  const rx = Math.round((30 + h * 2.2) * size * (kind === "birch" ? 0.82 : 1)), ry = Math.round((above + below) / 2);
  const W = rx * 2 + 16, H = ry * 2 + 16 + (kind === "willow" ? 34 : 0), p = pix(W, H, Math.floor(W / 2), 8 + above);
  const cx = p.ox, cy = 8 + ry;
  const clumps: [number, number, number][] = [];
  const n = Math.round(9 + size * 8 + h * 0.6);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.72;
    clumps.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, (10 + r() * 7) * Math.min(1.5, size)]);
  }
  for (let i = 0; i < 3; i++) clumps.push([cx + (i - 1) * rx * 0.3, cy + (i - 1) * ry * 0.25, Math.min(rx, ry) * 0.7]);
  clumps.sort((a, b) => b[1] - a[1]); // lower clumps first, upper ones overlap them
  const pal = (season === "spring" || season === "autumn" ? SEASON_LEAF[season][kind] : undefined) ?? LEAF[kind] ?? LEAF["oak"]!;
  for (const [x0, y0, rr] of clumps) {
    for (let y = Math.floor(y0 - rr - 2); y <= y0 + rr + 2; y++) for (let x = Math.floor(x0 - rr - 2); x <= x0 + rr + 2; x++) {
      const dx = x - x0, dy = y - y0, d = Math.hypot(dx, dy) / rr;
      if (d > 1 - hash(x, y, variant) * 0.14) continue; // ragged leafy edge
      const light = -(dx * 0.55 + dy * 0.85) / rr + (cy - y) / ry * 0.35 + (hash(x >> 1, y >> 1, variant) - 0.5) * 0.55;
      const k = light > 0.62 ? 4 : light > 0.18 ? 3 : light > -0.32 ? 2 : 1;
      put(p, x, y, pal[k]!);
    }
  }
  // leaf flecks: little 2-pixel highlights and shadows that read as separate leaves
  for (let i = 0; i < W * H * 0.05; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * H);
    if (!filled(p, x, y) || !filled(p, x + 1, y)) continue;
    const up = y < cy;
    put(p, x, y, up ? pal[4]! : pal[1]!); put(p, x + 1, y, up ? pal[3]! : pal[1]!);
  }
  if (season === "spring" && (kind === "oak" || kind === "bushy" || kind === "ancient" || kind === "birch")) for (let i = 0; i < 26; i++) { // blossom
    const x = Math.floor(r() * W), y = Math.floor(r() * H); if (filled(p, x, y)) { put(p, x, y, i % 3 ? "#ffd0e4" : "#ffffff"); if (i % 4 === 0) put(p, x + 1, y, "#f3a6c8"); }
  }
  if (kind === "spirit") for (let i = 0; i < 14; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * H); if (filled(p, x, y)) put(p, x, y, "#ffffff"); }
  if (kind === "willow") for (let x = 2; x < W - 2; x += 2) { // long hanging strands, the willow's own shape
    let y = H - 1; while (y > 0 && !filled(p, x, y)) y--;
    if (y <= 0 || y < cy - 4) continue;
    const len = 10 + Math.floor(r() * 22);
    for (let k = 1; k < len && y + k < H; k++) put(p, x + (k > len * 0.6 && x % 4 === 0 ? 1 : 0), y + k, k % 3 === 0 ? pal[3]! : pal[2]!);
  }
  if (kind === "ancient") for (let i = 0; i < 6; i++) { // hanging moss
    const x = cx - rx + Math.floor(r() * rx * 2);
    let y = H - 1; while (y > 0 && !filled(p, x, y)) y--;
    for (let k = 1; k < 4 + r() * 6; k++) put(p, x, y + k, k % 2 ? "#8fb04a" : "#6a8a38");
  }
  outline(p, pal[0]!);
  return p;
}

function pine(kind: TreeKind, h: number, r: () => number): Pix {
  const tierH = 12, tall = h * 16, tiers = Math.max(4, Math.ceil((tall * 0.72 + 14) / (tierH - 4)));
  const W = 22 + tiers * 6, Hh = 8 + tiers * (tierH - 4) + tierH, p = pix(W, Hh, Math.floor(W / 2), 16);
  const cx = p.ox, pal = LEAF["pine"]!;
  for (let t = 0; t < tiers; t++) { // from the top down, each tier wider
    const y0 = 4 + t * (tierH - 4), half = 5 + t * 3;
    for (let y = 0; y < tierH; y++) {
      const w = Math.round(half * (0.35 + 0.65 * (y / tierH)));
      for (let x = -w; x <= w; x++) {
        const edge = y === tierH - 1 && (x + t) % 3 !== 0; // ragged, drooping hem
        if (edge && Math.abs(x) > w - 2) continue;
        const u = (x + w) / (2 * w + 1), n = hash(x, y0 + y, t);
        let k = u < 0.35 ? 3 : u > 0.7 ? 1 : 2;
        if (y > tierH - 4) k = Math.max(1, k - 1);
        if (n < 0.12) k = Math.max(1, k - 1); else if (n > 0.9 && u < 0.6) k = 4;
        put(p, cx + x, y0 + y, pal[k]!);
      }
    }
  }
  put(p, cx, 2, pal[2]!); put(p, cx, 3, pal[2]!);
  if (kind === "snowpine") { // snow lies on every upper surface: the first green pixel under open sky, and the one below it
    const tops: [number, number][] = [];
    for (let x = 0; x < p.w; x++) for (let y = 1; y < p.h; y++) if (filled(p, x, y) && !filled(p, x, y - 1)) tops.push([x, y]);
    for (const [x, y] of tops) { put(p, x, y, "#ffffff"); if (hash(x, y, 4) < 0.6) put(p, x, y + 1, "#dfe9f2"); }
  }
  if (kind === "snowpine") { put(p, cx, 1, "#ffffff"); put(p, cx, 2, "#ffffff"); }
  outline(p, kind === "snowpine" ? "#28323c" : pal[0]!);
  void r;
  return p;
}

/** Bare branches: the twisted dead tree, or Hueco Mundo's pale quartz trees with crystal tips. */
function bare(kind: TreeKind, h: number, r: () => number): Pix {
  const tall = h * 16, W = 80 + h * 4, H = 40 + Math.round(tall * 0.5), p = pix(W, H, Math.floor(W / 2), 34);
  const pal = BARK[kind]!, hueco = kind === "hueco", corrupt = kind === "corrupt";
  const limb = (x: number, y: number, ang: number, len: number, th: number, depth: number) => {
    let px = x, py = y;
    for (let i = 0; i < len; i++) {
      ang += (r() - 0.5) * (hueco ? 0.05 : 0.35); // dead wood twists, quartz grows straight
      px += Math.cos(ang); py += Math.sin(ang);
      const t = Math.max(1, Math.round(th * (1 - i / len)));
      for (let k = 0; k < t; k++) put(p, px + (Math.abs(Math.sin(ang)) > 0.5 ? k : 0), py + (Math.abs(Math.sin(ang)) > 0.5 ? 0 : k), k === 0 ? pal[3]! : pal[2]!);
      if (depth > 0 && i > len * 0.35 && r() < (hueco ? 0.07 : 0.11)) limb(px, py, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * 0.55, Math.max(1, t - 1), depth - 1);
    }
    if (hueco) { put(p, px, py, "#9fe8ff"); put(p, px + 1, py, "#e6fbff"); put(p, px, py - 1, "#e6fbff"); }
    else if (corrupt) { put(p, px, py, "#c04aff"); put(p, px + 1, py, "#e8b8ff"); put(p, px, py - 1, "#a43cff"); } // the corruption glows at every tip
    else if (r() < 0.6) put(p, px + 1, py - 1, pal[2]!); // a little hooked twig
  };
  const top = p.oy; // the trunk's top; branches grow from its upper half
  limb(p.ox, top + 2, -Math.PI / 2, 30, hueco ? 3 : 4, 1); // the leader
  const n = hueco ? 4 + Math.floor(r() * 2) : 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, y0 = top + Math.floor((i / n) * tall * 0.45);
    limb(p.ox, y0, -Math.PI / 2 + s * (0.6 + r() * 0.7), 16 + r() * (W * 0.3), hueco ? 2 : 3, 2);
  }
  outline(p, pal[0]!);
  return p;
}

/** Leafy trees have a crown; a stump does not. */
export const bareKind = (k: TreeKind) => k === "dead" || k === "hueco" || k === "corrupt";

/** A palm: a fan of long fronds drooping from the top of a ringed, leaning trunk, coconuts under them. */
function palm(h: number, variant: number, r: () => number): Pix {
  const W = 96, H = 54, p = pix(W, H, Math.floor(W / 2) + (variant % 2 ? 8 : -8), 20), pal = LEAF["palm"]!, cx = p.ox, cy = 20;
  for (let f = 0; f < 7; f++) {
    const dir = f < 3 ? -1 : f > 3 ? 1 : 0, len = 26 + r() * 14, lift = 0.5 + r() * 0.5;
    for (let i = 0; i < len; i++) {
      const t = i / len, x = cx + (dir === 0 ? (r() - 0.5) * 2 : dir * i * (0.8 + f % 2 * 0.2)), y = cy - lift * 14 * Math.sin(t * Math.PI * 0.8) + t * t * 22 + (dir === 0 ? -i * 0.4 : 0);
      put(p, x, y, pal[2]!); put(p, x, y + 1, pal[1]!);
      if (i % 2 === 0 && i > 3) { put(p, x, y + 2, pal[3]!); put(p, x + (dir || 1), y + 3, pal[2]!); put(p, x - (dir || 1), y - 1, pal[4]!); } // leaflets
    }
  }
  for (const dx of [-2, 1, 3]) { put(p, cx + dx, cy + 3, "#6a4a22"); put(p, cx + dx + 1, cy + 3, "#8a6a32"); put(p, cx + dx, cy + 4, "#4a3214"); }
  void h;
  outline(p, pal[0]!);
  return p;
}
