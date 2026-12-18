// Pixel art for the named bosses, after the owner's reference sheets:
//  - Kyoru (Arrancar): white messy hair, a skull fragment on his head, an open white coat over a bare chest,
//    black sash and wrist bands, dark trousers, a katana; idle, walk, run, dash, combo, cero, hurt and death.
//  - Grand Fischer, Hollow form: a huge shaggy beast of purple-grey fur with red streaks and a white grinning
//    skull mask; idle, move, charge, falling-Cero cast, and the mask coming off.
//  - Grand Fischer, Awakened: long black hair, a white fur mantle, a bare chest, dark robes and a red sash,
//    a long sword; idle, move, sword combo, falling-Cero cast, hurt, death.
// Frames are painted once into pixel buffers (1 pixel = 1 world pixel, dark outline) and cached by the engine.
import { blob, line, make, on, outline, poly, px } from "./hollows";
import type { Pix } from "./trees";

export type BossLook = "kyoru" | "fischer1" | "fischer2";
export type BossAnim = "idle" | "walk" | "run" | "dash" | "combo" | "cero" | "hurt" | "death" | "move" | "charge" | "cast" | "maskoff";
export const BOSS_FRAMES: Record<BossLook, Partial<Record<BossAnim, number>>> = {
  kyoru: { idle: 6, walk: 6, run: 6, dash: 6, combo: 6, cero: 8, hurt: 3, death: 5 },
  fischer1: { idle: 4, move: 6, charge: 6, cast: 6, hurt: 2, maskoff: 6 },
  fischer2: { idle: 4, move: 6, combo: 6, cast: 6, hurt: 3, death: 5 },
};

type P = [number, number];
interface Rig {
  up: P; // the whole upper body moves by this (lean, bob)
  hipB: P; hipF: P; kneeB: P; kneeF: P; footB: P; footF: P;
  shB: P; shF: P; elB: P; elF: P; hB: P; hF: P;
  head: P; flow: number; sword: number | null; tilt: number;
}
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
/** A knee or elbow between two joints, bent `bend` pixels to the side given by `dir`. */
const joint = (a: P, b: P, bend: number, dir: number): P => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [mx - (dy / l) * bend * dir, my + (dx / l) * bend * dir]; };

/** The skeleton of a tall humanoid (feet on y = 0, facing right) for one frame of one animation. */
function rig(anim: BossAnim, f: number, n: number, tall: number): Rig {
  const s = tall / 46, ph = (f / n) * Math.PI * 2;
  const S = (x: number, y: number): P => [x * s, y * s];
  let up: P = [0, 0], footB = S(-4, 0), footF = S(4, 0), hB = S(-8, -18), hF = S(8, -18), flow = 0, sword: number | null = 1.25, tilt = 0;
  let liftB = 0, liftF = 0, crouch = 0;
  switch (anim) {
    case "idle": up = [0, f === 2 || f === 3 ? 1 : 0]; hF = S(6, -18 + (f % 3 === 1 ? 1 : 0)); flow = 0.1 + 0.1 * Math.sin(ph); break;
    case "walk": case "move": { const k = Math.sin(ph); footF = S(4 + 6 * k, 0); footB = S(-4 - 6 * k, 0); liftF = Math.max(0, Math.cos(ph)) * 3 * s; liftB = Math.max(0, -Math.cos(ph)) * 3 * s; up = [0, Math.abs(Math.cos(ph)) > 0.8 ? -1 : 0]; hB = S(-6 + 3 * k, -18); hF = S(6 - 3 * k, -18); flow = 0.3; break; }
    case "run": { const k = Math.sin(ph); footF = S(5 + 10 * k, 0); footB = S(-5 - 10 * k, 0); liftF = Math.max(0, Math.cos(ph)) * 6 * s; liftB = Math.max(0, -Math.cos(ph)) * 6 * s; up = [3 * s, Math.abs(Math.cos(ph)) > 0.8 ? -2 : 0]; hB = S(-2 - 7 * k, -22); hF = S(10 + 6 * k, -24); flow = 0.8; tilt = 0.18; sword = 2.6; break; }
    case "dash": { const k = Math.sin(ph); footF = S(12 + k * 3, -1 - Math.max(0, k) * 2); footB = S(-14 - k * 3, -2 + Math.min(0, k) * 2); liftB = 2; up = [(6 + (f % 2)) * s, 3 - (f % 3 === 1 ? 1 : 0)]; hB = S(-12 - (f % 2), -24 + (f % 3)); hF = S(-8, -22 - (f % 2)); flow = 0.9 + (f % 3) * 0.05; tilt = 0.35; sword = 2.9 - (f % 2) * 0.08; break; }
    case "combo": { const A = [-2.4, -0.2, 0.1, -1.8, 0.8, 1.5][f] ?? 0; sword = A; const r = 11 * s; hF = [Math.cos(A) * r + 4 * s, Math.sin(A) * r - 30 * s]; footF = S(7 + (f > 0 ? 3 : 0), 0); footB = S(-6, 0); up = [f >= 1 && f <= 4 ? 2 * s : 0, f === 1 || f === 4 ? 1 : 0]; flow = f >= 1 ? 0.6 : 0.2; tilt = f === 1 || f === 4 ? 0.1 : 0; break; }
    case "cero": hF = S(14, -28); hB = S(-4, -20); footF = S(7, 0); footB = S(-7, 0); up = [f === 7 ? -2 : 0, 0]; flow = f === 7 ? 0.6 : 0.2 + f * 0.03; sword = 1.4; break;
    case "cast": hF = S(4, -46 - (f > 2 ? 2 : 0)); hB = S(-6, -44); footF = S(6, 0); footB = S(-6, 0); flow = 0.3; sword = -1.4; break;
    case "hurt": up = [-2 * s - f, f === 1 ? 1 : 0]; hF = S(8, -26 + f * 2); hB = S(-9, -26); tilt = -0.2; flow = 0.5; break;
    case "death": if (f === 0) { up = [-3, 0]; tilt = -0.25; hF = S(8, -22); } else { const low = f === 1 ? 12 : 20; crouch = low * s; up = [(2 + (f - 1) * 3) * s, crouch]; footF = S(8 + (f > 1 ? 4 : 0), 0); footB = S(-6, 0); hF = S(10 + (f > 1 ? 6 : 0), f > 1 ? -2 : -6); hB = S(-2, -8); tilt = f > 1 ? 0.9 : 0.3; sword = f > 1 ? 0 : 0.3; } flow = 0.2; break;
  }
  const hipB = add(S(-3, -21), [up[0] * 0.6, up[1]]), hipF = add(S(3, -21), [up[0] * 0.6, up[1]]);
  footB[1] -= liftB; footF[1] -= liftF;
  // crouching folds the knees forward
  const kneeB = crouch ? [hipB[0] + 3 * s, -2] as P : joint(hipB, footB, 2 * s, -1), kneeF = crouch ? [hipF[0] + 5 * s, -2] as P : joint(hipF, footF, 2 * s, -1);
  const shB = add(S(-6, -34), up), shF = add(S(6, -34), up), hBw = add(hB, up), hFw = anim === "combo" || anim === "cast" || anim === "cero" ? add(hF, [up[0], up[1]]) : add(hF, up);
  const elB = joint(shB, hBw, 1.5 * s, 1), elF = joint(shF, hFw, 1.5 * s, anim === "combo" || anim === "cero" ? -1 : 1);
  return { up, hipB, hipF, kneeB, kneeF, footB, footF, shB, shF, elB, elF, hB: hBw, hF: hFw, head: add(S(1, -40), [up[0] + tilt * 6, up[1]]), flow, sword, tilt };
}

/** A tapered lock of fur or hair from (x0, y0), curling as it goes; colours by distance from its middle and its tip. */
function furLock(p: Pix, o: (x: number, y: number) => P, x0: number, y0: number, dir: number, len: number, w0: number, dark: string, mid: string, light: string, curve = 0.4) {
  let x = x0, y = y0;
  for (let k = 0; k < len; k++) {
    const t = k / len, w = Math.max(1, w0 * (1 - t) ** 0.8), d = dir + curve * t * t; x += Math.cos(d); y += Math.sin(d);
    for (let q = -w; q <= w; q++) { const e = Math.abs(q) / w; px(p, ...o(x - Math.sin(d) * q, y + Math.cos(d) * q), e > 0.65 ? dark : t > 0.55 && e < 0.4 ? light : mid); }
  }
}
const hash = (a: number, b: number) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 1000 / 1000;

/** A katana from the hand at angle `a` (0 = straight ahead, facing right). */
function katana(p: Pix, x: number, y: number, a: number, len: number, guard = "#d9b44a") {
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let k = -4; k < 0; k++) px(p, x + ca * k, y + sa * k, k % 2 ? "#3a1a4a" : "#1a1020"); // the hilt
  px(p, x + 1 - sa, y + ca, guard); px(p, x + 1 + sa, y - ca, guard); px(p, x + 1, y, guard);
  for (let k = 1; k < len; k++) { px(p, x + ca * k, y + sa * k, k > len - 3 ? "#ffffff" : "#c9ccd8"); px(p, x + ca * k - sa, y + sa * k + ca, "#8f93a3"); }
}

// ------------------------------------------------------------------ Kyoru
function paintKyoru(anim: BossAnim, f: number): Pix {
  const n = BOSS_FRAMES.kyoru[anim] ?? 1, W = 120, H = 84, p = make(W, H, 60, 76), o = (x: number, y: number): P => [60 + x, 76 + y];
  const r = rig(anim, f, n, 56);
  const WH = "#f2f0f6", WG = "#c9c5d6", WD = "#9a94ae", SK = "#e9c9b3", SKD = "#c99f88", PANT = "#221b30", PANTL = "#3a2f52", BL = "#0e0b14", PUR = "#a45cff";
  const fading = anim === "death" && f >= 3;
  // the coat's back half, flowing behind
  const hemY = -3, back = -10 - r.flow * 16, lift = r.flow * 10;
  poly(p, [o(r.shB[0] - 1, r.shB[1]), o(r.shF[0], r.shF[1] + 1), o(r.hipB[0] + 1, r.hipB[1] + 2), o(r.hipB[0] - 2, hemY - lift * 0.3), o(back * 0.6 - 2, hemY - lift * 0.6), o(back - 2, hemY - lift)], WG);
  for (let k = 0; k < 7; k++) { const t = k / 6, x = back * (0.2 + t * 0.8), y = hemY - lift * (0.2 + t * 0.8); line(p, ...o(x, y), ...o(x - 1 - r.flow * 3, y + 3 + (k % 2) * 2 - r.flow * 2), 2, WD); } // torn hem
  // far leg, far arm
  const leg = (h: P, k: P, ft: P, c: string, cl: string) => { line(p, ...o(...h), ...o(...k), 6, c); line(p, ...o(...k), ...o(ft[0], ft[1] - 4), 5, c); line(p, ...o(h[0] + 1, h[1] + 1), ...o(k[0] + 1, k[1]), 1, cl); line(p, ...o(k[0], k[1] + 1), ...o(ft[0] + 1, ft[1] - 4), 1, cl); for (let a = -2; a <= 3; a++) { px(p, ...o(ft[0] + a, ft[1] - 1), a > 1 ? WG : WH); px(p, ...o(ft[0] + a - 0.5, ft[1] - 2), WH); px(p, ...o(ft[0] + a - 1, ft[1] - 3), a < 2 ? WG : WH); } };
  leg(r.hipB, r.kneeB, r.footB, "#171222", "#2a2140");
  const arm = (sh: P, el: P, h: P, sleeve: string) => { line(p, ...o(...sh), ...o(...el), 5, sleeve); line(p, ...o(...el), ...o(...h), 4, SK); line(p, ...o(el[0], el[1] + 1), ...o(h[0], h[1] + 1), 1, SKD); const wx = el[0] + (h[0] - el[0]) * 0.55, wy = el[1] + (h[1] - el[1]) * 0.55; line(p, ...o(wx, wy), ...o(el[0] + (h[0] - el[0]) * 0.85, el[1] + (h[1] - el[1]) * 0.85), 4, BL); blob(p, ...o(h[0], h[1]), 2.2, 2.2, [WG, WH, WH]); };
  arm(r.shB, r.elB, r.hB, WG);
  // the torso: a bare chest between the coat's lapels, the hole of an Arrancar at the sternum
  const t0 = o(r.shB[0], r.shB[1]), t1 = o(r.shF[0], r.shF[1]);
  poly(p, [t0, t1, o(r.hipF[0] + 1, r.hipF[1]), o(r.hipB[0] - 1, r.hipB[1])], SK);
  for (let y = r.shB[1] + 2; y < r.hipB[1] - 1; y += 3) { px(p, ...o(r.up[0] + 0.5, y), SKD); px(p, ...o(r.up[0] - 1.5, y + 1), SKD); } // abs
  px(p, ...o(r.up[0] - 0.5, r.shB[1] + 4), BL); px(p, ...o(r.up[0] + 0.5, r.shB[1] + 4), BL); px(p, ...o(r.up[0] - 0.5, r.shB[1] + 5), BL); px(p, ...o(r.up[0] + 0.5, r.shB[1] + 5), "#3a1a4a");
  // lapels
  line(p, ...o(r.shB[0], r.shB[1]), ...o(r.hipB[0] + 1, r.hipB[1]), 2, WH); line(p, ...o(r.shF[0], r.shF[1]), ...o(r.hipF[0] - 1, r.hipF[1]), 2, WH);
  line(p, ...o(r.shB[0] - 1, r.shB[1] + 1), ...o(r.hipB[0], r.hipB[1]), 1, WD);
  // the sash, black with a knot hanging
  line(p, ...o(r.hipB[0] - 1, r.hipB[1] - 1), ...o(r.hipF[0] + 1, r.hipF[1] - 1), 3, BL); line(p, ...o(r.hipB[0] - 1, r.hipB[1] + 1), ...o(r.hipB[0] - 3 - r.flow * 3, r.hipB[1] + 6), 2, BL);
  // near leg, the coat's front flap, near arm and sword
  leg(r.hipF, r.kneeF, r.footF, PANT, PANTL);
  poly(p, [o(r.shF[0] - 1, r.shF[1] + 1), o(r.shF[0] + 2, r.shF[1] + 2), o(r.hipF[0] + 6 - r.flow * 4, -9 - lift * 0.5), o(r.hipF[0] + 4 - r.flow * 6, -3 - lift * 0.7), o(r.hipF[0] + 2 - r.flow * 6, -6 - lift * 0.7), o(r.hipF[0] + 2, r.hipF[1])], WH);
  line(p, ...o(r.hipF[0] + 3 - r.flow * 4, -8 - lift * 0.5), ...o(r.hipF[0] - 1 - r.flow * 6, -4 - lift * 0.7), 1, WD);
  if (r.sword !== null && anim !== "cast") katana(p, ...o(r.hF[0], r.hF[1]), r.sword, 26);
  arm(r.shF, r.elF, r.hF, WH);
  // the head: pale face, one violet-grey eye, white hair in messy spikes swept back, a skull fragment on top
  const [hx, hy] = r.head;
  blob(p, ...o(hx, hy), 5, 6, [SKD, SK, SK]);
  px(p, ...o(hx + 3, hy - 1), "#3a2f52"); px(p, ...o(hx + 3, hy), "#6a5a8c"); px(p, ...o(hx + 2, hy), "#6a5a8c"); px(p, ...o(hx + 1, hy - 2), "#5a5068"); px(p, ...o(hx + 2, hy - 2), "#5a5068"); // eye and brow
  px(p, ...o(hx + 2, hy + 3), SKD);
  blob(p, ...o(hx - 1.5, hy - 4), 6.4, 4.4, [WG, WH, WH]);
  const fl = anim === "run" || anim === "dash" ? 3 : anim === "idle" ? Math.sin((f / n) * Math.PI * 2) : 1;
  for (const [ax, ay, dx, dy, len] of [[-4, -5, -1, -0.5, 9], [-5, -2, -1, 0.1, 10], [-4, 1, -1, 0.5, 8], [-1, -7, -0.6, -1, 6], [2, -7, 0.3, -1, 5], [4, -6, 1, -0.4, 4], [-6, 2, -0.7, 0.9, 7], [5, -4, 0.8, 0.6, 4]] as const) {
    for (let k = 0; k < len; k++) { const w = k < len - 2 ? 2 : 1; for (let a = 0; a < w; a++) px(p, ...o(hx + ax + dx * k - (dx < 0 ? fl * k * 0.15 : 0), hy + ay + dy * k + a), k > len - 2 ? WG : WH); }
  }
  for (const [x, y] of [[4, -4], [4, -3], [5, -4], [2, -3], [3, -2]] as const) px(p, ...o(hx + x, hy + y), WH); // bangs over the brow
  // the skull fragment: on the back of his head, a jaw of teeth and a single horn
  poly(p, [o(hx - 3, hy - 10), o(hx + 3, hy - 10), o(hx + 5, hy - 6), o(hx + 2, hy - 4), o(hx - 3, hy - 5)], "#f8f8fc");
  px(p, ...o(hx + 1, hy - 8), BL); px(p, ...o(hx + 2, hy - 8), BL); px(p, ...o(hx + 1, hy - 7), BL);
  for (let i = 0; i < 6; i++) px(p, ...o(hx - 2 + i, hy - 5 + (i % 2)), i % 2 ? WD : "#ffffff");
  for (let k = 0; k < 7; k++) { px(p, ...o(hx - 3 - k * 0.8, hy - 10 - k * 0.7), k > 4 ? "#ffffff" : "#e4e2ec"); px(p, ...o(hx - 3 - k * 0.8, hy - 9 - k * 0.7), "#c9c5d6"); }
  // a Cero gathering in his open hand
  if (anim === "cero") {
    const R = [1, 2, 3, 4, 5, 6, 7, 3][f] ?? 0, [cx, cy] = o(r.hF[0] + 4, r.hF[1]);
    for (let y = -R - 2; y <= R + 2; y++) for (let x = -R - 2; x <= R + 2; x++) { const d = Math.hypot(x, y); if (d <= R) px(p, cx + x, cy + y, d < R * 0.4 ? "#ffffff" : d < R * 0.75 ? "#e2c4ff" : PUR); else if (d <= R + 2 && hash(x + f, y) > 0.55) px(p, cx + x, cy + y, "#7a3ad8"); }
  }
  outline(p, "#07050c");
  if (anim === "hurt") for (let i = 0; i < p.w * p.h; i++) if ((p.data[i * 4 + 3] ?? 0) && hash(i, f) > 0.9) { p.data[i * 4] = 255; p.data[i * 4 + 1] = 230; p.data[i * 4 + 2] = 255; }
  if (fading) for (let i = 0; i < p.w * p.h; i++) if ((p.data[i * 4 + 3] ?? 0) && hash(i, 3) < (f - 2) * 0.4) { if (hash(i, 9) > 0.7) { p.data[i * 4] = 190; p.data[i * 4 + 1] = 120; p.data[i * 4 + 2] = 255; } else p.data[i * 4 + 3] = 0; }
  return p;
}

// ------------------------------------------------------------------ Grand Fischer, Hollow form
function paintFischer1(anim: BossAnim, f: number): Pix {
  const n = BOSS_FRAMES.fischer1[anim] ?? 1, W = 200, H = 116, p = make(W, H, 112, 108), o = (x: number, y: number): P => [112 + x, 108 + y];
  const ph = (f / n) * Math.PI * 2;
  const F0 = "#2e2440", F1 = "#54446e", F2 = "#7a669c", F3 = "#a592c6", GR = "#6e687c", RD = "#8a1a2a", RL = "#c0283e";
  let low = 0, stretch = 0, headUp = 0, step = 0;
  if (anim === "idle") low = f % 2;
  if (anim === "move") step = ph;
  if (anim === "charge") { low = f < 3 ? 2 + f * 2 : 2; stretch = f >= 3 ? (f - 2) * 5 : 0; step = f >= 3 ? f * 1.3 : 0; }
  if (anim === "cast") headUp = f < 4 ? f * 2 : 6;
  if (anim === "maskoff") { low = 2; headUp = 2; }
  // four thick legs with claws
  const legsAt: [number, number][] = [[-34, 0], [-18, Math.PI], [16, Math.PI * 0.5], [30, Math.PI * 1.5]];
  const drawLeg = (x: number, phs: number, near: boolean) => {
    const sw = anim === "move" || (anim === "charge" && f >= 3) ? Math.sin(step + phs) * 5 : 0, lift = anim === "move" ? Math.max(0, Math.cos(step + phs)) * 3 : 0;
    const top: P = [x - stretch * 0.4, -12 + low], foot: P = [x + sw + (anim === "charge" && f >= 3 ? (x > 0 ? 6 : -6) : 0), -lift];
    line(p, ...o(...top), ...o(foot[0], foot[1] - 4), near ? 9 : 8, near ? F1 : F0);
    line(p, ...o(top[0] - 2, top[1]), ...o(foot[0] - 2, foot[1] - 5), 2, near ? F2 : F1);
    for (let c = 0; c < 4; c++) line(p, ...o(foot[0] - 3 + c * 3, foot[1] - 3), ...o(foot[0] - 1 + c * 3, foot[1]), 2, "#e8e4ee");
  };
  for (const [x, phs] of legsAt) if (phs === Math.PI || phs === Math.PI * 1.5) drawLeg(x, phs, false);
  // the body: a mane of big flame-shaped locks, rising high behind the mask and sweeping back, hanging to the ground
  const bx = -12 - stretch * 0.5, by = -34 + low;
  const lock = (x0: number, y0: number, dir: number, len: number, w0: number, dark: string, mid: string, light: string, red = false, curve = 0.5) => {
    let x = x0, y = y0;
    for (let k = 0; k < len; k++) {
      const t = k / len, w = Math.max(1, w0 * (1 - t) ** 0.8), d = dir + curve * t * t; x += Math.cos(d); y += Math.sin(d);
      for (let q = -w; q <= w; q++) { const e = Math.abs(q) / w; px(p, ...o(x - Math.sin(d) * q, y + Math.cos(d) * q), red ? (e > 0.6 ? RD : RL) : e > 0.65 ? dark : t > 0.6 && e < 0.35 ? light : mid); }
    }
  };
  const fl = anim === "idle" ? Math.sin(ph) * 0.06 : anim === "move" ? Math.sin(ph) * 0.1 : stretch * 0.012;
  blob(p, ...o(bx + 6, by - 4), 42, 22, [F0, F1, F1]); // the bulk under the fur
  // the hanging skirt of fur, reaching down to the claws
  for (let i = 0; i < 34; i++) { const x = bx - 48 + i * 2.8 + stretch * 0.3, y = by - 2 + hash(i, 1) * 6; lock(x, y, Math.PI / 2 + 0.3 + (hash(i, 2) - 0.5) * 0.3 + fl, 26 + hash(i, 3) * 10 - low, 3.5 + hash(i, 4) * 2, F0, F1, F2, false, 0.4); }
  // the mane: back layer, then front layer, all sweeping back and up
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 22; i++) {
    const t = i / 21, x0 = bx + 34 - t * 62 + stretch * (0.5 - t), y0 = by - 10 - Math.sin(t * Math.PI * 0.9 + 0.3) * 18 + layer * 10;
    const dir = Math.PI + 0.75 - t * 0.35 - layer * 0.2 + (hash(i, layer + 7) - 0.5) * 0.3 - fl - stretch * 0.01;
    lock(x0, y0, dir, 24 + hash(i, layer + 8) * 16 + (layer ? 0 : 6) + stretch * 0.5, 6 + hash(i, layer + 9) * 4, layer ? F1 : F0, layer ? F2 : F1, layer ? "#b4a8c8" : F3, false, -0.6);
  }
  // red streaks running back through the mane
  lock(bx + 30, by - 18, Math.PI + 0.55 - fl, 52 + stretch * 0.4, 3, RD, RL, RL, true, -0.7);
  lock(bx + 22, by - 6, Math.PI + 0.35 - fl, 56 + stretch * 0.4, 3, RD, RL, RL, true, -0.6);
  lock(bx + 10, by + 6, Math.PI + 0.25 - fl, 40, 2.4, RD, RL, RL, true, -0.4);
  for (const [x, phs] of legsAt) if (phs === 0 || phs === Math.PI * 0.5) drawLeg(x, phs, true);
  // the mask: a big white skull with deep black eyes and a wide grin full of teeth
  const mx = 30 + stretch * 0.6, my = -46 + low - headUp, off = anim === "maskoff" ? [0, 0, 0, 6, 16, 40][f] ?? 0 : 0;
  if (anim === "maskoff" && f >= 3) { // under the mask: a face and long black hair
    blob(p, ...o(mx - 2, my), 9, 11, ["#2a2238", "#1a1424", "#1a1424"]);
    blob(p, ...o(mx + 1, my + 2), 5, 7, ["#c9b8c8", "#e8d8e0", "#f4e8ee"]);
    px(p, ...o(mx + 3, my), "#ffd23c"); px(p, ...o(mx + 3, my + 1), "#c08a10");
  }
  const MX = mx + off * 0.6, MY = my - off;
  blob(p, ...o(MX, MY - 4), 14, 18, ["#b4b0c2", "#e8e6f0", "#ffffff"]);
  poly(p, [o(MX - 6, MY + 6), o(MX + 16, MY + 2), o(MX + 14, MY + 20), o(MX - 2, MY + 18)], "#dedce8"); // the long jaw
  poly(p, [o(MX - 10, MY - 11), o(MX - 22, MY - 26), o(MX - 4, MY - 14)], "#f2f0f6"); // a horn sweeping back
  poly(p, [o(MX - 2, MY - 14), o(MX - 8, MY - 30), o(MX + 4, MY - 15)], "#e4e2ec");
  for (const [ex, ey, rx2, ry2] of [[MX + 3, MY - 7, 5.6, 6.6], [MX + 12, MY - 6, 2.6, 4]] as const) { blob(p, ...o(ex, ey), rx2, ry2, ["#000000", "#05030a", "#05030a"]); px(p, ...o(ex + 1, ey), "#ff3b5c"); }
  px(p, ...o(MX + 13, MY + 1), "#05030a"); px(p, ...o(MX + 14, MY + 1), "#05030a"); // nostril
  const gape = anim === "charge" && f >= 3 ? 4 : anim === "cast" ? 3 : 2;
  for (let x = -4; x <= 15; x++) { const yy = MY + 7 + Math.abs(x - 5) * 0.15; for (let g = 0; g <= gape; g++) px(p, ...o(MX + x, yy + g), "#05030a"); if (x % 2 === 0) { px(p, ...o(MX + x, yy), "#ffffff"); px(p, ...o(MX + x, yy + 1), "#e8e8f0"); } else { px(p, ...o(MX + x, yy + gape), "#ffffff"); px(p, ...o(MX + x, yy + gape - 1), "#e8e8f0"); } }
  for (let i = 0; i < 3; i++) px(p, ...o(MX - 6 - i, MY + 4 + i * 3), RD); // red streaks on the mask's cheek
  // the claw reaching up to the mask
  if (anim === "maskoff") { const k = Math.min(1, f / 2.5), cx = 30 + k * 6, cy = -20 - k * 22 - off * 0.8; line(p, ...o(28, -26 + low), ...o(cx, cy), 6, F1); for (let c = 0; c < 4; c++) line(p, ...o(cx + c * 2 - 3, cy), ...o(cx + c * 2 - 1, cy - 6), 2, "#f4f2f8"); }
  // the falling Ceros gathering above him
  if (anim === "cast") for (let i = 0; i < Math.min(3, Math.floor(f / 2) + 1); i++) { const R = 2 + Math.min(4, f - i * 2), [cx, cy] = o(-30 + i * 30, -82 + Math.sin(i) * 3); for (let y = -R - 1; y <= R + 1; y++) for (let x = -R - 1; x <= R + 1; x++) { const d = Math.hypot(x, y); if (d <= R) px(p, cx + x, cy + y, d < R * 0.45 ? "#ffffff" : "#b77bff"); else if (d <= R + 1 && hash(x, y + f) > 0.5) px(p, cx + x, cy + y, "#7a3ad8"); } }
  outline(p, "#07050c");
  if (anim === "hurt") for (let i = 0; i < p.w * p.h; i++) if ((p.data[i * 4 + 3] ?? 0) && hash(i, f) > 0.82) { p.data[i * 4] = 255; p.data[i * 4 + 1] = 220; p.data[i * 4 + 2] = 255; }
  return p;
}

// ------------------------------------------------------------------ Grand Fischer, Awakened
function paintFischer2(anim: BossAnim, f: number): Pix {
  const n = BOSS_FRAMES.fischer2[anim] ?? 1, W = 140, H = 90, p = make(W, H, 70, 82), o = (x: number, y: number): P => [70 + x, 82 + y];
  const r = rig(anim, f, n, 58);
  const SK = "#ddd0dc", SKD = "#b8a6bc", HR = "#17121f", HRL = "#2c2440", FU = "#eceaf4", FU2 = "#c4bcd8", FU3 = "#8e86a8", CL = "#2b2440", CLL = "#433a5e", RD = "#8a1a2a", PUR = "#a45cff";
  const fading = anim === "death" && f >= 3;
  // long black hair falling down his back, swaying
  const [hx, hy] = r.head, sw = anim === "idle" ? Math.sin((f / n) * Math.PI * 2) : r.flow * 3;
  for (let i = 0; i < 12; i++) { const sx = hx - 4 + i * 0.6, len = 26 + hash(i, 1) * 12 + r.flow * 4; for (let k = 0; k < len; k++) { const x = sx - k * (0.15 + r.flow * 0.45) - sw * (k / len) * 2, y = hy - 2 + k * (1 - r.flow * 0.35); px(p, ...o(x, y), k > len - 3 ? HRL : HR); px(p, ...o(x + 1, y), HR); } }
  // the long fur coat's back half: white locks hanging from the shoulders to the knees, lined in dark violet
  const sh: P = [(r.shB[0] + r.shF[0]) / 2, r.shB[1]];
  poly(p, [o(r.shB[0] - 2, r.shB[1]), o(r.shF[0], r.shF[1]), o(r.hipB[0] - 1, -12), o(r.hipB[0] - 10 - r.flow * 12, -9 - r.flow * 6)], "#4a2040");
  for (let i = 0; i < 16; i++) { const t = i / 15; furLock(p, o, sh[0] - 8 + t * 8, sh[1] + 1 + t * 2, Math.PI / 2 + 0.35 + r.flow * 0.6 + (hash(i, 31) - 0.5) * 0.25, 26 + hash(i, 32) * 14 - t * 6, 3 + hash(i, 33) * 2, FU3, FU2, FU, 0.3); }
  // trousers and robe skirt
  const leg = (h: P, k: P, ft: P, c: string) => { line(p, ...o(...h), ...o(...k), 5, c); line(p, ...o(...k), ...o(ft[0], ft[1] - 2), 4, c); px(p, ...o(ft[0], ft[1] - 1), SKD); px(p, ...o(ft[0] + 1, ft[1] - 1), SKD); px(p, ...o(ft[0] + 2, ft[1] - 1), "#6a5a4a"); };
  leg(r.hipB, r.kneeB, r.footB, "#1f1a2e");
  const arm = (sh: P, el: P, h: P, sleeve: string) => { line(p, ...o(...sh), ...o(...el), 4, sleeve); line(p, ...o(...el), ...o(...h), 3, SK); blob(p, ...o(h[0], h[1]), 1.7, 1.7, [SKD, SK, SK]); };
  arm(r.shB, r.elB, r.hB, CL);
  // torso: a bare, lean chest under the mantle; dark robe below a red sash
  poly(p, [o(r.shB[0], r.shB[1]), o(r.shF[0], r.shF[1]), o(r.hipF[0] + 1, r.hipF[1]), o(r.hipB[0] - 1, r.hipB[1])], SK);
  for (let y = r.shB[1] + 3; y < r.hipB[1] - 1; y += 3) { px(p, ...o(r.up[0] + 0.5, y), SKD); px(p, ...o(r.up[0] - 1.5, y + 1), SKD); }
  poly(p, [o(r.hipB[0] - 2, r.hipB[1] - 1), o(r.hipF[0] + 2, r.hipF[1] - 1), o(r.hipF[0] + 4 - r.flow * 3, -10), o(r.hipB[0] - 5 - r.flow * 6, -8)], CL); // robe skirt
  line(p, ...o(r.hipF[0] + 1, r.hipF[1] + 1), ...o(r.hipF[0] + 3 - r.flow * 3, -10), 1, CLL);
  line(p, ...o(r.hipB[0] - 1, r.hipB[1] - 1), ...o(r.hipF[0] + 1, r.hipF[1] - 1), 3, RD);
  line(p, ...o(r.hipF[0], r.hipF[1]), ...o(r.hipF[0] - 2 - r.flow * 4, r.hipF[1] + 9), 2, RD); // the sash's end
  leg(r.hipF, r.kneeF, r.footF, CL);
  if (r.sword !== null && anim !== "cast") katana(p, ...o(r.hF[0], r.hF[1]), r.sword, 28, "#c0a040");
  arm(r.shF, r.elF, r.hF, CLL);
  // the coat's front half, hanging open on the near side
  for (let i = 0; i < 7; i++) furLock(p, o, r.shF[0] - 1 + i * 0.4, r.shF[1] + 2 + i, Math.PI / 2 - 0.05 + r.flow * 0.5 + (hash(i, 41) - 0.5) * 0.2, 22 + hash(i, 42) * 10, 2.5, FU3, FU2, FU, 0.2);
  // the white fur mantle over his shoulders, ragged below
  const mx = (r.shB[0] + r.shF[0]) / 2, my = r.shB[1] + 1;
  blob(p, ...o(mx - 1, my), 11, 6, [FU3, FU2, FU]);
  for (let i = 0; i < 16; i++) { const x = mx - 10 + i * 1.3, len = 3 + hash(i, 7) * 5 + (i < 6 ? r.flow * 4 : 0); for (let k = 0; k < len; k++) px(p, ...o(x - (i < 8 ? k * r.flow * 0.6 : 0), my + 3 + k), k > len - 2 ? FU3 : hash(i, k) > 0.5 ? FU : FU2); }
  for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i * 0.12), len = 4 + hash(i, 9) * 4; for (let k = 0; k < len; k++) px(p, ...o(mx - 3 + Math.cos(a) * (7 + k), my - 2 + Math.sin(a) * (3 + k * 0.6)), k > len - 2 ? FU2 : FU); } // fur standing up behind the neck
  // long hair falling over the mantle, past the shoulders
  for (let i = 0; i < 6; i++) furLock(p, o, hx - 4 + i * 0.5, hy - 1, Math.PI / 2 + 0.25 + r.flow * 0.7 + (hash(i, 51) - 0.5) * 0.2, 22 + hash(i, 52) * 12, 1.6, HR, HR, HRL, 0.2);
  // head: pale, narrow, golden eyes, long black hair framing the face
  blob(p, ...o(hx, hy), 4, 5, [SKD, SK, SK]);
  px(p, ...o(hx + 2, hy - 1), "#ffd23c"); px(p, ...o(hx + 3, hy - 1), "#c08a10"); px(p, ...o(hx + 2, hy - 2), "#2a2030"); px(p, ...o(hx + 3, hy - 2), "#2a2030");
  px(p, ...o(hx + 2, hy + 3), "#8a6a7a"); px(p, ...o(hx + 3, hy + 3), "#8a6a7a"); // a thin smile
  blob(p, ...o(hx - 1, hy - 3), 5, 3.4, [HR, HR, HRL]);
  for (let k = 0; k < 7; k++) { px(p, ...o(hx + 3, hy - 3 + k * 0.8), HR); px(p, ...o(hx - 4, hy - 2 + k), HR); } // strands over the face and behind the ear
  if (anim === "cast") for (let i = 0; i < Math.min(3, Math.floor(f / 2) + 1); i++) { const R = 2 + Math.min(3, f - i * 2), [cx, cy] = o(r.hF[0] - 4 + i * 6, r.hF[1] - 8 - i * 3); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d <= R) px(p, cx + x, cy + y, d < R * 0.45 ? "#ffffff" : PUR); } }
  outline(p, "#07050c");
  if (anim === "hurt") for (let i = 0; i < p.w * p.h; i++) if ((p.data[i * 4 + 3] ?? 0) && hash(i, f) > 0.88) { p.data[i * 4] = 255; p.data[i * 4 + 1] = 230; p.data[i * 4 + 2] = 255; }
  if (fading) for (let i = 0; i < p.w * p.h; i++) if ((p.data[i * 4 + 3] ?? 0) && hash(i, 3) < (f - 2) * 0.4) { if (hash(i, 9) > 0.7) { p.data[i * 4] = 190; p.data[i * 4 + 1] = 120; p.data[i * 4 + 2] = 255; } else p.data[i * 4 + 3] = 0; }
  void on;
  return p;
}

/** One frame of a named boss (cached by the caller). Unknown animations fall back to idle. */
export function bossFrame(look: BossLook, anim: BossAnim, f: number): Pix {
  const has = BOSS_FRAMES[look][anim] ? anim : "idle", n = BOSS_FRAMES[look][has] ?? 1, fr = ((f % n) + n) % n;
  return look === "kyoru" ? paintKyoru(has, fr) : look === "fischer1" ? paintFischer1(has, fr) : paintFischer2(has, fr);
}
