// Races, the pool of character-based powers each race draws from, and the level at which each
// transformation opens. Plain data: a new race form or power is an appended entry.
import { ZANPAKUTO, nameKey, type Element, type Zanpakuto } from "./zanpakuto";

export type Race = "reaper" | "hollow" | "quincy";
export const RACES: Race[] = ["reaper", "hollow", "quincy"];
export const RACE_NAME: Record<Race, string> = { reaper: "Tamamori", hollow: "Mukuro", quincy: "Seiyumi" };
export const RACE_COLOR: Record<Race, string> = { reaper: "#e8e8ee", hollow: "#ff4b5c", quincy: "#6fc8ff" };
export const RACE_BLURB: Record<Race, string> = {
  reaper: "Fights with a reiken and jushiki. Awakens Kaiho, Shinkai and at last Zenkai.",
  hollow: "Fights with claws and Rayo, and heals by feeding. Awakens Kaigen, then Nidan Kaigen.",
  quincy: "Fights at range with a bow of gathered spirit. Awakens Seikō, then a Sigil.",
};
/** A character-based power. `name` is the weapon or power, `technique` its signature move, `second` its later name (Bankai, Schrift letter…). */
export interface Power { id: string; race: Race; wielder: string; name: string; element: Element; technique: string; canon: boolean; second?: string }

const HOLLOWS = `Ezequiel Varro|Lince Gris|wind|Twin Muzzle Rayo
Bartolo Lucero|Ceniza|poison|Withering Breath
Isadora Marea|Medusa|water|Tidal Veil
Ulises Sombra|Cuervo|dark|Spear of Night
Nestor Garra|Mantis|earth|Six-Edge Reap
Gael Montero|Jaguar|wind|Rending Claws
Zoran Ruido|Hechizo|dark|Shadow Bind
Silvio Galante|Orquídea|poison|Puppet Spores
Aurelio Cripta|Sanguijuela|water|Draining Tide
Yago Pedrusco|Furia|earth|Wrathful Bala
Nerea Valle|Gacela|wind|Green Lance Throw
Lupo Arenas|Hiedra|earth|Iron Tendrils
Dario Ventisca|Remolino|wind|Whirlwind Kick
Celia Pluma|Vencejo|wind|Blade Feathers
Gonzalo Fragua|Brasa|fire|Dragon's Roar
Xiao Lan|Tenaza|ice|Five Pincers
Esteban Lava|Magma|fire|Erupting Fist
Ivo Cuerno|Bisonte|earth|Horned Charge
Dimas Rasca|Colmillo|blood|Lunging Bite
Nacho Granito|Roca Viva|earth|Crushing Step
Amalia Ciervo|Corzo|fire|Antler Rayo
Fresia Melena|Pantano|blood|Lioness Slash
Clara Soto|Boa|poison|Serpent Coil
Lilia Aullido|Cachorro|light|Rayo Flare
Teo Llanos|Jabalí|earth|Boar's Fist
Gil Vela|Lince Rayado|lightning|Fang Missile
Rosario Espina|Rosal|poison|White Rose
Abel Rojo|Cóndor|wind|Feather Devour
Fermín Cala|Cangrejo|water|Tidal Claw
Chen Pao|Ballena|earth|Whale Slam
Nilo Robles|Glaciar|ice|Tusk Sweep
Wendel Ortiz|Ceniza Viva|fire|Swallowed Flame
Lucía Brava|Ciempiés|poison|Venom Lash
Marisol Malva|Aguijón|light|Quick Rayo
Rubén Castro|Raíz|earth|Skull Soldiers
Patricio|Halcón|wind|Falcon Dive
Hugo Gorro|Bruto|earth|Hammer Arm
Manolo|Filo Roto|blood|Rending Slash
Pancho Tortuga|Final|water|Endless Slick
Bongo Barril|Gusano|earth|Worm Cannon
Aitor Wenzel|Uña Lluvia|light|Hundred Bullets
Demetrio Zorro|Palma|earth|Flattening Hand
Ícaro Hilo|Aguja|ice|Thread Volley
Rocco Paredes|Tela|poison|Memory Threads
Alonso Plata|Ave de Ceniza|fire|Wing of Ruin
El Pescador|The Lure|blood|Hair Spears
Chillón|Exploding Leeches|poison|Leech Bomb
Alambre|Barbed Tongue|poison|Acid Lash
Huesopez|Bone Jaw|blood|Crushing Bite
Seispatas|Six Limbs|earth|Skitter Rush
Panzón|Swollen Frame|earth|Belly Slam
Candelabro|Seed Control|light|Puppet Seeds
Fusora|Soul Fusion|dark|Blade-Breaking Tentacles
Arenero|Sand Guardian|earth|Quicksand
Quimerón|Patchwork Beast|blood|Monstrous Bala
Bocazas|Rift Maw|dark|Swallowing Gate
Blanco|Inner Shade|dark|Black Rayo
Jackal Mukuro|Pack Hunter|dark|Shadow Rayo
Panther Mukuro|Hunter's Hide|wind|Pounce
Lunatic Mukuro|Split Mask|lightning|Howling Bolt`;
const QUINCY = `Wilhelm Aurand|The Sovereign|dark|Grand Communion|Polaris
Johann Weisslicht|The Scale|light|Scales of Fate|Vega
Pernilla Dorn|The Command|earth|Forced Nerves|Altair
Asmund Kleefeld|The Last Dose|poison|Fatal Gift|Rigel
Brunhild Feuer|The Blast|fire|Spirit Bombs|Antares
Ansgar Noth|The Dread|dark|Thorns of Dread|Deneb
Lotte Lampe|The Appetite|blood|Devouring Jaw|Sirius
Benno Brand|The Flare|fire|Burner Finger|Arcturus
Kang Wei|The Steel|earth|Steel Skin|Capella
Quirin Osten|The Cage|light|Silver Cage|Spica
Gerät Neun|The Battery|lightning|Tentacle Battery|Aldebaran
Peter Wacker|The Heart|blood|Love Kiss|Procyon
Gerda Holm|The Wonder|light|Hope Unbroken|Regulus
Rupert Achterberg|The Draw|wind|Quick Draw|Mira
Dietrich Bergen|The Excess|blood|Killing Spear|Bellatrix
Minna Kalloway|The Might|earth|Power Fist|Castor
Berit Gabler|The Doubt|wind|Doubting Voice|Pollux
Jarek Guss|The Howl|wind|Shattering Roar|Fomalhaut
Max Prachtvoll|The Showman|light|Star Flash|Achernar
Kirsten Katz|The Storm|lightning|Galvanic Blast|Canopus
Nina Jäger|The Mukuro Gaze|poison|Numbing Pattern|Hadar
Grete Traum|The Dreamer|dark|Imagined Meteor|Mimosa
Nils Brecht|The Gale|wind|Bending Gale|Alnilam
Leo Barlow|The Line|light|Piercing Line|Mintaka
Lukas Spiegel|The Mirror|water|Mirror Form|Saiph
Rudi Spiegel|The Mirror|water|Mirror Mind|Alnitak
Griselda Gruft|The Undying|blood|Blood Thrall|Shaula
Sora Tenkai|The Opposite|light|Rain of Light|Hamal
Sascha Domm|The Renewal|water|Spirit Recovery|Diphda
Ryoichi Tenkai|Silver Arrow|light|Stilled Silver
Soichi Tenkai|Old Master's Bow|wind|Scattered Volley
Masami Hayama|Pure Vein|blood|Pure Blood Arrow
Kanami Morioka|Servant's Bow|water|Guarding Shot
Lutz Hammer|Messenger's Bow|lightning|Declaration
Holger Ebner|Medallion Thief|dark|Stolen Release
Iwan Petrow|Soldier's Blade|ice|Frozen March
Hubertus|Vice Commander's Bow|ice|Cold Order
Johann's Guard|Guard Corps Bow|light|Shield Volley
Rifleman of the Order|Spirit Rifle|lightning|Line Fire
Yoshino|Twin Fans|wind|Fan Blades
Hunter of the Order|Hunting Net|earth|Hunting Cage
Haruno|Hoshimiya Bow|water|Rain Arrow
Pureblood Seiyumi|Pureblood Bow|light|Holy Flight
Mixed-Blood Seiyumi|Mixed-Blood Bow|wind|Scatter Shot
Star Order Cadet|Unsealed Bow|ice|Frost Arrow`;

const zToPower = (z: Zanpakuto): Power => ({ id: `reaper:${z.wielder}`, race: "reaper", wielder: z.wielder, name: z.blade, element: z.element, technique: z.technique, canon: z.canon });
const parse = (race: Race, src: string): Power[] => src.split("\n").map((l) => {
  const [wielder = "", name = "", element = "dark", technique = "", second] = l.split("|");
  return { id: `${race}:${wielder}`, race, wielder, name, element: element as Element, technique, canon: true, ...(second ? { second } : {}) };
});
export const POWERS: Record<Race, Power[]> = { reaper: ZANPAKUTO.map(zToPower), hollow: parse("hollow", HOLLOWS), quincy: parse("quincy", QUINCY) };
/** Powers renamed since: a Menos is never a playable soul, so the one character who rolled it keeps the same place in the roster under its new name. */
/** Every power's id before the roster was made original, by fingerprint (older saves carry those ids). */
const OLD_IDS: Record<string, string> = {"df021c38": "reaper:Haru Amagiri", "b4acb14a": "reaper:Aoi Shirasagi", "f9d831a6": "reaper:Daichi Kuroba", "33249680": "reaper:Seiran Tsukishiro", "a207fc31": "reaper:Yukito Hiiragi", "f4260f42": "reaper:Natsume Kagura", "21c0f6d3": "reaper:Genji Murasame", "b66e414e": "reaper:Itsuki Shinonome", "6da5ecf7": "reaper:Tetsuzan Onizuka", "afe31ccc": "reaper:Gonzo Iwakura", "de485582": "reaper:Mei Hayasaka", "2057eef6": "reaper:Kurou Kamishiro", "242b1747": "reaper:Raiden Kuzuryu", "75063481": "reaper:Sayaka Minase", "945deb1e": "reaper:Rei Kotobuki", "5ba481ae": "reaper:Yoru Akatsuki", "68b911f9": "reaper:Seishiro Sumeragi", "4dd01f03": "reaper:Shin Asagiri", "b759f7d2": "reaper:Goro Hayate", "3260e3ba": "reaper:Ai Kaminari", "5ced988d": "reaper:Rokuro Fujinami", "eabef7ff": "reaper:Hina Ozora", "d68db265": "reaper:Yume Tokiwa", "a2beb22c": "reaper:Kyosuke Hanabusa", "e876c8c0": "reaper:Tomoya Kiriyama", "81ae9187": "reaper:Hotaru Akane", "37854f7f": "reaper:Shuuji Kagerou", "5a88286e": "reaper:Nanami Kotone", "e2ff6e02": "reaper:Tetsuo Madoka", "a8e1e9c7": "reaper:Yuzuki Ayanokoji", "6235615c": "reaper:Mitsuki Sanada", "6774bf41": "reaper:Mio Kazamatsuri", "5c1f6a75": "reaper:Hachi Yamabuki", "75c23fb3": "reaper:Kaiji Mibu", "13b415df": "reaper:Taiga Kamon", "07f44388": "reaper:Masaru Okubo", "b267c87f": "reaper:Chikara Sakaki", "a527e19f": "reaper:Ichiro Hoshino", "82e53f62": "reaper:Shou Amakusa", "ae8c00d0": "reaper:Sota Kusanagi", "0483ec94": "reaper:Kaede Shirogane", "76ae8327": "reaper:Chiyo Minakami", "fb7522e5": "reaper:Tetsu Ibaraki", "47800daa": "reaper:Kiyo Kotomi", "ab1ce31d": "reaper:Senta Hagiwara", "2d4137c1": "reaper:Rokuta", "aa5c5817": "reaper:Yasu Imaizumi", "f301c10f": "reaper:Rina Tsuboi", "b6c87477": "reaper:Hiyoko Sena", "48e97429": "reaper:Akio", "4e3f120f": "reaper:Makoto Kirisame", "cdde7ca5": "reaper:Kiri Hanagasa", "616f4004": "reaper:Senju Ayane", "44949381": "reaper:Tenma Kirishima", "0bda8a15": "reaper:Tokiya Tsunagi", "85a915ab": "reaper:Hikari Ubuya", "fe983678": "reaper:Ginzo Kurenai", "29348ffc": "reaper:Kenji Kidou", "29ba01d3": "reaper:Ryota Yukihira", "a0c41751": "reaper:Shinobu Matsukaze", "aaf7a219": "reaper:Masumi Aramori", "91cd6e43": "reaper:Seiji Yamagata", "06543451": "reaper:Kagetora Inagaki", "1bb44030": "reaper:Ryuga Kenzan", "50495474": "reaper:Mahiro Kunugi", "e607d3ab": "reaper:Hachiro Ushio", "cbb2715a": "reaper:Tsubaki Shirohane", "91f7c3dc": "reaper:Nemi Kurogane", "66e984a1": "reaper:Tatsu Enomoto", "12875801": "reaper:Miya Sakurai", "214e3a60": "reaper:Oto Nimura", "876f9e6c": "reaper:Gantetsu Tsukamoto", "89f1678a": "reaper:Jiro Ikeda", "fc3fd3fc": "reaper:Hanpei Ogiwara", "5866b5fc": "hollow:Ezequiel Varro", "6a5ed8a2": "hollow:Bartolo Lucero", "ac29cce5": "hollow:Isadora Marea", "2feaf317": "hollow:Ulises Sombra", "fa420d9d": "hollow:Nestor Garra", "63982388": "hollow:Gael Montero", "75e9943b": "hollow:Zoran Ruido", "ea05d30d": "hollow:Silvio Galante", "15ef078e": "hollow:Aurelio Cripta", "72ea917c": "hollow:Yago Pedrusco", "6b1d2a6c": "hollow:Nerea Valle", "2a73d475": "hollow:Lupo Arenas", "a510c98e": "hollow:Dario Ventisca", "51895514": "hollow:Celia Pluma", "ee406c7b": "hollow:Gonzalo Fragua", "c2edde66": "hollow:Xiao Lan", "59cfe262": "hollow:Esteban Lava", "7d67a1bd": "hollow:Ivo Cuerno", "021ef362": "hollow:Dimas Rasca", "48516b65": "hollow:Nacho Granito", "9baddb84": "hollow:Amalia Ciervo", "0fc4413c": "hollow:Fresia Melena", "6dfcc495": "hollow:Clara Soto", "42a91bd3": "hollow:Lilia Aullido", "dda54fd1": "hollow:Teo Llanos", "f40c1023": "hollow:Gil Vela", "a7f16ec5": "hollow:Rosario Espina", "0391ec95": "hollow:Abel Rojo", "56832c3b": "hollow:Fermín Cala", "2442e5ca": "hollow:Chen Pao", "0c3df968": "hollow:Nilo Robles", "c09a6cf7": "hollow:Wendel Ortiz", "a7d39100": "hollow:Lucía Brava", "6207545e": "hollow:Marisol Malva", "bc2604dc": "hollow:Rubén Castro", "7ab1d393": "hollow:Patricio", "f22d9b7a": "hollow:Hugo Gorro", "719572cc": "hollow:Manolo", "47423034": "hollow:Pancho Tortuga", "55ec9d3f": "hollow:Bongo Barril", "467e256c": "hollow:Aitor Wenzel", "38f8cf82": "hollow:Demetrio Zorro", "ac1b0e06": "hollow:Ícaro Hilo", "650db570": "hollow:Rocco Paredes", "f8dcd903": "hollow:Alonso Plata", "28e55137": "hollow:El Pescador", "56a0dbc5": "hollow:Chillón", "c7d37aa4": "hollow:Alambre", "445eb224": "hollow:Huesopez", "621fbca3": "hollow:Seispatas", "1f3eead5": "hollow:Panzón", "8da975cd": "hollow:Candelabro", "87676288": "hollow:Fusora", "0846bb1a": "hollow:Arenero", "a1532463": "hollow:Quimerón", "cf2aa60e": "hollow:Bocazas", "c7969489": "hollow:Blanco", "d3588fb5": "hollow:Jackal Mukuro", "5c53bb5b": "hollow:Panther Mukuro", "7f1bac3d": "hollow:Lunatic Mukuro", "135e0270": "quincy:Wilhelm Aurand", "1c2b7c61": "quincy:Johann Weisslicht", "db1946de": "quincy:Pernilla Dorn", "8edf3994": "quincy:Asmund Kleefeld", "de95d602": "quincy:Brunhild Feuer", "213ce01d": "quincy:Ansgar Noth", "0856cf88": "quincy:Lotte Lampe", "a46928f4": "quincy:Benno Brand", "84bd0bd0": "quincy:Kang Wei", "05219ba6": "quincy:Quirin Osten", "2e155448": "quincy:Gerät Neun", "ac6004e5": "quincy:Peter Wacker", "a2b827a2": "quincy:Gerda Holm", "f12c001c": "quincy:Rupert Achterberg", "1d4c3557": "quincy:Dietrich Bergen", "d1d39247": "quincy:Minna Kalloway", "2de996da": "quincy:Berit Gabler", "d951e838": "quincy:Jarek Guss", "10ed9410": "quincy:Max Prachtvoll", "42ce866e": "quincy:Kirsten Katz", "adf1e696": "quincy:Nina Jäger", "f7157203": "quincy:Grete Traum", "81e7b1a3": "quincy:Nils Brecht", "454c4f9e": "quincy:Leo Barlow", "3f8728f2": "quincy:Lukas Spiegel", "5e47931c": "quincy:Rudi Spiegel", "25313cba": "quincy:Griselda Gruft", "e68578a1": "quincy:Sora Tenkai", "70fd44c6": "quincy:Sascha Domm", "53847074": "quincy:Ryoichi Tenkai", "8ddc0b62": "quincy:Soichi Tenkai", "3f305f5f": "quincy:Masami Hayama", "bfee7b0c": "quincy:Kanami Morioka", "347998b9": "quincy:Lutz Hammer", "d69b99c5": "quincy:Holger Ebner", "b0fffbf7": "quincy:Iwan Petrow", "2d68949e": "quincy:Hubertus", "b42c2203": "quincy:Johann's Guard", "07cfb039": "quincy:Rifleman of the Order", "b35e1974": "quincy:Yoshino", "e371a5c4": "quincy:Hunter of the Order", "514b5bc6": "quincy:Haruno", "0d460a15": "quincy:Pureblood Seiyumi", "4288dbb3": "quincy:Mixed-Blood Seiyumi", "6356b0bb": "quincy:Star Order Cadet"};
const RENAMED: Record<string, string> = { [nameKey("hollow:Menos Gillian")]: "hollow:Jackal Mukuro", [nameKey("hollow:Jackal Hollow")]: "hollow:Jackal Mukuro", ...OLD_IDS };
export const powerById = (id?: string) => { const want = id ? RENAMED[nameKey(id)] ?? id : undefined; return want ? RACES.flatMap((r) => POWERS[r]).find((p) => p.id === want) : undefined; };
/** The engine still speaks in zanpakuto terms for the primary power. */
export const asZanpakuto = (p: Power): Zanpakuto => ({ wielder: p.wielder, blade: p.name, element: p.element, technique: p.technique, canon: p.canon });

/** A temperament rolled with the power. It changes real numbers, so two players with the same power still differ. */
export const TRAITS = [
  { id: "fierce", name: "Fierce", desc: "+12% damage dealt", dmg: 1.12, speed: 1, hp: 0, rei: 0 },
  { id: "swift", name: "Swift", desc: "+10% movement and attack speed", dmg: 1, speed: 1.1, hp: 0, rei: 0 },
  { id: "enduring", name: "Enduring", desc: "+25 maximum life", dmg: 1, speed: 1, hp: 25, rei: 0 },
  { id: "attuned", name: "Attuned", desc: "+30 maximum reiki", dmg: 1, speed: 1, hp: 0, rei: 30 },
] as const;
export type Trait = (typeof TRAITS)[number];

export type FormId = "shikai" | "bankai" | "true" | "res" | "segunda" | "voll" | "schrift";
export interface FormDef { id: FormId; race: Race; level: number; name: string; tier: number; toggle: boolean; mult: number; blurb: string }
/** Transformations in the order they open. `level` is enforced by the engine: a form can never open earlier. */
export const FORMS: FormDef[] = [
  { id: "shikai", race: "reaper", level: 20, name: "Kaiho", tier: 1, toggle: false, mult: 1.5, blurb: "Your blade answers to its name: its element joins every swing and combo." },
  { id: "bankai", race: "reaper", level: 60, name: "Shinkai", tier: 2, toggle: true, mult: 2.5, blurb: "[R] The full release: far more damage, reach and speed while your reiki lasts." },
  { id: "true", race: "reaper", level: 100, name: "Zenkai", tier: 3, toggle: true, mult: 3.4, blurb: "[R] The blade's first shape: every swing throws its element, and it drains far less." },
  { id: "res", race: "hollow", level: 20, name: "Kaigen", tier: 1, toggle: true, mult: 2, blurb: "[R] Return to your true shape: Rayo takes your element, claws rend and you regenerate." },
  { id: "segunda", race: "hollow", level: 60, name: "Nidan Kaigen", tier: 2, toggle: true, mult: 2.9, blurb: "[R] Black wings: glide and leap again and again, and [F] hurl a Lanza de Trueno." },
  { id: "voll", race: "quincy", level: 20, name: "Seikō", tier: 1, toggle: true, mult: 1.9, blurb: "[R] Wings of light: fly, every shot becomes a volley, and [Q] rains arrows." },
  { id: "schrift", race: "quincy", level: 60, name: "Sigil", tier: 2, toggle: false, mult: 1.25, blurb: "Your letter: arrows carry your element for good, and [F] unleashes the Sigil itself." },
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
