// Ability loadouts, ability mastery that changes how an ability works, and the race combinations.
import { describe, expect, it } from "vitest";
import { Game } from "../game/engine";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";
import { ABIL_XP, DEFAULT_SLOTS } from "../game/abilities";
import { progFrom } from "../game/progress";
import { xpNeed } from "../game/rpg";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice = (o: Partial<Dice> = {}): Dice => ({ all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4, ...o });
const make = (race: "reaper" | "hollow" | "quincy" = "reaper") => {
  const c = buildCharacter(race, dice());
  const g = new Game(fakeCanvas(), primaryOf(c), 101, undefined, undefined, c);
  g.paused = false; g.enemies = []; g.eliteChance = 0; g.p.rei = 999; g.maxHp = 5000; g.p.hp = 5000;
  return g;
};
const levelTo = (g: Game, lv: number) => { while (g.rpg.level < lv) g.addXp(xpNeed(g.rpg.level) - g.rpg.xp); };
const step = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
const ready = (g: Game, id: string) => { g.cds[id] = 0; g.p.rei = 999; };

describe("loadouts", () => {
  it("start with the familiar keys, and a key uses what its slot holds", () => {
    const g = make(); g.unlocked.add("byakurai");
    expect(g.loadout.slots).toEqual(DEFAULT_SLOTS);
    g.useSlot(1); // X
    expect(g.cds["byakurai"]).toBeGreaterThan(0);
  });
  it("abilities can be moved between keys, never sitting on two at once", () => {
    const g = make(); g.unlocked.add("byakurai");
    expect(g.setSlot(3, "byakurai")).toBe(true);
    expect(g.loadout.slots[3]).toBe("byakurai");
    expect(g.loadout.slots[1]).toBe("rikujo"); // swapped
    g.useSlot(3);
    expect(g.cds["byakurai"]).toBeGreaterThan(0);
    expect(g.setSlot(2, "not-an-ability")).toBe(false);
  });
  it("the last slots open with level", () => {
    const g = make(); g.unlocked.add("kaido");
    expect(g.slotOpen(7)).toBe(false);
    expect(g.setSlot(7, "kaido")).toBe(false);
    levelTo(g, 15);
    expect(g.slotOpen(7)).toBe(true); expect(g.slotOpen(8)).toBe(false);
    expect(g.setSlot(7, "kaido")).toBe(true);
    levelTo(g, 35); expect(g.slotOpen(8)).toBe(true);
  });
  it("several loadouts are saved and switched; they survive saving and loading", () => {
    const g = make(); g.unlocked.add("byakurai");
    g.newLoadout("Jushiki");
    g.setSlot(0, "byakurai");
    expect(g.prog.active).toBe(1);
    g.cds["loadout"] = 0; expect(g.selectLoadout(0)).toBe(true);
    expect(g.loadout.slots[0]).toBe("power");
    expect(g.selectLoadout(1)).toBe(false); // a moment to change stance
    g.cds["loadout"] = 0; g.selectLoadout(1);
    for (let i = 0; i < 5; i++) g.newLoadout();
    expect(g.prog.loadouts.length).toBe(4);
    g.cds["loadout"] = 0; g.selectLoadout(1);
    const back = progFrom(JSON.parse(JSON.stringify(g.serialize().prog)));
    expect(back.loadouts[1]!.name).toBe("Jushiki"); expect(back.loadouts[1]!.slots[0]).toBe("byakurai"); expect(back.active).toBe(1);
    expect(g.deleteLoadout(1)).toBe(true); expect(g.prog.loadouts.length).toBe(3);
  });
});

describe("ability mastery changes how abilities work", () => {
  it("using an ability masters it", () => {
    const g = make(); g.unlocked.add("byakurai");
    for (let i = 0; i < 20; i++) { ready(g, "byakurai"); g.useAbility("byakurai"); }
    expect(g.abilLevelOf("byakurai")).toBe(1);
    expect(g.snapshot().abil.find((a) => a.id === "byakurai")!.lvl).toBe(1);
  });
  it("Hakuden: pierces at 1, two beams at 2, barely waits at 4", () => {
    const g = make(); g.unlocked.add("byakurai");
    const cast = () => { ready(g, "byakurai"); const n = g.projs.length; g.useAbility("byakurai"); return g.projs.slice(n); };
    expect(cast()[0]!.pierce).toBe(false);
    g.prog.abil["byakurai"] = ABIL_XP[1]!; expect(cast()[0]!.pierce).toBe(true);
    g.prog.abil["byakurai"] = ABIL_XP[2]!; expect(cast().length).toBe(2);
    const slow = (() => { g.prog.abil["byakurai"] = 0; ready(g, "byakurai"); g.useAbility("byakurai"); return g.cds["byakurai"]!; })();
    g.prog.abil["byakurai"] = ABIL_XP[4]!; ready(g, "byakurai"); g.useAbility("byakurai");
    expect(g.cds["byakurai"]!).toBeLessThan(slow);
  });
  it("Kaen: a wider blast, then a V of two, then seeking", () => {
    const g = make(); g.unlocked.add("shakkaho");
    const cast = () => { ready(g, "shakkaho"); const n = g.projs.length; g.useAbility("shakkaho"); return g.projs.slice(n); };
    expect(cast()[0]!.explode).toBe(62);
    g.prog.abil["shakkaho"] = ABIL_XP[1]!; expect(cast()[0]!.explode).toBe(80);
    g.prog.abil["shakkaho"] = ABIL_XP[3]!; const s = cast(); expect(s.length).toBe(2); expect(s[0]!.home).toBe(true);
  });
  it("Kaido heals more, then over time; the Rikujo pulls bound foes together at mastery 4", () => {
    const g = make(); g.unlocked.add("kaido"); g.unlocked.add("rikujo");
    g.p.hp = 100; ready(g, "kaido"); g.useAbility("kaido"); expect(g.p.hp).toBe(140);
    g.prog.abil["kaido"] = ABIL_XP[2]!; g.p.hp = 100; ready(g, "kaido"); g.useAbility("kaido"); expect(g.p.hp).toBe(160);
    step(g, 2); expect(g.p.hp).toBeGreaterThan(160);
    g.prog.abil["rikujo"] = ABIL_XP[4]!;
    g.cam = { x: g.p.x - 300, y: g.p.y - 400 }; g.mouse.x = 300 * g.zoom; g.mouse.y = 250 * g.zoom; // aiming into open sky above
    const a = g.aim(), e1 = g.mkEnemy("flyer", a.wx + 60, a.wy - 40), e2 = g.mkEnemy("flyer", a.wx - 70, a.wy + 30);
    ready(g, "rikujo"); g.useAbility("rikujo");
    expect(e1.bind).toBeGreaterThan(4.5);
    expect(Math.abs(e1.x - e2.x)).toBeLessThan(40);
  });
  it("an old save without mastery or loadouts starts with the default keys", () => {
    const p = progFrom({}); expect(p.loadouts).toEqual([]); expect(p.abil).toEqual({});
  });
});

describe("race combinations", () => {
  it("Tamamori, Heaven's Fall: launch, jushiki while airborne, an aerial strike", () => {
    const g = make(); g.unlocked.add("byakurai");
    const e = g.mkEnemy("hollow", g.p.x + 20, g.p.y); e.hp = e.max = 5000;
    (g as unknown as { comboStart: (r: string, e: unknown) => void }).comboStart("reaper", e); e.air = 1.5;
    ready(g, "byakurai"); g.useAbility("byakurai");
    expect(g.combo?.step).toBe(2);
    (g as unknown as { comboMelee: (e: unknown, wt: string, air: boolean, d: number) => void }).comboMelee(e, "sword", true, 30);
    expect(g.combo).toBeNull();
    expect(g.prog.abil["combo:reaper"]).toBe(1);
    expect(e.hp).toBeLessThan(5000);
  });
  it("Mukuro, Gran Rey Fang: Zumbido past a foe, claw it from behind, Rayo", () => {
    const g = make("hollow"); g.unlocked.add("cero"); g.prog.move.sonido = 15;
    const e = g.mkEnemy("brute", g.p.x + 70, g.p.y); e.hp = e.max = 5000; e.lost = 99;
    g.p.face = 1; expect(g.raceMove()).toBe(true);
    expect(g.combo?.race).toBe("hollow");
    g.p.x = e.x + e.w + 6; // the burst carried you past it
    const c = g as unknown as { comboMelee: (e: unknown, wt: string, air: boolean, d: number) => void };
    c.comboMelee(e, "claw", false, 20);
    expect(g.combo?.step).toBe(2);
    ready(g, "cero"); const n = g.projs.length; g.useAbility("cero");
    expect(g.combo).toBeNull();
    expect(g.projs.length).toBeGreaterThan(n + 1); // the Cero and the fang
    expect(g.prog.abil["combo:hollow"]).toBe(1);
  });
  it("from the front, the claw does not count", () => {
    const g = make("hollow"); g.prog.move.sonido = 15;
    const e = g.mkEnemy("brute", g.p.x + 70, g.p.y); g.p.face = 1; g.raceMove();
    (g as unknown as { comboMelee: (e: unknown, wt: string, air: boolean, d: number) => void }).comboMelee(e, "claw", false, 20);
    expect(g.combo?.step).toBe(1);
  });
  it("Seiyumi, Hiya Mark: an arrow marks, a full draw on the mark bursts it", () => {
    const g = make("quincy");
    const e = g.mkEnemy("flyer", g.p.x + 100, g.p.y - 260); e.hp = e.max = 5000;
    const arrow = (charged: boolean) => g.shoot({ x: e.x + e.w / 2, y: e.y + e.h / 2, vx: 1, vy: 0, dmg: 5, wt: "bow", shape: "arrow", pierce: false, charged });
    arrow(false); g.update(1 / 60);
    expect(e.mark).toBeGreaterThan(0);
    arrow(true); g.update(1 / 60);
    expect(e.mark).toBe(0);
    expect(e.bind).toBeGreaterThan(0);
    expect(g.prog.abil["combo:quincy"]).toBe(1);
  });
});
