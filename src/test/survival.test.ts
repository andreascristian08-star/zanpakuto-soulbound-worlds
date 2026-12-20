// Falling and coming back, crates of belongings, dropping things, futons and sleep, and sealed shrines.
import { describe, expect, it } from "vitest";
import { CRATE_LIFE, Game, TS, type SaveData } from "../game/engine";
import { DEATH_CRATE, FUTON_R } from "../game/blocks";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice: Dice = { all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4 };
const make = (save?: SaveData) => { const c = buildCharacter("reaper", dice); const g = new Game(fakeCanvas(), primaryOf(c), 101, save, undefined, c); g.paused = false; g.enemies = []; g.eliteChance = 0; g.spawnEnemy = () => {}; return g; };
const step = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
const die = (g: Game) => { g.p.inv = 0; g.hurtPlayer(1e7, g.p.x + 40); step(g, 1.5); };
const near = (f: { x: number; y: number }) => ({ x: (f.x - 1) * TS, y: (f.y - 1) * TS });
const floorNear = (g: Game) => { const x = Math.floor((g.p.x + 6) / TS) + 3; for (let k = 0; k < 40; k++) { const xx = x + k, y = (g.topAt(xx) ?? 60) - 1, y2 = (g.topAt(xx + 1) ?? 60) - 1; if (y === y2 && g.get(xx, y) === 0 && g.get(xx + 1, y) === 0) return { x: xx, y }; } throw new Error("no floor"); };

describe("falling", () => {
  it("everything but the soul-bound weapon goes into a crate with your name where you fell; you choose to come back", () => {
    const g = make(); g.give("stone", 30); g.give("crystal", 5);
    const at = { x: g.p.x, y: g.p.y };
    die(g);
    expect(g.snapshot().dead).toEqual({ bed: false });
    expect(g.inv.stone).toBe(0); expect(g.inv.crystal).toBe(0);
    expect(g.bag.cells.some((c) => c?.id === "sword")).toBe(true); // the zanpakuto stays
    expect(g.crates.length).toBe(1);
    const cr = g.crates[0]!;
    expect(g.get(cr.x, cr.y)).toBe(DEATH_CRATE);
    expect(Math.abs(cr.x * TS - at.x)).toBeLessThan(5 * TS);
    expect(g.chests[cr.key]!.name).toBe("Your belongings");
    expect(g.chests[cr.key]!.cells.some((c) => c?.id === "stone" && c.n === 30)).toBe(true);
    g.respawn();
    expect(g.snapshot().dead).toBeNull();
    expect(g.p.x).toBe(g.spawn.x);
  });
  it("the crate crumbles after a minute, and what was in it is gone", () => {
    const g = make(); g.give("stone", 30); die(g); g.respawn();
    const cr = g.crates[0]!;
    step(g, CRATE_LIFE - 2); expect(g.get(cr.x, cr.y)).toBe(DEATH_CRATE);
    step(g, 3);
    expect(g.get(cr.x, cr.y)).not.toBe(DEATH_CRATE); expect(g.chests[cr.key]).toBeUndefined(); expect(g.crates.length).toBe(0);
  });
  it("a fallen player saved and loaded comes back at their spawn, alive", () => {
    const g = make(); die(g);
    const again = make(JSON.parse(JSON.stringify(g.serialize())) as SaveData);
    expect(again.p.hp).toBeGreaterThan(0); expect(Math.round(again.p.x)).toBe(Math.round(g.spawn.x));
  });
});

describe("dropping things", () => {
  it("drop a stack from the inventory; it cannot be picked straight back up; the zanpakuto cannot be dropped", () => {
    const g = make(); g.give("stone", 12);
    const i = g.bag.cells.findIndex((c) => c?.id === "stone");
    g.hand = g.bag.cells[i]!; g.bag.cells[i] = null; g.bag.touch();
    expect(g.dropHand()).toBe(true);
    expect(g.inv.stone).toBe(0); expect(g.drops.some((d) => d.item === "stone" && d.n === 12)).toBe(true);
    step(g, 1); expect(g.inv.stone).toBe(0);
    const s = g.bag.cells.findIndex((c) => c?.id === "sword");
    g.hand = g.bag.cells[s]!; g.bag.cells[s] = null; g.bag.touch();
    expect(g.dropHand()).toBe(false); g.returnHand();
    expect(g.bag.cells.some((c) => c?.id === "sword")).toBe(true);
  });
});

describe("futons", () => {
  it("two blocks wide; breaking either half takes the whole futon", () => {
    const g = make(), f = floorNear(g); g.give("bed", 1);
    expect(g.hostPlace(f.x, f.y, "bed", near(f)).ok).toBe(true);
    expect(g.get(f.x + 1, f.y)).toBe(FUTON_R);
    g.breakTile(f.x + 1, f.y, FUTON_R);
    expect(g.get(f.x, f.y)).toBe(0); expect(g.drops.some((d) => d.item === "bed")).toBe(true);
  });
  it("right click sets your spawn; you come back there when you fall", () => {
    const g = make(), f = floorNear(g); g.hostPlace(f.x, f.y, "bed", near(f));
    g.time = 0.4; g.useFuton(f.x, f.y);
    expect(g.sleeping).toBeNull(); expect(g.bedSet).toBe(true);
    g.p.x += 400; die(g); g.respawn();
    expect(Math.floor((g.p.x + 6) / TS)).toBe(f.x);
  });
  it("sleep at night: the night passes and you wake at dawn; moving gets you up", () => {
    const g = make(), f = floorNear(g); g.hostPlace(f.x, f.y, "bed", near(f));
    g.time = 0.8; const day = g.day;
    g.useFuton(f.x, f.y); expect(g.sleeping).not.toBeNull();
    step(g, 2.5);
    expect(g.sleeping).toBeNull(); expect(g.day).toBe(day + 1); expect(g.isNight()).toBe(false);
    g.time = 0.8; g.useFuton(f.x, f.y); g.keys.add("d"); step(g, 0.1); g.keys.delete("d");
    expect(g.sleeping).toBeNull(); expect(g.isNight()).toBe(true);
  });
});

describe("sealed shrines", () => {
  it("no way out until the heart falls; falling inside casts you out with your progress kept", () => {
    const g = make(), b = g.shrines()[0]!;
    g.p.x = b.x * TS; g.p.y = (b.y - 1) * TS; g.enterBreach(b); // at the shrine's mouth
    g.dungeonUse("bexit", "sealed");
    expect(g.dungeon).not.toBeNull();
    const i = g.dungeon!.rooms.findIndex((r) => r.kind === "foes" || r.kind === "puzzle" || r.kind === "guardian");
    const rm = g.dungeon!.rooms[i]!; g.p.x = (rm.x0 + 4) * TS; g.p.y = (rm.floor - 3) * TS; step(g, 0.1);
    rm.lanterns.forEach((_, li) => g.dungeonUse("lantern", `${i}:${li}`)); for (const e of g.enemies) if (e.room === i) e.hp = 0; step(g, 0.2);
    g.give("stone", 5); die(g);
    expect(g.dungeon).toBeNull(); expect(g.crates.length).toBe(1); // the crate is by the shrine's mouth, out in the world
    expect(Math.abs(g.crates[0]!.x - b.x)).toBeLessThan(6);
    g.respawn(); g.enterBreach(b);
    expect(g.dungeon!.rooms[i]!.done).toBe(true);
    expect(g.shrineProg[b.id] ?? []).toContain(i);
  });
});
