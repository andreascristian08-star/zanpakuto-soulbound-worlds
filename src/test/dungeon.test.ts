// Spiritual Breaches, spiritual sensing and elite foes.
import { describe, expect, it } from "vitest";
import { Game, TS } from "../game/engine";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";
import { BREACH, DOOR_W, DOOR_H, KINDS_OF, MODS, breachesIn, layoutBreach, type Breach } from "../game/dungeons";
import { ELITE_HP } from "../game/combat";
import { progFrom } from "../game/progress";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice = (o: Partial<Dice> = {}): Dice => ({ all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4, ...o });
const make = (race: "reaper" | "hollow" | "quincy" = "reaper", seed = 101) => {
  const c = buildCharacter(race, dice());
  const g = new Game(fakeCanvas(), primaryOf(c), seed, undefined, undefined, c);
  g.paused = false; g.enemies = []; g.eliteChance = 0;
  return g;
};
const step = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
const someBreach = (g: Game, hidden?: boolean): Breach => {
  const list = g.breachesNear(Math.floor(g.p.x / TS), 1500).filter((b) => hidden === undefined || b.hidden === hidden);
  expect(list.length).toBeGreaterThan(0);
  return list[0]!;
};
/** Stand inside room i of the breach. */
const goTo = (g: Game, i: number) => { const rm = g.dungeon!.rooms[i]!; g.p.x = (rm.x0 + 3) * TS; g.p.y = (rm.floor - 2) * TS; g.p.vx = g.p.vy = 0; step(g, 0.1); };
const clearRoom = (g: Game, i: number) => {
  goTo(g, i);
  const rm = g.dungeon!.rooms[i]!;
  rm.lanterns.forEach((_, li) => g.dungeonUse("lantern", `${i}:${li}`));
  for (const e of g.enemies) if (e.room === i) e.hp = 0;
  step(g, 0.2);
};

describe("breach placement", () => {
  it("every player of a world finds the same breaches in the same places; some are hidden", () => {
    const a = make(), b = make("hollow");
    const la = a.breachesNear(0, 1500), lb = b.breachesNear(0, 1500);
    expect(la.length).toBeGreaterThan(3);
    expect(la.map((q) => q.id)).toEqual(lb.map((q) => q.id));
    expect(la.some((q) => q.hidden)).toBe(true);
    expect(la.every((q) => KINDS_OF.living.includes(q.kind) || (q.kind === "shrine" && !!q.name))).toBe(true);
    // digging a breach's ground away does not move it
    const q = la[0]!;
    (a as unknown as { breachCache: Map<string, unknown> }).breachCache = new Map();
    for (let y = q.y; y < q.y + 4; y++) a.set(q.x, y, 0);
    expect(a.breachesNear(0, 1500).map((x) => x.id)).toEqual(la.map((x) => x.id));
  });
  it("each realm has its own kinds of breach", () => {
    const top = () => 60, air = (_x: number, y: number) => y < 60 || (y > 90 && y < 94);
    for (const realm of ["living", "hueco", "soul"] as const) {
      const list = breachesIn(7, realm, -3000, 3000, top, air);
      expect(list.length).toBeGreaterThan(5);
      expect(list.every((b) => KINDS_OF[realm].includes(b.kind) && BREACH[b.kind].realm === realm)).toBe(true);
    }
  });
  it("the inside is laid out anew on every run: entrance first, the heart last, one or two modifiers", () => {
    const b: Breach = { id: "t", realm: "living", x: 100, y: 50, kind: "shrine", hidden: false, tier: 2 };
    const shapes = new Set<string>();
    for (let run = 0; run < 12; run++) {
      const l = layoutBreach(b, run, 260);
      expect(l.rooms[0]!.kind).toBe("entry");
      expect(l.rooms.filter((r) => r.kind !== "hidden").at(-1)!.kind).toBe("heart");
      expect(l.rooms.some((r) => r.kind === "treasure")).toBe(true);
      expect(l.mods.length).toBeGreaterThanOrEqual(1); expect(l.mods.length).toBeLessThanOrEqual(2);
      expect(new Set(l.mods).size).toBe(l.mods.length);
      for (const m of l.mods) expect(MODS[m]).toBeDefined();
      for (const r of l.rooms) if (r.gate && !r.done) expect(l.tiles[r.gate.y0 * l.w + r.gate.x]).not.toBe(0); // closed until cleared
      shapes.add(l.rooms.map((r) => r.kind).join(",") + l.mods.join(","));
    }
    expect(shapes.size).toBeGreaterThan(6);
  });
  it("every doorway is at least 3 blocks wide and 4 high above its floor, with no step up taller than 2", () => {
    for (const kind of Object.keys(BREACH) as Breach["kind"][]) for (const tier of [1, 2, 3]) for (let run = 0; run < 25; run++) {
      const l = layoutBreach({ id: "t", realm: "living", x: 100 + run, y: 50, kind, hidden: false, tier }, run, 260);
      const air = (x: number, y: number) => l.tiles[y * l.w + x] === 0 || l.tiles[y * l.w + x] === BREACH[kind].gate;
      const floorAt = (x: number, from: number) => { let y = from; while (air(x, y)) y++; return y; };
      const rooms = l.rooms.filter((r) => r.kind !== "hidden");
      for (let i = 0; i < rooms.length - 1; i++) {
        const r = rooms[i]!, g = r.gate!;
        expect(g.x).toBe(r.x1);
        let prev = r.floor;
        for (let x = g.x - 1; x <= g.x + DOOR_W; x++) {
          const f = floorAt(x, g.y0);
          expect(prev - f, `${kind} t${tier} run ${run} door ${i} col ${x}`).toBeLessThanOrEqual(2); // never a climb over 2
          let open = 0; for (let y = f - 1; y >= 0 && air(x, y); y--) open++;
          expect(open, `${kind} door ${i} headroom`).toBeGreaterThanOrEqual(DOOR_H);
          prev = f;
        }
      }
    }
  });
});

describe("inside a breach", () => {
  it("entering keeps the world aside, saves the world position, and the first discovery pays once", () => {
    const g = make(), b = someBreach(g, false);
    const wx = g.p.x, wy = g.p.y, foe = g.mkEnemy("hollow", g.p.x + 100, g.p.y), shards = g.inv.breachshard;
    expect(g.enterBreach(b)).toBe(true);
    expect(g.dungeon).not.toBeNull(); expect(g.pocket).toBe(g.dungeon);
    expect(g.enemies.includes(foe)).toBe(false);
    expect(g.serialize().x).toBe(Math.round(wx));
    expect(g.netState().tr).toBe(true);
    expect(g.inv.breachshard).toBeGreaterThan(shards);
    expect(g.prog.breaches.firsts).toContain(b.id);
    g.exitBreach(false);
    expect(g.p.x).toBe(wx); expect(g.p.y).toBe(wy); expect(g.enemies.includes(foe)).toBe(true);
    const after = g.inv.breachshard;
    g.enterBreach(b); g.exitBreach(false);
    expect(g.inv.breachshard).toBe(after); // only once
    expect(g.enterTrial()).toBe(false); // (and no trial from in here: checked inside below)
  });
  it("rooms wake as you walk in; their gate opens when their foes fall", () => {
    const g = make(); g.enterBreach(someBreach(g));
    const d = g.dungeon!, i = d.rooms.findIndex((r) => r.kind === "foes" || r.kind === "guardian");
    expect(i).toBeGreaterThan(0);
    goTo(g, i);
    const mine = g.enemies.filter((e) => e.room === i);
    expect(mine.length).toBeGreaterThan(0);
    const gate = d.rooms[i]!.gate!;
    expect(g.get(gate.x, gate.y0 + 1)).not.toBe(0);
    for (const e of mine) e.hp = 0;
    step(g, 0.2);
    expect(d.rooms[i]!.done).toBe(true);
    expect(g.get(gate.x, gate.y0 + 1)).toBe(0);
    expect(g.enterTrial()).toBe(false);
  });
  it("the lantern puzzle: all three in time opens the door; too slow and they go out", () => {
    const g = make();
    let i = -1;
    for (let k = 0; k < 30 && i < 0; k++) { if (g.dungeon) g.exitBreach(); g.enterBreach(someBreach(g)); i = g.dungeon!.rooms.findIndex((r) => r.kind === "puzzle"); }
    expect(i).toBeGreaterThan(0);
    goTo(g, i);
    const rm = g.dungeon!.rooms[i]!;
    g.dungeonUse("lantern", `${i}:0`);
    expect(rm.lanterns[0]!.lit).toBe(true);
    step(g, 6.2);
    expect(rm.lanterns[0]!.lit).toBe(false); expect(rm.done).toBe(false);
    for (let li = 0; li < 3; li++) g.dungeonUse("lantern", `${i}:${li}`);
    expect(rm.done).toBe(true);
    expect(g.get(rm.gate!.x, rm.gate!.y0 + 1)).toBe(0);
  });
  it("clearing the heart clears the breach: its chest, a title, and the way out with everything found", () => {
    const g = make(); g.enterBreach(someBreach(g));
    const d = g.dungeon!;
    for (let i = 1; i < d.rooms.length; i++) if (d.rooms[i]!.kind !== "hidden") clearRoom(g, i);
    expect(d.done).toBe(true);
    expect(g.prog.breaches.cleared).toBe(1);
    expect(g.prog.titles).toContain("Breach Walker");
    const hi = d.rooms.findIndex((r) => r.kind === "heart"), shards = g.inv.breachshard;
    g.dungeonUse("bchest", String(hi));
    expect(g.inv.breachshard).toBeGreaterThan(shards);
    g.drops.push({ x: g.p.x, y: g.p.y, vy: 0, item: "ember", n: 2 } as never);
    const embers = g.inv.ember;
    g.dungeonUse("bexit", "out");
    expect(g.dungeon).toBeNull();
    expect(g.inv.ember).toBeGreaterThanOrEqual(embers + 2); // left on the floor inside: taken along
  });
  it("a sealed chest stays shut while its room's foes stand", () => {
    const g = make(); g.enterBreach(someBreach(g));
    const d = g.dungeon!, hi = d.rooms.findIndex((r) => r.kind === "heart");
    goTo(g, hi);
    g.dungeonUse("bchest", String(hi));
    expect(d.rooms[hi]!.chest!.open).toBe(false);
  });
  it("falling in a breach sends you back out with half your life", () => {
    const g = make(); const b = someBreach(g); const wx = g.p.x;
    g.enterBreach(b);
    g.respawn();
    expect(g.dungeon).toBeNull();
    expect(g.p.x).toBe(wx);
    expect(g.p.hp).toBe(Math.round(g.hpMax * 0.5));
  });
  it("reiatsu interference makes spiritual abilities cost more", () => {
    const g = make(); g.enterBreach(someBreach(g));
    g.dungeon!.mods = ["interference"];
    expect(g.costMod()).toBe(1.5);
    expect(g.snapshot().sense.cost).toBe(23);
  });
});

describe("spiritual sensing", () => {
  it("costs reiatsu, lasts a while, then waits for its cooldown", () => {
    const g = make(); g.p.rei = 100;
    expect(g.sense()).toBe(true);
    expect(g.p.rei).toBe(85);
    expect(g.snapshot().sense.on).toBe(true);
    expect(g.sense()).toBe(false);
    step(g, 8);
    expect(g.snapshot().sense.on).toBe(false);
    expect(g.sense()).toBe(false); // still settling
    step(g, 2.5);
    expect(g.sense()).toBe(true);
  });
  it("finds hidden breaches in reach and keeps them found; a stronger pressure reaches further", () => {
    const g = make(), b = someBreach(g, true);
    expect(g.breachShown(b)).toBe(false);
    g.p.x = b.x * TS; g.p.y = (b.y - 1) * TS; g.p.rei = 100;
    g.sense();
    expect(g.breachShown(b)).toBe(true);
    expect(progFrom(g.serialize().prog).breaches.found).toContain(b.id);
    const weak = g.senseRange(); g.rpg.attrs.pressure = 20; g.restat();
    expect(g.senseRange()).toBeGreaterThan(weak);
  });
  it("an ancient foe hides unless sensed by someone strong enough, or right next to it", () => {
    const g = make(); const e = g.mkEnemy("hollow", g.p.x + 300, g.p.y); g.makeElite(e, "ancient");
    expect(g.concealed(e)).toBe(true);
    g.p.rei = 100; g.sense();
    expect(g.concealed(e)).toBe(true); // too weak
    g.rpg.attrs.pressure = 20; g.restat();
    expect(g.concealed(e)).toBe(false);
  });
  it("senses a hidden chamber in a breach and opens its false ceiling", () => {
    const g = make();
    let i = -1;
    const all = g.breachesNear(Math.floor(g.p.x / TS), 6000); // each breach keeps its layout, so try different ones
    for (let k = 0; k < all.length && i < 0; k++) { if (g.dungeon) g.exitBreach(); g.enterBreach(all[k]!); i = g.dungeon!.rooms.findIndex((r) => !!r.secret); }
    expect(i).toBeGreaterThan(0);
    clearRoom(g, i);
    const sc = g.dungeon!.rooms[i]!.secret!;
    expect(g.get(sc.x0, sc.y - 1)).not.toBe(0);
    g.p.rei = 100; g.sense();
    expect(sc.open).toBe(true);
    expect(g.get(sc.x0, sc.y - 1)).toBe(0);
    const hid = g.dungeon!.rooms.find((r) => r.kind === "hidden")!;
    expect(hid.chest).not.toBeNull();
  });
});

describe("elite foes", () => {
  it("are stronger, each its own way, and never bosses", () => {
    const g = make();
    const a = g.mkEnemy("hollow", 0, 0), base = a.max; g.makeElite(a, "armoured");
    expect(a.max).toBe(Math.round(base * ELITE_HP.armoured)); expect(a.armMax).toBeGreaterThanOrEqual(10);
    const h = g.mkEnemy("hollow", 0, 0); g.makeElite(h, "hunter"); expect(h.aggro).toBe(true);
    const boss = g.mkEnemy("hollow", 0, 0); boss.boss = "kyoru"; boss.kind = "kyoru"; g.makeElite(boss, "swift"); expect(boss.el).toBeUndefined();
  });
  it("a swift one runs faster than its ordinary kin", () => {
    const g = make(); g.enterBreach(someBreach(g)); g.dungeon!.mods = [];
    const rm = g.dungeon!.rooms[0]!; rm.entered = true; g.p.inv = 99; g.p.x = (rm.x0 + 2) * TS; g.p.y = (rm.floor - 2) * TS;
    const y = rm.floor * TS - 30, n = g.mkEnemy("hollow", (rm.x0 + 14) * TS, y, true), s = g.mkEnemy("hollow", (rm.x0 + 14) * TS, y, true); g.makeElite(s, "swift");
    step(g, 0.3);
    expect(Math.abs(s.vx)).toBeGreaterThan(Math.abs(n.vx) * 1.3);
  });
  it("hits harder, and a corrupted one bursts when it falls", () => {
    const g = make(); g.p.inv = 0; g.p.hp = 200;
    const e = g.mkEnemy("hollow", 0, 0); g.makeElite(e, "ancient");
    g.strike(g.p, 20, 0, false, { e }); const took = 200 - g.p.hp;
    g.p.hp = 200; g.p.inv = 0;
    const o = g.mkEnemy("hollow", 0, 0); g.strike(g.p, 20, 0, false, { e: o });
    expect(took).toBeGreaterThan(200 - g.p.hp);
    const c = g.mkEnemy("hollow", g.p.x + 400, g.p.y); g.makeElite(c, "corrupted");
    const shots = g.projs.length; c.hp = 0; step(g, 1 / 60);
    expect(g.projs.length).toBeGreaterThanOrEqual(shots + 8);
  });
  it("leaves breach shards and is counted", () => {
    const g = make(); const e = g.mkEnemy("hollow", g.p.x + 400, g.p.y); g.makeElite(e, "elite");
    e.hp = 0; step(g, 1 / 60);
    expect(g.drops.some((d) => d.item === "breachshard")).toBe(true);
    expect(g.prog.elites["elite"]).toBe(1);
  });
  it("turn up among wandering foes", () => {
    const g = make(); g.eliteChance = 1;
    g.spawnEnemy(false, false, false, 0, false);
    expect(g.enemies.some((e) => !!e.el)).toBe(true);
    expect(g.enemies.every((e) => e.el !== "ancient")).toBe(true); // not on the first day above ground
  });
});

describe("breach finds and old saves", () => {
  it("an ember feeds mastery; an inscription is read once into knowledge", () => {
    const g = make(); g.give("ember", 1); g.give("inscription", 1);
    const mv = g.prog.move.shunpo ?? 0;
    g.useEmber(); expect(g.prog.move.shunpo).toBe(mv + 40);
    g.readInscription(); expect(g.prog.know.tablets.filter((t) => t.startsWith("insc:")).length).toBe(1);
  });
  it("a save from before breaches loads with an empty record", () => {
    const p = progFrom({ breaches: { cleared: 2, firsts: ["a"] } });
    expect(p.breaches).toEqual({ cleared: 2, firsts: ["a"], found: [], runs: {}, inside: {} });
  });
});
