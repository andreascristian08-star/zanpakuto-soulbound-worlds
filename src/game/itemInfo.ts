// What a tooltip says about an item: its rarity, and the numbers that matter (damage, speed, reach, mining power).
// Weapons carry their own rarity (rpg.ts WEAPONS); everything else is ranked here by how hard it is to come by.
import { ITEM_DESC, TOOLS, type Item, type Slot } from "./engine";
import { RARITY_COLOR, RARITY_NAME, WEAPONS, type Rarity } from "./rpg";

const LEGENDARY = new Set<string>(["gillian", "fang", "lure", "horn", "hogyoku", "gkey", "frag_menos", "frag_kyoru", "frag_fischer", "frag_living4", "relic", "moon"]);
const EPIC = new Set<string>(["crystal", "crystalblock", "pick_crystal", "sigil", "essence", "ginto", "altar", "beacon", "seal", "respec", "chest5", "garganta", "senkaimon"]);
const RARE = new Set<string>(["sekki", "core", "shard", "shardblock", "pick_reishi", "axe_reishi", "shovel_reishi", "bait", "elixir", "butterfly", "chest4", "ancient_wood", "ancient_planks", "thread"]);
const UNCOMMON = new Set<string>(["iron", "ironbar", "ironblock", "pick_iron", "axe_iron", "shovel_iron", "mask", "quartz", "quartzblock", "glass", "chest3", "irondoor", "lantern", "hammer", "dark_wood", "dark_planks", "sakura_wood", "sakura_planks", "deepstone", "deepbrick"]);

export function rarityOf(s: Slot): Rarity {
  const w = WEAPONS[s];
  if (w) return w.rarity;
  if (s === "sword") return "legendary";
  if (LEGENDARY.has(s)) return "legendary";
  if (EPIC.has(s)) return "epic";
  if (RARE.has(s)) return "rare";
  if (UNCOMMON.has(s)) return "uncommon";
  return "common";
}
export const rarityColor = (s: Slot) => RARITY_COLOR[rarityOf(s)];
export const rarityName = (s: Slot) => RARITY_NAME[rarityOf(s)];

/** Lines of numbers for a tooltip: damage, attack speed and reach for weapons; power and tier for tools. */
export function statLines(s: Slot): string[] {
  const w = WEAPONS[s], t = TOOLS[s as Item];
  if (w) return [`${w.dmg} damage`, `${w.speed.toFixed(1)} attacks a second`, `${w.range} reach`, ...(w.perk ? [`Perk: ${w.perk}`] : []), ...(w.rei ? [`${w.rei} reiatsu a shot`] : [])];
  if (t) return [`${t.kind === "pick" ? "Pickaxe" : t.kind === "axe" ? "Axe" : "Shovel"} · tier ${t.tier}`, `Mining power ${t.power}`];
  if (s === "hammer") return ["Places and removes background walls"];
  return [];
}
export const descOf = (s: Slot) => ITEM_DESC[s] ?? "";
