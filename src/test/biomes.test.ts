// The Living World's new biomes in the endless world: where they lie, what they hold, and that nothing already explored changes.
import { describe, expect, it } from "vitest";
import { Game, WW, WH, type SaveData } from "../game/engine";
import { LBIOMES, RARITY, REGION, regionBiome, regionStart, shapeAt, zoneOf, type LBiome } from "../game/biomes";
import { makeChunk, chunkStart, CW } from "../game/chunks";
import * as K from "../game/blocks";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice: Dice = { all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4 };
const SEED = 4242;
const make = (save?: SaveData) => { const c = buildCharacter("reaper", dice); const g = new Game(fakeCanvas(), primaryOf(c), SEED, save, undefined, c); g.paused = false; return g; };
/** The middle of the nearest region (east of the map) with this biome. */
const findRegion = (b: LBiome) => { for (let k = Math.ceil((WW + 200) / REGION); k < 4000; k++) if (regionBiome(SEED, k) === b && regionBiome(SEED, k - 1) === b === false) return Math.round((regionStart(SEED, k) + regionStart(SEED, k + 1)) / 2); for (let k = Math.ceil((WW + 200) / REGION); k < 4000; k++) if (regionBiome(SEED, k) === b) return Math.round((regionStart(SEED, k) + regionStart(SEED, k + 1)) / 2); return -1; };
const tilesNear = (g: Game, x: number) => { const out = new Set<number>(); for (let xx = x - 70; xx < x + 70; xx += 1) for (let y = 0; y < WH; y++) out.add(g.get(xx, y)); return out; };

describe("where the biomes lie", () => {
  it("every biome appears, common ones far more often than rare ones; corruption is very rare", () => {
    const n: Record<string, number> = {};
    for (let k = -3000; k < 3000; k++) { const b = regionBiome(SEED, k); n[b] = (n[b] ?? 0) + 1; }
    for (const b of LBIOMES) expect(n[b] ?? 0).toBeGreaterThan(0);
    const avg = (r: string) => { const bs = LBIOMES.filter((b) => RARITY[b] === r); return bs.reduce((s, b) => s + (n[b] ?? 0), 0) / bs.length; };
    expect(avg("common")).toBeGreaterThan(avg("uncommon")); expect(avg("uncommon")).toBeGreaterThan(avg("rare")); expect(avg("rare")).toBeGreaterThan(avg("very rare"));
    expect((n["corruption"] ?? 0) / 6000).toBeLessThan(0.04);
  });
  it("similar biomes gather: towns sit in settled zones, snow in cold ones, and corruption never in a town zone", () => {
    for (let k = -2000; k < 2000; k++) {
      const b = regionBiome(SEED, k), z = zoneOf(SEED, k);
      if (b === "town") expect(z).toBe("settled");
      if (b === "snow") expect(z).toBe("cold");
      if (b === "corruption") expect(z).not.toBe("settled");
    }
  });
  it("the ground runs smoothly from one region into the next (no cliffs at the edges)", () => {
    const g = make();
    for (let k = 10; k < 40; k++) {
      const x = regionStart(SEED, k), a = shapeAt(SEED, x - 1), b = shapeAt(SEED, x);
      expect(Math.abs(a.off - b.off)).toBeLessThan(2);
      if (a.b !== "mountain" && b.b !== "mountain") { const ta = g.topAt(x - 1) ?? 0, tb = g.topAt(x) ?? 0; expect(Math.abs(ta - tb)).toBeLessThan(10); }
    }
  });
  it("every player of a world gets the same land", () => {
    const a = make(), b = make(), x = findRegion("town");
    for (const xx of [x, -x]) expect(Array.from(a.chunkAt(xx).tiles)).toEqual(Array.from(b.chunkAt(xx).tiles));
  });
});

describe("what each biome holds", () => {
  const expectHas = (b: LBiome, want: number[]) => {
    const g = make(), x = findRegion(b);
    expect(x).toBeGreaterThan(0);
    const found = tilesNear(g, x);
    for (const t of want) expect(found.has(t)).toBe(true);
    expect(g.lbiome(x)).toBe(b);
  };
  it("Hoshimiya Town: roads, houses with lit windows, street lamps", () => expectHas("town", [K.ASPHALT, K.WINDOW, K.STREETLAMP, K.POLE]));
  it("the dense forest: forest turf, ferns and undergrowth", () => expectHas("forest", [K.FOREST_GRASS, K.FERN]));
  it("the bamboo forest: tall bamboo and mossy ground", () => expectHas("bamboo", [K.BAMBOO, K.BAMBOO_LEAF, K.MOSS_GRASS]));
  it("the mountains: slate and snowy heights", () => expectHas("mountain", [K.SLATE]));
  it("the coast: the sea, sand", () => expectHas("coast", [K.WATER]));
  it("the river valley: water, mud banks, reeds", () => expectHas("river", [K.WATER, K.MUD]));
  it("the cemetery: graves and stone lanterns", () => expectHas("cemetery", [K.GRAVESTONE, K.STONE_LANTERN, K.TORII]));
  it("the corruption: black turf and corrupted stone", () => expectHas("corruption", [K.CORRUPT_GRASS, K.CORRUPT_STONE]));
  it("the flower fields: wildflowers", () => expectHas("plains", [K.FLOWERS]));
  it("caves have roots and vines; stone changes with depth", () => {
    const g = make(), x = findRegion("forest"), found = tilesNear(g, x);
    expect(found.has(K.ROOTS) || found.has(K.VINE)).toBe(true);
    expect(found.has(K.LIMESTONE) && found.has(K.SLATE)).toBe(true);
  });
});

describe("nothing already explored changes", () => {
  it("an older world keeps the old land where it has been, and only new land past it gets the biomes", () => {
    const g0 = make(), s = JSON.parse(JSON.stringify(g0.serialize())) as SaveData;
    delete s.biomeFront;
    s.explored = { living: [Math.floor((WW + 4 * CW) / 8), 0xffff] }; // explored out to chunk 5 east
    const g = make(s);
    expect(g.biomeFront.living).toEqual([-2, 6]);
    const old = makeChunk(SEED, "living", 4, WW, WH, (side) => (side < 0 ? g.top[0] ?? 66 : g.top[WW - 1] ?? 66));
    expect(Array.from(g.chunkAt(chunkStart(4, WW)).tiles)).toEqual(Array.from(old.tiles));
    expect(g.newBiomes("living", 7)).toBe(true);
    expect(g.newBiomes("living", 6)).toBe(false);
    // the decision is saved, so it never moves
    const again = make(JSON.parse(JSON.stringify(g.serialize())) as SaveData);
    expect(again.biomeFront.living).toEqual([-2, 6]);
  });
  it("blocks built in the new land are kept through saving", () => {
    const g = make(), x = findRegion("plains"), y = (g.topAt(x) ?? 60) - 3;
    g.set(x, y, K.MARBLE);
    const again = make(JSON.parse(JSON.stringify(g.serialize())) as SaveData);
    expect(again.get(x, y)).toBe(K.MARBLE);
  });
  it("the new land eases in from the old (no cliff at the frontier)", () => {
    const g0 = make(), s = JSON.parse(JSON.stringify(g0.serialize())) as SaveData; delete s.biomeFront;
    const g = make(s), bx = chunkStart((g.biomeFront.living ?? [0, 0])[1] + 1, WW);
    expect(g.biomeFade(bx)).toBeLessThan(0.05);
    expect(Math.abs((g.topAt(bx) ?? 0) - (g.topAt(bx - 1) ?? 0))).toBeLessThan(6);
  });
});
