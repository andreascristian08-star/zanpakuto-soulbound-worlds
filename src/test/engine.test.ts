import { describe, expect, it } from "vitest";
import { Game, recipes, type SaveData } from "../game/engine";
import { BOSSES, KEY_BOSSES, NPCS, QUESTS } from "../game/story";
import { ZANPAKUTO } from "../game/zanpakuto";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const z = ZANPAKUTO[0]!;

describe("game engine", () => {
  it("survives a long fight with every ability and the boss", () => {
    const g = new Game(fakeCanvas(), z, 1234);
    g.vw = 640; g.vh = 400;
    for (const r of recipes(z)) if (r.ability) g.unlocked.add(r.ability);
    g.time = 0.9; g.day = 4; g.invasion = true;
    g.story.quests["rift"] = { s: "done", n: 0 };
    g.give("bait", 1);
    g.sel = g.hotbar.indexOf("bait");
    g.mouse = { x: 700, y: 300, down: true };
    g.update(1 / 60);
    expect(g.enemies.some((e) => e.kind === "grande")).toBe(true);
    expect(g.snapshot().boss?.name).toBe("Menos Grande");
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
    g.give("shard", 9); g.rpg.level = 20; g.unlocked.add("shikai"); g.maxHp = 140; g.day = 3; // Shikai opens at level 20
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
    g.bag.cells[0] = { id: tool, n: 1 }; g.bag.touch(); g.sel = 0;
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

  const use = (g: Game, item: "bait" | "horn") => { g.give(item, 1); g.sel = g.hotbar.indexOf(item); g.mouse = { x: 0, y: 0, down: false }; g.update(1 / 60); g.mouse.down = true; g.update(1 / 60); g.mouse.down = false; };
  const body = (x: number, y: number) => ({ x, y, w: 12, h: 28, vx: 0, vy: 0, ground: false });

  it("bosses can only be called in story order, in their own realm", () => {
    expect(BOSSES.map((b) => b.id)).toEqual(["menos", "kyoru", "fischer", "living4", "vasto"]);
    const g = new Game(fakeCanvas(), z, 21);
    g.time = 0.9;
    use(g, "bait");
    expect(g.enemies.some((e) => e.boss)).toBe(false); // the crater quest comes first
    expect(g.inv.bait).toBe(1);
    use(g, "horn");
    expect(g.enemies.some((e) => e.boss)).toBe(false); // the Vasto Lorde waits for the Menos Grande to fall
    g.story.quests["rift"] = { s: "done", n: 0 };
    g.time = 0.5; g.sel = g.hotbar.indexOf("bait"); g.mouse.down = true; g.update(1 / 60); g.mouse.down = false; g.update(1 / 60);
    expect(g.enemies.some((e) => e.boss)).toBe(false); // only at night
    g.time = 0.9; g.cds = {}; g.mouse.down = true; g.update(1 / 60);
    const boss = g.enemies.find((e) => e.boss === "menos");
    expect(boss?.max).toBe(BOSSES[0]!.hp);
    boss!.hp = 0; g.updateEnemies(1 / 60);
    expect(g.story.bosses).toEqual(["menos"]);
    g.story.realms.push("hueco");
    use(g, "horn");
    expect(g.enemies.some((e) => e.boss)).toBe(false); // right order now, but wrong realm
  });

  it("a quest is taken once, finished once and pays once, and that survives saving", () => {
    const g = new Game(fakeCanvas(), z, 22);
    expect(g.accept("rift")).toBe(false); // nobody to take it from
    g.dialog = { kind: "talk", id: "urahara" };
    expect(g.accept("rift")).toBe(true);
    expect(g.accept("rift")).toBe(false);
    expect(g.complete("rift")).toBe(false); // crater not found yet
    g.story.found.push("living:rift");
    const before = g.inv.shard;
    expect(g.complete("rift")).toBe(true);
    expect(g.inv.shard).toBe(before + 8);
    expect(g.complete("rift")).toBe(false);
    expect(g.accept("rift")).toBe(false);
    const h = new Game(fakeCanvas(), z, 22, JSON.parse(JSON.stringify(g.serialize())) as SaveData);
    h.dialog = { kind: "talk", id: "urahara" };
    expect(h.story.quests["rift"]?.s).toBe("done");
    expect(h.accept("rift")).toBe(false);
    expect(h.inv.shard).toBe(before + 8);
  });

  it("kill quests count the right enemies and hand-ins take the materials", () => {
    const g = new Game(fakeCanvas(), z, 23);
    g.dialog = { kind: "talk", id: "uryu" };
    g.accept("pride");
    g.mkEnemy("hollow", g.p.x + 300, g.p.y).hp = 0;
    g.updateEnemies(1 / 60);
    expect(g.story.quests["pride"]?.n).toBe(1);
    g.dialog = { kind: "talk", id: "chad" };
    g.accept("weight");
    g.give("crystal", 7);
    expect(g.complete("weight")).toBe(false);
    g.give("crystal", 3);
    expect(g.complete("weight")).toBe(true);
    expect(g.inv.crystal).toBe(2);
    expect(g.inv.thread).toBe(1);
  });

  it("quest materials come from quests and nowhere else", () => {
    const only = ["sigil", "butterfly", "thread", "seal"];
    for (const r of recipes(z)) if (r.item) expect(only).not.toContain(r.item.item);
    for (const b of BOSSES) for (const [item] of b.drops) expect(only).not.toContain(item);
    for (const item of only) expect(QUESTS.some((q) => q.reward.some(([i]) => i === item))).toBe(true);
    const rs = recipes(z);
    expect(rs.find((r) => r.id === "altar")!.cost.sigil).toBe(1);
    expect(rs.find((r) => r.id === "royal")!.cost.thread).toBeGreaterThan(0);
    expect(rs.find((r) => r.id === "edge4")!.cost.seal).toBe(1);
  });

  it("a Garganta Key, fused from every Living World boss fragment, carries you to Hueco Mundo and back", () => {
    const g = new Game(fakeCanvas(), z, 24);
    const tx = Math.floor(g.p.x / 16), ty = Math.floor(g.p.y / 16);
    const keyR = recipes(z).find((r) => r.id === "gkey")!, altarR = recipes(z).find((r) => r.id === "altar")!;
    expect(Object.keys(keyR.cost).sort()).toEqual(KEY_BOSSES.map((b) => b.fragment).sort()); // one fragment from each boss
    // fragments come from those bosses alone: no recipe makes one, and no ordinary enemy drops one
    for (const r of recipes(z)) expect(r.item?.item.startsWith("frag_")).toBeFalsy();
    for (const b of BOSSES) for (const [item] of b.drops) expect(item.startsWith("frag_")).toBe(false);
    expect(g.travel("hueco", true)).toBe(false); // no key
    g.set(tx + 1, ty, 48); // an old Garganta someone placed: sealed without a key
    expect(g.travelBlock("hueco")).toMatch(/Garganta Key/);
    g.set(tx + 1, ty, 0);
    // beat every boss: each leaves its fragment
    for (const b of KEY_BOSSES) g.reward({ kind: "boss", max: b.hp, x: g.p.x, y: g.p.y, w: 10, h: 10, boss: b.id });
    for (const b of KEY_BOSSES) expect(g.inv[b.fragment!]).toBe(1);
    g.give("sigil", 1); g.give("sekki", 12); g.give("crystal", 8); g.give("mask", 6);
    g.set(tx + 2, ty, 10); g.craft(altarR); expect(g.inv.altar).toBe(1);
    g.set(tx + 3, ty, 54); g.craft(keyR);
    expect(g.inv.gkey).toBe(1);
    for (const b of KEY_BOSSES) expect(g.inv[b.fragment!]).toBe(0); // the fragments are spent
    const home = [g.p.x, g.p.y];
    expect(g.useKey()).toBe(true);
    expect(g.realm).toBe("hueco");
    expect(g.inv.gkey).toBe(1); // the key stays: use it as often as you like
    const bx = Math.floor(g.p.x / 16) + 4, by = g.top[bx] ?? 0, was = g.get(bx, by);
    g.breakTile(bx, by, was);
    const h = new Game(fakeCanvas(), z, 24, JSON.parse(JSON.stringify(g.serialize())) as SaveData);
    expect(h.realm).toBe("hueco");
    expect(h.get(bx, by)).toBe(0);
    expect(h.inv.gkey).toBe(1);
    expect(h.useKey()).toBe(true);
    expect(h.realm).toBe("living");
    expect([h.p.x, h.p.y]).toEqual(home);
    expect(h.travelBlock("soul", true)).toMatch(/No key opens Soul Society/);
  });

  it("Soul Society opens only through its own gates, and only after the desert's king", () => {
    for (const seed of [24, 25, 26]) {
      const g = new Game(fakeCanvas(), z, seed);
      const gates = g.sites.living!.filter((s) => s.kind === "senkaimon");
      expect(gates.length).toBe(3);
      const s0 = gates[0]!;
      expect(g.get(s0.x + 4, s0.y - 1)).toBe(49); // the gate stands on its dais
      expect(g.get(s0.x + 1, s0.y - 1)).toBe(47); // with a stone explaining it
      g.p.x = (s0.x + 4) * 16; g.p.y = (s0.y - 1) * 16 - 14;
      expect(g.gateNear()).toBe(true);
      expect(g.travelBlock("soul")).toMatch(/Vasto Lorde/); // sealed until then
      g.story.bosses.push("menos", "kyoru", "fischer", "vasto");
      g.give("gkey", 1);
      expect(g.travelBlock("soul", true)).not.toBeNull(); // the key cannot get round the gates
      // a Senkaimon the player builds is not one of Soul Society's: it never opens
      const fx = Math.floor(g.p.x / 16) + 30, fy = g.top[fx]! - 1;
      g.set(fx, fy, 49); g.p.x = fx * 16; g.p.y = fy * 16 - 14;
      expect(g.travelBlock("soul")).toMatch(/not raised by Soul Society/);
      g.p.x = (s0.x + 4) * 16; g.p.y = (s0.y - 1) * 16 - 14;
      expect(g.travel("soul")).toBe(true);
      expect(g.realm).toBe("soul");
      expect(g.gateNear()).toBe(true); // a gate home stands at the arrival
      expect(g.sites.soul!.some((s) => s.kind === "senkaimon")).toBe(true);
      expect(g.travel("living")).toBe(true);
      g.give("butterfly", 1);
      expect(g.nearestGate()).toMatch(/Senkaimon|gate in front/);
    }
  });

  it("the gates stand apart from every other place", () => {
    const g = new Game(fakeCanvas(), z, 4242);
    const sites = g.sites.living!.filter((s) => s.kind !== "senkaimon");
    // gates are laid out last, with dice of their own, so older places keep their spots; and they never crowd them
    for (const s of g.sites.living!.filter((q) => q.kind === "senkaimon")) for (const o of sites) if (Math.abs(o.y - s.y) < 20) expect(s.x + s.w + 8 <= o.x || o.x + o.w + 8 <= s.x).toBe(true); // (places deep underground may sit below)
  });

  it("everyone stands somewhere open, and the key people are always there", () => {
    for (const seed of [31, 32, 33]) {
      const g = new Game(fakeCanvas(), z, seed);
      for (const realm of ["living", "hueco", "soul"] as const) {
        if (realm !== "living") g.swap(realm);
        const here = g.npcs.map((n) => n.id);
        for (const def of NPCS) if (def.realm === realm && def.key) expect(here).toContain(def.id);
        for (const n of g.npcs) {
          expect(g.hits(body(n.x, n.y)), `${n.id} in ${realm} seed ${seed}`).toBe(false);
          expect(g.hits(body(n.x, n.y + 2)), `${n.id} floats`).toBe(true);
        }
        expect(g.hits(body(g.spawn.x, g.spawn.y))).toBe(false);
      }
    }
  });

  it("a world saved before this expansion still loads, keeps its changes and gains the new places", () => {
    const g = new Game(fakeCanvas(), z, 41);
    const idx = 200 * 900 + 100;
    const old = { ...g.serialize(), v: 1, deco: undefined, realm: undefined, realms: undefined, story: undefined, at: undefined, beds: undefined, diff: [idx, 0] } as unknown as SaveData;
    const h = new Game(fakeCanvas(), z, 41, JSON.parse(JSON.stringify(old)) as SaveData);
    expect(h.tiles[idx]).toBe(0);
    expect(h.npcs.some((n) => n.id === "urahara")).toBe(true);
    const k = new Game(fakeCanvas(), z, 41, JSON.parse(JSON.stringify(h.serialize())) as SaveData);
    expect(Array.from(k.tiles)).toEqual(Array.from(h.tiles));
  });
});
