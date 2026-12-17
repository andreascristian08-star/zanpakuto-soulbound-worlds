// Supabase Realtime as a transport: one private channel per world ("mp:<world id>"). The database policies on
// realtime.messages let only members of that world subscribe or send, so a join code alone is not enough.
// Broadcast carries the messages; Presence tracks who is connected. supabase-js rejoins the channel by itself
// after a network drop, and each rejoin re-announces us.
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { Message, PresenceMeta } from "./protocol";
import type { Transport, TransportStatus } from "./transport";

export class SupabaseTransport implements Transport {
  onMessage: (raw: unknown) => void = () => undefined;
  onPresence: (list: unknown[]) => void = () => undefined;
  onStatus: (s: TransportStatus) => void = () => undefined;
  private ch: RealtimeChannel | null = null;
  private open = false;
  private closing = false;
  private meta: PresenceMeta | null = null;
  private online = () => { if (!this.open && !this.closing) this.reopen(); };
  private offline = () => { if (this.open) { this.open = false; this.onStatus("reconnecting"); } };

  constructor(private client: SupabaseClient, private worldId: string) {}

  connect(meta: PresenceMeta) {
    this.meta = meta;
    this.onStatus("connecting");
    if (typeof window !== "undefined") { window.addEventListener("online", this.online); window.addEventListener("offline", this.offline); }
    void this.join();
  }

  private async join() {
    const meta = this.meta;
    if (!meta || this.closing) return;
    await this.client.realtime.setAuth(); // private channels check the signed-in player's token
    const ch = this.client.channel(`mp:${this.worldId}`, {
      config: { private: true, broadcast: { self: false, ack: false }, presence: { key: meta.sid } },
    });
    this.ch = ch;
    ch.on("broadcast", { event: "m" }, ({ payload }) => this.onMessage(payload));
    ch.on("presence", { event: "sync" }, () => this.onPresence(Object.values(ch.presenceState()).flat()));
    ch.subscribe((status) => {
      if (this.closing) return;
      if (status === "SUBSCRIBED") {
        void ch.track(meta).then(() => { this.open = true; this.onStatus("open"); });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        this.open = false; this.onStatus("reconnecting");
      }
    });
  }

  /** Start over with a fresh channel (used when the browser says it is back online). */
  private reopen() {
    const old = this.ch; this.ch = null;
    if (old) void this.client.removeChannel(old);
    void this.join();
  }

  send(msg: Message) {
    if (!this.open || !this.ch) return;
    void this.ch.send({ type: "broadcast", event: "m", payload: msg });
  }

  async close() {
    this.closing = true; this.open = false;
    if (typeof window !== "undefined") { window.removeEventListener("online", this.online); window.removeEventListener("offline", this.offline); }
    const ch = this.ch; this.ch = null;
    if (ch) { try { await ch.untrack(); } catch { /* already gone */ } await this.client.removeChannel(ch); }
    this.onStatus("closed");
  }
}
