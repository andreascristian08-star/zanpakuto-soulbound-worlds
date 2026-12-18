import { expect, it, vi } from "vitest";
import { Game } from "../game/engine";
import { BOSSES } from "../game/story";
import { ZANPAKUTO } from "../game/zanpakuto";

const game = () => new Game({ getContext: () => ({}), width: 0, height: 0, style: {} } as unknown as HTMLCanvasElement, ZANPAKUTO[0]!, 78);
it("Fischer's three phases and mask removal protect him, then award only his final defeat", () => {
  const g = game(), f = g.spawnBoss(BOSSES[2]!);
  expect(f).toMatchObject({ ph: 0, hp: 700, state: 9 });
  g.hurtEnemy(f, 999, 1, true); expect(f.hp).toBe(700);
  g.fischer(f, g.p, 3, 1);
  expect(f.ph).toBe(1);
  g.hurtEnemy(f, 999, 1, true); g.updateEnemies(1/60);
  expect(f).toMatchObject({ ph: 1.5, state: 8, hp: 1, dot: 0 });
  expect(g.cine?.dur).toBe(3.5); expect(g.story.bosses).not.toContain("fischer");
  g.hurtEnemy(f, 5000, 1, false); expect(f.hp).toBe(1);
  g.endCine(); expect(f).toMatchObject({ ph: 2, hp: 900 });
  g.hurtEnemy(f, 999, 1, false); g.updateEnemies(1/60);
  expect(g.story.bosses).toContain("fischer"); expect(g.inv.frag_fischer).toBe(1);
  g.updateEnemies(1/60); expect(g.inv.frag_fischer).toBe(1);
});
it("Cero warns for one second, strikes only once in its bounds, and guests cannot deal damage", () => {
  const g = game(), hit = vi.spyOn(g, "strike"), A = BOSSES[2]!.atk;
  g.ceros(1, g.p, A);
  expect(g.hazards[0]).toMatchObject({ warn: 1, width: 120, height: 200, dmg: 40 });
  g.updateHazards(0.99); expect(hit).not.toHaveBeenCalled();
  g.updateHazards(0.01); expect(hit).toHaveBeenCalledTimes(1);
  g.updateHazards(0.1); expect(hit).toHaveBeenCalledTimes(1);
  g.guest = true; g.ceros(1, g.p, { ...A, ceroWidth: 160 }); g.updateHazards(1);
  expect(hit).toHaveBeenCalledTimes(1);
});
it("Kyoru has a protected entrance, travelling slash, and three Cero bolts", () => {
  const g = game(), e = g.spawnBoss(BOSSES[1]!);
  expect(e).toMatchObject({ hp: 350, st: 3, state: 9 });
  g.hurtEnemy(e, 100, 1, false); expect(e.hp).toBe(350);
  g.kyoru(e, g.p, 3, 1); expect(e.state).toBe(0);
  e.state = 2; e.st = 0; g.kyoru(e, g.p, 1/60, 1);
  expect(g.projs.at(-1)).toMatchObject({ shape: "slash", dmg: 20 });
  e.state = 4; e.st = 0; g.kyoru(e, g.p, 1/60, 1);
  expect(g.projs.slice(-3).map(p => p.dmg)).toEqual([15,15,15]);
});
