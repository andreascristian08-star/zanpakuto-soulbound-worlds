// Ancient Knowledge: what carved tablets and breach inscriptions add up to. Tablets already belong to categories
// (tablets.ts TABLET_CATS); collections gather categories, and completing one unlocks something real: a recipe, the
// way to hidden places, research that makes a boss easier to hurt, or insight that softens an awakening trial.
export type UnlockKind = "recipe" | "structure" | "boss" | "awaken";
export interface Collection { id: string; name: string; cats: string[]; need: number; unlock: { kind: UnlockKind; id: string; text: string } }
export const COLLECTIONS: Collection[] = [
  { id: "split", name: "The Split of the Worlds", cats: ["Ancient history", "The three realms", "Ancient civilizations"], need: 3, unlock: { kind: "structure", id: "breaches", text: "Reveals every hidden Spiritual Breach near you, and each time you complete another collection" } },
  { id: "hollow", name: "The Nature of Mukuro", cats: ["Mukuro origins", "Rotos experiments", "Hidden transformations"], need: 3, unlock: { kind: "awaken", id: "awaken", text: "Awakening trials: the spirit you face has 15% less life" } },
  { id: "tall", name: "The Tall Ones", cats: ["Coloso sightings"], need: 2, unlock: { kind: "boss", id: "menos", text: "Research: +15% damage against the Coloso" } },
  { id: "blades", name: "Blades and Arts", cats: ["Lost techniques", "Ancient weapons", "Tamamori history"], need: 3, unlock: { kind: "recipe", id: "ember", text: "Recipe: forge a Mastery Ember from Breach Shards (at a shrine)" } },
  { id: "archers", name: "The Archers' Account", cats: ["Seiyumi history", "Ancient wars"], need: 3, unlock: { kind: "recipe", id: "respec", text: "Recipe: a Kioku Charm from Breach Shards (at a shrine)" } },
  { id: "secrets", name: "Secrets and Omens", cats: ["Secret encounters", "Omens", "Spiritual phenomena", "Forgotten locations", "Forgotten characters"], need: 4, unlock: { kind: "boss", id: "kyoru,fischer", text: "Research: +15% damage against Kyoru and El Pescador" } },
];
/** Each Ancient Inscription's category (by its index in dungeons.ts INSCRIPTIONS). */
export const INSCRIPTION_CAT = ["Ancient history", "Mukuro origins", "Tamamori history", "Seiyumi history", "Spiritual phenomena", "Hidden transformations", "Coloso sightings", "Lost techniques"];
