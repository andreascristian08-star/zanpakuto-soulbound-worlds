// A Living World chunk with the new biomes (biomes.ts): terrain shaped by region, surface and underground blocks by
// biome and depth, water (sea, rivers, lakes, waterfalls), decorations, trees by biome, and each biome's own places
// (town streets and houses, abandoned villages, cemeteries and shrines, piers and huts, bridges, corrupted spires).
// Made from the seed alone, so every player sees the same land; only chunks the world had not seen yet are made
// this way (Game.newBiomes), so nothing already explored or built on ever changes.
import * as K from "./blocks";
import { SEA, biomeAt, shapeAt, type LBiome } from "./biomes";
import { CW, T, chunkStart, noise1, noise2, outerBiome, type Chunk } from "./chunks";

const E = { ROOFTILE: 35, SHOJI: 36, GLASS: 26, BENCH: 24, BED: 43, BOOKSHELF: 45, PAPERLAMP: 46, FENCE: 39, SHRINE: 10, CAMPFIRE: 44, CHESTBOX: 53, PLANK: 9, BRICK: 23, LANTERN: 22 } as const;
function hash(seed: number, a: number, b = 0) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(a, 0xc2b2ae35) ^ Math.imul(b, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
const SOLIDISH = new Set<number>([T.DIRT, T.GRASS, T.STONE, T.SHARD, T.CRYSTAL, T.SEKKI, T.PLANK, T.SAND, T.SANDSTONE, T.SNOW, T.ICE, T.DARK, T.BRICK, T.MOON, T.DOOR, E.ROOFTILE, E.SHOJI, E.GLASS,
  ...K.BLOCKS.filter((b) => b.solid !== false).map((b) => b.id)]);

export interface BiomeOpts {
  /** 0..1: how fully the new land applies at x (0 next to land made the old way, 1 well away from it). */ fade: (x: number) => number;
  /** The deep sea: the coast drops away into open water up to ~40 blocks deep, with wrecks and oysters on the floor.
   *  Off for chunks a world had explored before the deep sea came, so their coast stays as it was. */ deep?: boolean;
}

export function makeLivingChunk(seed: number, ci: number, ww: number, wh: number, edgeTop: (side: -1 | 1) => number, o: BiomeOpts): Chunk {
  const x0 = chunkStart(ci, ww), tiles = new Uint8Array(CW * wh), walls = new Uint8Array(CW * wh), top = new Int16Array(CW), s = seed;
  const idx = (x: number, y: number) => y * CW + (x - x0);
  const inside = (x: number, y: number) => x >= x0 && x < x0 + CW && y >= 0 && y < wh - 4;
  const put = (x: number, y: number, t: number) => { if (inside(x, y)) tiles[idx(x, y)] = t; };
  const get = (x: number, y: number) => (x >= x0 && x < x0 + CW && y >= 0 && y < wh ? tiles[idx(x, y)] ?? 0 : -1);
  const wall = (x: number, y: number, w: number) => { if (inside(x, y)) walls[idx(x, y)] = w; };
  const surfs: number[] = [], kinds: LBiome[] = [], fades: number[] = [];
  /** A wrecked ship resting on the sea floor (row fy, the deepest floor under it): a broken hull of waterlogged
   *  planks, a snapped mast, a hole in its side three blocks high to swim through, and one or two chests inside. */
  const wreck = (lx: number, L: number, fy: number) => {
    const x = x0 + lx, R = (k: number) => hash(s + 165, x + k, ci), H = 6, hb = fy - 1, deck = hb - H + 1;
    for (let k = -1; k <= L; k++) {
      for (let yy = deck - 2; yy <= hb; yy++) put(x + k, yy, K.WATER); // room for the hull: the sea floor dug away under it
      for (let yy = fy; yy < fy + 3; yy++) if (get(x + k, yy) === K.WATER || get(x + k, yy) === T.AIR) put(x + k, yy, T.SAND); // and sand to rest on
    }
    const hole = Math.floor(L / 2) - 1; // the way in: a gap in the deck three blocks wide
    for (let k = 0; k < L; k++) {
      const end = Math.min(k, L - 1 - k);
      put(x + k, hb - Math.max(0, 2 - end), K.WRECK_WOOD); // the bottom boards, rising at bow and stern
      if (end <= 1) for (let yy = deck - (end === 0 ? 2 : 0); yy <= hb - Math.max(0, 2 - end) - 1; yy++) put(x + k, yy, K.WRECK_WOOD); // bow and stern
      else if ((k < hole || k >= hole + 3) && R(k + 10) > 0.22) put(x + k, deck, K.WRECK_WOOD); // the deck, rotted through in places
    }
    const mast = 4 + Math.floor(R(3) * 3), mh = 4 + Math.floor(R(4) * 6);
    for (let yy = deck - 1; yy >= deck - mh && yy > SEA + 1; yy--) put(x + mast, yy, K.WRECK_WOOD); // the snapped mast
    put(x + 3, hb - 1, T.CHEST); if (R(5) < 0.6) put(x + L - 4, hb - 1, T.CHEST);
    put(x + 5, hb - 1, K.BONES); if (R(6) < 0.5) put(x + L - 6, hb - 1, K.CORAL);
  };

  // ---------- terrain ----------
  for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, f = o.fade(x), sh = shapeAt(s, x), ob = outerBiome(seed, "living", x, ww), oldRough = ob === "desert" ? 0.55 : ob === "snow" ? 1.35 : 1;
    const n1 = noise1(s + 1, x / 40) * 26 - 13, n2 = noise1(s + 2, x / 12) * 8 - 4, n3 = noise1(s + 3, x / 4) * 2;
    const old = 66 + n1 * oldRough + n2 + n3;
    let nu = 66 + n1 * sh.rough + n2 * Math.max(0.15, Math.min(1.4, sh.rough)) + n3 * Math.min(1, sh.rough) + sh.off;
    if (sh.b === "mountain" || sh.b === "snow") nu -= Math.abs(noise1(s + 40, x / 22) - 0.5) * 2 * (sh.b === "mountain" ? 22 : 10); // peaks and saddles
    nu = nu * (1 - sh.flat * 0.92) + (66 + sh.off) * sh.flat * 0.92; // towns sit on level ground
    if (o.deep && sh.b === "coast") { // past the beach the sea floor falls away into a deep basin
      const e = Math.min(x - sh.x0, sh.x1 - 1 - x), k = smooth(Math.max(0, Math.min(1, (e - 22) / 44)));
      nu += k * (30 + noise1(s + 160, x / 30) * 8) - k * Math.abs(n2) * 0.5;
    }
    let surf = old * (1 - f) + nu * f;
    const d = x < 0 ? -x : x - ww + 1;
    if (d < 40) { const e = edgeTop(x < 0 ? -1 : 1), k = smooth(d / 40); surf = e * (1 - k) + surf * k; }
    const sy = Math.max(20, Math.round(surf));
    surfs.push(sy); kinds.push(f > 0.35 ? sh.b : ob === "desert" ? "desert" : ob === "snow" ? "snow" : "forest"); fades.push(f);
  }
  for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, sy = surfs[lx]!, b = kinds[lx]!, dirtD = 7 + Math.floor(noise1(s + 4, x / 12) * 5), deep = wh - 78 + Math.floor(noise1(s + 5, x / 12) * 12);
    const peak = (b === "mountain" && sy < 40) || b === "snow";
    for (let y = 0; y < wh; y++) {
      let t: number = T.AIR;
      const depth = y - sy;
      if (depth === 0) t = surfaceOf(b, x, sy, s);
      else if (depth > 0 && depth < dirtD) t = subsoilOf(b, depth, x, y, s, peak);
      else if (depth >= dirtD) t = y > deep ? (noise2(s + 31, x / 9, y / 3) > 0.6 ? K.SLATE : T.DARK) : stoneOf(b, depth, x, y, s);
      if (y >= wh - 4 || (y > wh - 30 && hash(s + 7, x, y) < (y - (wh - 30)) / 40)) t = T.SEKKI;
      // caves: the same winding tunnels and caverns as the old land, continuous across chunks
      if (t !== T.SEKKI && depth > 12 && y < wh - 6) {
        const tunnel = Math.abs(noise2(s + 8, x / 26, y / 13) - 0.5) < 0.032 + (depth > 60 ? 0.012 : 0);
        const cavern = depth > 40 && noise2(s + 9, x / 14, y / 9) > 0.74;
        if (tunnel || cavern) t = T.AIR;
      }
      if (t === T.STONE || t === K.SLATE || t === K.LIMESTONE || t === T.SANDSTONE) { if (noise2(s + 10, x / 2.2, y / 2.2) > 0.86 && depth > 8) t = T.SHARD; }
      if ((t === T.STONE || t === T.DARK || t === K.SLATE) && depth > 70 && noise2(s + 11, x / 2, y / 2) > 0.88) t = T.CRYSTAL;
      if ((t === T.STONE || t === K.SLATE) && depth > 20 && noise2(s + 33, x / 2.5, y / 2.5) > 0.9) t = K.MINERAL;
      if (t === T.DARK && depth > 90 && noise2(s + 34, x / 3, y / 3) > 0.9) t = K.REISHI_CRYSTAL;
      if (t === T.DARK && depth > 70 && noise2(s + 35, x / 4, y / 4) > 0.92) t = K.CONDENSED_STONE;
      if ((t === T.STONE || t === K.LIMESTONE) && depth > 25 && depth < 70 && hash(s + 36, x, y) < 0.004) t = K.FOSSIL;
      if (b === "corruption" && depth > 6 && t !== T.AIR && t !== T.SEKKI && noise2(s + 37, x / 6, y / 6) > 0.72) t = noise2(s + 38, x / 2, y / 2) > 0.7 ? K.CORRUPT_REISHI : K.CORRUPT_STONE;
      tiles[y * CW + lx] = t;
      if (y > sy + 1) walls[y * CW + lx] = depth < dirtD ? (b === "desert" || b === "coast" ? 4 : 1) : y > deep ? 5 : b === "desert" && depth < dirtD + 14 ? 4 : 2;
    }
  }
  // ---------- water: the sea, rivers, lakes ----------
  for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, b = kinds[lx]!, sy = surfs[lx]!;
    if (b === "coast" && sy > SEA && fades[lx]! > 0.5) { for (let y = SEA; y < sy; y++) put(x, y, K.WATER); put(x, sy, hash(s + 50, x) < 0.3 ? K.GRAVEL : T.SAND); if (sy - SEA > 3 && hash(s + 51, x) < 0.15) put(x, sy - 1, K.CORAL); }
    if (b === "river" || b === "bamboo") {
      const r = shapeAt(s, x), mid = Math.round((r.x0 + r.x1) / 2) + Math.round((hash(s + 52, r.k) - 0.5) * 30), half = b === "river" ? 7 : 2;
      const dx = Math.abs(x - mid);
      if (dx < half) { const dd = Math.max(1, Math.round((1 - (dx / half) ** 2) * (b === "river" ? 5 : 2))); for (let y = sy; y < sy + dd; y++) put(x, y, K.WATER); put(x, sy + dd, K.MUD); }
      else if (b === "river" && dx < half + 3) put(x, sy, K.MUD);
    }
    if ((b === "plains" || b === "forest") && fades[lx]! > 0.8) { // a lake in some regions
      const r = shapeAt(s, x);
      if (hash(s + 53, r.k) < 0.3) { const mid = Math.round((r.x0 + r.x1) / 2), dx = Math.abs(x - mid); if (dx < 10) { const dd = Math.max(1, Math.round((1 - (dx / 10) ** 2) * 4)); for (let y = sy; y < sy + dd; y++) put(x, y, K.WATER); put(x, sy + dd, K.MUD); } }
    }
  }
  // ---------- the deep sea floor: oysters, and now and then the wreck of a ship with its chests ----------
  if (o.deep) {
    for (let lx = 0; lx < CW; lx++) { const x = x0 + lx, sy = surfs[lx]!; if (kinds[lx] === "coast" && sy - SEA > 10 && get(x, sy - 1) === K.WATER && hash(s + 161, x) < 0.06) put(x, sy - 1, K.OYSTER); }
    if (hash(s + 162, ci) < 0.5) {
      const L = 18 + Math.floor(hash(s + 163, ci) * 6), a = 4 + Math.floor(hash(s + 164, ci) * (CW - L - 8));
      let fy = 0, lo = 999, ok = true;
      for (let k = a - 1; k <= a + L; k++) { if (kinds[k] !== "coast" || (surfs[k] ?? 0) - SEA < 16) ok = false; fy = Math.max(fy, surfs[k] ?? 0); lo = Math.min(lo, surfs[k] ?? 0); }
      if (ok && fy - lo <= 6) wreck(a, L, fy);
    }
  }
  // waterfalls: water pouring off a mountain cliff into a pool
  for (let lx = 1; lx < CW - 3; lx++) {
    const b = kinds[lx]!, a = surfs[lx]!, c = surfs[lx + 1]!;
    if ((b !== "mountain" && b !== "river") || c - a < 5 || hash(s + 54, x0 + lx) > 0.35) continue;
    for (let y = a; y < c; y++) if (get(x0 + lx + 1, y) === T.AIR) put(x0 + lx + 1, y, K.WATER);
    for (let k = 1; k <= 3; k++) { const yy = surfs[lx + k] ?? c; if (get(x0 + lx + k, yy) !== -1) { put(x0 + lx + k, yy, K.WATER); put(x0 + lx + k, yy + 1, K.MOSS_STONE); } }
  }
  // ---------- caves get their own life: hanging roots and vines, mushrooms, crystals deep down ----------
  for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, sy = surfs[lx]!;
    for (let y = sy + 10; y < wh - 6; y++) {
      if (get(x, y) !== T.AIR) continue;
      const above = get(x, y - 1), below = get(x, y + 1), h = hash(s + 60, x, y);
      if (SOLIDISH.has(above) && h < 0.12) put(x, y, y - sy < 40 ? K.ROOTS : K.VINE);
      else if (SOLIDISH.has(below) && h > 0.93) put(x, y, y - sy > 80 ? K.CRYSTAL_SPIKES : K.MUSHROOM);
      else if (SOLIDISH.has(below) && h > 0.9 && y - sy > 30) put(x, y, K.BONES);
    }
  }
  // ---------- places ----------
  const u = hash(s + 21, ci), main = kinds[CW >> 1]!, flat = (a: number, w: number) => { let lo = 0, hi = 999; for (let k = a; k < a + w; k++) { lo = Math.max(lo, surfs[k] ?? 0); hi = Math.min(hi, surfs[k] ?? 0); } return lo - hi <= 3 ? lo : -1; };
  const clearAbove = (lx: number, w: number, fy: number, hgt: number) => { for (let xx = 0; xx < w; xx++) for (let yy = fy - hgt; yy < fy; yy++) put(x0 + lx + xx, yy, T.AIR); };
  const ground = (lx: number, w: number, fy: number, t: number) => { for (let xx = 0; xx < w; xx++) { put(x0 + lx + xx, fy, t); for (let yy = fy + 1; yy < fy + 6; yy++) if (get(x0 + lx + xx, yy) === T.AIR || get(x0 + lx + xx, yy) === K.WATER) put(x0 + lx + xx, yy, T.DIRT); } };
  /** A house: walls, windows, a door each side, a tiled roof, furniture; a few hide a cellar. Broken when abandoned. */
  const house = (lx: number, w: number, style: "town" | "shop" | "ruin" | "hut") => {
    const fy = flat(lx, w); if (fy < 0) return false;
    const x = x0 + lx, hgt = 6, ruin = style === "ruin", R = (k: number) => hash(s + 70, x + k, ci);
    clearAbove(lx, w, fy, hgt + 5); ground(lx, w, fy, style === "hut" ? E.PLANK : K.WOOD_PANEL);
    for (let yy = fy - hgt + 1; yy < fy; yy++) for (let xx = 1; xx < w - 1; xx++) wall(x + xx, yy, style === "shop" ? 3 : 3);
    for (let yy = fy - hgt; yy < fy; yy++) {
      for (const xx of [0, w - 1]) { if (ruin && R(yy * 3 + xx) < 0.3) continue; put(x + xx, yy, yy >= fy - 2 ? T.DOOR : style === "hut" ? E.PLANK : K.WOOD_PANEL); }
    }
    for (let xx = 0; xx < w; xx++) { if (ruin && R(xx + 40) < 0.4) continue; put(x + xx, fy - hgt, style === "hut" ? E.PLANK : K.WOOD_PANEL); }
    for (let i = 0; i < Math.ceil(w / 4) + 1; i++) for (let xx = i * 2 - 1; xx <= w - i * 2; xx++) { if (ruin && R(i * 17 + xx) < 0.35) continue; put(x + xx, fy - hgt - 1 - i, style === "hut" ? E.PLANK : E.ROOFTILE); }
    if (!ruin) for (let xx = 2; xx < w - 2; xx += 3) put(x + xx, fy - hgt + 2, K.WINDOW);
    if (style === "shop") { put(x + 2, fy - hgt - 1, K.SIGNPOST); put(x + Math.floor(w / 2), fy - 1, E.BENCH); put(x + w - 3, fy - 1, E.BOOKSHELF); }
    else if (style === "town") { put(x + 2, fy - 1, E.BED); put(x + w - 3, fy - 1, E.BOOKSHELF); put(x + Math.floor(w / 2), fy - 4, E.PAPERLAMP); }
    else if (ruin) { put(x + 2, fy - 1, K.DEAD_BRANCH); if (R(99) < 0.5) put(x + w - 3, fy - 1, T.CHEST); put(x + 3, fy - 1, K.TALLGRASS); if (R(98) < 0.6) put(x + w - 2, fy - 1, K.REMNANT); }
    else put(x + Math.floor(w / 2), fy - 1, T.CHEST);
    if ((style === "town" || ruin) && R(7) < 0.35) { // a hidden cellar under a floorboard
      const cx = x + Math.floor(w / 2) - 1; put(cx, fy, T.PLATFORM);
      for (let yy = fy + 1; yy < fy + 7; yy++) for (let xx = -2; xx < 4; xx++) { put(cx + xx, yy, xx === -2 || xx === 3 || yy === fy + 6 ? K.MASONRY : T.AIR); if (xx > -2 && xx < 3 && yy < fy + 6) wall(cx + xx, yy, 2); }
      for (let yy = fy + 1; yy < fy + 6; yy++) put(cx, yy, T.PLATFORM);
      put(cx + 2, fy + 5, T.CHEST); put(cx - 1, fy + 3, T.TORCH);
    }
    return true;
  };
  const streetlamp = (x: number, fy: number) => { for (let k = 1; k <= 4; k++) put(x, fy - k, K.POLE); put(x, fy - 5, K.STREETLAMP); };
  const shrine = (lx: number) => {
    const fy = flat(lx, 9); if (fy < 0) return;
    const x = x0 + lx; clearAbove(lx, 9, fy, 8); ground(lx, 9, fy, K.PAVING);
    put(x + 1, fy - 1, K.STONE_LANTERN); put(x + 7, fy - 1, K.STONE_LANTERN); put(x + 4, fy - 1, E.SHRINE); put(x + 5, fy - 1, K.REMNANT);
    for (let k = 1; k <= 5; k++) { put(x + 2, fy - k, K.TORII); put(x + 6, fy - k, K.TORII); } for (let xx = 1; xx <= 7; xx++) put(x + xx, fy - 6, K.TORII);
  };
  const tree = (x: number, y: number, h: number, leaf: number) => {
    const pt = (xx: number, yy: number, t: number) => { if (get(xx, yy) === T.AIR) put(xx, yy, t); };
    for (let i = 1; i <= h; i++) pt(x, y - i, T.LOG);
    if (leaf === T.PINE) { for (let i = 2; i <= h + 2; i++) { const w = Math.min(3, Math.floor((h + 3 - i) / 2)); for (let xx = -w; xx <= w; xx++) if (xx !== 0 || i > h) pt(x + xx, y - i, T.PINE); } }
    else for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= 6) pt(x + xx, y - h + yy, leaf);
  };
  if (main === "town") { // streets: road on level ground, lots of houses, shops and little parks, lamps and poles
    for (let lx = 0; lx < CW; lx++) { const sy = surfs[lx]!; if (get(x0 + lx, sy) !== K.WATER) put(x0 + lx, sy, lx % 14 < 2 ? K.PAVING : K.ASPHALT); }
    let lx = 2 + Math.floor(hash(s + 80, ci) * 4);
    while (lx < CW - 10) {
      const w = 9 + Math.floor(hash(s + 81, ci, lx) * 5), kind = hash(s + 82, ci, lx);
      if (kind < 0.55) house(lx, w, "town"); else if (kind < 0.78) house(lx, w, "shop");
      else { const fy = flat(lx, w); if (fy > 0) { ground(lx, w, fy, K.FLOWER_GRASS); tree(x0 + lx + 3, fy, 5 + Math.floor(hash(s + 83, lx) * 3), hash(s + 84, lx) < 0.5 ? T.SAKURA : T.LEAF); put(x0 + lx + w - 3, fy - 1, E.BENCH); } }
      const gap = lx + w + 1; if (gap < CW) { const fy = surfs[gap] ?? 66; if (hash(s + 85, ci, gap) < 0.6) streetlamp(x0 + gap, fy); else { for (let k = 1; k <= 6; k++) put(x0 + gap, fy - k, K.POLE); put(x0 + gap + 1 < x0 + CW ? x0 + gap + 1 : x0 + gap, fy - 1, K.MAILBOX); } }
      lx += w + 3;
    }
    for (let k = 0; k < 3; k++) { const fx = 1 + Math.floor(hash(s + 86, ci, k) * (CW - 2)), fy = surfs[fx]!; if (get(x0 + fx, fy - 1) === T.AIR) put(x0 + fx, fy - 1, E.FENCE); }
  } else if (main === "village" && u < 0.85) { // an abandoned settlement: broken houses, a dry well, an old shrine, a way down
    let lx = 3; while (lx < CW - 12) { const w = 8 + Math.floor(hash(s + 90, ci, lx) * 4); if (hash(s + 91, ci, lx) < 0.7) house(lx, w, "ruin"); lx += w + 4 + Math.floor(hash(s + 92, ci, lx) * 6); }
    const wx = 10 + Math.floor(hash(s + 93, ci) * 40), fy = surfs[wx]!;
    for (let yy = fy; yy < fy + 8; yy++) { put(x0 + wx - 1, yy, K.MOSS_STONE); put(x0 + wx + 2, yy, K.MOSS_STONE); put(x0 + wx, yy, yy > fy + 5 ? K.WATER : T.AIR); put(x0 + wx + 1, yy, yy > fy + 5 ? K.WATER : T.AIR); }
    put(x0 + wx - 1, fy - 1, K.MOSS_STONE); put(x0 + wx + 2, fy - 1, K.MOSS_STONE);
    for (let k = 0; k < 8; k++) { const fx = Math.floor(hash(s + 94, ci, k) * CW), y = surfs[fx]!; if (get(x0 + fx, y - 1) === T.AIR) put(x0 + fx, y - 1, k % 3 ? E.FENCE : K.DEAD_BRANCH); }
    if (hash(s + 95, ci) < 0.5) shrine(30 + Math.floor(hash(s + 96, ci) * 20));
  } else if (main === "cemetery" && u < 0.9) { // rows of graves among dark trees, lanterns, a gate and a shrine
    const gx = 4 + Math.floor(hash(s + 100, ci) * 6); shrine(gx);
    for (let lx = gx + 12; lx < CW - 2; lx += 3) { const fy = surfs[lx]!; if (get(x0 + lx, fy - 1) !== T.AIR) continue; put(x0 + lx, fy, K.MOSS_GRASS); put(x0 + lx, fy - 1, hash(s + 101, lx) < 0.8 ? K.GRAVESTONE : K.STONE_LANTERN); }
  } else if (main === "coast" && u < 0.7) { // a fishing hut on the sand and a pier out over the water
    let shore = -1; for (let lx = 0; lx < CW - 1; lx++) if (get(x0 + lx, SEA) !== K.WATER && get(x0 + lx + 1, SEA) === K.WATER) shore = lx;
    if (shore > 12) { house(shore - 11, 8, "hut"); put(x0 + shore - 1, SEA - 2, K.REMNANT); for (let xx = shore - 2; xx < Math.min(CW, shore + 14); xx++) { put(x0 + xx, SEA - 1, E.PLANK); if ((xx - shore) % 4 === 0) for (let yy = SEA; yy < (surfs[xx] ?? SEA + 5); yy++) put(x0 + xx, yy, K.POLE); } put(x0 + shore + 10, SEA - 2, E.LANTERN); }
  } else if ((main === "forest" || main === "bamboo") && u < 0.25) shrine(20 + Math.floor(hash(s + 110, ci) * 25)); // a hidden shrine in the trees
  else if (main === "forest" && u < 0.4) { // an empty camp: a dead fire, a chest left behind
    const lx = 15 + Math.floor(hash(s + 111, ci) * 30), fy = flat(lx, 6);
    if (fy > 0) { clearAbove(lx, 6, fy, 4); put(x0 + lx + 2, fy - 1, E.CAMPFIRE); put(x0 + lx + 4, fy - 1, T.CHEST); put(x0 + lx, fy - 1, K.DEAD_BRANCH); put(x0 + lx + 5, fy - 1, K.REMNANT); }
  } else if (main === "mountain" && u < 0.4) { // a shrine on the highest ground, a cave with treasure below
    let best = 4; for (let lx = 4; lx < CW - 12; lx++) if ((surfs[lx] ?? 99) < (surfs[best] ?? 99)) best = lx;
    shrine(Math.min(CW - 10, best));
    const cx = x0 + 20 + Math.floor(hash(s + 112, ci) * 20), cy = (surfs[cx - x0] ?? 66) + 14;
    for (let yy = cy - 2; yy <= cy + 1; yy++) for (let xx = cx - 4; xx <= cx + 4; xx++) put(xx, yy, T.AIR);
    put(cx, cy + 2, K.SLATE); put(cx, cy + 1, T.CHEST); put(cx - 3, cy - 2, K.CRYSTAL_SPIKES);
  } else if (main === "river" && u < 0.5) { // a natural stone bridge over the water
    const r = shapeAt(s, x0 + 32), mid = Math.round((r.x0 + r.x1) / 2) + Math.round((hash(s + 52, r.k) - 0.5) * 30);
    if (mid > x0 + 8 && mid < x0 + CW - 8) { const by = Math.min(surfs[mid - x0 - 8] ?? 66, surfs[mid - x0 + 8] ?? 66) - 1; for (let xx = -8; xx <= 8; xx++) { put(mid + xx, by, K.MOSS_STONE); if (Math.abs(xx) > 5) put(mid + xx, by + 1, K.MOSS_STONE); } }
  } else if (main === "corruption") { // spires of twisted stone, violet crystal
    for (let k = 0; k < 4; k++) { const lx = 4 + Math.floor(hash(s + 120, ci, k) * (CW - 8)), fy = surfs[lx]!, h = 4 + Math.floor(hash(s + 121, ci, k) * 8); for (let yy = 1; yy <= h; yy++) put(x0 + lx + (yy > h / 2 && k % 2 ? 1 : 0), fy - yy, yy === h ? K.CORRUPT_REISHI : K.CORRUPT_STONE); }
    const rx = 6 + Math.floor(hash(s + 122, ci) * (CW - 12)); if (get(x0 + rx, surfs[rx]! - 1) === T.AIR) put(x0 + rx, surfs[rx]! - 1, K.REMNANT);
  } else if (main === "plains" && u < 0.12) house(20, 9, "ruin");
  if (main === "town" && u < 0.5) { const lx = 4 + Math.floor(hash(s + 123, ci) * 50), fy = surfs[lx]!; if (get(x0 + lx, fy - 1) === T.AIR) put(x0 + lx, fy - 1, K.REMNANT); } // something on a street corner
  if ((main === "river" || main === "bamboo" || main === "mountain" || main === "forest" || main === "plains") && hash(s + 124, ci) < 0.25) { const lx = 6 + Math.floor(hash(s + 125, ci) * 50), fy = surfs[lx]!; if (get(x0 + lx, fy - 1) === T.AIR && get(x0 + lx, fy) !== K.WATER) put(x0 + lx, fy - 1, K.REMNANT); }
  // ---------- trees and plants by biome ----------
  for (let lx = 3; lx < CW - 3; lx++) {
    const x = x0 + lx, y = surfs[lx]!, b = kinds[lx]!, g = get(x, y);
    if (!SOLIDISH.has(g) || get(x, y - 1) !== T.AIR || g === K.ASPHALT || g === K.PAVING || g === E.PLANK || g === K.WOOD_PANEL) continue;
    const dens = { forest: 0.34, plains: 0.07, town: 0, mountain: 0.14, bamboo: 0, coast: 0.08, village: 0.08, cemetery: 0.14, corruption: 0.1, river: 0.12, snow: 0.18, desert: 0.06 }[b];
    const h = hash(s + 17, x);
    if (h < dens) {
      let near = false; for (let k = 1; k <= (b === "forest" ? 3 : 5); k++) if (hash(s + 17, x - k) < dens) near = true;
      if (!near) {
        const th = 5 + Math.floor(hash(s + 18, x) * (b === "forest" ? 9 : 7));
        if (b === "desert") { for (let i = 1; i <= 4; i++) put(x, y - i, T.QUARTZ); }
        else if (b === "mountain" || b === "snow") tree(x, y, th, T.PINE);
        else tree(x, y, th, b === "town" || (b === "plains" && hash(s + 19, x) < 0.35) ? T.SAKURA : T.LEAF);
        continue;
      }
    }
    // undergrowth and ground cover
    const q = hash(s + 130, x);
    const deco: number | null =
      b === "forest" ? (q < 0.18 ? K.FERN : q < 0.3 ? K.TALLGRASS : q < 0.36 ? K.MUSHROOM : q < 0.42 ? K.BUSH : q < 0.46 ? K.DEAD_BRANCH : q < 0.52 ? K.FALLEN_LEAVES : null)
      : b === "plains" ? (q < 0.3 ? K.FLOWERS : q < 0.55 ? K.TALLGRASS : q < 0.58 ? K.BUSH : null)
      : b === "river" ? (q < 0.25 ? K.REEDS : q < 0.35 ? K.FLOWERS : q < 0.45 ? K.TALLGRASS : null)
      : b === "village" ? (q < 0.25 ? K.TALLGRASS : q < 0.3 ? K.DEAD_BRANCH : q < 0.33 ? K.BONES : null)
      : b === "cemetery" ? (q < 0.15 ? K.TALLGRASS : q < 0.2 ? K.DEAD_BRANCH : q < 0.24 ? K.FALLEN_LEAVES : null)
      : b === "corruption" ? (q < 0.12 ? K.CRYSTAL_SPIKES : q < 0.18 ? K.BONES : null)
      : b === "coast" ? (q < 0.08 ? K.REEDS : null)
      : b === "mountain" ? (q < 0.06 ? K.DEAD_BRANCH : q < 0.12 ? K.TALLGRASS : null)
      : null;
    if (deco !== null) put(x, y - 1, deco);
    if (b === "bamboo" && q < 0.45) { // bamboo: a tall cane with leaves at the top
      const hh = 7 + Math.floor(hash(s + 131, x) * 7);
      for (let i = 1; i <= hh; i++) put(x, y - i, K.BAMBOO);
      put(x, y - hh - 1, K.BAMBOO_LEAF); if (get(x - 1, y - hh) === T.AIR) put(x - 1, y - hh, K.BAMBOO_LEAF); if (get(x + 1, y - hh + 1) === T.AIR) put(x + 1, y - hh + 1, K.BAMBOO_LEAF);
    }
  }
  if (hash(s + 28, ci) < 0.35) { // a heart crystal in a pocket underground, as in the old land
    const lx = 8 + Math.floor(hash(s + 29, ci) * (CW - 16)), y = (surfs[lx] ?? 66) + 30 + Math.floor(hash(s + 30, ci) * 80);
    for (let yy = -2; yy <= 1; yy++) for (let xx = -2; xx <= 2; xx++) put(x0 + lx + xx, y + yy, T.AIR);
    put(x0 + lx, y + 2, T.STONE); put(x0 + lx, y + 1, T.HEART);
  }
  // a cave mouth now and then (rarer than in the old land)
  for (let lx = 6; lx < CW - 6; lx++) {
    const x = x0 + lx;
    if (Math.floor(x / 200) * 200 + Math.floor(hash(s + 13, Math.floor(x / 200)) * 200) !== x || hash(s + 14, x) > 0.6 || main === "town") continue;
    let y = surfs[lx] ?? 66, a = Math.PI / 2 + (hash(s + 15, x) - 0.5) * 0.6, cx = x;
    for (let k = 0; k < 60; k++) { for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) put(Math.round(cx) + xx, Math.round(y) + yy, T.AIR); cx += Math.cos(a); y += Math.sin(a); a += (hash(s + 16, x, k) - 0.5) * 0.4; }
  }
  for (let lx = 0; lx < CW; lx++) { let y = 0; while (y < wh && !SOLIDISH.has(tiles[y * CW + lx] ?? 0)) y++; top[lx] = y; }
  return { ci, x0, tiles, walls, orig: tiles.slice(), top, used: 0 };
}

function surfaceOf(b: LBiome, x: number, sy: number, s: number): number {
  const q = hash(s + 140, x);
  switch (b) {
    case "forest": return q < 0.7 ? K.FOREST_GRASS : K.DARK_GRASS;
    case "plains": return q < 0.55 ? K.FLOWER_GRASS : T.GRASS;
    case "town": return T.GRASS;
    case "mountain": return sy < 34 ? T.SNOW : q < 0.45 ? K.SLATE : q < 0.75 ? K.DRY_GRASS : T.STONE;
    case "bamboo": return K.MOSS_GRASS;
    case "coast": return T.SAND;
    case "village": return q < 0.6 ? K.DRY_GRASS : T.GRASS;
    case "cemetery": return q < 0.6 ? K.DARK_GRASS : K.MOSS_GRASS;
    case "corruption": return K.CORRUPT_GRASS;
    case "river": return q < 0.2 ? K.MOSS_GRASS : T.GRASS;
    case "snow": return T.SNOW;
    case "desert": return T.SAND;
  }
}
function subsoilOf(b: LBiome, depth: number, x: number, y: number, s: number, peak: boolean): number {
  if (b === "desert" || b === "coast") return depth < 4 ? T.SAND : noise2(s + 141, x / 4, y / 4) > 0.6 ? K.GRAVEL : T.SAND;
  if (b === "snow" || peak) return depth < 3 ? T.SNOW : K.FROZEN_DIRT;
  if (b === "mountain") return noise2(s + 142, x / 5, y / 3) > 0.45 ? K.SLATE : K.PEBBLES;
  if (b === "forest" || b === "bamboo") return depth < 3 ? K.RICH_SOIL : T.DIRT;
  if (b === "corruption") return K.DARK_SOIL;
  if (b === "river") return noise2(s + 143, x / 4, y / 4) > 0.55 ? K.GRAVEL : T.DIRT;
  return noise2(s + 144, x / 5, y / 5) > 0.75 ? K.PEBBLES : T.DIRT;
}
/** Stone by depth: limestone near the top, ordinary stone, mossy stone near the caves, slate bands below. */
function stoneOf(b: LBiome, depth: number, x: number, y: number, s: number): number {
  if (b === "desert" && depth < 20) return T.SANDSTONE;
  if (depth < 26 && noise2(s + 145, x / 8, y / 5) > 0.55) return K.LIMESTONE;
  if (depth > 45 && noise2(s + 146, x / 14, y / 3) > 0.6) return K.SLATE;
  if (depth > 15 && noise2(s + 147, x / 6, y / 6) > 0.78) return K.MOSS_STONE;
  if (noise2(s + 148, x / 7, y / 7) > 0.86) return K.CRACKED_STONE;
  if (b === "mountain" && noise2(s + 149, x / 5, y / 8) > 0.5) return K.SLATE;
  return T.STONE;
}
export { biomeAt };
