// Ancient Knowledge: what carved tablets and breach inscriptions add up to. Tablets already belong to categories
// (tablets.ts TABLET_CATS); collections gather categories, and completing one unlocks something real: a recipe, the
// way to hidden places, research that makes a boss easier to hurt, or insight that softens an awakening trial.
export type UnlockKind = "recipe" | "structure" | "boss" | "awaken";
export interface Collection { id: string; name: string; cats: string[]; need: number; unlock: { kind: UnlockKind; id: string; text: string } }
export const COLLECTIONS: Collection[] = [
  { id: "split", name: "The Split of the Worlds", cats: ["Ancient history", "The three realms", "Ancient civilizations"], need: 3, unlock: { kind: "structure", id: "breaches", text: "Reveals every hidden Spiritual Breach near you, and each time you complete another collection" } },
  { id: "hollow", name: "The Nature of Hollows", cats: ["Hollow origins", "Arrancar experiments", "Hidden transformations"], need: 3, unlock: { kind: "awaken", id: "awaken", text: "Awakening trials: the spirit you face has 15% less life" } },
  { id: "tall", name: "The Tall Ones", cats: ["Menos Grande sightings"], need: 2, unlock: { kind: "boss", id: "menos", text: "Research: +15% damage against the Menos Grande" } },
  { id: "blades", name: "Blades and Arts", cats: ["Lost techniques", "Ancient weapons", "Soul Reaper history"], need: 3, unlock: { kind: "recipe", id: "ember", text: "Recipe: forge a Mastery Ember from Breach Shards (at a shrine)" } },
  { id: "archers", name: "The Archers' Account", cats: ["Quincy history", "Ancient wars"], need: 3, unlock: { kind: "recipe", id: "respec", text: "Recipe: a Kikanshinki from Breach Shards (at a shrine)" } },
  { id: "secrets", name: "Secrets and Omens", cats: ["Secret encounters", "Omens", "Spiritual phenomena", "Forgotten locations", "Forgotten characters"], need: 4, unlock: { kind: "boss", id: "kyoru,fischer", text: "Research: +15% damage against Kyoru and Grand Fischer" } },
];
/** Each Ancient Inscription's category (by its index in dungeons.ts INSCRIPTIONS). */
export const INSCRIPTION_CAT = ["Ancient history", "Hollow origins", "Soul Reaper history", "Quincy history", "Spiritual phenomena", "Hidden transformations", "Menos Grande sightings", "Lost techniques"];
