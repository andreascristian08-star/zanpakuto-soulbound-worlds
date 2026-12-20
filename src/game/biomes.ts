// The Living World's biomes, out in the endless world. Where each one lies comes from the seed alone: the land is
// cut into regions (about 150 blocks wide, edges jittered), regions are grouped into zones (temperate, wild,
// settled, cold, dry) so similar biomes sit near each other, and each region draws its biome from its zone's
// weights. Rare biomes have small weights; corruption is a rare override. Heights and roughness blend across
// region edges, so one biome runs into the next. Nothing here touches the canvas.

export type LBiome = "forest" | "plains" | "town" | "mountain" | "bamboo" | "coast" | "village" | "cemetery" | "corruption" | "river" | "snow" | "desert";
export const LBIOMES: LBiome[] = ["forest", "plains", "town", "mountain", "bamboo", "coast", "village", "cemetery", "corruption", "river", "snow", "desert"];
export const LBIOME_NAME: Record<LBiome, string> = {
  forest: "Dense Forest", plains: "Flower Fields", town: "Hoshimiya Town", mountain: "The Mountains", bamboo: "Bamboo Forest", coast: "The Coast",
  village: "Abandoned Village", cemetery: "Old Cemetery", corruption: "Spiritual Corruption", river: "River Valley", snow: "Frozen Peaks", desert: "Pale Dunes",
};
export type Rarity = "common" | "uncommon" | "rare" | "very rare";
export const RARITY: Record<LBiome, Rarity> = {
  forest: "common", plains: "common", river: "common", town: "uncommon", mountain: "uncommon", bamboo: "uncommon", coast: "uncommon", snow: "uncommon", desert: "uncommon",
  village: "rare", cemetery: "rare", corruption: "very rare",
};
/** Which of the old three surface kinds a biome counts as (trees, decorations and spawns that asked the old question). */
export const OLD_KIND: Record<LBiome, "forest" | "snow" | "desert"> = {
  forest: "forest", plains: "forest", town: "forest", mountain: "forest", bamboo: "forest", coast: "forest", village: "forest", cemetery: "forest", corruption: "forest", river: "forest", snow: "snow", desert: "desert",
};

type Zone = "temperate" | "wild" | "settled" | "cold" | "dry";
const ZONES: [Zone, number][] = [["temperate", 3], ["wild", 3], ["settled", 2], ["cold", 1], ["dry", 1]];
const ZONE_BIOMES: Record<Zone, [LBiome, number][]> = {
  temperate: [["forest", 4], ["plains", 4], ["river", 2], ["bamboo", 2], ["village", 0.6], ["cemetery", 0.6]],
  wild: [["forest", 4], ["mountain", 3], ["river", 2], ["bamboo", 1.5], ["cemetery", 0.8], ["village", 0.6]],
  settled: [["town", 4], ["plains", 3], ["coast", 2], ["river", 1.5], ["village", 1], ["cemetery", 1]],
  cold: [["snow", 4], ["mountain", 3], ["forest", 1]],
  dry: [["desert", 4], ["coast", 2], ["plains", 1], ["village", 0.6]],
};
export const REGION = 150;
/** Sea level for the coast (a block row: water fills down to the ground below it). */
export const SEA = 76;

function hash(seed: number, a: number, b = 0) {
  let h = Math.imul(seed ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(a + 0x3c6ef372, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const pickW = <T,>(list: [T, number][], u: number): T => { const tot = list.reduce((s, [, w]) => s + w, 0); let a = u * tot; for (const [v, w] of list) { a -= w; if (a < 0) return v; } return list[list.length - 1]![0]; };
/** Where region k starts (its left edge, in blocks). */
export const regionStart = (seed: number, k: number) => k * REGION + Math.round((hash(seed + 5, k) - 0.5) * 60);
export function regionOf(seed: number, x: number) {
  let k = Math.floor(x / REGION);
  if (x < regionStart(seed, k)) k--; else if (x >= regionStart(seed, k + 1)) k++;
  return { k, x0: regionStart(seed, k), x1: regionStart(seed, k + 1) };
}
export function zoneOf(seed: number, k: number): Zone { return pickW(ZONES, hash(seed + 9, Math.floor(k / 4))); }
/** The biome of region k. Two regions next to the original map are always gentle forest and plains. */
export function regionBiome(seed: number, k: number): LBiome {
  const z = zoneOf(seed, k);
  if (z !== "settled" && hash(seed + 77, k) < 0.035) return "corruption";
  return pickW(ZONE_BIOMES[z], hash(seed + 11, k));
}
export function biomeAt(seed: number, x: number): LBiome { return regionBiome(seed, regionOf(seed, x).k); }

const HEIGHT: Record<LBiome, number> = { forest: -2, plains: 2, town: 0, mountain: -30, bamboo: -4, coast: 16, river: 5, village: 0, cemetery: -2, corruption: 0, snow: -10, desert: 4 };
const ROUGH: Record<LBiome, number> = { forest: 1, plains: 0.5, town: 0.08, mountain: 2.3, bamboo: 0.9, coast: 0.35, river: 0.6, village: 0.45, cemetery: 0.6, corruption: 1.3, snow: 1.4, desert: 0.55 };
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Height offset (negative is higher), roughness and flatness at x, blended across region edges (over 32 blocks). */
export function shapeAt(seed: number, x: number) {
  const r = regionOf(seed, x), b = regionBiome(seed, r.k), BL = 32;
  let off = HEIGHT[b], rough = ROUGH[b], flat = b === "town" ? 1 : 0;
  const mixWith = (nb: LBiome, w: number) => { off = off * (1 - w) + HEIGHT[nb] * w; rough = rough * (1 - w) + ROUGH[nb] * w; flat = flat * (1 - w) + (nb === "town" ? 1 : 0) * w; };
  const dl = x - r.x0, dr = r.x1 - 1 - x;
  if (dl < BL) mixWith(regionBiome(seed, r.k - 1), 0.5 * (1 - smooth(dl / BL)));
  if (dr < BL) mixWith(regionBiome(seed, r.k + 1), 0.5 * (1 - smooth(dr / BL)));
  return { b, off, rough, flat, k: r.k, x0: r.x0, x1: r.x1 };
}
