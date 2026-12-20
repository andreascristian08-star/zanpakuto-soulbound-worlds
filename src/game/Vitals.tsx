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
        // outline, then the empty heart, the drained part (white, flashing), and the life still in it
        c.fillStyle = "#1a0408";
        for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) if (inHeart(x, y)) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) if (!inHeart(x + dx, y + dy)) c.fillRect(ox + (x + dx) * PX, oy + (y + dy) * PX, PX + 0.4, PX + 0.4);
        for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
          if (!inHeart(x, y)) continue;
          const u = (x + 0.5) / HW, px = ox + x * PX, py = oy + y * PX;
          let colr: string;
          if (u <= fill) colr = (x <= 2 && y <= 2 && (x + y) <= 3) ? "#ffc2cc" : (x >= 6 || y >= 5) ? "#a8122a" : "#e0243c";
          else if (u <= gfill) colr = Math.floor(t * 12) % 2 ? "#ffffff" : "#ffb3bf";
          else colr = y <= 1 ? "#4a1420" : "#30101a";
          if (sk > 0.2 && u <= fill) colr = "#ffe0e6";
          c.fillStyle = colr; c.fillRect(px, py, PX + 0.4, PX + 0.4); // a hair over, so no seams show while it pops or beats
        }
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
        for (let y = surf; y < LH - 1; y++) {
          const depth = (y - surf) / Math.max(1, LH - 1 - surf), shimmer = 0.08 * Math.sin(t * 9 + x * 0.7 + y);
          const a = (0.55 + (1 - depth) * 0.35 + shimmer) * edge * (0.85 + 0.15 * Math.sin(t * 3 + x * 0.05));
          P(x, y, Math.min(1, a), y === surf ? 110 : (cur && y === surf + 2) || (cur2 && y === LH - 3) ? 140 : y > surf + 3 ? -40 : 20);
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
