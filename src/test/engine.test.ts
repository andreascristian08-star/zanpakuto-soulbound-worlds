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

  it("monsters chase only when they can see the player", () => {
    const g = new Game(fakeCanvas(), z, 99);
    for (let x = 100; x <= 160; x++) g.set(x, 20, 3);
    for (let y = 8; y <= 19; y++) g.set(118, y, 3);
    g.p.x = 110 * 16; g.p.y = 20 * 16 - 28.01; g.p.vx = g.p.vy = 0;
    const e = g.mkEnemy("hollow", 125 * 16, 20 * 16 - 26.01);
    for (let i = 0; i < 180; i++) g.update(1 / 60);
    expect(e.aggro).toBe(false);
    expect(e.x).toBeGreaterThan(118 * 16);
    for (let y = 8; y <= 19; y++) g.set(118, y, 0);
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    expect(e.aggro).toBe(true);
    const x0 = e.x;
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    expect(e.x).toBeLessThan(x0);
  });

  it("crafts several at once and potions restore life", () => {
    const g = new Game(fakeCanvas(), z, 3);
    const planks = recipes(z).find((r) => r.id === "planks")!;
    g.give("wood", 3);
    g.craft(planks, 5);
    expect(g.inv.wood).toBe(0);
    expect(g.inv.planks).toBe(12);
    g.give("elixir", 1);
    g.p.hp = 20;
    g.sel = g.hotbar.indexOf("elixir");
    g.mouse.down = true;
    g.update(1 / 60);
    expect(g.inv.elixir).toBe(0);
    expect(Math.round(g.p.hp)).toBe(80);
  });

  const arena = (seed: number) => {
    const g = new Game(fakeCanvas(), z, seed);
    for (let x = 100; x <= 130; x++) { g.set(x, 20, 3); for (let y = 10; y <= 19; y++) g.set(x, y, 0); }
    g.p.x = 110 * 16; g.p.y = 20 * 16 - 28.01; g.p.vx = g.p.vy = 0;
    g.cam = { x: 0, y: 0 }; g.zoom = 1; g.time = 0.5;
    return g;
  };
  const framesToDig = (tool: "pick" | "shovel_stone" | "pick_stone" | "pick_reishi", tile: number, max = 600) => {
    const g = arena(11);
    g.set(112, 19, tile);
    g.hotbar[0] = tool; g.sel = 0;
    g.mouse = { x: 112 * 16 + 8, y: 19 * 16 + 8, down: true };
    let n = 0;
    while (g.get(112, 19) === tile && n < max) { g.update(1 / 60); n++; }
    return n;
  };

  it("the right tool digs faster and the wrong one slower", () => {
    const soul = framesToDig("pick", 1), shovel = framesToDig("shovel_stone", 1), pick = framesToDig("pick_stone", 1);
    expect(shovel).toBeLessThan(soul);
    expect(pick).toBeGreaterThan(soul);
    expect(framesToDig("pick_stone", 3)).toBeLessThan(framesToDig("pick", 3));
  });

  it("Sekkiseki only breaks with a Reishi Pickaxe or better", () => {
    expect(framesToDig("pick", 8)).toBe(600);
    expect(framesToDig("pick_stone", 8)).toBe(600);
    expect(framesToDig("pick_reishi", 8)).toBeLessThan(600);
  });

  it("tools need a workbench and are made only once", () => {
    const g = arena(12);
    const rc = recipes(z).find((r) => r.id === "pick_stone")!;
    g.give("stone", 20); g.give("wood", 10);
    g.craft(rc);
    expect(g.inv.pick_stone).toBe(0);
    g.set(112, 19, 24);
    g.craft(rc, 5);
    expect(g.inv.pick_stone).toBe(1);
    expect(g.hotbar).toContain("pick_stone");
    g.craft(rc);
    expect(g.inv.pick_stone).toBe(1);
    expect(g.inv.stone).toBe(12);
  });

  it("doors let the player through and keep monsters out", () => {
    const g = arena(13);
    g.set(113, 19, 40); g.set(113, 18, 40);
    const e = g.mkEnemy("hollow", 113 * 16, 20 * 16 - 26.01);
    expect(g.hits(e)).toBe(true);
    g.p.x = 113 * 16;
    expect(g.hits(g.p)).toBe(false);
    g.breakTile(113, 19, 40);
    expect(g.get(113, 18)).toBe(0);
  });

  it("platforms hold the player until they press down", () => {
    const g = arena(14);
    for (let x = 109; x <= 112; x++) g.set(x, 16, 38);
    g.p.y = 14 * 16 - 28.01 - 8;
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    expect(Math.round(g.p.y + g.p.h)).toBe(16 * 16);
    g.keys.add("s");
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    expect(Math.round(g.p.y + g.p.h)).toBe(20 * 16);
  });

  it("every recipe makes something that has a picture", async () => {
    const { iconRects } = await import("../game/icons");
    for (const r of recipes(z)) if (r.item) expect(iconRects(r.item.item).length).toBeGreaterThan(3);
  });
});
