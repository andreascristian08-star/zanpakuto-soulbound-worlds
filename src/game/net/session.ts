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
import { ITEMS, WALL_CODE, chestFrom, type Chest, type Game, type HostResult, type Item, type NetHooks, type Remote } from "../engine";
import type { Realm } from "../story";
import { Interpolator } from "./interp";
import {
  DROP_MS, HOST_AWAY_MS, IDLE_HZ, INTERP_DELAY_MS, LAG_MS, MAX_PLAYERS, PING_MS, PROTOCOL, SEND_HZ, TILE_BATCH_MAX, TILE_LOG_MAX,
  parse, parsePresence, type AckMsg, type Foe, type Message, type MessageOf, type PresenceMeta, type ReqMsg, type StateMsg,
} from "./protocol";
import type { Transport, TransportStatus } from "./transport";

/** How often a guest that knows it is missing block changes asks for them again. */
const ASK_MS = 700;
/** How often a guest repeats a world change the host has not answered yet. */
const RETRY_MS = 1500;
/** The most a guest may hit or change things per second, and how far from a monster a hit may come. */
const HITS_PER_S = 25, EDITS_PER_S = 15, HIT_RANGE = 1100;
/** A boss's rewards go to every player within 200 studs (blocks) of it when it falls. */
export const BOSS_REWARD_RANGE = 200 * 16;
type Enemy = Game["enemies"][number];
type Proj = Game["projs"][number];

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
  /** How long a handover of block changes from a stand-in is accepted after the owner starts hosting (ms). */
  handoverMs?: number;
}

export interface PlayerView { sid: string; name: string; role: Role; level: number; race: string; ping: number; status: PeerStatus; realm: Realm | null; me: boolean; lead?: boolean }
export type SessionEvent =
  | { kind: "joined"; name: string; role: Role }
  | { kind: "left"; name: string; role: Role }
  | { kind: "host-away" } | { kind: "host-back" } | { kind: "host-left" }
  | { kind: "resync"; seq: number }
  | { kind: "full" }
  | { kind: "connection"; status: TransportStatus }
  /** Host migration: this player now runs the world while the owner is away, or hands it back. */
  | { kind: "lead" } | { kind: "lead-end" }
  /** Another player now runs the world while the owner is away. */
  | { kind: "stand-in"; name: string };
export interface SessionStatus {
  role: Role; connection: TransportStatus; hostOnline: boolean; ping: number; players: PlayerView[]; tileSeq: number; closed: boolean;
  /** This player is standing in for the away owner, running the world. */
  standIn: boolean;
  /** Who runs the world right now (the owner, a stand-in, or nobody yet). */
  leadName: string | null;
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
  // shared combat and world changes
  /** Host: who has hit each monster, so each gets their reward when it falls. */
  private hitters = new Map<number, Set<string>>();
  /** Host: recent hits and changes per guest, for the rate limits. */
  private budget = new Map<string, { hits: number[]; edits: number[] }>();
  /** Host: answers already given, by guest and ask number, so a repeated ask gets the same answer. */
  private answered = new Map<string, Map<number, AckMsg>>();
  /** Guest: true while in the host's realm with the host online, so monsters and changes go through the host. */
  private sharing = false;
  /** Guest: asks waiting for the host's answer. */
  private asks = new Map<number, { msg: ReqMsg; sent: number; done: (a: AckMsg) => void }>();
  private rid = 0;
  /** Guest: monsters whose reward was already taken. */
  private rewarded = new Set<number>();
  /** Guest: its hit counter. Host: the hit numbers already counted, per guest. */
  private hitNo = 0;
  private seenHits = new Map<string, Set<number>>();
  /** Host: how a fallen boss's rewards were split (worked out once, used by the host's own reward and the message). */
  private splits = new Map<number, { to: string[]; shares: Record<string, number>; host: number | null }>();
  /** Host: the last boss hit already sent to guests. */
  private sentHit = 0;
  // host migration
  /** Who runs the world now: the owner's hosting session, or, while the owner is away, the guest with the lowest
   *  session id among those here (every guest works it out the same way from presence). */
  private leadSid: string | null = null;
  /** This guest is standing in for the away owner: it runs monsters, answers asks and numbers block changes. */
  private standIn = false;
  /** Owner: when hosting started, so a stand-in's handover is accepted only right after the owner comes back. */
  private hostStart = 0;
  /** Stand-in: the owner's block-change number has been seen and what it lacked was sent. */
  private handedOver = false;

  constructor(opts: SessionOptions) {
    this.o = opts; this.role = opts.role; this.sid = opts.sid; this.g = opts.game; this.t = opts.transport;
    this.now = opts.now ?? (() => performance.now());
    this.tileSeq = opts.tileSeq;
    this.lastFrame = this.startedAt = this.now();
    const g = this.g;
    // A guest in the host's realm shares its monsters and changes the world through the host (shareSwitch);
    // until that is known, and in any other realm, the guest cannot change the world.
    g.shared = true; g.coop = false; g.party = 1;
    g.readOnly = this.role === "guest";
    g.fxOut = [];
    if (this.role === "host") { this.hostHooks(true); this.leadSid = this.sid; this.hostStart = this.now(); }
  }

  /** Running the world (the owner, or a stand-in): block changes are numbered and sent, monsters hurt and reward guests. */
  private hostHooks(on: boolean) {
    const g = this.g;
    g.onSet = on ? (x, y, t) => this.recordTile(g.realm, x, y, t) : null;
    g.onWall = on ? (realm, x, y, w) => this.recordTile(realm, x, y, WALL_CODE + w) : null;
    // the host's monsters hurt guests, and their deaths reward everyone who fought them
    g.onStrike = on ? (to, dmg, fx, tick, src) => this.send({ k: "hurt", v: PROTOCOL, from: this.sid, to, dmg: Math.max(0, Math.min(1e4, dmg)), fx, tick, ...(src?.e ? { e: src.e } : {}), ...(src?.heavy ? { hv: true } : {}) }) : null;
    g.onDeath = on ? (e) => this.onDeath(e) : null;
    g.bossShare = on ? (e) => this.bossSplit(e).host : null;
    g.onChest = on ? (key, c) => this.send({ k: "chest", v: PROTOCOL, from: this.sid, key, chest: cleanChest(c) }) : null;
    g.playerName = this.o.name; // a crate of belongings carries this name
  }

  /** True while this game runs the world: the owner hosting, or a guest standing in for them. */
  get leading() { return this.role === "host" || this.standIn; }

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
    if (this.leading) this.hostHooks(false);
    this.g.fxOut = null;
    await this.t.close();
    this.g.others.clear();
  }

  /** The current block-change number (host: the newest; guest: the newest applied). Saved with the world. */
  get seqOfTiles() { return this.tileSeq; }

  status(): SessionStatus {
    const me: PlayerView = { sid: this.sid, name: this.o.name, role: this.role, level: this.g.rpg.level, race: this.g.netState().race, ping: this.ping, status: this.connection === "open" ? "ok" : "away", realm: this.g.realm, me: true, lead: this.standIn };
    const others = [...this.peers.values()].filter((p) => p.present || p.last).map((p): PlayerView => ({
      sid: p.sid, name: p.name, role: p.role, level: p.last?.level ?? 1, race: p.last?.race ?? "", ping: p.last?.ping ?? 0, status: this.statusOf(p), realm: p.last?.realm ?? null, me: false,
      lead: p.role !== "host" && p.sid === this.leadSid,
    }));
    const players = [me, ...others].sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === "host" ? -1 : 1));
    const lead = this.leadSid === this.sid ? this.o.name : this.leadSid ? this.peers.get(this.leadSid)?.name ?? null : null;
    return { role: this.role, connection: this.connection, hostOnline: this.role === "host" || this.hostOnline, ping: this.ping, players, tileSeq: this.tileSeq, closed: this.closed, standIn: this.standIn, leadName: lead };
  }

  // ---------------------------------------------------------------- every frame
  frame() {
    if (this.closed) return;
    const now = this.now(), dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (this.role === "guest") { this.watchHost(now); this.elect(now); }
    if (!this.leading) this.g.readOnly = true;
    if (this.leading) this.flushTiles();
    this.g.noteActs(dt);
    this.sendState(now);
    if (!this.leading && now - this.lastPing > PING_MS && this.connection === "open") { this.lastPing = now; this.send({ k: "ping", v: PROTOCOL, from: this.sid, t: now }); }
    for (const p of [...this.peers.values()]) this.updatePeer(p, now, dt);
    if (!this.leading) {
      if (this.hostSeq > this.tileSeq && !this.resyncing && this.connection === "open" && now - this.lastAsk > ASK_MS && this.leadSid) this.hello();
      this.shareSwitch();
      if (this.connection === "open") for (const a of this.asks.values()) if (now - a.sent > RETRY_MS) { a.sent = now; this.send(a.msg); }
    } else {
      // guests in the host's realm are hunted too, and bosses grow with the party there
      const here = [...this.peers.values()].filter((p) => p.present && p.last?.realm === this.g.realm).length;
      this.g.coop = here > 0; this.g.party = 1 + here;
    }
  }

  private sendState(now: number) {
    if (this.connection !== "open") return;
    const s = this.g.netState();
    // starting or stopping, landing, turning or any visible change goes out at once, not at the idle rate:
    // otherwise others would keep predicting a stopped player forward and then snap them back
    const key = `${s.realm}|${s.held}|${s.form}|${s.mask}|${Math.round(s.hp)}|${s.maxHp}|${s.level}|${s.face}|${s.moving}|${s.ground}|${Math.round(s.x / 160)}|${Math.round(s.y / 160)}|${s.bc !== undefined ? Math.round(s.bc * 4) : "-"}`; // a jump in place (respawn, portal) also goes at once
    const company = this.leading && this.g.coop;
    const fx = this.g.fxOut ?? [];
    const exploring = Object.values(this.g.exploreOut).some((m) => m && m.size > 0);
    const active = s.moving || s.swing > 0 || key !== this.lastSentState || company || fx.length > 0 || exploring;
    const every = 1000 / (active ? SEND_HZ : IDLE_HZ);
    if (now - this.lastSent < every && key === this.lastSentState) return;
    if (now - this.lastSent < 50) return; // never more than 20 a second, even when things change fast
    this.lastSent = now; this.lastSentState = key;
    const ex = this.g.takeExplored(200);
    const msg: StateMsg = {
      k: "st", v: PROTOCOL, from: this.sid, seq: ++this.seq, t: now, name: this.o.name, role: this.role,
      realm: s.realm, x: s.x, y: s.y, vx: s.vx, vy: s.vy, face: s.face, ground: s.ground, moving: s.moving, swing: s.swing,
      held: s.held, form: s.form, mask: s.mask, hp: s.hp, maxHp: s.maxHp, level: s.level, race: s.race, look: s.look, ping: Math.round(this.ping),
      ...(s.bc !== undefined ? { bc: s.bc, aa: s.aa } : {}), ...(s.tr ? { tr: true } : {}), ...(s.bt ? { bt: true } : {}), ...(s.zz ? { zz: true } : {}),
      ...(this.leading ? { clock: { time: this.g.time, day: this.g.day }, tseq: this.tileSeq, sh: [...this.g.shrineGens], sp: Object.entries(this.g.shrineProg).slice(0, 40), cr: [...this.g.crateLeft].slice(0, 40).map(([k, l]) => [k, Math.round(l)] as [string, number]), bg: Object.entries(this.g.breachGens).slice(-400) } : {}),
      ...(this.standIn ? { lead: true } : {}),
      ...(fx.length ? { fx: fx.splice(0, 60) } : {}),
      ...(ex ? { ex } : {}),
      ...(company ? this.combatState() : {}),
      ...(company ? this.bossHitsSince() : {}),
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
      case "ping": if (this.leading) this.send({ k: "pong", v: PROTOCOL, from: this.sid, to: m.from, t: m.t }); return;
      case "pong": if (m.to === this.sid) { const rtt = this.now() - m.t; if (rtt >= 0 && rtt < 60000) this.ping = this.ping ? this.ping * 0.7 + rtt * 0.3 : rtt; } return;
      case "bye": return this.onBye(m);
      case "hit": return this.onHitMsg(m);
      case "hurt": if (!this.leading && m.to === this.sid && this.fromHost(m.from) && this.sharing) { const e = m.e ? this.g.enemies.find((q) => q.id === m.e) : undefined; this.g.hurtPlayer(m.dmg, m.fx, m.tick, { ...(e ? { e } : {}), heavy: !!m.hv }); } return;
      case "kill": return this.onKill(m);
      case "req": return this.onReq(m);
      case "ack": { if (m.to !== this.sid || !this.fromHost(m.from)) return; const a = this.asks.get(m.rid); if (a) { this.asks.delete(m.rid); a.done(m); } return; }
      case "chest": if (!this.leading && this.fromHost(m.from)) this.g.chests[m.key] = chestFrom(m.chest, 0); return;
    }
  }

  /** Messages that change this game's world are taken only from whoever runs the world now. */
  private fromHost(sid: string) {
    if (!this.leadSid || sid !== this.leadSid) return false;
    const p = this.peers.get(sid);
    return !!p && (p.role === "host" ? p.uid === this.o.ownerUid : true);
  }
  private isOwner(p: Peer | undefined) { return !!p && p.role === "host" && p.uid === this.o.ownerUid; }

  // ---------------------------------------------------------------- host migration
  /** Guests: who runs the world. The owner while here; once the owner is gone (left, or silent for HOST_AWAY_MS),
   *  the guest with the lowest session id among those here. */
  private elect(now: number) {
    const owner = [...this.peers.values()].find((p) => this.isOwner(p) && p.present && now - p.heard < HOST_AWAY_MS);
    let lead: string | null;
    if (owner) lead = owner.sid;
    else if (this.hostAnnounced === "away" && this.connection === "open") {
      const here = [this.sid, ...[...this.peers.values()].filter((p) => p.present && p.role === "guest" && now - p.heard < LAG_MS).map((p) => p.sid)];
      lead = here.sort()[0] ?? this.sid;
    } else lead = this.leadSid && this.peers.get(this.leadSid)?.present ? this.leadSid : null;
    if (lead === this.leadSid) return;
    const was = this.leadSid;
    this.leadSid = lead;
    if (lead === this.sid) this.promote();
    else if (was === this.sid) { if (owner) this.handOver(owner.last?.tseq ?? 0); this.demote(); }
    else if (lead) {
      // follow the new runner of the world: ask for any block changes we lack, from them
      this.sharing = false; this.shareSwitch(); this.early.clear();
      const p = this.peers.get(lead);
      if (p && !this.isOwner(p)) this.emit({ kind: "stand-in", name: p.name });
      if (this.connection === "open") this.hello();
    }
  }

  /** Stand in for the away owner: run the monsters already here, number block changes after the newest one known. */
  private promote() {
    const g = this.g;
    this.standIn = true; this.handedOver = false;
    this.tileSeq = Math.max(this.tileSeq, this.hostSeq);
    this.hostSeq = this.tileSeq; this.early.clear(); this.asks.clear();
    this.sharing = false; g.guest = false; g.net = null; g.onHit = null; g.readOnly = false;
    this.hostHooks(true);
    this.lastSent = -Infinity;
    this.emit({ kind: "lead" });
  }

  /** The owner is back: hand the world back. What changed while standing in was already sent to them (handOver). */
  private demote() {
    const g = this.g;
    this.standIn = false;
    this.hostHooks(false);
    g.readOnly = true; this.sharing = false; this.hitters.clear(); this.splits.clear();
    this.shareSwitch();
    this.emit({ kind: "lead-end" });
    if (this.connection === "open") this.hello();
  }

  /** Stand-in: send the returning owner every logged change past the one their world is at. */
  private handOver(ownerSeq: number) {
    if (this.handedOver) return;
    this.handedOver = true;
    this.flushTiles();
    if (ownerSeq < this.tileSeq) this.resend(ownerSeq + 1);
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
      held: m.held as Remote["held"], form: m.form, swing: m.swing, moving: m.moving, ground: m.ground, mask: m.mask, seen: now, ping: m.ping, vx: m.vx, vy: m.vy,
      host: (p.role === "host" && p.uid === this.o.ownerUid) || p.sid === this.leadSid,
      bc: m.bc, aa: m.aa, tr: m.tr, bt: m.bt, zz: m.zz,
    });
    p.remote = r; p.name = m.name;
    this.g.others.set(p.sid, r);
    if (m.fx && m.realm === this.g.realm) this.g.playFx(m.fx, r);
    if (m.ex) this.g.addExplored(m.ex.realm, m.ex.c); // the team's map: what they explored shows on mine
    // standing in and the owner is back: give them what changed meanwhile; elect() then hands the world back
    if (this.standIn && this.isOwner(p) && m.tseq !== undefined) this.handOver(m.tseq);
    if (!this.leading && this.fromHost(m.from) && this.sharing && m.realm === this.g.realm && m.foes) this.applyCombat(m);
    if (!this.leading && this.fromHost(m.from) && this.sharing && m.bh) for (const [d, c] of m.bh) this.g.noteBossHit(d, c);
    if (!this.leading && this.fromHost(m.from)) {
      if (m.clock && (Math.abs(this.g.time - m.clock.time) > 0.004 || this.g.day !== m.clock.day)) { this.g.time = m.clock.time; this.g.day = m.clock.day; }
      if (m.sh) this.g.syncShrines(m.sh);
      if (m.sp) this.g.syncShrineProg(m.sp);
      if (m.cr) this.g.crateLeft = new Map(m.cr);
      if (m.bg) this.g.syncBreachGens(m.bg);
      // the host has block changes we never got (the last batch was lost): ask for them
      if (m.tseq !== undefined) this.hostSeq = Math.max(this.hostSeq, m.tseq);
    }
  }

  private onBye(m: MessageOf<"bye">) {
    const p = this.peers.get(m.from);
    if (!p) return;
    const wasHost = this.isOwner(p);
    this.drop(p);
    if (wasHost && this.role === "guest") { this.hostOnline = false; this.hostAnnounced = "away"; this.emit({ kind: "host-left" }); this.elect(this.now()); }
  }

  // ---------------------------------------------------------------- shared combat: host side
  /** The host's monsters, enemy shots and falling-Cero warnings, for the guests in its realm. */
  private combatState(): Pick<StateMsg, "foes" | "shots" | "haz" | "cine"> {
    const g = this.g;
    const foes: Foe[] = g.worldEnemies().filter((e) => !e.trial).slice(0, 80).map((e) => { // the world's monsters, even while the host is in its Inner World
      e.id ??= ++g.eid;
      return {
        id: e.id, kind: e.kind, x: e.x, y: e.y, vx: e.vx, vy: e.vy, w: e.w, h: e.h, hp: e.hp, max: e.max, face: Math.max(-1, Math.min(1, e.face)), state: e.state, st: e.st, t: e.t,
        hurt: e.hurt, aggro: e.aggro, bind: e.bind, slow: e.slow, ...(e.boss ? { boss: e.boss } : {}), ...(e.ph !== undefined ? { ph: e.ph } : {}), ...(e.aim !== undefined ? { aim: e.aim } : {}),
        ...(e.n !== undefined ? { n: e.n } : {}), ...(e.tick !== undefined ? { tick: e.tick } : {}),
        ...(e.postMax ? { po: Math.max(0, Math.min(1, Math.round(((e.post ?? 0) / e.postMax) * 100) / 100)) } : {}), ...((e.brk ?? 0) > 0 ? { bk: true } : {}),
        ...((e.armMax ?? 0) > 0 ? { ar: (e.armOpen ?? 0) > 0 ? 2 as const : (e.arm ?? 0) > 0 ? 1 as const : 0 as const } : {}),
        ...(e.el ? { el: e.el } : {}), ...(e.ch ? { ch: e.ch } : {}),
      };
    });
    const shots = g.worldProjs().filter((p) => !p.friendly).slice(0, 160).map((p) => ({
      x: p.x, y: p.y, vx: p.vx, vy: p.vy, r: p.r, color: p.color, shape: p.shape, life: Math.min(60, Math.max(0, p.life)), ...(p.tall !== undefined ? { tall: p.tall } : {}), ...(p.grav !== undefined ? { grav: p.grav } : {}),
    }));
    const haz = g.worldHazards().slice(0, 40).map((h) => ({ x: h.x, gy: h.gy, warn: h.warn, fire: h.fire, dmg: h.dmg }));
    const ci = g.cine && g.cine.kind !== "awaken" && !g.pocket ? g.cine : null; // an awakening is this player's own moment
    return { foes, shots, haz, ...(ci && ci.kind !== "awaken" ? { cine: { kind: ci.kind, t: Math.max(0, ci.t), dur: ci.dur, x: ci.x, y: ci.y, title: ci.title } } : {}) };
  }

  /** Rate limit: may this guest do one more of `what` now? */
  private allow(sid: string, what: "hits" | "edits", perS: number) {
    const now = this.now(), b = this.budget.get(sid) ?? { hits: [], edits: [] };
    this.budget.set(sid, b);
    const list = b[what].filter((t) => now - t < 1000);
    b[what] = list;
    if (list.length >= perS) return false;
    list.push(now);
    return true;
  }

  /** A guest hit a monster. Checked: the guest is here and near it, the hit is not impossibly strong, not too often. */
  private onHitMsg(m: MessageOf<"hit">) {
    if (!this.leading) return;
    const p = this.peers.get(m.from), g = this.g;
    if (!p?.present || !p.last || p.last.realm !== g.realm) return;
    if (g.pocket) return; // the host is in a private place (Inner World, Breach): the world's monsters wait
    const e = g.enemies.find((q) => q.id === m.id);
    if (!e || e.hp <= 0 || (e.kind === "fischer" && (e.state === 9 || g.cine))) return;
    if (Math.hypot(e.x + e.w / 2 - p.last.x, e.y + e.h / 2 - p.last.y) > HIT_RANGE) return;
    if (m.dmg > 60 * (1 + p.last.level * 0.3) * 6) return;
    let seen = this.seenHits.get(m.from);
    if (!seen) { seen = new Set(); this.seenHits.set(m.from, seen); }
    if (seen.has(m.n)) return; // the same hit, delivered twice: counted once
    seen.add(m.n); if (seen.size > 2000) seen.delete(seen.values().next().value as number);
    if (!this.allow(m.from, "hits", HITS_PER_S)) return;
    const dmg = g.foeHit(e, m.dmg, { po: m.po, heavy: m.hv, parry: m.pr }); // armour, posture and breaks are the host's to judge
    g.recordBossDmg(e, m.from, dmg, m.crit);
    e.hp -= dmg; e.hurt = Math.max(e.hurt, dmg > 0 ? 0.15 : 0); e.aggro = true; e.lost = 6;
    if (dmg > 0) g.text(e.x + e.w / 2, e.y - 4, String(Math.round(dmg)), m.crit ? "#ffd23c" : "#9fe8ff");
    let who = this.hitters.get(m.id);
    if (!who) { who = new Set(); this.hitters.set(m.id, who); }
    who.add(m.from);
  }

  /** Who shares a fallen boss, decided once on the host: everyone within 200 studs of it, with experience split by
   *  each one's damage over the whole fight (every phase). Someone near who dealt none still gets the fragment and drops. */
  private bossSplit(e: Enemy) {
    const id = e.id ?? 0, done = this.splits.get(id);
    if (done) return done;
    const g = this.g, cx = e.x + e.w / 2, cy = e.y + e.h / 2, dmg = g.bossDmg.get(id) ?? new Map<string, number>();
    const near = (x: number, y: number) => Math.hypot(x + 6 - cx, y + 14 - cy) <= BOSS_REWARD_RANGE;
    const guests = [...this.peers.values()].filter((p) => p.present && p.last && p.last.realm === g.realm && near(p.last.x, p.last.y)).map((p) => p.sid);
    const hostIn = near(g.p.x, g.p.y);
    const keys = [...(hostIn ? [""] : []), ...guests];
    const total = keys.reduce((s, k) => s + (dmg.get(k) ?? 0), 0);
    const share = (k: string) => (total > 0 ? (dmg.get(k) ?? 0) / total : keys.length === 1 ? 1 : 0);
    const shares: Record<string, number> = {};
    for (const sid of guests) shares[sid] = share(sid);
    const split = { to: guests, shares, host: hostIn ? share("") : null };
    this.splits.set(id, split);
    if (this.splits.size > 50) this.splits.delete(this.splits.keys().next().value as number);
    return split;
  }

  /** Hits on the boss since the last message, so guests' health bars show them too. */
  private bossHitsSince(): Pick<StateMsg, "bh"> {
    const fresh = this.g.bossHits.filter((h) => h.id > this.sentHit);
    if (!fresh.length) return {};
    this.sentHit = fresh[fresh.length - 1]!.id;
    return { bh: fresh.slice(-40).map((h) => [Math.max(0, Math.min(1e6, h.dmg)), h.crit] as [number, boolean]) };
  }

  /** A monster fell on the host: tell everyone who gets a reward, so each takes their own, once. */
  private onDeath(e: Enemy) {
    if (!e.id) return;
    if (e.boss) {
      const sp = this.bossSplit(e);
      this.hitters.delete(e.id);
      if (sp.to.length) this.send({ k: "kill", v: PROTOCOL, from: this.sid, id: e.id, kind: e.kind, max: e.max, x: e.x, y: e.y, w: e.w, h: e.h, boss: e.boss, to: sp.to.slice(0, 8), shares: sp.shares, ...(e.ch ? { ch: e.ch } : {}) });
      return;
    }
    const who = this.hitters.get(e.id);
    this.hitters.delete(e.id);
    if (!who?.size) return;
    this.send({ k: "kill", v: PROTOCOL, from: this.sid, id: e.id, kind: e.kind, max: e.max, x: e.x, y: e.y, w: e.w, h: e.h, ...(e.boss ? { boss: e.boss } : {}), ...(e.el ? { el: e.el } : {}), to: [...who].slice(0, 8) });
  }

  /** A guest asks to change the world. The engine checks it (hostDig, hostPlace, hostChest*, hostSummon). */
  private onReq(m: ReqMsg) {
    if (!this.leading) return;
    const p = this.peers.get(m.from), g = this.g;
    if (!p?.present || !p.last) return;
    let mine = this.answered.get(m.from);
    if (!mine) { mine = new Map(); this.answered.set(m.from, mine); }
    const again = mine.get(m.rid);
    if (again) { this.send(again); return; } // asked twice: same answer, done once
    const who = { x: p.last.x, y: p.last.y, face: p.last.face, realm: p.last.realm };
    const item = m.item && (ITEMS as readonly string[]).includes(m.item) ? (m.item as Item) : null;
    let r: HostResult;
    if (m.op === "shrine") r = { ok: m.sl !== undefined && m.gen !== undefined && g.applyShrineFall(m.sl, m.gen) }; // shrines are the world's, wherever the host is
    else if (m.op === "bfall") r = { ok: !!m.key && m.gen !== undefined && g.applyBreachFall(m.key, m.gen) };
    else if (m.op === "sroom") { if (m.key && m.sl !== undefined) g.noteShrineRoom(m.key, m.sl); r = { ok: true }; }
    else if (m.op === "crate") { // a guest fell: their things go in a crate where they lay, if the host is in that realm
      const items = (m.items ?? []).filter(([it, n]) => (ITEMS as readonly string[]).includes(it) && n > 0).map(([it, n]) => [it as Item, n] as [Item, number]);
      r = { ok: who.realm === g.realm && m.x !== undefined && m.y !== undefined && g.makeCrate(m.x, m.y, p.last.name, items) };
    }
    else if (who.realm !== g.realm) r = { ok: false, why: "The host is in another realm." };
    else if ((m.op === "dig" || m.op === "place" || m.op === "wall" || m.op === "unwall") && !this.allow(m.from, "edits", EDITS_PER_S)) r = { ok: false, why: "Too fast." };
    else if (m.op === "wall" && m.x !== undefined && m.y !== undefined && item) r = g.hostWall(m.x, m.y, item, who);
    else if (m.op === "unwall" && m.x !== undefined && m.y !== undefined) r = g.hostUnwall(m.x, m.y, who);
    else if (m.op === "dig" && m.x !== undefined && m.y !== undefined && m.t !== undefined) r = g.hostDig(m.x, m.y, m.t, who);
    else if (m.op === "place" && m.x !== undefined && m.y !== undefined && item) r = g.hostPlace(m.x, m.y, item, who);
    else if (m.op === "open" && m.key) { const c = g.hostChest(m.key); r = c ? { ok: true, chest: JSON.parse(JSON.stringify(c)) } : { ok: false, why: "That chest is gone." }; }
    else if (m.op === "put" && m.key && item && m.n) r = g.hostChestPut(m.key, item, m.n, m.cell);
    else if (m.op === "take" && m.key && item && m.n) r = g.hostChestTake(m.key, item, m.n, m.cell);
    else if (m.op === "name" && m.key && m.name !== undefined) { const c = g.hostChest(m.key); if (c) { c.name = m.name.trim().slice(0, 24) || "Chest"; g.onChest?.(m.key, c); } r = { ok: !!c }; }
    else if (m.op === "summon" && m.boss) r = g.hostSummon(m.boss, who, m.at ?? null, m.ch ?? 0);
    else r = { ok: false, why: "Not understood." };
    const ack: AckMsg = {
      k: "ack", v: PROTOCOL, from: this.sid, to: m.from, rid: m.rid, ok: r.ok, ...(r.why ? { why: r.why } : {}), ...(r.drops ? { drops: r.drops.filter(([, n]) => n > 0) } : {}),
      ...(r.heart ? { heart: true } : {}), ...(r.chest ? { chest: cleanChest(r.chest) } : {}), ...(m.key ? { key: m.key } : {}),
    };
    mine.set(m.rid, ack);
    if (mine.size > 200) mine.delete(mine.keys().next().value as number);
    this.send(ack);
  }

  // ---------------------------------------------------------------- shared combat: guest side
  /** In the host's realm with the host online, monsters and world changes go through the host; elsewhere, not. */
  private shareSwitch() {
    const lead = this.leadSid ? this.peers.get(this.leadSid) : undefined;
    const should = this.connection === "open" && !!lead?.present && this.now() - lead.heard < HOST_AWAY_MS && !!lead.last && lead.last.realm === this.g.realm;
    const g = this.g;
    g.readOnly = !should;
    if (should === this.sharing) return;
    this.sharing = should;
    g.enemies = []; g.projs = g.projs.filter((p) => p.friendly); g.hazards = []; g.asked.clear();
    g.guest = should; // no monsters of its own: it sees the host's
    g.net = should ? this.hooks() : null;
    g.onHit = should ? (e, dmg, kx, el, crit, extra) => { if (e.id) this.send({ k: "hit", v: PROTOCOL, from: this.sid, id: e.id, dmg: Math.max(0, Math.min(1e5, dmg)), kx, el, crit, n: ++this.hitNo, ...(extra?.po ? { po: Math.min(1e4, extra.po) } : {}), ...(extra?.heavy ? { hv: true } : {}), ...(extra?.parry ? { pr: true } : {}) }); } : null;
    if (!should && g.dialog?.kind === "chest") g.closeDialog();
  }

  /** Draw the host's monsters, shots and warnings. Kept objects are updated in place, so effects carry on. */
  private applyCombat(m: StateMsg) {
    if (this.g.pocket) return; // in a private place: the world's fight carries on without them
    const g = this.g, have = new Map(g.enemies.map((e) => [e.id, e]));
    g.enemies = (m.foes ?? []).map((f) => {
      const e = have.get(f.id) ?? ({ ground: false, cd: 0, dot: 0, lost: 6, look: 0, wdir: 1, wt: 0 } as unknown as Enemy);
      const hurt = Math.max(e.hurt ?? 0, f.hurt); // a hit this guest just made keeps its flash
      const { po, bk, ar, ...rest } = f;
      Object.assign(e, rest, { hurt });
      if (po !== undefined) { e.postMax = 1; e.post = po; } // posture, breaks and armour as the host sees them
      if (!f.el) delete e.el;
      if (!f.ch) delete e.ch;
      e.brk = bk ? 1 : 0; e.armMax = ar ? 1 : 0; e.arm = ar === 1 ? 1 : 0; e.armOpen = ar === 2 ? 1 : 0;
      return e;
    });
    const shots: Proj[] = (m.shots ?? []).map((s) => ({ ...s, dmg: 0, friendly: false, pierce: true, hit: new Set(), explode: 0, home: false, elemental: false, bomb: false } as Proj));
    g.projs = g.projs.filter((p) => p.friendly).concat(shots);
    g.hazards = (m.haz ?? []).map((h) => ({ ...h, hit: false }));
    // the host's cinematic plays here too, in step with it
    if (m.cine) g.cine = { ...m.cine }; else if (g.cine && g.cine.kind !== "awaken") g.cine = null; // a guest's own awakening plays on
  }

  /** A monster this guest fought has fallen: its own drops, experience, quest progress and boss credit, once. */
  private onKill(m: MessageOf<"kill">) {
    if (this.leading || !this.fromHost(m.from) || !m.to.includes(this.sid) || this.rewarded.has(m.id)) return;
    this.rewarded.add(m.id);
    if (this.rewarded.size > 2000) this.rewarded.delete(this.rewarded.values().next().value as number);
    const e = { kind: m.kind, max: m.max, x: m.x, y: m.y, w: m.w, h: m.h, ...(m.boss ? { boss: m.boss } : {}), ...(m.el ? { el: m.el } : {}), ...(m.ch ? { ch: m.ch } : {}) };
    if (m.boss) this.g.reward(e, m.shares?.[this.sid] ?? 0); else this.g.reward(e);
  }

  /** Ask the host for a world change; repeated until it answers. */
  private ask(body: Omit<ReqMsg, "k" | "v" | "from" | "rid">, done: (a: AckMsg) => void) {
    const msg: ReqMsg = { k: "req", v: PROTOCOL, from: this.sid, rid: ++this.rid, ...body };
    this.asks.set(msg.rid, { msg, sent: this.now(), done });
    this.send(msg);
  }

  /** What a guest's game calls instead of changing the world itself. Items move only when the host says yes. */
  private hooks(): NetHooks {
    const g = this.g, no = (a: AckMsg) => { if (a.why) g.say(a.why); };
    const setChest = (a: AckMsg) => { if (a.key && a.chest) g.chests[a.key] = chestFrom(a.chest, 0); };
    return {
      dig: (x, y, t) => this.ask({ op: "dig", x, y, t }, (a) => {
        g.asked.delete(`${x},${y}`);
        if (!a.ok) return no(a);
        if (a.heart) g.gainHeart(x * 16 + 8, y * 16 + 8);
        for (const [it, n] of a.drops ?? []) if ((ITEMS as readonly string[]).includes(it)) g.drops.push({ x: x * 16 + 4, y: y * 16 + 4, vy: -60, item: it as Item, n });
      }),
      place: (x, y, item) => this.ask({ op: "place", x, y, item }, (a) => { g.asked.delete(`${x},${y}`); if (a.ok) g.placed(x, y, item); else no(a); }),
      // a wall's block leaves the hammer at once; it comes back if the host says no
      wall: (x, y, item) => this.ask({ op: "wall", x, y, item }, (a) => { g.asked.delete(`w${x},${y}`); if (!a.ok) { g.refundWall(item); no(a); } }),
      unwall: (x, y) => this.ask({ op: "unwall", x, y }, (a) => { g.asked.delete(`w${x},${y}`); if (!a.ok) return no(a); for (const [it, n] of a.drops ?? []) if ((ITEMS as readonly string[]).includes(it)) g.drops.push({ x: x * 16 + 4, y: y * 16 + 4, vy: -60, item: it as Item, n }); }),
      chestOpen: (key) => this.ask({ op: "open", key }, (a) => { if (!a.ok) return no(a); setChest(a); g.showChest(key); }),
      chestPut: (key, item, n, cell) => this.ask({ op: "put", key, item, n, ...(cell !== undefined ? { cell } : {}) }, (a) => { setChest(a); if (!a.ok) { g.give(item, n); no(a); } }),
      chestTake: (key, item, n, cell) => this.ask({ op: "take", key, item, n, ...(cell !== undefined ? { cell } : {}) }, (a) => { setChest(a); if (a.ok) g.give(item, n); else no(a); }),
      chestName: (key, name) => this.ask({ op: "name", key, name }, () => undefined),
      shrine: (sl, gen) => this.ask({ op: "shrine", sl, gen }, () => undefined), // the fall comes back with the host's shrines
      shrineRoom: (key, sl) => this.ask({ op: "sroom", key, sl }, () => undefined),
      breachFall: (key, gen) => this.ask({ op: "bfall", key, gen }, () => undefined),
      // the host keeps the crate; if it cannot (another realm), the things fall on the ground here instead of being lost
      crate: (x, y, items) => this.ask({ op: "crate", x, y, items }, (a) => { if (!a.ok) for (const [item, n] of items) g.drops.push({ x: x * 16 + 8, y: y * 16, vy: -120, item, n, wait: 1 }); }),
      summon: (boss, item, at, ch) => this.ask({ op: "summon", boss, at, ...(ch ? { ch } : {}) }, (a) => {
        if (!a.ok) return no(a);
        if (item && g.inv[item] > 0) g.inv[item]--;
        g.npcs = g.npcs.filter((n) => n.def.act?.boss !== boss);
      }),
    };
  }

  // ---------------------------------------------------------------- blocks: host side
  private recordTile(realm: Realm, x: number, y: number, t: number) {
    const seq = ++this.tileSeq;
    this.keep({ seq, realm, x, y, t });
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
    if (this.leading) this.g.shareAllExplored(); // a new player gets the whole team map, a little at a time
    if (!this.leading) return;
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
    if (this.leading || m.to !== this.sid || !this.fromHost(m.from)) return;
    if (m.resync && m.seq > this.tileSeq && !this.resyncing) { this.resyncing = true; this.emit({ kind: "resync", seq: m.seq }); }
  }

  private onTiles(m: MessageOf<"tiles">) {
    if (this.role === "host") { this.takeHandover(m); return; }
    if (this.leading || !this.fromHost(m.from) || this.resyncing) return;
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
      this.keep({ seq, realm: m.realm, x: m.list[i]!, y: m.list[i + 1]!, t: m.list[i + 2]! });
    }
  }
  private keep(e: { seq: number; realm: Realm; x: number; y: number; t: number }) {
    this.log.push(e);
    const max = this.o.tileLogMax ?? TILE_LOG_MAX;
    if (this.log.length > max) this.log.splice(0, this.log.length - max);
  }

  /** Owner, just back: block changes a stand-in made while it was away, continuing its own numbering. Taken only
   *  from a member who is here, only right after hosting starts, and only when they follow on from this world. */
  private takeHandover(m: MessageOf<"tiles">) {
    const p = this.peers.get(m.from);
    if (!p?.present || this.now() - this.hostStart > (this.o.handoverMs ?? 60000)) return;
    if (m.first > this.tileSeq + 1) return;
    this.flushTiles();
    for (let i = 0, seq = m.first; i < m.list.length; i += 3, seq++) {
      if (seq <= this.tileSeq) continue;
      const e = { seq, realm: m.realm, x: m.list[i]!, y: m.list[i + 1]!, t: m.list[i + 2]! };
      this.g.applyTile(e.realm, e.x, e.y, e.t);
      this.tileSeq = seq; this.keep(e);
    }
  }
}

/** A chest for the wire: known items only, whole positive counts. */
function cleanChest(c: Chest) {
  return { name: c.name.slice(0, 24), cells: c.cells.slice(0, 100).map((q) => (q && (ITEMS as readonly string[]).includes(q.id) && q.n > 0 ? { id: q.id, n: Math.min(100, Math.floor(q.n)) } : null)) };
}
