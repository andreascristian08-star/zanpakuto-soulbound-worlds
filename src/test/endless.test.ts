// The endless world: land past the original map in 64-block chunks, made from the seed. These check that it joins
// up without cliffs, comes out the same for every player, keeps every change (blocks, chests) when a chunk is
// dropped from memory or the world is saved, and works in all three realms.
import { describe, expect, it } from "vitest";
import { Game, WW } from "../game/engine";
import { ZANPAKUTO } from "../game/zanpakuto";
import { CW } from "../game/chunks";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const z = ZANPAKUTO[0]!;
const fresh = (save?: ConstructorParameters<typeof Game>[3]) => new Game(fakeCanvas(), z, 4242, save);
const REALMS = ["living", "hueco", "soul"] as const;

describe("endless world", () => {
  for (const realm of REALMS) it(`${realm}: land goes on both ways and joins at every chunk edge without a cliff`, () => {
    const g = fresh();
    if (realm !== "living") g.swap(realm);
    expect(g.endless).toBe(true);
    for (const x0 of [-20 * CW, -1, 0, WW - 1, WW, WW + 20 * CW]) expect(g.topAt(x0)).toBeGreaterThan(10);
    // at the original map's edges and every chunk boundary for 40 chunks each way
    const edges = [0, WW]; for (let i = 1; i <= 40; i++) edges.push(-i * CW, WW + i * CW);
    for (const x of edges) expect(Math.abs((g.topAt(x) ?? 0) - (g.topAt(x - 1) ?? 0))).toBeLessThanOrEqual(4);
  });
  it("every player gets the same land from the same seed", () => {
    const a = fresh(), b = fresh();
    for (const x of [-5000, -700, WW + 300, WW + 9000]) for (let y = 40; y < 200; y += 7) expect(a.get(x, y)).toBe(b.get(x, y));
  });
  it("realms are different lands", () => {
    const g = fresh(), xs = Array.from({ length: 30 }, (_, i) => -800 - i * 97);
    const profile = () => xs.map((x) => `${g.topAt(x)}:${g.get(x, (g.topAt(x) ?? 60) + 1)}`).join(",");
    const living = profile(); g.swap("hueco"); const hueco = profile(); g.swap("soul"); const soul = profile();
    expect(new Set([living, hueco, soul]).size).toBe(3);
    expect([...g.chunks.keys()].some((k) => k.startsWith("hueco:")) && [...g.chunks.keys()].some((k) => k.startsWith("soul:"))).toBe(true);
  });
  it("changes far out survive the chunk leaving memory, and the save; a chest keeps its contents", () => {
    const g = fresh(), x = -2500, y = (g.topAt(x) ?? 60) + 3;
    g.set(x, y, 0); g.set(x, y - 5, 9);
    const key = g.tkey(x, y - 1);
    g.set(x, y - 1, 17); g.chests[key] = { name: "Far chest", cells: [{ id: "stone", n: 42 }, null, null] } as never;
    g.p.x = 200 * 16; g.clock += 120; g.unloadChunks();
    expect([g.get(x, y), g.get(x, y - 5), g.get(x, y - 1)]).toEqual([0, 9, 17]);
    const h = fresh(JSON.parse(JSON.stringify(g.serialize())));
    expect([h.get(x, y), h.get(x, y - 5), h.get(x, y - 1)]).toEqual([0, 9, 17]);
    expect(h.chests[key]?.cells[0]).toEqual({ id: "stone", n: 42 });
  });
  it("far chunks are dropped from memory as you walk on, and only rebuilt when needed", () => {
    const g = fresh();
    for (let x = -200; x > -6000; x -= 32) g.get(x, 80);
    const many = g.chunks.size;
    g.p.x = -6000 * 16; g.clock += 120; g.unloadChunks();
    expect(g.chunks.size).toBeLessThan(many);
    expect(g.chunks.size).toBeLessThanOrEqual(14);
  });
});
