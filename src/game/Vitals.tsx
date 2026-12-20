// Life as a row of pixel hearts, and reiatsu as a bar of restless, steaming spirit energy. Both are small canvases
// with their own animation loop: hearts bob when idle, flash and shed pieces when hurt, pop when they fill again, and
// beat fast when life runs low; reiatsu ripples, flows and lets off wisps like steam (it is unseen energy, after all).
// They only read the numbers they are given; nothing here touches the game.
import { useEffect, useRef } from "react";

/** How much life one heart holds: 10, or more for big life pools, so there are never more than 20 hearts. */
export const heartSize = (max: number) => (max <= 200 ? 10 : max / 20);

const HEART = [".XX...XX.", "XXXX.XXXX", "XXXXXXXXX", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X...."];
const HW = 9, HH = 8, PX = 2, GAP = 2, PER_ROW = 10;
const inHeart = (x: number, y: number) => HEART[y]?.[x] === "X";
/** The heart pictures, drawn once: full, empty, drained (two flashes), hurt (pale), and the outline. */
let heartSprites: Record<"full" | "empty" | "ghostA" | "ghostB" | "hurt" | "line", HTMLCanvasElement> | null = null;
function sprites() {
  if (heartSprites || typeof document === "undefined") return heartSprites;
  const make = (pick: (x: number, y: number) => string | null) => {
    const cv = document.createElement("canvas"); cv.width = (HW + 2) * PX; cv.height = (HH + 2) * PX; const g = cv.getContext("2d")!;
    for (let y = -1; y <= HH; y++) for (let x = -1; x <= HW; x++) { const col = pick(x, y); if (col) { g.fillStyle = col; g.fillRect((x + 1) * PX, (y + 1) * PX, PX, PX); } }
    return cv;
  };
  const body = (f: (x: number, y: number) => string) => make((x, y) => (inHeart(x, y) ? f(x, y) : null));
  heartSprites = {
    line: make((x, y) => (!inHeart(x, y) && [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => inHeart(x + dx!, y + dy!)) ? "#1a0408" : null)),
    full: body((x, y) => (x <= 2 && y <= 2 && x + y <= 3 ? "#ffc2cc" : x >= 6 || y >= 5 ? "#a8122a" : "#e0243c")),
    empty: body((_, y) => (y <= 1 ? "#4a1420" : "#30101a")),
    ghostA: body(() => "#ffffff"), ghostB: body(() => "#ffb3bf"), hurt: body(() => "#ffe0e6"),
  };
  return heartSprites;
}

/** The bars redraw at most this often (ms): smooth enough to read, light on the frame. */
const STEP_MS = 33;
/** Set up a canvas for crisp pixels at the screen's density; returns its 2D context scaled to CSS pixels. */
function prep(cv: HTMLCanvasElement, w: number, h: number) {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext("2d"); if (!c) return null;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = false; c.clearRect(0, 0, w, h);
  return c;
}

export function HeartBar({ hp, max }: { hp: number; max: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const val = useRef({ hp, max });
  val.current = { hp, max };
  const per = heartSize(max), n = Math.max(1, Math.min(20, Math.ceil(max / per))), rows = Math.ceil(n / PER_ROW);
  const W = PER_ROW * (HW * PX + GAP) + 4, H = rows * (HH * PX + GAP + 2) + 4;
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let raf = 0, last = performance.now(), ghost = val.current.hp, ghostWait = 0, prev = val.current.hp;
    const pops: number[] = [], shake: number[] = [];
    const shards: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
    const frame = (now: number) => {
      if (now - last < STEP_MS) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const { hp: h, max: m } = val.current, per2 = heartSize(m), count = Math.max(1, Math.min(20, Math.ceil(m / per2)));
      // what changed since the last frame: a blow (hearts flash, shake, break) or healing (hearts pop)
      if (h < prev - 0.01) {
        const from = Math.ceil(prev / per2) - 1, to = Math.max(0, Math.ceil(h / per2) - 1);
        for (let i = to; i <= from && i < count; i++) shake[i] = 0.35;
        for (let i = Math.ceil(h / per2); i < Math.ceil(prev / per2) && i < count; i++) { // whole hearts lost: they burst into shards
          const hx = 2 + (i % PER_ROW) * (HW * PX + GAP) + HW, hy = 2 + Math.floor(i / PER_ROW) * (HH * PX + GAP + 2) + HH;
          for (let k = 0; k < 5; k++) shards.push({ x: hx, y: hy, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40, life: 0.6 });
        }
        ghostWait = 0.45; ghost = Math.max(ghost, prev);
      } else if (h > prev + 0.01) {
        for (let i = Math.floor(prev / per2); i < Math.ceil(h / per2) && i < count; i++) pops[i] = 0.28;
        if (ghost < h) ghost = h;
      }
      prev = h;
      if ((ghostWait -= dt) <= 0) ghost = Math.max(h, ghost - m * 0.35 * dt); // the lost life drains away a moment after the blow
      const c = prep(cv, W, H); if (!c) { raf = requestAnimationFrame(frame); return; }
      const low = h > 0 && h / Math.max(1, m) <= 0.3, t = now / 1000, beat = low ? Math.max(0, Math.sin(t * 7.5)) ** 6 : 0;
      for (let i = 0; i < count; i++) {
        const col = i % PER_ROW, row = Math.floor(i / PER_ROW);
        const fill = Math.max(0, Math.min(1, (h - i * per2) / per2)), gfill = Math.max(0, Math.min(1, (ghost - i * per2) / per2));
        const sk = shake[i] ?? 0, pp = pops[i] ?? 0;
        let ox = 2 + col * (HW * PX + GAP), oy = 2 + row * (HH * PX + GAP + 2) + Math.round(Math.sin(t * 2.2 + i * 0.55) * (low ? 0 : 1)); // a slow wave along the row
        if (sk > 0) { ox += Math.round((Math.random() - 0.5) * 3); oy += Math.round((Math.random() - 0.5) * 2); }
        if (low) { ox += Math.round((Math.random() - 0.5) * 1.2); }
        const sc = 1 + pp * 1.1 + beat * 0.12, cx = ox + (HW * PX) / 2, cy = oy + (HH * PX) / 2;
        c.save(); c.translate(cx, cy); c.scale(sc, sc); c.translate(-cx, -cy);
        const sp = sprites(); if (!sp) { c.restore(); continue; }
        const ex = ox - PX, ey = oy - PX, sw = (HW + 2) * PX, sh = (HH + 2) * PX, cut = (f: number) => Math.round(PX + f * HW * PX); // pictures include a one-pixel border
        c.drawImage(sp.line, ex, ey); c.drawImage(sp.empty, ex, ey);
        if (gfill > fill) { const g2 = cut(gfill); c.drawImage(Math.floor(t * 12) % 2 ? sp.ghostA : sp.ghostB, 0, 0, g2, sh, ex, ey, g2, sh); } // the drained part, flashing
        if (fill > 0) { const f2 = cut(fill); c.drawImage(sk > 0.2 ? sp.hurt : sp.full, 0, 0, f2, sh, ex, ey, f2, sh); }
        void sw;
        if (pp > 0) { c.fillStyle = `rgba(255,255,255,${pp * 3})`; c.fillRect(ox + 2 * PX, oy - 2, PX, PX); c.fillRect(ox + 7 * PX, oy + 1, PX, PX); } // a glint as it fills
        c.restore();
        if (sk > 0) shake[i] = sk - dt;
        if (pp > 0) pops[i] = pp - dt;
      }
      for (const s of shards) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 220 * dt; s.life -= dt; c.globalAlpha = Math.max(0, s.life / 0.6); c.fillStyle = "#e0243c"; c.fillRect(Math.round(s.x), Math.round(s.y), PX, PX); }
      c.globalAlpha = 1;
      for (let k = shards.length - 1; k >= 0; k--) if (shards[k]!.life <= 0) shards.splice(k, 1);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [W, H]);
  return <canvas ref={ref} style={{ width: W, height: H, imageRendering: "pixelated" }} className="ml-auto block" aria-label={`Life ${Math.ceil(hp)} of ${max}`} role="img" data-testid="hearts" />;
}

const hexRgb = (hex: string): [number, number, number] => { const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()); const v = m ? parseInt(m[1]!, 16) : 0x9fe8ff; return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };

/** Reiatsu: spirit energy, not quite there. A translucent bar that ripples along its surface, with brighter currents
 *  flowing through it, a glowing edge, and wisps rising off it like steam (more of them the fuller it is). */
export function ReiatsuBar({ rei, max, color, width = 256 }: { rei: number; max: number; color: string; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const val = useRef({ rei, max, color });
  val.current = { rei, max, color };
  const S = 2, LW = Math.floor(width / S), LH = 18, BAR = 8; // drawn on a coarse grid of 2x2 pixels: bar at the bottom, steam above
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let raf = 0, last = performance.now(), shown = val.current.rei / Math.max(1, val.current.max), flash = 0;
    const wisps: { x: number; y: number; life: number; max: number; sway: number }[] = [];
    const frame = (now: number) => {
      if (now - last < STEP_MS) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(0.1, (now - last) / 1000); last = now; const t = now / 1000;
      const { rei: r, max: m, color: col } = val.current, target = Math.max(0, Math.min(1, r / Math.max(1, m)));
      if (Math.abs(target - shown) > 0.02) flash = 0.3;
      shown += (target - shown) * Math.min(1, dt * 8); flash = Math.max(0, flash - dt);
      const c = prep(cv, LW * S, LH * S); if (!c) { raf = requestAnimationFrame(frame); return; }
      const [R, G, B] = hexRgb(col), top = LH - BAR, fillW = shown * (LW - 2);
      const P = (x: number, y: number, a: number, lr = 0) => { c.fillStyle = `rgba(${Math.max(0, Math.min(255, R + lr))},${Math.max(0, Math.min(255, G + lr))},${Math.max(0, Math.min(255, B + lr))},${a})`; c.fillRect(x * S, y * S, S, S); };
      // the trough: barely there
      c.fillStyle = "rgba(255,255,255,0.10)"; c.fillRect(0, top * S, LW * S, S); c.fillRect(0, (LH - 1) * S, LW * S, S); c.fillRect(0, top * S, S, BAR * S); c.fillRect((LW - 1) * S, top * S, S, BAR * S);
      c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(S, (top + 1) * S, (LW - 2) * S, (BAR - 2) * S);
      // the energy: each column rises and falls on two waves; currents of light run along it
      for (let x = 1; x < 1 + Math.ceil(fillW); x++) {
        const edge = x >= fillW ? fillW - Math.floor(fillW) : 1;
        const surf = top + 1 + Math.round(1 + Math.sin(x * 0.32 + t * 4.2) * 0.8 + Math.sin(x * 0.13 - t * 2.6) * 0.7);
        const cur = ((x - t * 26) % 22 + 22) % 22 < 3 ? 1 : 0, cur2 = ((x + t * 15) % 31 + 31) % 31 < 2 ? 1 : 0;
        { // one column: its body in two tones, a bright surface pixel, and the currents passing through
          const a = Math.min(1, (0.75 + 0.08 * Math.sin(t * 9 + x * 0.7)) * edge * (0.85 + 0.15 * Math.sin(t * 3 + x * 0.05)));
          P(x, surf, a, 110);
          c.fillStyle = `rgba(${Math.min(255, R + 20)},${Math.min(255, G + 20)},${Math.min(255, B + 20)},${a * 0.95})`; c.fillRect(x * S, (surf + 1) * S, S, Math.min(3, LH - 2 - surf) * S);
          if (surf + 4 < LH - 1) { c.fillStyle = `rgba(${Math.max(0, R - 40)},${Math.max(0, G - 40)},${Math.max(0, B - 40)},${a * 0.8})`; c.fillRect(x * S, (surf + 4) * S, S, (LH - 1 - surf - 4) * S); }
          if (cur) P(x, surf + 2, a, 140); if (cur2) P(x, LH - 3, a, 140);
        }
        if (Math.random() < 0.012 * edge && wisps.length < 70) wisps.push({ x: x + Math.random(), y: surf - 0.5, life: 0, max: 0.9 + Math.random() * 0.9, sway: Math.random() * 6.28 });
      }
      const fx = Math.max(1, Math.floor(fillW)); // the leading edge glows, brighter for a moment when the energy moves
      if (shown > 0.005) for (let y = top + 1; y < LH - 1; y++) P(fx, y, 0.55 + flash + 0.2 * Math.sin(t * 10 + y), 150);
      // steam: wisps rising off the surface, drifting, thinning out
      for (const w of wisps) {
        w.life += dt; w.y -= dt * (5 + w.life * 4); w.x += Math.sin(t * 2.5 + w.sway) * dt * 2.2;
        const k = w.life / w.max, a = Math.max(0, (1 - k) * 0.45);
        if (w.y >= 0 && a > 0.01) { P(Math.round(w.x), Math.round(w.y), a, 140); if (k < 0.5) P(Math.round(w.x), Math.round(w.y) + 1, a * 0.5, 100); }
      }
      for (let k = wisps.length - 1; k >= 0; k--) if (wisps[k]!.life >= wisps[k]!.max) wisps.splice(k, 1);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [LW]);
  return <canvas ref={ref} style={{ width: LW * S, height: LH * S, imageRendering: "pixelated" }} className="pointer-events-none ml-auto -mt-5 block" aria-label={`Reiatsu ${Math.floor(rei)} of ${max}`} role="img" data-testid="reiatsu-bar" />;
}

/** Experience: a level crest, and a framed bar of soul light split into ten notches. The light flows and sparkles;
 *  experience gained pours in with a bright front and a "+N" that floats up; a new level floods the bar with gold,
 *  bursts, and the crest pops. Unspent points make the crest glow. */
export function XpBar({ level, xp, need, points, color = "#9fe8ff", width = 256 }: { level: number; xp: number; need: number; points: number; color?: string; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const val = useRef({ level, xp, need, points, color });
  val.current = { level, xp, need, points, color };
  const W = width, H = 36;
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let raf = 0, last = performance.now(), lvl = val.current.level, shown = val.current.need ? val.current.xp / val.current.need : 1, prevXp = val.current.xp;
    let levelUp = 0, gainT = 0, crestPop = 0;
    const floats: { text: string; x: number; y: number; life: number }[] = [];
    const sparks: { x: number; y: number; vx: number; vy: number; life: number; gold: boolean }[] = [];
    const orbs = Array.from({ length: 9 }, (_, i) => ({ u: (i + 0.5) / 9, v: 0.3 + ((i * 37) % 10) / 25, sp: 0.04 + ((i * 13) % 7) / 200 }));
    const frame = (now: number) => {
      if (now - last < STEP_MS) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(0.1, (now - last) / 1000); last = now; const t = now / 1000;
      const { level: L, xp: X, need: N, points: Pn, color: col } = val.current, target = N ? Math.max(0, Math.min(1, X / N)) : 1;
      const BX = 42, BY = 14, BW = W - BX - 4, BH = 12; // the bar, right of the crest
      if (L > lvl) { // a new level
        levelUp = 1.4; crestPop = 0.5; shown = 0; lvl = L;
        for (let k = 0; k < 40; k++) sparks.push({ x: BX + Math.random() * BW, y: BY + BH / 2, vx: (Math.random() - 0.5) * 140, vy: -40 - Math.random() * 90, life: 0.9 + Math.random() * 0.5, gold: true });
        floats.push({ text: `LEVEL ${L}!`, x: BX + BW / 2, y: BY - 2, life: 1.6 });
      } else if (X > prevXp + 0.5 && L === lvl) {
        gainT = 0.6; floats.push({ text: `+${Math.round(X - prevXp)} XP`, x: BX + 6 + shown * (BW - 12), y: BY - 1, life: 1.1 });
      }
      prevXp = X; lvl = L;
      shown += (target - shown) * Math.min(1, dt * (levelUp > 0 ? 2 : 4));
      levelUp = Math.max(0, levelUp - dt); gainT = Math.max(0, gainT - dt); crestPop = Math.max(0, crestPop - dt);
      const c = prep(cv, W, H); if (!c) { raf = requestAnimationFrame(frame); return; }
      const R = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
      const [cr, cg, cb] = hexRgb(col), gold = levelUp > 0, A = (a: number, lift = 0) => (gold ? `rgba(255,${Math.min(255, 200 + lift)},${Math.min(255, 80 + lift * 2)},${a})` : `rgba(${Math.min(255, cr + lift)},${Math.min(255, cg + lift)},${Math.min(255, cb + lift)},${a})`);
      // frame: a dark trough in a two-tone metal border, notches every tenth
      R(BX - 2, BY - 2, BW + 4, BH + 4, "#0a0812"); R(BX - 1, BY - 1, BW + 2, 1, "#8a7a5a"); R(BX - 1, BY + BH, BW + 2, 1, "#3a3024"); R(BX - 1, BY - 1, 1, BH + 2, "#6a5c44"); R(BX + BW, BY - 1, 1, BH + 2, "#3a3024");
      R(BX, BY, BW, BH, "#120e1c"); R(BX, BY, BW, 2, "#1c1628");
      // the light: a column at a time, brighter at the top, a soft wave and a sweeping sheen
      const fw = shown * BW;
      if (fw > 0) { // the light in bands (bright top, body, darker base), a ripple along its top, a sheen sweeping through
        R(BX, BY, fw, 3, A(1, 80)); R(BX, BY + 3, fw, BH - 6, A(0.9, 25)); R(BX, BY + BH - 3, fw, 3, A(0.9, -40));
        for (let x = 0; x < fw; x += 2) { const wave = Math.sin(x * 0.18 - t * 3); if (wave > 0.3) R(BX + x, BY + 3, 2, 1, A(0.8, 120)); }
        const sx = ((t * 90) % (BW + 60)) - 30;
        if (sx < fw) { c.fillStyle = "rgba(255,255,255,0.35)"; for (let k = 0; k < 6; k++) { const x = sx + k * 2 - BY * 0; if (x >= 0 && x < fw) c.fillRect(Math.round(BX + x - k), BY, 2, BH); } }
      }
      if (fw > 1) { R(BX + fw - 2, BY, 2, BH, A(0.9 + Math.sin(t * 12) * 0.1, 160)); if (gainT > 0) R(BX + fw - 6, BY - 1, 6, BH + 2, `rgba(255,255,255,${gainT})`); } // the leading edge
      for (const o of orbs) { // little motes of soul drifting along inside the light
        o.u = (o.u + o.sp * dt) % 1; const ox = BX + o.u * BW, oy = BY + o.v * BH + Math.sin(t * 2 + o.u * 20) * 2;
        if (ox < BX + fw - 2) { R(ox, oy, 2, 2, A(0.9, 180)); R(ox - 1, oy + 0.5, 1, 1, A(0.5, 120)); }
      }
      for (let i = 1; i < 10; i++) { const nx = BX + (BW * i) / 10; R(nx, BY, 1, BH, "rgba(0,0,0,0.45)"); R(nx, BY - 2, 1, 2, "#8a7a5a"); }
      // the crest: it grows grander every ten levels, up to level 210
      drawCrest(c, L, t, gold, Pn > 0 ? 0.45 + Math.sin(t * 5) * 0.3 : 0, 1 + crestPop * 0.8, 20, 19);
      // numbers inside the bar, at the right
      c.font = "bold 8px 'Pixel Digits', 'Pixelify Sans', monospace"; c.textAlign = "right"; c.textBaseline = "middle";
      const label = N ? `${Math.floor(X)}/${N}` : "MAX";
      c.fillStyle = "rgba(0,0,0,0.8)"; c.fillText(label, BX + BW - 3, BY + BH / 2 + 1.5); c.fillStyle = "rgba(255,255,255,0.9)"; c.fillText(label, BX + BW - 4, BY + BH / 2 + 0.5);
      // sparks and floating numbers
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; s.life -= dt; if (s.life > 0) R(s.x, s.y, 2, 2, s.gold ? `rgba(255,${200 + Math.floor(Math.random() * 55)},80,${Math.min(1, s.life)})` : A(Math.min(1, s.life), 160)); }
      for (let k = sparks.length - 1; k >= 0; k--) if (sparks[k]!.life <= 0) sparks.splice(k, 1);
      if (gainT > 0.3 && Math.random() < 0.6) sparks.push({ x: BX + fw, y: BY + Math.random() * BH, vx: 20 + Math.random() * 40, vy: -30 - Math.random() * 40, life: 0.5, gold: false });
      c.textAlign = "center"; c.textBaseline = "bottom";
      for (const f of floats) {
        f.life -= dt; f.y -= dt * 10; const a = Math.max(0, Math.min(1, f.life * 2));
        c.font = `bold ${f.text.startsWith("LEVEL") ? 10 : 8}px 'Pixel Digits', 'Pixelify Sans', monospace`;
        c.fillStyle = `rgba(0,0,0,${a})`; c.fillText(f.text, f.x + 1, f.y + 1); c.fillStyle = f.text.startsWith("LEVEL") ? `rgba(255,214,80,${a})` : A(a, 140); c.fillText(f.text, f.x, f.y);
      }
      for (let k = floats.length - 1; k >= 0; k--) if (floats[k]!.life <= 0) floats.splice(k, 1);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [W]);
  return <canvas ref={ref} style={{ width: W, height: H, imageRendering: "pixelated" }} className="ml-auto block" aria-label={`Level ${level}, ${Math.floor(xp)} of ${need} experience`} role="img" data-testid="xp-bar" />;
}

/** The crest's look for each ten levels (index = floor(level / 10), up to 21 for level 210 and beyond):
 *  [rim, face, accent] and a name for its material. */
export const CREST_TIERS: { name: string; rim: string; face: string; acc: string }[] = [
  { name: "Wood", rim: "#8a6a3a", face: "#2a1c10", acc: "#c89a5a" },
  { name: "Stone", rim: "#8a8f9a", face: "#24262c", acc: "#c3c9d4" },
  { name: "Copper", rim: "#c87a4a", face: "#2a160c", acc: "#f0a870" },
  { name: "Bronze", rim: "#b0803a", face: "#2a1a08", acc: "#e8b860" },
  { name: "Iron", rim: "#9aa4b4", face: "#1a1e26", acc: "#dfe6f0" },
  { name: "Silver", rim: "#d8dde6", face: "#20242e", acc: "#ffffff" },
  { name: "Gold", rim: "#ffd23c", face: "#2a1e06", acc: "#fff2a0" },
  { name: "Jade", rim: "#3ac88a", face: "#06241a", acc: "#9affd0" },
  { name: "Sapphire", rim: "#3a7aff", face: "#08143a", acc: "#9fd0ff" },
  { name: "Amethyst", rim: "#a45cff", face: "#1c0a34", acc: "#e2c4ff" },
  { name: "Ruby", rim: "#ff3a5a", face: "#2a0610", acc: "#ffb3c0" },
  { name: "Obsidian", rim: "#5a4a7a", face: "#06040c", acc: "#c084ff" },
  { name: "Spirit", rim: "#9fe8ff", face: "#081a24", acc: "#ffffff" },
  { name: "Reishi", rim: "#5fd4ff", face: "#041624", acc: "#e6fbff" },
  { name: "Hollow", rim: "#f1ead8", face: "#140a0a", acc: "#ff3a5a" },
  { name: "Lieutenant", rim: "#e8e4dc", face: "#101018", acc: "#ffd23c" },
  { name: "Captain", rim: "#f4f1e8", face: "#0c0c14", acc: "#c8102e" },
  { name: "Espada", rim: "#ffffff", face: "#0a0a0a", acc: "#40e0d0" },
  { name: "Sternritter", rim: "#cfd6ff", face: "#080c20", acc: "#8fd8ff" },
  { name: "Bankai", rim: "#ff6a2b", face: "#1a0600", acc: "#ffe066" },
  { name: "Soul King", rim: "#ffe9a0", face: "#1a1406", acc: "#ffffff" },
  { name: "Transcendent", rim: "#ffffff", face: "#06060c", acc: "#ffffff" },
];
export const crestTier = (level: number) => Math.max(0, Math.min(CREST_TIERS.length - 1, Math.floor(level / 10)));

/** Draw the level crest at (cx, cy). Each tier adds to the last: a gem (20+), notches (40+), side spikes (50+), an
 *  eight-point star (100+), wings (110+), a crown (130+), orbiting motes (160+), a flame aura (180+), a halo (200+),
 *  and at 210 the whole crest shimmers through every colour. */
function drawCrest(c: CanvasRenderingContext2D, L: number, t: number, gold: boolean, glow: number, pop: number, cx: number, cy: number) {
  const k = crestTier(L), T = CREST_TIERS[k]!, rainbow = k >= 21;
  const hue = (o = 0) => `hsl(${(t * 80 + o) % 360},90%,65%)`;
  const rim = gold ? "#ffd23c" : rainbow ? hue() : T.rim, acc = gold ? "#fff2a0" : rainbow ? hue(120) : T.acc, face = gold ? "#3a2a08" : T.face;
  const dia = (r: number, f: string) => { c.fillStyle = f; for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); c.fillRect(-w, y, w * 2 + 1, 1); } };
  const sq = (r: number, f: string) => { c.fillStyle = f; c.fillRect(-r, -r, r * 2 + 1, r * 2 + 1); };
  c.save(); c.translate(cx, cy); c.scale(pop, pop);
  if (k >= 18) for (let i = 0; i < 10; i++) { // flame aura: tongues licking upward around the crest
    const a = (i / 10) * Math.PI * 2, fl = 3 + Math.sin(t * 9 + i * 1.7) * 2, x = Math.round(Math.cos(a) * 13), y = Math.round(Math.sin(a) * 13);
    c.fillStyle = i % 2 ? (rainbow ? hue(i * 30) : T.acc) : rim; c.globalAlpha = 0.55; c.fillRect(x, y - fl, 2, fl + 1);
  }
  c.globalAlpha = 1;
  if (glow > 0) for (let r = 16; r > 12; r--) { c.fillStyle = `rgba(164,92,255,${glow / (r - 10)})`; for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); c.fillRect(-w, y, w * 2 + 1, 1); } }
  if (k >= 20) { // a halo above
    c.fillStyle = rainbow ? hue(200) : "#fff6cf";
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; c.fillRect(Math.round(Math.cos(a) * 9), Math.round(-17 + Math.sin(a) * 2.5), 1, 1); }
  }
  if (k >= 11) for (const s of [-1, 1]) { // wings: feathers fanning out, beating slowly
    const beat = Math.sin(t * 2.5) * 1.5;
    for (let f = 0; f < 4 + (k >= 15 ? 2 : 0); f++) { c.fillStyle = f % 2 ? acc : rim; c.fillRect(s > 0 ? 11 + f * 2 : -13 - f * 2, Math.round(-6 + f * 1.6 - beat * (f / 4)), 2, 8 - f); }
  }
  if (k >= 13) { c.fillStyle = rim; for (const x of [-6, 0, 6]) for (let h = 0; h < (x === 0 ? 6 : 4); h++) c.fillRect(x - Math.max(0, 2 - h), -13 - h, Math.max(1, 5 - h * 2) - (h ? 0 : 0), 1); c.fillStyle = acc; c.fillRect(-1, -19, 2, 2); } // crown
  if (k >= 10) { sq(9, "#0a0812"); sq(8, rim); c.fillStyle = acc; for (const [x, y] of [[-8, -8], [8, -8], [-8, 8], [8, 8]] as const) c.fillRect(x, y, 1, 1); } // a square behind the diamond: an eight-point star
  if (k >= 5) { c.fillStyle = rim; c.fillRect(-16, -1, 4, 3); c.fillRect(13, -1, 4, 3); c.fillStyle = acc; c.fillRect(-16, 0, 2, 1); c.fillRect(15, 0, 2, 1); } // side spikes
  dia(13, "#0a0812"); dia(12, rim); dia(11, k >= 3 ? acc : rim); dia(10, "#0a0812"); dia(9, face);
  if (k >= 4) { c.fillStyle = "#0a0812"; for (const [x, y] of [[0, -11], [0, 11], [-11, 0], [11, 0]] as const) c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = acc; for (const [x, y] of [[0, -11], [0, 11], [-11, 0], [11, 0]] as const) c.fillRect(x, y, 1, 1); } // notches
  c.fillStyle = "rgba(255,255,255,0.16)"; for (let y = -9; y <= -2; y++) { const w = 9 - Math.abs(y); c.fillRect(-w, y, Math.max(1, w), 1); } // the face's sheen
  if (k >= 2) { c.fillStyle = "#0a0812"; c.fillRect(-2, -15, 5, 4); c.fillStyle = acc; c.fillRect(-1, -14, 3, 2); c.fillStyle = "#ffffff"; c.fillRect(-1, -14, 1, 1); } // a gem on top
  if (k >= 6) { const a = t * 2; c.fillStyle = "#ffffff"; c.fillRect(Math.round(Math.cos(a) * 7), Math.round(Math.sin(a) * 7), 1, 1); } // a glint circling the face
  if (k >= 8) { c.globalAlpha = 0.25 + Math.sin(t * 3) * 0.15; dia(8, acc); c.globalAlpha = 1; dia(7, face); } // the face glows from within
  if (k >= 16) for (let i = 0; i < 3; i++) { const a = t * 1.6 + (i * Math.PI * 2) / 3; c.fillStyle = rainbow ? hue(i * 120) : acc; c.fillRect(Math.round(Math.cos(a) * 15), Math.round(Math.sin(a) * 6), 2, 2); } // motes orbiting
  c.font = `bold ${L >= 100 ? 8 : 11}px 'Pixel Digits', 'Pixelify Sans', monospace`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "#000"; c.fillText(String(L), 1, 2); c.fillStyle = gold ? "#fff6cf" : k >= 6 ? acc : "#ffffff"; c.fillText(String(L), 0, 1);
  c.restore();
}
