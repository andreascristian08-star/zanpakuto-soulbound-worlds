// The world map's exploration: revealed around the player, saved, separate per realm.
import { describe, expect, it } from "vitest";
import { Game, MAP_CW } from "../game/engine";
import { ZANPAKUTO } from "../game/zanpakuto";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const z = ZANPAKUTO[0]!;
const fresh = (save?: ConstructorParameters<typeof Game>[3]) => { const g = new Game(fakeCanvas(), z, 77, save); g.p.hp = g.maxHp = 99999; return g; };

describe("world map exploration", () => {
  it("starts black, and reveals the land around the player as they go", () => {
    const g = fresh();
    const far = Math.floor((g.p.x + 6) / 16) + 300;
    g.update(1 / 60);
    const tx = Math.floor((g.p.x + 6) / 16), ty = Math.floor((g.p.y + 14) / 16);
    expect(g.isExplored(tx, ty)).toBe(true);
    expect(g.isExplored(far, ty)).toBe(false);
    g.p.x = far * 16; g.update(0.3);
    expect(g.isExplored(far, ty)).toBe(true);
  });
  it("is saved and loaded back", () => {
    const g = fresh(); g.update(0.3);
    const tx = Math.floor((g.p.x + 6) / 16), ty = Math.floor((g.p.y + 14) / 16);
    const h = fresh(JSON.parse(JSON.stringify(g.serialize())));
    expect(h.isExplored(tx, ty)).toBe(true);
    expect(h.isExplored(tx + 400, ty)).toBe(false);
  });
  it("keeps each realm's map apart", () => {
    const g = fresh(); g.update(0.3);
    const tx = Math.floor((g.p.x + 6) / 16), ty = Math.floor((g.p.y + 14) / 16);
    expect(g.isExplored(tx, ty, "living")).toBe(true);
    expect(g.isExplored(tx, ty, "hueco")).toBe(false);
    expect(g.isExplored(tx, ty, "soul")).toBe(false);
  });
  it("reaches past the map's edges in the endless world", () => {
    const g = fresh();
    if (!g.endless) return;
    g.p.x = -2000 * 16; g.update(0.3);
    expect(g.isExplored(-2000, Math.floor((g.p.y + 14) / 16))).toBe(true);
    expect(g.isExplored(-2000 + MAP_CW * 20, Math.floor((g.p.y + 14) / 16))).toBe(false);
  });
});
