// The player's appearance. bodyRects is the single source for the sprite: the engine and the creator preview both draw it.
export interface Look { hair: string; style: number; skin: string; robe: string; sash: string }
export const HAIR_COLORS = ["#e8712a", "#1a1a22", "#e9e9f0", "#b3202c", "#7a4a2a", "#f1d67a", "#3d2a55", "#2f6f8f", "#ff8fc0", "#3fae6a"];
export const HAIR_STYLES = ["Spiky", "Short", "Long", "Ponytail", "Bald"];
export const SKINS = ["#f8dcc0", "#f1c9a5", "#c98f62", "#8a5a3c", "#5c3a26"];
export const ROBES = ["#17171d", "#e9e6dc", "#5a1420", "#1c2450", "#173a2a", "#3a2a4f"];
export const SASHES = ["#f2f2f2", "#c8102e", "#d9b44a", "#3fa0ff", "#16161a"];
export type Rect = [number, number, number, number, string];

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export function defaultLook(wielder: string): Look {
  let h = 0;
  for (const ch of wielder) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { hair: HAIR_COLORS[h % 8] ?? "#1a1a22", style: (h >> 4) % 4, skin: SKINS[1] ?? "#f1c9a5", robe: ROBES[0] ?? "#17171d", sash: SASHES[0] ?? "#f2f2f2" };
}
export function randomLook(): Look {
  const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)] ?? a[0] ?? "#000000";
  return { hair: pick(HAIR_COLORS), style: Math.floor(Math.random() * HAIR_STYLES.length), skin: pick(SKINS), robe: pick(ROBES), sash: pick(SASHES) };
}

/** How the body is moving, for the animation. `phase` runs with distance walked; `t` is time, for breathing and blinking. */
export interface Pose { mode: "idle" | "walk" | "run" | "jump" | "fall" | "dash" | "hurt"; phase: number; t: number }
export const IDLE: Pose = { mode: "idle", phase: 0, t: 0 };

/** Rects relative to the sprite's top centre, facing right. `legs` are drawn before the walk bob, `upper` after it.
 *  `bob` lifts the upper body (pixels), `lean` tips it forward. The engine and the creator preview both draw from here. */
export function bodyRects(l: Look, cyc = 0, o: { armor?: boolean; haori?: boolean; bankai?: boolean } = {}, pose?: Pose): { legs: Rect[]; upper: Rect[]; bob: number; lean: number } {
  const robe = o.bankai ? shade(l.robe, 0.6) : l.robe, leg = shade(l.robe, 0.55), legDark = shade(l.robe, 0.42), hem = "#e9e3d2", white = "#f2f2f2", hr = l.hair;
  const ps = pose ?? (cyc ? { mode: "walk" as const, phase: Math.asin(Math.max(-1, Math.min(1, cyc))), t: 0 } : IDLE);
  const s = Math.sin(ps.phase), c2 = Math.cos(ps.phase);
  /** One leg: thigh and shin, `dx` forward, `lift` raises the foot. */
  const legRects = (dx: number, lift: number, shade1: string): Rect[] => {
    const x = Math.round(dx), up = Math.max(0, Math.round(lift));
    return [[x, 19, 5, 4, shade1], [x + (lift > 1.5 ? 1 : 0), 23, 5, 4 - Math.min(2, up), shade1], [x + (lift > 1.5 ? 1 : 0), 27 - Math.min(2, up), 6, 1, hem]];
  };
  let legs: Rect[], bob = 0, lean = 0;
  switch (ps.mode) {
    case "walk": legs = [...legRects(-5 + s * 2.5, c2 > 0 ? c2 * 1.6 : 0, legDark), ...legRects(-s * 2.5, c2 < 0 ? -c2 * 1.6 : 0, leg)]; bob = Math.round(Math.abs(c2) * 0.9); break;
    case "run": legs = [...legRects(-5 + s * 3.6, c2 > 0 ? c2 * 2.6 : 0, legDark), ...legRects(-s * 3.6, c2 < 0 ? -c2 * 2.6 : 0, leg)]; bob = Math.round(Math.abs(c2) * 1.4); lean = 1; break;
    case "jump": legs = [...legRects(-6, 0, legDark), ...legRects(1, 2.5, leg)]; lean = 0; break;
    case "fall": legs = [...legRects(-7, 1, legDark), ...legRects(2, 0.5, leg)]; break;
    case "dash": legs = [...legRects(-8, 0, legDark), ...legRects(-2, 1, leg)]; lean = 2; break;
    case "hurt": legs = [...legRects(-6, 0, legDark), ...legRects(1, 0, leg)]; lean = -1; break;
    default: legs = [...legRects(-5, 0, legDark), ...legRects(0, 0, leg)]; bob = Math.sin(ps.t * 2.4) > 0.55 ? 1 : 0; // breathing
  }
  const upper: Rect[] = [];
  const flow = ps.mode === "fall" ? -1 : ps.mode === "run" || ps.mode === "dash" ? -1 : 0; // long hair streams in the wind
  if (l.style === 2) upper.push([-6 + flow, 2, 3, 13, hr]);
  if (l.style === 3) upper.push([-7 + flow, 3, 2, 2, hr], [-8 + flow * 2, 5, 2, 7, hr]);
  upper.push([-5, 9, 10, 11, robe], [-5, 18, 10, 2, shade(l.robe, 0.8)], [0, 9, 3, 2, white], [1, 11, 1, 2, white], [-5, 17, 10, 2, l.sash], [3, 17, 2, 3, shade(l.sash, 0.8)]);
  if (o.haori && !o.bankai) upper.push([-6, 9, 4, 9, "#f4f1e8"], [-6, 9, 9, 1, "#f4f1e8"]);
  else if (o.armor) upper.push([-6, 9, 4, 3, "#3a3d4a"], [3, 9, 3, 3, "#3a3d4a"]);
  upper.push([-4, 1, 8, 8, l.skin], [-4, 8, 8, 1, shade(l.skin, 0.85)]);
  if (l.style === 0) upper.push([-5, -1, 10, 3, hr], [-5, 1, 3, 6, hr], [-4, -3, 2, 2, hr], [-1, -3, 2, 2, hr], [2, -2, 2, 2, hr], [3, 1, 1, 2, hr]);
  else if (l.style === 1) upper.push([-5, -1, 10, 3, hr], [-5, 1, 2, 4, hr], [3, 1, 1, 1, hr]);
  else if (l.style === 2) upper.push([-5, -1, 10, 3, hr], [-5, 1, 3, 7, hr], [3, 1, 1, 3, hr]);
  else if (l.style === 3) upper.push([-5, -1, 10, 3, hr], [-5, 1, 2, 5, hr], [2, 1, 2, 1, hr]);
  if (l.style !== 4) upper.push([-5, -1, 10, 1, shade(hr, 1.25)]); // light on the hair
  const blink = (ps.mode === "idle" || ps.mode === "walk") && ps.t % 3.4 < 0.12;
  upper.push(blink ? [1, 5, 2, 1, "#000000"] : ps.mode === "hurt" ? [1, 4, 2, 1, "#000000"] : [1, 4, 2, 2, "#000000"]);
  if (!blink && ps.mode !== "hurt") upper.push([2, 4, 1, 1, "#ffffff"]); // a glint in the eye
  return { legs, upper, bob, lean };
}
