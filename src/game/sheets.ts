// Boss sprites cut straight from the owner's own reference sheets (public/bosses/*.png + *.json, made by the
// cutting script from the sheets they supplied). Each atlas holds every frame of one character; the JSON says where
// each frame sits and where its feet are. Loaded once, in the browser only: until a sheet has loaded (and in the
// headless tests) the engine falls back to the hand-drawn frames in bosses.ts / hollows.ts.

export type SheetName = "kyoru" | "menos" | "girl" | "fischer1" | "fischer2";
export interface SheetFrame { img: HTMLImageElement; sx: number; sy: number; sw: number; sh: number; ax: number; ay: number }
interface Rect { x: number; y: number; w: number; h: number; ax: number; ay: number }

/** How big each character stands in the world: the height (in world pixels) its first idle frame is drawn at. */
export const SHEET_HEIGHT: Record<SheetName, number> = { menos: 440, kyoru: 66, girl: 30, fischer1: 70, fischer2: 64 };

const sheets = new Map<string, { img: HTMLImageElement; meta: Record<string, Rect[]> | null; ready: boolean }>();

function load(name: string) {
  let s = sheets.get(name);
  if (s || typeof document === "undefined" || typeof Image === "undefined") return s;
  const img = new Image();
  s = { img, meta: null, ready: false };
  sheets.set(name, s);
  const entry = s;
  img.onload = () => { if (entry.meta) entry.ready = true; };
  img.src = `/bosses/${name}.png`;
  fetch(`/bosses/${name}.json`).then((r) => (r.ok ? r.json() : null)).then((m: Record<string, Rect[]> | null) => {
    entry.meta = m;
    if (m && img.complete && img.naturalWidth > 0) entry.ready = true;
  }).catch(() => { /* stays on the hand-drawn frames */ });
  return s;
}

/** Start loading every sheet (called once the game is on screen). */
export function preloadSheets() { for (const n of ["kyoru", "menos", "girl", "fischer1", "fischer2", "fischer_mask"]) load(n); for (const a of ART) loadArt(a); }

/** How many frames a sheet has for an animation (0: none, or not loaded yet). */
export function sheetCount(name: SheetName, anim: string) { const s = load(name); return s?.ready ? s.meta?.[anim]?.length ?? 0 : 0; }

/**
 * One frame. `f` counts in the engine's own frame numbering out of `of` frames; the sheet may hold a different number
 * of frames for that animation, so it is mapped across (frame 3 of 6 is frame 2 of 5 on a sheet with 5).
 */
export function sheetFrame(name: SheetName, anim: string, f: number, of?: number): SheetFrame | null {
  const s = load(name);
  if (!s?.ready || !s.meta) return null;
  const list = s.meta[anim];
  if (!list || list.length === 0) return null;
  const n = list.length, i = of && of !== n ? Math.min(n - 1, Math.floor((f / of) * n)) : ((f % n) + n) % n;
  const r = list[i]!;
  return { img: s.img, sx: r.x, sy: r.y, sw: r.w, sh: r.h, ax: r.ax, ay: r.ay };
}

/** The scale that makes a character its world height (from its first idle frame). */
export function sheetScale(name: SheetName) {
  const s = load(name), first = s?.meta?.["idle"]?.[0];
  return first ? SHEET_HEIGHT[name] / first.h : 1;
}

/** Draw a frame with its feet at (x, y), facing f (the sheets face right). */
export function drawSheet(c: CanvasRenderingContext2D, fr: SheetFrame, x: number, y: number, f: number, scale: number) {
  c.save();
  c.translate(x, y); c.scale((f || 1) * scale, scale);
  c.imageSmoothingEnabled = scale < 1; // shrinking: smooth; enlarging: keep the pixels crisp
  c.drawImage(fr.img, fr.sx, fr.sy, fr.sw, fr.sh, -fr.ax, -fr.ay, fr.sw, fr.sh);
  c.restore();
}

// ---------- painted art for the cinematics (whole pictures from the sheets, not cut out) ----------
const ART = ["art_girl", "art_hollow", "art_awakened"] as const;
export type ArtName = (typeof ART)[number];
const arts = new Map<string, HTMLImageElement>();
function loadArt(name: string) {
  let im = arts.get(name);
  if (im || typeof Image === "undefined") return im;
  im = new Image(); im.src = `/bosses/${name}.png`; arts.set(name, im);
  return im;
}
export function art(name: ArtName): HTMLImageElement | null { const im = loadArt(name); return im && im.complete && im.naturalWidth > 0 ? im : null; }

/** The six panels of Grand Fischer pulling off his mask, in order. */
export function maskPanel(i: number): SheetFrame | null {
  const s = load("fischer_mask");
  const list = s?.ready ? s.meta?.["mask"] : undefined;
  const r = list?.[Math.max(0, Math.min(list.length - 1, i))];
  return r && s ? { img: s.img, sx: r.x, sy: r.y, sw: r.w, sh: r.h, ax: 0, ay: 0 } : null;
}
export const MASK_PANELS = 6;
