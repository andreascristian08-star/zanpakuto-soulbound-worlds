import { ELEMENT_COLOR, type Zanpakuto } from "./zanpakuto";

export const TS = 16;
export const WW = 640;
export const WH = 240;
const ZOOM = 1.5;

const AIR = 0, DIRT = 1, GRASS = 2, STONE = 3, LOG = 4, LEAF = 5, SHARD = 6, CRYSTAL = 7, SEKKI = 8, PLANK = 9, SHRINE = 10, TORCH = 11;
const SOLID = new Set([DIRT, GRASS, STONE, SHARD, CRYSTAL, SEKKI, PLANK]);
const HARD: Record<number, number> = { 1: 0.25, 2: 0.3, 3: 0.6, 4: 0.5, 5: 0.08, 6: 1, 7: 1.6, 8: 2.6, 9: 0.35, 10: 0.5, 11: 0.05 };
const TILE_COLOR: Record<number, string> = { 1: "#6b4428", 2: "#4a9a3c", 3: "#6c6f78", 4: "#5a3a22", 5: "#2f7a3a", 6: "#5d6470", 7: "#3b3550", 8: "#24222c", 9: "#a8743f" };

export type Item = "dirt" | "stone" | "wood" | "planks" | "torch" | "shrine" | "shard" | "crystal" | "mask" | "core" | "sekki";
export const ITEM_NAME: Record<Item, string> = {
  dirt: "Dirt", stone: "Stone", wood: "Wood", planks: "Planks", torch: "Torch", shrine: "Zanpakuto Shrine",
  shard: "Reishi Shard", crystal: "Spirit Crystal", mask: "Hollow Mask Fragment", core: "Menos Core", sekki: "Sekkiseki",
};
const DROP: Record<number, Item> = { 1: "dirt", 2: "dirt", 3: "stone", 4: "wood", 6: "shard", 7: "crystal", 8: "sekki", 9: "planks", 10: "shrine", 11: "torch" };
const PLACE: Partial<Record<Item, number>> = { dirt: DIRT, stone: STONE, planks: PLANK, torch: TORCH, shrine: SHRINE, sekki: SEKKI };

export type Slot = "sword" | "pick" | Item;
export const HOTBAR: Slot[] = ["sword", "pick", "dirt", "stone", "planks", "torch", "shrine", "sekki", "wood"];

export type AbilityId = "shikai" | "wave" | "shunpo" | "byakurai" | "kaido" | "bankai" | "hollow";
export interface Recipe {
  id: string;
  name: string;
  desc: string;
  cost: Partial<Record<Item, number>>;
  shrine: boolean;
  requires?: AbilityId;
  ability?: AbilityId;
  item?: { item: Item; n: number };
}

export function recipes(z: Zanpakuto): Recipe[] {
  return [
    { id: "planks", name: "Planks ×4", desc: "Building material", cost: { wood: 1 }, shrine: false, item: { item: "planks", n: 4 } },
    { id: "torch", name: "Torch ×3", desc: "Lights up caves", cost: { wood: 1 }, shrine: false, item: { item: "torch", n: 3 } },
    { id: "shrine", name: "Zanpakuto Shrine", desc: "Place it to forge abilities", cost: { stone: 15, planks: 10 }, shrine: false, item: { item: "shrine", n: 1 } },
    { id: "shikai", name: `Shikai: ${z.blade}`, desc: "Passive: +50% sword damage, longer reach, elemental power", cost: { shard: 10, mask: 3 }, shrine: true, ability: "shikai" },
    { id: "byakurai", name: "Hado #4: Byakurai", desc: "[X] Piercing lightning beam", cost: { shard: 8, stone: 10 }, shrine: true, ability: "byakurai" },
    { id: "kaido", name: "Kaido", desc: "[H] Heal 40 health", cost: { shard: 12, mask: 4 }, shrine: true, ability: "kaido" },
    { id: "shunpo", name: "Shunpo", desc: "[Shift] Flash step toward your cursor", cost: { shard: 15, mask: 6 }, shrine: true, ability: "shunpo" },
    { id: "wave", name: z.technique, desc: "[Q] Fire your zanpakuto's signature wave", cost: { crystal: 10, mask: 10 }, shrine: true, requires: "shikai", ability: "wave" },
    { id: "bankai", name: `Bankai: ${z.canon ? z.blade : "Awakened Asauchi"}`, desc: "[R] Toggle: ×2.5 damage, faster, drains reiatsu", cost: { crystal: 25, core: 3 }, shrine: true, requires: "wave", ability: "bankai" },
    { id: "hollow", name: "Hollowfication", desc: "[V] Mask on for 15s: ×1.6 damage, infinite reiatsu", cost: { mask: 30, core: 1 }, shrine: true, requires: "shikai", ability: "hollow" },
  ];
}

interface Body { x: number; y: number; vx: number; vy: number; w: number; h: number; ground: boolean }
interface Enemy extends Body { kind: "hollow" | "flyer" | "menos"; hp: number; max: number; cd: number; hurt: number; dot: number; slow: number; t: number }
interface Proj { x: number; y: number; vx: number; vy: number; life: number; dmg: number; friendly: boolean; color: string; r: number; pierce: boolean; hit: Set<Enemy> }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; s: number }
interface Drop { x: number; y: number; vy: number; item: Item; n: number }

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Snapshot {
  hp: number; maxHp: number; rei: number; maxRei: number;
  inv: Record<Item, number>; sel: number; unlocked: AbilityId[];
  cds: Record<string, number>; bankai: boolean; hollow: number;
  time: string; night: boolean; nearShrine: boolean; depth: number; log: string[];
}

export class Game {
  tiles = new Uint8Array(WW * WH);
  walls = new Uint8Array(WW * WH);
  top = new Int16Array(WW);
  z: Zanpakuto;
  p: Body & { face: number; hp: number; rei: number; inv: number; swing: number; swingHit: Set<Enemy>; dash: number };
  spawn = { x: 0, y: 0 };
  inv: Record<Item, number> = { dirt: 0, stone: 0, wood: 0, planks: 0, torch: 8, shrine: 0, shard: 0, crystal: 0, mask: 0, core: 0, sekki: 0 };
  sel = 0;
  unlocked = new Set<AbilityId>();
  cds: Record<string, number> = {};
  bankai = false;
  hollow = 0;
  enemies: Enemy[] = [];
  projs: Proj[] = [];
  parts: Particle[] = [];
  drops: Drop[] = [];
  log: string[] = [];
  time = 0.3; // 0..1, 0.25 = sunrise-ish
  keys = new Set<string>();
  mouse = { x: 0, y: 0, down: false };
  mine = { x: -1, y: -1, p: 0 };
  cam = { x: 0, y: 0 };
  spawnT = 0;
  r: () => number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  vw = 0; vh = 0;
  paused = false;
  light: HTMLCanvasElement | null = null;

  constructor(canvas: HTMLCanvasElement, z: Zanpakuto, seed: number) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    this.ctx = ctx;
    this.z = z;
    this.r = rng(seed);
    this.generate();
    this.p = { x: this.spawn.x, y: this.spawn.y, vx: 0, vy: 0, w: 12, h: 28, ground: false, face: 1, hp: 100, rei: 100, inv: 0, swing: 0, swingHit: new Set(), dash: 0 };
    this.say(`Your zanpakuto: ${z.blade} (${z.wielder}). Gather Reishi Shards and Hollow Masks to forge its powers.`);
  }

  say(s: string) { this.log.unshift(s); if (this.log.length > 5) this.log.pop(); }

  get(x: number, y: number) { if (x < 0 || y < 0 || x >= WW || y >= WH) return SEKKI; return this.tiles[y * WW + x] ?? AIR; }
  set(x: number, y: number, t: number) {
    if (x < 0 || y < 0 || x >= WW || y >= WH) return;
    this.tiles[y * WW + x] = t;
    this.recalcTop(x);
  }
  recalcTop(x: number) { let y = 0; while (y < WH && !SOLID.has(this.get(x, y))) y++; this.top[x] = y; }
  solid(x: number, y: number) { return SOLID.has(this.get(x, y)); }

  generate() {
    const r = this.r;
    const pts = (n: number) => Array.from({ length: n }, () => r());
    const o1 = pts(WW / 40 + 2), o2 = pts(WW / 12 + 2), o3 = pts(WW / 4 + 2);
    const sm = (a: number[], x: number, s: number) => {
      const i = Math.floor(x / s), f = x / s - i, u = f * f * (3 - 2 * f);
      return (a[i] ?? 0) * (1 - u) + (a[i + 1] ?? 0) * u;
    };
    for (let x = 0; x < WW; x++) {
      const surf = Math.floor(62 + sm(o1, x, 40) * 26 - 13 + sm(o2, x, 12) * 8 - 4 + sm(o3, x, 4) * 2);
      const dirtD = 7 + Math.floor(sm(o2, x, 12) * 5);
      for (let y = 0; y < WH; y++) {
        let t = AIR;
        if (y === surf) t = GRASS;
        else if (y > surf && y < surf + dirtD) t = DIRT;
        else if (y >= surf + dirtD) t = STONE;
        if (y >= WH - 4 || (y > WH - 30 && r() < (y - (WH - 30)) / 40)) t = SEKKI;
        this.tiles[y * WW + x] = t;
        if (y > surf + 1) this.walls[y * WW + x] = y < surf + dirtD ? 1 : 2;
      }
    }
    const carve = (cx: number, cy: number, rad: number, t: number, onlyIn?: number) => {
      for (let y = Math.floor(cy - rad); y <= cy + rad; y++)
        for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
          if (x < 0 || y < 0 || x >= WW || y >= WH - 4) continue;
          if ((x - cx) ** 2 + (y - cy) ** 2 > rad * rad) continue;
          const cur = this.tiles[y * WW + x] ?? 0;
          if (onlyIn !== undefined && cur !== onlyIn) continue;
          if (cur === SEKKI && t === AIR) continue;
          this.tiles[y * WW + x] = t;
        }
    };
    // caves
    for (let i = 0; i < 90; i++) {
      let x = r() * WW, y = 80 + r() * (WH - 90), a = r() * Math.PI * 2;
      const len = 60 + r() * 220, rad = 1.3 + r() * 2.2;
      if (y < 110 && Math.abs(x - WW / 2) < 30) continue;
      for (let s = 0; s < len; s++) { carve(x, y, rad + Math.sin(s * 0.2) * 0.6, AIR); a += (r() - 0.5) * 0.5; x += Math.cos(a); y += Math.sin(a) * 0.7; }
    }
    // surface tunnels
    for (let i = 0; i < 10; i++) {
      let x = r() * WW, y = 50, a = Math.PI / 2 + (r() - 0.5);
      if (Math.abs(x - WW / 2) < 40) x += 80;
      for (let s = 0; s < 90; s++) { if (y > 45) carve(x, y, 1.6, AIR); a += (r() - 0.5) * 0.3; x += Math.cos(a); y += Math.sin(a); }
    }
    for (let i = 0; i < 160; i++) carve(r() * WW, 70 + r() * 80, 1 + r() * 3, DIRT, STONE);
    for (let i = 0; i < 320; i++) carve(r() * WW, 75 + r() * (WH - 85), 0.8 + r() * 1.6, SHARD, STONE);
    for (let i = 0; i < 160; i++) carve(r() * WW, 135 + r() * (WH - 145), 0.8 + r() * 1.4, CRYSTAL, STONE);
    for (let x = 0; x < WW; x++) this.recalcTop(x);
    // trees
    let last = -10;
    for (let x = 3; x < WW - 3; x++) {
      const y = this.top[x] ?? 0;
      if (this.get(x, y) !== GRASS || x - last < 5 || r() > 0.18) continue;
      last = x;
      const h = 5 + Math.floor(r() * 7);
      for (let i = 1; i <= h; i++) this.tiles[(y - i) * WW + x] = LOG;
      const cy = y - h, rad = 2 + r() * 1.5;
      for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++)
        if (xx * xx + yy * yy <= rad * rad && this.get(x + xx, cy + yy) === AIR) this.tiles[(cy + yy) * WW + x + xx] = LEAF;
    }
    const sx = Math.floor(WW / 2);
    this.spawn = { x: sx * TS + 2, y: ((this.top[sx] ?? 60) - 3) * TS };
  }

  // ---------- physics ----------
  hits(b: Body) {
    const x0 = Math.floor(b.x / TS), x1 = Math.floor((b.x + b.w - 0.01) / TS);
    const y0 = Math.floor(b.y / TS), y1 = Math.floor((b.y + b.h - 0.01) / TS);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.solid(x, y)) return true;
    return false;
  }
  move(b: Body, dt: number, step = true) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 6));
    const sdt = dt / steps;
    let wall = false;
    const wasGround = b.ground;
    b.ground = false;
    for (let i = 0; i < steps; i++) {
      b.x += b.vx * sdt;
      if (this.hits(b)) {
        const oy = b.y;
        b.y -= TS + 0.5;
        if (!(step && wasGround && !this.hits(b))) {
          b.y = oy;
          b.x = b.vx > 0 ? Math.floor((b.x + b.w) / TS) * TS - b.w - 0.01 : (Math.floor(b.x / TS) + 1) * TS + 0.01;
          b.vx = 0; wall = true;
        }
      }
      b.y += b.vy * sdt;
      if (this.hits(b)) {
        if (b.vy > 0) { b.y = Math.floor((b.y + b.h) / TS) * TS - b.h - 0.01; b.ground = true; }
        else b.y = (Math.floor(b.y / TS) + 1) * TS + 0.01;
        b.vy = 0;
      }
    }
    return wall;
  }

  // ---------- combat helpers ----------
  mult() {
    let m = 1;
    if (this.unlocked.has("shikai")) m *= 1.5;
    if (this.bankai) m *= 2.5;
    if (this.hollow > 0) m *= 1.6;
    if (["lightning", "dark"].includes(this.z.element) && this.unlocked.has("shikai")) m *= 1.25;
    return m;
  }
  hurtEnemy(e: Enemy, dmg: number, kx: number, elemental: boolean) {
    e.hp -= dmg; e.hurt = 0.15;
    const el = this.z.element;
    let kb = 180;
    if (elemental) {
      if (el === "wind") kb = 480;
      if (el === "fire" || el === "poison") e.dot = 3;
      if (el === "ice" || el === "earth") e.slow = 2.5;
      if (el === "blood" || el === "water") this.p.hp = Math.min(100, this.p.hp + dmg * 0.08);
    }
    if (e.kind !== "menos") { e.vx = Math.sign(kx) * kb; e.vy = -160; }
    for (let i = 0; i < 6; i++) this.parts.push({ x: e.x + e.w / 2, y: e.y + e.h / 2, vx: (this.r() - 0.5) * 200, vy: (this.r() - 0.5) * 200, life: 0.4, color: "#e8e8e8", s: 3 });
  }
  hurtPlayer(d: number, fromX: number) {
    const p = this.p;
    if (p.inv > 0 || p.dash > 0) return;
    p.hp -= this.hollow > 0 ? d * 0.6 : d;
    p.inv = 0.7; p.vx = Math.sign(p.x - fromX || 1) * 260; p.vy = -220;
    for (let i = 0; i < 8; i++) this.parts.push({ x: p.x + 6, y: p.y + 14, vx: (this.r() - 0.5) * 200, vy: (this.r() - 0.5) * 200, life: 0.5, color: "#c0102a", s: 3 });
    if (p.hp <= 0) {
      this.say("You fell... your soul reforms at the spawn point.");
      p.hp = 100; p.rei = 100; p.x = this.spawn.x; p.y = this.spawn.y; p.vx = p.vy = 0;
      this.bankai = false; this.hollow = 0;
    }
  }

  aim() {
    const p = this.p;
    const wx = this.mouse.x / ZOOM + this.cam.x, wy = this.mouse.y / ZOOM + this.cam.y;
    const dx = wx - (p.x + p.w / 2), dy = wy - (p.y + 10);
    const l = Math.hypot(dx, dy) || 1;
    return { wx, wy, dx: dx / l, dy: dy / l };
  }

  useAbility(id: AbilityId) {
    if (!this.unlocked.has(id) || (this.cds[id] ?? 0) > 0) return;
    const p = this.p, a = this.aim(), col = ELEMENT_COLOR[this.z.element];
    const pay = (c: number) => { if (this.hollow > 0) return true; if (p.rei < c) { this.say("Not enough reiatsu."); return false; } p.rei -= c; return true; };
    const cx = p.x + p.w / 2, cy = p.y + 12;
    if (id === "wave" && pay(25)) {
      this.projs.push({ x: cx, y: cy, vx: a.dx * 520, vy: a.dy * 520, life: 1.1, dmg: 28 * this.mult(), friendly: true, color: col, r: this.bankai ? 22 : 14, pierce: true, hit: new Set() });
      this.cds[id] = 0.8; p.face = Math.sign(a.dx) || 1;
    } else if (id === "byakurai" && pay(15)) {
      this.projs.push({ x: cx, y: cy, vx: a.dx * 900, vy: a.dy * 900, life: 0.5, dmg: 20 * (this.bankai ? 1.5 : 1), friendly: true, color: "#e6f4ff", r: 4, pierce: true, hit: new Set() });
      this.cds[id] = 0.5;
    } else if (id === "shunpo" && pay(12)) {
      p.vx = a.dx * 1100; p.vy = a.dy * 1100; p.dash = 0.15; this.cds[id] = 0.6;
    } else if (id === "kaido" && pay(40)) {
      p.hp = Math.min(100, p.hp + 40); this.cds[id] = 6;
      for (let i = 0; i < 20; i++) this.parts.push({ x: cx, y: cy, vx: (this.r() - 0.5) * 120, vy: -this.r() * 160, life: 0.8, color: "#7dffa0", s: 3 });
    } else if (id === "bankai") {
      if (this.bankai) { this.bankai = false; this.cds[id] = 3; this.say("Bankai sealed."); }
      else if (pay(30)) { this.bankai = true; this.cds[id] = 1; this.say(`BANKAI! ${this.z.blade} unleashed!`);
        for (let i = 0; i < 60; i++) { const ang = this.r() * Math.PI * 2; this.parts.push({ x: cx, y: cy, vx: Math.cos(ang) * 300, vy: Math.sin(ang) * 300, life: 0.8, color: col, s: 4 }); } }
    } else if (id === "hollow") {
      this.hollow = 15; this.cds[id] = 45; this.say("Your inner Hollow takes over!");
    }
  }

  craft(rc: Recipe) {
    if (rc.shrine && !this.nearShrine()) return this.say("Stand near a Zanpakuto Shrine.");
    if (rc.requires && !this.unlocked.has(rc.requires)) return;
    if (rc.ability && this.unlocked.has(rc.ability)) return;
    for (const [k, v] of Object.entries(rc.cost) as [Item, number][]) if (this.inv[k] < v) return this.say("Missing materials.");
    for (const [k, v] of Object.entries(rc.cost) as [Item, number][]) this.inv[k] -= v;
    if (rc.item) this.inv[rc.item.item] += rc.item.n;
    if (rc.ability) { this.unlocked.add(rc.ability); this.say(`Learned ${rc.name}!`); }
  }

  nearShrine() {
    const px = Math.floor((this.p.x + 6) / TS), py = Math.floor((this.p.y + 14) / TS);
    for (let y = py - 5; y <= py + 5; y++) for (let x = px - 6; x <= px + 6; x++) if (this.get(x, y) === SHRINE) return true;
    return false;
  }

  // ---------- update ----------
  update(dt: number) {
    if (this.paused) return;
    const p = this.p, k = this.keys;
    this.time = (this.time + dt / 600) % 1;
    for (const id in this.cds) this.cds[id] = Math.max(0, (this.cds[id] ?? 0) - dt);
    p.inv = Math.max(0, p.inv - dt); p.dash = Math.max(0, p.dash - dt);
    if (this.hollow > 0) this.hollow = Math.max(0, this.hollow - dt);
    if (this.bankai) { p.rei -= 4 * dt; if (p.rei <= 0) { p.rei = 0; this.bankai = false; this.say("Out of reiatsu: Bankai fades."); } }
    else p.rei = Math.min(100, p.rei + 7 * dt);
    p.hp = Math.min(100, p.hp + 0.8 * dt);

    const speed = this.bankai ? 260 : 190;
    let dir = 0;
    if (k.has("a") || k.has("arrowleft")) dir -= 1;
    if (k.has("d") || k.has("arrowright")) dir += 1;
    if (p.dash <= 0) {
      const target = dir * speed;
      p.vx += (target - p.vx) * Math.min(1, dt * (p.ground ? 14 : 6));
      if (dir) p.face = dir;
      if ((k.has(" ") || k.has("w") || k.has("arrowup")) && p.ground) p.vy = this.bankai ? -520 : -470;
      p.vy = Math.min(p.vy + 1500 * dt, 900);
    } else {
      for (let i = 0; i < 2; i++) this.parts.push({ x: p.x + 6, y: p.y + 14, vx: 0, vy: 0, life: 0.25, color: "rgba(255,255,255,0.7)", s: 6 });
    }
    this.move(p, dt);
    if (p.dash <= 0 && Math.abs(p.vx) > 400) p.vx *= 0.8;
    if (p.y > WH * TS) { p.x = this.spawn.x; p.y = this.spawn.y; }

    // use item
    const a = this.aim();
    const slot = HOTBAR[this.sel] ?? "sword";
    if (p.swing > 0) p.swing -= dt;
    if (this.mouse.down) {
      if (slot === "sword") {
        if (p.swing <= 0) { p.swing = this.bankai ? 0.2 : 0.3; p.swingHit = new Set(); p.face = Math.sign(a.dx) || 1; }
      } else {
        const tx = Math.floor(a.wx / TS), ty = Math.floor(a.wy / TS);
        const reach = Math.hypot(tx * TS + 8 - (p.x + 6), ty * TS + 8 - (p.y + 14)) < TS * 6;
        if (reach && slot === "pick") {
          const t = this.get(tx, ty);
          if (t !== AIR && tx >= 0 && ty >= 0 && tx < WW && ty < WH - 2) {
            if (this.mine.x !== tx || this.mine.y !== ty) this.mine = { x: tx, y: ty, p: 0 };
            this.mine.p += dt * (this.bankai ? 2 : 1) / (HARD[t] ?? 0.5);
            if (this.r() < 0.3) this.parts.push({ x: tx * TS + 8, y: ty * TS + 8, vx: (this.r() - 0.5) * 120, vy: -this.r() * 120, life: 0.3, color: TILE_COLOR[t] ?? "#fff", s: 2 });
            if (this.mine.p >= 1) {
              this.set(tx, ty, AIR);
              const d = DROP[t];
              if (d) this.drops.push({ x: tx * TS + 4, y: ty * TS + 4, vy: 0, item: d, n: 1 });
              if (t === LOG) { // fell the tree above
                let yy = ty - 1;
                while (this.get(tx, yy) === LOG) { this.set(tx, yy, AIR); this.drops.push({ x: tx * TS + 4, y: yy * TS, vy: 0, item: "wood", n: 1 }); yy--; }
                for (let y2 = yy - 3; y2 <= yy + 3; y2++) for (let x2 = tx - 3; x2 <= tx + 3; x2++) if (this.get(x2, y2) === LEAF) this.set(x2, y2, AIR);
              }
              this.mine = { x: -1, y: -1, p: 0 };
            }
          }
        } else if (reach && slot !== "pick") {
          const item = slot as Item, tile = PLACE[item];
          if (tile !== undefined && this.inv[item] > 0 && this.get(tx, ty) === AIR || (tile !== undefined && this.inv[item] > 0 && this.get(tx, ty) === LEAF)) {
            const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx = 0, dy = 0]) => this.get(tx + dx, ty + dy) !== AIR) || (this.walls[ty * WW + tx] ?? 0) > 0;
            const overlap = SOLID.has(tile ?? 0) && tx * TS < p.x + p.w && tx * TS + TS > p.x && ty * TS < p.y + p.h && ty * TS + TS > p.y;
            const enemyOverlap = this.enemies.some((e) => tx * TS < e.x + e.w && tx * TS + TS > e.x && ty * TS < e.y + e.h && ty * TS + TS > e.y);
            if (near && !overlap && !enemyOverlap && tile !== undefined) { this.set(tx, ty, tile); this.inv[item]--; }
          }
        }
      }
    } else this.mine.p = Math.max(0, this.mine.p - dt * 2);

    // sword hits
    if (p.swing > 0) {
      const reach = (this.unlocked.has("shikai") ? 50 : 38) * (this.bankai ? 1.3 : 1) * (this.z.element === "light" ? 1.2 : 1);
      const cx = p.x + p.w / 2, cy = p.y + 12;
      for (const e of this.enemies) {
        if (p.swingHit.has(e)) continue;
        const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
        const nx = Math.max(e.x, Math.min(cx + p.face * reach * 0.5, e.x + e.w)), ny = Math.max(e.y, Math.min(cy, e.y + e.h));
        if (Math.hypot(nx - cx, ny - cy) < reach && (ex - cx) * p.face > -12) {
          p.swingHit.add(e); this.hurtEnemy(e, 12 * this.mult(), p.face, this.unlocked.has("shikai"));
        }
      }
    }

    // projectiles
    for (const pr of this.projs) {
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      if (!pr.pierce && this.solid(Math.floor(pr.x / TS), Math.floor(pr.y / TS))) pr.life = 0;
      if (pr.friendly) {
        for (const e of this.enemies) {
          if (pr.hit.has(e)) continue;
          if (pr.x + pr.r > e.x && pr.x - pr.r < e.x + e.w && pr.y + pr.r > e.y && pr.y - pr.r < e.y + e.h) { pr.hit.add(e); this.hurtEnemy(e, pr.dmg, pr.vx, true); }
        }
        if (this.r() < 0.7) this.parts.push({ x: pr.x, y: pr.y, vx: (this.r() - 0.5) * 60, vy: (this.r() - 0.5) * 60, life: 0.3, color: pr.color, s: 3 });
      } else if (pr.x > p.x && pr.x < p.x + p.w && pr.y > p.y - pr.r && pr.y < p.y + p.h + pr.r) { this.hurtPlayer(pr.dmg, pr.x - pr.vx); pr.life = 0; }
    }
    this.projs = this.projs.filter((x) => x.life > 0);

    // enemies
    const night = this.isNight();
    for (const e of this.enemies) {
      e.t += dt; e.cd -= dt; e.hurt -= dt; e.slow -= dt;
      if (e.dot > 0) { e.dot -= dt; e.hp -= 6 * dt; }
      const sm = e.slow > 0 ? 0.45 : 1;
      const dx = p.x + p.w / 2 - (e.x + e.w / 2), dy = p.y + p.h / 2 - (e.y + e.h / 2);
      if (e.kind === "hollow") {
        const tv = Math.sign(dx) * 95 * sm;
        e.vx += (tv - e.vx) * Math.min(1, dt * (e.ground ? 5 : 1));
        e.vy = Math.min(e.vy + 1500 * dt, 900);
        const wall = this.move(e, dt);
        if ((wall || dy < -40) && e.ground && e.cd <= 0) { e.vy = -460; e.cd = 0.8; }
      } else if (e.kind === "flyer") {
        const l = Math.hypot(dx, dy) || 1;
        e.vx += (dx / l * 150 * sm - e.vx) * dt * 2;
        e.vy += (dy / l * 150 * sm + Math.sin(e.t * 4) * 60 - e.vy) * dt * 2;
        this.move(e, dt, false);
      } else {
        e.vx = Math.sign(dx) * 30 * sm;
        e.vy = Math.min(e.vy + 1500 * dt, 900);
        this.move(e, dt);
        if (e.cd <= 0 && Math.abs(dx) < 600) {
          e.cd = 4;
          const l = Math.hypot(dx, dy) || 1;
          this.projs.push({ x: e.x + e.w / 2, y: e.y + 30, vx: dx / l * 380, vy: dy / l * 380, life: 2.5, dmg: 35, friendly: false, color: "#ff1d3d", r: 12, pierce: true, hit: new Set() });
        }
      }
      if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) this.hurtPlayer(e.kind === "menos" ? 30 : e.kind === "flyer" ? 12 : 16, e.x + e.w / 2);
    }
    for (const e of this.enemies) if (e.hp <= 0) {
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      for (let i = 0; i < 25; i++) this.parts.push({ x: ex, y: ey, vx: (this.r() - 0.5) * 300, vy: (this.r() - 0.5) * 300, life: 0.7, color: i % 2 ? "#ffffff" : "#222", s: 4 });
      if (e.kind === "menos") { this.drops.push({ x: ex, y: ey, vy: -200, item: "core", n: 1 }); this.drops.push({ x: ex, y: ey, vy: -200, item: "mask", n: 6 }); this.say("A Menos Grande was purified!"); }
      else if (this.r() < 0.75) this.drops.push({ x: ex, y: ey, vy: -150, item: "mask", n: 1 + Math.floor(this.r() * 2) });
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0 && Math.abs(e.x - p.x) < 1600);

    // spawning
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 1;
      const ptx = Math.floor(p.x / TS), depth = Math.floor(p.y / TS) - (this.top[ptx] ?? 60);
      const under = depth > 12;
      const cap = night || under ? 7 : 3;
      const chance = night ? 0.55 : under ? 0.35 : 0.12;
      if (this.enemies.length < cap && this.r() < chance) this.spawnEnemy(night, under);
    }

    // drops
    for (const d of this.drops) {
      const dx = p.x + 6 - d.x, dy = p.y + 14 - d.y, l = Math.hypot(dx, dy);
      if (l < 70) { d.x += dx / l * 300 * dt; d.y += dy / l * 300 * dt; d.vy = 0; }
      else { d.vy = Math.min(d.vy + 900 * dt, 400); const ny = d.y + d.vy * dt; if (this.solid(Math.floor(d.x / TS), Math.floor((ny + 6) / TS))) d.vy = 0; else d.y = ny; }
      if (l < 14) { this.inv[d.item] += d.n; d.n = 0; }
    }
    this.drops = this.drops.filter((d) => d.n > 0);
    for (const pa of this.parts) { pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.vy += 200 * dt; pa.life -= dt; }
    this.parts = this.parts.filter((x) => x.life > 0);
    if (this.parts.length > 600) this.parts.splice(0, this.parts.length - 600);
  }

  spawnEnemy(night: boolean, under: boolean) {
    const p = this.p;
    for (let tries = 0; tries < 12; tries++) {
      const side = this.r() < 0.5 ? -1 : 1;
      const tx = Math.floor(p.x / TS) + side * (32 + Math.floor(this.r() * 14));
      if (tx < 2 || tx >= WW - 2) continue;
      const menos = night && !under && this.r() < 0.08 && !this.enemies.some((e) => e.kind === "menos");
      const deepMenos = under && p.y / TS > 150 && this.r() < 0.05;
      const flyer = !menos && this.r() < (under ? 0.45 : 0.3);
      let ty: number;
      if (under) {
        ty = Math.floor(p.y / TS) + Math.floor((this.r() - 0.5) * 20);
        if (this.solid(tx, ty) || this.solid(tx, ty - 1)) continue;
      } else ty = (this.top[tx] ?? 60) - 1;
      const big = menos || deepMenos;
      const w = big ? 40 : flyer ? 22 : 22, h = big ? 110 : flyer ? 18 : 26;
      const hpBase = big ? 600 : flyer ? 40 : 60;
      const e: Enemy = { x: tx * TS, y: ty * TS - h + TS, vx: 0, vy: 0, w, h, ground: false, kind: big ? "menos" : flyer ? "flyer" : "hollow", hp: hpBase, max: hpBase, cd: 2, hurt: 0, dot: 0, slow: 0, t: this.r() * 10 };
      if (this.hits(e) && !big) continue;
      if (big) e.y = ((this.top[tx] ?? 60) * TS) - h - 1;
      this.enemies.push(e);
      if (big) this.say("You feel a massive reiatsu... a Menos Grande has appeared!");
      return;
    }
  }

  isNight() { return this.time > 0.75 || this.time < 0.25; }
  daylight() { const s = Math.sin((this.time - 0.25) * Math.PI * 2); return Math.max(0.12, Math.min(1, s * 2 + 0.6)); }

  // ---------- render ----------
  resize(w: number, h: number) {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = w * dpr; this.canvas.height = h * dpr;
    this.canvas.style.width = w + "px"; this.canvas.style.height = h + "px";
    this.vw = w / ZOOM; this.vh = h / ZOOM;
  }

  render() {
    const c = this.ctx, p = this.p, dpr = window.devicePixelRatio || 1;
    this.cam.x = Math.max(0, Math.min(WW * TS - this.vw, p.x - this.vw / 2));
    this.cam.y = Math.max(0, Math.min(WH * TS - this.vh, p.y - this.vh / 2));
    const cx = Math.floor(this.cam.x), cy = Math.floor(this.cam.y);
    c.setTransform(dpr * ZOOM, 0, 0, dpr * ZOOM, 0, 0);
    c.imageSmoothingEnabled = false;
    const day = this.daylight();
    // sky
    const g = c.createLinearGradient(0, 0, 0, this.vh);
    const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v * day + (b[i] ?? 0) * (1 - day))).join(",")})`;
    g.addColorStop(0, mix([92, 150, 220], [8, 8, 28])); g.addColorStop(1, mix([200, 225, 245], [30, 20, 50]));
    c.fillStyle = g; c.fillRect(0, 0, this.vw, this.vh);
    // moon / sun
    const ang = this.time * Math.PI * 2;
    c.fillStyle = this.isNight() ? "#f4f1e6" : "#fff4c2";
    c.beginPath(); c.arc(this.vw / 2 - Math.cos(ang) * this.vw * 0.45, this.vh * 0.6 - Math.sin(ang - Math.PI / 2) * -this.vh * 0.5 - this.vh * 0.1, this.isNight() ? 22 : 26, 0, Math.PI * 2); c.fill();
    // distant Seireitei walls
    c.fillStyle = mix([170, 180, 200], [25, 22, 45]);
    for (let i = 0; i < 12; i++) {
      const bx = ((i * 260 - cx * 0.15) % 3120 + 3120) % 3120 - 200, by = this.vh * 0.45 - cy * 0.08 + 60;
      c.fillRect(bx, by, 140, 300); c.fillRect(bx + 50, by - 60, 40, 60);
      c.beginPath(); c.moveTo(bx + 40, by - 60); c.lineTo(bx + 70, by - 80); c.lineTo(bx + 100, by - 60); c.fill();
    }
    c.translate(-cx, -cy);
    const x0 = Math.max(0, Math.floor(cx / TS)), x1 = Math.min(WW - 1, Math.ceil((cx + this.vw) / TS));
    const y0 = Math.max(0, Math.floor(cy / TS)), y1 = Math.min(WH - 1, Math.ceil((cy + this.vh) / TS));
    // tiles
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = this.get(x, y), px = x * TS, py = y * TS;
      const w = this.walls[y * WW + x] ?? 0;
      if (w && !SOLID.has(t)) { c.fillStyle = w === 1 ? "#3a2616" : "#34353b"; c.fillRect(px, py, TS + 0.6, TS + 0.6); }
      if (t === AIR) continue;
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (t === SHRINE) {
        c.fillStyle = "#c8102e"; c.fillRect(px + 1, py + 3, 14, 2); c.fillRect(px + 3, py + 3, 2, 13); c.fillRect(px + 11, py + 3, 2, 13); c.fillRect(px + 2, py + 7, 12, 2);
        c.fillStyle = "#111"; c.fillRect(px, py + 1, 16, 2); continue;
      }
      if (t === TORCH) { c.fillStyle = "#6b4428"; c.fillRect(px + 7, py + 6, 2, 9); c.fillStyle = (h + Math.floor(performance.now() / 120)) % 2 ? "#ffcf4a" : "#ff8a2b"; c.fillRect(px + 6, py + 3, 4, 4); continue; }
      c.fillStyle = TILE_COLOR[t] ?? "#f0f"; c.fillRect(px, py, TS + 0.6, TS + 0.6);
      c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(px + (h % 10), py + ((h >> 4) % 10), 4, 3);
      if (t === GRASS) { c.fillStyle = "#6b4428"; c.fillRect(px, py + 5, TS, 11); c.fillStyle = "#5fc04a"; c.fillRect(px, py, TS, 3); }
      if (t === SHARD) { c.fillStyle = "#5fd4ff"; c.fillRect(px + 3 + (h % 4), py + 4, 3, 3); c.fillRect(px + 9, py + 9 + (h % 3), 3, 3); }
      if (t === CRYSTAL) { c.fillStyle = "#c69bff"; c.fillRect(px + 4, py + 3, 3, 6); c.fillRect(px + 9, py + 7, 3, 6); c.fillStyle = "#f2e6ff"; c.fillRect(px + 5, py + 4, 1, 2); }
      if (t === SEKKI) { c.fillStyle = "#3a3846"; c.fillRect(px, py, TS, 1); c.fillRect(px, py, 1, TS); }
      if (t === PLANK) { c.fillStyle = "#8a5a2f"; c.fillRect(px, py + 7, TS, 1); }
      if (t === LEAF) { c.fillStyle = "#3f9a46"; c.fillRect(px + (h % 8), py + ((h >> 3) % 8), 5, 5); }
      if (SOLID.has(t) && !this.solid(x, y - 1) && t !== GRASS) { c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(px, py, TS, 2); }
    }
    // mining crack
    if (this.mine.p > 0 && this.mine.x >= 0) { c.fillStyle = `rgba(0,0,0,${this.mine.p * 0.6})`; c.fillRect(this.mine.x * TS, this.mine.y * TS, TS, TS); }
    // drops
    for (const d of this.drops) { c.fillStyle = d.item === "mask" ? "#f5f5f5" : d.item === "core" ? "#ff2b4a" : d.item === "shard" ? "#5fd4ff" : d.item === "crystal" ? "#c69bff" : "#c9a05a"; c.fillRect(d.x - 4, d.y - 4, 8, 8); }
    // enemies
    for (const e of this.enemies) this.drawEnemy(e);
    this.drawPlayer();
    // lighting
    const torches: number[][] = [];
    for (let y = y0 - 8; y <= y1 + 8; y++) for (let x = x0 - 8; x <= x1 + 8; x++) if (this.get(x, y) === TORCH) torches.push([x, y]);
    const ptx = (p.x + 6) / TS, pty = (p.y + 14) / TS;
    const lw = x1 - x0 + 1, lh = y1 - y0 + 1;
    if (!this.light) { this.light = document.createElement("canvas"); }
    if (this.light.width !== lw || this.light.height !== lh) { this.light.width = lw; this.light.height = lh; }
    const lc = this.light.getContext("2d");
    if (lc) {
      const img = lc.createImageData(lw, lh);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const top = this.top[x] ?? 0;
        let L = y <= top ? day : Math.max(0, 1 - (y - top) / 7) * day;
        const pd = Math.hypot(x + 0.5 - ptx, y + 0.5 - pty);
        L = Math.max(L, (this.bankai || this.hollow > 0 ? 0.9 : 0.55) * (1 - pd / (this.bankai ? 10 : 6)));
        for (const [tx = 0, ty = 0] of torches) { const d = Math.hypot(x - tx, y - ty); if (d < 9) L = Math.max(L, 1 - d / 9); }
        const t = this.get(x, y);
        if (t === CRYSTAL || t === SHARD) L = Math.max(L, 0.35);
        img.data[((y - y0) * lw + (x - x0)) * 4 + 3] = Math.round((1 - Math.max(0.02, Math.min(1, L))) * 255);
      }
      lc.putImageData(img, 0, 0);
      c.imageSmoothingEnabled = true;
      c.drawImage(this.light, x0 * TS - TS / 2, y0 * TS - TS / 2, lw * TS + TS, lh * TS + TS);
      c.imageSmoothingEnabled = false;
    }
    // glowing stuff on top
    for (const pr of this.projs) {
      c.fillStyle = pr.color; c.globalAlpha = 0.9;
      if (pr.friendly && pr.r > 6) {
        c.save(); c.translate(pr.x, pr.y); c.rotate(Math.atan2(pr.vy, pr.vx));
        c.beginPath(); c.ellipse(0, 0, pr.r * 0.6, pr.r * 1.6, 0, -Math.PI / 2, Math.PI / 2); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-2, 0, pr.r * 0.25, pr.r * 1.2, 0, -Math.PI / 2, Math.PI / 2); c.fill(); c.restore();
      } else { c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1;
    }
    for (const pa of this.parts) { c.globalAlpha = Math.min(1, pa.life * 2.5); c.fillStyle = pa.color; c.fillRect(pa.x - pa.s / 2, pa.y - pa.s / 2, pa.s, pa.s); }
    c.globalAlpha = 1;
    // enemy hp bars
    for (const e of this.enemies) if (e.hp < e.max) { c.fillStyle = "#000"; c.fillRect(e.x, e.y - 7, e.w, 4); c.fillStyle = "#e0253f"; c.fillRect(e.x, e.y - 7, e.w * Math.max(0, e.hp / e.max), 4); }
    // cursor tile highlight
    const a = this.aim(), slot = HOTBAR[this.sel];
    if (slot !== "sword") { c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 1; c.strokeRect(Math.floor(a.wx / TS) * TS + 0.5, Math.floor(a.wy / TS) * TS + 0.5, TS - 1, TS - 1); }
  }

  drawEnemy(e: Enemy) {
    const c = this.ctx;
    const flash = e.hurt > 0;
    if (e.kind === "menos") {
      c.fillStyle = flash ? "#fff" : "#141414"; c.fillRect(e.x, e.y + 10, e.w, e.h - 10);
      c.beginPath(); c.moveTo(e.x, e.y + 14); c.lineTo(e.x + e.w / 2, e.y - 6); c.lineTo(e.x + e.w, e.y + 14); c.fill();
      c.fillStyle = "#f2f2f2"; c.fillRect(e.x + 6, e.y + 6, e.w - 12, 30); c.fillRect(e.x + e.w / 2 - 3, e.y + 34, 6, 18);
      c.fillStyle = "#000"; c.fillRect(e.x + 10, e.y + 16, 6, 4); c.fillRect(e.x + e.w - 16, e.y + 16, 6, 4);
      if (e.cd < 0.6) { c.fillStyle = "#ff1d3d"; c.beginPath(); c.arc(e.x + e.w / 2, e.y + 30, 8 * (1 - e.cd), 0, Math.PI * 2); c.fill(); }
      return;
    }
    const body = flash ? "#fff" : "#1b1b1f";
    c.fillStyle = body;
    if (e.kind === "flyer") {
      const flap = Math.sin(e.t * 14) * 6;
      c.fillRect(e.x + 6, e.y + 4, 10, 10);
      c.beginPath(); c.moveTo(e.x + 6, e.y + 8); c.lineTo(e.x - 4, e.y + flap); c.lineTo(e.x + 6, e.y + 12); c.fill();
      c.beginPath(); c.moveTo(e.x + 16, e.y + 8); c.lineTo(e.x + 26, e.y + flap); c.lineTo(e.x + 16, e.y + 12); c.fill();
      c.fillStyle = "#eee"; c.fillRect(e.x + 7, e.y + 2, 8, 7); c.fillStyle = "#c00"; c.fillRect(e.x + 9, e.y + 5, 1, 1); c.fillRect(e.x + 12, e.y + 5, 1, 1);
      return;
    }
    const f = e.vx >= 0 ? 1 : -1, step = Math.sin(e.t * 10) * 2;
    c.fillRect(e.x + 2, e.y + 8, 18, 12);
    c.fillRect(e.x + 3, e.y + 20, 4, 6 + step); c.fillRect(e.x + 15, e.y + 20, 4, 6 - step);
    c.fillStyle = "#3a0b0b"; c.fillRect(e.x + 9, e.y + 12, 4, 4); // hollow hole
    c.fillStyle = "#efefef"; c.fillRect(e.x + (f > 0 ? 10 : 0), e.y, 12, 10);
    c.fillStyle = "#000"; c.fillRect(e.x + (f > 0 ? 15 : 3), e.y + 3, 2, 2); c.fillStyle = "#b00"; c.fillRect(e.x + (f > 0 ? 12 : 2), e.y + 7, 8, 1);
  }

  drawPlayer() {
    const c = this.ctx, p = this.p, f = p.face;
    if (p.inv > 0 && Math.floor(p.inv * 20) % 2) return;
    const col = ELEMENT_COLOR[this.z.element];
    const x = Math.round(p.x), y = Math.round(p.y);
    if (this.bankai || this.hollow > 0) {
      c.globalAlpha = 0.35 + Math.sin(performance.now() / 90) * 0.1; c.fillStyle = this.hollow > 0 ? "#1a0005" : col;
      c.beginPath(); c.ellipse(x + 6, y + 14, 16, 22, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    }
    const run = Math.abs(p.vx) > 20 && p.ground ? Math.sin(performance.now() / 70) * 3 : 0;
    c.fillStyle = "#0c0c10"; c.fillRect(x + 2, y + 20, 3, 8 + run); c.fillRect(x + 7, y + 20, 3, 8 - run); // hakama legs
    c.fillStyle = this.bankai ? "#111" : "#16161c"; c.fillRect(x, y + 9, 12, 13); // shihakusho
    c.fillStyle = "#f2f2f2"; c.fillRect(x + 4, y + 9, 4, 3); c.fillRect(x, y + 17, 12, 2); // collar + sash
    c.fillStyle = "#f1c9a5"; c.fillRect(x + 2, y + 1, 9, 8); // face
    c.fillStyle = "#e8712a"; c.fillRect(x + 1, y - 1, 11, 3); c.fillRect(x + (f > 0 ? 1 : 9), y, 3, 5); // spiky hair
    c.fillRect(x + 3, y - 3, 2, 2); c.fillRect(x + 7, y - 3, 2, 2);
    c.fillStyle = "#000"; c.fillRect(x + (f > 0 ? 8 : 3), y + 4, 2, 2);
    if (this.hollow > 0) { c.fillStyle = "#fafafa"; c.fillRect(x + 1, y + 1, 11, 8); c.fillStyle = "#c00010"; c.fillRect(x + (f > 0 ? 8 : 3), y + 1, 1, 8); c.fillStyle = "#000"; c.fillRect(x + (f > 0 ? 7 : 3), y + 3, 3, 2); c.fillStyle = "#ffd400"; c.fillRect(x + (f > 0 ? 8 : 4), y + 3, 1, 1); }
    // blade
    const slot = HOTBAR[this.sel];
    c.save(); c.translate(x + 6 + f * 4, y + 14);
    let ang: number;
    if (p.swing > 0) { const dur = this.bankai ? 0.2 : 0.3; const t = 1 - p.swing / dur; ang = (-2.2 + t * 3.2) * f; if (f < 0) ang = Math.PI - (-2.2 + t * 3.2); }
    else ang = f > 0 ? -0.9 : Math.PI + 0.9;
    if (slot === "sword") {
      c.rotate(ang);
      const len = this.bankai ? 30 : this.unlocked.has("shikai") ? 26 : 22;
      c.fillStyle = "#5a1414"; c.fillRect(0, -1.5, 6, 3); c.fillStyle = "#d9b44a"; c.fillRect(6, -3, 2, 6);
      c.fillStyle = this.bankai ? "#0a0a0a" : this.unlocked.has("shikai") ? col : "#d8dde6"; c.fillRect(8, -1.5, len, 3);
      c.fillStyle = "#fff"; c.fillRect(8, -1.5, len, 1);
      if (p.swing > 0 && this.unlocked.has("shikai")) { c.globalAlpha = 0.4; c.fillStyle = col; c.fillRect(8, -5, len + 4, 10); c.globalAlpha = 1; }
    } else if (slot === "pick") {
      c.rotate(this.mouse.down ? ang + Math.sin(performance.now() / 60) * 0.8 : ang);
      c.fillStyle = "#7a5230"; c.fillRect(0, -1, 16, 2); c.fillStyle = "#9aa3b0"; c.fillRect(14, -6, 3, 12);
    }
    c.restore();
  }

  snapshot(): Snapshot {
    const h = Math.floor(this.time * 24), m = Math.floor((this.time * 24 - h) * 60);
    const ptx = Math.floor(this.p.x / TS);
    return {
      hp: this.p.hp, maxHp: 100, rei: this.p.rei, maxRei: 100, inv: { ...this.inv }, sel: this.sel,
      unlocked: [...this.unlocked], cds: { ...this.cds }, bankai: this.bankai, hollow: this.hollow,
      time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, night: this.isNight(),
      nearShrine: this.nearShrine(), depth: Math.floor(this.p.y / TS) - (this.top[ptx] ?? 0), log: [...this.log],
    };
  }
}
