// Zanpakuto appearance, by stage. Every Soul Reaper starts with the same sealed sword (an Asauchi-style katana:
// a grey blade, a gold square guard, a dark wrapped hilt). Shikai turns it into its own shape (Zangetsu's
// cleaver, Zabimaru's segments, Senbonzakura's petals, Hyorinmaru's chain...). Bankai changes the shape again
// and also the way it fights; True Bankai goes further still. Blades are painted once into small pixel buffers
// pointing right (the hilt at x = 0), and drawn rotated with crisp pixels.
import type { Element, Zanpakuto } from "./zanpakuto";
import type { Sprite } from "./look";

export type BladeShape = "katana" | "cleaver" | "white" | "segmented" | "petals" | "chain" | "ash" | "twin" | "flame" | "giant" | "stinger"
  | "trident" | "jagged" | "wavy" | "short" | "hook" | "curved" | "needle";
export type BankaiKind = "speed" | "reach" | "storm" | "aura" | "heavy";
export type Stage = "sealed" | "shikai" | "bankai" | "true";

export interface BladeStyle {
  shikai: BladeShape;
  /** How Bankai changes the fight: faster cuts, longer reach, a storm of blades, elemental waves, or crushing weight. */
  bankai: BankaiKind;
  /** A short line saying what changes in Bankai. */
  bankaiText: string;
}

const CANON: Record<string, BladeStyle> = {
  Kazenagi: { shikai: "cleaver", bankai: "speed", bankaiText: "Kazenagi Shinkai: a thin black blade, and every cut comes far faster" },
  Yukifubuki: { shikai: "white", bankai: "aura", bankaiText: "Shiroi Nemuri: every cut sends out a wave of killing frost" },
  Tetsukabuto: { shikai: "segmented", bankai: "reach", bankaiText: "Tetsukabuto Ōgiri: an armoured serpent that strikes from much further away" },
  Hanafubuki: { shikai: "petals", bankai: "storm", bankaiText: "Hanafubuki Ranbu: every swing scatters a storm of blade petals" },
  Kogoriryu: { shikai: "chain", bankai: "aura", bankaiText: "Kogoriryu Tenshō: wings of frost, and ice dragons on every cut" },
  Tsuraragi: { shikai: "chain", bankai: "aura", bankaiText: "Twin icicle dragons coil around every cut" },
  Kogarashi: { shikai: "ash", bankai: "storm", bankaiText: "The cold wind thickens: every swing throws a cloud of cutting ash" },
  Yoizuki: { shikai: "twin", bankai: "heavy", bankaiText: "Yoizuki Tasogare: slow, patient and terrible" },
  Ikazuchi: { shikai: "twin", bankai: "aura", bankaiText: "The current runs both ways: every cut throws lightning" },
  Homuraoni: { shikai: "flame", bankai: "aura", bankaiText: "Homuraoni Jigoku: a blade of embers that burns everything it points at" },
  Iwakudaki: { shikai: "giant", bankai: "heavy", bankaiText: "Iwakudaki Daisan: a stone giant swings with you" },
  Hachisasu: { shikai: "stinger", bankai: "heavy", bankaiText: "Hachisasu Hōka: a cannon of stings on your arm" },
  Dokubana: { shikai: "trident", bankai: "reach", bankaiText: "Dokubana Ōen: a blooming giant that reaches far" },
  Chimatsuri: { shikai: "jagged", bankai: "heavy", bankaiText: "Unbound: every blow lands like a mountain" },
  Shizukumaru: { shikai: "wavy", bankai: "aura", bankaiText: "Shizukumaru: a mending rain falls from every cut" },
  Akachigo: { shikai: "wavy", bankai: "aura", bankaiText: "Akachigo: a red rain falls from every cut" },
  Hakuro: { shikai: "short", bankai: "reach", bankaiText: "Hakuro Tsuranuki: the blade stretches as far as the eye can see" },
  Kuroyuri: { shikai: "curved", bankai: "heavy", bankaiText: "Kuroyuri Mokuso: a silence that swallows sight and sound" },
  "Kagami Mizu": { shikai: "katana", bankai: "speed", bankaiText: "Mirage Veil: you are already behind them" },
  Sakasagawa: { shikai: "hook", bankai: "storm", bankaiText: "Sakasagawa Tenchi: up is down" },
  Benitsubaki: { shikai: "curved", bankai: "aura", bankaiText: "Benitsubaki Saika: crimson waves remake the ground" },
  Omoshizumi: { shikai: "hook", bankai: "heavy", bankaiText: "Every cut doubles the weight again" },
  Hinotori: { shikai: "trident", bankai: "aura", bankaiText: "Plum blossoms of fire bloom from every swing" },
  Kamaitachi: { shikai: "hook", bankai: "reach", bankaiText: "Kamaitachi Fujin: the chain wraps everything" },
  Sasumata: { shikai: "segmented", bankai: "heavy", bankaiText: "Sasumata Mitsuba: three great blades" },
  Uzushio: { shikai: "trident", bankai: "reach", bankaiText: "The spiral tide strikes from afar" },
  Hiwa: { shikai: "cleaver", bankai: "aura", bankaiText: "Crimson rings fly from every cut" },
  Kanabo: { shikai: "giant", bankai: "heavy", bankaiText: "The club grows heavier still" },
  Midarezaki: { shikai: "katana", bankai: "storm", bankaiText: "Unchained Instinct: blades of will scatter from every swing" },
};
const BY_ELEMENT: Record<Element, BladeStyle> = {
  fire: { shikai: "flame", bankai: "aura", bankaiText: "Every cut throws a wave of fire" },
  ice: { shikai: "white", bankai: "aura", bankaiText: "Every cut throws a wave of frost" },
  lightning: { shikai: "jagged", bankai: "speed", bankaiText: "Lightning-fast cuts" },
  wind: { shikai: "curved", bankai: "storm", bankaiText: "Every swing throws a gale of blades" },
  water: { shikai: "wavy", bankai: "reach", bankaiText: "The tide reaches much further" },
  dark: { shikai: "cleaver", bankai: "speed", bankaiText: "A slim black blade, and far faster cuts" },
  light: { shikai: "needle", bankai: "reach", bankaiText: "The light stretches far" },
  poison: { shikai: "stinger", bankai: "storm", bankaiText: "Every swing scatters poison" },
  earth: { shikai: "giant", bankai: "heavy", bankaiText: "Every blow lands like a mountain" },
  blood: { shikai: "jagged", bankai: "heavy", bankaiText: "Every blow tears" },
};
export function bladeStyle(z: Zanpakuto): BladeStyle { return CANON[z.blade] ?? BY_ELEMENT[z.element]; }

/** What Bankai does to a swing: speed (shorter swing), reach, damage, and what it throws. */
export function bankaiEffect(k: BankaiKind): { speed: number; reach: number; dmg: number } {
  return k === "speed" ? { speed: 1.6, reach: 0.95, dmg: 0.9 } : k === "reach" ? { speed: 1, reach: 1.8, dmg: 1 } : k === "heavy" ? { speed: 0.85, reach: 1.15, dmg: 1.35 } : { speed: 1, reach: 1.1, dmg: 1 };
}

// ---------- painting ----------
const rgb = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function mk(w: number, h: number): Sprite { return { w, h, data: new Uint8ClampedArray(w * h * 4), ox: 0, oy: Math.floor(h / 2) }; }
function px(p: Sprite, x: number, y: number, hex: string) {
  x = Math.round(x); y = Math.round(y + p.oy);
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
  const [r, g, b] = rgb(hex), i = (y * p.w + x) * 4; p.data[i] = r; p.data[i + 1] = g; p.data[i + 2] = b; p.data[i + 3] = 255;
}
const on = (p: Sprite, x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && (p.data[(y * p.w + x) * 4 + 3] ?? 0) > 0;
function outline(p: Sprite) {
  const e: [number, number][] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!on(p, x, y) && (on(p, x + 1, y) || on(p, x - 1, y) || on(p, x, y + 1) || on(p, x, y - 1))) e.push([x, y]);
  for (const [x, y] of e) px(p, x, y - p.oy, "#0e0c14");
}
function tint(hex: string, f: number) { const [r, g, b] = rgb(hex); const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0"); return `#${c(r)}${c(g)}${c(b)}`; }

/** The sword in hand at this stage. `col` is the element's colour. */
export function bladePix(shape: BladeShape, stage: Stage, col: string, bankai: BankaiKind): Sprite {
  const p = mk(stage === "sealed" ? 30 : 46, 24);
  const hilt = (len = 6, wrap = "#3a1418") => { for (let x = 0; x < len; x++) { px(p, x, -1, x % 2 ? wrap : tint(wrap, 1.5)); px(p, x, 0, x % 2 ? tint(wrap, 1.5) : wrap); } };
  const guard = (x: number, h: number, c = "#d9b44a") => { for (let y = -h; y < h; y++) { px(p, x, y, c); px(p, x + 1, y, tint(c, 0.75)); } };
  const blade = (x0: number, len: number, w: number, edge: string, body: string, tip = true) => {
    for (let x = 0; x < len; x++) {
      const t = tip && x > len - w - 2 ? Math.max(1, w - (x - (len - w - 2))) : w;
      for (let y = 0; y < t; y++) px(p, x0 + x, -1 + y - Math.floor(w / 2) + 1, y === 0 ? edge : body);
    }
  };
  if (stage === "sealed") { hilt(); guard(6, 2); blade(8, 18, 2, "#ffffff", "#b9c0cc"); px(p, 9, 0, "#8a909c"); outline(p); return p; } // the same for every Soul Reaper
  const shp: BladeShape = stage === "shikai" ? shape : bankai === "speed" ? "katana" : shape;
  const tru = stage === "true", bk = stage !== "shikai";
  const edge = tru ? "#ffffff" : bk ? tint(col, 1.4) : "#ffffff", body = bk && bankai === "speed" ? "#14121a" : tru ? tint(col, 1.15) : col;
  switch (shp) {
    case "cleaver": hilt(7, "#f2f2f2"); for (let x = 8; x < 38; x++) for (let y = -5; y < 4; y++) { if (x > 33 && y < -5 + (x - 33) * 2) continue; px(p, x, y, y === -5 ? edge : y > 1 ? tint(body, 0.7) : body); } break;
    case "white": hilt(6, "#e8e8ee"); guard(6, 3, "#ffffff"); blade(8, 28, 3, "#ffffff", "#eef6ff"); for (let k = 0; k < 8; k++) px(p, 0 - k, 1 + (k % 3), "#ffffff"); break; // and its ribbon
    case "segmented": hilt(); guard(6, 2, "#c9a05a"); for (let sgm = 0; sgm < 6; sgm++) { const x0 = 9 + sgm * 5; for (let x = 0; x < 4; x++) for (let y = -2; y < 2; y++) px(p, x0 + x + (y < 0 ? 0 : 1), y + (sgm % 2), y === -2 ? edge : body); px(p, x0 + 4, -3 + (sgm % 2), edge); } break;
    case "petals": hilt(7); guard(7, 1); for (let k = 0; k < 22; k++) { const a = k * 2.4, r = 6 + (k % 7) * 3; px(p, 12 + Math.cos(a) * r * 0.9 + k * 0.6, Math.sin(a) * r * 0.35, k % 3 ? col : "#ffffff"); } break;
    case "chain": hilt(); guard(6, 2, "#9fe8ff"); blade(8, 24, 3, edge, body); for (let k = 0; k < 6; k++) px(p, -1 - k * 2, 2 + (k % 2), "#c3c9d4"); for (let y = -3; y < 4; y++) px(p, -13 + Math.abs(y), y + 4, edge); break;
    case "ash": hilt(7); guard(7, 1, "#c3c9d4"); for (let k = 0; k < 30; k++) px(p, 10 + (k * 7) % 26, ((k * 5) % 9) - 4, k % 2 ? "#cfc9b8" : "#9a9484"); break;
    case "twin": hilt(); guard(6, 2, "#5a1420"); for (let x = 0; x < 22; x++) { const y = -Math.round((x * x) / 90); px(p, 8 + x, y - 1, edge); px(p, 8 + x, y, body); px(p, 8 + x, y + 3 + Math.round(x / 8), body); } break;
    case "flame": hilt(6, "#5a1a10"); guard(6, 2, "#ff8a2b"); blade(8, 24, 3, "#fff2b0", body); for (let x = 10; x < 32; x += 3) px(p, x, -3 - (x % 2), "#ff6a2b"); break;
    case "giant": hilt(9, "#3a2a1a"); guard(9, 4); blade(11, 33, 7, edge, body); break;
    case "stinger": for (let x = 0; x < 9; x++) for (let y = -3; y < 3; y++) px(p, x, y, x < 2 ? "#d9b44a" : "#2a2a32"); for (let x = 9; x < 22; x++) px(p, x, 0, x > 18 ? "#ffffff" : body); px(p, 20, -1, edge); break;
    case "trident": hilt(10, "#4a3a2a"); for (let x = 10; x < 30; x++) px(p, x, 0, "#6a5a3a"); for (const d of [-3, 0, 3]) for (let x = 0; x < 8; x++) px(p, 30 + x, d * (1 - x / 10), x > 5 ? edge : body); break;
    case "jagged": hilt(7); guard(7, 2, "#3a3a44"); for (let x = 9; x < 36; x++) { const t = (x % 4) - 2; for (let y = -3 + Math.abs(t) * 0; y < 2; y++) px(p, x, y + (x % 4 === 0 ? -1 : 0), y === -3 ? edge : body); } break;
    case "wavy": hilt(); guard(6, 2, "#3fa0ff"); for (let x = 0; x < 26; x++) { const y = Math.round(Math.sin(x * 0.5) * 1.5); px(p, 8 + x, y - 1, edge); px(p, 8 + x, y, body); px(p, 8 + x, y + 1, tint(body, 0.75)); } break;
    case "short": hilt(5); guard(5, 2); blade(7, 14, 2, edge, body); break;
    case "hook": hilt(); guard(6, 2, "#c3c9d4"); blade(8, 18, 2, edge, body, false); for (let y = 0; y < 7; y++) { px(p, 26, y - 1, edge); px(p, 25, y - 1, body); } for (let x = 20; x < 26; x++) px(p, x, 5, body); break;
    case "curved": hilt(); guard(6, 2, "#ff2347"); for (let x = 0; x < 26; x++) { const y = -Math.round((x * x) / 120); px(p, 8 + x, y - 1, edge); px(p, 8 + x, y, body); px(p, 8 + x, y + 1, tint(body, 0.7)); } break;
    case "needle": hilt(6, "#d9b44a"); guard(6, 1, "#ffffff"); blade(8, 30, 1, edge, edge); break;
    default: hilt(); guard(6, 2); blade(8, 24, 3, edge, body); // katana
  }
  if (bk && bankai === "speed") for (let k = 0; k < 5; k++) px(p, -2 - k * 2, 1 + (k % 2), "#888c96"); // the chain on Tensa's pommel
  if (tru) for (let x = 8; x < p.w - 2; x += 2) px(p, x, -4 - (x % 4 === 0 ? 1 : 0), tint(col, 1.6)); // True Bankai: a halo of light along the edge
  outline(p);
  return p;
}
