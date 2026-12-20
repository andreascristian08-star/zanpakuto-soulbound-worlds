// Boss rematches. A boss already beaten can be called again with challenge modifiers chosen by the player. The
// first fight is never touched (its numbers stay the owner's); only a challenge changes how the boss fights, and
// it pays its own repeatable rewards (materials, titles, movement-trail cosmetics) instead of the story's.
import type { BossId } from "./story";
import type { Item } from "./engine";

export const CHALLENGES = ["aggressive", "swift", "unstable", "reinforced", "relentless", "enhanced"] as const;
export type ChalId = (typeof CHALLENGES)[number];
export const CHAL_NAME: Record<ChalId, string> = { aggressive: "Aggressive", swift: "Swift", unstable: "Unstable Reiatsu", reinforced: "Reinforced", relentless: "Relentless", enhanced: "Enhanced" };
export const CHAL_DESC: Record<ChalId, string> = {
  aggressive: "Attacks far more often", swift: "Moves and recovers faster", unstable: "Its pressure rains down around you",
  reinforced: "More life and armour plates to break", relentless: "Hard to stagger, and mends when left alone", enhanced: "Every blow hits harder",
};
/** How much each adds to the difficulty. */
export const CHAL_DIFF: Record<ChalId, number> = { aggressive: 2, swift: 2, unstable: 2, reinforced: 1, relentless: 2, enhanced: 2 };
/** Set on every rematch, modifiers or not: a rematch never pays the story's rewards again. */
export const REMATCH = 64;
export const maskOf = (mods: readonly ChalId[]) => mods.reduce((m, id) => m | (1 << CHALLENGES.indexOf(id)), 0);
export const modsOf = (mask: number): ChalId[] => CHALLENGES.filter((_, i) => mask & (1 << i));
export const has = (mask: number | undefined, id: ChalId) => !!mask && !!(mask & (1 << CHALLENGES.indexOf(id)));
/** A difficulty rating: the modifiers, and the party (more players, more life). */
export function difficulty(mods: readonly ChalId[], party: number) { return 1 + mods.reduce((s, m) => s + CHAL_DIFF[m], 0) + Math.max(0, party - 1); }
/** Life multiplier for a challenge: the party always counts here (named bosses keep fixed life only the first time). */
export function chalHp(mask: number, party: number) { return (has(mask, "reinforced") ? 1.5 : 1) * (1 + 0.5 * Math.max(0, party - 1)); }

/** Each boss's own harder ways, once challenged at all: shorter warnings, faster blades, more Ceros. */
export function chalAtk(boss: BossId, A: Record<string, number>): Record<string, number> {
  const o = { ...A }, mul = (k: string, f: number, min = 0) => { if (o[k] !== undefined) o[k] = Math.max(min, o[k]! * f); };
  if (boss === "menos") { mul("ceroCharge", 0.7, 0.6); mul("rest", 0.7); mul("stompDmg", 1.2); }
  else if (boss === "kyoru") { mul("windup", 0.7, 0.15); mul("rest", 0.6); mul("slashSpeed", 1.2); mul("dash", 1.15); }
  else if (boss === "fischer") { mul("chargeWind", 0.7, 0.35); mul("ceroWarn", 0.85, 0.75); mul("chargeSpeed", 1.15); if (o["ceros"] !== undefined) o["ceros"] = o["ceros"] + 2; }
  return o;
}

/** Movement-trail cosmetics, one per boss, won in a challenge with two modifiers or more. */
export const TRAILS: Partial<Record<BossId, { name: string; color: string }>> = {
  menos: { name: "Gillian's Shadow", color: "#a45cff" }, kyoru: { name: "Arrancar White", color: "#f4f2ee" },
  fischer: { name: "Angler's Lure", color: "#ff7a2b" }, living4: { name: "Rift Ember", color: "#ff3b3b" }, vasto: { name: "Lanza Green", color: "#39ff8a" },
};
/** What a challenge win pays, by how many modifiers were on. */
export function chalRewards(mods: number): [Item, number][] {
  const out: [Item, number][] = [["breachshard", 4 + 3 * mods], ["crystal", 4 + 4 * mods]];
  if (mods >= 2) out.push(["ember", 1 + Math.floor(mods / 3)]);
  if (mods >= 3) out.push(["core", mods - 2]);
  if (mods >= 5) out.push(["inscription", 1]);
  return out;
}
export const chalTitles = (bossName: string, mods: number) => [`${bossName} Challenger`, ...(mods >= 4 ? [`${bossName} Conqueror`] : []), ...(mods >= 6 ? ["Unbreakable"] : [])];
