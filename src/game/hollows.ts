// Pixel art for the Hollows, after the "Bleach – Hollow Collection" and Menos Grande reference sheets:
// each Hollow has its own body, mask, proportions and weapon, and its own frames for idle, moving,
// attacking and (for the Menos Grande) charging and firing a Cero, stomping and dying.
// Frames are painted once into pixel buffers (1 pixel = 1 world pixel, dark outline, 3–5 shades) and cached
// as images by the engine. Nothing here touches the canvas.
import type { Pix } from "./trees";

export type HollowLook = "small" | "modified" | "swordsman" | "fishbone" | "pequeno" | "bat" | "winged" | "adjuchas" | "ayon" | "rift" | "grande";
export type HollowAnim = "idle" | "move" | "windup" | "attack" | "cero" | "stomp" | "death" | "hurt";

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
  grande: { idle: 8, move: 8, cero: 6, stomp: 6, death: 5, hurt: 4 },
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

/** The Menos Grande, after the owner's "Gillian Menos Grande (Terraria Style)" sheet: a towering hooded robe,
 *  narrow at the hood and broad below, its sides torn into hanging shreds, near-black with violet streaks that
 *  fan out and down from the throat, a ringed hole in its middle, two bone spikes at each shoulder, a white
 *  egg-shaped mask with a long beak peering out of the hood, and white claws under a ragged hem. */
function paintMenos(anim: HollowAnim, f: number): Pix {
  const W = 190, H = 450, p = make(W, H + 40, W / 2, H + 2), cx = W / 2;
  const n = FRAMES.grande[anim] ?? 1, ph = (f / n) * Math.PI * 2;
  const BLACK = "#120d1c", DARK = "#1f1732", MID = "#3a2d58", LIGHT = "#54447a", HI = "#6e5e9a";
  const sway = anim === "idle" ? Math.sin(ph) * 4 : anim === "move" ? Math.sin(ph) * 6 : anim === "stomp" ? [0, -2, -4, -5, 2, 1][f] ?? 0 : 0;
  const lean = anim === "move" ? Math.sin(ph) * 2 : 0;
  const dissolve = anim === "death" ? f / 4 : 0;
  const hurt = anim === "hurt" ? f : -1;
  const top = 46; // the top of the shoulders; the hood and mask sit above
  const half = (u: number) => 20 + 46 * Math.min(1, Math.pow(u / 0.42, 0.8)) + (u > 0.42 ? 4 * Math.sin((u - 0.42) * 3) : 0) - (u > 0.9 ? (u - 0.9) * 30 : 0);
  const hash = (a: number, b: number) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 1000 / 1000;
  // smooth value noise, so streaks and tears are irregular like brush strokes rather than a pattern
  const vn = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a0 = hash(xi, yi), a1 = hash(xi + 1, yi), b0 = hash(xi, yi + 1), b1 = hash(xi + 1, yi + 1); return (a0 + (a1 - a0) * sx) * (1 - sy) + (b0 + (b1 - b0) * sx) * sy; };
  // ---- the robe
  // torn fins along both sides at uneven heights, each narrowing to a point that hangs outward: [side, row, length, reach]
  const shreds: [number, number, number, number][] = [];
  for (const sd of [-1, 1]) for (let y = top + 36 + hash(sd, 9) * 24; y < H - 24; y += 20 + hash(Math.floor(y), sd) * 30) shreds.push([sd, Math.floor(y), 16 + hash(Math.floor(y), sd + 5) * 26, 5 + hash(Math.floor(y), sd + 7) * 16]);
  const rowL: number[] = [], rowR: number[] = [];
  for (let y = top; y < H; y++) {
    const u = (y - top) / (H - top), off = sway * u * u + lean * u;
    const hwL = half(u) + (vn(y / 50, 1) - 0.5) * 8, hwR = half(u) + (vn(y / 50, 4) - 0.5) * 8;
    let l = cx - hwL + off, r = cx + hwR + off;
    for (const [sd, y0, len, reach] of shreds) if (y >= y0 && y < y0 + len) { const k = (y - y0) / len, w = reach * Math.pow(k, 1.3), fl = anim === "idle" || anim === "move" ? Math.sin(ph + y0) * 2 * k : 0; if (sd < 0) l = Math.min(l, cx - hwL + off - w - fl); else r = Math.max(r, cx + hwR + off + w + fl); }
    rowL[y] = l; rowR[y] = r;
    for (let x = Math.floor(l); x <= r; x++) {
      if (dissolve && hash(x, y) < dissolve * 0.9) continue;
      const edge = Math.min(x - l, r - x);
      px(p, x, y, edge < 3 || vn(x / 11, y / 23) < 0.3 ? BLACK : DARK);
    }
  }
  // the folds: long pointed strokes in lighter violet, fanning out and down from the throat and bending round the hole
  const holeY = top + Math.round((H - top) * 0.42);
  for (let i = 0; i < 46; i++) {
    const u0 = hash(i, 21) * 0.92, y0 = top + 6 + u0 * (H - top - 30), hw0 = half(u0);
    let x = cx + (hash(i, 22) * 2 - 1) * hw0 * 0.85, y = y0;
    const side = x < cx ? -1 : 1, len = 50 + hash(i, 23) * 110, wid = 3.5 + hash(i, 24) * 5, spread = 0.12 + hash(i, 25) * 0.35;
    const lightest = hash(i, 26) > 0.6;
    for (let k = 0; k < len; k++) {
      const t = k / len, w = Math.max(0.6, wid * Math.sin(Math.PI * Math.min(1, t * 1.15)));
      // round the hole: strokes near it are pushed out sideways
      const dh = (y - holeY) / 46, near = Math.abs(dh) < 1 && Math.abs(x - cx) < 34 ? (1 - Math.abs(dh)) * 0.9 : 0;
      x += side * (spread + near); y += 1;
      if (y >= H || x < (rowL[Math.round(y)] ?? cx) + 3 || x > (rowR[Math.round(y)] ?? cx) - 3) break;
      const yy = Math.round(y), xo = sway * ((yy - top) / (H - top)) ** 2;
      for (let a = -w; a <= w; a++) {
        if (dissolve && hash(Math.round(x + a), yy) < dissolve * 0.9) continue;
        px(p, x + a + xo, yy, Math.abs(a) < w * 0.35 && lightest ? HI : Math.abs(a) < w * 0.7 ? LIGHT : MID);
      }
    }
  }
  // the hole, with a pale ring and a darker collar of robe around it
  const hy = top + Math.round((H - top) * 0.42), hxo = Math.round(sway * 0.2 + lean * 0.4);
  for (let y = -40; y <= 40; y++) for (let x = -30; x <= 30; x++) {
    const d = (x / 20) ** 2 + (y / 30) ** 2;
    if (d <= 1) px(p, cx + x + hxo, hy + y, d > 0.66 ? (d > 0.82 ? HI : LIGHT) : "#05030a");
    else if (d <= 1.9 && hash(x, y) > 0.3) px(p, cx + x + hxo, hy + y, d < 1.3 ? BLACK : DARK);
  }
  // the ragged hem: pointed tatters hanging below the robe, longer at the sides
  for (let x = -66; x <= 66; x += 7 + Math.floor(hash(x, 8) * 5)) {
    const len = 12 + hash(x, 7) * 18 + Math.abs(x) * 0.12 + (anim === "move" ? Math.sin(ph + x * 0.1) * 3 : 0), w0 = 4 + hash(x, 6) * 4;
    for (let k = 0; k < len; k++) { const w = Math.max(1, Math.round(w0 * (1 - k / len))); for (let a = 0; a < w; a++) px(p, cx + x + a + Math.round(sway * 0.9 + (k * x) / 160), H - 3 + k, a === 0 ? BLACK : k < len * 0.5 && hash(x, k) > 0.6 ? MID : DARK); }
  }
  // two bone spikes from each shoulder, pointing up and out
  for (const [sd, sy, len] of [[-1, top + 34, 34], [-1, top + 70, 26], [1, top + 26, 30], [1, top + 60, 28]] as const) {
    const u = (sy - top) / (H - top), bx = cx + sd * (half(u) - 4) + sway * u * u, ang = sd < 0 ? Math.PI + 0.42 : -0.42;
    for (let k = 0; k < len; k++) { const w = Math.max(1, 5 - Math.floor((k / len) * 5)); for (let a = 0; a < w; a++) px(p, bx + Math.cos(ang) * k, sy + Math.sin(ang) * k + a - w / 2, k > len - 6 ? "#ffffff" : a === w - 1 ? "#a9a9b6" : "#e4e4ec"); }
  }
  // the hood: a pointed cowl, its tip leaning back, the mask filling its opening
  const hx = cx + Math.round(sway * 0.05);
  for (let y = 0; y < 62; y++) {
    const u = y / 62, hw2 = 4 + 18 * Math.sin(Math.min(1, u * 1.25) * Math.PI / 2), tipBack = (1 - u) * -8;
    for (let x = Math.floor(hx - hw2 + tipBack); x <= hx + hw2 * 0.85 + tipBack * 0.5; x++) px(p, x, y, x < hx - hw2 + tipBack + 2 ? BLACK : u < 0.2 ? DARK : MID);
  }
  // the mask: a white egg in the hood opening, shaded on its back side, two dark holes, and the long beak
  const mx = hx + 6, my = 30;
  for (let y = -21; y <= 21; y++) for (let x = -13; x <= 13; x++) {
    const d = (x / 13) ** 2 + (y / 21) ** 2;
    if (d <= 1) px(p, mx + x, my + y, x < -6 || d > 0.8 ? "#b9b9c6" : x < -2 ? "#dedee6" : "#f6f6fa");
  }
  for (let a = 0; a < 5; a++) for (let b = 0; b < 7; b++) if (!((a === 0 || a === 4) && (b === 0 || b === 6))) px(p, mx - 7 + a, my - 8 + b, "#05030a"); // the eye
  for (let a = 0; a < 4; a++) for (let b = 0; b < 11; b++) if (!((b === 0 || b === 10) && (a === 0 || a === 3))) px(p, mx - 4 + a, my + 3 + b, "#05030a"); // the long hole below it
  const beakY = my - 6;
  for (let k = 0; k < 38; k++) { const w = Math.max(1, 7 - Math.floor(k / 6)); for (let a = 0; a < w; a++) px(p, mx + 10 + k, beakY + a + Math.floor(k / 9), a === w - 1 ? "#a9a9b6" : k > 28 ? "#ffffff" : "#eeeef4"); }
  // a Cero gathering at the beak, growing over the frames, then firing
  if (anim === "cero") {
    const r = [0, 3, 6, 9, 10, 8][f] ?? 0, ox = mx + 48, oy = beakY + 6;
    for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 2; x <= r + 2; x++) { const d = Math.hypot(x, y); if (d <= r) px(p, ox + x, oy + y, d < r * 0.35 ? "#ffffff" : d < r * 0.7 ? "#e2c4ff" : "#a45cff"); else if (d <= r + 2 && hash(x, y) > 0.5 && r) px(p, ox + x, oy + y, "#6b2fd0"); }
    if (f === 5) for (let x = 0; x < 50; x++) for (let y = -5; y <= 5; y++) if (Math.abs(y) < 5 - x / 25) px(p, ox + x, oy + y, Math.abs(y) < 2 ? "#ffffff" : "#c08cff");
  }
  // clawed feet under the hem: stepping when it walks, one raised and slammed down when it stomps
  const lift = anim === "stomp" ? [0, 8, 18, 22, 0, 0][f] ?? 0 : 0;
  for (const [d, phase] of [[-1, 0], [1, Math.PI]] as const) {
    const step = anim === "move" ? Math.max(0, Math.sin(ph + phase)) * 8 : 0, fy = H + 18 - (d > 0 ? lift : 0) - step, fx = cx + d * 30 + (anim === "move" ? Math.cos(ph + phase) * 6 : 0) + sway;
    for (let t = -1; t <= 1; t++) for (let k = 0; k < 13; k++) { const x = fx + t * 7 + (k > 6 ? t * 3 + 2 : 0) + (k > 10 ? 1 : 0); px(p, x, fy - 10 + k, k > 10 ? "#ffffff" : "#d0d0da"); px(p, x + 1, fy - 10 + k, k > 10 ? "#c0c0cc" : "#ececf4"); if (k < 9) px(p, x + 2, fy - 10 + k, "#bdbdc8"); }
  }
  if (anim === "stomp" && f >= 3) for (let k = 0; k < 18; k++) { const a = -Math.PI / 2 + (k - 9) * 0.17, len = 12 + ((k * 7) % 11) + (f - 3) * 8; for (let s = 0; s < len; s++) px(p, cx + 30 + Math.cos(a) * s * 1.8, H + 24 + Math.sin(a) * s, s > len - 4 ? "#f0e0ff" : s > len / 2 ? "#c08cff" : "#8a3cf0"); }
  // hurt: red cuts opening across the robe, one more each frame (as on the sheet)
  if (hurt > 0) for (let i = 0; i < Math.min(3, hurt); i++) { const y0 = 170 + i * 70; for (let k = 0; k < 70; k++) { const x = cx - 34 + k, y = y0 + 26 - k * 0.6; if (on(p, x, y)) { px(p, x, y - 1, "#ff8a9a"); px(p, x, y, "#ff2a46"); px(p, x, y + 1, "#ff2a46"); px(p, x, y + 2, "#a0102a"); } } }
  outline(p, "#06030c");
  // a thin violet rim on the lit side, so the dark robe reads against a night sky
  for (let y = 1; y < p.h - 1; y++) for (let x = 1; x < p.w - 1; x++) if (on(p, x, y) && !on(p, x - 1, y) && y > top - 10 && hash(x, y) > 0.35) px(p, x + 1, y, "#5c4c86");
  if (dissolve) for (let i = 0; i < 500 * dissolve; i++) { const x = (i * 7919) % W, y = (i * 104729) % H; if (on(p, x, y)) px(p, x, y, i % 3 ? "#e8d8ff" : "#ffffff"); }
  return p;
}

/** One frame of one Hollow, painted (cached by the caller). */
export function hollowFrame(look: HollowLook, anim: HollowAnim, f: number): Pix {
  const has = FRAMES[look][anim] ? anim : "idle", n = FRAMES[look][has] ?? 1;
  return paintHollow(look, has, ((f % n) + n) % n);
}

/** The raster kit, shared with the boss painters (bosses.ts). */
export { make, px, on, clear, blob, poly, line, outline };
