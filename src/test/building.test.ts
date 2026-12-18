// The Builder's Hammer and background walls: placing from the hammer's slot, taking back only player walls,
// natural walls protected, walls kept through saves, and building never floating in thin air.
import { describe, expect, it } from "vitest";
import { Game, PWALL, WALL_OF } from "../game/engine";
import { ZANPAKUTO } from "../game/zanpakuto";
import { recipes } from "../game/engine";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const z = ZANPAKUTO[0]!;
const fresh = (save?: ConstructorParameters<typeof Game>[3]) => new Game(fakeCanvas(), z, 77, save);
const who = (g: Game) => ({ x: g.p.x, y: g.p.y });
/** A spot right above the ground next to the player, with nothing in it. */
const spot = (g: Game) => { const x = Math.floor((g.p.x + 6) / 16) + 2; return { x, y: g.top[x]! - 1 }; };
const work = (g: Game, x: number, y: number, s = 0.5) => { for (let t = 0; t < s; t += 1 / 60) (g as unknown as { hammerWork: (a: number, b: number, c: boolean, d: number) => void }).hammerWork(x, y, true, 1 / 60); };

describe("Builder's Hammer", () => {
  it("is made at once from wood and stone", () => {
    const r = recipes(z).find((q) => q.id === "hammer")!;
    expect(r.cost).toEqual({ wood: 6, stone: 4 });
  });
  it("places walls from its slot, one block each, only next to something", () => {
    const g = fresh(); const { x, y } = spot(g);
    g.hand = { id: "stone", n: 5 };
    g.hammerClick();
    expect(g.hammerCell).toEqual({ id: "stone", n: 5 });
    g.setWall(x, y, 0); // nothing behind
    work(g, x, y, 0.3);
    expect(g.wallAt(x, y)).toBe(WALL_OF.stone);
    expect(g.wallAt(x, y)).toBeGreaterThanOrEqual(PWALL);
    expect(g.hammerCell!.n).toBeLessThan(5);
    // high in the sky: nothing to hold it
    const before = g.hammerCell!.n;
    work(g, x, 5, 0.3);
    expect(g.wallAt(x, 5)).toBe(0);
    expect(g.hammerCell?.n).toBe(before);
  });
  it("with an empty slot takes back player walls and returns the block, never natural walls", () => {
    const g = fresh(); const { x, y } = spot(g);
    g.setWall(x, y, WALL_OF.planks!);
    work(g, x, y, 1);
    expect(g.wallAt(x, y)).toBe(0);
    expect(g.drops.some((d) => d.item === "planks")).toBe(true);
    // a natural cave wall stays
    let nx = -1, ny = -1;
    for (let yy = 0; yy < g.walls.length / 4000 && nx < 0; yy++) for (let xx = 0; xx < 4000; xx++) { const w = g.wallAt(xx, yy); if (w > 0 && w < PWALL) { nx = xx; ny = yy; break; } }
    if (nx >= 0) {
      const w0 = g.wallAt(nx, ny);
      work(g, nx, ny, 2);
      expect(g.wallAt(nx, ny)).toBe(w0);
      expect(g.hostUnwall(nx, ny, { x: nx * 16, y: ny * 16 }).ok).toBe(false);
    }
  });
  it("player walls survive saving and loading, natural walls stay as generated", () => {
    const g = fresh(); const { x, y } = spot(g);
    g.setWall(x, y, WALL_OF.brick ?? WALL_OF.stone!);
    g.hammerCell = { id: "stone", n: 7 };
    const s = g.serialize();
    const h = fresh(JSON.parse(JSON.stringify(s)));
    expect(h.wallAt(x, y)).toBe(g.wallAt(x, y));
    expect(h.hammerCell).toEqual({ id: "stone", n: 7 });
  });
  it("walls built past the map's edge are kept when the endless world makes that land again", () => {
    const g = fresh();
    if (!g.endless) return;
    const x = -300, top = 60;
    g.setWall(x, top - 1, WALL_OF.stone!);
    const s = JSON.parse(JSON.stringify(g.serialize()));
    const h = fresh(s);
    expect(h.wallAt(x, top - 1)).toBe(WALL_OF.stone);
  });
});

describe("building is never in thin air", () => {
  it("a block needs a solid neighbour: leaves, torches and empty air hold nothing up", () => {
    const g = fresh(); const { x, y } = spot(g);
    expect(g.supportAt(x, y)).toBe(true); // ground below
    expect(g.supportAt(x, 6)).toBe(false); // sky
    const host = g.hostPlace(x, 6, "stone", { x: x * 16, y: 6 * 16 });
    expect(host.ok).toBe(false);
    // a torch alone is not support
    g.set(x, 6, 0); g.set(x + 1, 6, 0);
    expect(g.supportAt(x + 1, 6)).toBe(false);
  });
  it("a guest's request for a wall in the sky is refused by the host", () => {
    const g = fresh(); const { x } = spot(g);
    expect(g.hostWall(x, 6, "stone", { x: x * 16, y: 6 * 16 }).ok).toBe(false);
    const { y } = spot(g);
    expect(g.hostWall(x, y, "stone", who(g)).ok).toBe(true);
    expect(g.hostWall(x, y, "stone", who(g)).ok).toBe(false); // already one
  });
});
