// Ability loadouts, ability mastery and race combinations. Plain data: the engine (useSlot, useAbility, the hit code)
// reads it. A loadout is which ability sits on which key; several can be saved and switched. Using an ability
// teaches it: at each mastery level it works differently, not just harder. Each race also has one combination of
// moves that, done in order on one foe, ends in something none of them does alone.
import type { Race } from "./races";

/** The action keys, in slot order. The last two open with level. */
export const SLOT_KEYS = ["q", "x", "z", "c", "h", "v", "f", "y", "o"] as const;
export const SLOT_LEVEL = [1, 1, 1, 1, 1, 1, 1, 15, 35];
export const MAX_LOADOUTS = 4;
/** What can be put on a key. "power" and "final" follow the race of the weapon in hand (Q and F as before). */
export const SLOTTABLE = ["power", "final", "wave", "cero", "regen", "lanza", "sstrike", "byakurai", "shakkaho", "rikujo", "kaido", "hollow"] as const;
export type SlotAbility = (typeof SLOTTABLE)[number];
export const DEFAULT_SLOTS: string[] = ["power", "byakurai", "shakkaho", "rikujo", "kaido", "hollow", "final", "", ""];
export const SLOT_NAME: Record<SlotAbility, string> = {
  power: "Race power", final: "Final move", wave: "Getsuga wave", cero: "Cero", regen: "Licht Regen", lanza: "Lanza", sstrike: "Schrift strike",
  byakurai: "Byakurai", shakkaho: "Shakkaho", rikujo: "Rikujokoro", kaido: "Kaido", hollow: "Hollow mask",
};
export const SLOT_SHORT: Record<SlotAbility, string> = {
  power: "Power", final: "Final", wave: "Wave", cero: "Cero", regen: "Regen", lanza: "Lanza", sstrike: "Schrift", byakurai: "Byakurai", shakkaho: "Shakkaho", rikujo: "Bind", kaido: "Heal", hollow: "Mask",
};

/** Ability mastery: experience to reach each level (0..4). */
export const ABIL_XP = [0, 20, 60, 140, 260];
export const abilLevel = (xp: number) => { let l = 0; while (l + 1 < ABIL_XP.length && xp >= (ABIL_XP[l + 1] ?? Infinity)) l++; return l; };
export type MasteredId = Exclude<SlotAbility, "power" | "final">;
/** What each mastery level changes. Index = level (0 = as learned). */
export const ABIL_PERKS: Record<MasteredId, string[]> = {
  byakurai: ["A lightning beam", "It pierces through every foe in its path", "Two beams, side by side", "Harder hitting", "Almost no wait between casts"],
  shakkaho: ["An exploding fireball", "A wider blast", "Two fireballs in a V", "The fireballs seek their target", "A huge blast"],
  rikujo: ["Binds foes near the cursor", "A wider reach", "Holds them longer", "Comes back faster", "Pulls every bound foe together to the cursor"],
  kaido: ["Heals 40 at once", "Heals 20 more", "Keeps healing for a few seconds after", "Costs far less", "Also restores your stamina"],
  hollow: ["15 seconds of the mask", "3 seconds longer", "6 seconds longer", "Comes back sooner", "The mask mends your body while it lasts"],
  wave: ["A wave of your power", "Harder hitting", "One more wave", "Comes back sooner", "Bigger and harder"],
  cero: ["A Cero", "Harder hitting", "A second Cero follows the first", "Comes back sooner", "Bigger and harder"],
  regen: ["A rain of arrows", "Harder hitting", "Four more arrows", "Comes back sooner", "Bigger and harder"],
  lanza: ["The spear of lightning", "Harder hitting", "Comes back sooner", "Comes back sooner still", "Bigger and harder"],
  sstrike: ["Three volleys of your letter", "Harder hitting", "Comes back sooner", "Comes back sooner still", "Bigger and harder"],
};
export const ABIL_NAME: Record<MasteredId, string> = {
  byakurai: "Byakurai", shakkaho: "Shakkaho", rikujo: "Rikujokoro", kaido: "Kaido", hollow: "Hollow mask", wave: "Getsuga wave", cero: "Cero", regen: "Licht Regen", lanza: "Lanza del Relámpago", sstrike: "Schrift strike",
};
export const MASTERED = Object.keys(ABIL_PERKS) as MasteredId[];
/** Damage and cooldown multipliers from mastery (the plain ones; the rest is in useAbility). */
export function abilDmg(id: string, lvl: number) {
  if (id === "byakurai") return lvl >= 3 ? 1.35 : 1;
  if (id === "wave" || id === "cero" || id === "regen" || id === "lanza" || id === "sstrike") return (lvl >= 1 ? 1.15 : 1) * (lvl >= 4 ? 1.3 : 1);
  return 1;
}
export function abilCd(id: string, lvl: number) {
  if (id === "byakurai") return lvl >= 4 ? 0.5 : 1;
  if (id === "rikujo") return lvl >= 3 ? 0.6 : 1;
  if (id === "hollow") return lvl >= 3 ? 0.7 : 1;
  if (id === "wave" || id === "cero" || id === "regen") return lvl >= 3 ? 0.75 : 1;
  if (id === "lanza" || id === "sstrike") return (lvl >= 2 ? 0.8 : 1) * (lvl >= 3 ? 0.85 : 1);
  return 1;
}

/** One combination per race: three moves on one foe, in order, each soon after the last. */
export interface ComboDef { race: Race; name: string; steps: [string, string, string]; window: number }
export const COMBOS: Record<Race, ComboDef> = {
  reaper: { race: "reaper", name: "Heaven's Fall", steps: ["Launch a foe (W + finisher)", "Hit it with kido or your wave while it is in the air", "Strike it in the air"], window: 2.5 },
  hollow: { race: "hollow", name: "Gran Rey Fang", steps: ["Sonido past a foe", "Claw it from behind", "Fire a Cero"], window: 1.6 },
  quincy: { race: "quincy", name: "Heilig Mark", steps: ["Mark a foe with an arrow", "Hit the marked foe with a fully drawn arrow", "The mark bursts"], window: 4 },
};
