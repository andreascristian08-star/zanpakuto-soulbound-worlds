// The first three Living World bosses: their life and damage numbers, Kyoru's entrance and attacks, Grand Fischer's
// three forms (the girl's conversation, the transformation, the mask cinematic, the Awakened phase), and that the
// final rewards come only after phase 2.
import { describe, expect, it } from "vitest";
import { Game } from "../game/engine";
import { ZANPAKUTO } from "../game/zanpakuto";
import { BOSSES, bossById, npcById } from "../game/story";
import { BOSS_FRAMES, bossFrame } from "../game/bosses";
import { FRAMES as HOLLOW_FRAMES, hollowFrame } from "../game/hollows";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const z = ZANPAKUTO[0]!;
const fresh = () => { const g = new Game(fakeCanvas(), z, 77); g.p.hp = g.maxHp = 9999; return g; };
const bossOf = (g: Game) => g.enemies.find((e) => e.kind === "kyoru" || e.kind === "fischer" || e.kind === "grande")!;
const run = (g: Game, s: number) => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };

describe("boss numbers (the owner's)", () => {
  it("Menos Grande 500, Kyoru 350, Grand Fischer 700 then 900, and the listed damage", () => {
    const m = bossById("menos")!, k = bossById("kyoru")!, f = bossById("fischer")!;
    expect([m.hp, m.dmg, m.atk["stompDmg"], m.atk["ceroDmg"], m.atk["ceroTick"]]).toEqual([500, 8, 15, 8, 0.5]);
    expect([k.hp, k.atk["swordDmg"], k.atk["slashDmg"], k.atk["slashLen"], k.atk["slashHigh"]]).toEqual([350, 20, 20, 20, 7]);
    expect([f.hp, f.atk["hp2"], f.atk["chargeDmg"], f.atk["ceroDmg"], f.atk["ceroWarn"], f.atk["swordDmg"]]).toEqual([700, 900, 25, 40, 1, 8]);
    expect(BOSSES.filter((b) => ["menos", "kyoru", "fischer"].includes(b.id)).every((b) => b.fixedHp)).toBe(true);
  });
  it("every sprite animation has the frame count from the sheets", () => {
    expect(HOLLOW_FRAMES.grande).toMatchObject({ idle: 8, move: 8, hurt: 4, cero: 6, stomp: 6, death: 5 });
    expect(BOSS_FRAMES.kyoru).toEqual({ idle: 6, walk: 6, run: 6, dash: 6, combo: 6, cero: 8, hurt: 3, death: 5 });
    expect(BOSS_FRAMES.fischer1).toMatchObject({ idle: 4, move: 6, charge: 6, cast: 6 });
    expect(BOSS_FRAMES.fischer2).toMatchObject({ idle: 4, move: 6, combo: 6, cast: 6 });
    // and every frame actually paints something, different from the frame before
    for (const look of ["kyoru", "fischer1", "fischer2"] as const) for (const [a, n] of Object.entries(BOSS_FRAMES[look])) {
      let prev = "";
      for (let f = 0; f < n; f++) { const p = bossFrame(look, a as never, f), sig = Buffer.from(p.data).toString("base64"); expect(p.data.some((v, i) => i % 4 === 3 && v > 0)).toBe(true); if (n > 1 && a !== "hurt") expect(sig).not.toBe(prev); prev = sig; }
    }
    expect(hollowFrame("grande", "hurt", 3).h).toBeGreaterThan(400);
  });
});

describe("Kyoru", () => {
  const summon = () => {
    const g = fresh();
    g.story.bosses.push("menos"); g.story.quests["rift"] = { s: "done", n: 0 };
    g.spawnBoss(bossById("kyoru")!);
    return g;
  };
  it("enters in a cinematic with his name, and cannot be hurt until it ends", () => {
    const g = summon(), k = bossOf(g);
    expect(k.max).toBe(350);
    expect(g.cine?.kind).toBe("kyoru");
    expect(g.cine?.title).toBe("KYORU – ARRANCAR");
    g.hurtEnemy(k, 50, 1, false);
    expect(k.hp).toBe(350);
    run(g, 4);
    expect(g.cine).toBeNull();
    g.hurtEnemy(k, 50, 1, false);
    expect(k.hp).toBe(300);
  });
  it("his travelling slash goes 20 blocks, stands 7 blocks tall and does 20", () => {
    const g = summon(), k = bossOf(g);
    run(g, 4);
    k.state = 3; k.st = 0;
    g.kyoru(k, g.p as never, 1 / 60, 1);
    const s = g.projs.find((q) => q.shape === "slash" && q.dmg === 20)!;
    expect(s).toBeTruthy();
    expect(Math.round(Math.abs(s.vx) * s.life)).toBe(20 * 16);
    expect(s.tall! * 2).toBe(7 * 16);
  });
  it("never stands still: over a fight he dashes, cuts, throws slashes and fires Cero volleys and the Cross Cero", () => {
    const g = summon(), k = bossOf(g), seen = new Set<number>();
    run(g, 4);
    for (let i = 0; i < 60 * 40; i++) { g.p.hp = 9999; g.update(1 / 60); seen.add(k.state); }
    for (const s of [1, 2, 3, 4, 5]) expect(seen.has(s)).toBe(true);
  });
});

describe("Grand Fischer", () => {
  const meet = () => {
    const g = fresh();
    g.story.bosses.push("menos", "kyoru");
    return g;
  };
  it("the girl asks the exact question, with two different answers", () => {
    const girl = npcById("girl")!;
    expect(girl.choice?.question).toBe("Why are you all alone out here? Where is your family?");
    expect(girl.choice?.answers.map((a) => a.label)).toEqual(["Don't worry. I'll help you find someone.", "Something about this doesn't feel right. Who are you really?"]);
    expect(girl.choice?.answers[0]!.reply).not.toEqual(girl.choice?.answers[1]!.reply);
    expect(girl.choice?.open.slice(0, 3)).toEqual(["Oh... you're here...", "I'm so glad...", "I was so alone..."]);
  });
  it("transforms from the girl in a cinematic, then fights as the Hollow at 700", () => {
    const g = meet(), b = bossById("fischer")!;
    g.spawnBoss(b, { x: g.p.x + 100, y: g.p.y });
    const f = bossOf(g);
    expect(g.cine?.kind).toBe("girl");
    expect(g.cine?.title).toBe("GRAND FISCHER – THE TRUE FORM REVEALED");
    g.hurtEnemy(f, 100, 1, false);
    expect(f.hp).toBe(700);
    run(g, 5.2);
    expect(g.cine).toBeNull();
    expect(f.max).toBe(700);
  });
  it("at zero, the mask comes off in its own cinematic; no reward until the Awakened form at 900 falls", () => {
    const g = meet(), b = bossById("fischer")!;
    g.spawnBoss(b, { x: g.p.x + 100, y: g.p.y });
    run(g, 5.2);
    const f = bossOf(g);
    f.hp = 0;
    g.updateEnemies(1 / 60);
    expect(g.cine?.kind).toBe("mask");
    expect(g.cine?.title).toBe("GRAND FISCHER – AWAKENED FORM");
    expect(g.story.bosses).not.toContain("fischer");
    expect(g.enemies).toContain(f);
    expect(g.projs.filter((q) => !q.friendly)).toHaveLength(0);
    run(g, 5.6);
    expect(g.cine).toBeNull();
    expect(f.ph).toBe(2);
    expect(f.max).toBe(900);
    expect(g.snapshot().boss?.name).toBe("Awakened Grand Fischer");
    expect(f.h).toBeLessThan(64); // a man-sized body now
    f.hp = 0;
    g.updateEnemies(1 / 60);
    expect(g.enemies).not.toContain(f);
  });
  it("falling Ceros give exactly one second of warning and do 40", () => {
    const g = meet(), b = bossById("fischer")!;
    g.spawnBoss(b, { x: g.p.x + 100, y: g.p.y });
    run(g, 5.2);
    const f = bossOf(g);
    f.state = 3; f.st = 0;
    g.fischer(f, g.p as never, 1 / 60, 1);
    expect(g.hazards.length).toBeGreaterThan(0);
    expect(g.hazards.every((h) => h.warn === 1 && h.dmg === 40)).toBe(true);
  });
});
