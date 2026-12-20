// The pack (stacks of 100, the hotbar is its first row), slot moves, chests and their tiers, and
// race-specific crafting.
import { describe, expect, it } from "vitest";
import { CAT_RACE, Game, WW, chestCount, chestFrom, recipes, type SaveData } from "../game/engine";
import { Bag, clickCell, STACK } from "../game/bag";
import { ZANPAKUTO } from "../game/zanpakuto";
import { NPCS, QUESTS, greeting, localQuest, questReady, questsOffered } from "../game/story";
import { buildCharacter, type Dice, type Race } from "../game/races";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const z = ZANPAKUTO[0]!;
const dice = { all: 0.99, hybrid: 0.99, partner: 0, trait: 0, power: 0, second: 0 } as unknown as Dice;
const charOf = (races: Race[]) => ({ ...buildCharacter(races[0]!, dice), races, pick: races[0]! });
const make = (...races: Race[]) => new Game(fakeCanvas(), z, 77, undefined, undefined, charOf(races));
const reload = (g: Game) => new Game(fakeCanvas(), z, 77, JSON.parse(JSON.stringify(g.serialize())) as SaveData);
const cellsOf = (g: Game, id: string) => g.bag.cells.filter((c) => c?.id === id);

describe("the pack", () => {
  it("stacks stop at 100, and the next one starts a new stack", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.give("wood", 150);
    expect(g.inv.wood).toBe(150);
    expect(cellsOf(g, "wood").map((c) => c!.n).sort((a, b) => b - a)).toEqual([STACK, 50]);
    g.give("wood", 60);
    expect(cellsOf(g, "wood").map((c) => c!.n).sort((a, b) => b - a)).toEqual([100, 100, 10]);
    // unique things never stack
    g.give("knife", 2);
    expect(cellsOf(g, "knife")).toHaveLength(2);
    expect(cellsOf(g, "knife").every((c) => c!.n === 1)).toBe(true);
  });

  it("using the last of a stack empties its cell: no icon, nothing left to use", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.give("stone", 1);
    const at = g.hotbar.indexOf("stone");
    expect(at).toBeGreaterThanOrEqual(0);
    g.sel = at;
    const tx = Math.floor((g.p.x + 6) / 16) + 2, ty = g.top[tx]! - 1;
    g.mouse = { x: tx * 16 + 8 - g.cam.x, y: ty * 16 + 8 - g.cam.y, down: true };
    g.zoom = 1;
    for (let i = 0; i < 3; i++) g.update(1 / 60);
    expect(g.inv.stone).toBe(0);
    expect(g.hotbar[at]).toBeNull();
    expect(g.snapshot().pack[at]).toBeNull();
  });

  it("the held hotbar stack is the one used up first", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.give("torch", 190); // 200 torches: two full stacks
    const cells = g.bag.cells.map((c, i) => (c?.id === "torch" ? i : -1)).filter((i) => i >= 0);
    g.sel = cells[0]!;
    g.inv.torch -= 5;
    expect(g.bag.cells[cells[0]!]!.n).toBe(95);
  });

  it("dragging, swapping and splitting stacks never makes or loses anything", () => {
    const b = new Bag<string>(Array.from({ length: 6 }, () => null), (id) => (id === "sword" ? 1 : 100));
    b.add("dirt", 80); b.add("stone", 30); b.add("sword", 1);
    const total = () => ["dirt", "stone", "sword"].map((k) => b.count(k));
    const before = total();
    let hand = clickCell(b, 0, null, false); // right click: half the dirt
    expect(hand).toEqual({ id: "dirt", n: 40 });
    hand = clickCell(b, 4, hand, false); // right click on empty: lay down one
    expect(b.cells[4]).toEqual({ id: "dirt", n: 1 });
    hand = clickCell(b, 1, hand, true); // onto stone: swap
    expect(hand).toEqual({ id: "stone", n: 30 });
    hand = clickCell(b, 5, hand, true);
    expect(hand).toBeNull();
    hand = clickCell(b, 1, null, true); // pick the 39 dirt up and merge it back
    hand = clickCell(b, 0, hand, true);
    expect(hand).toBeNull();
    expect(b.cells[0]).toEqual({ id: "dirt", n: 79 });
    expect(total()).toEqual(before);
    // a full stack cannot take more: the hand keeps the rest
    b.add("dirt", 200);
    const before2 = total();
    hand = clickCell(b, 4, null, true);
    hand = clickCell(b, 0, hand, true);
    expect(b.cells[0]!.n).toBe(100);
    expect(b.count("dirt") + (hand?.n ?? 0)).toBe(before2[0]);
  });

  it("moves through the game: hotbar to pack, half stacks, and the cursor always comes back", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.give("dirt", 64);
    const from = g.bag.cells.findIndex((c) => c?.id === "dirt");
    g.slotClick("pack", from, false); // half on the cursor
    expect(g.hand).toEqual({ id: "dirt", n: 32 });
    expect(g.inv.dirt).toBe(64); // what is held still counts
    g.slotClick("pack", 30, true);
    expect(g.bag.cells[30]).toEqual({ id: "dirt", n: 32 });
    g.slotClick("pack", 0, true); // pick up the sword
    expect(g.hand?.id).toBe("sword");
    g.returnHand(); // closing the inventory puts it back
    expect(g.hand).toBeNull();
    expect(g.bag.cells.some((c) => c?.id === "sword")).toBe(true);
    // a save made while something is on the cursor keeps it
    g.slotClick("pack", 30, true);
    const h = reload(g);
    expect(h.inv.dirt).toBe(64);
    expect(h.bag.cells.filter((c) => c?.id === "sword")).toHaveLength(1);
  });

  it("a full pack leaves things on the ground instead of losing them", () => {
    const g = new Game(fakeCanvas(), z, 77);
    for (let i = 0; i < 60; i++) g.give("knife", 1); // 50 cells, some already used
    expect(g.inv.knife).toBeLessThan(60);
    const lying = g.drops.filter((d) => d.item === "knife").reduce((a, d) => a + d.n, 0);
    expect(g.inv.knife + lying).toBe(60);
  });

  it("older saves (item counts and a hotbar) become a pack, with everything where it was", () => {
    const g = new Game(fakeCanvas(), z, 77);
    const s = JSON.parse(JSON.stringify(g.serialize())) as SaveData;
    delete s.pack;
    s.inv = { ...s.inv, stone: 250, torch: 7, knife: 1 };
    s.hotbar = ["sword", "pick", "stone", "knife", null, null, null, null, null, "torch"];
    const h = new Game(fakeCanvas(), z, 77, s);
    expect(h.inv.stone).toBe(250);
    expect(h.hotbar[2]).toBe("stone");
    expect(h.bag.cells[2]!.n).toBe(100);
    expect(h.hotbar[3]).toBe("knife");
    expect(h.hotbar[9]).toBe("torch");
    expect(h.inv.knife).toBe(1);
  });
});

describe("chests", () => {
  const placeChest = (g: Game, tile: number) => {
    const x = Math.floor((g.p.x + 6) / 16) + 1, y = g.top[x]! - 1;
    g.set(x, y, tile);
    return { x, y, key: `living:${y * WW + x}` };
  };

  it("five tiers: 20, 30, 40, 50 and 60 slots, each with its own recipe", () => {
    const rs = recipes(z);
    const sizes: number[] = [];
    [53, 55, 56, 57, 58].forEach((t, i) => {
      const g = new Game(fakeCanvas(), z, 77);
      const { key } = placeChest(g, t);
      g.openChest(key);
      sizes.push(g.snapshot().chest!.cells.length);
      expect(rs.find((r) => r.id === (i ? `chest${i + 1}` : "chest"))).toBeTruthy();
    });
    expect(sizes).toEqual([20, 30, 40, 50, 60]);
    // each tier is made from the one before and rarer things
    expect(rs.find((r) => r.id === "chest3")!.cost.chest2).toBe(1);
    expect(rs.find((r) => r.id === "chest5")!.cost.hogyoku).toBe(1);
  });

  it("open with a right click (even a tap between frames, or a pixel off), close, and the contents stay", () => {
    const g = new Game(fakeCanvas(), z, 77);
    const { x, y, key } = placeChest(g, 53);
    g.zoom = 1;
    g.mouse = { x: x * 16 + 8 - g.cam.x, y: (y - 1) * 16 + 8 - g.cam.y, down: false }; // the block just above it
    g.rightTaps = 1; // pressed and released before this frame
    g.update(1 / 60);
    expect(g.dialog?.kind).toBe("chest");
    g.give("crystal", 30);
    expect(g.stash("crystal", 30)).toBe(true);
    g.closeDialog();
    expect(g.dialog).toBeNull();
    const h = reload(g);
    expect(chestCount(h.chests[key], "crystal")).toBe(30);
    h.openChest(key);
    expect(h.snapshot().chest?.cells.length).toBe(20);
  });

  it("drag between pack and chest, split, shift-click, and a full chest refuses more", () => {
    const g = new Game(fakeCanvas(), z, 77);
    const { key } = placeChest(g, 53);
    g.openChest(key);
    g.give("dirt", 100); g.give("stone", 40);
    const total = (k: "dirt" | "stone") => g.inv[k] + chestCount(g.chests[key], k);
    const dirt = g.bag.cells.findIndex((c) => c?.id === "dirt");
    g.slotClick("pack", dirt, false); // half
    g.slotClick("chest", 3, true);
    expect(g.chests[key]!.cells[3]).toEqual({ id: "dirt", n: 50 });
    const stone = g.bag.cells.findIndex((c) => c?.id === "stone");
    g.slotClick("pack", stone, true, true); // shift-click: straight across
    expect(chestCount(g.chests[key], "stone")).toBe(40);
    g.slotClick("chest", 3, true, true); // and back
    expect(total("dirt")).toBe(100); expect(total("stone")).toBe(40);
    // the sword never goes into a chest
    const sword = g.bag.cells.findIndex((c) => c?.id === "sword");
    g.slotClick("pack", sword, true); g.slotClick("chest", 0, true);
    expect(g.chests[key]!.cells[0]?.id).not.toBe("sword");
    g.returnHand();
    // fill it: 20 stacks of 100, then no more fits
    g.give("sand", 2100);
    expect(g.stash("sand", 2000)).toBe(true);
    expect(g.stash("sand", 1)).toBe(false);
    expect(g.inv.sand + chestCount(g.chests[key], "sand")).toBe(2100);
  });

  it("chests saved before tiers keep everything, even more than fits", () => {
    const c = chestFrom({ name: "Old", items: { stone: 2500, crystal: 3 } }, 20);
    expect(chestCount(c, "stone")).toBe(2500);
    expect(chestCount(c, "crystal")).toBe(3);
    expect(c.cells.length).toBeGreaterThanOrEqual(26);
  });
});

describe("race crafting", () => {
  const cats = (races: Race[]) => new Set(recipes(z, charOf(races)).map((r) => r.cat));
  it("each race has its own categories, and nobody else's", () => {
    const reaper = cats(["reaper"]), hollow = cats(["hollow"]), quincy = cats(["quincy"]);
    for (const c of reaper) if (CAT_RACE[c]) expect(CAT_RACE[c]).toBe("reaper");
    for (const c of hollow) if (CAT_RACE[c]) expect(CAT_RACE[c]).toBe("hollow");
    for (const c of quincy) if (CAT_RACE[c]) expect(CAT_RACE[c]).toBe("quincy");
    expect(hollow.has("zanpakuto") || hollow.has("kido")).toBe(false);
    expect(quincy.has("zanpakuto") || quincy.has("kido")).toBe(false);
    for (const c of ["zanpakuto", "kido", "reaper_gear", "bankai"] as const) expect(reaper.has(c)).toBe(true);
    for (const c of ["hollow_arts", "claws", "masks", "hollow_gear", "res"] as const) expect(hollow.has(c)).toBe(true);
    for (const c of ["bows", "arrows", "quincy_gear", "voll"] as const) expect(quincy.has(c)).toBe(true);
  });
  it("a hybrid gets both races' categories", () => {
    const both = cats(["reaper", "hollow"]);
    for (const c of ["zanpakuto", "kido", "claws", "masks", "res"] as const) expect(both.has(c)).toBe(true);
    expect(both.has("bows")).toBe(false);
  });
  it("a Hollow cannot forge a Soul Reaper recipe, even by asking the engine directly", () => {
    const g = make("hollow");
    const zr = recipes(z).find((r) => r.id === "edge1")!;
    g.give("shard", 50); g.give("stone", 50);
    g.unlocked.add("shikai");
    g.craft(zr);
    expect(g.unlocked.has("edge1")).toBe(false);
  });
});

describe("trees", () => {
  const findTree = (g: Game, want?: (k: string) => boolean) => {
    for (let x = 5; x < WW - 5; x++) for (const t of g.treesIn(x)) if (t.crown && (!want || want(t.kind))) return { x, t };
    return null;
  };
  it("many kinds of tree, each giving its own wood, the same on every visit", () => {
    const kinds = new Set<string>();
    for (const seed of [77, 78, 79]) { const g = new Game(fakeCanvas(), z, seed); for (let x = 5; x < WW - 5; x++) for (const t of g.treesIn(x)) kinds.add(t.kind); }
    for (const k of ["oak", "birch", "bushy", "pine", "snowpine", "dead", "dark"]) expect(kinds).toContain(k);
    const a = new Game(fakeCanvas(), z, 77), b = new Game(fakeCanvas(), z, 77);
    const list = (g: Game) => Array.from({ length: WW }, (_, x) => g.treesIn(x).map((t) => t.kind).join()).join("|");
    expect(list(a)).toBe(list(b));
  });
  it("chopping shakes the tree, felling drops its own wood and the tree falls", () => {
    const g = new Game(fakeCanvas(), z, 77);
    const f = findTree(g, (k) => k === "birch")!;
    expect(f).toBeTruthy();
    g.chop(f.x, f.t.base);
    expect(g.treeShake.has(f.x)).toBe(true);
    g.breakTile(f.x, f.t.base, g.get(f.x, f.t.base));
    expect(g.felled).toHaveLength(1);
    expect(g.felled[0]!.crown).toBe(true);
    expect(g.drops.filter((d) => d.item === "birch_wood").length).toBe(f.t.h);
    expect(g.treesIn(f.x).some((t) => t.top === f.t.top)).toBe(false);
  });
  it("logs can be placed as blocks, and come back as the same wood", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.give("dark_wood", 2);
    const tx = Math.floor((g.p.x + 6) / 16) + 2, ty = g.top[tx]! - 1;
    g.sel = g.hotbar.indexOf("dark_wood"); g.zoom = 1;
    g.mouse = { x: tx * 16 + 8 - g.cam.x, y: ty * 16 + 8 - g.cam.y, down: true };
    for (let i = 0; i < 3; i++) g.update(1 / 60);
    expect(g.get(tx, ty)).toBe(62);
    expect(g.inv.dark_wood).toBe(1);
    g.mouse.down = false; g.update(1 / 60);
    g.breakTile(tx, ty, 62);
    expect(g.drops.some((d) => d.item === "dark_wood")).toBe(true);
  });
  it("leaves fall and drift with the wind, and never pile up past their cap", () => {
    const g = new Game(fakeCanvas(), z, 77);
    for (let i = 0; i < 200; i++) g.addLeaf(g.p.x, g.p.y - 200, ["#3f9c45"]);
    expect(g.leaves.length).toBeLessThanOrEqual(90);
    g.wind = 1;
    const x0 = g.leaves[0]!.x;
    for (let i = 0; i < 60; i++) g.updateTrees(1 / 60);
    expect(g.leaves[0]!.x).toBeGreaterThan(x0);
  });
});

describe("light and caves", () => {
  it("a held torch lights the dark around the player; rock stops light", () => {
    const g = new Game(fakeCanvas(), z, 77);
    const px = Math.floor((g.p.x + 6) / 16), py = Math.floor((g.p.y + 14) / 16);
    g.sel = g.hotbar.indexOf("torch");
    expect(g.heldLight()?.reach).toBeGreaterThan(8);
    const grid = g.spreadLight([[px + 0.5, py + 0.5, 10, 1]], px - 20, px + 20, py - 20, py + 20, 0);
    const gw = 41 + 24, at = (dx: number, dy: number) => grid[(dy + 20 + 12) * gw + (dx + 20 + 12)] ?? 0;
    expect(at(0, 0)).toBeGreaterThan(at(5, 0));
    g.sel = 0;
    expect(g.heldLight()).toBeNull();
  });
  it("new worlds have far fewer cave mouths than old ones, and old worlds keep their shape", () => {
    const mouths = (g: Game) => { let n = 0, last = -10; for (let x = 4; x < WW - 4; x++) { const a: number[] = []; for (let k = -8; k <= 8; k++) a.push(g.top[Math.max(0, Math.min(WW - 1, x + k))]!); a.sort((p, q) => p - q); if (g.top[x]! - a[8]! >= 7) { if (x - last > 2) n++; last = x; } } return n; };
    const fresh = new Game(fakeCanvas(), z, 12);
    const s = JSON.parse(JSON.stringify(fresh.serialize())) as SaveData; delete s.gen; s.diff = [];
    const old = new Game(fakeCanvas(), z, 12, s);
    expect(mouths(fresh)).toBeLessThan(mouths(old) * 0.6);
    expect(old.serialize().gen).toBe(1); // an old world stays an old-shape world
    const again = new Game(fakeCanvas(), z, 12, JSON.parse(JSON.stringify(fresh.serialize())) as SaveData);
    expect(again.tiles.every((t, i) => t === fresh.tiles[i])).toBe(true); // the same world on every load
  });
});

describe("Hollows", () => {
  const spawnMany = (g: Game, n: number, under = false, night = true) => { const kinds = new Set<string>(); for (let i = 0; i < n; i++) { g.enemies = []; g.spawnEnemy(night, under, false, under ? 80 : 0, false); for (const e of g.enemies) kinds.add(e.kind); } return kinds; };
  it("the Living World has many kinds of Hollow, but never Adjuchas, a Menos Grande or a Vasto Lorde", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.day = 6;
    const k = new Set([...spawnMany(g, 400), ...spawnMany(g, 300, true)]);
    for (const want of ["hollow", "flyer", "leaper", "caster", "swordsman", "fishbone", "rift"]) expect(k).toContain(want);
    for (const never of ["adjuchas", "grande", "boss", "menos"]) expect(k.has(never)).toBe(false);
    // even asked for directly, outside a boss summons
    expect(g.mkEnemy("adjuchas", 0, 0).kind).not.toBe("adjuchas");
    expect(g.mkEnemy("grande", 0, 0).kind).toBe("hollow");
    expect(g.mkEnemy("boss", 0, 0).kind).toBe("hollow");
  });
  it("Adjuchas roam Hueco Mundo", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.swap("hueco");
    expect(spawnMany(g, 200)).toContain("adjuchas");
  });
  it("the Menos Grande comes only when called, and it towers over the player", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.time = 0.9; g.story.quests["rift"] = { s: "done", n: 0 };
    g.give("bait", 1);
    expect(g.summon("bait")).toBe(true);
    const m = g.enemies.find((e) => e.kind === "grande")!;
    expect(m).toBeTruthy();
    expect(m.h / g.p.h).toBeGreaterThan(14);
    expect(m.max).toBe(500); // its numbers are the boss's own
  });
  it("a sword Hollow raises its blade before it strikes, so the blow can be seen coming", () => {
    const g = new Game(fakeCanvas(), z, 77);
    const e = g.mkEnemy("swordsman", g.p.x + 40, g.p.y - 6, true);
    e.lost = 99; e.ground = true;
    const hp = g.p.hp;
    let wound = -1, raised = -1;
    for (let i = 0; i < 120 && wound < 0; i++) { g.updateEnemies(1 / 60); if (e.state === 1 && raised < 0) raised = i; if (g.p.hp < hp) wound = i; }
    expect(raised).toBeGreaterThanOrEqual(0);
    expect(wound).toBeGreaterThan(raised + 20); // at least a third of a second of warning
  });
});

describe("characters and zanpakuto", () => {
  it("every Soul Reaper's sealed sword looks the same; Shikai, Bankai and True Bankai each change it", async () => {
    const { bladePix, bladeStyle } = await import("../game/blades");
    const sealed = (zz: (typeof ZANPAKUTO)[number]) => Array.from(bladePix(bladeStyle(zz).shikai, "sealed", "#ffffff", bladeStyle(zz).bankai).data).join();
    const a = ZANPAKUTO[0]!, b = ZANPAKUTO[3]!;
    expect(sealed(a)).toBe(sealed(b));
    const st = bladeStyle(a), s = (stage: "shikai" | "bankai" | "true") => Array.from(bladePix(st.shikai, stage, "#6b3cff", st.bankai).data).join();
    expect(new Set([sealed(a), s("shikai"), s("bankai"), s("true")]).size).toBe(4);
    expect(bladeStyle(ZANPAKUTO.find((q) => q.blade === "Zangetsu")!).shikai).toBe("cleaver");
    expect(bladeStyle(ZANPAKUTO.find((q) => q.blade === "Senbonzakura")!).bankai).toBe("storm");
  });
  it("Bankai changes how the blade fights, not only how hard it hits", () => {
    const swing = (blade: string) => {
      const zz = ZANPAKUTO.find((q) => q.blade === blade)!, g = new Game(fakeCanvas(), zz, 77);
      g.unlocked.add("shikai"); g.unlocked.add("bankai"); g.formId = "bankai"; g.bankai = true; g.p.rei = 999; g.sel = 0;
      g.mouse = { x: 400, y: 0, down: true }; g.update(1 / 60);
      return { dur: g.p.swingDur, shots: g.projs.length };
    };
    const zangetsu = swing("Zangetsu"), sakura = swing("Senbonzakura"), tenken = swing("Tenken");
    expect(zangetsu.dur).toBeLessThan(tenken.dur); // Tensa Zangetsu is far faster
    expect(sakura.shots).toBeGreaterThanOrEqual(5); // a storm of petals with every swing
  });
  it("a guard facing the blow takes most of it; the player falls, then reforms", () => {
    const g = new Game(fakeCanvas(), z, 77);
    g.sel = 0; g.mouse.right = true; for (let i = 0; i < 20; i++) g.update(1 / 60); // held a moment: a block, not a parry
    expect(g.p.block).toBe(true);
    const hp = g.p.hp; g.p.inv = 0;
    g.hurtPlayer(40, g.p.x + 6 + g.p.face * 30);
    expect(hp - g.p.hp).toBeGreaterThan(0);
    expect(hp - g.p.hp).toBeLessThanOrEqual(12);
    g.mouse.right = false; g.update(1 / 60); g.p.inv = 0;
    g.hurtPlayer(1e6, g.p.x + 50);
    expect(g.deadT).toBeGreaterThan(0);
    for (let i = 0; i < 80; i++) g.update(1 / 60);
    expect(g.deadT).toBe(0);
    expect(g.snapshot().dead).not.toBeNull(); // the choice: respawn or the main menu
    g.respawn();
    expect(g.snapshot().dead).toBeNull();
    expect(g.p.hp).toBe(g.hpMax);
  });
});

describe("race stories", () => {
  const talk = (g: Game, id: string) => { g.syncStory(); const n = NPCS.find((q) => q.id === id)!; return greeting(n, g.story); };
  it("people greet each race in their own words, not the same line with a word swapped", () => {
    const lines = (["reaper", "hollow", "quincy"] as const).map((r) => talk(make(r), "urahara"));
    expect(new Set(lines).size).toBe(3);
    expect(lines[1]).toMatch(/Hollow|mask/);
    expect(lines[2]).toMatch(/Quincy/);
    expect(talk(make("reaper", "hollow"), "uryu")).toMatch(/two people|wrong/i);
  });
  it("each race has its own quest giver, quests and forms to awaken", () => {
    const people = (g: Game) => g.npcs.map((n) => n.id);
    const reaper = make("reaper"), hollow = make("hollow"), quincy = make("quincy");
    expect(people(reaper)).toContain("rukia"); expect(people(reaper)).not.toContain("grimmjow");
    expect(people(hollow)).toContain("grimmjow"); expect(people(hollow)).not.toContain("rukia");
    expect(people(quincy)).toContain("ryuken");
    reaper.syncStory(); hollow.syncStory(); quincy.syncStory();
    expect(questsOffered("rukia", reaper.story).map((q) => q.id)).toContain("patrol");
    expect(questsOffered("rukia", hollow.story)).toHaveLength(0);
    expect(questsOffered("grimmjow", hollow.story).map((q) => q.obj.kind)).toContain("kill");
    expect(QUESTS.find((q) => q.id === "res_trial")!.obj).toEqual({ kind: "form", form: "res", name: "Resurrección" });
  });
  it("the same quest has a different name, words and reward for each race", () => {
    const pride = (r: Race) => { const g = make(r); g.syncStory(); return localQuest(QUESTS.find((q) => q.id === "pride")!, g.story); };
    const [a, b, c] = [pride("reaper"), pride("hollow"), pride("quincy")];
    expect(new Set([a.title, b.title, c.title]).size).toBe(3);
    expect(b.reward.some(([i]) => i === "essence")).toBe(true);
    expect(c.reward.some(([i]) => i === "ginto")).toBe(true);
  });
  it("a quest to awaken a form is ready once the form is awakened", () => {
    const g = make("hollow");
    g.syncStory();
    const q = QUESTS.find((x) => x.id === "res_trial")!;
    expect(questReady(q, g.story, g.inv)).toBe(false);
    g.unlocked.add("res"); g.syncStory();
    expect(questReady(q, g.story, g.inv)).toBe(true);
  });
  it("people react when the player is transformed", () => {
    const g = make("reaper");
    const calm = talk(g, "yamamoto");
    g.unlocked.add("bankai"); g.formId = "bankai"; g.bankai = true;
    expect(talk(g, "yamamoto")).not.toBe(calm);
  });
});
