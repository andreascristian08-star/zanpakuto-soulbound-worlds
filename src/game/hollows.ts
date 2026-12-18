// Pixel art for the Hollows, after the "Bleach – Hollow Collection" and Menos Grande reference sheets:
// each Hollow has its own body, mask, proportions and weapon, and its own frames for idle, moving,
// attacking and (for the Menos Grande) charging and firing a Cero, stomping and dying.
// Frames are painted once into pixel buffers (1 pixel = 1 world pixel, dark outline, 3–5 shades) and cached
// as images by the engine. Nothing here touches the canvas.
import type { Pix } from "./trees";

export type HollowLook = "small" | "modified" | "swordsman" | "fishbone" | "pequeno" | "bat" | "winged" | "adjuchas" | "ayon" | "rift" | "grande";
export type HollowAnim = "idle" | "move" | "windup" | "attack" | "cero" | "stomp" | "death";

/** Frames in each animation, per look (missing: the look does not have that animation). */
export const FRAMES: Record<HollowLook, Partial<Record<HollowAnim, number>>> = {
  small: { idle: 4, move: 6, attack: 4 },
  modified: { idle: 4, move: 6, windup: 2, attack: 4 },
  swordsman: { idle: 4, move: 6, windup: 2, attack: 3 },
  fishbone: { idle: 4, move: 6, windup: 2, attack: 3 },
  pequeno: { idle: 4, move: 4, cero: 5 },
  bat: { idle: 4, move: 4, attack: 4 },
  winged: { idle: 4, move: 4, attack: 4 },
  adjuchas: { idle: 4, move: 6, windup: 2, attack: 4 },
  ayon: { idle: 4, move: 6, windup: 2, attack: 3 },
  rift: { idle: 4, move: 5 },
  grande: { idle: 8, move: 8, cero: 6, stomp: 6, death: 5 },
};

// ---------- a tiny raster kit ----------
const rgb = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function make(w: number, h: number, ox: number, oy: number): Pix { return { w, h, data: new Uint8ClampedArray(w * h * 4), ox, oy }; }
function px(p: Pix, x: number, y: number, hex: string) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
  const [r, g, b] = rgb(hex), i = (y * p.w + x) * 4;
  p.data[i] = r; p.data[i + 1] = g; p.data[i + 2] = b; p.data[i + 3] = 255;
}
const on = (p: Pix, x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && (p.data[(y * p.w + x) * 4 + 3] ?? 0) > 0;
function clear(p: Pix, x: number, y: number) { if (x >= 0 && y >= 0 && x < p.w && y < p.h) p.data[(y * p.w + x) * 4 + 3] = 0; }
/** An ellipse, shaded from a light upper left (pal: [dark, mid, light]). */
function blob(p: Pix, cx: number, cy: number, rx: number, ry: number, pal: string[]) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy;
    if (d > 1) continue;
    const l = -(dx * 0.5 + dy * 0.8);
    px(p, x, y, pal[l > 0.35 ? 2 : l > -0.3 ? 1 : 0] ?? pal[0]!);
  }
}
function poly(p: Pix, pts: [number, number][], col: string) {
  const ys = pts.map((q) => q[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i]!, [bx, by] = pts[(i + 1) % pts.length]!;
      if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) xs.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]!); x < Math.round(xs[i + 1]!); x++) px(p, x, y, col);
  }
}
function line(p: Pix, x0: number, y0: number, x1: number, y1: number, w: number, col: string) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) px(p, x + a - (w >> 1), y + b - (w >> 1), col); }
}
function outline(p: Pix, col = "#0b0910") {
  const edge: [number, number][] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!on(p, x, y) && (on(p, x + 1, y) || on(p, x - 1, y) || on(p, x, y + 1) || on(p, x, y - 1))) edge.push([x, y]);
  for (const [x, y] of edge) px(p, x, y, col);
}
const BONE = ["#9a9aa6", "#e4e4ea", "#ffffff"], BLACK = ["#0f0d16", "#1c1a26", "#2c2a3a"], RED = "#c8102e";

/** A Hollow mask: a white skull face looking right, with black eye holes and a row of teeth. */
function mask(p: Pix, x: number, y: number, s: number, opts: { horns?: number; jaw?: number; long?: number } = {}) {
  blob(p, x, y, 6 * s, 5 * s, BONE);
  if (opts.long) poly(p, [[x + 2 * s, y - 2 * s], [x + (8 + opts.long) * s, y + 1 * s], [x + 2 * s, y + 2 * s]], BONE[1]!); // a long beak or snout
  if (opts.horns) for (const d of [-1, 1]) { // bull horns: out from the sides of the skull, then curling up
    const h = opts.horns, bx = x + d * 4.5 * s, by = y - 2 * s;
    for (let k = 0; k <= 10; k++) { const t = k / 10, hx = bx + d * t * (3 + h) * s, hy = by - Math.pow(t, 2) * (4 + h * 1.5) * s, w = Math.max(1, Math.round((1 - t) * 2.2 * s)); for (let a = 0; a < w; a++) px(p, hx, hy + a, t > 0.75 ? BONE[2]! : BONE[1]!); }
  }
  for (const ex of [-1.5, 2.5]) { px(p, x + ex * s, y - 1 * s, "#000"); px(p, x + ex * s + 1, y - 1 * s, "#000"); px(p, x + ex * s, y - 1 * s + 1, "#000"); px(p, x + ex * s + 1, y - 1 * s + 1, "#000"); }
  const jaw = opts.jaw ?? 0, my = y + 2.5 * s;
  for (let i = -3; i <= 3; i++) px(p, x + i * s * 0.9, my, "#000");
  for (let i = -3; i <= 3; i += 2) px(p, x + i * s * 0.9, my - 1, BONE[2]!);
  if (jaw > 0) { for (let k = 1; k <= jaw; k++) for (let i = -3; i <= 3; i++) px(p, x + i * s * 0.9, my + k, k === jaw ? BONE[1]! : RED); }
}

// ---------- the Hollows ----------
function paintHollow(look: HollowLook, anim: HollowAnim, f: number): Pix {
  const n = FRAMES[look][anim] ?? 1, ph = (f / n) * Math.PI * 2;
  switch (look) {
    case "small": { // crouched, bony white back, black limbs, a big skull (reference: Small Hollow)
      const p = make(34, 30, 16, 29), bob = anim === "idle" ? Math.round(Math.sin(ph)) : 0, lunge = anim === "attack" ? [0, 3, 7, 3][f] ?? 0 : 0;
      const step = anim === "move" ? Math.sin(ph) * 3 : 0;
      for (const [lx, phase] of [[-7, 0], [-3, Math.PI], [4, Math.PI * 0.5], [8, Math.PI * 1.5]] as const) { const k = anim === "move" ? Math.sin(ph + phase) * 3 : 0; line(p, 16 + lx + lunge, 20 + bob, 16 + lx + k + lunge, 28, 2, BLACK[1]!); }
      blob(p, 14 + lunge, 18 + bob, 10, 6, BLACK);
      for (let i = 0; i < 4; i++) blob(p, 9 + i * 3.5 + lunge, 14 + bob + Math.abs(i - 1.5), 2.5, 2, BONE); // spine plates
      mask(p, 25 + lunge, 14 + bob - step * 0.2, 1.3, { jaw: anim === "attack" ? [0, 2, 3, 1][f] ?? 0 : 0 });
      outline(p); return p;
    }
    case "modified": { // lanky and skeletal, long arms ending in claws (reference: Modified Hollow)
      const p = make(40, 34, 18, 33), bob = anim === "idle" ? Math.round(Math.sin(ph)) : 0;
      const reach = anim === "attack" ? [6, 12, 8, 2][f] ?? 0 : anim === "windup" ? -4 : 0;
      for (const [lx, phase] of [[-6, 0], [2, Math.PI]] as const) { const k = anim === "move" ? Math.sin(ph + phase) * 4 : 0; line(p, 18 + lx, 22 + bob, 18 + lx + k, 26 + bob, 2, BONE[1]!); line(p, 18 + lx + k, 26 + bob, 18 + lx + k * 0.5, 32, 2, BONE[0]!); }
      blob(p, 17, 19 + bob, 8, 5, BLACK);
      for (let i = 0; i < 5; i++) px(p, 12 + i * 2.5, 16 + bob, BONE[2]!); // ribs
      const sx = 23, sy = 18 + bob, hx = sx + 8 + reach, hy = sy + 6 - (anim === "windup" ? 6 : 0);
      line(p, sx, sy, hx, hy, 2, BONE[1]!);
      for (const k of [-1, 0, 1]) line(p, hx, hy, hx + 4, hy + k * 2 + 2, 1, BONE[2]!); // claws
      mask(p, 26, 13 + bob, 1, { horns: 0, jaw: anim === "attack" ? 2 : 0 });
      outline(p); return p;
    }
    case "swordsman": { // upright, a black body under bone armour, holding a long bone sword
      const p = make(56, 46, 24, 45), bob = anim === "idle" ? Math.round(Math.sin(ph)) : 0;
      for (const [lx, phase] of [[-3, 0], [3, Math.PI]] as const) { const k = anim === "move" ? Math.sin(ph + phase) * 4 : 0; line(p, 24 + lx, 32 + bob, 24 + lx + k, 44, 3, BLACK[1]!); }
      poly(p, [[18, 20 + bob], [30, 20 + bob], [28, 33 + bob], [20, 33 + bob]], BLACK[2]!);
      blob(p, 24, 22 + bob, 6, 3, BONE); // chest plate
      mask(p, 25, 12 + bob, 1.15, { horns: 1 });
      // the sword: raised behind in the wind-up, swept forward in the slash
      const a = anim === "windup" ? -2.3 + f * -0.3 : anim === "attack" ? [-1.2, 0.2, 0.9][f] ?? 0 : -0.6 + Math.sin(ph) * 0.05;
      const hx = 29, hy = 25 + bob, len = 22, tx = hx + Math.cos(a) * len, ty = hy + Math.sin(a) * len;
      line(p, hx, hy, tx, ty, 2, BONE[2]!); line(p, hx + Math.cos(a) * 3, hy + Math.sin(a) * 3 + 1, tx, ty + 1, 1, BONE[0]!);
      line(p, hx - Math.sin(a) * 3, hy + Math.cos(a) * 3, hx + Math.sin(a) * 3, hy - Math.cos(a) * 3, 1, "#7a1a2a"); // guard
      line(p, 24, 23 + bob, hx, hy, 2, BLACK[2]!); // arm
      outline(p); return p;
    }
    case "fishbone": { // a hulking purple brute with horns, a huge toothy jaw and a bone club (reference: Fishbone D)
      const P = ["#3a2f5e", "#574a8a", "#7a6cb0"], p = make(70, 56, 32, 55), bob = anim === "idle" ? Math.round(Math.sin(ph)) : 0;
      for (const [lx, phase] of [[-9, 0], [7, Math.PI]] as const) { const k = anim === "move" ? Math.sin(ph + phase) * 4 : 0; blob(p, 32 + lx + k, 48, 5, 7, P); }
      blob(p, 31, 34 + bob, 16, 13, P);
      blob(p, 27, 30 + bob, 9, 6, BONE); // bone chest
      const club = anim === "windup" ? -2.2 - f * 0.3 : anim === "attack" ? [-1, 0.6, 1.2][f] ?? 0 : 0.5;
      const sx = 40, sy = 30 + bob, ex = sx + Math.cos(club) * 12, ey = sy + Math.sin(club) * 12;
      line(p, sx, sy, ex, ey, 4, P[1]!);
      const cx2 = ex + Math.cos(club) * 12, cy2 = ey + Math.sin(club) * 12;
      line(p, ex, ey, cx2, cy2, 3, BONE[1]!); blob(p, cx2, cy2, 4, 4, BONE); // the club
      blob(p, 19, 34 + bob, 4, 6, P); // other arm
      mask(p, 35, 19 + bob, 2, { horns: 2, jaw: anim === "attack" ? 4 : 2 });
      outline(p); return p;
    }
    case "pequeno": { // Menos Pequeño: a thin dark robe, a long white mask, a Cero at the mouth
      const p = make(30, 52, 14, 51), sway = Math.sin(ph) * 1.5;
      poly(p, [[10, 14], [18, 14], [22 + sway, 46], [14, 50], [6 + sway, 46]], "#1a1622");
      for (let i = 0; i < 4; i++) line(p, 11 + i * 2 + sway * 0.4, 20, 9 + i * 3 + sway, 47, 1, "#2e2840"); // folds
      for (let i = 0; i < 5; i++) px(p, 8 + i * 3 + sway, 49 + (i % 2), "#1a1622"); // ragged hem
      blob(p, 14, 9, 4, 6, BONE); poly(p, [[16, 7], [24, 10], [16, 12]], BONE[1]!); // long mask and nose
      px(p, 13, 7, "#000"); px(p, 15, 7, "#000");
      if (anim === "cero") { const r = [1, 2, 3, 4, 2][f] ?? 1; blob(p, 20, 12, r, r, ["#a01040", "#ff3b6b", "#ffd0dc"]); }
      outline(p); return p;
    }
    case "bat": { // Flying Hollow: a skull with leathery bat wings
      const p = make(46, 30, 23, 22), flap = Math.sin(ph);
      for (const d of [-1, 1]) {
        const tipY = 8 - flap * 8;
        poly(p, [[23 + d * 4, 14], [23 + d * 21, tipY], [23 + d * 17, 18 - flap * 2], [23 + d * 12, 15], [23 + d * 8, 19]], "#2a2436");
        line(p, 23 + d * 4, 14, 23 + d * 21, tipY, 1, "#4a405e"); line(p, 23 + d * 12, 15, 23 + d * 17, tipY + 2, 1, "#4a405e");
      }
      blob(p, 23, 17, 4, 5, BLACK);
      mask(p, 24, 13, 0.9, { jaw: anim === "attack" ? 2 : 0 });
      outline(p); return p;
    }
    case "winged": { // Winged Hollow: an insect body with four thin, spiky white wings that slash
      const p = make(48, 40, 24, 30), flut = Math.sin(ph * 2);
      for (const d of [-1, 1]) for (const k of [0, 1]) {
        const a = -0.9 + k * 0.8 + flut * 0.25 * d, len = 16 - k * 3;
        poly(p, [[24, 18], [24 + d * Math.cos(a) * len, 18 + Math.sin(a) * len], [24 + d * Math.cos(a + 0.25) * len * 0.6, 18 + Math.sin(a + 0.25) * len * 0.6]], k ? "#c8c8d4" : "#ececf2");
      }
      blob(p, 24, 22, 3, 8, BLACK);
      if (anim === "attack") { const s = [0, 1, 2, 1][f] ?? 0; for (let i = 0; i < 5 + s * 2; i++) px(p, 30 + i, 14 + i * 1.2, BONE[2]!); } // a scything foreleg
      mask(p, 25, 12, 0.85, { horns: 1 });
      outline(p); return p;
    }
    case "adjuchas": { // big and heavy, grey-violet, a hole through its chest, horned skull (reference: Adjuchas)
      const P = ["#4a4766", "#6d6a92", "#9592bd"], p = make(64, 60, 30, 59), bob = anim === "idle" ? Math.round(Math.sin(ph)) : 0;
      for (const [lx, phase] of [[-8, 0], [8, Math.PI]] as const) { const k = anim === "move" ? Math.sin(ph + phase) * 4 : 0; blob(p, 30 + lx + k, 51, 5, 8, P); }
      blob(p, 30, 34 + bob, 15, 15, P);
      blob(p, 30, 35 + bob, 4, 5, ["#000000", "#000000", "#000000"]); // the hole
      for (const d of [-1, 1]) { const smash = anim === "attack" ? [0, 6, 10, 4][f] ?? 0 : anim === "windup" ? -6 : 0; blob(p, 30 + d * 15, 38 + bob - (d > 0 ? smash * 0.5 : 0), 5, 9, P); }
      mask(p, 31, 16 + bob, 1.5, { horns: 3, jaw: anim === "attack" ? 2 : 0 });
      outline(p); return p;
    }
    case "ayon": { // a huge white beast with a crimson mane and bull horns (reference: Ayon)
      const P = ["#b0aab0", "#e6e0e6", "#ffffff"], R = ["#5e1420", "#8a1f2e", "#b33040"], p = make(70, 60, 34, 59), bob = anim === "idle" ? Math.round(Math.sin(ph)) : 0;
      for (const [lx, phase] of [[-10, 0], [10, Math.PI]] as const) { const k = anim === "move" ? Math.sin(ph + phase) * 4 : 0; blob(p, 34 + lx + k, 52, 6, 7, P); }
      blob(p, 33, 37 + bob, 18, 13, P);
      blob(p, 30, 28 + bob, 14, 7, R); // the mane
      const slam = anim === "attack" ? [0, 8, 4][f] ?? 0 : anim === "windup" ? -8 : 0;
      blob(p, 50, 40 + bob - slam * 0.4, 6, 9, P);
      mask(p, 40, 22 + bob, 1.7, { horns: 3, jaw: anim === "attack" ? 3 : 1 });
      outline(p); return p;
    }
    case "rift": { // a Garganta: a black disc with a ragged purple ring, opening wider
      const p = make(40, 40, 20, 38), o = anim === "move" ? 0.5 + (f / 5) * 0.5 : 1, r = 14 * o;
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
        const d = Math.hypot(x - 20, y - 20), ring = r + Math.sin(Math.atan2(y - 20, x - 20) * 7 + ph) * 1.5;
        if (d < ring - 2) px(p, x, y, d < ring * 0.5 ? "#000000" : "#0a0414"); else if (d < ring) px(p, x, y, "#7a3cc8"); else if (d < ring + 1.5) px(p, x, y, "#c69bff");
      }
      return p;
    }
    default: return paintMenos(anim, f);
  }
}

/** The Menos Grande, as tall as a tower: a long black-violet robe in flowing folds, bone spikes at the shoulders,
 *  a hole in its middle, a small beaked white mask on top and clawed feet under the hem. */
function paintMenos(anim: HollowAnim, f: number): Pix {
  const W = 150, H = 450, p = make(W, H + 40, W / 2, H + 2), cx = W / 2;
  const n = FRAMES.grande[anim] ?? 1, ph = (f / n) * Math.PI * 2;
  const DARK = "#1c1530", MID = "#2c2246", LIGHT = "#4a3a6e", RIM = "#6b5a94";
  const sway = anim === "idle" ? Math.sin(ph) * 4 : anim === "move" ? Math.sin(ph) * 6 : 0;
  const dissolve = anim === "death" ? f / 4 : 0;
  const top = 40, maskY = 30;
  // the robe: narrow cowl widening to a ragged hem, swaying more the lower it goes
  for (let y = top; y < H; y++) {
    const u = (y - top) / (H - top), half = 10 + Math.pow(u, 0.85) * (W / 2 - 12), off = sway * u * u;
    for (let x = Math.floor(cx - half + off); x <= cx + half + off; x++) {
      const v = (x - (cx - half + off)) / (2 * half);
      const fold = Math.sin(v * 22 + u * 3 + (anim === "move" ? ph * 0.5 : 0)) + Math.sin(v * 9 - u * 7) * 0.6;
      let col = fold > 0.9 ? LIGHT : fold > -0.2 ? MID : DARK;
      if (v < 0.06 || v > 0.94) col = DARK;
      if (dissolve && ((x * 7919 + y * 104729) % 97) / 97 < dissolve) continue;
      px(p, x, y, col);
    }
  }
  // the ragged hem: long tattered strips
  for (let x = 8; x < W - 8; x += 3) { const len = 6 + ((x * 37) % 13) + Math.round(Math.sin(ph + x * 0.2) * 2); for (let k = 0; k < len; k++) px(p, x + Math.round(sway * 0.8), H - 2 + k * 0.5, k % 3 ? MID : DARK); }
  // the hole, a little above its middle
  for (let y = -26; y <= 26; y++) for (let x = -14; x <= 14; x++) { const d = (x / 14) ** 2 + (y / 26) ** 2; if (d <= 1) px(p, cx + x + sway * 0.25, 230 + y, d > 0.72 ? LIGHT : "#000000"); }
  // bone spikes jutting from the shoulders
  for (const [sx, sy, dx, dy] of [[-1, 120, -1, -0.6], [-1, 160, -1, -0.3], [1, 110, 1, -0.7], [1, 150, 1, -0.4]] as const) {
    const bx = cx + sx * (10 + (sy - top) * 0.2), by = sy;
    for (let k = 0; k < 26; k++) { const w = Math.max(1, 4 - Math.floor(k / 7)); for (let a = 0; a < w; a++) px(p, bx + dx * k, by + dy * k + a, k > 20 ? "#ffffff" : "#d9d9e0"); }
  }
  // the cowl and the mask with its long beak (facing right)
  for (let y = top - 14; y < top + 10; y++) { const half = 11 - Math.abs(y - top) * 0.25; for (let x = Math.floor(cx - half); x <= cx + half; x++) px(p, x, y, DARK); }
  for (let y = 0; y < 28; y++) for (let x = -9; x <= 9; x++) { const d = (x / 9) ** 2 + ((y - 14) / 14) ** 2; if (d <= 1) px(p, cx + x, maskY - 14 + y, d > 0.7 ? "#b9b9c4" : "#f2f2f6"); }
  for (let k = 0; k < 26; k++) for (let a = 0; a < Math.max(1, 5 - k / 5); a++) px(p, cx + 6 + k, maskY - 2 + a + k * 0.15, k > 22 ? "#ffffff" : "#e4e4ea"); // the beak
  for (const ex of [-5, 2]) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) px(p, cx + ex + a, maskY - 6 + b, "#000000");
  for (let i = -4; i <= 4; i += 2) px(p, cx + i, maskY + 9, "#000000");
  // a Cero gathering at its mouth, growing over the frames
  if (anim === "cero") { const r = [2, 4, 6, 8, 9, 7][f] ?? 2; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d <= r) px(p, cx + 30 + x, maskY + 2 + y, d < r * 0.4 ? "#ffffff" : d < r * 0.75 ? "#d6b4ff" : "#9b4dff"); } }
  // clawed feet under the hem: stepping when it walks, one raised and slammed down when it stomps
  const lift = anim === "stomp" ? [0, 8, 18, 22, 0, 0][f] ?? 0 : 0;
  for (const [d, phase] of [[-1, 0], [1, Math.PI]] as const) {
    const step = anim === "move" ? Math.max(0, Math.sin(ph + phase)) * 8 : 0, fy = H + 14 - (d > 0 ? lift : 0) - step, fx = cx + d * 26 + (anim === "move" ? Math.cos(ph + phase) * 5 : 0);
    for (let t = -1; t <= 1; t++) for (let k = 0; k < 10; k++) px(p, fx + t * 5 + (k > 6 ? t : 0), fy - 6 + k, k > 7 ? "#ffffff" : "#dcdce4");
  }
  if (anim === "stomp" && f >= 3) for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + (k - 7) * 0.2, len = 10 + ((k * 7) % 9) + (f - 3) * 6; for (let s = 0; s < len; s++) px(p, cx + 26 + Math.cos(a) * s * 1.6, H + 20 + Math.sin(a) * s, s > len - 4 ? "#e8d8ff" : "#9b4dff"); }
  outline(p, "#0a0612");
  // a thin violet rim so the black robe reads against a night sky
  for (let y = 1; y < p.h - 1; y++) for (let x = 1; x < p.w - 1; x++) if (on(p, x, y) && !on(p, x - 1, y) && y > top) px(p, x + 1, y, RIM);
  if (dissolve) for (let i = 0; i < 300 * dissolve; i++) clear(p, (i * 7919) % W, (i * 104729) % H);
  return p;
}

/** One frame of one Hollow, painted (cached by the caller). */
export function hollowFrame(look: HollowLook, anim: HollowAnim, f: number): Pix {
  const has = FRAMES[look][anim] ? anim : "idle", n = FRAMES[look][has] ?? 1;
  return paintHollow(look, has, ((f % n) + n) % n);
}
