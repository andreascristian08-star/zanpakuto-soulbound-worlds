// Two (or more) independent game clients in one shared world, connected through the same session code the
// browser uses, over an in-memory network with a controllable clock, latency, loss, duplicates and drops.
import { describe, expect, it } from "vitest";
import { bossById } from "../game/story";
import { Game, WW, chestCount, chestFrom } from "../game/engine";
import { BOSSES } from "../game/story";
import { xpNeed } from "../game/rpg";
import { MemoryHub, type MemoryTransport } from "../game/net/transport";
import { BOSS_REWARD_RANGE, MpSession, type SessionEvent } from "../game/net/session";
import { charOf, mergeSave, worldOf, asCharSave, asWorldDoc, type WorldDoc } from "../game/net/saves";
import { DROP_MS, HOST_AWAY_MS, INTERP_DELAY_MS, PROTOCOL } from "../game/net/protocol";
import { ZANPAKUTO } from "../game/zanpakuto";
import { MARBLE } from "../game/blocks";
import type { Look } from "../game/look";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const SEED = 4242;
const OWNER = "owner-uid-0001";
const zHost = ZANPAKUTO[0]!, zGuest = ZANPAKUTO[3]!;
const GUEST_LOOK: Look = { hair: "#ff8fc0", style: 2, skin: "#8a5a3c", robe: "#5a1420", sash: "#d9b44a" };

interface Client { g: Game; s: MpSession; t: MemoryTransport; events: SessionEvent[] }

/** A world, its host, and helpers to add guests and run time forward. */
function world(opts: { tileLogMax?: number; maxPlayers?: number; seed?: number } = {}) {
  const hub = new MemoryHub(opts.seed ?? 7);
  const clients: Client[] = [];
  const saves: WorldDoc[] = [];
  const connect = (g: Game, role: "host" | "guest", n: number, name: string, tileSeq: number): Client => {
    const t = hub.transport();
    const events: SessionEvent[] = [];
    const c: Client = { g, t, events, s: null as unknown as MpSession };
    c.s = new MpSession({
      role, sid: `session-${role}-${n}-abcdef`, uid: role === "host" ? OWNER : `guest-uid-${n}-xyz`, name, transport: t, game: g, ownerUid: OWNER,
      tileSeq, now: () => hub.now, ...(opts.tileLogMax ? { tileLogMax: opts.tileLogMax } : {}), ...(opts.maxPlayers ? { maxPlayers: opts.maxPlayers } : {}),
      ...(role === "host" ? { saveWorld: async () => { const d = JSON.parse(JSON.stringify(worldOf(g, c.s.seqOfTiles))) as WorldDoc; saves.push(d); return d.tileSeq; } } : {}),
    });
    c.s.on((e) => events.push(e));
    c.s.start();
    clients.push(c);
    return c;
  };
  const host = connect(new Game(fakeCanvas(), zHost, SEED), "host", 0, "Alex", 0);
  /** Guests load the world as the database last had it, like the real join does. */
  const guest = (n: number, name: string, doc?: WorldDoc) => {
    const d = doc ?? (JSON.parse(JSON.stringify(worldOf(host.g, host.s.seqOfTiles))) as WorldDoc);
    const fresh = charOf(new Game(fakeCanvas(), zGuest, SEED, undefined, GUEST_LOOK));
    const g = new Game(fakeCanvas(), zGuest, SEED, mergeSave(d.save, fresh));
    return connect(g, "guest", n, name, d.tileSeq);
  };
  /** Run `ms` of time at 60 frames a second. `each` runs before every frame. */
  const run = (ms: number, each?: (frame: number) => void) => {
    const frames = Math.round(ms / (1000 / 60));
    for (let i = 0; i < frames; i++) { each?.(i); hub.advance(1000 / 60); for (const c of clients) c.s.frame(); }
  };
  return { hub, host, guest, run, clients, saves, connect };
}

const remoteOf = (viewer: Client, of: Client) => viewer.g.others.get(of.s.sid);
const sameTiles = (a: Game, b: Game) => { for (let i = 0; i < a.tiles.length; i++) if (a.tiles[i] !== b.tiles[i]) return false; return true; };

describe("multiplayer: two independent clients", () => {
  it("join the same world and see each other, with names and a player list", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1000);
    expect(remoteOf(w.host, bea)?.name).toBe("Bea");
    expect(remoteOf(bea, w.host)?.name).toBe("Alex");
    expect(remoteOf(bea, w.host)?.host).toBe(true);
    expect(remoteOf(w.host, bea)?.host).toBe(false);
    const list = bea.s.status().players;
    expect(list.map((p) => [p.name, p.role, p.me])).toEqual([["Alex", "host", false], ["Bea", "guest", true]]);
    expect(w.host.events).toContainEqual({ kind: "joined", name: "Bea", role: "guest" });
    expect(bea.s.status().hostOnline).toBe(true);
    // the guest measured its round trip to the host: two hops of 40 ms
    expect(bea.s.status().ping).toBeGreaterThanOrEqual(75);
    expect(bea.s.status().ping).toBeLessThan(120);
  });

  it("loads the same world for the guest, generated from the same seed and the host's changes", () => {
    const w = world();
    const x = 300, y = w.host.g.top[x]!;
    w.host.g.set(x, y, 0); w.host.g.set(x + 1, y, 0);
    w.run(200);
    const bea = w.guest(1, "Bea");
    w.run(500);
    expect(sameTiles(w.host.g, bea.g)).toBe(true);
    // a character of their own: the guest kept their blade, look and fresh inventory, not the host's
    expect(bea.g.z.wielder).toBe(zGuest.wielder);
    expect(bea.g.look).toEqual(GUEST_LOOK);
    expect(bea.g.char).not.toBe(w.host.g.char);
  });

  it("shows movement smoothly: interpolated between updates, never jumping, a fixed delay behind", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1000);
    const h = w.host.g.p, seen: number[] = [];
    const startX = h.x;
    w.run(3000, () => { h.x += 2; h.vx = 120; h.ground = true; seen.push(remoteOf(bea, w.host)!.x); });
    const steps = seen.slice(30).map((v, i, a) => (i ? v - a[i - 1]! : 0)).slice(1);
    // updates arrive 6 times a second (20 px apart), yet the drawn player moves about 2 px every frame
    expect(Math.max(...steps)).toBeLessThan(4.5);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    // and trails the real position by roughly the interpolation delay plus latency
    const lagPx = h.x - seen[seen.length - 1]!;
    const expected = ((INTERP_DELAY_MS + 40) / 1000) * 120;
    expect(lagPx).toBeGreaterThan(expected * 0.6);
    expect(lagPx).toBeLessThan(expected * 1.6);
    expect(h.x - startX).toBeCloseTo(360, 0);
    // the walk is shown as walking
    expect(remoteOf(bea, w.host)!.moving).toBe(true);
    expect(remoteOf(bea, w.host)!.anim).toBeGreaterThan(0);
  });

  it("copes with jitter, lost and duplicated movement messages", () => {
    const w = world();
    w.hub.jitter = 60; w.hub.loss = 0.15; w.hub.dup = 0.2;
    const bea = w.guest(1, "Bea");
    w.run(1000);
    const h = w.host.g.p, seen: number[] = [];
    w.run(4000, () => { h.x += 2; h.vx = 120; seen.push(remoteOf(bea, w.host)!.x); });
    const steps = seen.slice(60).map((v, i, a) => (i ? v - a[i - 1]! : 0)).slice(1);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(-0.01); // never moves backwards
    expect(Math.max(...steps)).toBeLessThan(12);
    expect(Math.abs(h.x - seen[seen.length - 1]!)).toBeLessThan(80);
  });

  it("synchronises appearance, held item, transformation, swings and the Mukuro mask", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(500);
    bea.g.sel = bea.g.hotbar.indexOf("pick");
    bea.g.bankai = true; bea.g.formId = "bankai"; bea.g.hollow = 5;
    bea.g.p.swing = 0.1; bea.g.p.swingDur = 0.25; bea.g.p.face = -1;
    w.run(400);
    const r = remoteOf(w.host, bea)!;
    expect(r.look).toEqual(GUEST_LOOK);
    expect(r.held).toBe("pick");
    expect(r.form).toBe("bankai");
    expect(r.mask).toBe(true);
    expect(r.face).toBe(-1);
    expect(r.swing).toBeGreaterThan(0);
    expect(r.level).toBe(1);
  });

  it("sends the host's block changes to guests, in every realm, through loss and duplicates", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(500);
    w.hub.loss = 0.3; w.hub.dup = 0.3;
    for (let i = 0; i < 400; i++) { const x = 100 + (i % 200), y = w.host.g.top[x]! + Math.floor(i / 200); w.host.g.set(x, y, 0); if (i % 25 === 0) w.run(50); }
    expect(w.host.s.seqOfTiles).toBeGreaterThan(350);
    w.run(4000);
    expect(sameTiles(w.host.g, bea.g)).toBe(true);
    expect(bea.s.seqOfTiles).toBe(w.host.s.seqOfTiles);
    // a change in a realm the guest is not in waits for them there
    w.hub.loss = 0; w.hub.dup = 0;
    w.host.g.swap("hueco");
    const hx = 450, hy = w.host.g.top[hx]!;
    w.host.g.set(hx, hy, 0);
    w.host.g.swap("living");
    w.run(500);
    bea.g.swap("hueco");
    expect(bea.g.get(hx, hy)).toBe(0);
    expect(bea.g.get(hx, hy)).toBe(w.host.g.maps.hueco!.tiles[hy * WW + hx]);
  });

  it("ends with identical worlds over many unreliable networks", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const w = world({ seed });
      const bea = w.guest(1, "Bea");
      w.run(300);
      w.hub.loss = 0.4; w.hub.dup = 0.25; w.hub.jitter = 80;
      for (let i = 0; i < 150; i++) { const x = 150 + (i % 75); w.host.g.set(x, w.host.g.top[x]!, 0); if (i % 10 === 0) w.run(40); }
      w.run(8000);
      expect(sameTiles(w.host.g, bea.g), `network seed ${seed}`).toBe(true);
      expect(bea.s.seqOfTiles).toBe(w.host.s.seqOfTiles);
    }
  });

  it("does not report a newly generated realm as block changes", () => {
    const w = world();
    w.run(200);
    const before = w.host.s.seqOfTiles;
    w.host.g.swap("soul"); w.host.g.swap("hueco"); w.host.g.swap("living");
    expect(w.host.s.seqOfTiles).toBe(before);
  });

  it("lets a guest reconnect and catch up on exactly what it missed", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(500);
    bea.t.drop();
    for (let i = 0; i < 50; i++) w.host.g.set(200 + i, w.host.g.top[200 + i]!, 0);
    expect(w.host.s.seqOfTiles).toBe(50);
    expect(sameTiles(w.host.g, bea.g)).toBe(false);
    w.run(2000);
    expect(remoteOf(w.host, bea)?.status).toBe("away");
    expect(w.host.events.some((e) => e.kind === "left")).toBe(false); // a short drop is not a leave
    bea.t.restore();
    w.run(1500);
    expect(sameTiles(w.host.g, bea.g)).toBe(true);
    expect(bea.s.seqOfTiles).toBe(50);
    expect(remoteOf(w.host, bea)?.status).toBe("ok");
    expect(bea.events.filter((e) => e.kind === "connection").map((e) => (e as { status: string }).status)).toEqual(["open", "reconnecting", "open"]);
  });

  it("has a guest that fell too far behind reload the saved world", async () => {
    const w = world({ tileLogMax: 20 });
    const bea = w.guest(1, "Bea");
    w.run(500);
    bea.t.drop();
    for (let i = 0; i < 100; i++) w.host.g.set(200 + i, w.host.g.top[200 + i]!, 0);
    expect(w.host.s.seqOfTiles).toBe(100);
    w.run(500);
    bea.t.restore();
    w.run(200); await new Promise((r) => setTimeout(r, 0)); w.run(500);
    const ev = bea.events.find((e) => e.kind === "resync");
    expect(ev).toBeTruthy();
    expect(w.saves.length).toBe(1);
    expect((ev as { seq: number }).seq).toBe(w.saves[0]!.tileSeq);
    // the reload: the saved world plus the character the guest already has
    const again = new Game(fakeCanvas(), zGuest, SEED, mergeSave(w.saves[0]!.save, charOf(bea.g)));
    expect(sameTiles(w.host.g, again)).toBe(true);
  });

  it("drops a player who stays gone, and announces it", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(500);
    bea.t.drop();
    w.run(DROP_MS + 500);
    expect(remoteOf(w.host, bea)).toBeUndefined();
    expect(w.host.events).toContainEqual({ kind: "left", name: "Bea", role: "guest" });
  });

  it("removes a player at once when they leave on purpose", async () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(500);
    await bea.s.stop();
    w.run(100);
    expect(remoteOf(w.host, bea)).toBeUndefined();
    expect(w.host.events).toContainEqual({ kind: "left", name: "Bea", role: "guest" });
  });

  it("tells guests when the host disconnects, and when they come back", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1000);
    w.host.t.drop();
    w.run(HOST_AWAY_MS + 200);
    expect(bea.events).toContainEqual({ kind: "host-away" });
    expect(bea.s.status().hostOnline).toBe(false);
    w.host.t.restore();
    w.run(1000);
    expect(bea.events).toContainEqual({ kind: "host-back" });
    expect(bea.s.status().hostOnline).toBe(true);
  });

  it("tells guests at once when the host leaves the world", async () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1000);
    await w.host.s.stop();
    w.run(100);
    expect(bea.events).toContainEqual({ kind: "host-left" });
    expect(bea.s.status().hostOnline).toBe(false);
  });

  it("says the host is away when a guest joins a world nobody is hosting", () => {
    const w = world();
    w.host.t.drop();
    const bea = w.guest(1, "Bea");
    w.run(HOST_AWAY_MS - 500);
    expect(bea.events.some((e) => e.kind === "host-away")).toBe(false); // give the host a moment first
    w.run(1000);
    expect(bea.events).toContainEqual({ kind: "host-away" });
  });

  it("follows the host's day and night", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.host.g.time = 0.8; w.host.g.day = 6;
    w.run(1500);
    expect(bea.g.day).toBe(6);
    expect(bea.g.time).toBeCloseTo(0.8, 2);
  });

  it("ignores malformed, oversized and spoofed messages", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(500);
    const x = 250, y = bea.g.top[x]!, before = bea.g.get(x, y);
    const feed = (m: unknown) => bea.t.onMessage(m);
    feed(null); feed("hello"); feed({ k: "st" }); feed({ k: "tiles", v: PROTOCOL, from: "x" });
    // block changes from someone who is not the host
    feed({ k: "tiles", v: PROTOCOL, from: "session-guest-9-zzzzzz", realm: "living", first: 1, list: [x, y, 0] });
    // block changes out of the world
    feed({ k: "tiles", v: PROTOCOL, from: w.host.s.sid, realm: "living", first: 1, list: [WW + 5, y, 0] });
    // a state with absurd numbers
    feed({ k: "st", v: PROTOCOL, from: "session-evil-1-abcdef", seq: 1, t: 1, name: "x", role: "host", realm: "living", x: 1e12, y: 0, vx: 0, vy: 0, face: 1, ground: true, moving: false, swing: 0, held: null, form: "", mask: false, hp: 1, maxHp: 1, level: 1, race: "", look: GUEST_LOOK, ping: 0 });
    w.run(100);
    expect(bea.g.get(x, y)).toBe(before);
    expect(bea.g.others.has("session-evil-1-abcdef")).toBe(false);
    // someone claiming to be the host in their message is not treated as the host
    feed({ k: "st", v: PROTOCOL, from: "session-fake-1-abcdef", seq: 1, t: w.hub.now, name: "Fake", role: "host", realm: "living", x: 10, y: 10, vx: 0, vy: 0, face: 1, ground: true, moving: false, swing: 0, held: null, form: "", mask: false, hp: 1, maxHp: 1, level: 1, race: "", look: GUEST_LOOK, ping: 0, clock: { time: 0.1, day: 99 } });
    expect(bea.g.day).not.toBe(99);
    expect(bea.g.others.get("session-fake-1-abcdef")?.host).toBe(false);
  });

  it("runs four players together, and turns a fifth away", () => {
    const w = world();
    const g1 = w.guest(1, "Bea"), g2 = w.guest(2, "Cal"), g3 = w.guest(3, "Dee");
    w.run(1000);
    for (const c of [w.host, g1, g2, g3]) expect(c.g.others.size).toBe(3);
    const g4 = w.guest(4, "Eve");
    w.run(500);
    expect(g4.events).toContainEqual({ kind: "full" });
    expect(g4.s.status().closed).toBe(true);
    for (const c of [w.host, g1, g2, g3]) expect(c.g.others.has(g4.s.sid)).toBe(false);
  });

  it("shows players only in the realm they are in", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(500);
    bea.g.swap("hueco");
    w.run(500);
    expect(remoteOf(w.host, bea)?.realm).toBe("hueco");
    expect(w.host.g.realm).toBe("living");
  });
});

describe("multiplayer: saving and restoring", () => {
  it("keeps each player's character separate from the world and restores both", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(300);
    // progress on both sides
    const x = 222, y = w.host.g.top[x]!;
    w.host.g.set(x, y, 0);
    w.host.g.give("shard", 7); w.host.g.addXp(500);
    bea.g.give("crystal", 4); bea.g.addXp(900); bea.g.p.x += 64;
    w.run(500);
    const doc = JSON.parse(JSON.stringify(worldOf(w.host.g, w.host.s.seqOfTiles))) as unknown;
    const hostChar = JSON.parse(JSON.stringify(charOf(w.host.g))) as unknown;
    const beaChar = JSON.parse(JSON.stringify(charOf(bea.g))) as unknown;
    // as read back from the database
    const d = asWorldDoc(doc)!, hc = asCharSave(hostChar)!, bc = asCharSave(beaChar)!;
    expect(d && hc && bc).toBeTruthy();
    const host2 = new Game(fakeCanvas(), zHost, SEED, mergeSave(d.save, hc));
    const bea2 = new Game(fakeCanvas(), zGuest, SEED, mergeSave(d.save, bc));
    expect(host2.get(x, y)).toBe(0);
    expect(bea2.get(x, y)).toBe(0);
    expect(host2.inv.shard).toBe(w.host.g.inv.shard);
    expect(bea2.inv.crystal).toBe(bea.g.inv.crystal);
    expect(bea2.inv.shard).toBe(bea.g.inv.shard); // the host's shards did not leak into Bea's bag
    expect(bea2.rpg.level).toBe(bea.g.rpg.level);
    expect(host2.rpg.level).toBe(w.host.g.rpg.level);
    expect(bea2.rpg.level).not.toBe(host2.rpg.level);
    expect(bea2.look).toEqual(GUEST_LOOK);
    expect(Math.round(bea2.p.x)).toBe(Math.round(bea.g.p.x));
    expect(d.tileSeq).toBe(1);
  });

  it("restores a guest who left while in another realm", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    bea.g.swap("hueco"); bea.g.p.x = 3000;
    const c = asCharSave(JSON.parse(JSON.stringify(charOf(bea.g))))!;
    const doc = JSON.parse(JSON.stringify(worldOf(w.host.g, 0))) as WorldDoc;
    const again = new Game(fakeCanvas(), zGuest, SEED, mergeSave(doc.save, c));
    expect(again.realm).toBe("hueco");
    expect(Math.round(again.p.x)).toBe(3000);
  });

  it("turns an existing single-player world into a shared one without changing it", () => {
    const solo = new Game(fakeCanvas(), zHost, 77);
    const x = 140, y = solo.top[x]!;
    solo.set(x, y, 0); solo.give("candy", 3); solo.addXp(300);
    const save = JSON.parse(JSON.stringify(solo.serialize()));
    const doc: WorldDoc = { save, tileSeq: 0 };
    const me = charOf(new Game(fakeCanvas(), zHost, 77, save));
    const shared = new Game(fakeCanvas(), zHost, 77, mergeSave(doc.save, me));
    expect(sameTiles(solo, shared)).toBe(true);
    expect(shared.inv.candy).toBe(solo.inv.candy);
    expect(shared.rpg.level).toBe(solo.rpg.level);
  });

  it("rejects corrupted saves instead of loading them", () => {
    expect(asWorldDoc(null)).toBeNull();
    expect(asWorldDoc({ save: { seed: "x" }, tileSeq: 0 })).toBeNull();
    expect(asCharSave({ v: 1, wielder: "a", look: {}, char: {}, player: { inv: {}, hotbar: [], unlocked: [], hp: 1, maxHp: 1 }, realm: "moon", x: 0, y: 0 })).toBeNull();
  });
});

describe("multiplayer: stopping", () => {
  it("shows a player stopping where they stopped, without overshooting and snapping back", () => {
    const hub = new MemoryHub(3);
    const mk = (role: "host" | "guest", n: number) => {
      const g = new Game(fakeCanvas(), role === "host" ? zHost : zGuest, SEED);
      const s = new MpSession({ role, sid: `session-${role}-${n}-abcdef`, uid: role === "host" ? OWNER : `guest-uid-${n}-x`, name: role, transport: hub.transport(), game: g, ownerUid: OWNER, tileSeq: 0, now: () => hub.now });
      s.start(); return { g, s };
    };
    const h = mk("host", 0), b = mk("guest", 1);
    const step = (f?: () => void) => { f?.(); hub.advance(1000 / 60); h.s.frame(); b.s.frame(); };
    for (let i = 0; i < 60; i++) step();
    const xs: number[] = [];
    for (let i = 0; i < 90; i++) step(() => { h.g.p.x += 2; h.g.p.vx = 120; xs.push(b.g.others.get(h.s.sid)!.x); });
    for (let i = 0; i < 120; i++) step(() => { h.g.p.vx = 0; xs.push(b.g.others.get(h.s.sid)!.x); });
    const steps = xs.slice(20).map((v, i, a) => (i ? v - a[i - 1]! : 0));
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(-0.01);
    expect(Math.abs(xs[xs.length - 1]! - h.g.p.x)).toBeLessThan(1);
  });
});

describe("multiplayer: shared combat and world changes", () => {
  /** Put a monster next to someone in the host's world. */
  const foe = (w: ReturnType<typeof world>, near: Game, kind: Parameters<Game["mkEnemy"]>[0] = "hollow") => {
    const e = w.host.g.mkEnemy(kind, near.p.x + 40, near.p.y - 4);
    return e;
  };

  it("a guest in the host's realm sees the host's monsters, not monsters of its own", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const e = foe(w, w.host.g);
    w.run(400);
    expect(bea.g.readOnly).toBe(false);
    expect(bea.g.guest).toBe(true);
    const seen = bea.g.enemies.find((q) => q.id === e.id);
    expect(seen).toBeTruthy();
    expect(Math.abs(seen!.x - e.x)).toBeLessThan(40);
    for (let i = 0; i < 300; i++) bea.g.update(1 / 60); // night or day, a guest never spawns its own
    expect(bea.g.enemies.every((q) => w.host.g.enemies.some((h) => h.id === q.id))).toBe(true);
  });

  it("a guest's hits are applied by the host, and everyone who fought gets a reward exactly once", () => {
    const w = world();
    const bea = w.guest(1, "Bea"), cal = w.guest(2, "Cal");
    w.run(800);
    const e = foe(w, w.host.g);
    w.run(300);
    const xpBea = bea.g.rpg.xp + bea.g.rpg.level * 1e6, xpCal = cal.g.rpg.xp + cal.g.rpg.level * 1e6;
    const mine = bea.g.enemies.find((q) => q.id === e.id)!;
    const hpBefore = e.hp;
    bea.g.hurtEnemy(mine, 7, 1, false);
    expect(mine.hp).toBe(hpBefore); // the guest's copy does not decide
    w.run(200);
    expect(e.hp).toBe(hpBefore - 7);
    bea.g.hurtEnemy(mine, e.hp + 50, 1, false);
    w.run(200);
    w.host.g.updateEnemies(1 / 60); // the host sees it fall
    w.run(300);
    expect(bea.g.rpg.xp + bea.g.rpg.level * 1e6).toBeGreaterThan(xpBea);
    expect(cal.g.rpg.xp + cal.g.rpg.level * 1e6).toBe(xpCal); // Cal never hit it
    // the same kill arriving again pays nothing more
    const after = bea.g.rpg.xp + bea.g.rpg.level * 1e6;
    bea.t.onMessage({ k: "kill", v: PROTOCOL, from: w.host.s.sid, id: e.id!, kind: "hollow", max: e.max, x: e.x, y: e.y, w: e.w, h: e.h, to: [bea.s.sid] });
    expect(bea.g.rpg.xp + bea.g.rpg.level * 1e6).toBe(after);
  });

  it("refuses hits from far away, impossibly strong ones and floods", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const e = foe(w, w.host.g);
    e.hp = e.max = 1e5;
    w.run(300);
    let n = 1000;
    const hit = (dmg: number) => bea.t.send({ k: "hit", v: PROTOCOL, from: bea.s.sid, id: e.id!, dmg, kx: 1, el: false, crit: false, n: ++n });
    hit(99999); w.run(100);
    expect(e.hp).toBe(1e5); // too strong for a level 1
    const home = bea.g.p.x;
    bea.g.p.x = e.x > 7000 ? e.x - 3000 : e.x + 3000; w.run(600); hit(5); w.run(100);
    expect(e.hp).toBe(1e5); // too far away
    bea.g.p.x = home; w.run(600);
    for (let i = 0; i < 100; i++) hit(1);
    w.run(100);
    expect(1e5 - e.hp).toBeLessThanOrEqual(25); // at most 25 a second
  });

  it("the host's monsters hurt guests", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const hp = bea.g.p.hp;
    const e = w.host.g.mkEnemy("hollow", 0, 0, true);
    const r = w.host.g.others.get(bea.s.sid)!;
    e.x = r.x; e.y = r.y; // standing on her
    w.host.g.updateEnemies(1 / 60);
    w.run(200);
    expect(bea.g.p.hp).toBeLessThan(hp);
  });

  it("a guest digs through the host: the block goes for everyone, the drop is hers, and only once", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const x = Math.floor((bea.g.p.x + 6) / 16) + 1, y = bea.g.top[x]!, t = bea.g.get(x, y);
    const items = () => Object.values(bea.g.inv).reduce((a, b) => a + b, 0) + bea.g.drops.reduce((a, d) => a + d.n, 0);
    const before = items();
    bea.g.net!.dig(x, y, t);
    bea.g.net!.dig(x, y, t); // asked twice (two clicks, or the host and guest at once)
    w.run(500);
    expect(w.host.g.get(x, y)).not.toBe(t);
    expect(bea.g.get(x, y)).toBe(w.host.g.get(x, y));
    expect(items() - before).toBeGreaterThanOrEqual(1);
    expect(items() - before).toBeLessThanOrEqual(3); // one block's drops, not two
  });

  it("a guest places a block only when the host says yes, and pays only then", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    bea.g.give("stone", 3);
    const x = Math.floor((bea.g.p.x + 6) / 16) + 2, y = bea.g.top[x]! - 1;
    bea.g.net!.place(x, y, "stone");
    w.run(400);
    expect(w.host.g.get(x, y)).toBe(bea.g.get(x, y));
    expect(bea.g.get(x, y)).not.toBe(0);
    expect(bea.g.inv.stone).toBe(2);
    bea.g.net!.place(x, y, "stone"); // already full
    w.run(400);
    expect(bea.g.inv.stone).toBe(2);
  });

  it("a guest's hammer wall reaches the host and other players; only placed walls come back out", () => {
    const w = world();
    const bea = w.guest(1, "Bea"), cal = w.guest(2, "Cal");
    w.run(800);
    const x = Math.floor((bea.g.p.x + 6) / 16) + 2, y = bea.g.top[x]! - 1;
    bea.g.net!.wall(x, y, "stone");
    w.run(500);
    expect(w.host.g.wallAt(x, y)).toBeGreaterThanOrEqual(16);
    expect(bea.g.wallAt(x, y)).toBe(w.host.g.wallAt(x, y));
    expect(cal.g.wallAt(x, y)).toBe(w.host.g.wallAt(x, y));
    // a wall in the sky is refused, and the guest gets the block back
    bea.g.hammerCell = null;
    bea.g.net!.wall(x, 6, "stone");
    w.run(500);
    expect(w.host.g.wallAt(x, 6)).toBe(0);
    expect(bea.g.hammerCell).toEqual({ id: "stone", n: 1 });
    // taking it back
    bea.g.net!.unwall(x, y);
    w.run(500);
    expect(w.host.g.wallAt(x, y)).toBe(0);
    expect(cal.g.wallAt(x, y)).toBe(0);
    // and a late joiner sees the walls that stand
    bea.g.net!.wall(x + 1, y, "planks");
    w.run(500);
    const dan = w.guest(3, "Dan");
    w.run(1200);
    expect(dan.g.wallAt(x + 1, y)).toBe(w.host.g.wallAt(x + 1, y));
  });

  it("two guests grabbing the same chest item: one gets it, nothing is copied", () => {
    const w = world();
    const bea = w.guest(1, "Bea"), cal = w.guest(2, "Cal");
    w.run(800);
    const x = Math.floor((w.host.g.p.x + 6) / 16) + 1, y = w.host.g.top[x]! - 1;
    w.host.g.set(x, y, 53); // a chest box
    const key = `living:${y * WW + x}`;
    w.host.g.chests[key] = chestFrom({ name: "Loot", items: { core: 1, crystal: 5 } }, 20); // a chest saved the old way
    w.run(300);
    bea.g.net!.chestOpen(key); cal.g.net!.chestOpen(key);
    w.run(300);
    expect(bea.g.dialog?.id).toBe(key);
    expect(chestCount(bea.g.chests[key], "core")).toBe(1);
    bea.g.unstash("core", 1); cal.g.unstash("core", 1);
    w.run(500);
    expect(bea.g.inv.core + cal.g.inv.core).toBe(1);
    expect(chestCount(w.host.g.chests[key], "core")).toBe(0);
    // putting in and taking out keeps the count, even when messages are lost and repeated
    w.hub.loss = 0.3; w.hub.dup = 0.3;
    bea.g.give("shard", 10);
    const total = () => bea.g.inv.shard + (chestCount(w.host.g.chests[key], "shard"));
    bea.g.stash("shard", 6);
    w.run(12000);
    expect(total()).toBe(10);
    bea.g.unstash("shard", 4);
    w.run(12000); // at 30% loss each way an answer can take a few tries
    expect(total()).toBe(10);
    expect(chestCount(cal.g.chests[key], "shard")).toBe(chestCount(w.host.g.chests[key], "shard")); // Cal sees the change too
  });

  it("a guest can call a boss: the host spawns it near her with the owner's fixed life, and the item is spent once", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    for (const g of [w.host.g, bea.g]) { g.time = 0.9; g.story.quests["rift"] = { s: "done", n: 0 }; }
    w.run(300);
    bea.g.give("bait", 1);
    expect(bea.g.summon("bait")).toBe(true);
    w.run(600);
    const boss = w.host.g.enemies.find((e) => e.boss === "menos");
    expect(boss).toBeTruthy();
    expect(boss!.max).toBe(500); // the named bosses keep the owner's numbers whatever the party size
    expect(bea.g.inv.bait).toBe(0);
    expect(bea.g.snapshot().boss?.name).toBe("Coloso");
  });

  it("a boss rewards everyone within 200 studs: fragments and drops for all, experience by damage dealt, once", () => {
    const w = world();
    const bea = w.guest(1, "Bea"), cal = w.guest(2, "Cal"), dan = w.guest(3, "Dan");
    w.run(800);
    const fischer = BOSSES.find((b) => b.id === "menos")!;
    const total = (g: Game) => { let t = g.rpg.xp; for (let l = 1; l < g.rpg.level; l++) t += xpNeed(l); return t; };
    // Cal wanders off far beyond 200 studs; Bea and Dan stay by the host
    const hx = w.host.g.p.x;
    cal.g.p.x = hx > WW * 8 ? hx - BOSS_REWARD_RANGE - 900 : hx + BOSS_REWARD_RANGE + 900;
    cal.g.p.y = (cal.g.top[Math.floor(cal.g.p.x / 16)]! - 2) * 16;
    w.run(800);
    w.host.g.spawnBoss(fischer, { x: hx + 40, y: w.host.g.p.y - 40 });
    const e = w.host.g.enemies.find((q) => q.boss === "menos")!;
    e.hp = e.max = 200;
    w.run(400);
    const before = new Map([w.host, bea, cal, dan].map((c) => [c, total(c.g)]));
    // Bea deals 60, sending one hit twice: it only counts once
    const send = (n: number) => bea.t.send({ k: "hit", v: PROTOCOL, from: bea.s.sid, id: e.id!, dmg: 10, kx: 1, el: false, crit: false, n });
    for (let i = 1; i <= 6; i++) { send(i); if (i === 3) send(3); w.run(100); }
    expect(e.hp).toBe(140);
    expect(w.host.g.bossDmg.get(e.id!)!.get(bea.s.sid)).toBe(60);
    // the boss's health bar on every screen saw the hits
    w.run(400);
    expect(bea.g.bossHits.filter((h) => h.dmg === 10).length).toBeGreaterThanOrEqual(6);
    // the host finishes it: 140 of 200 (overkill is not counted)
    w.host.g.hurtEnemy(e, 5000, 1, false);
    expect(w.host.g.bossDmg.get(e.id!)!.get("")).toBe(140);
    w.host.g.updateEnemies(1 / 60);
    w.run(500);
    const gain = (c: Client) => total(c.g) - before.get(c)!;
    expect(gain(bea) / gain(w.host)).toBeCloseTo(60 / 140, 1); // experience split by damage
    expect(gain(dan)).toBe(0); // near, but dealt nothing: no share of the experience
    expect(gain(cal)).toBe(0); // too far: nothing at all
    for (const c of [w.host, bea, dan]) expect(c.g.inv.frag_menos).toBe(1); // everyone near gets the fragment
    expect(cal.g.inv.frag_menos ?? 0).toBe(0);
    for (const c of [bea, dan]) expect(c.g.story.bosses).toContain("menos");
    // the kill arriving again pays nothing more
    const again = total(bea.g);
    bea.t.onMessage({ k: "kill", v: PROTOCOL, from: w.host.s.sid, id: e.id!, kind: e.kind, max: e.max, x: e.x, y: e.y, w: e.w, h: e.h, boss: "menos", to: [bea.s.sid], shares: { [bea.s.sid]: 1 } });
    expect(total(bea.g)).toBe(again);
    expect(bea.g.inv.frag_menos).toBe(1);
    // and the fragments are saved with each character
    const saved = new Game(fakeCanvas(), zGuest, SEED, JSON.parse(JSON.stringify(bea.g.serialize())));
    expect(saved.inv.frag_menos).toBe(1);
  });

  it("away from the host's realm a guest has its own monsters and cannot change the world", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    bea.g.swap("hueco");
    w.run(800);
    expect(bea.g.readOnly).toBe(true);
    expect(bea.g.guest).toBe(false);
    expect(bea.g.net).toBeNull();
  });
});

describe("the endless world", () => {
  it("land goes on past both edges, joins the map without a cliff, and is the same for every player", () => {
    const a = new Game(fakeCanvas(), zHost, SEED), b = new Game(fakeCanvas(), zGuest, SEED);
    for (const x of [-1, -5000, WW, WW + 4000]) expect(a.topAt(x)).toBeGreaterThan(20);
    expect(Math.abs(a.topAt(WW)! - a.topAt(WW - 1)!)).toBeLessThanOrEqual(3);
    expect(Math.abs(a.topAt(-1)! - a.topAt(0)!)).toBeLessThanOrEqual(3);
    for (const x of [-3000, -70, WW + 10, WW + 2000]) for (let y = 0; y < 260; y += 7) expect(a.get(x, y)).toBe(b.get(x, y));
    // the player can walk out there
    a.p.x = (WW + 300) * 16; a.p.y = (a.topAt(WW + 300)! - 2) * 16;
    for (let i = 0; i < 60; i++) a.update(1 / 60);
    expect(a.p.y).toBeLessThan(a.topAt(WW + 300)! * 16 + 2);
  });
  it("blocks changed out there are kept: when the chunk is dropped from memory, and in the save", () => {
    const g = new Game(fakeCanvas(), zHost, SEED);
    const x = -777, y = g.topAt(x)! - 1;
    g.set(x, y, 23); g.set(x + 1, g.topAt(x + 1)!, 0);
    g.p.x = 400 * 16; g.clock = 999; g.unloadChunks();
    expect(g.chunks.size).toBe(0);
    expect(g.get(x, y)).toBe(23);
    const h = new Game(fakeCanvas(), zHost, SEED, JSON.parse(JSON.stringify(g.serialize())));
    expect(h.get(x, y)).toBe(23);
  });
  it("in a shared world, the host's changes past the edge reach the guest", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const x = WW + 123, y = w.host.g.topAt(x)!;
    w.host.g.set(x, y, 0);
    w.run(600);
    expect(bea.g.get(x, y)).toBe(0);
  });
});

describe("shared storage", () => {
  it("a guest drags stacks into a shared chest and back: the host keeps it, nothing is copied or lost", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const x = Math.floor((w.host.g.p.x + 6) / 16) + 1, y = w.host.g.top[x]! - 1;
    w.host.g.set(x, y, 56); // an iron chest: 40 slots
    const key = `living:${y * WW + x}`;
    w.run(300);
    bea.g.give("stone", 150);
    bea.g.net!.chestOpen(key);
    w.run(400);
    expect(bea.g.snapshot().chest?.cells.length).toBe(40);
    const total = () => bea.g.inv.stone + chestCount(w.host.g.chests[key], "stone");
    const from = bea.g.bag.cells.findIndex((c) => c?.id === "stone" && c.n === 100);
    bea.g.slotClick("pack", from, true); // pick up 100
    bea.g.slotClick("chest", 7, true); // drop them into slot 8
    w.run(500);
    expect(w.host.g.chests[key]!.cells[7]).toEqual({ id: "stone", n: 100 });
    expect(total()).toBe(150);
    bea.g.slotClick("chest", 7, false); // take half back
    w.run(500);
    expect(total()).toBe(150);
    expect(bea.g.inv.stone).toBe(100);
    // and the pack is saved with her character, separately from the host's
    const back = asCharSave(JSON.parse(JSON.stringify(charOf(bea.g))));
    expect(back?.player.pack?.some((c) => c?.[0] === "stone")).toBe(true);
  });
});

describe("host migration: the world keeps going when the host leaves", () => {
  it("a guest stands in when the host leaves: the others follow it, and the world still changes for everyone", async () => {
    const w = world();
    const bea = w.guest(1, "Bea"), cal = w.guest(2, "Cal");
    w.run(1200);
    await w.host.s.stop();
    w.run(600);
    // the guest with the lowest session id runs the world now; the other follows it
    expect(bea.s.status().standIn).toBe(true);
    expect(bea.events).toContainEqual({ kind: "lead" });
    expect(cal.s.status().standIn).toBe(false);
    expect(cal.events).toContainEqual({ kind: "stand-in", name: "Bea" });
    expect(cal.s.status().leadName).toBe("Bea");
    expect(bea.g.readOnly).toBe(false);
    // the stand-in changes the world: the follower sees it
    const x = Math.floor((bea.g.p.x + 6) / 16) + 3, y = bea.g.top[x]!;
    bea.g.set(x, y, 0);
    w.run(500);
    expect(cal.g.get(x, y)).toBe(0);
    // the follower changes the world through the stand-in
    const x2 = Math.floor((cal.g.p.x + 6) / 16) + 1, y2 = cal.g.top[x2]!, t2 = cal.g.get(x2, y2);
    w.run(300);
    expect(cal.g.net).not.toBeNull();
    cal.g.net!.dig(x2, y2, t2);
    w.run(600);
    expect(bea.g.get(x2, y2)).not.toBe(t2);
    expect(cal.g.get(x2, y2)).toBe(bea.g.get(x2, y2));
    expect(sameTiles(bea.g, cal.g)).toBe(true);
  });

  it("when the stand-in leaves too, the next player takes over", async () => {
    const w = world();
    const bea = w.guest(1, "Bea"), cal = w.guest(2, "Cal");
    w.run(1200);
    await w.host.s.stop();
    w.run(600);
    expect(bea.s.status().standIn).toBe(true);
    await bea.s.stop();
    w.run(600);
    expect(cal.s.status().standIn).toBe(true);
    expect(cal.g.readOnly).toBe(false);
  });

  it("the owner comes back: the stand-in hands over what changed, and the owner runs the world again", async () => {
    const w = world();
    const start = JSON.parse(JSON.stringify(worldOf(w.host.g, w.host.s.seqOfTiles))) as WorldDoc;
    const bea = w.guest(1, "Bea"), cal = w.guest(2, "Cal");
    w.run(1200);
    await w.host.s.stop();
    w.run(600);
    // changes while the owner is away
    const xs: number[] = [];
    for (let i = 0; i < 5; i++) { const x = Math.floor((bea.g.p.x + 6) / 16) + 2 + i, y = bea.g.top[x]!; bea.g.set(x, y, 0); xs.push(x); }
    w.run(600);
    // the owner hosts again, from the world as it was last saved
    const back = w.connect(new Game(fakeCanvas(), zHost, SEED, start.save), "host", 9, "Alex", start.tileSeq);
    w.run(2000);
    expect(bea.s.status().standIn).toBe(false);
    expect(bea.events).toContainEqual({ kind: "lead-end" });
    expect(sameTiles(back.g, bea.g)).toBe(true);
    expect(sameTiles(back.g, cal.g)).toBe(true);
    expect(back.s.seqOfTiles).toBe(bea.s.seqOfTiles);
    // and the owner's next change reaches everyone again
    const x = xs[0]! + 10, y = back.g.top[x]!;
    back.g.set(x, y, 0);
    w.run(600);
    expect(bea.g.get(x, y)).toBe(0);
    expect(cal.g.get(x, y)).toBe(0);
  });

  it("a lone guest keeps playing when the host leaves: the world is theirs to change", async () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1000);
    await w.host.s.stop();
    w.run(300);
    expect(bea.events).toContainEqual({ kind: "host-left" });
    expect(bea.s.status().standIn).toBe(true);
    expect(bea.g.readOnly).toBe(false);
  });
});

describe("shared animations: everyone sees what everyone does", () => {
  it("shots, bursts, falling trees and chops made by one player play for the others, and hurt nothing there", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1000);
    const hb = w.host.g, bg = bea.g;
    const foe = hb.mkEnemy("hollow", hb.p.x + 400, hb.p.y - 4);
    const hp0 = foe.hp;
    bg.shoot({ x: bg.p.x, y: bg.p.y, vx: 300, vy: 0, dmg: 50, color: "#5ad1ff", shape: "wave", r: 8 });
    bg.burst(bg.p.x, bg.p.y, 12, "#ffffff", 100, 0.5);
    bg.playFx([], null); // nothing happens for an empty list
    w.run(250);
    expect(hb.projs.some((p) => p.ghost && p.color === "#5ad1ff")).toBe(true);
    expect(hb.parts.length).toBeGreaterThan(0);
    w.run(2000);
    expect(foe.hp).toBe(hp0); // another player's shot is only seen here, it never hurts
    // a tree falling on the host's screen falls on the guest's too
    hb.fxOut?.push({ k: "f", kind: "oak", h: 6, x: 310, y: hb.top[310]!, dir: 1, cr: true });
    w.run(250);
    expect(bg.felled.some((f) => f.x === 310)).toBe(true);
  });

  it("attacks, casts, dashes and hurts are played on the other players' screens", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1000);
    bea.g.p.swing = bea.g.p.swingDur = 0.3;
    w.run(120);
    expect(remoteOf(w.host, bea)?.act?.mode).toBe("attack");
    bea.g.p.dash = 0.15;
    w.run(200);
    expect(remoteOf(w.host, bea)?.act?.mode).toBe("dash");
    expect(w.host.g.remoteGhosts.length).toBeGreaterThan(0);
  });
});

describe("posture, parries and race movement are shared", () => {
  const foe = (w: ReturnType<typeof world>, near: Game, kind: Parameters<Game["mkEnemy"]>[0] = "hollow") => w.host.g.mkEnemy(kind, near.p.x + 40, near.p.y - 4);
  it("the host judges posture and armour from a guest's blows; everyone sees the break", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const e = foe(w, w.host.g, "brute");
    e.hp = e.max = 5000; e.state = 0;
    w.run(300);
    const mine = bea.g.enemies.find((q) => q.id === e.id)!;
    bea.g.hurtEnemy(mine, 100, 1, false, false, { po: 0 });
    w.run(200);
    expect(e.hp).toBeCloseTo(5000 - 60); // armour soaked part of it, on the host
    for (let i = 0; i < 3; i++) bea.g.hurtEnemy(mine, 1, 1, false, false, { po: 0, heavy: true });
    bea.g.hurtEnemy(mine, 0, 1, false, false, { po: 1e4 });
    w.run(300);
    expect(e.armOpen!).toBeGreaterThan(0);
    expect(e.brk!).toBeGreaterThan(0);
    const seen = bea.g.enemies.find((q) => q.id === e.id)!;
    expect(seen.brk).toBe(1); expect(seen.armOpen).toBe(1); // the guest draws the break and the open armour
  });
  it("a guest's perfect parry staggers the host's monster", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const e = foe(w, w.host.g);
    e.hp = e.max = 5000;
    w.run(300);
    w.host.g.initFoe(e);
    const before = e.post!;
    const mine = bea.g.enemies.find((q) => q.id === e.id)!;
    bea.g.p.inv = 0; bea.g.parry({ e: mine });
    w.run(300);
    expect(e.post!).toBeLessThan(before);
    expect(bea.g.counterT).toBeGreaterThan(0);
  });
  it("other players see a Zumbido or Shunsoku trail", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const g = w.host.g; g.paused = false; g.p.rei = 999; g.dialog = null;
    g.cds["move"] = 0; g.prog.move[g.moveStyle()] = 15; // mastery 1: works in the air too
    expect(g.raceMove()).toBe(true);
    w.run(300);
    expect(bea.g.remoteGhosts.some((gh) => !!gh.color)).toBe(true);
  });
});

describe("awakening trials in a shared world", () => {
  const ready = (g: Game) => { while (g.rpg.level < 20) g.addXp(1e6); g.paused = false; g.dialog = null; };
  it("a guest's trial is their own: the host's monsters stay out of it, and others see them as away", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    w.host.g.mkEnemy("hollow", w.host.g.p.x + 300, w.host.g.p.y - 4);
    w.run(300);
    ready(bea.g);
    expect(bea.g.enterTrial()).toBe(true);
    w.run(600);
    expect(bea.g.enemies.every((e) => e.trial)).toBe(true); // only the trial's own echoes
    expect(remoteOf(w.host, bea)!.tr).toBe(true);
    bea.g.exitTrial(false);
    w.run(600);
    expect(bea.g.enemies.some((e) => !e.trial)).toBe(true); // back to the shared fight
    expect(remoteOf(w.host, bea)!.tr).toBeFalsy();
  });
  it("while the host is in its Inner World, guests still see the world's monsters (they wait)", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const e = w.host.g.mkEnemy("hollow", w.host.g.p.x + 300, w.host.g.p.y - 4);
    w.run(300);
    ready(w.host.g);
    expect(w.host.g.enterTrial()).toBe(true);
    w.run(600);
    expect(bea.g.enemies.some((q) => q.id === e.id)).toBe(true);
    expect(bea.g.enemies.some((q) => q.trial)).toBe(false); // the host's echoes are never sent
  });
});

describe("the Seiyumi bow is seen by everyone", () => {
  it("a guest sees the host drawing a bow, how far, and where it points", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const g = w.host.g;
    g.bag.cells[g.sel] = { id: "kojaku", n: 1 };
    g.p.aim = true; g.p.charge = 0.75; g.mouse.right = true;
    w.run(400);
    const seen = remoteOf(bea, w.host)!;
    expect(seen.held).toBe("kojaku");
    expect(seen.bc).toBeCloseTo(0.75, 1);
    expect(seen.aa).toBeTypeOf("number");
    g.p.aim = false; g.mouse.right = false;
    w.run(400);
    expect(remoteOf(bea, w.host)!.aa).toBeUndefined();
  });
});

describe("the shared world map", () => {
  it("what one player explores shows on everyone's map, and a late joiner gets it all", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const y = Math.floor((w.host.g.p.y + 14) / 16);
    const left = Math.floor((w.host.g.p.x + 6) / 16) - 200, right = Math.floor((bea.g.p.x + 6) / 16) + 200;
    expect(w.host.g.isExplored(right, y)).toBe(false);
    w.host.g.p.x = left * 16; bea.g.p.x = right * 16;
    w.run(1500, () => { w.host.g.explore(); bea.g.explore(); }); // what update() does every quarter second
    expect(w.host.g.isExplored(right, y)).toBe(true); // Bea's discovery, on the host's map
    expect(bea.g.isExplored(left, y)).toBe(true); // and the host's on hers
    const cal = w.guest(2, "Cal");
    w.run(2500);
    expect(cal.g.isExplored(left, y)).toBe(true);
    expect(cal.g.isExplored(right, y)).toBe(true);
    // the team map is in the world's save
    const doc = JSON.parse(JSON.stringify(worldOf(w.host.g, w.host.s.seqOfTiles))) as WorldDoc;
    const back = new Game(fakeCanvas(), zHost, SEED, doc.save);
    expect(back.isExplored(right, y)).toBe(true);
  });
});

describe("boss cinematics are shared", () => {
  it("Kyoru's entrance plays on a guest's screen in step with the host, and ends there when it ends on the host", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1200);
    w.host.g.story.bosses.push("menos");
    w.host.g.spawnBoss(bossById("kyoru")!);
    w.run(300);
    expect(bea.g.cine?.kind).toBe("kyoru");
    expect(bea.g.cine?.title).toBe("KYORU – ROTOS");
    expect(bea.g.enemies.some((e) => e.kind === "kyoru" && e.state === 9)).toBe(true);
    w.host.g.cine!.t = 0; w.host.g.update(1 / 60);
    w.run(400);
    expect(w.host.g.cine).toBeNull();
    expect(bea.g.cine).toBeNull();
    expect(bea.g.enemies.find((e) => e.kind === "kyoru")?.state).not.toBe(9);
  });
  it("a boss's spoken line reaches the guest", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(1200);
    w.host.g.story.bosses.push("menos");
    w.host.g.spawnBoss(bossById("kyoru")!);
    w.run(300);
    expect(bea.g.speech.some((q) => bossById("kyoru")!.voice!.intro!.includes(q.text))).toBe(true);
  });
});

describe("breaches, sensing and elites in a shared world", () => {
  const foe = (w: ReturnType<typeof world>, near: Game) => w.host.g.mkEnemy("hollow", near.p.x + 40, near.p.y - 4);
  it("host and guest find the same breaches; a guest's breach is their own", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const at = Math.floor(w.host.g.p.x / 16);
    const hb = w.host.g.breachesNear(at, 1200).map((b) => b.id), gb = bea.g.breachesNear(at, 1200).map((b) => b.id);
    expect(hb.length).toBeGreaterThan(0);
    expect(gb).toEqual(hb);
    w.host.g.mkEnemy("hollow", w.host.g.p.x + 300, w.host.g.p.y - 4);
    w.run(300);
    bea.g.paused = false; bea.g.dialog = null;
    const b = bea.g.breachesNear(at, 1200)[0]!;
    expect(bea.g.enterBreach(b)).toBe(true);
    w.run(600, () => bea.g.update(1 / 60));
    expect(bea.g.enemies.every((e) => e.room !== undefined)).toBe(true); // nothing of the host's in here
    expect(remoteOf(w.host, bea)!.tr).toBe(true);
    const r = bea.g.dungeon!.rooms.findIndex((x) => x.kind === "foes" || x.kind === "heart");
    const rm = bea.g.dungeon!.rooms[r]!; bea.g.p.x = (rm.x0 + 3) * 16; bea.g.p.y = (rm.floor - 2) * 16;
    bea.g.p.inv = 99; w.run(100, () => bea.g.update(1 / 60));
    expect(bea.g.enemies.some((e) => e.room === r)).toBe(true);
    expect(w.host.g.enemies.some((e) => e.room !== undefined)).toBe(false); // the guest's breach foes never reach the host
    bea.g.exitBreach(false);
    w.run(600, () => bea.g.update(1 / 60));
    expect(bea.g.enemies.some((e) => e.room === undefined)).toBe(true);
    expect(remoteOf(w.host, bea)!.tr).toBeFalsy();
  });
  it("an elite is seen as one by everyone, and a guest who fought it gets its own elite reward", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const e = foe(w, bea.g);
    w.host.g.makeElite(e, "armoured");
    w.run(300);
    const mine = bea.g.enemies.find((q) => q.id === e.id)!;
    expect(mine.el).toBe("armoured");
    for (let i = 0; i < 12 && e.hp > 0; i++) { bea.g.hurtEnemy(mine, 60, 1, false, false, { heavy: true }); w.run(120); }
    expect(e.hp).toBeLessThanOrEqual(0);
    w.host.g.updateEnemies(1 / 60);
    w.run(300);
    expect(bea.g.prog.elites["armoured"]).toBe(1);
  });
  it("a guest's sensing marks foes through walls from its own copies, and costs only its own reiki", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    foe(w, w.host.g);
    w.run(300);
    bea.g.p.rei = 100; const hostRei = w.host.g.p.rei;
    expect(bea.g.sense()).toBe(true);
    expect(bea.g.p.rei).toBe(85);
    expect(w.host.g.p.rei).toBe(hostRei);
    expect(bea.g.snapshot().sense.on).toBe(true);
  });
});

describe("loadouts, mastery and combinations in a shared world", () => {
  const foe = (w: ReturnType<typeof world>, near: Game) => w.host.g.mkEnemy("hollow", near.p.x + 40, near.p.y - 4);
  it("each player keeps their own loadouts and mastery in their own character save", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    bea.g.unlocked.add("byakurai");
    bea.g.newLoadout("Bea's jushiki"); bea.g.setSlot(0, "byakurai"); bea.g.prog.abil["byakurai"] = 70;
    const saved = charOf(bea.g), again = new Game(fakeCanvas(), zGuest, SEED, mergeSave(worldOf(w.host.g, w.host.s.seqOfTiles).save, saved));
    expect(again.loadout.name).toBe("Bea's jushiki"); expect(again.loadout.slots[0]).toBe("byakurai"); expect(again.abilLevelOf("byakurai")).toBe(2);
    expect(w.host.g.prog.loadouts.every((l) => l.name !== "Bea's jushiki")).toBe(true);
  });
  it("a guest's mastered ability and combination finish hurt the host's monster, judged by the host", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const e = foe(w, bea.g); e.hp = e.max = 3000;
    w.run(300);
    const mine = bea.g.enemies.find((q) => q.id === e.id)!;
    (bea.g as unknown as { comboStart: (r: string, e: unknown) => void }).comboStart("reaper", mine); mine.air = 1.5;
    bea.g.unlocked.add("byakurai"); bea.g.p.rei = 999; bea.g.cds["byakurai"] = 0; bea.g.useAbility("byakurai");
    expect(bea.g.combo?.step).toBe(2);
    (bea.g as unknown as { comboMelee: (e: unknown, wt: string, air: boolean, d: number) => void }).comboMelee(mine, "sword", true, 40);
    w.run(300);
    expect(e.hp).toBeLessThan(3000); // the finish reached the host as a hit
    expect(mine.hp).toBe(e.hp); // the guest's copy follows the host
    expect(bea.g.prog.abil["combo:reaper"]).toBe(1);
  });
});

describe("boss challenges in a shared world", () => {
  it("a guest asks for a challenge; the host runs it; everyone sees the modifiers and gets the challenge's own reward", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    for (const g of [w.host.g, bea.g]) g.story.bosses.push("menos");
    // as the summon rules would allow it anywhere for the test: the guest's ask goes through the same path
    (bea.g as unknown as { challengeBlock: () => null }).challengeBlock = () => null;
    expect(bea.g.challenge("menos", ["reinforced", "enhanced"])).toBe(true);
    w.run(400);
    const e = w.host.g.enemies.find((q) => q.boss === "menos")!;
    expect(e).toBeTruthy();
    expect(e.max).toBe(Math.round(500 * 1.5 * 1.5)); // reinforced, and a party of two
    w.run(300);
    expect(bea.g.snapshot().boss?.mods).toEqual(["Reinforced", "Enhanced"]);
    const mine = bea.g.enemies.find((q) => q.id === e.id)!;
    for (let i = 0; i < 3; i++) { bea.g.hurtEnemy(mine, 50, 1, false); w.run(120); }
    e.hp = 0; w.host.g.updateEnemies(1 / 60);
    w.run(400);
    expect(w.host.g.prog.challenges["menos"]!.wins).toBe(1);
    expect(bea.g.prog.challenges["menos"]!.wins).toBe(1);
    expect(bea.g.inv.frag_menos).toBe(0); // a rematch never hands out the story's fragment
  });
});

describe("new blocks and biomes in a shared world", () => {
  it("host and guest see the same biome land; the world save carries the biome frontier", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    for (const x of [WW + 900, -1400]) expect(Array.from(bea.g.chunkAt(x).tiles)).toEqual(Array.from(w.host.g.chunkAt(x).tiles));
    expect(worldOf(w.host.g, w.host.s.seqOfTiles).save.biomeFront).toEqual(w.host.g.biomeFront);
  });
  it("a guest places a new kind of block; the host and others see it", () => {
    const w = world();
    const bea = w.guest(1, "Bea"), cal = w.guest(2, "Cal");
    w.run(800);
    const x = Math.floor(bea.g.p.x / 16) + 2, y = (bea.g.topAt(x) ?? 60) - 1;
    bea.g.give("marble", 1);
    bea.g.net!.place(x, y, "marble");
    w.run(600);
    expect(w.host.g.get(x, y)).toBe(MARBLE);
    expect(bea.g.get(x, y)).toBe(MARBLE); expect(cal.g.get(x, y)).toBe(MARBLE);
  });
});

describe("weather in a shared world", () => {
  it("host and guest standing together see the same weather", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    bea.g.p.x = w.host.g.p.x; w.host.g.updateWeather(); bea.g.updateWeather();
    expect(bea.g.time).toBeCloseTo(w.host.g.time, 2);
    expect(bea.g.weather.kind).toBe(w.host.g.weather.kind);
  });
});

describe("recurring people in a shared world", () => {
  it("each player's questline is their own: a guest's accepted quest is not the host's", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    bea.g.dialog = { kind: "talk", id: "kaito" };
    expect(bea.g.accept("k1")).toBe(true);
    expect(bea.g.story.quests["k1"]?.s).toBe("active");
    expect(w.host.g.story.quests["k1"]).toBeUndefined();
    expect(w.host.g.npcs.some((n) => n.id === "kaito")).toBe(true);
    expect(bea.g.npcs.some((n) => n.id === "kaito")).toBe(true);
  });
  it("people follow each player's own story: after the giant, a guest who beat it sees Kaito in the forest", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    bea.g.story.bosses.push("menos"); bea.g.npcs = bea.g.people();
    expect(bea.g.lbiome(bea.g.travellerSpot("kaito")!)).toBe("forest");
    expect(w.host.g.lbiome(w.host.g.travellerSpot("kaito")!)).toBe("town");
  });
});

describe("the sea in a shared world", () => {
  it("a player sailing a boat is seen in it by the others", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    bea.g.boat = true;
    w.run(800);
    const seen = [...w.host.g.others.values()].find((o) => o.name === "Bea")!;
    expect(seen.bt).toBe(true);
    bea.g.boat = false;
    w.run(800);
    expect([...w.host.g.others.values()].find((o) => o.name === "Bea")!.bt).toBeFalsy();
  });
  it("guests and host share the same deep-sea frontier, so wrecks are in the same places", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    expect(bea.g.seaFront).toEqual(w.host.g.seaFront);
  });
});

describe("corrupted shrines in a shared world", () => {
  it("everyone has the same fifteen; a guest clears one and it falls and moves on for everyone", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    expect(bea.g.shrines().map((s) => s.id)).toEqual(w.host.g.shrines().map((s) => s.id));
    const sh = bea.g.shrines()[4]!;
    bea.g.net!.shrine(sh.slot!, 0);
    w.run(1200);
    expect(w.host.g.shrineGens[4]).toBe(1);
    expect(bea.g.shrineGens[4]).toBe(1);
    expect(bea.g.vanishing.length).toBe(1);
    expect(bea.g.shrineAt(4)!.id).toBe(w.host.g.shrineAt(4)!.id);
    bea.g.net!.shrine(4, 0); w.run(800); // asked twice (a stale fall): nothing more happens
    expect(w.host.g.shrineGens[4]).toBe(1);
  });
});

describe("shrines, crates and sleep together", () => {
  it("shrine progress is shared: a room won by a guest opens for the host inside the same shrine; the heart rewards both", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const sh = w.host.g.shrines()[2]!;
    w.host.g.enterBreach(sh); bea.g.enterBreach(bea.g.shrines()[2]!);
    const rooms = bea.g.dungeon!.rooms.map((r, i) => ({ r, i })).filter(({ r, i }) => i > 0 && r.kind !== "hidden");
    const win = (g: typeof bea.g, i: number) => { const rm = g.dungeon!.rooms[i]!; g.p.x = (rm.x0 + 4) * 16; g.p.y = (rm.floor - 3) * 16; for (let t = 0; t < 6; t++) g.update(1 / 60); rm.lanterns.forEach((_, li) => g.dungeonUse("lantern", `${i}:${li}`)); for (const e of g.enemies) if (e.room === i) e.hp = 0; for (let t = 0; t < 12; t++) g.update(1 / 60); };
    win(bea.g, rooms[0]!.i);
    w.run(1200);
    expect(w.host.g.shrineProg[sh.id]).toContain(rooms[0]!.i);
    expect(w.host.g.dungeon!.rooms[rooms[0]!.i]!.done).toBe(true);
    const xp = w.host.g.rpg.xp + w.host.g.rpg.level * 1e6;
    for (const { i } of rooms.slice(1)) win(bea.g, i);
    w.run(1500);
    expect(w.host.g.dungeon!.done).toBe(true); // the heart fell for the host too, who was fighting inside
    expect(w.host.g.rpg.xp + w.host.g.rpg.level * 1e6).toBeGreaterThan(xp);
  });
  it("a guest who falls leaves a crate with their name in the host's world, for everyone", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    bea.g.give("stone", 7);
    bea.g.p.x = w.host.g.p.x + 64; bea.g.p.inv = 0; bea.g.hurtPlayer(1e7, bea.g.p.x + 30);
    for (let t = 0; t < 90; t++) bea.g.update(1 / 60);
    w.run(1500);
    expect(bea.g.inv.stone).toBe(0);
    expect(w.host.g.crates.length).toBe(1);
    const key = w.host.g.crates[0]!.key;
    expect(w.host.g.chests[key]!.name).toBe("Bea's belongings");
    expect(bea.g.crateLeft.has(key)).toBe(true);
  });
  it("the night passes only when every player is asleep", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const h = w.host.g;
    const bed = (g: typeof h) => { const x = Math.floor((g.p.x + 6) / 16) + 3; for (let k = 0; k < 40; k++) { const xx = x + k, y = (g.topAt(xx) ?? 60) - 1; if (y === (g.topAt(xx + 1) ?? 60) - 1 && g.get(xx, y) === 0 && g.get(xx + 1, y) === 0) { h.hostPlace(xx, y, "bed", { x: (xx - 1) * 16, y: (y - 2) * 16 }); return { x: xx, y }; } } throw new Error("no floor"); };
    const f = bed(h); h.time = 0.8; w.run(800);
    h.useFuton(f.x, f.y); for (let t = 0; t < 180; t++) h.update(1 / 60);
    expect(h.isNight()).toBe(true); // Bea is still awake
    expect(h.snapshot().sleep!.awake).toBe(1);
    bea.g.p.x = h.p.x; bea.g.p.y = h.p.y; bea.g.useFuton(f.x, f.y); w.run(800);
    for (let t = 0; t < 180; t++) h.update(1 / 60);
    expect(h.isNight()).toBe(false);
    w.run(800); for (let t = 0; t < 6; t++) bea.g.update(1 / 60);
    expect(bea.g.sleeping).toBeNull();
  });
});

describe("scattered breaches in a shared world", () => {
  it("a guest clears one: it closes for everyone and another opens", () => {
    const w = world();
    const bea = w.guest(1, "Bea");
    w.run(800);
    const b = bea.g.breachesNear(Math.floor(bea.g.p.x / 16), 3000).find((q) => q.slot === undefined)!;
    const key = `${b.realm}:${Math.floor(b.x / 140)}`;
    bea.g.net!.breachFall(key, 0); w.run(1200);
    expect(w.host.g.breachGens[key]).toBe(1); expect(bea.g.breachGens[key]).toBe(1);
    bea.g.net!.breachFall(key, 0); w.run(800);
    expect(w.host.g.breachGens[key]).toBe(1);
  });
});
