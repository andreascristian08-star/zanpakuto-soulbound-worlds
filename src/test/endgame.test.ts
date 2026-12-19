// Ancient Knowledge collections and boss rematches with challenge modifiers.
import { describe, expect, it } from "vitest";
import { Game } from "../game/engine";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";
import { BOSSES, bossById } from "../game/story";
import { REMATCH, chalAtk, maskOf } from "../game/challenges";
import { COLLECTIONS } from "../game/knowledge";
import { progFrom } from "../game/progress";
import { xpNeed } from "../game/rpg";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice = (o: Partial<Dice> = {}): Dice => ({ all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4, ...o });
const make = () => {
  const c = buildCharacter("reaper", dice());
  const g = new Game(fakeCanvas(), primaryOf(c), 101, undefined, undefined, c);
  g.paused = false; g.enemies = []; g.eliteChance = 0;
  return g;
};
const step = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
/** Pretend the player read `n` tablets of a category. */
const read = (g: Game, cat: string, n: number) => { for (let i = 0; i < n; i++) { const k = `t:${cat}:${i}`; g.tablets[k] = { id: k, title: k, text: k, cat }; g.story.tabs.push(k); } g.checkKnowledge(); };

describe("ancient knowledge", () => {
  it("a collection completes from its categories and unlocks a recipe that could not be made before", () => {
    const g = make(); g.give("breachshard", 20); g.give("crystal", 5);
    const rc = g.recs.find((r) => r.id === "ember_forge")!;
    g.nearStation = () => true;
    g.craft(rc); expect(g.inv.ember).toBe(0);
    read(g, "Lost techniques", 2); expect(g.prog.know.collections).not.toContain("blades");
    read(g, "Ancient weapons", 1);
    expect(g.prog.know.collections).toContain("blades");
    expect(g.snapshot().knowledge.collections.find((c) => c.id === "blades")!.done).toBe(true);
    g.craft(rc); expect(g.inv.ember).toBe(1);
  });
  it("boss research makes a boss easier to hurt", () => {
    const g = make(); g.p.x += 0;
    const e = g.mkEnemy("grande", g.p.x + 300, g.p.y - 200); e.boss = "menos"; e.hp = e.max = 10000; e.postMax = 1e9; e.post = 1e9;
    g.hurtEnemy(e, 100, 1, false); const plain = 10000 - e.hp;
    read(g, "Menos Grande sightings", 2);
    expect(g.prog.know.research).toContain("menos");
    const before = e.hp; g.hurtEnemy(e, 100, 1, false);
    expect(before - e.hp).toBeCloseTo(plain * 1.15, 0);
  });
  it("insight into Hollows softens awakening trials; the split of the worlds reveals hidden breaches", () => {
    const g = make(); while (g.rpg.level < 20) g.addXp(xpNeed(g.rpg.level) - g.rpg.xp);
    read(g, "Hollow origins", 3);
    expect(g.prog.know.research).toContain("awaken");
    g.enterTrial(); g.inner!.step = 2; (g as unknown as { startDuel: () => void }).startDuel();
    const sp = g.enemies.find((q) => q.kind === "spirit")!;
    expect(sp.max).toBe(Math.round(g.inner!.def.spiritHp * (1 + g.rpg.level * 0.01) * 0.85));
    g.exitTrial(false);
    const hidden = g.breachesNear(Math.floor(g.p.x / 16), 1000).filter((b) => b.hidden);
    expect(hidden.length).toBeGreaterThan(0);
    read(g, "Ancient history", 3);
    for (const b of hidden) expect(g.breachShown(b)).toBe(true);
  });
  it("breach inscriptions count towards collections; every collection has a real unlock", () => {
    const g = make();
    for (let i = 0; i < 8; i++) { g.give("inscription", 1); g.readInscription(); }
    expect(g.snapshot().knowledge.inscriptions.length).toBe(8);
    expect(COLLECTIONS.every((c) => ["recipe", "structure", "boss", "awaken"].includes(c.unlock.kind))).toBe(true);
    for (const c of COLLECTIONS.filter((q) => q.unlock.kind === "recipe")) expect(g.recs.some((r) => r.know === c.unlock.id)).toBe(true);
  });
});

describe("boss rematches", () => {
  it("only beaten bosses can be challenged; the first fight keeps its numbers", () => {
    const g = make(), b = bossById("menos")!;
    expect(g.challengeBlock(b)).toBe("Defeat it once first.");
    expect(g.challenge("menos", ["swift"])).toBe(false);
    const first = g.spawnBoss(b);
    expect(first.max).toBe(b.hp); expect(first.ch).toBeUndefined();
    expect(BOSSES.find((q) => q.id === "menos")!.hp).toBe(500);
  });
  it("modifiers change the fight: more life and plates, harder hits, its own harder ways", () => {
    const g = make(), b = bossById("kyoru")!;
    const e = g.startChallenge(b, maskOf(["reinforced", "enhanced", "relentless"]) | REMATCH, g.p);
    expect(e.max).toBe(Math.round(b.hp * 1.5));
    expect(e.armMax).toBe(8);
    expect(g.snapshot().boss!.mods).toEqual(["Reinforced", "Relentless", "Enhanced"]);
    g.cine = null; g.p.inv = 0; g.p.hp = 500; g.strike(g.p, 20, 0, false, { e }); const hard = 500 - g.p.hp;
    const plain = g.mkEnemy("hollow", 0, 0); g.p.inv = 0; g.p.hp = 500; g.strike(g.p, 20, 0, false, { e: plain });
    expect(hard).toBeGreaterThan(500 - g.p.hp);
    const A = b.atk, C = chalAtk("kyoru", A);
    expect(C["windup"]!).toBeLessThan(A["windup"]!); expect(C["slashSpeed"]!).toBeGreaterThan(A["slashSpeed"]!);
    expect(chalAtk("fischer", bossById("fischer")!.atk)["ceros"]).toBe((bossById("fischer")!.atk["ceros"] ?? 0) + 2);
    expect(chalAtk("menos", bossById("menos")!.atk)["ceroCharge"]!).toBeLessThan(bossById("menos")!.atk["ceroCharge"]!);
  });
  it("relentless mends when left alone; unstable reiatsu rains around the players", () => {
    const g = make(), b = bossById("menos")!;
    const e = g.startChallenge(b, maskOf(["relentless", "unstable"]) | REMATCH, g.p);
    e.state = 0; e.hp = e.max / 2; e.lastHit = -99;
    step(g, 4.5);
    expect(e.hp).toBeGreaterThan(e.max / 2);
    expect(g.hazards.length).toBeGreaterThan(0);
  });
  it("a win pays its own rewards (never the story's fragment again): materials, titles and a trail", () => {
    const g = make(), b = bossById("menos")!;
    g.story.bosses.push("menos");
    const frag = g.inv.frag_menos;
    const e = g.startChallenge(b, maskOf(["swift", "aggressive", "unstable", "enhanced"]) | REMATCH, g.p);
    e.hp = 0; g.updateEnemies(1 / 60);
    expect(g.inv.frag_menos).toBe(frag);
    expect(g.prog.challenges["menos"]).toEqual({ wins: 1, best: 4 });
    expect(g.prog.titles).toEqual(expect.arrayContaining(["Menos Grande Challenger", "Menos Grande Conqueror"]));
    expect(g.prog.cosmetics).toContain("menos");
    expect(g.drops.some((d) => d.item === "breachshard")).toBe(true);
    expect(g.setTrail("menos")).toBe(true); expect(g.trailColor()).toBe("#a45cff");
    expect(g.setTrail("kyoru")).toBe(false);
    const back = progFrom(JSON.parse(JSON.stringify(g.serialize().prog)));
    expect(back.trail).toBe("menos"); expect(back.challenges["menos"]!.wins).toBe(1);
  });
  it("a rematch with no modifiers is still a rematch", () => {
    const g = make(), b = bossById("menos")!;
    const e = g.startChallenge(b, REMATCH, g.p);
    e.hp = 0; g.updateEnemies(1 / 60);
    expect(g.prog.challenges["menos"]!.wins).toBe(1);
    expect(g.inv.frag_menos).toBe(0);
  });
  it("the snapshot shows the party, each boss's record and why it cannot start", () => {
    const g = make(); g.story.bosses.push("menos");
    const s = g.snapshot().challenge;
    expect(s.party).toBe(1);
    expect(s.bosses.find((q) => q.id === "menos")!.beaten).toBe(true);
    expect(s.bosses.find((q) => q.id === "kyoru")!.why).toBe("Defeat it once first.");
    expect(g.challengeDifficulty(["swift", "reinforced"])).toBe(4);
  });
});
