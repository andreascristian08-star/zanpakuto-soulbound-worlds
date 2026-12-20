// The sea: breath bubbles and drowning, boats, no breach mouths or monsters in water, the deep sea with its wrecks and treasure.
import { describe, expect, it } from "vitest";
import { BREATH_PER_BUBBLE, Game, TS, WW, seaLoot, type SaveData } from "../game/engine";
import { OYSTER, WATER, WRECK_WOOD } from "../game/blocks";
import { REGION, SEA, regionBiome, regionStart } from "../game/biomes";
import { T } from "../game/chunks";
const CHEST = T.CHEST;
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice: Dice = { all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4 };
const make = (save?: SaveData, seed = 4242) => { const c = buildCharacter("reaper", dice); const g = new Game(fakeCanvas(), primaryOf(c), seed, save, undefined, c); g.paused = false; g.enemies = []; g.eliteChance = 0; g.spawnEnemy = () => {}; return g; };
const step = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
/** A pool of water around the player: 20 wide, 10 deep, on stone. Returns its surface row. */
const pool = (g: Game) => {
  const px = Math.floor((g.p.x + 6) / TS), py = Math.floor((g.p.y + 14) / TS), top = py - 4;
  for (let x = px - 10; x <= px + 10; x++) { for (let y = top - 6; y < top; y++) g.set(x, y, 0); for (let y = top; y < top + 10; y++) g.set(x, y, WATER); for (let y = top + 10; y < top + 13; y++) g.set(x, y, 3); }
  for (let y = top - 6; y < top + 13; y++) { g.set(px - 11, y, 3); g.set(px + 11, y, 3); }
  return { px, top };
};
const coastMid = (seed = 4242) => { let k = Math.ceil((WW + 400) / REGION); while (regionBiome(seed, k) !== "coast") k++; return { x0: regionStart(seed, k), x1: regionStart(seed, k + 1) }; };

describe("breath under water", () => {
  it("six bubbles of a second and a half each; they burst one by one, then the sea hurts", () => {
    const g = make(), { px, top } = pool(g);
    g.p.x = px * TS; g.p.y = (top + 5) * TS; g.p.vx = g.p.vy = 0;
    expect(g.breathBubbles()).toBe(6); expect(g.breath).toBeCloseTo(6 * BREATH_PER_BUBBLE);
    const pin = () => { g.p.y = (top + 5) * TS; g.p.vy = 0; };
    for (let t = 0; t < 1.6; t += 1 / 60) { g.update(1 / 60); pin(); }
    expect(g.headWet).toBe(true);
    expect(Math.ceil(g.breath / BREATH_PER_BUBBLE)).toBe(5);
    expect(g.breathPops.length).toBe(1); // the first bubble just burst, and is animating
    const hp = g.p.hp;
    for (let t = 0; t < 7.6; t += 1 / 60) { g.update(1 / 60); pin(); }
    expect(g.breath).toBe(0); expect(g.p.hp).toBe(hp);
    for (let t = 0; t < 2.2; t += 1 / 60) { g.update(1 / 60); pin(); }
    expect(g.p.hp).toBeLessThan(hp); // drowning
    g.p.y = (top - 3) * TS; for (let t = 0; t < 3; t += 1 / 60) { g.update(1 / 60); g.p.y = (top - 3) * TS; g.p.vy = 0; }
    expect(g.breath).toBeCloseTo(6 * BREATH_PER_BUBBLE); // back in the air, breath returns
  });
  it("a Tide Charm in the pack gives three more bubbles", () => {
    const g = make(); g.give("tide_charm", 1);
    expect(g.breathBubbles()).toBe(9);
  });
});

describe("boats", () => {
  it("a boat is made at a workbench from planks and wood", () => {
    const g = make(), rc = g.recs.find((r) => r.id === "boat")!;
    expect(rc).toBeDefined(); expect(rc.station).toBe("bench");
    g.give("planks", 20); g.give("wood", 4); g.nearStation = () => true;
    g.craft(rc); expect(g.inv.boat).toBe(1);
  });
  it("launch at the water's edge, float on top, row along, and no breath is used; jump to step out", () => {
    const g = make(), { px, top } = pool(g);
    expect(g.boardBoat()).toBe(false); // no boat yet
    g.give("boat", 1);
    g.p.x = (px - 3) * TS; g.p.y = (top - 2) * TS - 28; g.p.vx = g.p.vy = 0;
    expect(g.boardBoat()).toBe(true); expect(g.boat).toBe(true);
    step(g, 0.5);
    const y0 = g.p.y, x0 = g.p.x;
    expect(Math.abs(g.p.y + 28 - (top * TS + 6))).toBeLessThan(6); // sitting on the water, not in it
    g.keys.add("d"); step(g, 1); g.keys.delete("d");
    expect(g.p.x).toBeGreaterThan(x0 + 40);
    expect(Math.abs(g.p.y - y0)).toBeLessThan(8);
    expect(g.headWet).toBe(false); expect(g.breath).toBeCloseTo(6 * BREATH_PER_BUBBLE);
    expect(g.netState().bt).toBe(true);
    g.keys.add(" "); step(g, 0.1); g.keys.delete(" ");
    expect(g.boat).toBe(false);
  });
  it("cannot launch away from water", () => {
    const g = make(); g.give("boat", 1);
    expect(g.boardBoat()).toBe(false); expect(g.boat).toBe(false);
  });
});

describe("the deep sea", () => {
  it("the coast falls away into deep water, with oysters, wrecks and their chests on the floor", () => {
    const g = make(); let deepest = 0, wreck = 0, oyster = 0, chests: [number, number][] = [];
    for (let n = 0; n < 6; n++) {
      const c = n === 0 ? coastMid() : (() => { let k = Math.ceil((WW + 400) / REGION) + n * 40; while (regionBiome(4242, k) !== "coast") k++; return { x0: regionStart(4242, k), x1: regionStart(4242, k + 1) }; })();
      for (let x = c.x0; x < c.x1; x++) {
        let y = SEA; while (g.get(x, y) === WATER || g.get(x, y) === WRECK_WOOD || g.get(x, y) === OYSTER || g.get(x, y) === CHEST || g.get(x, y) === 0) y++;
        if (g.lbiome(x) === "coast") deepest = Math.max(deepest, y - SEA);
        for (let yy = SEA; yy < SEA + 60; yy++) { const t = g.get(x, yy); if (t === WRECK_WOOD) wreck++; if (t === OYSTER) oyster++; if (t === CHEST && g.wetNear(x, yy)) chests.push([x, yy]); }
      }
    }
    expect(deepest).toBeGreaterThanOrEqual(25);
    expect(oyster).toBeGreaterThan(3); expect(wreck).toBeGreaterThan(20); expect(chests.length).toBeGreaterThan(0);
    const [cx, cy] = chests[0]!; g.breakTile(cx, cy, CHEST);
    expect(g.drops.some((d) => d.item === "pearl")).toBe(true);
  });
  it("a wreck can be entered: a gap in its deck at least three blocks wide", () => {
    const g = make(); let found = false;
    for (let k = Math.ceil((WW + 400) / REGION); k < Math.ceil((WW + 400) / REGION) + 300 && !found; k++) {
      if (regionBiome(4242, k) !== "coast") continue;
      for (let x = regionStart(4242, k); x < regionStart(4242, k + 1) && !found; x++) for (let y = SEA; y < SEA + 60; y++) if (g.get(x, y) === CHEST && g.wetNear(x, y)) {
        // from the chest, go up: an opening of 3 water columns somewhere along the deck above leads out
        let open = 0, best = 0;
        for (let xx = x - 20; xx < x + 20; xx++) { let clear = true; for (let yy = y - 8; yy < y; yy++) if (g.get(xx, yy) === WRECK_WOOD) clear = false; open = clear ? open + 1 : 0; best = Math.max(best, open); }
        expect(best).toBeGreaterThanOrEqual(3); found = true; break;
      }
    }
    expect(found).toBe(true);
  });
  it("sunken treasure: pearls always, a Tide Charm sometimes", () => {
    let r = 1; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    let charms = 0;
    for (let i = 0; i < 300; i++) { const l = seaLoot(rnd); expect(l.some(([it]) => it === "pearl")).toBe(true); if (l.some(([it]) => it === "tide_charm")) charms++; }
    expect(charms).toBeGreaterThan(10); expect(charms).toBeLessThan(80);
  });
  it("oysters give pearls; a Tide Charm is made from pearls at a shrine", () => {
    const g = make(), x = Math.floor(g.p.x / TS) + 2, y = Math.floor(g.p.y / TS);
    g.set(x, y, OYSTER); g.breakTile(x, y, OYSTER);
    expect(g.drops.some((d) => d.item === "pearl")).toBe(true);
    const rc = g.recs.find((q) => q.id === "tide_charm")!; g.give("pearl", 4); g.give("crystal", 2); g.nearStation = () => true;
    g.craft(rc); expect(g.inv.tide_charm).toBe(1);
  });
  it("a world explored before the deep sea keeps its old coast there; new chunks get the deep sea", () => {
    const g0 = make(), s = JSON.parse(JSON.stringify(g0.serialize())) as SaveData;
    delete s.seaFront; s.chunks = { living: { "5": [] } } as never;
    const g = make(s);
    expect(g.deepSea(4)).toBe(false); expect(g.deepSea(200)).toBe(true);
    expect(make(JSON.parse(JSON.stringify(g.serialize())) as SaveData).seaFront).toEqual(g.seaFront);
    expect(make().deepSea(3)).toBe(true);
  });
});

describe("nothing comes out of the sea", () => {
  it("no breach mouth opens in or by water", () => {
    const g = make(); let n = 0;
    for (let x = WW + 400; x < WW + 30000; x += 600) for (const b of g.breachesNear(x, 300)) { n++; expect(g.wetNear(b.x, b.y), `${b.id}`).toBe(false); for (let dy = -10; dy <= 0; dy++) expect(g.get(b.x, b.y + dy)).not.toBe(WATER); }
    expect(n).toBeGreaterThan(20);
  });
  it("monsters do not spawn in the sea", () => {
    const g = make(); delete (g as { spawnEnemy?: unknown }).spawnEnemy;
    const c = coastMid(), mid = Math.round((c.x0 + c.x1) / 2);
    g.p.x = mid * TS; g.p.y = (SEA - 3) * TS; g.give("boat", 1);
    for (let i = 0; i < 400; i++) g.spawnEnemy(true, false, false, 0, false);
    for (const e of g.enemies) expect(g.wetNear(Math.floor((e.x + e.w / 2) / TS), Math.floor((e.y + e.h - 1) / TS))).toBe(false);
  });
});
