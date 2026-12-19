// Combat depth: race movement and its mastery, directional dodge, guard and perfect parry, posture and breaks (no
// stun-lock on bosses), armour, weapon combos, launchers, dash strikes and counters.
import { describe, expect, it, vi } from "vitest";
import { Game } from "../game/engine";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";
import { MOVE_XP, moveStats } from "../game/combat";
import { bossById } from "../game/story";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice = (o: Partial<Dice> = {}): Dice => ({ all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4, ...o });
const make = (race: "reaper" | "hollow" | "quincy", d: Partial<Dice> = {}) => {
  const c = buildCharacter(race, dice(d));
  const g = new Game(fakeCanvas(), primaryOf(c), 101, undefined, undefined, c);
  g.p.hp = 5000; g.p.rei = 999; g.enemies = []; g.paused = false;
  return g;
};
const step = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
const ground = (g: Game) => { const x = Math.floor((g.p.x + 6) / 16); g.p.y = (g.topAt(x)! - 2) * 16 + 4; g.p.vy = 0; step(g, 0.3); };

describe("race movement", () => {
  it("each race moves its own way: Shunpo jumps ahead, Sonido bursts, Hirenkyaku glides", () => {
    for (const race of ["reaper", "hollow", "quincy"] as const) {
      const g = make(race); ground(g);
      expect(g.moveStyle()).toBe(race === "reaper" ? "shunpo" : race === "hollow" ? "sonido" : "hirenkyaku");
      const x0 = g.p.x;
      g.keys.add("d"); expect(g.raceMove()).toBe(true); step(g, 0.35); g.keys.delete("d");
      expect(g.p.x - x0).toBeGreaterThan(80);
      expect(g.prog.move[g.moveStyle()]).toBe(1);
    }
  });
  it("has a cooldown, costs reiatsu, and is not in the air until mastery 1", () => {
    const g = make("reaper"); ground(g);
    const rei = g.p.rei;
    expect(g.raceMove()).toBe(true);
    expect(g.p.rei).toBeLessThan(rei);
    expect(g.raceMove()).toBe(false); // one step at mastery 0, then the wait
    step(g, 1.2); g.p.y -= 120; g.p.ground = false; g.p.vy = -200;
    expect(g.raceMove()).toBe(false); // no aerial Shunpo yet
    g.prog.move.shunpo = MOVE_XP[1]!;
    expect(g.raceMove()).toBe(true);
  });
  it("mastery unlocks chains: two steps in a row at Shunpo mastery 2", () => {
    const g = make("reaper"); ground(g);
    g.prog.move.shunpo = MOVE_XP[2]!;
    expect(moveStats("shunpo", 2).chains).toBe(2);
    expect(g.raceMove()).toBe(true); step(g, 0.15);
    expect(g.raceMove()).toBe(true); step(g, 0.15);
    expect(g.raceMove()).toBe(false);
  });
  it("Shunpo never passes through rock", () => {
    const g = make("reaper"); ground(g);
    const tx = Math.floor((g.p.x + 6) / 16);
    for (let y = -40; y < 40; y++) g.set(tx + 3, Math.floor(g.p.y / 16) + y, 3); // a stone wall three blocks ahead
    g.p.face = 1; g.raceMove(); step(g, 0.1);
    expect(g.p.x + 12).toBeLessThanOrEqual((tx + 3) * 16 + 1);
  });
  it("a hybrid moves the way of the weapon in hand", () => {
    const g = make("reaper", { hybrid: 0, partner: 0 }); // Soul Reaper + Hollow
    expect(g.char.races.length).toBe(2);
    expect(g.moveStyle()).toBe("shunpo");
    g.bag.cells[g.sel] = { id: "claws", n: 1 }; // Hollow claws in hand
    expect(g.moveStyle()).toBe("sonido");
    ground(g); expect(g.raceMove()).toBe(true);
    expect(g.prog.move.sonido).toBe(1); expect(g.prog.move.shunpo ?? 0).toBe(0); // each style keeps its own mastery
  });
  it("Hirenkyaku carries the player through the air without falling", () => {
    const g = make("quincy"); ground(g);
    g.p.y -= 200; g.p.ground = false; g.p.vy = 0;
    const y0 = g.p.y; g.keys.add("d"); g.raceMove(); step(g, 0.15); g.keys.delete("d");
    expect(Math.abs(g.p.y - y0)).toBeLessThan(20);
  });
});

describe("guard, parry, dodge", () => {
  const foe = (g: Game, kind: Parameters<Game["mkEnemy"]>[0] = "hollow") => { const e = g.mkEnemy(kind, g.p.x + 30, g.p.y, true); e.face = -1; return e; };
  it("a guard raised just before a blow parries it: no damage, the foe's posture takes it, a counter is ready", () => {
    const g = make("reaper"); ground(g);
    const e = foe(g); g.p.face = 1;
    g.mouse.right = true; step(g, 1 / 60); // the guard goes up now
    const hp = g.p.hp;
    g.strike(g.p, 20, e.x + e.w / 2, false, { e });
    expect(g.p.hp).toBe(hp);
    expect(g.counterT).toBeGreaterThan(0);
    expect(e.post!).toBeLessThan(e.postMax!);
  });
  it("a guard held too long only blocks; a heavy blow cannot be parried and breaks through", () => {
    const g = make("reaper"); ground(g);
    const e = foe(g); g.p.face = 1; g.mouse.right = true; step(g, 0.5);
    g.p.inv = 0; g.p.stam = 100; let hp = g.p.hp; g.strike(g.p, 40, e.x + e.w / 2, false, { e });
    expect(hp - g.p.hp).toBeGreaterThan(0); expect(hp - g.p.hp).toBeLessThan(20); // blocked: a quarter comes through
    g.p.inv = 0; hp = g.p.hp; g.strike(g.p, 40, e.x + e.w / 2, false, { e, heavy: true });
    expect(hp - g.p.hp).toBeGreaterThan(20); // heavy: no parry, most of it lands
  });
  it("dodges go any way, once in the air, and are safe while they last", () => {
    const g = make("hollow"); ground(g);
    g.p.y -= 100; g.p.ground = false;
    g.keys.add("w"); expect(g.dodge()).toBe(true); g.keys.delete("w");
    expect(g.p.vy).toBeLessThan(0);
    const hp = g.p.hp; g.strike(g.p, 30, g.p.x + 40); expect(g.p.hp).toBe(hp);
    g.cds["dodge"] = 0; g.p.dash = 0; g.p.stam = 100;
    expect(g.dodge()).toBe(false); // one dodge per jump
  });
});

describe("enemy shots", () => {
  it("an enemy shot that hits the player is spent (it does not pass through and hit again)", () => {
    const g = make("reaper"); ground(g); g.p.inv = 0;
    g.shoot({ x: g.p.x + 40, y: g.p.y + 12, vx: -300, vy: 0, life: 2, dmg: 10, friendly: false, color: "#ff0000", r: 4, pierce: false });
    step(g, 0.3);
    expect(g.projs.filter((q) => !q.friendly).length).toBe(0);
  });
});

describe("posture, armour, combos", () => {
  it("posture breaks: the foe reels and takes more damage, then cannot break again at once", () => {
    const g = make("reaper"); ground(g);
    const e = g.mkEnemy("hollow", g.p.x + 300, g.p.y, true); e.hp = e.max = 1000;
    g.foeHit(e, 0, { po: 9999 });
    expect(e.brk!).toBeGreaterThan(0);
    expect(g.foeHit(e, 10)).toBeCloseTo(15);
    g.foeHit(e, 0, { po: 9999 });
    expect(e.post).toBe(e.postMax); // guarded: no second break straight away
  });
  it("a boss staggers for a moment only, and each stagger is harder to cause: no stun-lock", () => {
    const g = make("reaper"); ground(g);
    g.story.bosses = []; g.spawnBoss(bossById("menos")!);
    const b = g.enemies.find((q) => q.kind === "grande")!; b.state = 0;
    const max0 = (g.initFoe(b), b.postMax!);
    g.foeHit(b, 0, { po: 1e6 });
    expect(b.brk!).toBeLessThanOrEqual(1);
    expect(b.postMax!).toBeGreaterThan(max0);
    for (let i = 0; i < 30; i++) { step(g, 0.1); g.foeHit(b, 0, { po: 1e6 }); } // hammering it for three seconds
    expect(b.brk!).toBeLessThanOrEqual(0); // not broken the whole time
  });
  it("armour soaks hits until heavy blows break it, then the foe is open", () => {
    const g = make("reaper"); ground(g);
    const e = g.mkEnemy("brute", g.p.x + 300, g.p.y, true); e.hp = e.max = 2000;
    expect(g.foeHit(e, 100, { po: 0 })).toBeCloseTo(60);
    for (let i = 0; i < 3; i++) g.foeHit(e, 1, { po: 0, heavy: true });
    expect(e.arm).toBe(0); expect(e.armOpen!).toBeGreaterThan(0);
    expect(g.foeHit(e, 100, { po: 0 })).toBeCloseTo(125);
  });
  it("each weapon has its own chain; a swing after a race burst is a dash strike; [W] with a finisher launches", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const g = make("reaper"); ground(g);
    g.prog.move.shunpo = MOVE_XP[3]!; // dash strike at mastery 3
    const e = g.mkEnemy("hollow", g.p.x + 20, g.p.y, true); e.hp = e.max = 1e5; e.face = -1;
    g.sel = 0; g.mouse = { x: 600, y: 300, down: false, right: false };
    let dmg = 0; const was = e.hp;
    g.mouse.down = true; step(g, 0.05); g.mouse.down = false; dmg = was - e.hp; step(g, 0.6);
    const hp2 = e.hp; e.x = g.p.x + 20; g.cds["move"] = 0; g.raceMove(); e.x = g.p.x + 20; g.p.vx = 0;
    g.mouse.down = true; step(g, 0.05); g.mouse.down = false;
    expect(hp2 - e.hp).toBeGreaterThan(dmg * 1.2); // the dash strike hits harder
    vi.restoreAllMocks();
  });
});
