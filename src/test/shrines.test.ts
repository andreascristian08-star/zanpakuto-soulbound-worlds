// The Corrupted Shrines: fifteen at once, each named, each with its own difficulty and its own lasting layout; cleared,
// one falls and rises again somewhere else. Their foes keep pace with the player's level.
import { describe, expect, it } from "vitest";
import { Game, TS, type SaveData } from "../game/engine";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";
import { SHRINE_COUNT, SHRINE_NAMES, breachPower, layoutBreach, layoutSeed, shrineSpot, type Breach } from "../game/dungeons";
import { WATER } from "../game/blocks";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice: Dice = { all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4 };
const make = (save?: SaveData, seed = 101) => { const c = buildCharacter("reaper", dice); const g = new Game(fakeCanvas(), primaryOf(c), seed, save, undefined, c); g.paused = false; g.enemies = []; g.eliteChance = 0; g.spawnEnemy = () => {}; return g; };
const step = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
const shape = (g: Game) => { const d = g.dungeon!; return `${d.w}:${d.rooms.map((r) => `${r.kind}${r.x0}-${r.floor}-${r.ceil}`).join(",")}:${d.mods.join(",")}`; };
const go = (g: Game, i: number) => { const rm = g.dungeon!.rooms[i]!; g.p.x = (rm.x0 + 4) * TS; g.p.y = (rm.floor - 3) * TS; g.p.vx = g.p.vy = 0; step(g, 0.1); };
const win = (g: Game, i: number) => { go(g, i); const rm = g.dungeon!.rooms[i]!; rm.lanterns.forEach((_, li) => g.dungeonUse("lantern", `${i}:${li}`)); for (const e of g.enemies) if (e.room === i) e.hp = 0; step(g, 0.2); };

describe("fifteen named shrines", () => {
  it("fifteen stand in the world at once, one of each name, each 1 to 3 stars, on dry open ground", () => {
    const g = make(), list = g.shrines();
    expect(list.length).toBe(SHRINE_COUNT);
    expect(new Set(list.map((b) => b.name)).size).toBe(15);
    expect([...new Set(list.map((b) => b.name))].sort()).toEqual([...SHRINE_NAMES].sort());
    for (const b of list) {
      expect([1, 2, 3]).toContain(b.stars);
      for (let dy = -10; dy <= 1; dy++) expect(g.get(b.x, b.y + dy)).not.toBe(WATER);
      expect(g.solid(b.x, b.y)).toBe(false); expect(g.solid(b.x, b.y + 2)).toBe(true); // standing on the ground
    }
    const stars = new Set<number>(); for (let s = 1; s < 40; s++) for (let i = 0; i < 15; i++) stars.add(shrineSpot(s, i, 0).stars);
    expect([...stars].sort()).toEqual([1, 2, 3]);
  });
  it("every player of a world sees the same shrines in the same places", () => {
    const a = make(), b = make();
    expect(a.shrines().map((s) => `${s.id}@${s.x},${s.y}*${s.stars}`)).toEqual(b.shrines().map((s) => `${s.id}@${s.x},${s.y}*${s.stars}`));
  });
  it("each shrine is built its own way, whatever its name", () => {
    const g = make(), shapes = new Set<string>();
    for (const b of g.shrines()) { const l = layoutBreach(b, layoutSeed(b, 0), 260); shapes.add(`${l.w}:${l.rooms.map((r) => `${r.kind}${r.x1 - r.x0}/${r.ceil}`).join(",")}`); }
    expect(shapes.size).toBe(15);
  });
});

describe("a shrine keeps its shape until it is cleared", () => {
  it("leave part-way and come back: the same layout, the rooms you won still won, their doors open", () => {
    const g = make(), b = g.shrines()[0]!;
    expect(g.enterBreach(b)).toBe(true);
    const first = shape(g);
    win(g, 1);
    expect(g.dungeon!.rooms[1]!.done).toBe(true);
    g.exitBreach();
    expect(g.prog.breaches.inside[b.id]?.rooms).toContain(1);
    const again = make(JSON.parse(JSON.stringify(g.serialize())) as SaveData); // even after saving and loading
    again.enterBreach(again.shrines()[0]!);
    expect(shape(again)).toBe(first);
    const rm = again.dungeon!.rooms[1]!, gate = rm.gate!;
    expect(rm.done).toBe(true); expect(again.get(gate.x, gate.y0 + 1)).toBe(0);
    expect(again.dungeon!.rooms[2]!.done).toBe(false);
  });
  it("cleared: it collapses, and a shrine of the same name rises somewhere else with a new layout", () => {
    const g = make(), b = g.shrines()[3]!, slot = b.slot!;
    g.enterBreach(b);
    const first = shape(g);
    const main = g.dungeon!.rooms.filter((r) => r.kind !== "hidden");
    for (let i = 1; i < main.length; i++) win(g, g.dungeon!.rooms.indexOf(main[i]!));
    expect(g.dungeon!.done).toBe(true);
    g.exitBreach(true);
    expect(g.shrineGens[slot]).toBe(1);
    expect(g.vanishing.length).toBe(1);
    const nb = g.shrineAt(slot)!;
    expect(nb.name).toBe(b.name); expect(nb.id).not.toBe(b.id); expect(Math.abs(nb.x - b.x)).toBeGreaterThan(30);
    expect(g.shrines().length).toBe(15); expect(g.shrines().some((s) => s.id === b.id)).toBe(false);
    expect(g.prog.breaches.inside[b.id]).toBeUndefined();
    g.enterBreach(nb); expect(shape(g)).not.toBe(first);
    step(g, 3); expect(g.vanishing.length).toBe(0); // the collapse plays, then it is gone
    const again = make(JSON.parse(JSON.stringify(g.serialize())) as SaveData);
    expect(again.shrineGens[slot]).toBe(1); expect(again.shrineAt(slot)!.id).toBe(nb.id);
  });
  it("a stale fall (another player already cleared it) changes nothing", () => {
    const g = make();
    expect(g.applyShrineFall(2, 5)).toBe(false); expect(g.applyShrineFall(2, 0)).toBe(true); expect(g.applyShrineFall(2, 0)).toBe(false);
    expect(g.shrineGens[2]).toBe(1);
  });
});

describe("difficulty that keeps pace", () => {
  it("foes grow with the player's level and with each star", () => {
    const b = (stars: 1 | 2 | 3): Breach => ({ id: "x", realm: "living", x: 0, y: 0, kind: "shrine", hidden: false, tier: stars, stars, name: "x" });
    expect(breachPower(b(1), 40).hp).toBeGreaterThan(breachPower(b(1), 1).hp * 4);
    expect(breachPower(b(1), 40).dmg).toBeGreaterThan(breachPower(b(1), 1).dmg * 2.5);
    for (const lv of [1, 20, 60]) { expect(breachPower(b(2), lv).hp).toBeGreaterThan(breachPower(b(1), lv).hp); expect(breachPower(b(3), lv).hp).toBeGreaterThan(breachPower(b(2), lv).hp); expect(breachPower(b(3), lv).dmg).toBeGreaterThan(breachPower(b(1), lv).dmg); }
  });
  it("in a shrine, a late-game player meets foes with far more life, who hit harder", () => {
    const low = make(), high = make(), sb = low.shrines()[0]!;
    high.rpg.level = 50;
    for (const g of [low, high]) { g.enterBreach(sb); const i = g.dungeon!.rooms.findIndex((r) => r.kind === "foes" || r.kind === "guardian" || r.kind === "heart"); go(g, i); }
    const hp = (g: Game) => Math.max(...g.enemies.filter((e) => e.room !== undefined).map((e) => e.max));
    expect(hp(high)).toBeGreaterThan(hp(low) * 4);
    expect(high.enemies.find((e) => e.room !== undefined)!.pw!).toBeGreaterThan(low.enemies.find((e) => e.room !== undefined)!.pw! * 2);
  });
});

describe("scattered breaches move on too", () => {
  it("a cleared breach closes with the collapse and another opens elsewhere in its stretch, with a new layout", () => {
    const g = make(), b = g.breachesNear(Math.floor(g.p.x / TS), 3000).find((q) => q.slot === undefined && !q.hidden)!;
    g.p.x = b.x * TS; g.p.y = (b.y - 1) * TS; g.enterBreach(b);
    const first = shape(g);
    const main = g.dungeon!.rooms.filter((r) => r.kind !== "hidden");
    for (let i = 1; i < main.length; i++) win(g, g.dungeon!.rooms.indexOf(main[i]!));
    g.exitBreach(true);
    const key = `${b.realm}:${Math.floor(b.x / 140)}`;
    expect(g.breachGens[key]).toBe(1); expect(g.vanishing.length).toBe(1);
    const now = g.breachesNear(b.x, 200).filter((q) => q.slot === undefined && Math.floor(q.x / 140) === Math.floor(b.x / 140));
    expect(now.length).toBe(1); expect(now[0]!.id).not.toBe(b.id);
    g.enterBreach(now[0]!); expect(shape(g)).not.toBe(first);
    const again = make(JSON.parse(JSON.stringify(g.serialize())) as SaveData);
    expect(again.breachGens[key]).toBe(1);
  });
});

describe("foes stay in their rooms", () => {
  it("every foe of every room appears inside its room, under its ceiling, never in the hidden chamber above", () => {
    const g = make();
    g.maxHp = 1e9; g.p.hp = 1e9;
    for (const b of g.shrines().slice(0, 8)) {
      g.enterBreach(b);
      const d = g.dungeon!;
      d.rooms.forEach((rm, i) => {
        if (rm.kind === "hidden" || rm.kind === "entry") return;
        go(g, i);
        for (const e of g.enemies.filter((q) => q.room === i)) {
          expect(e.y + e.h, `${b.name} room ${i}`).toBeGreaterThan(rm.ceil * TS);
          expect(e.y + e.h).toBeLessThanOrEqual(rm.floor * TS + 1);
        }
        for (const e of g.enemies) if (e.room === i) e.hp = 0;
        step(g, 0.1);
      });
      g.exitBreach(false, true); g.enemies = [];
    }
  });
});
