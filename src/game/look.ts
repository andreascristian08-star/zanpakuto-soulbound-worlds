// The universal character base model, after the "Character Base Model (Terraria Style)" reference sheet.
// One body (head, torso, legs, a far arm) and layers on top of it: hair, clothing/robe, belt or sash,
// haori or cape, accessories and race features (a Hollow's mask fragment and hole, a Quincy's cross).
// Every character in the game is built from it: the player, other players, NPCs and the creator preview.
// bodyRects is the single source; the engine rasterises it with a dark outline (spritePix) and caches the frames.

export interface Look {
  hair: string; style: number; skin: string; robe: string; sash: string;
  /** Cosmetic pieces for players and NPCs. Player choices are validated by LookSchema. */
  gear?: string[] | undefined;
}
export const HAIR_COLORS = ["#e8712a", "#1a1a22", "#e9e9f0", "#b3202c", "#7a4a2a", "#f1d67a", "#3d2a55", "#2f6f8f", "#ff8fc0", "#3fae6a", "#ff8624", "#242333", "#bc193d", "#191928", "#714536", "#cec2ec", "#469ff3", "#e6d7f4"];
export const HAIR_STYLES = ["Spiky", "Short", "Long", "Ponytail", "Bald", "Bob", "Pineapple", "Noble", "Swept", "Wild", "Fringe", "Mane"];
export const SKINS = ["#f8dcc0", "#f1c9a5", "#c98f62", "#ac704e", "#8a5a3c", "#5c3a26"];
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

// Each row is one pixel high. Dots are gaps, d/m/h are shadow, base and highlight.
// The fringe covers the forehead but leaves the eye at (3,4) clear.
const cuts: Record<number, string[]> = {
  0: [
    "........m....m", "....m..mmm..mm", "...mmmmhmmmmmmm", ".mmmmhhmmmmmmhmm",
    "..mhhmmmmmmmmmm.m", ".mmmmmmmmmmmmmmmm", "dmmmmmmmmmmdmmmm", ".dmmmdmmmmd..mm",
    "ddmmmdmmdm...dm", ".ddmmdmd.d....d", "..ddmdm", "..d.d.d",
  ],
  1: [
    "", "......mmmmmm", "....mmhhmmmmm", "...mhhmmmmmmmm", "..mmmmmmmmmmmmm",
    "..mmmmmmmmmmmmm", "..dmmmmmddmmmmd", "..dmmmdmd...dm", "...dmmd......d", "...ddd",
  ],
  5: [
    ".......mmmmm", ".....mmmmmmmm", "....mmhhhmmmmm", "...mmhhmmmmmmmm", "..mmmmmmmmmmmmmm",
    "..mmmmmmmmmmmmmm", ".dmmmmmmmmmmmmmm", ".dmmmmdmmmd..mmm", "..dmmmdmmd...dmm",
    "..ddmmdm.d...dmm", "...ddmd..d...dm", "....ddd..d...dd", ".....d.......d",
  ],
  6: [
    ".....mmmm", "....mmhhmmmm", "...mmhmmmmmmmm", "...mmmmmmmmmmmm", "..dmmmmmmmmmmmm",
    "..ddmmmmmmmmmmm", "...dmmdddddmmm", "...dmm.......d", "....dm", "....dd",
  ],
  7: [
    "......mmmmmm", "....mmmmmmmmmm", "...mmhhmmmmmmmm", "..mmhhmmmmmmmmmm", "..mmmmmmmmmmmmmm",
    "..mmmmmmmmmmdmmm", "..mmmmmmmmd..mmm", "..dmmmmmd....dmm", "..dmmmmd.....dmm", "..dmmmd......dmm",
    ".ddmmmd......dmm", ".dmmmd.......dm", "ddmmd........dd", ".ddd..........d",
  ],
  8: [
    ".....mmm.mmm", "...mmmmmmmmmm", "..mmhhmmmmmmmm", ".mmhhmmmhhmmmmmm", ".mmmmmmmmmmmmmmmm",
    ".dmmmmmmmmmmmmmm", "..dmmmmddmm..mm", "..dmmmd..dm..dm", "...dmmd...m..d", "...ddmd...d", "....dd",
  ],
  9: [
    "...m...mm...m", "..mmm..mmm.mmm.m", "...mmmmmhhmmmmmm", ".mmmhmmmmmmmhmm", "..mmmhhmmmmmmmmmm",
    "mmmmmmmmmmmmmmmmm", "..mmmmmdmmmmdmmm", ".dmmmdmm.md..mm", "ddmmmdm..d...dm", "..dmmdd.......d", ".ddmd", "...d",
  ],
  10: [
    ".......mmmm", ".....mmmmmmmm", "....mmhhhhhmmm", "...mmhhhhmmmmmm", "..mmhhmmmmmmmmmm",
    "..mmmmmmmmmmmmmm", "..mmmmmmmmmmmmmm", "..dmmdmmmdmmmdmm", "..dmmdmmd.mm.dmm", "...dmdmd..d..dm", "....dd.d.....d",
  ],
};
function paintHair(out: Rect[], style: number, hair: string) {
  if (style === 4) return;
  const colors = { d: shade(hair, 0.64), m: hair, h: tint(hair, 0.16) };
  const rows = cuts[style] ?? cuts[style === 2 || style === 11 ? 7 : 1]!;
  rows.forEach((row, i) => {
    for (const part of row.matchAll(/d+|m+|h+/g)) {
      out.push([part.index - 8, i - 5, part[0].length, 1, colors[part[0][0] as keyof typeof colors]]);
    }
  });
}
function tint(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  return "#" + [16, 8, 0].map(s => {
    const v = (n >> s) & 255;
    return Math.round(v + (255 - v) * amount).toString(16).padStart(2, "0");
  }).join("");
}

export interface BodyOpts { armed?: boolean; armor?: boolean; haori?: boolean; bankai?: boolean; races?: string[] }

/** Rects relative to the sprite's top centre, facing right. `legs` are drawn before the bob, `upper` after it.
 *  `bob` lifts the upper body (pixels), `lean` tips it forward. */
export function bodyRects(l: Look, cyc = 0, o: BodyOpts = {}, pose?: Pose): { legs: Rect[]; upper: Rect[]; bob: number; lean: number } {
  const gear = new Set([...(l.gear ?? []), ...(o.races?.includes("hollow") ? ["hollow"] : []), ...(o.races?.includes("quincy") ? ["quincy"] : [])]);
  const robe = o.bankai ? shade(l.robe, 0.6) : l.robe, robeD = shade(robe, 0.7), robeL = shade(robe, 1.25);
  const pant = shade(l.robe, 0.95), pantD = shade(l.robe, 0.71), white = "#f2f2f2", hr = l.hair, hrD = shade(hr, 0.7), skinD = shade(l.skin, 0.82);
  const ps = pose ?? (cyc ? { mode: "walk" as const, phase: Math.asin(Math.max(-1, Math.min(1, cyc))), t: 0 } : IDLE);
  const n = POSE_FRAMES[ps.mode], fr = ps.frame ?? 0, ph = ps.frame !== undefined ? (fr / n) * Math.PI * 2 : ps.phase;
  const s = Math.sin(ph), c2 = Math.cos(ph);

  /** One leg of the hakama: wide trouser, then the sandal. `dx` forward, `lift` raises the foot, `bend` shortens it (crouch). */
  const leg = (dx: number, lift: number, col: string, colD: string, bend = 0): Rect[] => {
    const x = Math.round(dx), up = Math.max(0, Math.round(lift)), b = Math.round(bend);
    const rows: Rect[] = [];
    const end = 26 - up;
    const hip = x < -2 ? -4 : 0;
    const fold = tint(col, 0.1);
    for (let y = 18; y <= end; y++) {
      const t = (y - 18) / (end - 18);
      const start = Math.round(hip + (x - hip) * t + (b + up) * Math.sin(t * Math.PI));
      const w = y < 22 ? 5 : 6;
      rows.push([start, y, w, 1, col], [start, y, 1, 1, colD], [start+2, y, 1, 1, fold]);
    }
    rows.push([x+1, end, 4, 1, "#bbb3bb"], [x+1, end+1, 5, 1, white], [x+5,end+1,1,1,"#b28e72"]);
    return rows;
  };
  let legs: Rect[] = [], bob = 0, lean = 0, crouch = 0, backArm = 0; // backArm: -1 back, 0 down, 1 forward
  switch (ps.mode) {
    case "walk": legs = [...leg(-6 + s * 3.5, c2 > 0 ? c2 * 1.6 : 0, pantD, pantD), ...leg(1 - s * 3.5, c2 < 0 ? -c2 * 1.6 : 0, pant, pantD)]; bob = Math.round(Math.abs(c2) * 0.9); backArm = s * 0.8; break;
    case "run": legs = [...leg(-6 + s * 5.5, c2 > 0 ? c2 * 2.6 : 0, pantD, pantD), ...leg(1 - s * 5.5, c2 < 0 ? -c2 * 2.6 : 0, pant, pantD)]; bob = Math.round(Math.abs(c2) * 1.4); lean = 1; backArm = s; break;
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
    default: legs = [...leg(-8, 0, pant, pantD), ...leg(1, 0, pant, pantD)]; bob = fr === 1 || fr === 2 ? 1 : Math.sin(ps.t * 2.4) > 0.55 && ps.frame === undefined ? 1 : 0; // breathing
  }
  if (crouch) bob -= crouch;
  const upper: Rect[] = [];
  const flow = ps.mode === "fall" || ps.mode === "run" || ps.mode === "dash" ? -1 : 0; // long hair streams in the wind
  const ink = "#0e0c14", pale = "#fcf9ff", pearl = "#c7bed7", blue = "#428de1";
  const coat = gear.has("haori") || (o.haori && !o.bankai);
  const skull = gear.has("skull"), jaw = gear.has("arrancar"), horn = gear.has("horn");
  const sleeve = coat ? pale : robe, sleeveD = shade(sleeve, 0.77);
  const u = (x: number, y: number, w: number, h: number, color: string) => upper.push([x,y,w,h,color]);
  // Back layers fan out behind the shoulder, leaving the arms and belt readable.
  if ([2,7,11].includes(l.style)) {
    const length = l.style === 11 ? 21 : l.style === 7 ? 12 : 15;
    for (let i = 0; i < length; i++) {
      const x = -6 - Math.floor(i * (l.style === 11 ? 0.38 : 0.22)) + flow;
      u(x, i + 3, i > length - 4 ? 2 : 5, 1, hrD);
      u(x, i + 3, i > length - 4 ? 1 : 3, 1, hr);
      if (l.style === 11 && i % 5 === 2) u(x - 2, i + 3, 3, 1, hr);
    }
  }
  if (l.style === 3 || l.style === 6) {
    const tall = l.style === 6, y = tall ? -5 : 0;
    u(-9, y, 6, 3, hrD); u(-10, y - 1, 5, 3, hr); u(-13,y+1,5,1,hr); u(-12,y+3,4,1,hrD); u(-8, y - 2, 2, 2, hr);
    u(-11 + flow, y + 2, 5, 3, hr); u(-12 + flow, y + 4, 3, 2, hrD);
    if (tall) { u(-11, -6, 3, 1, hr); u(-8, -2, 2, 5, hr); u(-10, 2, 3, 2, hrD); }
    else { u(-10 + flow, 5, 3, 6, hr); u(-11 + flow, 10, 2, 3, hrD); }
  }
  if (gear.has("cape") || gear.has("mantle") || coat || skull) {
    for (let i = 0; i < 16; i++) {
      const x = -5 + flow - Math.floor(i * i / 47);
      u(x, 10+i, 5, 1, gear.has("mantle") ? blue : pearl);
      u(x+1, 10+i, 3, 1, gear.has("mantle") ? robe : pale);
    }
  }
  // Free sleeve, bent at the elbow. The engine supplies the weapon arm while holding an item.
  const swing = Math.round(backArm * 3);
  for (let i = 0; i < 6; i++) {
    const x = -5 - Math.floor(i/2) + Math.round(swing*i/5);
    u(x, 11+i, 4, 1, sleeveD); u(x+1, 11+i, 3, 1, sleeve);
  }
  u(-7+swing, 16, 4, 1, ink);

  // Wrap collar, diagonal seam and knotted belt.
  u(-4, 11, 10, 7, robeD); u(-3, 10, 8, 8, robe);
  u(-3, 11, 2, 5, tint(robe, 0.1)); u(4, 12, 1, 5, robeL);
  u(-1, 9, 5, 3, skinD); u(0, 10, 4, 2, l.skin);
  u(-2, 10, 2, 2, white); u(0, 12, 2, 1, white); u(2, 13, 1, 2, white);
  u(4, 11, 1, 2, white); u(3, 13, 1, 1, robeD); u(1, 15, 1, 2, robeD);
  if (coat || jaw || skull) {
    u(-2, 10, 7, 7, jaw ? l.skin : robe);
    if (coat) { u(0,10,4,2,l.skin); u(1,12,2,1,skinD); u(1,13,1,4,robeD); }
    u(-4, 10, 3, 11, sleeve); u(4, 10, 2, 10, sleeve);
    u(-2, 11, 1, 9, sleeveD); u(-5, 19, 3, 4, sleeve);
    u(-7, 22, 4, 2, sleeve); u(-8, 24, 4, 1, sleeveD);
    if (jaw) { u(-3, 11, 2, 6, "#1d3e72"); u(4, 11, 1, 6, "#1d3e72"); u(0, 15, 3, 1, skinD); }
    if (skull) { u(-4, 10, 9, 2, l.sash); u(-3, 12, 2, 2, l.sash); }
  }
  if (gear.has("quincy")) {
    u(-3,10,8,2,robe); u(-3,11,8,1,l.sash); u(1,12,1,5,robeD);
    u(0, 13, 3, 1, blue); u(1, 12, 1, 4, blue); u(1,13,1,1,pale);
    if (gear.has("mantle")) { u(-5, 10, 11, 2, "#314d87"); u(-5,12,6,1,l.sash); }
  }
  if (gear.has("hollow")) { u(0, 11, 3, 3, ink); u(0, 11, 3, 1, horn ? "#326457" : "#562339"); }
  u(-4,17,10,2,shade(l.sash,0.73)); u(-4,17,10,1,l.sash);
  u(1,17,2,2,tint(l.sash,0.23)); u(3,19,1,2,l.sash);
  if (l.style === 5) { u(-3,19,2,2,l.sash); u(-5,21,3,2,l.sash); }
  if (o.armor && !coat) { u(-5,10,4,3,"#414359"); u(-5,10,4,1,"#757d95"); u(4,11,2,2,"#414359"); }
  if (gear.has("scarf")) {
    u(-6,9,12,3,"#97bdcb"); u(-5,9,10,2,"#e1fbff"); u(-3,11,7,1,"#c0e8ed");
    u(-8+flow,10,4,2,"#c0e8ed"); u(-10+flow,12,3,1,"#e1fbff");
  }
  u(-8+swing, 16, 4, 1, jaw ? "#1d3e72" : skull ? l.sash : sleeveD);
  u(-8+swing, 17, 4, 3, skinD); u(-7+swing, 17, 3, 2, l.skin);
  u(-4+swing, 17, 1, 3, ink);
  if (coat) { u(4,19,2,5,pearl); u(5,20,2,5,pale); u(6,24,2,2,pearl); }
  if (!o.armed) {
    const reach = ps.mode === "ranged" ? 5 : ps.mode === "attack" ? [0,2,5,6,4,1][fr]! : ps.mode === "block" ? 2 : 0;
    for (let i=0; i<6; i++) {
      const dx = Math.round(i * reach / 5), dy = Math.round(i * (6-reach) / 6);
      u(5+dx,11+dy,3,2,sleeveD); u(5+dx,11+dy,2,1,sleeve);
    }
    u(5+reach,17-reach,3,3,skinD); u(5+reach,17-reach,2,2,l.skin);
  }
  // Rounded, three-quarter head with a stepped chin and cheek.
  u(-3,-1,7,11,ink); u(-5,1,11,7,skinD); u(-4,0,9,8,l.skin);
  u(-3,7,8,2,skinD); u(-1,7,6,2,l.skin); u(0,9,4,1,skinD);
  u(-4,5,3,2,skinD); u(-3,5,2,1,l.skin); u(5,3,1,4,l.skin);
  u(1,7,3,1,tint(l.skin,0.12));
  paintHair(upper,l.style,hr);
  const blink = ps.mode === "idle" && (ps.frame === 3 || (ps.frame === undefined && ps.t % 3.4 > 3.27));
  const shut = blink || ps.mode === "hurt" || ps.mode === "death" || l.style === 10;
  u(2,shut ? 5 : 3,3,1,ink);
  if (!shut) { u(3,4,1,3,ink); u(2,4,1,2,horn ? "#4adfa0" : pale); }
  if (gear.has("kenseikan")) { u(-5,-3,3,1,pale); u(-2,-4,5,1,pale); u(3,-3,2,2,pale); }
  if (gear.has("bandana")) { u(-6,0,13,3,pearl); u(-4,0,11,2,pale); u(-6,1,2,3,pale); }
  if (gear.has("hat")) { u(-8,0,16,2,"#3f6a3a"); u(-5,-5,11,5,"#3f6a3a"); u(-5,-3,11,1,white); }
  if (gear.has("glasses")) { u(0,3,6,1,"#859cbd"); u(1,4,1,2,pale); u(5,4,1,2,pale); u(1,6,5,1,"#859cbd"); }
  if (gear.has("beard")) { u(-2,7,7,5,white); u(0,12,3,3,white); }
  if (horn || skull) {
    u(0,-4,6,2,pale); u(3,-3,4,4,pale); u(5,-6,3,5,pale); u(5,-8,2,3,pale);
    u(4,-9,2,2,pale); u(5,-4,1,3,pearl); u(5,0,2,3,pale);
    if (horn) { u(2,0,2,2,pale); u(3,6,1,3,"#277056"); }
    else {
      u(-6,-5,7,3,pale); u(-9,-7,5,3,pale); u(-10,-9,2,4,pale);
      u(-4,-2,10,9,pale); u(-6,0,4,3,pearl); u(-5,-1,5,2,pale); u(-4,-3,5,1,pearl); u(2,-1,2,1,pearl); u(3,0,2,1,pearl); u(-3,4,2,2,pearl); u(-1,6,7,4,pearl); u(-2,2,4,2,ink); u(0,3,3,2,ink);
      u(4,2,2,3,ink); u(1,3,1,1,"#ff4530"); u(-1,6,7,3,ink);
      for (const x of [0,2,4]) { u(x,6,1,2,pale); u(x+1,8,1,2,pale); }
    }
  } else if (jaw) {
    u(-3,6,4,2,pearl); u(-2,7,5,2,pale); u(1,8,5,2,pale);
    for (const x of [1,3,5]) u(x,7,1,2,pearl);
  } else if (gear.has("hollow") || gear.has("mask")) {
    u(-5,0,3,6,pale); u(-5,2,3,1,"#c8102e"); u(-4,5,3,2,pearl);
  }
  // Keep coat tails and hair above the floor as the shoulders drop to a kneel.
  if (bob < 0) {
    for (const rect of upper) rect[3] = Math.max(0, Math.min(rect[3], 28 + bob - rect[1]));
  }
  return { legs, upper, bob, lean };
}

/** The pixel buffer of a whole character in one pose, with a dark one-pixel outline, as on the reference.
 *  Origin (ox, oy) is the sprite's top centre (head top at y = 0). */
export interface Sprite { w: number; h: number; data: Uint8ClampedArray<ArrayBuffer>; ox: number; oy: number }
export function spritePix(l: Look, o: BodyOpts, pose: Pose): Sprite & { bob: number; lean: number } {
  const b = bodyRects(l, 0, o, pose), W = 40, H = 46, ox = 20, oy = 13;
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
  return { w: W, h: H, data, ox, oy, bob: b.bob, lean: b.lean };
}
