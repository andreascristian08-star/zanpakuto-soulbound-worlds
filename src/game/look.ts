// The universal character base model, after the "Character Base Model (Terraria Style)" reference sheet.
// One body (head, torso, legs, a far arm) and layers on top of it: hair, clothing/robe, belt or sash,
// haori or cape, accessories and race features (a Hollow's mask fragment and hole, a Quincy's cross).
// Every character in the game is built from it: the player, other players, NPCs and the creator preview.
// bodyRects is the single source; the engine rasterises it with a dark outline (spritePix) and caches the frames.

export interface Look {
  hair: string; style: number; skin: string; robe: string; sash: string;
  /** Accessories (see ACCESSORIES): headband, scarf, glasses, hair pieces, a sword on the back, mask pieces, cape... */
  gear?: string[] | undefined;
  /** The clothing layer (see OUTFITS): 0 shihakusho, 1 with a captain's haori, 2 Arrancar whites, 3 open jacket, 4 Quincy coat, 5 Hollow form. */
  outfit?: number | undefined;
}
/** The outfit layer an NPC's gear implies: a haori is a captain, Arrancar pieces are whites, a Quincy is a coat. */
export function outfitFor(gear?: string[]): number {
  const g = gear ?? [];
  return g.includes("haori") ? 1 : g.includes("quincy") ? 4 : g.includes("arrancar") || g.includes("hollow") ? 2 : 0;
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
  return { hair: pick(HAIR_COLORS), style: Math.floor(Math.random() * HAIR_STYLES.length), skin: pick(SKINS), robe: pick(ROBES), sash: pick(SASHES), outfit: Math.random() < 0.6 ? 0 : Math.floor(Math.random() * OUTFITS.length) };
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

/** Outfits: the clothing layer over the base body. */
export const OUTFITS = ["Shihakusho", "Captain's haori", "Arrancar whites", "Open jacket", "Quincy coat", "Hollow form"];
/** Accessories, any number of them. */
export const ACCESSORIES: [string, string][] = [
  ["headband", "Headband"], ["scarf", "Scarf"], ["glasses", "Glasses"], ["hairpieces", "Hair pieces"], ["swordback", "Sword on back"],
  ["maskside", "Mask fragment"], ["jawmask", "Jaw mask"], ["hornhelm", "Horned helmet"], ["tearmarks", "Tear marks"], ["cape", "Cape"], ["hat", "Hat"], ["beard", "Beard"],
];
const ALIAS: Record<string, string> = { kenseikan: "hairpieces", bandana: "headband", mask: "maskside", arrancar: "jawmask" };

/** Rects relative to the sprite's top centre (the top of the face is y = 0, feet at y = 27), facing right, in the
 *  proportions of the reference base model: a big round head, a short body, chunky legs. `legs` are drawn before
 *  the bob, `upper` after it. `bob` lifts the upper body (pixels), `lean` tips it forward. */
export function bodyRects(l: Look, cyc = 0, o: BodyOpts = {}, pose?: Pose): { legs: Rect[]; upper: Rect[]; bob: number; lean: number } {
  const gear = new Set([...(l.gear ?? []).map((g) => ALIAS[g] ?? g), ...(o.races?.includes("hollow") ? ["hollow"] : []), ...(o.races?.includes("quincy") ? ["quincy"] : [])]);
  const outfit = l.outfit ?? 0, white = "#f2f2f2", whiteD = "#c9c7c0";
  // the clothing colours of this outfit: top, its shade, its light, trousers, trouser shade, trim
  const base = o.bankai ? shade(l.robe, 0.6) : l.robe;
  const top = outfit === 2 || outfit === 3 ? "#ecebe4" : outfit === 4 ? "#f2f4f8" : outfit === 5 ? "#f0f0f0" : base;
  const topD = shade(top, top === base ? 0.7 : 0.82), topL = shade(top, 1.2);
  const pant = outfit >= 2 ? (outfit === 4 ? "#e8eaf0" : "#e2e0d8") : shade(l.robe, 0.62), pantD = shade(pant, 0.72);
  const trim = outfit >= 2 ? l.sash : white;
  const hr = l.hair, hrD = shade(hr, 0.68), hrL = shade(hr, 1.3), sk = l.skin, skD = shade(sk, 0.82), skDD = shade(sk, 0.68);
  const ps = pose ?? (cyc ? { mode: "walk" as const, phase: Math.asin(Math.max(-1, Math.min(1, cyc))), t: 0 } : IDLE);
  const n = POSE_FRAMES[ps.mode], fr = ps.frame ?? 0, ph = ps.frame !== undefined ? (fr / n) * Math.PI * 2 : ps.phase;
  const s = Math.sin(ph), c2 = Math.cos(ph);

  /** One leg: trouser (hakama) and foot. `dx` forward, `lift` raises the foot, `bend` crouches. */
  const leg = (dx: number, lift: number, col: string, colD: string, bend = 0): Rect[] => {
    const x = Math.round(dx), up = Math.max(0, Math.min(3, Math.round(lift))), b = Math.max(0, Math.round(bend)), fx = x + (lift > 1.5 ? 1 : 0);
    return [[x, 17 + b, 5, 6 - Math.min(2, up), col], [x, 17 + b, 1, 6 - Math.min(2, up), colD], [x + 4, 18 + b, 1, 4, colD],
      [fx, 23 + b - up, 5, 3 - Math.min(2, b), col], [fx, 23 + b - up, 1, 3 - Math.min(2, b), colD],
      [fx, 26 - up, 5, 1, outfit === 5 ? whiteD : sk], [fx + 1, 27 - up, 4, 1, "#3a2a20"]];
  };
  let legs: Rect[] = [], bob = 0, lean = 0, crouch = 0, backArm = 0;
  switch (ps.mode) {
    case "walk": legs = [...leg(-5 + s * 2.5, c2 > 0 ? c2 * 1.8 : 0, pantD, shade(pantD, 0.8)), ...leg(-s * 2.5, c2 < 0 ? -c2 * 1.8 : 0, pant, pantD)]; bob = Math.round(Math.abs(c2) * 0.9); backArm = s * 0.9; break;
    case "run": legs = [...leg(-5 + s * 3.8, c2 > 0 ? c2 * 2.8 : 0, pantD, shade(pantD, 0.8)), ...leg(-s * 3.8, c2 < 0 ? -c2 * 2.8 : 0, pant, pantD)]; bob = Math.round(Math.abs(c2) * 1.4); lean = 1; backArm = s * 1.2; break;
    case "jump": { // crouch, spring, tuck, stretch (as on the sheet)
      if (fr === 0) { legs = [...leg(-6, 0, pantD, pantD, 2), ...leg(1, 0, pant, pantD, 2)]; crouch = 2; backArm = -0.5; }
      else if (fr === 2) { legs = [...leg(-5, 3, pantD, pantD, 2), ...leg(0, 3, pant, pantD, 2)]; bob = -1; lean = 1; backArm = 1; }
      else { legs = [...leg(-6, fr === 1 ? 1 : 0, pantD, pantD), ...leg(1, fr === 1 ? 2 : 1, pant, pantD)]; backArm = -1; }
      break;
    }
    case "fall": legs = [...leg(-7, 1, pantD, pantD), ...leg(2, fr ? 1 : 0.5, pant, pantD)]; backArm = -1.2; break;
    case "dash": legs = [...leg(-8, 0, pantD, pantD), ...leg(-2, 1, pant, pantD)]; lean = 2; backArm = -1.4; break;
    case "hurt": legs = [...leg(-6, 0, pantD, pantD), ...leg(1, 0, pant, pantD, fr === 1 ? 1 : 0)]; lean = -1 - (fr === 1 ? 1 : 0); bob = fr === 1 ? -1 : 0; backArm = -1.4; break;
    case "attack": { // a lunge: front foot forward, back foot braced, body leaning into the cut
      const k = [0, 1, 3, 3, 2, 1][fr] ?? 0;
      legs = [...leg(-6 - k, 0, pantD, pantD), ...leg(1 + k, 0, pant, pantD, k > 1 ? 1 : 0)]; lean = k > 1 ? 2 : 1; crouch = k > 1 ? 1 : 0; backArm = -1.2; break;
    }
    case "ranged": legs = [...leg(-6, 0, pantD, pantD), ...leg(2, 0, pant, pantD)]; lean = fr > 3 ? -1 : 0; backArm = 1.5; break;
    case "block": legs = [...leg(-7, 0, pantD, pantD, 1), ...leg(2, 0, pant, pantD, 1)]; lean = -1; crouch = 1; backArm = 1; break;
    case "death": { // stagger, kneel, fall, lie, fade
      if (fr >= 3) {
        const flat: Rect[] = [[-9, 23, 10, 4, top], [-9, 23, 10, 1, topD], [-15, 21, 7, 6, sk], [-16, 20, 6, 3, hr], [1, 24, 9, 3, pant], [10, 25, 2, 2, sk], [-3, 23, 1, 4, l.sash]];
        return { legs: flat, upper: [], bob: 0, lean: 0 };
      }
      const k = [0, 4, 8][fr] ?? 0;
      legs = [...leg(-6, 0, pantD, pantD, Math.min(3, k)), ...leg(1, 0, pant, pantD, Math.min(3, k))]; bob = -k; lean = fr; backArm = 1; break;
    }
    default: legs = [...leg(-5, 0, pantD, shade(pantD, 0.8)), ...leg(0, 0, pant, pantD)]; bob = fr === 1 || fr === 2 ? 1 : 0; backArm = fr === 2 ? 0.2 : 0; // breathing
  }
  if (crouch) bob -= crouch;
  const up: Rect[] = [], R = (x: number, y: number, w: number, h: number, c: string) => up.push([x, y, w, h, c]);
  const flow = ps.mode === "fall" || ps.mode === "run" || ps.mode === "dash" ? -1 : 0;
  // ---- behind the body: long hair, cape, the far arm
  if (l.style === 2 || l.style === 7) { R(-8 + flow, -1, 4, l.style === 7 ? 17 : 15, hr); R(-8 + flow, -1, 1, 15, hrD); }
  if (l.style === 3) { R(-9 + flow, -2, 3, 3, hr); R(-10 + flow * 2, 1, 3, 8, hr); R(-10 + flow * 2, 1, 1, 8, hrD); }
  if (gear.has("cape") || outfit === 4) { R(-7, 9, 4, outfit === 4 ? 12 : 15, outfit === 4 ? "#e6e8ee" : "#f4f1e8"); R(-8 + flow, 19, 4, 4, outfit === 4 ? "#d6d9e2" : "#e4dfcf"); }
  if (gear.has("swordback")) { R(-6, 4, 1, 1, "#d9b44a"); for (let i = 0; i < 12; i++) R(-6 + Math.floor(i * 0.9), 5 + i, 2, 1, i < 3 ? "#5a1a1a" : "#1a1a22"); }
  const ba = Math.max(-1.5, Math.min(1.5, backArm)), armTop = outfit === 3 || outfit === 2 ? top : top;
  R(Math.round(-6 + ba * 2), 10, 3, 6, shade(armTop, 0.75)); R(Math.round(-6 + ba * 3), 15 + (ba > 1 ? -2 : 0), 3, 2, skD);
  // ---- the torso and its clothing
  R(-5, 9, 10, 8, top); R(-5, 9, 1, 8, topD); R(4, 10, 1, 6, topL); R(-5, 9, 11, 1, topD); // shoulders
  if (outfit === 3) { R(-1, 9, 4, 7, sk); R(0, 11, 2, 1, skD); R(0, 13, 2, 1, skD); R(1, 10, 1, 6, skDD); } // open jacket: chest and stomach
  else if (outfit === 5) { R(-1, 10, 4, 1, l.sash); R(0, 12, 3, 1, l.sash); R(-2, 14, 2, 1, l.sash); R(-5, 8, 11, 2, "#ffffff"); } // markings and a ruff
  else { R(0, 9, 1, 2, trim); R(1, 10, 1, 2, trim); R(2, 11, 1, 3, trim); R(1, 9, 3, 1, outfit < 2 ? white : topD); R(-2, 11, 1, 4, topD); } // the crossed collar
  if (outfit === 2) { R(-3, 8, 7, 2, top); R(-3, 8, 7, 1, topD); } // a high collar
  if (outfit === 4) { R(3, 9, 1, 13, trim); R(-1, 12, 3, 1, trim); R(0, 11, 1, 3, trim); R(-5, 20, 10, 1, trim); R(-5, 16, 10, 5, top); R(-5, 16, 1, 5, topD); } // coat front, cross, long hem
  // sash or belt, its knot hanging
  R(-5, 15, 10, 2, l.sash); R(-5, 16, 10, 1, shade(l.sash, 0.8)); R(3, 15, 2, 4, shade(l.sash, 0.75));
  if (outfit === 1 || gear.has("haori") || (o.haori && !o.bankai)) { // the captain's haori: white, sleeveless coat over the robe, to the knee
    R(-7, 9, 5, 14, "#f4f1e8"); R(-7, 9, 12, 2, "#f4f1e8"); R(4, 10, 2, 11, "#f4f1e8"); R(-7, 22, 5, 1, "#d8d2c0"); R(-6, 12, 1, 8, "#d8d2c0"); R(-3, 11, 1, 10, "#d8d2c0"); R(5, 10, 1, 11, "#d8d2c0");
  } else if (o.armor) { R(-6, 9, 4, 3, "#3a3d4a"); R(3, 9, 3, 3, "#3a3d4a"); R(-6, 9, 4, 1, "#5a5e6e"); }
  if (gear.has("scarf")) { R(-6, 8, 12, 2, "#e8f0e8"); R(-8 + flow, 9, 3, 7, "#e8f0e8"); R(-8 + flow, 9, 1, 7, "#c9d6c9"); }
  if (gear.has("quincy") && outfit !== 4) { R(-1, 12, 3, 1, "#3fa0ff"); R(0, 11, 1, 3, "#3fa0ff"); }
  if (gear.has("hollow")) { R(0, 8, 3, 2, "#000000"); R(-1, 8, 1, 2, "#3a0010"); } // the hole, at the throat
  // ---- neck and the big round head (the reference's proportions)
  R(-1, 7, 3, 2, skD);
  R(-5, -3, 10, 1, sk); R(-6, -2, 12, 9, sk); R(-5, 7, 10, 1, skD); R(-6, -2, 1, 9, skD); R(5, 2, 1, 4, skD);
  R(-3, 3, 2, 2, skD); // the ear
  // ---- hair, by style: a cap over the head, the back of the head, then the style's own shape
  const H = (x: number, y: number, w: number, h: number) => R(x, y, w, h, hr), HD = (x: number, y: number, w: number, h: number) => R(x, y, w, h, hrD);
  /** A stepped pixel spike from a base (x, y) `w` wide, pointing by (dx, dy) per step for `len` steps. */
  const spike = (x: number, y: number, w: number, dx: number, dy: number, len: number) => { for (let k = 0; k < len; k++) { const ww = Math.max(1, Math.round(w * (1 - k / len))); H(Math.round(x + dx * k), Math.round(y + dy * k), ww, 1 + (Math.abs(dy) < 0.5 ? 1 : 0)); } };
  if (l.style !== 4) { H(-6, -5, 12, 3); H(-7, -3, 5, 6); HD(-7, -3, 1, 6); H(-2, -2, 8, 2); H(4, 0, 2, 2); }
  switch (l.style) {
    case 0: // spiky: a big shock of hair with spikes all round, the reference's base hair
      H(-8, -7, 15, 5); H(-9, -4, 3, 6);
      spike(-8, -7, 4, -0.6, -1, 4); spike(-5, -8, 4, -0.2, -1, 5); spike(-1, -8, 4, 0.2, -1, 5); spike(3, -7, 4, 0.7, -1, 4); spike(5, -5, 3, 1, -0.4, 4);
      spike(-9, -2, 3, -1, -0.3, 3); spike(-9, 1, 3, -1, 0.3, 3); spike(4, -2, 3, 0.6, 1, 4); spike(1, -2, 3, 0.2, 1, 2); spike(-2, -2, 2, 0, 1, 1);
      HD(-8, -3, 1, 4); HD(-1, -3, 1, 2); HD(3, -4, 1, 2); break;
    case 1: H(5, -3, 2, 2); HD(0, -2, 1, 1); H(-7, 3, 3, 2); break; // short and neat
    case 2: H(-7, 3, 3, 6); H(4, 0, 2, 4); break; // long
    case 3: H(3, -3, 2, 2); break; // ponytail (the tail is behind)
    case 5: H(-7, 3, 4, 6); H(4, 0, 2, 7); H(1, -1, 1, 4); HD(-7, 8, 4, 1); break; // bob, a strand between the eyes
    case 6: H(-6, -8, 8, 3); spike(-6, -9, 5, -0.5, -1, 6); spike(-3, -9, 5, 0.2, -1, 7); spike(0, -9, 4, 0.8, -1, 5); spike(-8, -7, 3, -1, -0.2, 3); HD(-6, -8, 1, 3); break; // a high spiky tuft
    case 7: H(-7, 3, 3, 8); H(4, 0, 2, 8); H(2, -1, 1, 3); break; // long, framing the face
    case 8: H(-7, -6, 10, 2); H(-8, -4, 3, 3); H(3, 0, 1, 4); break; // swept back, one strand down
    case 9: H(-8, -7, 13, 5); spike(-8, -6, 4, -1, -0.6, 5); spike(-5, -8, 4, -0.8, -1, 5); spike(-1, -8, 4, -0.4, -1, 5); spike(3, -7, 3, 0.4, -1, 4); spike(-8, -2, 3, -1, 0, 4); spike(4, -2, 2, 0.6, 1, 3); break; // wild, swept back
    default: break; // bald
  }
  if (l.style !== 4) { R(-4, -5, 6, 1, hrL); R(-1, -4, 3, 1, hrL); } // light on the hair
  // ---- headgear
  if (gear.has("hairpieces")) { R(-4, -6, 1, 4, white); R(-1, -6, 1, 4, white); R(-5, -5, 7, 1, "#d9dde6"); }
  if (gear.has("headband")) { R(-6, -3, 12, 2, white); R(-6, -2, 12, 1, "#d6d6d6"); R(-9 + flow, -2, 3, 4, white); }
  if (gear.has("hat")) { R(-8, -4, 16, 2, "#3f6a3a"); R(-5, -9, 11, 5, "#3f6a3a"); R(-5, -5, 11, 1, white); R(-5, -9, 11, 1, "#5a8a52"); }
  if (gear.has("hornhelm")) { R(-6, -6, 8, 4, "#f4f4f8"); R(-6, -3, 3, 4, "#f4f4f8"); R(-6, -6, 8, 1, "#c9c9d2"); for (let i = 0; i < 5; i++) R(-2 - i, -7 - i * 2, 2, 2, "#f4f4f8"); }
  // ---- the face: two eyes (3/4 view), brows, a mouth
  const blink = (ps.mode === "idle" || ps.mode === "walk") && ps.frame === 3;
  const hurtFace = ps.mode === "hurt" || ps.mode === "death";
  if (blink || hurtFace) { R(1, 3, 3, 1, "#000000"); R(-2, 3, 2, 1, "#000000"); }
  else { R(1, 1, 3, 3, "#000000"); R(2, 1, 1, 1, "#ffffff"); R(-2, 1, 2, 3, "#000000"); R(-2, 1, 1, 1, "#8a8a8a"); }
  R(1, 0, 3, 1, hrD); R(-2, 0, 2, 1, hrD); // brows
  R(5, 4, 1, 1, skDD); // the nose tip
  R(2, 5, 2, 1, ps.mode === "attack" || ps.mode === "hurt" ? "#7a2a2a" : skDD);
  if (gear.has("tearmarks")) { R(1, 4, 1, 3, "#3aa36a"); R(-2, 4, 1, 3, "#3aa36a"); }
  if (gear.has("glasses")) { R(0, 0, 5, 1, "#c3c9d4"); R(0, 0, 1, 4, "#c3c9d4"); R(4, 0, 1, 4, "#c3c9d4"); R(0, 3, 5, 1, "#c3c9d4"); R(-3, 1, 3, 1, "#c3c9d4"); }
  if (gear.has("beard")) { R(-3, 5, 9, 5, white); R(0, 10, 4, 3, white); R(5, 4, 1, 2, white); }
  if (gear.has("maskside") || gear.has("hollow")) { R(-6, -2, 4, 7, "#f4f4f8"); R(-6, 1, 4, 1, "#c8102e"); R(-5, 5, 3, 1, "#f4f4f8"); R(-6, -2, 1, 7, "#c9c9d2"); }
  if (gear.has("jawmask")) { R(1, 5, 5, 3, "#f4f4f8"); R(1, 7, 5, 1, "#b9b9c4"); for (let i = 0; i < 3; i++) R(2 + i * 2, 5, 1, 1, "#7a7a86"); }
  return { legs, upper: up, bob, lean };
}

/** The pixel buffer of a whole character in one pose, with a dark one-pixel outline, as on the reference.
 *  Origin (ox, oy) is the sprite's top centre (head top at y = 0). */
export interface Sprite { w: number; h: number; data: Uint8ClampedArray<ArrayBuffer>; ox: number; oy: number }
export function spritePix(l: Look, o: BodyOpts, pose: Pose): Sprite {
  const b = bodyRects(l, 0, o, pose), W = 40, H = 46, ox = 20, oy = 15;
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
