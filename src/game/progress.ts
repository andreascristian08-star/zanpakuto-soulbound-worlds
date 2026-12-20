// A character's own long-term progress in the expansion's systems: movement and ability mastery, awakening trials,
// loadouts, ancient knowledge, dungeon records and boss challenges. It belongs to the character (saved in their
// character save, never the world), so in a shared world each player keeps their own. One record, checked on load.
import type { MoveStyle } from "./combat";

export interface TrialState { step: number; done: boolean; tries: number }
export interface Loadout { name: string; slots: string[] }
export interface Prog {
  /** Movement mastery experience by style. */ move: Partial<Record<MoveStyle, number>>;
  /** Ability mastery experience by ability id. */ abil: Record<string, number>;
  /** Awakening trials by form id: how far along, and whether passed. */ trials: Record<string, TrialState>;
  /** Saved ability loadouts and the one in use. */ loadouts: Loadout[]; active: number;
  /** Ancient knowledge: tablets read (by id), collections completed, recipes and places revealed, boss research. */
  know: { tablets: string[]; collections: string[]; recipes: string[]; places: string[]; research: string[] };
  /** Spiritual Breaches cleared, first-discovery rewards already taken, and hidden breaches sensed (by breach id). */ breaches: { cleared: number; firsts: string[]; found: string[];
    /** How often each breach was cleared (its layout changes only then), and the rooms and chests already done in one
     *  the player left part-way (it waits as they left it). */ runs: Record<string, number>; inside: Record<string, { rooms: number[]; chests: number[] }> };
  /** Elite foes defeated, by variant. */ elites: Record<string, number>;
  /** Boss challenge records: wins and the hardest set of modifiers beaten. */ challenges: Record<string, { wins: number; best: number }>;
  /** Titles earned. */ titles: string[];
  /** Cosmetics won (movement trails, by boss id), and the trail worn ("" = the race's own). */ cosmetics: string[]; trail: string;
}

export const newProg = (): Prog => ({ move: {}, abil: {}, trials: {}, loadouts: [], active: 0, know: { tablets: [], collections: [], recipes: [], places: [], research: [] }, breaches: { cleared: 0, firsts: [], found: [], runs: {}, inside: {} }, elites: {}, challenges: {}, titles: [], cosmetics: [], trail: "" });

const num = (v: unknown, max = 1e7) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);
const strs = (v: unknown, max = 500) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string" && s.length < 80).slice(0, max) : []);
const rec = <T>(v: unknown, f: (x: unknown) => T, max = 300): Record<string, T> => {
  const o: Record<string, T> = {};
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, max)) if (k.length < 80) o[k] = f(x);
  return o;
};
/** Read a saved record, keeping only what makes sense (an old save, or someone else's tampering, gives defaults). */
export function progFrom(raw: unknown): Prog {
  const p = newProg();
  if (!raw || typeof raw !== "object") return p;
  const r = raw as Record<string, unknown>;
  p.move = rec(r["move"], (x) => num(x)) as Prog["move"];
  p.abil = rec(r["abil"], (x) => num(x));
  p.trials = rec(r["trials"], (x) => { const t = (x ?? {}) as Record<string, unknown>; return { step: num(t["step"], 99), done: t["done"] === true, tries: num(t["tries"], 1e5) }; });
  p.loadouts = Array.isArray(r["loadouts"]) ? (r["loadouts"] as unknown[]).slice(0, 6).map((l, i) => { const o = (l ?? {}) as Record<string, unknown>; return { name: typeof o["name"] === "string" ? (o["name"] as string).slice(0, 24) : `Loadout ${i + 1}`, slots: strs(o["slots"], 8) }; }) : [];
  p.active = Math.min(Math.max(0, p.loadouts.length - 1), num(r["active"], 5));
  const k = (r["know"] ?? {}) as Record<string, unknown>;
  p.know = { tablets: strs(k["tablets"], 2000), collections: strs(k["collections"]), recipes: strs(k["recipes"]), places: strs(k["places"]), research: strs(k["research"]) };
  const b = (r["breaches"] ?? {}) as Record<string, unknown>;
  const ints = (x: unknown) => (Array.isArray(x) ? (x as unknown[]).filter((v): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 64).slice(0, 64) : []);
  p.breaches = { cleared: num(b["cleared"]), firsts: strs(b["firsts"], 2000), found: strs(b["found"], 2000), runs: rec(b["runs"], (x) => num(x)),
    inside: rec(b["inside"], (x) => { const o = (x ?? {}) as Record<string, unknown>; return { rooms: ints(o["rooms"]), chests: ints(o["chests"]) }; }) };
  p.elites = rec(r["elites"], (x) => num(x));
  p.challenges = rec(r["challenges"], (x) => { const c = (x ?? {}) as Record<string, unknown>; return { wins: num(c["wins"]), best: num(c["best"], 10) }; });
  p.titles = strs(r["titles"], 100);
  p.cosmetics = strs(r["cosmetics"], 50);
  p.trail = typeof r["trail"] === "string" && p.cosmetics.includes(r["trail"]) ? r["trail"] : "";
  return p;
}
