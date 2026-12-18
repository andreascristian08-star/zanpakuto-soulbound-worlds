// The endless world: land beyond the original map's edges, generated chunk by chunk (64 blocks wide, the full
// height) as players walk out, from the world's seed alone, so every player and every visit gets the same land.
// Changes to a chunk are kept as a diff against its generated blocks (saved with the world); far chunks are
// dropped from memory and rebuilt (with their changes) when someone comes back.
// Nothing here touches the canvas.

export const CW = 64;

/** Tile ids the generator needs (they match engine.ts). */
export const T = { AIR: 0, DIRT: 1, GRASS: 2, STONE: 3, LOG: 4, LEAF: 5, SHARD: 6, CRYSTAL: 7, SEKKI: 8, PLANK: 9, TORCH: 11, SAND: 12, SANDSTONE: 13, SNOW: 14, ICE: 15, HEART: 16, CHEST: 17, QUARTZ: 18, PINE: 19, DARK: 20, SAKURA: 21, BRICK: 23, DOOR: 40, MOON: 50, PLATFORM: 38 } as const;

export type Biome = "desert" | "forest" | "snow";
export interface Chunk { ci: number; x0: number; tiles: Uint8Array; walls: Uint8Array; orig: Uint8Array; top: Int16Array; used: number }

/** Which chunk holds column x (outside the original map [0, ww)): negative to the west, positive to the east. */
export function chunkIndex(x: number, ww: number) { return x < 0 ? -1 - Math.floor((-x - 1) / CW) : 1 + Math.floor((x - ww) / CW); }
export function chunkStart(ci: number, ww: number) { return ci < 0 ? ci * CW : ww + (ci - 1) * CW; }

// ---------- noise ----------
function hash(seed: number, a: number, b = 0) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(a, 0xc2b2ae35) ^ Math.imul(b, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
/** 1D value noise in [0, 1), continuous in x. */
export function noise1(seed: number, x: number) { const i = Math.floor(x), f = x - i; return hash(seed, i) * (1 - smooth(f)) + hash(seed, i + 1) * smooth(f); }
/** 2D value noise in [0, 1), continuous: caves and ore run on across chunk edges. */
export function noise2(seed: number, x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), fx = smooth(x - i), fy = smooth(y - j);
  const a = hash(seed, i, j), b = hash(seed, i + 1, j), c = hash(seed, i, j + 1), d = hash(seed, i + 1, j + 1);
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

/** The biome out past the edges: wide bands, each its own (forests most often). Hueco Mundo is all desert,
 *  Soul Society all forest. */
export function outerBiome(seed: number, realm: string, x: number, ww: number): Biome {
  if (realm === "hueco") return "desert";
  if (realm === "soul") return "forest";
  const d = x < 0 ? -x : x - ww, band = Math.floor(d / 180) * (x < 0 ? -1 : 1), u = hash(seed + 31, band);
  if (Math.abs(band) === 0) return x < 0 ? "desert" : "snow"; // the first band carries on the map's own edge
  return u < 0.5 ? "forest" : u < 0.75 ? "snow" : "desert";
}

/**
 * Generate one chunk. `edgeTop(side)` gives the surface height at the map's west (-1) or east (1) edge, so the land
 * joins the original map without a cliff.
 */
export function makeChunk(seed: number, realm: string, ci: number, ww: number, wh: number, edgeTop: (side: -1 | 1) => number): Chunk {
  const x0 = chunkStart(ci, ww), tiles = new Uint8Array(CW * wh), walls = new Uint8Array(CW * wh), top = new Int16Array(CW);
  const s = seed + (realm === "hueco" ? 7001 : realm === "soul" ? 9001 : 0);
  const put = (x: number, y: number, t: number) => { const lx = x - x0; if (lx >= 0 && lx < CW && y >= 0 && y < wh - 4) tiles[y * CW + lx] = t; };
  const get = (x: number, y: number) => { const lx = x - x0; return lx >= 0 && lx < CW && y >= 0 && y < wh ? tiles[y * CW + lx] ?? 0 : -1; };
  const surfs: number[] = [];
  for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, b = outerBiome(seed, realm, x, ww), rough = b === "desert" ? 0.55 : b === "snow" ? 1.35 : 1;
    let surf = 66 + (noise1(s + 1, x / 40) * 26 - 13) * rough + noise1(s + 2, x / 12) * 8 - 4 + noise1(s + 3, x / 4) * 2;
    if (realm === "hueco") surf = 66 + (noise1(s + 1, x / 60) * 14 - 7) + noise1(s + 2, x / 15) * 4;
    const d = x < 0 ? -x : x - ww + 1; // blend into the map's own edge over 40 blocks
    if (d < 40) { const e = edgeTop(x < 0 ? -1 : 1), k = smooth(d / 40); surf = e * (1 - k) + surf * k; }
    const sy = Math.round(surf), dirtD = 7 + Math.floor(noise1(s + 4, x / 12) * 5), deep = wh - 78 + Math.floor(noise1(s + 5, x / 12) * 12);
    surfs.push(sy);
    for (let y = 0; y < wh; y++) {
      let t: number = T.AIR;
      if (y === sy) t = b === "desert" ? T.SAND : b === "snow" ? T.SNOW : T.GRASS;
      else if (y > sy && y < sy + dirtD) t = b === "desert" ? T.SAND : b === "snow" && y < sy + 4 ? T.SNOW : T.DIRT;
      else if (y >= sy + dirtD) t = b === "desert" && y < sy + dirtD + 14 ? T.SANDSTONE : b === "snow" && y < sy + dirtD + 12 && noise2(s + 6, x / 4, y / 4) > 0.55 ? T.ICE : y > deep ? T.DARK : T.STONE;
      if (y >= wh - 4 || (y > wh - 30 && hash(s + 7, x, y) < (y - (wh - 30)) / 40)) t = T.SEKKI;
      // caves: winding noise tunnels and wider caverns below the dirt, continuous from chunk to chunk
      const depth = y - sy;
      if (t !== T.SEKKI && depth > 12 && y < wh - 6) {
        const tunnel = Math.abs(noise2(s + 8, x / 26, y / 13) - 0.5) < 0.032 + (depth > 60 ? 0.012 : 0);
        const cavern = depth > 40 && noise2(s + 9, x / 14, y / 9) > 0.74;
        if (tunnel || cavern) t = T.AIR;
      }
      // ore: shards in the rock, crystals deep down
      if (t === T.STONE || t === T.SANDSTONE || t === T.ICE) { if (noise2(s + 10, x / 2.2, y / 2.2) > 0.86 && depth > 8) t = T.SHARD; }
      if ((t === T.STONE || t === T.DARK) && depth > 70 && noise2(s + 11, x / 2, y / 2) > 0.88) t = T.CRYSTAL;
      if (realm === "hueco" && t === T.DARK && noise2(s + 12, x / 3, y / 3) > 0.8) t = T.MOON;
      tiles[y * CW + lx] = t;
      if (y > sy + 1) walls[y * CW + lx] = y < sy + dirtD ? (b === "desert" ? 4 : 1) : y > deep ? 5 : b === "desert" && y < sy + dirtD + 14 ? 4 : 2;
    }
  }
  // a cave mouth now and then: one in a wide stretch at most, so each one is worth finding
  for (let lx = 6; lx < CW - 6; lx++) {
    const x = x0 + lx;
    if (Math.floor(x / 150) * 150 + Math.floor(hash(s + 13, Math.floor(x / 150)) * 150) !== x || hash(s + 14, x) > 0.6) continue;
    let y = surfs[lx] ?? 66, a = Math.PI / 2 + (hash(s + 15, x) - 0.5) * 0.6, cx = x;
    for (let k = 0; k < 60; k++) { for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) put(Math.round(cx) + xx, Math.round(y) + yy, T.AIR); cx += Math.cos(a); y += Math.sin(a); a += (hash(s + 16, x, k) - 0.5) * 0.4; }
  }
  // trees, one every few blocks at most, the same kinds as the map makes
  for (let lx = 3; lx < CW - 3; lx++) {
    const x = x0 + lx, y = surfs[lx] ?? 66, g = get(x, y), b = outerBiome(seed, realm, x, ww), p = b === "desert" ? 0.07 : 0.18;
    if ((g !== T.GRASS && g !== T.SAND && g !== T.SNOW) || hash(s + 17, x) > p) continue;
    let near = false; for (let k = 1; k <= 4; k++) if (hash(s + 17, x - k) <= p) near = true;
    if (near) continue;
    const h = 5 + Math.floor(hash(s + 18, x) * 7), pt = (xx: number, yy: number, t: number) => { if (get(xx, yy) === T.AIR) put(xx, yy, t); };
    if (b === "desert") { const hh = 3 + Math.floor(hash(s + 19, x) * 4); for (let i = 1; i <= hh; i++) pt(x, y - i, T.QUARTZ); pt(x + 1, y - hh + 1, T.QUARTZ); pt(x + 2, y - hh, T.QUARTZ); }
    else if (b === "snow") { for (let i = 1; i <= h; i++) pt(x, y - i, T.LOG); for (let i = 2; i <= h + 2; i++) { const w = Math.min(3, Math.floor((h + 3 - i) / 2)); for (let xx = -w; xx <= w; xx++) if (xx !== 0 || i > h) pt(x + xx, y - i, T.PINE); } }
    else {
      const leaf = realm === "soul" || hash(s + 20, x) < 0.28 ? T.SAKURA : T.LEAF;
      for (let i = 1; i <= h; i++) pt(x, y - i, T.LOG);
      for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= 6) pt(x + xx, y - h + yy, leaf);
    }
  }
  // places to find: ruins, floating islands, lone cabins, small villages, hidden heart crystals
  const u = hash(s + 21, ci), flat = (a: number, w: number) => { let lo = 0, hi = 999; for (let k = a; k < a + w; k++) { lo = Math.max(lo, surfs[k] ?? 0); hi = Math.min(hi, surfs[k] ?? 0); } return lo - hi <= 3 ? lo : -1; };
  const cabin = (lx: number) => {
    const fy = flat(lx, 9); if (fy < 0) return;
    const x = x0 + lx;
    for (let xx = 0; xx < 9; xx++) { for (let yy = fy - 6; yy < fy; yy++) put(x + xx, yy, T.AIR); put(x + xx, fy, T.PLANK); put(x + xx, fy - 6, T.PLANK); }
    for (let yy = fy - 5; yy < fy; yy++) { put(x, yy, yy >= fy - 2 ? T.DOOR : T.PLANK); put(x + 8, yy, yy >= fy - 2 ? T.DOOR : T.PLANK); for (let xx = 1; xx < 8; xx++) walls[yy * CW + (lx + xx)] = 3; }
    put(x + 4, fy - 1, T.CHEST); put(x + 2, fy - 4, T.TORCH);
  };
  if (realm === "living" || realm === "soul") {
    if (u < 0.2) { // ruins: broken pillars and a lost chest
      const lx = 10 + Math.floor(hash(s + 22, ci) * 30), fy = flat(lx, 12);
      if (fy > 0) for (let xx = 0; xx < 12; xx++) { put(x0 + lx + xx, fy, T.BRICK); if (xx % 4 === 0) for (let k = 1; k < 2 + Math.floor(hash(s + 23, ci, xx) * 5); k++) put(x0 + lx + xx, fy - k, T.BRICK); if (xx === 6) put(x0 + lx + xx, fy - 1, T.CHEST); }
    } else if (u < 0.45) { // a floating island with a tree and a chest
      const cx = x0 + 16 + Math.floor(hash(s + 24, ci) * 30), cy = (surfs[cx - x0] ?? 66) - 24 - Math.floor(hash(s + 25, ci) * 10), rx = 7 + Math.floor(hash(s + 26, ci) * 5);
      for (let yy = 0; yy < 6; yy++) for (let xx = -rx; xx <= rx; xx++) if (Math.abs(xx) <= rx - yy) put(cx + xx, cy + yy, yy === 0 ? T.GRASS : yy < 3 ? T.DIRT : T.STONE);
      for (let i = 1; i <= 5; i++) put(cx - 3, cy - i, T.LOG);
      for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= 6 && get(cx - 3 + xx, cy - 5 + yy) === T.AIR) put(cx - 3 + xx, cy - 5 + yy, T.LEAF);
      put(cx + 3, cy - 1, T.CHEST);
    } else if (u < 0.57) cabin(18 + Math.floor(hash(s + 27, ci) * 30));
    else if (u < 0.63) { cabin(4); cabin(25); cabin(46); } // a small village
  }
  if (hash(s + 28, ci) < 0.35) { // a heart crystal in a pocket underground
    const lx = 8 + Math.floor(hash(s + 29, ci) * (CW - 16)), y = (surfs[lx] ?? 66) + 30 + Math.floor(hash(s + 30, ci) * 80);
    for (let yy = -2; yy <= 1; yy++) for (let xx = -2; xx <= 2; xx++) put(x0 + lx + xx, y + yy, T.AIR);
    put(x0 + lx, y + 2, T.STONE); put(x0 + lx, y + 1, T.HEART);
  }
  for (let lx = 0; lx < CW; lx++) { let y = 0; while (y < wh && !SOLIDISH.has(tiles[y * CW + lx] ?? 0)) y++; top[lx] = y; }
  return { ci, x0, tiles, walls, orig: tiles.slice(), top, used: 0 };
}
/** Enough of SOLID for the surface line (the engine recomputes tops with the full set as blocks change). */
const SOLIDISH = new Set<number>([T.DIRT, T.GRASS, T.STONE, T.SHARD, T.CRYSTAL, T.SEKKI, T.PLANK, T.SAND, T.SANDSTONE, T.SNOW, T.ICE, T.DARK, T.BRICK, T.MOON, T.DOOR]);
