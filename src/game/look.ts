// The universal character base model, after the "Character Base Model (Terraria Style)" reference sheet.
// One body (head, torso, legs, a far arm) and layers on top of it: hair, clothing/robe, belt or sash,
// haori or cape, accessories and race features (a Hollow's mask fragment and hole, a Quincy's cross).
// Every character in the game is built from it: the player, other players, NPCs and the creator preview.
// bodyRects is the single source; the engine rasterises it with a dark outline (spritePix) and caches the frames.

export interface Look {
  hair: string; style: number; skin: string; robe: string; sash: string;
  /** Extra pieces for named characters: "haori", "kenseikan", "scarf", "hat", "glasses", "beard", "mask", "bandana", "cape", "quincy", "hollow", "arrancar". */
  gear?: string[];
}
export const HAIR_COLORS = ["#e8712a", "#1a1a22", "#e9e9f0", "#b3202c", "#7a4a2a", "#f1d67a", "#3d2a55", "#2f6f8f", "#ff8fc0", "#3fae6a"];
export const HAIR_STYLES = ["Spiky", "Short", "Long", "Ponytail", "Bald", "Bob", "Pineapple", "Noble", "Swept", "Wild"];
export const SKINS = ["#f8dcc0", "#f1c9a5", "#c98f62", "#8a5a3c", "#5c3a26"];
export const ROBES = ["#17171d", "#e9e6dc", "#5a1420", "#1c2450", "#173a2a", "#3a2a4f"];
export const SASHES = ["#f2f2f2", "#c8102e", "#d9b44a", "#3fa0ff", "#16161a"];
export type Rect = [number, number, number, number, string];

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `#${[ch(16), ch(8), ch(0)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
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

/** How the body is moving. `phase` runs with distance walked (or the progress of an attack), `t` is time.
 *  `frame` is set by the engine to pick one of the fixed animation frames. */
export interface Pose {
  mode: "idle" | "walk" | "run" | "jump" | "fall" | "dash" | "hurt" | "attack" | "ranged" | "block" | "death";
  phase: number; t: number; frame?: number;
}
export const IDLE: Pose = { mode: "idle", phase: 0, t: 0 };
/** Frames in each animation (as on the reference sheet). */
export const POSE_FRAMES: Record<Pose["mode"], number> = { idle: 4, walk: 6, run: 6, jump: 4, fall: 2, dash: 2, hurt: 3, attack: 6, ranged: 6, block: 2, death: 5 };

export interface BodyOpts { armor?: boolean; haori?: boolean; bankai?: boolean; races?: string[] }

/** Rects relative to the sprite's top centre, facing right. `legs` are drawn before the bob, `upper` after it.
 *  `bob` lifts the upper body (pixels), `lean` tips it forward. */
export function bodyRects(l: Look, cyc = 0, o: BodyOpts = {}, pose?: Pose): { legs: Rect[]; upper: Rect[]; bob: number; lean: number } {
  const gear = new Set([...(l.gear ?? []), ...(o.races?.includes("hollow") ? ["hollow"] : []), ...(o.races?.includes("quincy") ? ["quincy"] : [])]);
  const robe = o.bankai ? shade(l.robe, 0.6) : l.robe, robeD = shade(robe, 0.7), robeL = shade(robe, 1.25);
  const pant = shade(l.robe, 0.62), pantD = shade(l.robe, 0.45), white = "#f2f2f2", hr = l.hair, hrD = shade(hr, 0.7), skinD = shade(l.skin, 0.82);
  const ps = pose ?? (cyc ? { mode: "walk" as const, phase: Math.asin(Math.max(-1, Math.min(1, cyc))), t: 0 } : IDLE);
  const n = POSE_FRAMES[ps.mode], fr = ps.frame ?? 0, ph = ps.frame !== undefined ? (fr / n) * Math.PI * 2 : ps.phase;
  const s = Math.sin(ph), c2 = Math.cos(ph);

  /** One leg of the hakama: wide trouser, then the sandal. `dx` forward, `lift` raises the foot, `bend` shortens it (crouch). */
  const leg = (dx: number, lift: number, col: string, colD: string, bend = 0): Rect[] => {
    const x = Math.round(dx), up = Math.max(0, Math.round(lift)), b = Math.round(bend);
    return [[x, 19 + b, 5, 5 - Math.min(2, up), col], [x, 19 + b, 1, 5 - Math.min(2, up), colD], [x + (lift > 1.5 ? 1 : 0), 24 + b - Math.min(2, up), 5, 3 - Math.min(1, b), col],
      [x + (lift > 1.5 ? 1 : 0), 27 - Math.min(2, up), 5, 1, white], [x + 3 + (lift > 1.5 ? 1 : 0), 27 - Math.min(2, up), 2, 1, "#6b4428"]];
  };
  let legs: Rect[] = [], bob = 0, lean = 0, crouch = 0, backArm = 0; // backArm: -1 back, 0 down, 1 forward
  switch (ps.mode) {
    case "walk": legs = [...leg(-5 + s * 2.5, c2 > 0 ? c2 * 1.6 : 0, pantD, pantD), ...leg(-s * 2.5, c2 < 0 ? -c2 * 1.6 : 0, pant, pantD)]; bob = Math.round(Math.abs(c2) * 0.9); backArm = s * 0.8; break;
    case "run": legs = [...leg(-5 + s * 3.6, c2 > 0 ? c2 * 2.6 : 0, pantD, pantD), ...leg(-s * 3.6, c2 < 0 ? -c2 * 2.6 : 0, pant, pantD)]; bob = Math.round(Math.abs(c2) * 1.4); lean = 1; backArm = s; break;
    case "jump": { const k = [0, 1, 2, 1][fr] ?? 1; legs = [...leg(-6, k, pantD, pantD), ...leg(1, 1 + k, pant, pantD)]; backArm = -1; break; }
    case "fall": legs = [...leg(-7, 1, pantD, pantD), ...leg(2, fr ? 1 : 0.5, pant, pantD)]; backArm = -0.5; break;
    case "dash": legs = [...leg(-8, 0, pantD, pantD), ...leg(-2, 1, pant, pantD)]; lean = 2; backArm = -1; break;
    case "hurt": legs = [...leg(-6, 0, pantD, pantD), ...leg(1, 0, pant, pantD)]; lean = -1 - (fr === 1 ? 1 : 0); bob = fr === 1 ? -1 : 0; break;
    case "attack": { // a lunge: front foot forward, back foot braced, body leaning into the cut
      const k = [0, 1, 3, 3, 2, 1][fr] ?? 0;
      legs = [...leg(-6 - k, 0, pantD, pantD), ...leg(1 + k, 0, pant, pantD, k > 1 ? 1 : 0)]; lean = k > 1 ? 2 : 1; crouch = k > 1 ? 1 : 0; backArm = -1; break;
    }
    case "ranged": legs = [...leg(-6, 0, pantD, pantD), ...leg(2, 0, pant, pantD)]; lean = fr > 3 ? -1 : 0; backArm = 1.4; break; // the free hand reaches out at the target
    case "block": legs = [...leg(-7, 0, pantD, pantD, 1), ...leg(2, 0, pant, pantD, 1)]; lean = -1; crouch = 1; backArm = 1; break;
    case "death": { // stagger, kneel, fall, lie, fade
      if (fr >= 3) { // lying on the ground: a flat body, drawn on its own
        const flat: Rect[] = [[-10, 24, 9, 4, robe], [-12, 24, 3, 3, l.skin], [-13, 23, 3, 2, hr], [-1, 25, 9, 3, pant], [7, 26, 3, 2, white], [-6, 24, 1, 4, l.sash]];
        return { legs: flat, upper: [], bob: 0, lean: 0 };
      }
      const k = [0, 4, 8][fr] ?? 0;
      legs = [...leg(-6, 0, pantD, pantD, Math.min(3, k)), ...leg(1, 0, pant, pantD, Math.min(3, k))]; bob = -k; lean = fr; break;
    }
    default: legs = [...leg(-5, 0, pantD, pantD), ...leg(0, 0, pant, pantD)]; bob = fr === 1 || fr === 2 ? 1 : Math.sin(ps.t * 2.4) > 0.55 && ps.frame === undefined ? 1 : 0; // breathing
  }
  if (crouch) bob -= crouch;
  const upper: Rect[] = [];
  const flow = ps.mode === "fall" || ps.mode === "run" || ps.mode === "dash" ? -1 : 0; // long hair streams in the wind
  // hair that hangs behind the body
  if (l.style === 2 || l.style === 7) upper.push([-6 + flow, 2, 3, l.style === 7 ? 15 : 13, hr], [-6 + flow, 2, 1, 13, hrD]);
  if (l.style === 3) upper.push([-7 + flow, 3, 2, 2, hr], [-8 + flow * 2, 5, 2, 7, hr]);
  if (l.style === 6) upper.push([-6 + flow, -4, 3, 3, hr], [-8 + flow, -6, 3, 3, hr], [-9 + flow * 2, -3, 2, 6, hr]); // the "pineapple" tail
  if (gear.has("cape")) upper.push([-6, 10, 3, 15, "#f4f1e8"], [-7 + flow, 22, 4, 4, "#e4dfcf"]);
  // the far arm (behind the body)
  const ba = Math.max(-1.5, Math.min(1.5, backArm));
  upper.push([Math.round(-5 + ba * 2), 11, 3, 6, robeD], [Math.round(-5 + ba * 3), 16 + (ba > 1 ? -2 : 0), 2, 2, skinD]);
  // torso: the robe (shihakusho), its folds, the white under-collar, the sash
  upper.push([-4, 10, 9, 9, robe], [-4, 10, 1, 9, robeD], [3, 11, 1, 6, robeL], [-1, 12, 1, 5, robeD]);
  upper.push([1, 10, 3, 2, white], [2, 12, 1, 2, white]); // the white collar crossing at the chest
  upper.push([-4, 17, 9, 2, l.sash], [-4, 18, 9, 1, shade(l.sash, 0.8)], [3, 17, 2, 3, shade(l.sash, 0.75)]);
  if (o.haori && !o.bankai || gear.has("haori")) upper.push([-6, 9, 4, 12, "#f4f1e8"], [-6, 9, 10, 2, "#f4f1e8"], [-6, 20, 4, 1, "#d8d2c0"], [-5, 12, 1, 6, "#d8d2c0"]);
  else if (o.armor) upper.push([-5, 9, 4, 3, "#3a3d4a"], [3, 9, 3, 3, "#3a3d4a"], [-5, 9, 4, 1, "#5a5e6e"]);
  if (gear.has("scarf")) upper.push([-5, 9, 10, 2, "#e8f0e8"], [-6 + flow, 11, 2, 5, "#e8f0e8"]);
  if (gear.has("quincy")) upper.push([-1, 13, 3, 1, "#3fa0ff"], [0, 12, 1, 3, "#3fa0ff"], [3, 16, 1, 1, "#9fd8ff"]); // the Quincy cross
  if (gear.has("hollow")) upper.push([-1, 9, 3, 2, "#000000"], [-2, 9, 1, 2, "#3a0010"]); // the hole, at the throat
  // neck and head: a big Terraria-style head
  upper.push([-1, 8, 3, 2, skinD], [-4, 0, 9, 9, l.skin], [-4, 8, 9, 1, skinD], [4, 3, 1, 4, skinD]);
  // hair on top of the head, by style
  const H = (x: number, y: number, w: number, h: number) => upper.push([x, y, w, h, hr]);
  switch (l.style) {
    case 0: H(-5, -2, 10, 3); H(-5, 0, 3, 6); H(-4, -4, 2, 2); H(-1, -5, 2, 3); H(2, -3, 2, 2); H(4, -1, 2, 2); H(3, 1, 1, 2); break; // spiky
    case 1: H(-5, -2, 10, 3); H(-5, 1, 2, 4); H(3, 1, 1, 1); break;
    case 2: H(-5, -2, 10, 3); H(-5, 1, 3, 7); H(3, 1, 1, 3); break;
    case 3: H(-5, -2, 10, 3); H(-5, 1, 2, 5); H(2, 1, 2, 1); break;
    case 5: H(-5, -2, 10, 3); H(-5, 1, 3, 7); H(3, 1, 2, 6); H(1, 1, 1, 4); break; // bob, a strand between the eyes
    case 6: H(-5, -2, 10, 2); H(-4, -4, 7, 2); H(-5, 0, 2, 3); break; // pineapple
    case 7: H(-5, -2, 10, 3); H(-5, 1, 3, 8); H(3, 1, 2, 7); break; // long, straight, framing the face
    case 8: H(-5, -1, 10, 2); H(-4, -3, 8, 2); H(-5, 1, 2, 3); H(3, 1, 1, 3); break; // swept back, one strand down
    case 9: H(-5, -2, 10, 3); H(-6, -4, 3, 3); H(-3, -6, 3, 4); H(1, -5, 3, 3); H(4, -3, 2, 3); H(-6, 0, 2, 5); break; // wild
    default: break; // bald
  }
  if (l.style !== 4) upper.push([-4, -2, 7, 1, shade(hr, 1.3)], [-5, -1, 1, 1, hrD]); // light on the hair
  if (gear.has("kenseikan")) upper.push([-3, -3, 1, 3, white], [0, -3, 1, 3, white], [-4, -2, 6, 1, "#d9dde6"]);
  if (gear.has("bandana")) upper.push([-5, -1, 10, 2, white], [-7 + flow, 0, 2, 3, white]);
  if (gear.has("hat")) upper.push([-6, -1, 13, 2, "#3f6a3a"], [-4, -5, 9, 4, "#3f6a3a"], [-4, -3, 9, 1, white], [-4, -5, 9, 1, "#5a8a52"]);
  // the face: an eye looking ahead, a brow, a mouth
  const blink = (ps.mode === "idle" || ps.mode === "walk") && ps.t % 3.4 < 0.12;
  const hurtFace = ps.mode === "hurt" || ps.mode === "death";
  upper.push(blink ? [1, 5, 3, 1, "#000000"] : hurtFace ? [1, 4, 3, 1, "#000000"] : [1, 3, 2, 3, "#000000"]);
  if (!blink && !hurtFace) upper.push([2, 3, 1, 1, "#ffffff"]); // a glint in the eye
  upper.push([1, 2, 3, 1, hrD], [2, 7, 2, 1, ps.mode === "attack" ? "#7a2a2a" : skinD]);
  if (gear.has("glasses")) upper.push([0, 3, 4, 1, "#c3c9d4"], [0, 3, 1, 3, "#c3c9d4"], [3, 3, 1, 3, "#c3c9d4"], [0, 5, 4, 1, "#c3c9d4"]);
  if (gear.has("beard")) upper.push([-2, 7, 7, 5, white], [0, 12, 3, 3, white]);
  if (gear.has("hollow") || gear.has("mask")) upper.push([-4, 0, 3, 5, "#f4f4f8"], [-4, 2, 3, 1, "#c8102e"], [-3, 5, 2, 1, "#f4f4f8"]); // a fragment of mask on the far side of the face
  if (gear.has("arrancar")) upper.push([2, 6, 3, 3, "#f4f4f8"], [2, 8, 3, 1, "#b9b9c4"]); // a jaw fragment
  return { legs, upper, bob, lean };
}

/** The pixel buffer of a whole character in one pose, with a dark one-pixel outline, as on the reference.
 *  Origin (ox, oy) is the sprite's top centre (head top at y = 0). */
export interface Sprite { w: number; h: number; data: Uint8ClampedArray<ArrayBuffer>; ox: number; oy: number }
export function spritePix(l: Look, o: BodyOpts, pose: Pose): Sprite {
  const b = bodyRects(l, 0, o, pose), W = 34, H = 42, ox = 17, oy = 9;
  const data = new Uint8ClampedArray(W * H * 4);
  const put = (rects: [number, number, number, number, string][], dx: number, dy: number) => {
    for (const [x, y, w, h, col] of rects) {
      const n = parseInt(col.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, bl = n & 255;
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
        const X = ox + x + xx + dx, Y = oy + y + yy + dy;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const i = (Y * W + X) * 4; data[i] = r; data[i + 1] = g; data[i + 2] = bl; data[i + 3] = 255;
      }
    }
  };
  put(b.legs, 0, 0); put(b.upper, b.lean, -b.bob);
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && (data[(y * W + x) * 4 + 3] ?? 0) > 0;
  const edge: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) edge.push(x, y);
  for (let i = 0; i < edge.length; i += 2) { const k = ((edge[i + 1] ?? 0) * W + (edge[i] ?? 0)) * 4; data[k] = 14; data[k + 1] = 12; data[k + 2] = 20; data[k + 3] = 255; }
  return { w: W, h: H, data, ox, oy };
}
