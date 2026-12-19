// Awakening trials: the level opens a trial in the player's own Inner World; only passing it awakens the form.
import { describe, expect, it } from "vitest";
import { Game } from "../game/engine";
import { POWERS, buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";
import { xpNeed } from "../game/rpg";
import { STEP, linesFor, personaOf, spiritLook, themeFor } from "../game/trials";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice = (o: Partial<Dice> = {}): Dice => ({ all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4, ...o });
const make = (race: "reaper" | "hollow" | "quincy", d: Partial<Dice> = {}) => {
  const c = buildCharacter(race, dice(d));
  const g = new Game(fakeCanvas(), primaryOf(c), 101, undefined, undefined, c);
  g.paused = false; g.enemies = [];
  return g;
};
const levelTo = (g: Game, lv: number) => { while (g.rpg.level < lv) g.addXp(xpNeed(g.rpg.level) - g.rpg.xp); };
const step = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
const clearEchoes = (g: Game) => { for (const e of g.enemies) if (e.trial && e.kind !== "spirit") e.hp = 0; step(g, 0.1); };

describe("awakening trials", () => {
  it("level 20 opens the trial; entering takes the player to their own Inner World and keeps the world aside", () => {
    const g = make("reaper"); levelTo(g, 20);
    expect(g.trialOpen()?.id).toBe("shikai");
    const wx = g.p.x, wy = g.p.y;
    const foe = g.mkEnemy("hollow", g.p.x + 200, g.p.y, false);
    expect(g.enterTrial()).toBe(true);
    expect(g.inner).not.toBeNull();
    expect(g.enemies.includes(foe)).toBe(false); // the world's monsters are not in here
    expect(g.worldEnemies().includes(foe)).toBe(true);
    const s = g.serialize();
    expect(s.x).toBe(Math.round(wx)); expect(s.y).toBe(Math.round(wy)); // saving inside keeps the world position
    expect(g.netState().tr).toBe(true);
  });
  it("nothing done inside changes the world", () => {
    const g = make("reaper"); levelTo(g, 20);
    const before = g.get(10, 150);
    g.enterTrial();
    g.set(10, 150, 3);
    g.exitTrial(false);
    expect(g.get(10, 150)).toBe(before);
  });
  it("echo waves, then the duel; the step reached is kept through leaving and saving", () => {
    const g = make("reaper"); levelTo(g, 20); g.enterTrial();
    for (let i = 0; i < 6 && g.inner!.step === STEP.echoes; i++) { step(g, 1.7); clearEchoes(g); }
    step(g, 0.2);
    expect(g.prog.trials["shikai"]!.step).toBe(STEP.duel);
    expect(g.enemies.some((e) => e.kind === "spirit")).toBe(true);
    g.exitTrial(false);
    expect(g.unlocked.has("shikai")).toBe(false);
    const again = new Game(fakeCanvas(), g.z, 101, JSON.parse(JSON.stringify(g.serialize())), undefined, g.char);
    again.paused = false;
    expect(again.prog.trials["shikai"]!.step).toBe(STEP.duel);
    expect(again.enterTrial()).toBe(true);
    expect(again.enemies.some((e) => e.kind === "spirit")).toBe(true); // straight to the duel
  });
  it("defeating the spirit awakens the form, with its name, back in the world", () => {
    const g = make("reaper"); levelTo(g, 20);
    g.prog.trials["shikai"] = { step: STEP.duel, done: false, tries: 0 };
    const wx = g.p.x;
    g.enterTrial();
    const sp = g.enemies.find((e) => e.kind === "spirit")!;
    sp.hp = 0; step(g, 0.1);
    expect(g.inner!.won).toBe(true);
    step(g, 4);
    expect(g.inner).toBeNull();
    expect(g.unlocked.has("shikai")).toBe(true);
    expect(g.prog.trials["shikai"]!.done).toBe(true);
    expect(g.p.x).toBe(wx);
    expect(g.log.some((l) => l.includes(g.power("reaper")!.name))).toBe(true); // the name is spoken
  });
  it("falling in the trial sends you back with the trial still open", () => {
    const g = make("hollow"); levelTo(g, 20); g.enterTrial();
    g.p.inv = 0; g.hurtPlayer(1e6, g.p.x + 40);
    step(g, 2);
    expect(g.inner).toBeNull();
    expect(g.unlocked.has("res")).toBe(false);
    expect(g.prog.trials["res"]!.tries).toBe(1);
    expect(g.trialOpen()?.id).toBe("res");
  });
  it("later trials ask for mastery: the spirit's guard holds until its posture breaks", () => {
    const g = make("reaper"); levelTo(g, 60); g.passTrial("shikai");
    g.prog.trials["bankai"] = { step: STEP.duel, done: false, tries: 0 };
    g.enterTrial();
    const sp = g.enemies.find((e) => e.kind === "spirit")!;
    expect(g.foeHit(sp, 100, { po: 0 })).toBeCloseTo(25);
    g.foeHit(sp, 0, { po: 1e6 });
    expect(g.foeHit(sp, 100, { po: 0 })).toBeCloseTo(150); // broken: open, and the break bonus
  });
  it("every power has its own Inner World, temperament, look and words", () => {
    const a = POWERS.reaper[0]!, b = POWERS.reaper.find((p) => p.element !== a.element)!;
    expect(themeFor("reaper", a).id).not.toBe(themeFor("reaper", b).id);
    expect(spiritLook("reaper", a, 1, "#000")).not.toEqual(spiritLook("reaper", b, 1, "#000"));
    expect(linesFor("reaper", a, "win", 1, 0, false).join()).toContain(a.name);
    expect(themeFor("hollow", POWERS.hollow[0]!).deco).toBe("dunes");
    expect(themeFor("quincy", POWERS.quincy[0]!).deco).toBe("cathedral");
    const personas = new Set(POWERS.reaper.slice(0, 40).map((p) => personaOf(p)));
    expect(personas.size).toBeGreaterThan(3);
  });
  it("a hybrid gets the trials of both bloods, and its spirit notices the other", () => {
    const g = make("reaper", { hybrid: 0, partner: 0 });
    expect(g.char.races).toEqual(["reaper", "hollow"]);
    levelTo(g, 20);
    expect(g.trialOpen()?.id).toBe("shikai");
    g.passTrial("shikai");
    expect(g.trialOpen()?.id).toBe("res");
    expect(linesFor("hollow", g.power("hollow")!, "enter", 1, 0, true).length).toBeGreaterThan(linesFor("hollow", g.power("hollow")!, "enter", 1, 0, false).length);
  });
  it("forms awakened before trials existed are kept", () => {
    const g = make("reaper"); levelTo(g, 20);
    const s = JSON.parse(JSON.stringify(g.serialize()));
    s.unlocked.push("shikai"); delete s.prog;
    const old = new Game(fakeCanvas(), g.z, 101, s, undefined, g.char);
    expect(old.unlocked.has("shikai")).toBe(true);
    expect(old.prog.trials["shikai"]!.done).toBe(true);
    expect(old.trialOpen()).toBeUndefined();
  });
});
