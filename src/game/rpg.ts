// Levels, attributes, skill trees, weapons and rarity. Pure rules: the engine asks `statsOf` what a
// character's numbers are and never does the maths itself, so balance lives in this one file.
import type { Item, Slot } from "./engine";
import { traitOf, type Character, type Race } from "./races";

export const MAX_LEVEL = 100;
export const POINTS_PER_LEVEL = 3;
/** Experience needed to go from `level` to the next. */
export const xpNeed = (level: number) => Math.round(30 + 12 * level + 0.6 * level * level);
export const skillPointsAt = (level: number) => Math.floor(level / 10) + (level >= 5 ? 1 : 0);

export const ATTRS = ["attack", "speed", "health", "pressure", "reiatsu", "defence", "regen", "crit", "mastery", "stamina"] as const;
export type Attr = (typeof ATTRS)[number];
export const ATTR_CAP = 60;
export const ATTR_INFO: Record<Attr, { name: string; desc: string; each: string }> = {
  attack: { name: "Attack", desc: "Damage of swords, claws, knives and other physical weapons.", each: "+2% weapon damage" },
  speed: { name: "Speed", desc: "How fast you run, and how fast you swing.", each: "+0.8% movement, +0.5% attack speed" },
  health: { name: "Health", desc: "Maximum life.", each: "+6 maximum life" },
  pressure: { name: "Spiritual Pressure", desc: "Damage of spiritual attacks: kido, Cero, spirit arrows and signature moves.", each: "+2.5% spiritual damage" },
  reiatsu: { name: "Reiatsu", desc: "How much spiritual energy you can hold.", each: "+5 maximum reiatsu" },
  defence: { name: "Defence", desc: "Reduces every hit you take.", each: "less damage taken" },
  regen: { name: "Reiatsu Regeneration", desc: "How quickly spiritual energy comes back.", each: "+6% reiatsu regeneration" },
  crit: { name: "Critical Chance", desc: "Chance for a hit to strike twice as hard.", each: "+0.6% critical chance" },
  mastery: { name: "Ability Mastery", desc: "Strength of your race's transformations, and how little they drain.", each: "+1.5% transformation power, -1% drain" },
  stamina: { name: "Stamina", desc: "Fuel for sprinting and dodging.", each: "+4 maximum stamina, faster recovery" },
};
/** Points count in full up to 20, then half: no single attribute can run away with the game. */
export const effective = (n: number) => (n <= 20 ? n : 20 + (n - 20) * 0.5);

export type WType = "sword" | "claw" | "bow" | "dagger" | "knife";
export const WTYPE_NAME: Record<WType, string> = { sword: "Swords", claw: "Claws", bow: "Bows", dagger: "Daggers", knife: "Knives" };
export interface Rpg {
  level: number; xp: number; points: number; attrs: Record<Attr, number>; skills: string[];
  /** Hits landed with each kind of weapon. */
  mastery: Partial<Record<WType, number>>;
}
export const newRpg = (): Rpg => ({ level: 1, xp: 0, points: 0, attrs: Object.fromEntries(ATTRS.map((a) => [a, 0])) as Record<Attr, number>, skills: [], mastery: {} });
/** Add experience. Returns how many levels were gained. */
export function gainXp(r: Rpg, n: number) {
  let up = 0;
  r.xp += Math.max(0, Math.round(n));
  while (r.level < MAX_LEVEL && r.xp >= xpNeed(r.level)) { r.xp -= xpNeed(r.level); r.level++; r.points += POINTS_PER_LEVEL; up++; }
  if (r.level >= MAX_LEVEL) r.xp = 0;
  return up;
}
/** Spend attribute points. All or nothing: refuses if the points are not there or a cap would be passed. */
export function spend(r: Rpg, plan: Partial<Record<Attr, number>>) {
  const entries = (Object.entries(plan) as [Attr, number][]).filter(([, n]) => n);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  if (!entries.length || total > r.points || entries.some(([a, n]) => !ATTRS.includes(a) || !Number.isInteger(n) || n < 0 || r.attrs[a] + n > ATTR_CAP)) return false;
  for (const [a, n] of entries) r.attrs[a] += n;
  r.points -= total;
  return true;
}
/** Hand every spent attribute point back. */
export function respec(r: Rpg) { for (const a of ATTRS) { r.points += r.attrs[a]; r.attrs[a] = 0; } }
export const masteryLevel = (hits = 0) => Math.min(20, Math.floor(Math.sqrt(hits / 15)));
export const masteryNext = (hits = 0) => { const l = masteryLevel(hits); return l >= 20 ? 0 : (l + 1) * (l + 1) * 15 - hits; };

// ---------------------------------------------------------------- skill trees
export interface Mods {
  melee: number; spirit: number; taken: number; hpRegen: number; reiRegen: number; cost: number; dodgeCd: number; charge: number;
  atkSpeed: number; lifeOnKill: number; crit: number; arrows: number; pierce: number; finisher: number; aimGuard: number; drain: number;
}
export interface Skill { id: string; race: Race; branch: string; name: string; desc: string; req?: string; mod: Partial<Mods> }
export const SKILLS: Skill[] = [
  { id: "r_zan1", race: "reaper", branch: "Zanjutsu", name: "Clean Cut", desc: "+10% weapon damage", mod: { melee: 0.1 } },
  { id: "r_zan2", race: "reaper", branch: "Zanjutsu", name: "Third Stroke", desc: "The last hit of a combo hits 40% harder", req: "r_zan1", mod: { finisher: 0.4 } },
  { id: "r_zan3", race: "reaper", branch: "Zanjutsu", name: "Killing Intent", desc: "+8% critical chance", req: "r_zan2", mod: { crit: 0.08 } },
  { id: "r_kido1", race: "reaper", branch: "Kido", name: "Abbreviated Chant", desc: "Abilities cost 20% less reiatsu", mod: { cost: -0.2 } },
  { id: "r_kido2", race: "reaper", branch: "Kido", name: "Full Incantation", desc: "+25% spiritual damage", req: "r_kido1", mod: { spirit: 0.25 } },
  { id: "r_kido3", race: "reaper", branch: "Kido", name: "Deep Well", desc: "+30% reiatsu regeneration", req: "r_kido2", mod: { reiRegen: 0.3 } },
  { id: "r_hoho1", race: "reaper", branch: "Hoho", name: "Light Feet", desc: "Dodge recovers 30% sooner", mod: { dodgeCd: -0.3 } },
  { id: "r_hoho2", race: "reaper", branch: "Hoho", name: "Hakuda", desc: "Take 10% less damage", req: "r_hoho1", mod: { taken: -0.1 } },
  { id: "r_hoho3", race: "reaper", branch: "Hoho", name: "Sealed Strength", desc: "Bankai drains 30% less reiatsu", req: "r_hoho2", mod: { drain: -0.3 } },
  { id: "h_hie1", race: "hollow", branch: "Hierro", name: "Hierro", desc: "Take 12% less damage", mod: { taken: -0.12 } },
  { id: "h_hie2", race: "hollow", branch: "Hierro", name: "High-Speed Regeneration", desc: "Regain 2 life every second", req: "h_hie1", mod: { hpRegen: 2 } },
  { id: "h_hie3", race: "hollow", branch: "Hierro", name: "Bone Plate", desc: "Take a further 10% less damage", req: "h_hie2", mod: { taken: -0.1 } },
  { id: "h_cero1", race: "hollow", branch: "Cero", name: "Dense Cero", desc: "+25% spiritual damage", mod: { spirit: 0.25 } },
  { id: "h_cero2", race: "hollow", branch: "Cero", name: "Bala", desc: "Abilities cost 25% less reiatsu", req: "h_cero1", mod: { cost: -0.25 } },
  { id: "h_cero3", race: "hollow", branch: "Cero", name: "Endless Hunger", desc: "Resurrección drains 30% less reiatsu", req: "h_cero2", mod: { drain: -0.3 } },
  { id: "h_hunt1", race: "hollow", branch: "Hunt", name: "Feast", desc: "Each kill restores 6 life", mod: { lifeOnKill: 6 } },
  { id: "h_hunt2", race: "hollow", branch: "Hunt", name: "Frenzy", desc: "Attack 15% faster", req: "h_hunt1", mod: { atkSpeed: 0.15 } },
  { id: "h_hunt3", race: "hollow", branch: "Hunt", name: "Rend", desc: "+12% weapon damage", req: "h_hunt2", mod: { melee: 0.12 } },
  { id: "q_bow1", race: "quincy", branch: "Archery", name: "Steady Draw", desc: "Bows charge 30% faster", mod: { charge: 0.3 } },
  { id: "q_bow2", race: "quincy", branch: "Archery", name: "Piercing Line", desc: "Fully charged arrows pass through enemies", req: "q_bow1", mod: { pierce: 1 } },
  { id: "q_bow3", race: "quincy", branch: "Archery", name: "Twin Arrow", desc: "Every shot looses one extra arrow", req: "q_bow2", mod: { arrows: 1 } },
  { id: "q_rei1", race: "quincy", branch: "Reishi", name: "Gathering", desc: "+30% reiatsu regeneration", mod: { reiRegen: 0.3 } },
  { id: "q_rei2", race: "quincy", branch: "Reishi", name: "Sklaverei", desc: "Abilities cost 20% less reiatsu", req: "q_rei1", mod: { cost: -0.2 } },
  { id: "q_rei3", race: "quincy", branch: "Reishi", name: "Heilig Pfeil", desc: "+25% spiritual damage", req: "q_rei2", mod: { spirit: 0.25 } },
  { id: "q_blut1", race: "quincy", branch: "Blut", name: "Blut Vene", desc: "Take 25% less damage while aiming", mod: { aimGuard: 0.25 } },
  { id: "q_blut2", race: "quincy", branch: "Blut", name: "Hirenkyaku", desc: "Dodge recovers 30% sooner", req: "q_blut1", mod: { dodgeCd: -0.3 } },
  { id: "q_blut3", race: "quincy", branch: "Blut", name: "Blut Arterie", desc: "+8% critical chance", req: "q_blut2", mod: { crit: 0.08 } },
];
export const skillById = (id: string) => SKILLS.find((s) => s.id === id);
/** Why a skill cannot be learned, or null. */
export function skillBlock(r: Rpg, c: Character, id: string): string | null {
  const s = skillById(id);
  if (!s || !c.races.includes(s.race)) return "Not for your race.";
  if (r.skills.includes(id)) return "Already learned.";
  if (s.req && !r.skills.includes(s.req)) return `Learn ${skillById(s.req)?.name ?? "the one before it"} first.`;
  if (r.skills.length >= skillPointsAt(r.level)) return "No skill points. You earn one at level 5 and every 10 levels.";
  return null;
}

// ---------------------------------------------------------------- stats
export interface Stats extends Mods { speed: number; hp: number; rei: number; form: number; stamina: number; stamRegen: number; dmg: number }
/** Every number the engine needs about a character, from attributes, skills and temperament together. */
export function statsOf(r: Rpg, c: Character): Stats {
  const e = (a: Attr) => effective(r.attrs[a]), t = traitOf(c), d = e("defence");
  const m: Mods = { melee: 1 + e("attack") * 0.02, spirit: 1 + e("pressure") * 0.025, taken: 1 - d / (d + 45), hpRegen: 0, reiRegen: 1 + e("regen") * 0.06, cost: 1, dodgeCd: 1, charge: 1,
    atkSpeed: 1 + e("speed") * 0.005, lifeOnKill: 0, crit: Math.min(0.5, 0.1 + e("crit") * 0.006), arrows: 0, pierce: 0, finisher: 0, aimGuard: 0, drain: Math.max(0.4, 1 - e("mastery") * 0.01) };
  for (const id of r.skills) {
    const mod = skillById(id)?.mod ?? {};
    for (const [k, v] of Object.entries(mod) as [keyof Mods, number][]) {
      if (k === "taken" || k === "cost" || k === "dodgeCd" || k === "drain") m[k] *= 1 + v;
      else if (k === "melee" || k === "spirit" || k === "reiRegen" || k === "charge" || k === "atkSpeed") m[k] *= 1 + v;
      else m[k] += v;
    }
  }
  m.crit = Math.min(0.6, m.crit);
  return { ...m, atkSpeed: m.atkSpeed * (t?.speed ?? 1), speed: (1 + e("speed") * 0.008) * (t?.speed ?? 1), hp: Math.round(e("health") * 6) + (t?.hp ?? 0), rei: Math.round(e("reiatsu") * 5) + (t?.rei ?? 0),
    form: 1 + e("mastery") * 0.015, stamina: 100 + Math.round(e("stamina") * 4), stamRegen: 20 * (1 + e("stamina") * 0.03), dmg: t?.dmg ?? 1 };
}

// ---------------------------------------------------------------- weapons and rarity
export const RARITIES = ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const;
export type Rarity = (typeof RARITIES)[number];
export const RARITY_NAME: Record<Rarity, string> = { common: "Common", uncommon: "Uncommon", rare: "Rare", epic: "Epic", legendary: "Legendary", mythic: "Mythic" };
export const RARITY_COLOR: Record<Rarity, string> = { common: "#c9ced8", uncommon: "#5fe07a", rare: "#5fa8ff", epic: "#c084ff", legendary: "#ffb53c", mythic: "#ff4b8f" };
export type Perk = "leech" | "bleed" | "swift" | "pierce" | "chill" | "drain";
export const PERK_TEXT: Record<Perk, string> = {
  leech: "Heals you for part of the damage dealt", bleed: "Wounds keep bleeding for 3 seconds", swift: "You move 8% faster while holding it",
  pierce: "Arrows pass through enemies", chill: "Hits slow the target", drain: "Hits restore your reiatsu",
};
/** `dmg` per hit, `speed` attacks per second, `range` in pixels (melee reach or arrow speed), `rei` reiatsu per shot for spirit bows. */
export interface Weapon { type: WType; dmg: number; speed: number; range: number; rarity: Rarity; race?: Race; perk?: Perk; rei?: number; ammo?: Item; from?: Slot }
export const WEAPONS: Partial<Record<Slot, Weapon>> = {
  sword: { type: "sword", dmg: 12, speed: 4.2, range: 40, rarity: "common", race: "reaper" },
  claws: { type: "claw", dmg: 8, speed: 6, range: 30, rarity: "common", race: "hollow", perk: "leech" },
  boneclaws: { type: "claw", dmg: 12, speed: 6.2, range: 32, rarity: "rare", race: "hollow", perk: "leech", from: "claws" },
  adjuclaws: { type: "claw", dmg: 17, speed: 6.6, range: 35, rarity: "epic", race: "hollow", perk: "bleed", from: "boneclaws" },
  vastoclaws: { type: "claw", dmg: 24, speed: 7, range: 38, rarity: "legendary", race: "hollow", perk: "leech", from: "adjuclaws" },
  kojaku: { type: "bow", dmg: 11, speed: 2.6, range: 620, rarity: "common", race: "quincy", rei: 5 },
  ginrei: { type: "bow", dmg: 16, speed: 3, range: 700, rarity: "rare", race: "quincy", rei: 5, from: "kojaku" },
  heilig: { type: "bow", dmg: 23, speed: 3.4, range: 800, rarity: "epic", race: "quincy", rei: 6, perk: "pierce", from: "ginrei" },
  kingbow: { type: "bow", dmg: 32, speed: 3.6, range: 900, rarity: "legendary", race: "quincy", rei: 7, perk: "pierce", from: "heilig" },
  seele: { type: "sword", dmg: 14, speed: 4.6, range: 36, rarity: "epic", race: "quincy", perk: "drain" },
  knife: { type: "knife", dmg: 6, speed: 7, range: 24, rarity: "common" },
  dagger: { type: "dagger", dmg: 9, speed: 6, range: 28, rarity: "uncommon", perk: "bleed", from: "knife" },
  fangblade: { type: "dagger", dmg: 18, speed: 6.4, range: 32, rarity: "legendary", perk: "swift", from: "dagger" },
  ironsword: { type: "sword", dmg: 14, speed: 3.6, range: 42, rarity: "uncommon" },
  reishiblade: { type: "sword", dmg: 19, speed: 3.9, range: 46, rarity: "rare", perk: "chill", from: "ironsword" },
  shortbow: { type: "bow", dmg: 9, speed: 2.2, range: 520, rarity: "common", ammo: "arrow" },
  longbow: { type: "bow", dmg: 14, speed: 2, range: 680, rarity: "uncommon", ammo: "arrow", from: "shortbow" },
  ancientbow: { type: "bow", dmg: 20, speed: 2.1, range: 760, rarity: "rare", ammo: "arrow", from: "longbow" },
};
export const weaponOf = (s: Slot | null | undefined): Weapon | undefined => (s ? WEAPONS[s] : undefined);
/** The rarity of a race's own weapon rises with its transformations. */
export const innateRarity = (tier: number): Rarity => (tier >= 3 ? "mythic" : tier === 2 ? "legendary" : tier === 1 ? "rare" : "common");
export const ARROWS = [
  { id: "pfeil", name: "Heilig Pfeil", desc: "A single true arrow.", cost: 1, n: 1, dmg: 1, pierce: false },
  { id: "split", name: "Licht Zweig", desc: "Three arrows in a fan, each weaker. Costs twice the reiatsu.", cost: 2, n: 3, dmg: 0.55, pierce: false },
  { id: "bore", name: "Durchbohren", desc: "A heavy arrow that passes through everything in its path. Costs three times the reiatsu.", cost: 3, n: 1, dmg: 1.5, pierce: true },
] as const;
