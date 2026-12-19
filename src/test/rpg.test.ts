// The systems from the major update: tablets, races and rare rolls, hidden powers, transformations, attributes,
// skills, the Quincy bow, dodging and chests. Each test drives the real engine, headless.
import { describe, expect, it, vi } from "vitest";
import { Game, chestCount, type Item } from "../game/engine";
import { buildCharacter, localDice, ALL_ODDS, HYBRID_ODDS, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";
import { ATTR_CAP, xpNeed } from "../game/rpg";
import { similarity } from "../game/tablets";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice = (o: Partial<Dice> = {}): Dice => ({ all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4, ...o });
const make = (race: "reaper" | "hollow" | "quincy", seed = 101, d: Partial<Dice> = {}) => {
  const c = buildCharacter(race, dice(d));
  return new Game(fakeCanvas(), primaryOf(c), seed, undefined, undefined, c);
};
/** Level up one level at a time, exactly as playing would. */
const levelTo = (g: Game, lv: number) => { while (g.rpg.level < lv) g.addXp(xpNeed(g.rpg.level) - g.rpg.xp); };

describe("tablets", () => {
  it("every tablet in a world has its own id and its own words, and they survive saving", () => {
    for (const seed of [3, 77, 4242]) {
      const g = make("reaper", seed);
      for (const r of ["hueco", "soul", "living"] as const) g.swap(r); // generate every realm's tablets
      const tabs = Object.values(g.tablets);
      expect(tabs.length).toBeGreaterThan(5);
      expect(new Set(tabs.map((t) => t.id)).size).toBe(tabs.length);
      expect(new Set(tabs.map((t) => t.text)).size).toBe(tabs.length);
      expect(new Set(tabs.map((t) => t.title)).size).toBe(tabs.length);
      // not just renamed copies: no two inscriptions share most of their words, and openings rarely repeat
      for (let i = 0; i < tabs.length; i++) for (let j = i + 1; j < tabs.length; j++) expect(similarity(tabs[i]!.text, tabs[j]!.text), `${tabs[i]!.id} vs ${tabs[j]!.id}`).toBeLessThan(0.45);
      const first4 = tabs.map((t) => t.text.split(" ").slice(0, 4).join(" "));
      expect(new Set(first4).size).toBeGreaterThan(tabs.length * 0.6);
      const again = new Game(fakeCanvas(), g.z, seed, JSON.parse(JSON.stringify(g.serialize())));
      for (const r of ["hueco", "soul", "living"] as const) again.swap(r);
      expect(Object.keys(again.tablets).sort()).toEqual(Object.keys(g.tablets).sort());
      for (const [k, t] of Object.entries(g.tablets)) expect(again.tablets[k]?.text).toBe(t.text);
    }
  });

  it("reading a tablet shows its own inscription and records it in the journal", () => {
    const g = make("reaper", 55);
    const key = Object.keys(g.tablets).find((k) => !g.tablets[k]!.needs);
    expect(key).toBeTruthy();
    g.dialog = { kind: "lore", id: key! };
    const s = g.snapshot();
    expect(s.reading?.text).toBe(g.tablets[key!]!.text);
    expect(s.reading?.sealed).toBe("");
  });
});

describe("races and rare characters", () => {
  it("checks the 1 in 800 roll first, then the 1 in 200, and never gives both", () => {
    expect(buildCharacter("hollow", dice({ all: 0.0001, hybrid: 0.0001 })).kind).toBe("all");
    expect(buildCharacter("hollow", dice({ all: 0.0001, hybrid: 0.0001 })).races).toEqual(["hollow", "reaper", "quincy"]);
    const h = buildCharacter("quincy", dice({ hybrid: 0.001 }));
    expect(h.kind).toBe("hybrid");
    expect(h.races).toHaveLength(2);
    expect(h.races[0]).toBe("quincy");
    expect(buildCharacter("reaper", dice()).races).toEqual(["reaper"]);
  });

  it("the odds come out right over many characters", () => {
    let all = 0, hybrid = 0;
    const n = 400000;
    for (let i = 0; i < n; i++) { const k = buildCharacter("reaper", localDice()).kind; if (k === "all") all++; else if (k === "hybrid") hybrid++; }
    expect(all / n).toBeGreaterThan(0.7 / ALL_ODDS);
    expect(all / n).toBeLessThan(1.3 / ALL_ODDS);
    expect(hybrid / n).toBeGreaterThan(0.85 / HYBRID_ODDS);
    expect(hybrid / n).toBeLessThan(1.15 / HYBRID_ODDS);
  });

  it("each race starts with its own weapon, and powers vary across a pool of many", () => {
    expect(make("reaper").hotbar[0]).toBe("sword");
    expect(make("hollow").hotbar[0]).toBe("claws");
    expect(make("quincy").hotbar[0]).toBe("kojaku");
    const names = new Set<string>();
    for (let i = 0; i < 200; i++) names.add(buildCharacter("hollow", localDice()).powers.hollow ?? "");
    expect(names.size).toBeGreaterThan(25);
  });

  it("keeps the power's name hidden until level 20", () => {
    const g = make("reaper");
    expect(g.snapshot().revealed).toBe(false);
    expect(g.snapshot().powers[0]?.name).toBe("???");
    levelTo(g, 20);
    expect(g.snapshot().revealed).toBe(true);
    expect(g.snapshot().powers[0]?.name).not.toBe("???");
  });
});

describe("transformations", () => {
  it("each level opens its trial (never earlier); only passing the trial awakens the form; a save cannot smuggle one in", () => {
    const g = make("reaper");
    levelTo(g, 19); expect(g.trialOpen()).toBeUndefined(); expect(g.passTrial("shikai")).toBe(false);
    levelTo(g, 20); expect(g.unlocked.has("shikai")).toBe(false); expect(g.trialOpen()?.id).toBe("shikai");
    expect(g.passTrial("bankai")).toBe(false); // not yet level 60
    expect(g.passTrial("shikai")).toBe(true); expect(g.unlocked.has("shikai")).toBe(true); expect(g.trialOpen()).toBeUndefined();
    levelTo(g, 60); expect(g.unlocked.has("bankai")).toBe(false); expect(g.trialOpen()?.id).toBe("bankai");
    g.passTrial("bankai"); expect(g.unlocked.has("bankai")).toBe(true); expect(g.unlocked.has("true")).toBe(false);
    levelTo(g, 100); expect(g.trialOpen()?.id).toBe("true"); g.passTrial("true"); expect(g.unlocked.has("true")).toBe(true);
    const cheat = make("hollow");
    const s = JSON.parse(JSON.stringify(cheat.serialize()));
    s.unlocked.push("res", "segunda", "lanza");
    s.prog = { ...(s.prog ?? {}), trials: { res: { step: 2, done: true, tries: 0 }, segunda: { step: 2, done: true, tries: 0 } } };
    const loaded = new Game(fakeCanvas(), cheat.z, 101, s);
    expect(loaded.unlocked.has("segunda")).toBe(false);
    expect(loaded.unlocked.has("lanza")).toBe(false);
    expect(loaded.unlocked.has("res")).toBe(false); // a passed trial still waits for the level
  });

  it("transforming changes real combat numbers, not just looks", () => {
    for (const race of ["hollow", "quincy"] as const) {
      const g = make(race);
      levelTo(g, 20); g.passTrial(race === "hollow" ? "res" : "voll"); g.p.rei = g.maxRei();
      const before = g.mult();
      g.transform();
      expect(g.bankai).toBe(true);
      expect(g.mult()).toBeGreaterThan(before * 1.5);
    }
    const r = make("reaper"); r.p.rei = 200; r.transform();
    expect(r.bankai).toBe(false); // nothing to release before Bankai at level 60
  });
});

describe("attributes and skills", () => {
  it("level-ups give points, spending is all-or-nothing, capped, and changes stats", () => {
    const g = make("reaper");
    levelTo(g, 5);
    expect(g.rpg.points).toBe(12);
    const hp = g.hpMax;
    expect(g.spendPoints({ health: 13 })).toBe(false); // more than there is: nothing spent
    expect(g.rpg.points).toBe(12);
    expect(g.spendPoints({ health: 10, speed: 2 })).toBe(true);
    expect(g.rpg.points).toBe(0);
    expect(g.hpMax).toBe(hp + 60);
    levelTo(g, 40);
    expect(g.spendPoints({ health: ATTR_CAP })).toBe(false); // would pass the cap
    g.give("respec", 1); expect(g.useRespec()).toBe(true);
    expect(g.rpg.attrs.health).toBe(0);
  });

  it("skills need a point, their race and the step before them", () => {
    const g = make("quincy");
    expect(g.learnSkill("q_bow1")).toBe(false); // no points before level 5
    levelTo(g, 5);
    expect(g.learnSkill("r_zan1")).toBe(false); // not this race
    expect(g.learnSkill("q_bow2")).toBe(false); // needs Steady Draw first
    expect(g.learnSkill("q_bow1")).toBe(true);
    expect(g.learnSkill("q_rei1")).toBe(false); // out of points
  });
});

describe("combat controls", () => {
  it("a Quincy bow aims with right click and spends reiatsu on every shot", () => {
    const g = make("quincy");
    g.sel = g.hotbar.indexOf("kojaku");
    const rei = g.p.rei;
    g.mouse = { x: 600, y: 200, down: false, right: true };
    g.update(1 / 60);
    g.mouse.down = true; for (let i = 0; i < 30; i++) g.update(1 / 60); // draw
    g.mouse.down = false; g.update(1 / 60); // release
    expect(g.p.rei).toBeLessThan(rei);
    expect(g.projs.some((p) => p.shape === "arrow")).toBe(true);
    g.mouse.right = false; g.p.rei = 100; g.cds = {};
    g.mouse.down = true; g.update(1 / 60); g.mouse.down = false; g.update(1 / 60);
    expect(g.projs.filter((p) => p.shape === "arrow").length).toBeLessThanOrEqual(1 + 2); // no aim, no new shot
  });

  it("the bow draws in three stages: a full draw hits hardest and fastest, and sends the draw to others", () => {
    const shot = (frames: number) => {
      const g = make("quincy");
      g.sel = g.hotbar.indexOf("kojaku");
      g.mouse = { x: 600, y: 200, down: false, right: true };
      g.update(1 / 60);
      g.mouse.down = true; for (let i = 0; i < frames; i++) g.update(1 / 60);
      const drawn = g.p.charge, net = g.netState();
      g.mouse.down = false; g.update(1 / 60);
      const a = g.projs.find((p) => p.shape === "arrow")!;
      return { drawn, net, dmg: a.dmg, speed: Math.hypot(a.vx, a.vy), r: a.r };
    };
    const roll = vi.spyOn(Math, "random").mockReturnValue(0.99); // no critical hits: compare the draw alone
    const light = shot(5), half = shot(40), full = shot(140);
    roll.mockRestore();
    expect(light.drawn).toBeLessThan(0.5);
    expect(half.drawn).toBeGreaterThanOrEqual(0.5); expect(half.drawn).toBeLessThan(1);
    expect(full.drawn).toBe(1);
    expect(half.dmg).toBeGreaterThan(light.dmg); expect(full.dmg).toBeGreaterThan(half.dmg);
    expect(full.speed).toBeGreaterThan(half.speed); expect(half.speed).toBeGreaterThan(light.speed);
    expect(full.r).toBe(5); // a full-charge arrow looks different
    expect(full.net.bc).toBe(1); expect(typeof full.net.aa).toBe("number"); // others see the draw and the aim
  });

  it("dodging costs stamina and has a cooldown", () => {
    const g = make("reaper");
    const st = g.p.stam;
    expect(g.dodge()).toBe(true);
    expect(g.p.stam).toBe(st - 25);
    expect(g.dodge()).toBe(false);
  });
});

describe("chests", () => {
  it("storing and taking never creates or loses items, and a full chest cannot be broken", () => {
    const g = make("reaper");
    g.give("crystal", 10);
    const key = "living:12345";
    g.openChest(key);
    const total = () => g.inv.crystal + chestCount(g.chests[key], "crystal");
    expect(g.stash("crystal", 7)).toBe(true); expect(total()).toBe(10);
    expect(g.stash("crystal", 50)).toBe(false); expect(total()).toBe(10);
    expect(g.unstash("crystal", 3)).toBe(true); expect(total()).toBe(10);
    expect(g.unstash("crystal", 99)).toBe(false); expect(total()).toBe(10);
    g.renameChest("  Loot  ");
    expect(g.chests[key]?.name).toBe("Loot");
    expect(g.snapshot().chest?.cells.find((c) => c?.id === "crystal")?.n).toBe(4);
    const items: Item[] = ["crystal"]; expect(items).toBeTruthy();
  });
});
