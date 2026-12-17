// A transport moves messages between the players of one world. The game only talks to this interface, so
// the Supabase Realtime transport used today can later be swapped for a dedicated room server without
// touching the session or the engine. MemoryHub is a transport in one process, used by the tests to run
// two (or more) real game clients side by side with simulated latency, loss, duplicates and disconnects.
import type { Message, PresenceMeta } from "./protocol";

export type TransportStatus = "connecting" | "open" | "reconnecting" | "closed";

export interface Transport {
  /** Join the world's channel and announce ourselves. */
  connect(meta: PresenceMeta): void;
  /** Send to everyone else in the world. Fire and forget. */
  send(msg: Message): void;
  close(): Promise<void>;
  /** Raw incoming messages: the session parses and validates them. */
  onMessage: (raw: unknown) => void;
  /** The full list of who is connected, every time it changes. Raw: the session validates it. */
  onPresence: (list: unknown[]) => void;
  onStatus: (s: TransportStatus) => void;
}

interface Pending { at: number; to: MemoryTransport; raw: unknown }

/** All the players of a test world, with a clock the test controls. */
export class MemoryHub {
  now = 0;
  /** One-way delay of every message, in ms. */
  latency = 40;
  /** Extra random delay up to this many ms. */
  jitter = 0;
  /** Chance that a message is lost, and that one is delivered twice. */
  loss = 0;
  dup = 0;
  private peers = new Set<MemoryTransport>();
  private queue: Pending[] = [];
  private rand: () => number;
  constructor(seed = 1) { let a = seed >>> 0; this.rand = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

  transport() { return new MemoryTransport(this); }
  /** Advance the clock and deliver everything that has arrived by then, oldest first. */
  advance(ms: number) {
    this.now += ms;
    this.queue.sort((a, b) => a.at - b.at);
    while (this.queue.length && this.queue[0]!.at <= this.now) {
      const p = this.queue.shift()!;
      if (p.to.live) p.to.onMessage(JSON.parse(JSON.stringify(p.raw)));
    }
  }
  /** @internal */ join(t: MemoryTransport) { this.peers.add(t); this.presence(); }
  /** @internal */ leave(t: MemoryTransport) { this.peers.delete(t); this.presence(); }
  /** @internal */ post(from: MemoryTransport, raw: unknown) {
    for (const to of this.peers) {
      if (to === from || this.rand() < this.loss) continue;
      const at = this.now + this.latency + this.rand() * this.jitter;
      this.queue.push({ at, to, raw });
      if (this.rand() < this.dup) this.queue.push({ at: at + 5, to, raw });
    }
  }
  private presence() { const list = [...this.peers].map((p) => p.meta); for (const p of this.peers) p.onPresence(list); }
}

export class MemoryTransport implements Transport {
  onMessage: (raw: unknown) => void = () => undefined;
  onPresence: (list: unknown[]) => void = () => undefined;
  onStatus: (s: TransportStatus) => void = () => undefined;
  meta: PresenceMeta | null = null;
  live = false;
  constructor(private hub: MemoryHub) {}
  connect(meta: PresenceMeta) { this.meta = meta; this.live = true; this.onStatus("open"); this.hub.join(this); }
  send(msg: Message) { if (this.live) this.hub.post(this, msg); }
  async close() { this.drop(); this.onStatus("closed"); }
  /** Simulate the network going away: nothing in or out, and the others see this player leave. */
  drop() { if (!this.live) return; this.live = false; this.hub.leave(this); this.onStatus("reconnecting"); }
  /** Simulate the network coming back. */
  restore() { if (this.live || !this.meta) return; this.live = true; this.hub.join(this); this.onStatus("open"); }
}
