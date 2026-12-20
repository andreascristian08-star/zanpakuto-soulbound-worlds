// Combat depth: each race's own way of moving (Shunpo, Sonido, Hirenkyaku) and how it grows with mastery; guard,
// parry, posture and armour numbers. Plain data and small pure helpers: the engine applies them.
import type { Race } from "./races";
import type { WType } from "./rpg";

// ---------- race movement ----------
export type MoveStyle = "shunpo" | "sonido" | "hirenkyaku";
export const MOVE_OF: Record<Race, MoveStyle> = { reaper: "shunpo", hollow: "sonido", quincy: "hirenkyaku" };
export const MOVE_NAME: Record<MoveStyle, string> = { shunpo: "Shunpo", sonido: "Sonido", hirenkyaku: "Hirenkyaku" };
export const MOVE_COLOR: Record<MoveStyle, string> = { shunpo: "#e8f0ff", sonido: "#7a2bd6", hirenkyaku: "#5fd4ff" };
/** Movement mastery: experience for each level (0..5). Each use gives 1, an attack slipped by moving gives 4. */
export const MOVE_XP = [0, 15, 50, 120, 240, 420];
export const moveLevel = (xp: number) => { let l = 0; for (let i = 0; i < MOVE_XP.length; i++) if (xp >= (MOVE_XP[i] ?? Infinity)) l = i; return l; };
export interface MoveStats {
  /** How far one burst carries, in pixels. */ dist: number;
  /** Seconds before the next burst once a chain is spent. */ cd: number;
  /** Bursts in a row before the cooldown. */ chains: number;
  /** Can be used in the air. */ aerial: boolean;
  /** A sword (or claw) swing right after it becomes a dash attack. */ strike: boolean;
  /** Reiatsu per burst. */ rei: number;
  /** Sonido: a hit landed soon after refunds the cooldown. */ refund: boolean;
}
/** What each style does at a mastery level. Each grows differently: Shunpo goes far and chains; Sonido is short and
 *  sharp and comes back on a hit; Hirenkyaku glides on reishi, cheap in the air from the start but costs reiatsu. */
export function moveStats(style: MoveStyle, lvl: number): MoveStats {
  const l = Math.max(0, Math.min(5, lvl));
  if (style === "shunpo") return { dist: 150 + l * 24, cd: 0.95 - l * 0.09, chains: l >= 4 ? 3 : l >= 2 ? 2 : 1, aerial: l >= 1, strike: l >= 3, rei: 10, refund: false };
  if (style === "sonido") return { dist: 120 + l * 20, cd: 0.85 - l * 0.08, chains: l >= 5 ? 3 : l >= 3 ? 2 : 1, aerial: l >= 1, strike: l >= 2, rei: 8, refund: l >= 2 };
  return { dist: 130 + l * 22, cd: 1.0 - l * 0.08, chains: l >= 5 ? 3 : l >= 3 ? 2 : 1, aerial: true, strike: l >= 4, rei: Math.max(5, 15 - l * 2), refund: false };
}
/** What the next mastery level brings, for the character screen. */
export const MOVE_PERKS: Record<MoveStyle, string[]> = {
  shunpo: ["Flash step along the ground", "Shunpo in the air", "Two steps in a row", "A swing right after becomes a dash strike", "Three steps in a row", "Longest reach, shortest wait"],
  sonido: ["A sharp burst, any direction", "Sonido in the air", "A hit soon after brings it back; dash strike", "Two bursts in a row", "Further and faster", "Three bursts in a row"],
  hirenkyaku: ["Glide on reishi, any direction, even in the air", "Further, cheaper", "Further, cheaper", "Two glides in a row", "Draw the bow at once after a glide", "Three glides in a row"],
};

// ---------- guard and parry ----------
/** How much damage a guard lets through, by weapon kind (heavier blades hold better). */
export const GUARD: Record<WType, number> = { sword: 0.25, claw: 0.4, dagger: 0.35, knife: 0.45, bow: 1 };
/** Raising the guard this soon before a blow lands is a perfect parry. */
export const PARRY_WINDOW = 0.2;
/** After a parry, a dodge behind a foe, or a broken posture: the next hit is a counter. */
export const COUNTER_TIME = 1.3, COUNTER_MULT = 1.6;
/** What hit the player: the foe (for a parry to stagger), and whether the blow is too heavy to parry. */
export interface HitSrc { e?: { id?: number } & object; heavy?: boolean; noParry?: boolean }

// ---------- posture and armour ----------
/** Posture: separate from life. Bosses have more of it and, once broken, need longer before they can break again. */
export function postureMax(hp: number, boss: boolean) { return boss ? Math.max(120, hp * 0.4) : Math.max(24, hp * 0.6); }
export const BREAK_TIME = { boss: 1.0, foe: 1.8 }, BREAK_GUARD = { boss: 10, foe: 4 }, BREAK_MULT = 1.5;
/** Each boss break makes the next one harder: no stun-lock. */
export const BOSS_POSTURE_GROWTH = 1.35;
/** Posture recovers after this long without a hit. */
export const POSTURE_REGEN_WAIT = 2.5;
/** Armour: plates that soak damage until broken by heavy blows; then the foe is open for a while. */
export const ARMOUR_SOAK = 0.6, ARMOUR_OPEN = 6, ARMOUR_OPEN_MULT = 1.25;
export const armourFor = (kind: string) => (kind === "brute" ? 8 : kind === "adjuchas" ? 6 : 0);

// ---------- combos ----------
/** How many swings make a weapon's chain; the last is the heavy finisher. Each weapon fights its own way. */
export const COMBO_LEN: Record<WType, number> = { sword: 3, claw: 4, dagger: 4, knife: 5, bow: 1 };
/** Posture a swing breaks, as a share of the damage it deals. */
export const POSTURE_PER_DMG: Record<WType, number> = { sword: 0.6, claw: 0.45, dagger: 0.4, knife: 0.35, bow: 0.3 };
/** Aerial hits before the hang in the air runs out (no endless juggles). */
export const AIR_HITS = 6;

// ---------- elite foes ----------
/** Rare, stronger versions of ordinary foes, each fighting its own way. Never bosses; they keep the realm's rules
 *  (an Adjuchas is still only met in Hueco Mundo). */
export const ELITES = ["swift", "armoured", "corrupted", "hunter", "elite", "ancient"] as const;
export type EliteId = (typeof ELITES)[number];
export const ELITE_NAME: Record<EliteId, string> = { swift: "Swift", armoured: "Armoured", corrupted: "Corrupted", hunter: "Hunter", elite: "Elite", ancient: "Ancient" };
export const ELITE_COLOR: Record<EliteId, string> = { swift: "#7ff0ff", armoured: "#b9c0cc", corrupted: "#a43cff", hunter: "#ff4a3a", elite: "#ffd23c", ancient: "#e8e4dc" };
export const ELITE_DESC: Record<EliteId, string> = {
  swift: "moves and attacks far faster", armoured: "wears heavy plates: break them with heavy blows", corrupted: "drains life and reiatsu near it and bursts when it falls",
  hunter: "always knows where you are", elite: "throws its power in a spread", ancient: "very strong, and hides its presence: sense it to see it",
};
/** Life and damage multipliers by variant. */
export const ELITE_HP: Record<EliteId, number> = { swift: 1.3, armoured: 1.5, corrupted: 1.6, hunter: 1.5, elite: 1.8, ancient: 3 };
export const ELITE_DMG: Record<EliteId, number> = { swift: 1.1, armoured: 1.15, corrupted: 1.2, hunter: 1.2, elite: 1.25, ancient: 1.5 };
/** How often a wandering foe is born an elite (the ancient ones only deeper or later). */
export const ELITE_CHANCE = 0.07;
