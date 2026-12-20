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

/** Experience: a level crest, and a framed bar of soul light split into ten notches. The light flows and sparkles;
 *  experience gained pours in with a bright front and a "+N" that floats up; a new level floods the bar with gold,
 *  bursts, and the crest pops. Unspent points make the crest glow. */
export function XpBar({ level, xp, need, points, color = "#9fe8ff", width = 256 }: { level: number; xp: number; need: number; points: number; color?: string; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const val = useRef({ level, xp, need, points, color });
  val.current = { level, xp, need, points, color };
  const W = width, H = 30;
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let raf = 0, last = performance.now(), lvl = val.current.level, shown = val.current.need ? val.current.xp / val.current.need : 1, prevXp = val.current.xp;
    let levelUp = 0, gainT = 0, crestPop = 0;
    const floats: { text: string; x: number; y: number; life: number }[] = [];
    const sparks: { x: number; y: number; vx: number; vy: number; life: number; gold: boolean }[] = [];
    const orbs = Array.from({ length: 9 }, (_, i) => ({ u: (i + 0.5) / 9, v: 0.3 + ((i * 37) % 10) / 25, sp: 0.04 + ((i * 13) % 7) / 200 }));
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now; const t = now / 1000;
      const { level: L, xp: X, need: N, points: Pn, color: col } = val.current, target = N ? Math.max(0, Math.min(1, X / N)) : 1;
      const BX = 30, BY = 9, BW = W - BX - 4, BH = 12; // the bar, right of the crest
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
      for (let x = 0; x < Math.ceil(fw); x++) {
        const edge = x >= fw - 1 ? fw - Math.floor(fw) || 1 : 1, wave = Math.sin(x * 0.18 - t * 3) * 0.5 + 0.5, sheen = Math.max(0, 1 - Math.abs(((x - t * 90) % (BW + 60) + BW + 60) % (BW + 60) - 30) / 14);
        for (let y = 0; y < BH; y++) {
          const k = y / BH, lift = Math.round((1 - k) * 70 + wave * 20 + sheen * 90 - (y >= BH - 3 ? 50 : 0));
          c.fillStyle = A((0.75 + (1 - k) * 0.25) * edge, lift); c.fillRect(BX + x, BY + y, 1, 1);
        }
      }
      if (fw > 1) { R(BX + fw - 2, BY, 2, BH, A(0.9 + Math.sin(t * 12) * 0.1, 160)); if (gainT > 0) R(BX + fw - 6, BY - 1, 6, BH + 2, `rgba(255,255,255,${gainT})`); } // the leading edge
      for (const o of orbs) { // little motes of soul drifting along inside the light
        o.u = (o.u + o.sp * dt) % 1; const ox = BX + o.u * BW, oy = BY + o.v * BH + Math.sin(t * 2 + o.u * 20) * 2;
        if (ox < BX + fw - 2) { R(ox, oy, 2, 2, A(0.9, 180)); R(ox - 1, oy + 0.5, 1, 1, A(0.5, 120)); }
      }
      for (let i = 1; i < 10; i++) { const nx = BX + (BW * i) / 10; R(nx, BY, 1, BH, "rgba(0,0,0,0.45)"); R(nx, BY - 2, 1, 2, "#8a7a5a"); }
      // the crest: a pixel diamond with the level in it, glowing when points wait to be spent
      const cx = 14, cy = 15, pop = 1 + crestPop * 0.8, glow = Pn > 0 ? 0.45 + Math.sin(t * 5) * 0.3 : 0;
      c.save(); c.translate(cx, cy); c.scale(pop, pop);
      if (glow > 0) for (let r = 15; r > 11; r--) { c.fillStyle = `rgba(164,92,255,${glow / (r - 9)})`; for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); c.fillRect(-w, y, w * 2 + 1, 1); } }
      const dia = (r: number, f: string) => { c.fillStyle = f; for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); c.fillRect(-w, y, w * 2 + 1, 1); } };
      dia(13, "#0a0812"); dia(12, gold ? "#ffd23c" : "#8a7a5a"); dia(11, gold ? "#c89a20" : "#3a3024"); dia(10, "#1a1428"); dia(9, gold ? "#3a2a08" : "#241c36");
      c.fillStyle = "rgba(255,255,255,0.18)"; for (let y = -9; y <= -2; y++) { const w = 9 - Math.abs(y); c.fillRect(-w, y, Math.max(1, w), 1); }
      c.font = `bold ${L >= 100 ? 9 : 11}px 'Pixel Digits', 'Pixelify Sans', monospace`; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = "#000"; c.fillText(String(L), 1, 2); c.fillStyle = gold ? "#fff6cf" : "#ffffff"; c.fillText(String(L), 0, 1);
      c.restore();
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
