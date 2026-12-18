// Races, the pool of character-based powers each race draws from, and the level at which each
// transformation opens. Plain data: a new race form or power is an appended entry.
import { ZANPAKUTO, type Element, type Zanpakuto } from "./zanpakuto";

export type Race = "reaper" | "hollow" | "quincy";
export const RACES: Race[] = ["reaper", "hollow", "quincy"];
export const RACE_NAME: Record<Race, string> = { reaper: "Soul Reaper", hollow: "Hollow", quincy: "Quincy" };
export const RACE_COLOR: Record<Race, string> = { reaper: "#e8e8ee", hollow: "#ff4b5c", quincy: "#6fc8ff" };
export const RACE_BLURB: Record<Race, string> = {
  reaper: "Fights with a zanpakuto and kido. Awakens Shikai, Bankai and at last True Bankai.",
  hollow: "Fights with claws and Cero, and heals by feeding. Awakens Resurrección, then Segunda Etapa.",
  quincy: "Fights at range with a bow of gathered spirit. Awakens Vollständig, then a Schrift.",
};
/** A character-based power. `name` is the weapon or power, `technique` its signature move, `second` its later name (Bankai, Schrift letter…). */
export interface Power { id: string; race: Race; wielder: string; name: string; element: Element; technique: string; canon: boolean; second?: string }

const HOLLOWS = `Coyote Starrk|Los Lobos|wind|Cero Metralleta
Baraggan Louisenbairn|Arrogante|poison|Respira
Tier Harribel|Tiburón|water|Cascada
Ulquiorra Cifer|Murciélago|dark|Lanza del Relámpago
Nnoitra Gilga|Santa Teresa|earth|Six-Scythe Reap
Grimmjow Jaegerjaquez|Pantera|wind|Desgarrón
Zommari Rureaux|Brujería|dark|Amor
Szayelaporro Granz|Fornicarás|poison|Teatro de Títere
Aaroniero Arruruerie|Glotonería|water|Devouring Tide
Yammy Llargo|Ira|earth|Wrathful Bala
Nelliel Tu Odelschwanck|Gamuza|wind|Lanzador Verde
Luppi Antenor|Trepadora|earth|Iron Tentacles
Dordoni Alessandro Del Socaccio|Giralda|wind|Cyclone Kick
Cirucci Sanderwicci|Golondrina|wind|Blade Feathers
Gantenbainne Mosqueda|Dragra|fire|Rugir del Dragón
Shawlong Koufang|Tijereta|ice|Cinco Tijeras
Edrad Liones|Volcánica|fire|Erupting Fist
Yylfordt Granz|Del Toro|earth|Horned Charge
Di Roy Rinker|Unreleased Fang|blood|Lunging Bite
Nakeem Grindina|Stone Bulk|earth|Crushing Step
Emilou Apacci|Cierva|fire|Antler Cero
Franceska Mila Rose|Leona|blood|Lioness Slash
Cyan Sung-Sun|Anaconda|poison|Serpent Coil
Lilynette Gingerbuck|Wolf Pistol|light|Cero Flare
Tesra Lindocruz|Verruga|earth|Boar's Fist
Ggio Vega|Tigre Estoque|lightning|Misil Diente
Charlotte Chuhlhourne|Reina de Rosas|poison|Rosa Blanca
Abirama Redder|Águila|wind|Devorar Pluma
Findorr Calius|Pinza Aguda|water|Tidal Claw
Choe Neng Poww|Calderón|earth|Whale Slam
Nirgge Parduoc|Mamut|ice|Tusk Sweep
Wonderweiss Margela|Extinguir|fire|Swallowed Flame
Loly Aivirrne|Escolopendra|poison|Venom Lash
Menoly Mallia|Unreleased Sting|light|Quick Cero
Rudbornn Chelute|Árbol|earth|Calaveras
Patros|Gerifalte|wind|Falcon Dive
Aldegor|Unreleased Brute|earth|Hammer Arm
Menis|Unreleased Edge|blood|Rending Slash
Pesche Guatiche|Ultima|water|Infinite Slick
Dondochakka Birstanne|Bawabawa|earth|Worm Cannon
Aisslinger Wernarr|Uña Tirotear|light|Hundred Bullets
Demoura Zodd|Giant's Palm|earth|Flattening Hand
Iceringer|Needle Arms|ice|Thread Volley
Roka Paramia|Telaraña|poison|Memory Threads
Arturo Plateado|Fénix|fire|Wing of Ruin
Grand Fisher|The Lure|blood|Hair Spears
Shrieker|Exploding Leeches|poison|Leech Bomb
Acidwire|Barbed Tongue|poison|Acid Lash
Fishbone D|Bone Jaw|blood|Crushing Bite
Hexapodus|Six Limbs|earth|Skitter Rush
Bulbous G|Swollen Frame|earth|Belly Slam
Numb Chandelier|Seed Control|light|Puppet Seeds
Metastacia|Soul Fusion|dark|Sword-Breaking Tentacles
Runuganga|Sand Guardian|earth|Quicksand
Ayon|Quimera Parca|blood|Bala Monstruosa
Hooleer|Garganta Maw|dark|Swallowing Gate
White|Inner Hollow|dark|Black Cero
Jackal Hollow|Pack Hunter|dark|Shadow Cero
Adjuchas Panther|Hunter's Hide|wind|Pounce
Lunatic Hollow|Split Mask|lightning|Howling Bolt`;
const QUINCY = `Yhwach|The Almighty|dark|Sankt Altar|A
Jugram Haschwalth|The Balance|light|Scales of Fortune|B
Pernida Parnkgjas|The Compulsory|earth|Forced Nerves|C
Askin Nakk Le Vaar|The Deathdealing|poison|Gift Bad|D
Bambietta Basterbine|The Explode|fire|Reishi Bombs|E
Äs Nödt|The Fear|dark|Thorns of Dread|F
Liltotto Lamperd|The Glutton|blood|Devouring Jaw|G
Bazz-B|The Heat|fire|Burner Finger|H
Cang Du|The Iron|earth|Steel Skin|I
Quilge Opie|The Jail|light|Sklaverei|J
BG9|The K|lightning|Tentacle Battery|K
PePe Waccabrada|The Love|blood|Love Kiss|L
Gerard Valkyrie|The Miracle|light|Hoffnung|M
Robert Accutrone|The N|wind|Quick Draw|N
Driscoll Berci|The Overkill|blood|Killing Spear|O
Meninas McAllon|The Power|earth|Power Fist|P
Berenice Gabrielli|The Question|wind|Doubting Voice|Q
Jerome Guizbatt|The Roar|wind|Shattering Roar|R
Mask De Masculine|The Superstar|light|Star Flash|S
Candice Catnipp|The Thunderbolt|lightning|Galvano Blast|T
NaNaNa Najahkoop|The Underbelly|poison|Morphine Pattern|U
Gremmy Thoumeaux|The Visionary|dark|Imagined Meteor|V
Nianzol Weizol|The Wind|wind|Bending Gale|W
Lille Barro|The X-Axis|light|Piercing Line|X
Loyd Lloyd|The Yourself|water|Mirror Form|Y
Royd Lloyd|The Yourself|water|Mirror Mind|Y
Giselle Gewelle|The Zombie|blood|Blood Thrall|Z
Uryu Ishida|The Antithesis|light|Licht Regen|A
Shaz Domino|Viability|water|Reishi Recovery|Σ
Ryuken Ishida|Silver Arrow|light|Stilled Silver
Soken Ishida|Old Master's Bow|wind|Sanrei Volley
Masaki Kurosaki|Blut Vene|blood|Pure Blood Arrow
Kanae Katagiri|Servant's Bow|water|Guarding Shot
Luders Friegen|Messenger's Bow|lightning|Declaration
Asguiaro Ebern|Medallion Thief|dark|Stolen Release
Ivan Azgiaro|Soldat Blade|ice|Frozen March
Hubert|Vice Captain's Bow|ice|Cold Order
Jugram's Guard|Schutzstaffel Bow|light|Shield Volley
Soldat Rifleman|Reishi Rifle|lightning|Line Fire
Yoshi|Twin Fans|wind|Fan Blades
Kirge's Hunter|Jagdarmee Net|earth|Hunting Cage
Haruko|Karakura Bow|water|Rain Arrow
Lost Echt Quincy|Pureblood Bow|light|Heilig Pfeil
Gemischt Quincy|Mixed-Blood Bow|wind|Scatter Shot
Sternritter Cadet|Unlettered Bow|ice|Frost Arrow`;

const zToPower = (z: Zanpakuto): Power => ({ id: `reaper:${z.wielder}`, race: "reaper", wielder: z.wielder, name: z.blade, element: z.element, technique: z.technique, canon: z.canon });
const parse = (race: Race, src: string): Power[] => src.split("\n").map((l) => {
  const [wielder = "", name = "", element = "dark", technique = "", second] = l.split("|");
  return { id: `${race}:${wielder}`, race, wielder, name, element: element as Element, technique, canon: true, ...(second ? { second } : {}) };
});
export const POWERS: Record<Race, Power[]> = { reaper: ZANPAKUTO.map(zToPower), hollow: parse("hollow", HOLLOWS), quincy: parse("quincy", QUINCY) };
/** Powers renamed since: a Menos is never a playable soul, so the one character who rolled it keeps the same place in the roster under its new name. */
const RENAMED: Record<string, string> = { "hollow:Menos Gillian": "hollow:Jackal Hollow" };
export const powerById = (id?: string) => { const want = id ? RENAMED[id] ?? id : undefined; return want ? RACES.flatMap((r) => POWERS[r]).find((p) => p.id === want) : undefined; };
/** The engine still speaks in zanpakuto terms for the primary power. */
export const asZanpakuto = (p: Power): Zanpakuto => ({ wielder: p.wielder, blade: p.name, element: p.element, technique: p.technique, canon: p.canon });

/** A temperament rolled with the power. It changes real numbers, so two players with the same power still differ. */
export const TRAITS = [
  { id: "fierce", name: "Fierce", desc: "+12% damage dealt", dmg: 1.12, speed: 1, hp: 0, rei: 0 },
  { id: "swift", name: "Swift", desc: "+10% movement and attack speed", dmg: 1, speed: 1.1, hp: 0, rei: 0 },
  { id: "enduring", name: "Enduring", desc: "+25 maximum life", dmg: 1, speed: 1, hp: 25, rei: 0 },
  { id: "attuned", name: "Attuned", desc: "+30 maximum reiatsu", dmg: 1, speed: 1, hp: 0, rei: 30 },
] as const;
export type Trait = (typeof TRAITS)[number];

export type FormId = "shikai" | "bankai" | "true" | "res" | "segunda" | "voll" | "schrift";
export interface FormDef { id: FormId; race: Race; level: number; name: string; tier: number; toggle: boolean; mult: number; blurb: string }
/** Transformations in the order they open. `level` is enforced by the engine: a form can never open earlier. */
export const FORMS: FormDef[] = [
  { id: "shikai", race: "reaper", level: 20, name: "Shikai", tier: 1, toggle: false, mult: 1.5, blurb: "Your blade answers to its name: its element joins every swing and combo." },
  { id: "bankai", race: "reaper", level: 60, name: "Bankai", tier: 2, toggle: true, mult: 2.5, blurb: "[R] The full release: far more damage, reach and speed while your reiatsu lasts." },
  { id: "true", race: "reaper", level: 100, name: "True Bankai", tier: 3, toggle: true, mult: 3.4, blurb: "[R] The blade's first shape: every swing throws its element, and it drains far less." },
  { id: "res", race: "hollow", level: 20, name: "Resurrección", tier: 1, toggle: true, mult: 2, blurb: "[R] Return to your true shape: Cero takes your element, claws rend and you regenerate." },
  { id: "segunda", race: "hollow", level: 60, name: "Segunda Etapa", tier: 2, toggle: true, mult: 2.9, blurb: "[R] Black wings: glide and leap again and again, and [F] hurl a Lanza del Relámpago." },
  { id: "voll", race: "quincy", level: 20, name: "Vollständig", tier: 1, toggle: true, mult: 1.9, blurb: "[R] Wings of light: fly, every shot becomes a volley, and [Q] rains arrows." },
  { id: "schrift", race: "quincy", level: 60, name: "Schrift", tier: 2, toggle: false, mult: 1.25, blurb: "Your letter: arrows carry your element for good, and [F] unleashes the Schrift itself." },
];
export const formsOf = (race: Race) => FORMS.filter((f) => f.race === race);
export const formById = (id: string) => FORMS.find((f) => f.id === id);
export const REVEAL_LEVEL = 20;

/** Who a player is: the races they carry and the hidden power for each. Rolled by the server for saved worlds. */
export interface Character { pick: Race; races: Race[]; powers: Partial<Record<Race, string>>; trait: string; kind: "pure" | "hybrid" | "all" }
export interface Dice { all: number; hybrid: number; partner: number; reaper: number; hollow: number; quincy: number; trait: number }
export const ALL_ODDS = 800, HYBRID_ODDS = 200;
/** Turn dice into a character. The 1-in-800 roll for all three races is read first, then the 1-in-200 hybrid roll; never both. */
export function buildCharacter(pick: Race, d: Dice): Character {
  const others = RACES.filter((r) => r !== pick);
  const kind = d.all < 1 / ALL_ODDS ? "all" : d.hybrid < 1 / HYBRID_ODDS ? "hybrid" : "pure";
  const races: Race[] = kind === "all" ? [pick, ...others] : kind === "hybrid" ? [pick, others[Math.min(1, Math.floor(d.partner * 2))] ?? "reaper"] : [pick];
  const powers: Partial<Record<Race, string>> = {};
  for (const r of races) { const pool = POWERS[r]; powers[r] = pool[Math.min(pool.length - 1, Math.floor(d[r] * pool.length))]?.id ?? pool[0]?.id ?? ""; }
  return { pick, races, powers, trait: TRAITS[Math.min(TRAITS.length - 1, Math.floor(d.trait * TRAITS.length))]?.id ?? "fierce", kind };
}
export const localDice = (): Dice => ({ all: Math.random(), hybrid: Math.random(), partner: Math.random(), reaper: Math.random(), hollow: Math.random(), quincy: Math.random(), trait: Math.random() });
/** Worlds made before races existed: a Soul Reaper with the zanpakuto the world already had. */
export const legacyCharacter = (wielder: string): Character => ({ pick: "reaper", races: ["reaper"], powers: { reaper: `reaper:${wielder}` }, trait: "", kind: "pure" });
export const traitOf = (c: Character) => TRAITS.find((t) => t.id === c.trait);
export const kindName = (c: Character) => (c.kind === "all" ? "Tri-blood: " : c.kind === "hybrid" ? "Hybrid: " : "") + c.races.map((r) => RACE_NAME[r]).join(" + ");
