import { describe, expect, it } from "vitest";
import { Game, recipes } from "../game/engine";
import { ZANPAKUTO } from "../game/zanpakuto";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const z = ZANPAKUTO[0]!;

describe("game engine", () => {
  it("survives a long fight with every ability and the boss", () => {
    const g = new Game(fakeCanvas(), z, 1234);
    g.vw = 640; g.vh = 400;
    for (const r of recipes(z)) if (r.ability) g.unlocked.add(r.ability);
    g.time = 0.9; g.day = 4; g.invasion = true;
    g.give("bait", 1);
    g.sel = g.hotbar.indexOf("bait");
    g.mouse = { x: 700, y: 300, down: true };
    g.update(1 / 60);
    expect(g.enemies.some((e) => e.kind === "boss")).toBe(true);
    g.sel = 0;
    const ids = ["wave", "byakurai", "shakkaho", "rikujo", "shunpo", "kaido", "bankai", "hollow", "final"] as const;
    for (let i = 0; i < 6000; i++) {
      if (i % 40 === 0) g.useAbility(ids[(i / 40) % ids.length]!);
      g.mouse.x = 400 + (i % 500);
      g.update(1 / 60);
    }
    expect(Number.isFinite(g.p.x) && Number.isFinite(g.p.hp)).toBe(true);
    expect(g.p.hp).toBeGreaterThan(0);
  });

  it("restores a saved world with its changes and items", () => {
    const g = new Game(fakeCanvas(), z, 77);
    const tx = Math.floor(g.p.x / 16), ty = g.top[tx] ?? 0;
    g.breakTile(tx, ty, g.get(tx, ty));
    g.give("shard", 9); g.unlocked.add("shikai"); g.maxHp = 140; g.day = 3;
    const save = JSON.parse(JSON.stringify(g.serialize()));
    const h = new Game(fakeCanvas(), z, 77, save);
    expect(h.get(tx, ty)).toBe(0);
    expect(h.inv.shard).toBe(9);
    expect(h.unlocked.has("shikai")).toBe(true);
    expect(h.maxHp).toBe(140);
    expect(h.day).toBe(3);
  });

  it("puts a picked-up placeable item on the hotbar and reports the pickup", () => {
    const g = new Game(fakeCanvas(), z, 5);
    g.give("stone", 3);
    expect(g.hotbar).toContain("stone");
    expect(g.snapshot().pickups).toEqual([{ item: "stone", n: 3 }]);
    g.assign(9, "stone");
    expect(g.hotbar[9]).toBe("stone");
    expect(g.hotbar.filter((s) => s === "stone")).toHaveLength(1);
  });
});
