import { HAIR_COLORS, SKINS, type Look } from "./look";
import type { Race } from "./races";

// These are cosmetic layers only. Never use a preset to choose a power or unlock an item.
export const PIECES = [
  "bandana",
  "scarf",
  "kenseikan",
  "haori",
  "horn",
  "arrancar",
  "skull",
  "glasses",
  "cape",
  "mantle",
] as const;
const black = "#17171d",
  white = "#f2f2f2",
  blue = "#3fa0ff",
  skin = "#f1c9a5";
function design(
  name: string,
  style: number,
  hair: string,
  robe: string,
  sash: string,
  ...gear: (typeof PIECES)[number][]
) {
  return { name, look: { hair, style, skin, robe, sash, gear } as Look };
}
export const WARDROBE = {
  reaper: {
    designs: [
      design("Ichigo", 0, "#ff8624", black, white),
      design("Rukia", 5, "#242333", black, white),
      design("Renji", 6, "#bc193d", black, white, "bandana"),
      design("Byakuya", 7, "#191928", black, white, "haori", "scarf", "kenseikan"),
      design("Aizen", 8, "#714536", black, black, "haori"),
      design("Gin", 10, "#cec2ec", black, black, "haori"),
    ],
    layers: { bandana: "Headband", haori: "Haori", scarf: "Scarf", kenseikan: "Hair ornament" },
    robes: [black, "#342938", "#5a1420", "#1c2450", "#173a2a", white],
    sashes: [white, "#c8102e", "#d9b44a", "#98d6e3", black],
  },
  hollow: {
    designs: [
      design("Ulquiorra", 0, "#191928", white, "#195943", "horn"),
      design("Grimmjow", 9, "#469ff3", white, black, "arrancar"),
      design("Vasto Ichigo", 11, "#e6d7f4", black, "#9b1531", "skull"),
    ],
    layers: { horn: "Horn", arrancar: "Jaw", skull: "Full skull" },
    robes: [white, black, "#d5c5e5", "#253349", "#5a1420", "#4c3942"],
    sashes: ["#195943", black, "#9b1531", "#215991", white],
  },
  quincy: {
    designs: [
      design("Marksman", 1, "#191928", white, blue, "glasses"),
      design("Vanguard", 8, "#f1d67a", "#233766", "#d9b44a", "mantle"),
      design("Frostguard", 3, "#e9e9f0", "#d5ebff", "#215991", "cape"),
    ],
    layers: { glasses: "Glasses", cape: "Cape", mantle: "Mantle" },
    robes: [white, "#233766", "#d5ebff", "#52689b", "#304857", black],
    sashes: [blue, "#d9b44a", "#215991", white, "#183459"],
  },
};
export function initialLooks(): Record<Race, Look> {
  return {
    reaper: WARDROBE.reaper.designs[0]!.look,
    hollow: WARDROBE.hollow.designs[0]!.look,
    quincy: WARDROBE.quincy.designs[0]!.look,
  };
}
export function randomAppearance(race: Race): Look {
  const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)]!;
  const w = WARDROBE[race];
  return {
    ...pick(w.designs).look,
    hair: pick(HAIR_COLORS),
    skin: pick(SKINS),
    robe: pick(w.robes),
    sash: pick(w.sashes),
  };
}
