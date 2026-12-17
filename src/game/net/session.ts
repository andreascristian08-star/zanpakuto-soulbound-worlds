// One player's connection to a shared world. Host-authoritative: the host's game owns the world (blocks,
// clock, and in later phases enemies, bosses and chests); each player owns only their own character.
//
// The session sits between a Game and a Transport. It never draws and never touches the DOM: the page calls
// frame() once per animation frame, after game.update(), and the session sends what changed, blends other
// players into game.others, and watches for players (and the host) going quiet.
//
// Block changes are numbered on the host (tileSeq). A guest knows which number its copy of the world is at,
// so after a dropped message or a reconnect it asks for exactly what it missed; if the host no longer has it,
// the guest reloads the saved world instead. The save stores tileSeq, so this holds across sessions too.
import type { Game, Remote } from "../engine";
import type { Realm } from "../story";
import { Interpolator } from "./interp";
import {
  DROP_MS, HOST_AWAY_MS, IDLE_HZ, INTERP_DELAY_MS, LAG_MS, MAX_PLAYERS, PING_MS, PROTOCOL, SEND_HZ, TILE_BATCH_MAX, TILE_LOG_MAX,
  parse, parsePresence, type Message, type MessageOf, type PresenceMeta, type StateMsg,
} from "./protocol";
import type { Transport, TransportStatus } from "./transport";

/** How often a guest that knows it is missing block changes asks for them again. */
const ASK_MS = 700;

export type Role = "host" | "guest";
export type PeerStatus = "ok" | "lag" | "away";

export interface SessionOptions {
  role: Role; sid: string; uid: string; name: string; transport: Transport; game: Game;
  /** The world owner's user id: only messages from the host carrying it may change the world on a guest. */
  ownerUid: string;
  /** The block-change number of the world this game was loaded from. */
  tileSeq: number;
  maxPlayers?: number;
  now?: () => number;
  /** How many block changes the host keeps for guests catching up (tests make it small). */
  tileLogMax?: number;
  /** Host only: save the world now, resolving to the tileSeq that was saved (null if the save failed). */
  saveWorld?: () => Promise<number | null>;
}

export interface PlayerView { sid: string; name: string; role: Role; level: number; race: string; ping: number; status: PeerStatus; realm: Realm | null; me: boolean }
export type SessionEvent =
  | { kind: "joined"; name: string; role: Role }
  | { kind: "left"; name: string; role: Role }
  | { kind: "host-away" } | { kind: "host-back" } | { kind: "host-left" }
  | { kind: "resync"; seq: number }
  | { kind: "full" }
  | { kind: "connection"; status: TransportStatus };
export interface SessionStatus {
  role: Role; connection: TransportStatus; hostOnline: boolean; ping: number; players: PlayerView[]; tileSeq: number; closed: boolean;
}

interface Peer {
  sid: string; uid: string; name: string; role: Role;
  interp: Interpolator; remote: Remote | null; last: StateMsg | null;
  lastSeq: number; heard: number; present: boolean; goneAt: number; announced: boolean;
}

export class MpSession {
  readonly role: Role;
  readonly sid: string;
  private o: SessionOptions;
  private g: Game;
  private t: Transport;
  private now: () => number;
  private peers = new Map<string, Peer>();
  private listeners = new Set<(e: SessionEvent) => void>();
  private connection: TransportStatus = "connecting";
  private closed = false;
  private seq = 0;
  private lastSent = -Infinity;
  private lastSentState: string = "";
  private lastPing = -Infinity;
  private ping = 0;
  private lastFrame: number;
  private startedAt: number;
  // host: numbered block changes, the ones not yet sent, and a log for guests catching up
  private tileSeq: number;
  private outTiles: { realm: Realm; first: number; list: number[] } | null = null;
  private log: { seq: number; realm: Realm; x: number; y: number; t: number }[] = [];
  // guest: the last block change applied, and batches that arrived early
  private early = new Map<number, MessageOf<"tiles">>();
  private lastAsk = -Infinity;
  /** The newest block-change number the host is known to have: while ours is lower, keep asking. */
  private hostSeq = 0;
  private hostOnline = false;
  private hostAnnounced: "unknown" | "online" | "away" = "unknown";
  private resyncing = false;

  constructor(opts: SessionOptions) {
    this.o = opts; this.role = opts.role; this.sid = opts.sid; this.g = opts.game; this.t = opts.transport;
    this.now = opts.now ?? (() => performance.now());
    this.tileSeq = opts.tileSeq;
    this.lastFrame = this.startedAt = this.now();
    const g = this.g;
    // Phase 1: each player fights their own monsters (g.guest stays false, so a guest's game still runs them);
    // shared enemies, bosses and building arrive in phase 2. Until then a guest cannot change the world.
    g.shared = true; g.coop = false; g.party = 1;
    g.readOnly = this.role === "guest";
    if (this.role === "host") g.onSet = (x, y, t) => this.recordTile(g.realm, x, y, t);
  }

  on(cb: (e: SessionEvent) => void) { this.listeners.add(cb); return () => this.listeners.delete(cb); }
  private emit(e: SessionEvent) { for (const cb of this.listeners) cb(e); }

  start() {
    this.t.onMessage = (raw) => this.receive(raw);
    this.t.onPresence = (list) => this.presence(list);
    this.t.onStatus = (s) => {
      const was = this.connection; this.connection = s;
      if (s !== was) this.emit({ kind: "connection", status: s });
      if (s === "open" && was !== "open") { this.lastSent = -Infinity; if (this.role === "guest") this.hello(); }
    };
    const meta: PresenceMeta = { sid: this.sid, uid: this.o.uid, name: this.o.name, role: this.role, at: Date.now() };
    this.t.connect(meta);
  }

  /** Leave the world: tell the others first so nobody waits for us. */
  async stop() {
    if (this.closed) return;
    this.send({ k: "bye", v: PROTOCOL, from: this.sid, host: this.role === "host" });
    this.closed = true;
    if (this.role === "host" && this.g.onSet) this.g.onSet = null;
    await this.t.close();
    this.g.others.clear();
  }

  /** The current block-change number (host: the newest; guest: the newest applied). Saved with the world. */
  get seqOfTiles() { return this.tileSeq; }

  status(): SessionStatus {
    const me: PlayerView = { sid: this.sid, name: this.o.name, role: this.role, level: this.g.rpg.level, race: this.g.netState().race, ping: this.ping, status: this.connection === "open" ? "ok" : "away", realm: this.g.realm, me: true };
    const others = [...this.peers.values()].filter((p) => p.present || p.last).map((p): PlayerView => ({
      sid: p.sid, name: p.name, role: p.role, level: p.last?.level ?? 1, race: p.last?.race ?? "", ping: p.last?.ping ?? 0, status: this.statusOf(p), realm: p.last?.realm ?? null, me: false,
    }));
    const players = [me, ...others].sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === "host" ? -1 : 1));
    return { role: this.role, connection: this.connection, hostOnline: this.role === "host" || this.hostOnline, ping: this.ping, players, tileSeq: this.tileSeq, closed: this.closed };
  }

  // ---------------------------------------------------------------- every frame
  frame() {
    if (this.closed) return;
    const now = this.now(), dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (this.role === "guest") this.g.readOnly = true;
    if (this.role === "host") this.flushTiles();
    this.sendState(now);
    if (this.role === "guest" && now - this.lastPing > PING_MS && this.connection === "open") { this.lastPing = now; this.send({ k: "ping", v: PROTOCOL, from: this.sid, t: now }); }
    for (const p of [...this.peers.values()]) this.updatePeer(p, now, dt);
    if (this.role === "guest") {
      this.watchHost(now);
      if (this.hostSeq > this.tileSeq && !this.resyncing && this.connection === "open" && now - this.lastAsk > ASK_MS) this.hello();
    }
  }

  private sendState(now: number) {
    if (this.connection !== "open") return;
    const s = this.g.netState();
    // starting or stopping, landing, turning or any visible change goes out at once, not at the idle rate:
    // otherwise others would keep predicting a stopped player forward and then snap them back
    const key = `${s.realm}|${s.held}|${s.form}|${s.mask}|${Math.round(s.hp)}|${s.maxHp}|${s.level}|${s.face}|${s.moving}|${s.ground}`;
    const active = s.moving || s.swing > 0 || key !== this.lastSentState;
    const every = 1000 / (active ? SEND_HZ : IDLE_HZ);
    if (now - this.lastSent < every && key === this.lastSentState) return;
    if (now - this.lastSent < 50) return; // never more than 20 a second, even when things change fast
    this.lastSent = now; this.lastSentState = key;
    const msg: StateMsg = {
      k: "st", v: PROTOCOL, from: this.sid, seq: ++this.seq, t: now, name: this.o.name, role: this.role,
      realm: s.realm, x: s.x, y: s.y, vx: s.vx, vy: s.vy, face: s.face, ground: s.ground, moving: s.moving, swing: s.swing,
      held: s.held, form: s.form, mask: s.mask, hp: s.hp, maxHp: s.maxHp, level: s.level, race: s.race, look: s.look, ping: Math.round(this.ping),
      ...(this.role === "host" ? { clock: { time: this.g.time, day: this.g.day }, tseq: this.tileSeq } : {}),
    };
    this.send(msg);
  }

  private updatePeer(p: Peer, now: number, dt: number) {
    if (!p.present && now - p.goneAt > DROP_MS) { this.drop(p); return; }
    const r = p.remote;
    if (!r) return;
    const at = p.interp.at(now);
    if (at) { r.x = at.x; r.y = at.y; }
    if (r.moving) r.anim = (r.anim ?? 0) + dt;
    r.status = this.statusOf(p);
  }

  private statusOf(p: Peer): PeerStatus {
    if (!p.present) return "away";
    return this.now() - p.heard > LAG_MS ? "lag" : "ok";
  }

  private watchHost(now: number) {
    const host = [...this.peers.values()].find((p) => p.role === "host" && p.uid === this.o.ownerUid && p.present);
    this.hostOnline = !!host && now - host.heard < HOST_AWAY_MS;
    if (this.hostOnline && this.hostAnnounced !== "online") {
      if (this.hostAnnounced === "away") this.emit({ kind: "host-back" });
      this.hostAnnounced = "online";
    } else if (!this.hostOnline && this.hostAnnounced !== "away" && (this.hostAnnounced === "online" || now - this.startedAt > HOST_AWAY_MS)) {
      this.hostAnnounced = "away"; this.emit({ kind: "host-away" });
    }
  }

  // ---------------------------------------------------------------- presence
  private presence(raw: unknown[]) {
    const now = this.now();
    const list = raw.map(parsePresence).filter((m): m is PresenceMeta => !!m && m.sid !== this.sid);
    const here = new Set(list.map((m) => m.sid));
    for (const m of list) {
      let p = this.peers.get(m.sid);
      if (!p) {
        // the same person on a new connection (a reload): the old one is gone for good
        for (const q of this.peers.values()) if (q.uid === m.uid && q.sid !== m.sid) this.drop(q, true);
        p = this.peer(m.sid, m.uid, m.name, m.role);
      }
      p.uid = m.uid; p.role = m.role; // presence is what says who someone is and whether they host
      if (!p.present) { p.present = true; p.heard = Math.max(p.heard, now); }
      if (!p.announced) { p.announced = true; this.emit({ kind: "joined", name: p.name, role: p.role }); }
    }
    for (const p of this.peers.values()) if (p.present && !here.has(p.sid)) { p.present = false; p.goneAt = now; }
    // more players than the world allows: the last to arrive steps out
    const limit = this.o.maxPlayers ?? MAX_PLAYERS;
    const all = [...list, { sid: this.sid, at: Infinity }].sort((a, b) => a.at - b.at);
    if (this.role === "guest" && all.length > limit && all.findIndex((m) => m.sid === this.sid) >= limit) { this.emit({ kind: "full" }); void this.stop(); }
  }

  private peer(sid: string, uid: string, name: string, role: Role): Peer {
    const p: Peer = { sid, uid, name, role, interp: new Interpolator(INTERP_DELAY_MS), remote: null, last: null, lastSeq: -1, heard: this.now(), present: false, goneAt: 0, announced: false };
    this.peers.set(sid, p);
    return p;
  }

  private drop(p: Peer, quiet = false) {
    this.peers.delete(p.sid); this.g.others.delete(p.sid);
    if (!quiet && p.announced) this.emit({ kind: "left", name: p.name, role: p.role });
  }

  // ---------------------------------------------------------------- messages
  private send(m: Message) { if (!this.closed) this.t.send(m); }

  private receive(raw: unknown) {
    if (this.closed) return;
    const m = parse(raw);
    if (!m || m.from === this.sid) return;
    switch (m.k) {
      case "st": return this.onState(m);
      case "tiles": return this.onTiles(m);
      case "hi": return this.onHello(m);
      case "welcome": return this.onWelcome(m);
      case "ping": if (this.role === "host") this.send({ k: "pong", v: PROTOCOL, from: this.sid, to: m.from, t: m.t }); return;
      case "pong": if (m.to === this.sid) { const rtt = this.now() - m.t; if (rtt >= 0 && rtt < 60000) this.ping = this.ping ? this.ping * 0.7 + rtt * 0.3 : rtt; } return;
      case "bye": return this.onBye(m);
    }
  }

  private fromHost(sid: string) {
    const p = this.peers.get(sid);
    return !!p && p.role === "host" && p.uid === this.o.ownerUid;
  }

  private onState(m: StateMsg) {
    const now = this.now();
    let p = this.peers.get(m.from);
    if (!p) {
      // state can arrive a moment before presence does; trust only its name until presence names the user
      p = this.peer(m.from, "", m.name, m.role === "host" ? "guest" : m.role);
      p.present = true;
    }
    if (m.seq <= p.lastSeq) return; // duplicate or late
    p.lastSeq = m.seq; p.heard = now; p.last = m;
    p.interp.push({ t: m.t, x: m.x, y: m.y, vx: m.vx, vy: m.vy }, now);
    const r: Remote = p.remote ?? { id: p.sid, name: p.name, realm: m.realm, x: m.x, y: m.y, w: 12, h: 28, tx: m.x, ty: m.y, face: m.face, look: m.look, hp: m.hp, maxHp: m.maxHp, level: m.level, race: m.race, held: null, form: "", swing: 0, moving: false, seen: now };
    // a jump between realms or a long gap: start from where they are now
    if (p.remote && (p.remote.realm !== m.realm)) { p.interp = new Interpolator(INTERP_DELAY_MS); p.interp.push({ t: m.t, x: m.x, y: m.y, vx: m.vx, vy: m.vy }, now); r.x = m.x; r.y = m.y; }
    Object.assign(r, {
      name: m.name, realm: m.realm, tx: m.x, ty: m.y, face: m.face, look: m.look, hp: m.hp, maxHp: m.maxHp, level: m.level, race: m.race,
      held: m.held as Remote["held"], form: m.form, swing: m.swing, moving: m.moving, ground: m.ground, mask: m.mask, seen: now, ping: m.ping,
      host: p.role === "host" && p.uid === this.o.ownerUid,
    });
    p.remote = r; p.name = m.name;
    this.g.others.set(p.sid, r);
    if (this.role === "guest" && this.fromHost(m.from)) {
      if (m.clock && (Math.abs(this.g.time - m.clock.time) > 0.004 || this.g.day !== m.clock.day)) { this.g.time = m.clock.time; this.g.day = m.clock.day; }
      // the host has block changes we never got (the last batch was lost): ask for them
      if (m.tseq !== undefined) this.hostSeq = Math.max(this.hostSeq, m.tseq);
    }
  }

  private onBye(m: MessageOf<"bye">) {
    const p = this.peers.get(m.from);
    if (!p) return;
    const wasHost = this.fromHost(m.from);
    this.drop(p);
    if (wasHost && this.role === "guest") { this.hostOnline = false; this.hostAnnounced = "away"; this.emit({ kind: "host-left" }); }
  }

  // ---------------------------------------------------------------- blocks: host side
  private recordTile(realm: Realm, x: number, y: number, t: number) {
    const seq = ++this.tileSeq;
    this.log.push({ seq, realm, x, y, t });
    const max = this.o.tileLogMax ?? TILE_LOG_MAX;
    if (this.log.length > max) this.log.splice(0, this.log.length - max);
    const o = this.outTiles;
    if (o && (o.realm !== realm || o.list.length >= TILE_BATCH_MAX * 3)) this.flushTiles();
    if (!this.outTiles) this.outTiles = { realm, first: seq, list: [] };
    this.outTiles.list.push(x, y, t);
  }

  private flushTiles() {
    const o = this.outTiles;
    if (!o || !o.list.length) return;
    this.outTiles = null;
    this.send({ k: "tiles", v: PROTOCOL, from: this.sid, realm: o.realm, first: o.first, list: o.list });
  }

  private onHello(m: MessageOf<"hi">) {
    if (this.role !== "host") return;
    this.flushTiles();
    const oldest = this.log[0]?.seq ?? this.tileSeq + 1;
    if (m.since >= this.tileSeq) { this.send({ k: "welcome", v: PROTOCOL, from: this.sid, to: m.from, resync: false, seq: this.tileSeq }); return; }
    if (m.since + 1 >= oldest) {
      this.send({ k: "welcome", v: PROTOCOL, from: this.sid, to: m.from, resync: false, seq: this.tileSeq });
      this.resend(m.since + 1);
      return;
    }
    // the guest is further behind than the log reaches: save, then have them load the saved world
    void (async () => {
      const saved = this.o.saveWorld ? await this.o.saveWorld() : null;
      if (saved !== null) this.send({ k: "welcome", v: PROTOCOL, from: this.sid, to: m.from, resync: true, seq: saved });
    })();
  }

  /** Send again every logged change from `from` on, grouped by realm in order. */
  private resend(from: number) {
    let batch: { realm: Realm; first: number; list: number[] } | null = null;
    const out = () => { if (batch?.list.length) this.send({ k: "tiles", v: PROTOCOL, from: this.sid, realm: batch.realm, first: batch.first, list: batch.list }); batch = null; };
    for (const e of this.log) {
      if (e.seq < from) continue;
      if (batch && (batch.realm !== e.realm || batch.list.length >= TILE_BATCH_MAX * 3)) out();
      batch ??= { realm: e.realm, first: e.seq, list: [] };
      batch.list.push(e.x, e.y, e.t);
    }
    out();
  }

  // ---------------------------------------------------------------- blocks: guest side
  private hello() { this.lastAsk = this.now(); this.send({ k: "hi", v: PROTOCOL, from: this.sid, name: this.o.name, since: this.tileSeq }); }

  private onWelcome(m: MessageOf<"welcome">) {
    if (this.role !== "guest" || m.to !== this.sid || !this.fromHost(m.from)) return;
    if (m.resync && m.seq > this.tileSeq && !this.resyncing) { this.resyncing = true; this.emit({ kind: "resync", seq: m.seq }); }
  }

  private onTiles(m: MessageOf<"tiles">) {
    if (this.role !== "guest" || !this.fromHost(m.from) || this.resyncing) return;
    const n = m.list.length / 3, last = m.first + n - 1;
    this.hostSeq = Math.max(this.hostSeq, last);
    if (last <= this.tileSeq) return; // already have all of it
    if (m.first > this.tileSeq + 1) {
      // something in between was lost: keep this for later; frame() asks for the gap until it is filled
      if (this.early.size < 200) this.early.set(m.first, m);
      return;
    }
    this.apply(m);
    // anything that was waiting on this one
    for (let more = true; more;) {
      more = false;
      for (const [first, e] of this.early) {
        if (first + e.list.length / 3 - 1 <= this.tileSeq) { this.early.delete(first); more = true; }
        else if (first <= this.tileSeq + 1) { this.early.delete(first); this.apply(e); more = true; }
      }
    }
  }

  private apply(m: MessageOf<"tiles">) {
    for (let i = 0, seq = m.first; i < m.list.length; i += 3, seq++) {
      if (seq <= this.tileSeq) continue;
      this.g.applyTile(m.realm, m.list[i]!, m.list[i + 1]!, m.list[i + 2]!);
      this.tileSeq = seq;
    }
  }
}
