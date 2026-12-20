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

// Tamamori whose reiken has a known name and power (all original to this game).
const NAMED = `Haru Amagiri|Kazenagi|dark|Moonsplit Arc
Aoi Shirasagi|Yukifubuki|ice|Whiteout Dance
Daichi Kuroba|Tetsukabuto|earth|Iron Fang Crash
Seiran Tsukishiro|Hanafubuki|light|Thousand Petal Gale
Yukito Hiiragi|Kogoriryu|ice|Frost Dragon Coil
Natsume Kagura|Kogarashi|wind|Ember Ash Gust
Genji Murasame|Yoizuki|dark|Twilight Gambit
Itsuki Shinonome|Ikazuchi|lightning|Twin Current Return
Tetsuzan Onizuka|Homuraoni|fire|Hellfire Bastion
Gonzo Iwakura|Iwakudaki|earth|Mountain Breaker
Mei Hayasaka|Hachisasu|poison|Twin Sting Mark
Kurou Kamishiro|Dokubana|poison|Numbing Bloom
Raiden Kuzuryu|Chimatsuri|blood|Reckless Cleave
Sayaka Minase|Shizukumaru|water|Mending Tide
Rei Kotobuki|Hakuro|light|Spear of Dew
Yoru Akatsuki|Kuroyuri|dark|Silent Lily
Seishiro Sumeragi|Kagami Mizu|dark|Mirage Veil
Shin Asagiri|Sakasagawa|wind|Upside Current
Goro Hayate|Tatsumaki|wind|Cutting Cyclone
Ai Kaminari|Hinoame|fire|Fire Rain Club
Rokuro Fujinami|Kinsen|light|Golden Chord
Hina Ozora|Kubiwari|earth|Jagged Bite
Yume Tokiwa|Usubane|wind|Mayfly Strike
Kyosuke Hanabusa|Benitsubaki|blood|Weeping Camellia
Tomoya Kiriyama|Omoshizumi|dark|Sinking Weight
Hotaru Akane|Hinotori|fire|Plum Flare Burst
Shuuji Kagerou|Kamaitachi|wind|Sickle Chain Reap
Nanami Kotone|Kagamiyumi|light|Mirror Seal
Tetsuo Madoka|Sasumata|earth|Forked Spear Rush
Yuzuki Ayanokoji|Fujidana|poison|Wisteria Vines
Mitsuki Sanada|Futagomori|blood|Twin Wardens
Mio Kazamatsuri|Usugumo|ice|Frozen Haze
Hachi Yamabuki|Hyotan|water|Sealing Gourd Spin
Kaiji Mibu|Uzushio|water|Spiral Tide
Taiga Kamon|Hiwa|fire|Crimson Ring
Masaru Okubo|Kanabo|earth|Spiked Iron Club
Chikara Sakaki|Raijinmaru|lightning|Thunder Wheel Lance
Ichiro Hoshino|Sumifude|dark|Ink Brush Erasure
Shou Amakusa|Gokuen|fire|Purgatory Wheel
Sota Kusanagi|Tsuraragi|ice|Twin Icicle Dragons
Kaede Shirogane|Midarezaki|dark|Unchained Instinct
Chiyo Minakami|Akachigo|blood|Scarlet Downpour`;

// Tamamori whose blade is never named: they carry a Mumei, a nameless blade.
const UNNAMED = `Tetsu Ibaraki|earth
Kiyo Kotomi|water
Senta Hagiwara|fire
Rokuta|earth
Yasu Imaizumi|water
Rina Tsuboi|poison
Hiyoko Sena|poison
Akio|lightning
Makoto Kirisame|wind
Kiri Hanagasa|water
Senju Ayane|light
Tenma Kirishima|water
Tokiya Tsunagi|dark
Hikari Ubuya|light
Ginzo Kurenai|light
Kenji Kidou|blood
Ryota Yukihira|ice
Shinobu Matsukaze|wind
Masumi Aramori|earth
Seiji Yamagata|water
Kagetora Inagaki|dark
Ryuga Kenzan|lightning
Mahiro Kunugi|wind
Hachiro Ushio|light
Tsubaki Shirohane|lightning
Nemi Kurogane|poison
Tatsu Enomoto|earth
Miya Sakurai|water
Oto Nimura|fire
Gantetsu Tsukamoto|earth
Jiro Ikeda|wind
Hanpei Ogiwara|water`;

export const ZANPAKUTO: Zanpakuto[] = [
  ...NAMED.split("\n").map((l) => {
    const [wielder = "", blade = "", element = "dark", technique = ""] = l.split("|");
    return { wielder, blade, element: element as Element, technique, canon: true };
  }),
  ...UNNAMED.split("\n").map((l) => {
    const [wielder = "", element = "dark"] = l.split("|");
    return { wielder, blade: "Mumei", element: element as Element, technique: "Reiki Slash", canon: false };
  }),
];

/** A short fingerprint of a name (32-bit FNV-1a over its UTF-16 code units), used to recognise names from older saves. */
export const nameKey = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
/** The roster was renamed: older saved worlds name their wielder the old way; this finds the new name by fingerprint. */
const OLD_WIELDER: Record<string, string> = {"e7ddeba7": "Haru Amagiri", "851fb9cd": "Aoi Shirasagi", "3361886f": "Daichi Kuroba", "a3c4c95b": "Seiran Tsukishiro", "26c056f6": "Yukito Hiiragi", "b353350d": "Natsume Kagura", "aaedebac": "Genji Murasame", "82a76165": "Itsuki Shinonome", "184c2156": "Tetsuzan Onizuka", "a15ac46d": "Gonzo Iwakura", "4b740181": "Mei Hayasaka", "224337a9": "Kurou Kamishiro", "913c9240": "Raiden Kuzuryu", "7f3fa17e": "Sayaka Minase", "ebc91b93": "Rei Kotobuki", "f5e4a1b3": "Yoru Akatsuki", "39412698": "Seishiro Sumeragi", "ad144220": "Shin Asagiri", "954ea95d": "Goro Hayate", "fe675991": "Ai Kaminari", "be1db7ca": "Rokuro Fujinami", "9b2dbe34": "Hina Ozora", "58465d8a": "Yume Tokiwa", "34b446a5": "Kyosuke Hanabusa", "a87d0865": "Tomoya Kiriyama", "c688362c": "Hotaru Akane", "b7c0329c": "Shuuji Kagerou", "6bb75b35": "Nanami Kotone", "e96b660d": "Tetsuo Madoka", "41dc65b4": "Yuzuki Ayanokoji", "49b6f9df": "Mitsuki Sanada", "0516751a": "Mio Kazamatsuri", "f0279d32": "Hachi Yamabuki", "89a6f7f0": "Kaiji Mibu", "496dd150": "Taiga Kamon", "7f35665d": "Masaru Okubo", "21b277fa": "Chikara Sakaki", "00ec7ad2": "Ichiro Hoshino", "4bf4cc27": "Shou Amakusa", "57824933": "Sota Kusanagi", "9bd5a80d": "Kaede Shirogane", "10a50fd8": "Chiyo Minakami", "f6abfa9e": "Tetsu Ibaraki", "abf38133": "Kiyo Kotomi", "25ee3282": "Senta Hagiwara", "729fe4d2": "Rokuta", "7ea025ca": "Yasu Imaizumi", "d4787224": "Rina Tsuboi", "a84d6642": "Hiyoko Sena", "6820a0f0": "Akio", "efc1b794": "Makoto Kirisame", "20eee938": "Kiri Hanagasa", "eab3fc4f": "Senju Ayane", "8da1cb52": "Tenma Kirishima", "7f955602": "Tokiya Tsunagi", "10b3b6b6": "Hikari Ubuya", "50653b99": "Ginzo Kurenai", "860820fd": "Kenji Kidou", "2a1a8f5e": "Ryota Yukihira", "8f8b31f8": "Shinobu Matsukaze", "cddf2a44": "Masumi Aramori", "2834dbc2": "Seiji Yamagata", "6d7b52f4": "Kagetora Inagaki", "367ded99": "Ryuga Kenzan", "615764f9": "Mahiro Kunugi", "435633c8": "Hachiro Ushio", "d08f040f": "Tsubaki Shirohane", "7061a8db": "Nemi Kurogane", "e5602054": "Tatsu Enomoto", "cb79440c": "Miya Sakurai", "8e06ee9f": "Oto Nimura", "4b92bc57": "Gantetsu Tsukamoto", "b4aa2f63": "Jiro Ikeda", "b02193f3": "Hanpei Ogiwara"};
/** The roster entry for a wielder name, old or new. */
export const bladeOf = (wielder: string) => ZANPAKUTO.find((q) => q.wielder === wielder) ?? ZANPAKUTO.find((q) => q.wielder === OLD_WIELDER[nameKey(wielder)]);
