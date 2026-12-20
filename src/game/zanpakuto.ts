export type Element =
  | "fire" | "ice" | "lightning" | "wind" | "water" | "dark" | "light" | "poison" | "earth" | "blood";

export interface Zanpakuto {
  wielder: string;
  blade: string;
  element: Element;
  technique: string;
  canon: boolean;
}

export const ELEMENT_COLOR: Record<Element, string> = {
  fire: "#ff6a2b", ice: "#9fe8ff", lightning: "#ffe14d", wind: "#9dffb0", water: "#3fa0ff",
  dark: "#6b3cff", light: "#ffd6f2", poison: "#b45cff", earth: "#c9a05a", blood: "#ff2347",
};

export const ELEMENT_EFFECT: Record<Element, string> = {
  fire: "Burns enemies over time", ice: "Slows enemies", lightning: "+25% damage",
  wind: "Huge knockback", water: "Heals you on hit", dark: "+25% damage", light: "Wider reach",
  poison: "Poisons enemies", earth: "Stuns and slows", blood: "Steals life on hit",
};

// Soul reapers whose zanpakuto has a known name and power.
const NAMED = `Ichigo Kurosaki|Zangetsu|dark|Getsuga Tensho
Rukia Kuchiki|Sode no Shirayuki|ice|Tsugi no Mai: Hakuren
Renji Abarai|Zabimaru|earth|Higa Zekko
Byakuya Kuchiki|Senbonzakura|light|Senbonzakura Kageyoshi
Toshiro Hitsugaya|Hyorinmaru|ice|Ryusenka
Rangiku Matsumoto|Haineko|wind|Ash Storm
Shunsui Kyoraku|Katen Kyokotsu|dark|Takaoni
Jushiro Ukitake|Sogyo no Kotowari|lightning|Reflected Current
Genryusai Shigekuni Yamamoto|Ryujin Jakka|fire|Ennetsu Jigoku
Sajin Komamura|Tenken|earth|Giant Blade
Soi Fon|Suzumebachi|poison|Nigeki Kessatsu
Mayuri Kurotsuchi|Ashisogi Jizo|poison|Paralysis Fang
Kenpachi Zaraki|Nozarashi|blood|Kendo Cleave
Retsu Unohana|Minazuki|water|Healing Tide
Gin Ichimaru|Shinso|light|Butou Renjin
Kaname Tosen|Suzumushi|dark|Benihiko
Sosuke Aizen|Kyoka Suigetsu|dark|Complete Hypnosis
Shinji Hirako|Sakanade|wind|Inverted World
Kensei Muguruma|Tachikaze|wind|Wind Blades
Love Aikawa|Tengumaru|fire|Flaming Club
Rojuro Otoribashi|Kinshara|light|Sonata
Hiyori Sarugaki|Kubikiri Orochi|earth|Serrated Cleave
Lisa Yadomaru|Haguro Tonbo|wind|Dragonfly Strike
Kisuke Urahara|Benihime|blood|Nake Benihime
Izuru Kira|Wabisuke|dark|Doubling Weight
Momo Hinamori|Tobiume|fire|Plum Blossom Blast
Shuhei Hisagi|Kazeshini|wind|Reaping Chain
Nanao Ise|Hakkyoken|light|Mirror Banishment
Ikkaku Madarame|Hozukimaru|earth|Ryumon Hozukimaru
Yumichika Ayasegawa|Ruri'iro Kujaku|poison|Peacock Vines
Yachiru Kusajishi|Sanpo Kenju|blood|Twin Guardians
Isane Kotetsu|Itegumo|ice|Frozen Cloud
Hanataro Yamada|Hisagomaru|water|Sealing Gourd
Kaien Shiba|Nejibana|water|Twisting Tide
Isshin Kurosaki|Engetsu|fire|Crimson Moon
Marechiyo Omaeda|Gegetsuburi|earth|Spiked Flail
Chojiro Sasakibe|Gonryomaru|lightning|Koko Gonryo Rikyu
Ichibe Hyosube|Ichimonji|dark|Shirafude Ichimonji
Shusuke Amagai|Raika|fire|Flame Wheel
Sojiro Kusaka|Hyorinmaru|ice|Twin Ice Dragons
Koga Kuchiki|Muramasa|dark|Instinct Release
Yachiru Unohana|Minazuki|blood|Crimson Rain`;

// Soul reapers from the series whose blade is never named: they carry an Asauchi.
const UNNAMED = `Tetsuzaemon Iba|earth
Kiyone Kotetsu|water
Sentaro Kotsubaki|fire
Rikichi|earth
Yasochika Iemura|water
Rin Tsubokura|poison
Hiyosu|poison
Akon|lightning
Makoto Kibune|wind
Kirio Hikifune|water
Senjumaru Shutara|light
Tenjiro Kirinji|water
Tokinada Tsunayashiro|dark
Hikone Ubuginu|light
Ginrei Kuchiki|light
Kenpachi Kiganjo|blood
Ryunosuke Yuki|ice
Shino Madarame|wind
Makizo Aramaki|earth
Seinosuke Yamada|water
Kageroza Inaba|dark
Ryusei Kenzaki|lightning
Mashiro Kuna|wind
Hachigen Ushoda|light
Yoruichi Shihoin|lightning
Nemu Kurotsuchi|poison
Tatsufusa Enjoji|earth
Miyako Shiba|water
Oetsu Nimaiya|fire
Tessai Tsukabishi|earth
Jirobo Ikkanzaka|wind
Hanzo Ogido|water`;

export const ZANPAKUTO: Zanpakuto[] = [
  ...NAMED.split("\n").map((l) => {
    const [wielder = "", blade = "", element = "dark", technique = ""] = l.split("|");
    return { wielder, blade, element: element as Element, technique, canon: true };
  }),
  ...UNNAMED.split("\n").map((l) => {
    const [wielder = "", element = "dark"] = l.split("|");
    return { wielder, blade: "Asauchi", element: element as Element, technique: "Reiatsu Slash", canon: false };
  }),
];
