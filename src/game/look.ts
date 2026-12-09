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

/** Rects relative to the sprite's top centre, facing right. `legs` are drawn before the walk bob, `upper` after it. */
export function bodyRects(l: Look, cyc = 0, o: { armor?: boolean; haori?: boolean; bankai?: boolean } = {}): { legs: Rect[]; upper: Rect[] } {
  const robe = o.bankai ? shade(l.robe, 0.6) : l.robe, leg = shade(l.robe, 0.55), hem = "#e9e3d2", white = "#f2f2f2", hr = l.hair;
  const legs: Rect[] = [[-5 + cyc * 2.5, 19, 5, 8, leg], [-cyc * 2.5, 19, 5, 8, leg], [-5 + cyc * 2.5, 27, 6, 1, hem], [-cyc * 2.5, 27, 6, 1, hem]];
  const upper: Rect[] = [];
  if (l.style === 2) upper.push([-6, 2, 3, 13, hr]);
  if (l.style === 3) upper.push([-7, 3, 2, 2, hr], [-8, 5, 2, 7, hr]);
  upper.push([-5, 9, 10, 11, robe], [0, 9, 3, 2, white], [1, 11, 1, 2, white], [-5, 17, 10, 2, l.sash]);
  if (o.haori && !o.bankai) upper.push([-6, 9, 4, 9, "#f4f1e8"], [-6, 9, 9, 1, "#f4f1e8"]);
  else if (o.armor) upper.push([-6, 9, 4, 3, "#3a3d4a"], [3, 9, 3, 3, "#3a3d4a"]);
  upper.push([-4, 1, 8, 8, l.skin]);
  if (l.style === 0) upper.push([-5, -1, 10, 3, hr], [-5, 1, 3, 6, hr], [-4, -3, 2, 2, hr], [-1, -3, 2, 2, hr], [2, -2, 2, 2, hr], [3, 1, 1, 2, hr]);
  else if (l.style === 1) upper.push([-5, -1, 10, 3, hr], [-5, 1, 2, 4, hr], [3, 1, 1, 1, hr]);
  else if (l.style === 2) upper.push([-5, -1, 10, 3, hr], [-5, 1, 3, 7, hr], [3, 1, 1, 3, hr]);
  else if (l.style === 3) upper.push([-5, -1, 10, 3, hr], [-5, 1, 2, 5, hr], [2, 1, 2, 1, hr]);
  upper.push([1, 4, 2, 2, "#000000"]);
  return { legs, upper };
}
