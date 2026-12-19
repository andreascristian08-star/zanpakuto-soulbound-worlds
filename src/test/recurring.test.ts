// Recurring people of the new lands, their questlines, the land's discoveries and rare world events.
import { describe, expect, it } from "vitest";
import { Game, TS, WW, type SaveData } from "../game/engine";
import { RECURRING, RECURRING_QUESTS, REMNANT_TEXT } from "../game/recurring";
import { CHAPTERS, chapterOf, greeting, npcById, questProgress, questsOffered } from "../game/story";
import { REGION, regionBiome, regionStart, type LBiome } from "../game/biomes";
import { REMNANT } from "../game/blocks";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice = (o: Partial<Dice> = {}): Dice => ({ all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4, ...o });
const make = (race: "reaper" | "hollow" | "quincy" = "reaper", save?: SaveData) => { const c = buildCharacter(race, dice()); const g = new Game(fakeCanvas(), primaryOf(c), 4242, save, undefined, c); g.paused = false; g.enemies = []; g.eliteChance = 0; return g; };
const talkTo = (g: Game, id: string) => { g.dialog = { kind: "talk", id }; };
const region = (b: LBiome) => { let k = Math.ceil((WW + 400) / REGION); while (regionBiome(4242, k) !== b) k++; return Math.round((regionStart(4242, k) + regionStart(4242, k + 1)) / 2); };

describe("recurring people", () => {
  it("each has a name, a face, a story, words for every stage, topics and a questline", () => {
    for (const n of RECURRING) {
      expect(n.name && n.trait && n.look).toBeTruthy();
      expect(n.roam?.length).toBeGreaterThan(1);
      expect(n.topics.length).toBeGreaterThanOrEqual(3);
      expect(n.greet.length).toBeGreaterThanOrEqual(3);
      expect(RECURRING_QUESTS.filter((q) => q.npc === n.id).length).toBeGreaterThanOrEqual(3);
    }
    const kinds = new Set(RECURRING_QUESTS.map((q) => q.obj.kind));
    for (const k of ["count", "find", "biome", "collect", "kill", "form", "talk", "realm"]) expect(kinds.has(k as never)).toBe(true);
  });
  it("what they say follows the story: different words after each Living World boss and after the gateway", () => {
    const g = make(), k = npcById("kaito")!, seen = new Set<string>();
    seen.add(greeting(k, g.story));
    for (const b of ["menos", "kyoru", "fischer"] as const) { g.story.bosses.push(b); seen.add(greeting(k, g.story)); }
    g.story.realms.push("hueco"); seen.add(greeting(k, g.story));
    expect(seen.size).toBe(5);
  });
  it("they keep one face and place, and move on as the story moves (never twice in one world)", () => {
    const g = make();
    const a = g.travellerSpot("kaito");
    expect(a).not.toBeNull(); expect(g.lbiome(a!)).toBe("town");
    expect(g.npcs.filter((n) => n.id === "kaito").length).toBe(1);
    g.story.bosses.push("menos"); g.npcs = g.people();
    const b = g.travellerSpot("kaito");
    expect(b).not.toBe(a); expect(g.lbiome(b!)).toBe("forest");
    expect(g.npcs.filter((n) => n.id === "kaito").length).toBe(1);
    const ids = g.npcs.map((n) => n.id); expect(new Set(ids).size).toBe(ids.length);
    const kn = g.npcs.find((n) => n.id === "kaito")!; expect(g.hits({ x: kn.x, y: kn.y, w: 12, h: 28 } as never)).toBe(false);
  });
  it("people of one race come only to that race; the stranger only after the giant falls", () => {
    expect(make("reaper").npcs.some((n) => n.id === "haruka")).toBe(true);
    expect(make("hollow").npcs.some((n) => n.id === "haruka")).toBe(false);
    expect(make("hollow").npcs.some((n) => n.id === "oldbone")).toBe(true);
    expect(make("quincy").npcs.some((n) => n.id === "elise")).toBe(true);
    const g = make(); expect(g.npcs.some((n) => n.id === "stranger")).toBe(false);
    g.story.bosses.push("menos"); g.npcs = g.people(); expect(g.npcs.some((n) => n.id === "stranger")).toBe(true);
  });
});

describe("their questlines", () => {
  it("Kaito's first steps: a discovery in the land, then masks; the next step opens only after the giant", () => {
    const g = make(); talkTo(g, "kaito");
    expect(questsOffered("kaito", g.story).map((q) => q.id)).toEqual(["k1"]);
    expect(g.accept("k1")).toBe(true);
    const x = region("village"); let found = false;
    for (let xx = x - 70; xx < x + 70 && !found; xx++) for (let y = 20; y < 140 && !found; y++) if (g.get(xx, y) === REMNANT) { g.discoverRemnant(xx, y); found = true; }
    expect(found).toBe(true);
    expect(g.story.found).toContain("rem@village");
    talkTo(g, "kaito"); const shards = g.inv.shard;
    expect(g.complete("k1")).toBe(true); expect(g.inv.shard).toBeGreaterThan(shards);
    expect(questsOffered("kaito", g.story).map((q) => q.id)).toEqual(["k2"]);
    g.accept("k2"); g.give("mask", 8); expect(g.complete("k2")).toBe(true);
    expect(g.inv.bait).toBeGreaterThan(0); // preparation for the Menos Grande
    expect(questsOffered("kaito", g.story).length).toBe(0);
    g.story.bosses.push("menos");
    expect(questsOffered("kaito", g.story).map((q) => q.id)).toEqual(["k3"]);
  });
  it("counted objectives count only after the quest is taken: elites, breaches, tablets", () => {
    const g = make(); g.story.bosses.push("menos"); g.npcs = g.people(); talkTo(g, "stranger"); g.accept("s1");
    const q = RECURRING_QUESTS.find((x) => x.id === "s1")!;
    for (let i = 0; i < 2; i++) { const e = g.mkEnemy("hollow", g.p.x + 300, g.p.y); g.makeElite(e, "swift"); e.hp = 0; g.updateEnemies(1 / 60); }
    expect(questProgress(q, g.story, g.inv)).toEqual({ have: 2, need: 2 });
  });
  it("reaching a biome counts for a quest that asks for it", () => {
    const g = make(); g.story.bosses.push("menos"); g.story.quests["a1"] = { s: "done", n: 2 }; talkTo(g, "ayame"); expect(g.accept("a2")).toBe(true);
    const x = region("mountain"); g.p.x = x * TS; g.p.y = ((g.topAt(x) ?? 60) - 2) * TS; g.discover();
    expect(questProgress(RECURRING_QUESTS.find((q) => q.id === "a2")!, g.story, g.inv).have).toBe(1);
  });
  it("progress is saved with the character", () => {
    const g = make(); talkTo(g, "kaito"); g.accept("k1");
    const again = make("reaper", JSON.parse(JSON.stringify(g.serialize())) as SaveData);
    expect(again.story.quests["k1"]?.s).toBe("active");
  });
});

describe("chapters, discoveries and events", () => {
  it("a new chapter between Grand Fischer and the gateway; worlds already past it skip it", () => {
    expect(CHAPTERS.map((c) => c.id)).toContain("c3d");
    const g = make(); g.story.met.push("urahara"); g.story.quests["rift"] = { s: "done", n: 0 }; g.story.bosses.push("menos", "kyoru", "fischer");
    expect(chapterOf(g.story).chapter?.id).toBe("c3d");
    g.story.realms.push("hueco"); expect(chapterOf(g.story).chapter?.id).not.toBe("c3d");
  });
  it("the land's remnants tell their own stories, into the journal", () => {
    expect(Object.keys(REMNANT_TEXT).length).toBeGreaterThanOrEqual(9);
    const g = make(), x = region("cemetery"); let n = 0;
    for (let xx = x - 70; xx < x + 70; xx++) for (let y = 20; y < 140; y++) if (g.get(xx, y) === REMNANT) { g.discoverRemnant(xx, y); n++; }
    expect(n).toBeGreaterThan(0);
    expect(g.snapshot().discoveries.length).toBe(n);
  });
  it("rare events come by day and place, the same for everyone, and only some days", () => {
    const a = make(), b = make(), x = region("cemetery");
    let seen = 0;
    for (let d = 1; d < 60; d++) for (const g of [a, b]) { g.day = d; g.time = 0.95; g.p.x = x * TS; }
    for (let d = 1; d < 60; d++) { a.day = d; b.day = d; expect(a.worldEvent()).toBe(b.worldEvent()); if (a.worldEvent()) seen++; }
    expect(seen).toBeGreaterThan(3); expect(seen).toBeLessThan(40);
    for (let d = 1; d < 60; d++) { a.day = d; if (a.worldEvent()) expect(a.worldEvent()).toBe("apparition"); }
  });
});
