// Multiplayer screens and wiring: the Host / Join / My Worlds menu, the hook that connects a running game to
// its shared world (hosting rights, autosave, reconnects, host-away handling), and the in-game overlays
// (connection pill, player list, join code, notices). Single-player never reaches any of this.
import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Game, SaveData } from "./engine";
import { ZANPAKUTO, ELEMENT_COLOR } from "./zanpakuto";
import { MpSession, type SessionEvent, type SessionStatus } from "./net/session";
import { SupabaseTransport } from "./net/supabaseTransport";
import { charOf, worldOf, type CharSave, type WorldDoc } from "./net/saves";
import * as api from "./net/api";

const BTN = "rounded-sm border-2 border-white/30 bg-black/60 px-3 py-1 text-sm hover:border-primary disabled:opacity-40";
const PRIMARY = "rounded-sm border-2 border-primary bg-primary px-4 py-1.5 text-primary-foreground hover:brightness-110 disabled:opacity-50";
const FIELD = "w-full rounded-sm border-2 border-border bg-black/40 px-2 py-1 text-foreground outline-none focus:border-primary";
const NAME_KEY = "sr-mp-name";

/** Everything the game screen needs to play in a shared world. */
export interface MpPlan {
  role: "host" | "guest";
  displayName: string;
  /** null: the host is creating this world as they enter it. */
  worldId: string | null;
  worldName: string; code: string; maxPlayers: number; ownerId: string;
  version: number;
  /** The world as saved; null when the host is creating it from the game they are entering. */
  doc: WorldDoc | null;
  /** This player's character in the world; null the first time they enter it. */
  char: CharSave | null; charVersion: number;
}

export const savedName = () => { try { return localStorage.getItem(NAME_KEY) ?? ""; } catch { return ""; } };
const rememberName = (n: string) => { try { localStorage.setItem(NAME_KEY, n); } catch { /* private mode */ } };
const cleanName = (n: string) => n.replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, 20);
const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } };

// ------------------------------------------------------------------------------------------------ menu

export type MenuAction =
  | { kind: "host-new"; plan: MpPlan }
  | { kind: "host-solo"; plan: MpPlan; soloId: string }
  | { kind: "enter"; plan: MpPlan };

export function MultiplayerMenu({ userId, soloWorlds, onAction, onBack }: {
  userId: string; soloWorlds: { id: string; wielder: string; day: number }[]; onAction: (a: MenuAction) => void; onBack: () => void;
}) {
  const [tab, setTab] = useState<"host" | "join" | "mine">("mine");
  const [name, setName] = useState(savedName());
  const [worldName, setWorldName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [source, setSource] = useState("new");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [worlds, setWorlds] = useState<api.WorldRow[] | null>(null);
  const [copied, setCopied] = useState("");

  const refresh = async () => { try { setWorlds(await api.listMyWorlds()); } catch (e) { setError((e as Error).message); setWorlds([]); } };
  useEffect(() => { void refresh(); }, []);

  const who = cleanName(name);
  const needName = () => { if (!who) { setError("Choose a player name first: it is shown above your character."); return true; } rememberName(who); return false; };

  const enter = async (w: api.WorldRow) => {
    if (needName()) return;
    setBusy(w.id); setError("");
    try {
      const loaded = await api.loadWorld(w.id);
      const mine = await api.loadCharacter(w.id, userId);
      const plan: MpPlan = {
        role: loaded.ownerId === userId ? "host" : "guest", displayName: who, worldId: loaded.id, worldName: loaded.name, code: loaded.code, maxPlayers: loaded.maxPlayers,
        ownerId: loaded.ownerId, version: loaded.version, doc: loaded.doc, char: mine?.char ?? null, charVersion: mine?.version ?? 0,
      };
      onAction({ kind: "enter", plan });
    } catch (e) { setError((e as Error).message); }
    setBusy("");
  };
  const join = async () => {
    if (needName()) return;
    if (!/^[A-Za-z0-9]{6}$/.test(code.trim())) { setError("A join code is 6 letters and numbers."); return; }
    setBusy("join"); setError("");
    try {
      const id = await api.joinWorld(code, who);
      const w = (await api.listMyWorlds()).find((q) => q.id === id);
      if (!w) throw new Error("Joined, but the world could not be opened. Try My Worlds.");
      await enter(w);
    } catch (e) { setError((e as Error).message); }
    setBusy("");
  };
  const host = () => {
    if (needName()) return;
    const n = worldName.trim().slice(0, 40) || `${who}'s world`;
    const plan: MpPlan = { role: "host", displayName: who, worldId: null, worldName: n, code: "", maxPlayers, ownerId: userId, version: 0, doc: null, char: null, charVersion: 0 };
    if (source === "new") onAction({ kind: "host-new", plan });
    else onAction({ kind: "host-solo", plan, soloId: source });
  };
  const settings = async (w: api.WorldRow, max: number, newCode: boolean) => {
    setBusy(w.id); setError("");
    try { await api.updateSettings(w.id, max, newCode); await refresh(); } catch (e) { setError((e as Error).message); }
    setBusy("");
  };
  const forget = async (w: api.WorldRow, owner: boolean) => {
    if (!window.confirm(owner ? `Delete "${w.name}" for everyone? This cannot be undone.` : `Leave "${w.name}"? Your character there will be removed.`)) return;
    setBusy(w.id);
    try { await api.leaveWorld(w.id); await refresh(); } catch (e) { setError((e as Error).message); }
    setBusy("");
  };

  return (
    <div className="mt-8 rounded-sm border-2 border-border bg-card p-4 text-left font-pixel" data-testid="mp-menu">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl">Play with friends</h2>
        <button onClick={onBack} className="text-sm text-muted-foreground underline hover:text-foreground">Back</button>
      </div>
      <label className="mb-3 block text-sm text-muted-foreground">Your player name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="Shown above your character" className={`${FIELD} mt-1`} aria-label="Player name" />
      </label>
      <div className="mb-3 flex gap-1" role="tablist">
        {([["mine", "My Worlds"], ["host", "Host World"], ["join", "Join World"]] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setError(""); }}
            className={`rounded-sm border-2 px-3 py-1 text-sm ${tab === id ? "border-primary text-foreground" : "border-border text-muted-foreground"}`}>{label}</button>
        ))}
      </div>

      {tab === "host" && (
        <div className="space-y-3">
          <label className="block text-sm text-muted-foreground">World name
            <input value={worldName} onChange={(e) => setWorldName(e.target.value)} maxLength={40} placeholder={`${who || "Your"}'s world`} className={`${FIELD} mt-1`} />
          </label>
          <label className="block text-sm text-muted-foreground">Start from
            <select value={source} onChange={(e) => setSource(e.target.value)} className={`${FIELD} mt-1`}>
              <option value="new">A brand-new world (roll a zanpakuto)</option>
              {soloWorlds.map((w, i) => <option key={w.id} value={w.id}>A copy of my World {soloWorlds.length - i}, day {w.day}</option>)}
            </select>
          </label>
          {source !== "new" && <p className="text-xs text-muted-foreground">Your single-player world stays as it is: friends join a copy of it.</p>}
          <label className="block text-sm text-muted-foreground">Players
            <select value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))} className={`${FIELD} mt-1`}>
              {[2, 3, 4].map((n) => <option key={n} value={n}>Up to {n}</option>)}
            </select>
          </label>
          <button onClick={host} className={PRIMARY}>Host world</button>
          <p className="text-xs text-muted-foreground">You get a 6-letter join code to give to friends. The world runs while you are in it.</p>
        </div>
      )}

      {tab === "join" && (
        <div className="space-y-3">
          <label className="block text-sm text-muted-foreground">Join code
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === "Enter") void join(); }} maxLength={6} placeholder="ABC234" className={`${FIELD} mt-1 font-mono text-xl tracking-[0.4em]`} aria-label="Join code" />
          </label>
          <button onClick={() => void join()} disabled={busy === "join"} className={PRIMARY}>{busy === "join" ? "Joining…" : "Join world"}</button>
          <p className="text-xs text-muted-foreground">The first time you join, you roll your own zanpakuto and shape your own character. They are saved in that world.</p>
        </div>
      )}

      {tab === "mine" && (
        <div>
          {worlds === null && <p className="text-sm text-muted-foreground">Loading…</p>}
          {worlds?.length === 0 && <p className="text-sm text-muted-foreground">No shared worlds yet. Host one, or join a friend's with their code.</p>}
          <ul className="space-y-2">
            {worlds?.map((w) => {
              const owner = w.owner_id === userId, wz = ZANPAKUTO.find((q) => q.wielder === w.wielder);
              const live = !!w.host_seen && Date.now() - new Date(w.host_seen).getTime() < 30000;
              return (
                <li key={w.id} className="rounded-sm border border-border p-2">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-base" style={{ color: wz ? ELEMENT_COLOR[wz.element] : undefined }}>{w.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {owner ? "You host" : "Guest"} · Day {w.day} · {w.mp_members.length}/{w.max_players} players · <span className={live ? "text-[#7dffa0]" : ""}>{live ? "● host online" : "host offline"}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{w.mp_members.map((m) => (m.role === "host" ? `★ ${m.display_name}` : m.display_name)).join(", ")}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1">
                      <button onClick={() => void enter(w)} disabled={busy === w.id} className="rounded-sm border-2 border-primary px-3 py-1 text-sm hover:bg-primary hover:text-primary-foreground">{busy === w.id ? "Loading…" : owner ? "Host" : "Join"}</button>
                      <button onClick={() => void forget(w, owner)} aria-label={owner ? `Delete ${w.name}` : `Leave ${w.name}`} className="rounded-sm border-2 border-border px-2 py-1 text-sm text-muted-foreground hover:text-foreground">✕</button>
                    </div>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Code</span>
                    <span className="font-mono text-sm tracking-widest">{w.join_code}</span>
                    <button onClick={() => void copy(w.join_code).then((ok) => setCopied(ok ? w.id : ""))} className="underline">{copied === w.id ? "Copied" : "Copy"}</button>
                    {owner && (
                      <>
                        <select value={w.max_players} onChange={(e) => void settings(w, Number(e.target.value), false)} aria-label="Most players" className="rounded-sm border border-border bg-black/40 px-1">
                          {[2, 3, 4].map((n) => <option key={n} value={n}>Up to {n}</option>)}
                        </select>
                        <button onClick={() => { if (window.confirm("Make a new join code? The old one stops working.")) void settings(w, w.max_players, true); }} className="underline">New code</button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ the running game

export interface Toast { id: number; text: string }
export type HostNotice = null | "away" | "left";

/** Pick the save to build the Game from. */
export function mpStartSave(plan: MpPlan, freshChar: () => CharSave, merge: (w: SaveData, c: CharSave) => SaveData): SaveData | undefined {
  if (!plan.doc) return undefined;
  // the host's world save already holds the host's own character, if their separate save is missing
  if (!plan.char && plan.role === "host") return plan.doc.save;
  return merge(plan.doc.save, plan.char ?? freshChar());
}

/**
 * Connects `game` to its shared world: claims hosting (host), opens the realtime channel, autosaves, and turns
 * session events into notices. `netRef` is what the game loop calls. If the game is replaced (React may set a
 * screen up twice), the connection moves to the new game; the session id stays the same for the whole screen,
 * so the host's claim on its own world is never refused by itself.
 */
export function useMultiplayer(opts: {
  plan: MpPlan | undefined; userId: string | null; game: Game | null; netRef: MutableRefObject<MpSession | null>;
  setSaveMsg: (s: string) => void; onReload: (plan: MpPlan) => void; onQuit: () => void;
}) {
  const { plan, userId, game, netRef } = opts;
  const gameRef = useRef<Game | null>(game); gameRef.current = game;
  const [status, setStatus] = useState<SessionStatus | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [hostNotice, setHostNotice] = useState<HostNotice>(null);
  const [fatal, setFatal] = useState<{ text: string; takeOver?: boolean } | null>(null);
  const [code, setCode] = useState(plan?.code ?? "");
  const [ready, setReady] = useState(false);
  const st = useRef({ worldId: plan?.worldId ?? null, version: plan?.version ?? 0, charVersion: plan?.charVersion ?? 0, saving: false, stale: false, hosting: false, sid: crypto.randomUUID(),
    /** The stand-in save function is not on the server yet: stop trying. */
    noStandinSave: false,
    /** The create-world call, shared so a re-run of the effect can never create the world twice. */
    creating: null as Promise<{ worldId: string; code: string }> | null,
    /** Counts set-ups of the connection, so a closing one can tell whether a newer one replaced it. */
    run: 0 });
  const cb = useRef(opts); cb.current = opts;
  const [attempt, setAttempt] = useState(0);
  const force = useRef(false);

  const toast = (text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((q) => q.id !== id)), 4500);
  };

  /** Save what this player owns: the world too when hosting. Resolves to the saved tileSeq (host) or null. */
  const save = async (): Promise<number | null> => {
    const g = gameRef.current, s = st.current;
    if (!g || !s.worldId || s.saving || s.stale || !plan) return null;
    s.saving = true;
    let seq: number | null = null;
    try {
      if (plan.role === "host" && s.hosting) {
        const tileSeq = netRef.current?.seqOfTiles ?? plan.doc?.tileSeq ?? 0;
        s.version = await api.saveWorld(s.worldId, s.sid, s.version, worldOf(g, tileSeq), g.day);
        seq = tileSeq;
      } else if (plan.role === "guest" && netRef.current?.status().standIn && !s.noStandinSave) {
        // standing in for the away owner: keep the world as it is now
        const tileSeq = netRef.current.seqOfTiles;
        try { await api.standinSaveWorld(s.worldId, worldOf(g, tileSeq), g.day); seq = tileSeq; }
        catch (e) {
          const f = e as { missing?: boolean; hostBack?: boolean; stale?: boolean };
          if (f.missing) { s.noStandinSave = true; toast("World changes made now are kept while you stay, and handed to the host when they return (the server update for saving them is not applied yet)."); }
          else if (!f.hostBack && !f.stale) throw e;
        }
      }
      s.charVersion = await api.saveCharacter(s.worldId, s.charVersion, charOf(g));
      cb.current.setSaveMsg(`Saved ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`);
    } catch (e) {
      if ((e as { stale?: boolean }).stale) { s.stale = true; cb.current.setSaveMsg("Stopped saving: this world or character was saved from somewhere newer."); }
      else cb.current.setSaveMsg("Could not save — will retry");
    }
    s.saving = false;
    return seq;
  };
  const saveRef = useRef(save); saveRef.current = save;

  useEffect(() => {
    if (!plan || !userId || !game) return;
    let dead = false, net: MpSession | null = null;
    const timers: ReturnType<typeof setInterval>[] = [];
    const s = st.current, g = game, run = ++s.run;
    (async () => {
      try {
        if (plan.role === "host" && !s.worldId) {
          s.creating ??= api.createWorld({ name: plan.worldName, wielder: g.z.wielder, doc: worldOf(g, 0), day: g.day, displayName: plan.displayName, maxPlayers: plan.maxPlayers });
          const made = await s.creating;
          if (!s.worldId) { s.worldId = made.worldId; s.version = 1; setCode(made.code); }
        }
        if (dead || !s.worldId) return;
        if (plan.role === "host") { s.version = await api.claimHost(s.worldId, s.sid, force.current); s.hosting = true; }
      } catch (e) {
        if (!dead) setFatal({ text: (e as Error).message, takeOver: (e as { code?: string }).code === "55006" });
        return;
      }
      if (dead) return;
      net = new MpSession({
        role: plan.role, sid: s.sid, uid: userId, name: plan.displayName, ownerUid: plan.ownerId, maxPlayers: plan.maxPlayers,
        transport: new SupabaseTransport(supabase as unknown as SupabaseClient, s.worldId), game: g, tileSeq: plan.doc?.tileSeq ?? 0,
        saveWorld: () => saveRef.current(),
      });
      net.on((e) => onEvent(e));
      net.start();
      netRef.current = net;
      setReady(true);
      if (s.charVersion === 0) void saveRef.current(); // a first visit: create this player's character right away
      timers.push(setInterval(() => net && setStatus(net.status()), 250));
      timers.push(setInterval(() => void saveRef.current(), plan.role === "host" ? 30000 : 20000));
      if (plan.role === "host") timers.push(setInterval(() => {
        const id = s.worldId;
        if (!id) return;
        void api.heartbeat(id, s.sid).then(async (ok) => {
          if (ok || dead) return;
          // lost the claim: take it back unless another tab really holds it now
          try { await api.claimHost(id, s.sid); s.hosting = true; }
          catch { if (!dead) { s.hosting = false; setFatal({ text: "This world is now being hosted from another tab or window, so this one stopped." }); void net?.stop(); } }
        });
      }, 8000));
    })();

    const onEvent = (e: SessionEvent) => {
      switch (e.kind) {
        case "joined": toast(`${e.name} joined the world`); if (plan.role === "host") setTimeout(() => void saveRef.current(), 1500); break;
        case "left": toast(`${e.name} left the world`); break;
        case "host-away": setHostNotice("away"); void saveRef.current(); break;
        case "host-left": setHostNotice("left"); void saveRef.current(); break;
        case "host-back": setHostNotice(null); toast("The host is back"); break;
        case "lead": setHostNotice(null); toast("The host left — you are keeping the world running until they return"); void saveRef.current(); break;
        case "lead-end": void saveRef.current(); toast("The host is back and runs the world again"); break;
        case "stand-in": setHostNotice(null); toast(`${e.name} is keeping the world running`); break;
        case "full": setFatal({ text: "This world is full right now. Try again when someone leaves." }); break;
        case "resync": void saveRef.current().then(() => reload()); break;
        case "connection": if (e.status === "reconnecting") toast("Connection lost — reconnecting…"); else if (e.status === "open" && netRef.current) toast("Reconnected"); break;
      }
    };
    const reload = async () => {
      if (!s.worldId) return;
      try {
        const w = await api.loadWorld(s.worldId), c = await api.loadCharacter(s.worldId, userId);
        cb.current.onReload({ ...plan, doc: w.doc, version: w.version, char: c?.char ?? null, charVersion: c?.version ?? 0 });
      } catch (e) { setFatal({ text: (e as Error).message }); }
    };
    const bye = () => { void netRef.current?.stop(); };
    window.addEventListener("pagehide", bye);
    return () => {
      dead = true;
      window.removeEventListener("pagehide", bye);
      for (const t of timers) clearInterval(t);
      const n = net ?? netRef.current;
      if (netRef.current === n) netRef.current = null;
      if (n) void n.stop();
      // give up hosting, unless this was only a re-setup (a newer run starts at once and keeps the claim)
      if (plan.role === "host") setTimeout(() => {
        if (s.run !== run || !s.worldId || !s.hosting) return;
        s.hosting = false; void api.releaseHost(s.worldId, s.sid);
      }, 600);
    };
    // a fresh connection per plan and game (and per "host here instead" retry)
  }, [plan, userId, game, attempt]);

  const leaving = useRef(false);
  const leave = async () => {
    if (leaving.current) return;
    leaving.current = true;
    // save and say goodbye, but never keep the player waiting on a dead connection
    await within(saveRef.current(), 6000);
    const n = netRef.current; netRef.current = null;
    if (n) await within(n.stop(), 1500);
    const s = st.current;
    if (plan?.role === "host" && s.worldId && s.hosting) { s.hosting = false; await within(api.releaseHost(s.worldId, s.sid), 2000); }
    cb.current.onQuit();
  };
  const takeOver = () => { force.current = true; setFatal(null); setAttempt((a) => a + 1); };
  const newCode = async () => {
    const s = st.current;
    if (!s.worldId || plan?.role !== "host") return;
    try { setCode(await api.updateSettings(s.worldId, plan.maxPlayers, true)); toast("New join code made. The old one no longer works."); } catch (e) { toast((e as Error).message); }
  };

  return { status, toasts, hostNotice, setHostNotice, fatal, code, ready, save, leave, takeOver, newCode, toast };
}

/** Wait for `p`, but no longer than `ms`. */
const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p.catch(() => undefined), new Promise<undefined>((r) => setTimeout(r, ms))]);

// ------------------------------------------------------------------------------------------------ overlays

export function MpHud({ plan, mp, panel, setPanel }: {
  plan: MpPlan; mp: ReturnType<typeof useMultiplayer>; panel: boolean; setPanel: (v: boolean) => void;
}) {
  const s = mp.status;
  const [copied, setCopied] = useState(false);
  const online = s?.players.filter((p) => p.me || p.status !== "away").length ?? 1;
  const conn = !mp.ready ? "Connecting…" : s?.connection === "open" ? "Online" : s?.connection === "reconnecting" ? "Reconnecting…" : s?.connection === "closed" ? "Offline" : "Connecting…";
  const good = s?.connection === "open";
  const copyCode = () => void copy(mp.code).then((ok) => { setCopied(ok); setTimeout(() => setCopied(false), 1500); });
  return (
    <>
      {/* connection pill */}
      <button onClick={() => setPanel(!panel)} data-testid="mp-pill"
        className="absolute left-[34rem] top-3 flex items-center gap-2 rounded-sm border-2 border-white/25 bg-black/70 px-3 py-1 text-sm hover:border-primary max-[1180px]:left-3 max-[1180px]:top-[5.25rem]">
        <span className={good ? "text-[#7dffa0]" : "text-[#ff9a3a]"}>●</span>
        <span>{conn}</span>
        <span className="text-white/60">· {online}/{plan.maxPlayers} players</span>
        {plan.role === "guest" && good && <span className="text-white/60">· {Math.round(s?.ping ?? 0)} ms</span>}
        <span className="text-white/40">· P</span>
      </button>

      {/* notices */}
      <div className="pointer-events-none absolute bottom-[7.5rem] left-1/2 flex -translate-x-1/2 flex-col items-center gap-1" aria-live="polite">
        {mp.toasts.map((t) => <div key={t.id} className="rounded-sm border border-white/30 bg-black/80 px-3 py-1 text-sm">{t.text}</div>)}
      </div>

      {mp.hostNotice && !mp.fatal && (
        <div role="alertdialog" aria-label="Host disconnected" className="absolute left-1/2 top-24 w-[min(30rem,90vw)] -translate-x-1/2 rounded-sm border-2 border-[#ff9a3a] bg-black/90 p-4 text-center" data-testid="host-notice">
          <p className="font-display text-xl text-[#ff9a3a]">{mp.hostNotice === "left" ? "The host has left the world" : "The host has disconnected"}</p>
          <p className="mt-2 text-sm text-white/80">
            Your character has been saved. Play carries on: one of you keeps the world running until the host is back.
          </p>
          <div className="mt-3 flex justify-center gap-2">
            <button onClick={() => mp.setHostNotice(null)} className={BTN}>Keep playing</button>
            <button onClick={() => void mp.leave()} className={BTN}>Leave world</button>
          </div>
        </div>
      )}

      {mp.fatal && (
        <div role="alertdialog" className="absolute inset-0 flex items-center justify-center bg-black/70" data-testid="mp-fatal">
          <div className="w-[min(28rem,90vw)] rounded-sm border-2 border-white/30 bg-black/90 p-5 text-center">
            <p className="text-base">{mp.fatal.text}</p>
            <div className="mt-4 flex justify-center gap-2">
              {mp.fatal.takeOver && <button onClick={mp.takeOver} className={BTN}>Host here instead</button>}
              <button onClick={() => void mp.leave()} className={BTN}>Back to menu</button>
            </div>
          </div>
        </div>
      )}

      {panel && (
        <div className="absolute left-1/2 top-14 w-[min(30rem,92vw)] -translate-x-1/2 rounded-sm border-2 border-white/25 bg-black/90 p-4" data-testid="mp-panel">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-xl">{plan.worldName}</h2>
            <button onClick={() => setPanel(false)} aria-label="Close" className="text-white/60 hover:text-white">✕</button>
          </div>
          {mp.code && (
            <div className="mb-3 flex items-center gap-2 rounded-sm border border-white/20 bg-white/5 p-2">
              <span className="text-sm text-white/60">Join code</span>
              <span className="font-mono text-xl tracking-[0.3em]" data-testid="join-code">{mp.code}</span>
              <button onClick={copyCode} className={`${BTN} ml-auto`}>{copied ? "Copied" : "Copy join code"}</button>
            </div>
          )}
          <h3 className="mb-1 text-xs uppercase tracking-wide text-white/50">Connected players</h3>
          <ul className="space-y-1" data-testid="mp-players">
            {(s?.players ?? []).map((p) => (
              <li key={p.sid} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-sm border border-white/10 px-2 py-1 text-sm">
                <div className="min-w-0">
                  <span className={p.role === "host" ? "text-[#ffd23c]" : ""}>{p.role === "host" ? "★ " : ""}{p.name}{p.me ? " (you)" : ""}</span>
                  {p.lead && <span className="ml-1 text-xs text-[#7dffa0]">· running the world</span>}
                  <span className="ml-2 text-xs text-white/50">Lv {p.level} · {p.race || "—"}{p.realm && p.realm !== "living" ? ` · ${p.realm === "hueco" ? "Hueco Mundo" : "Soul Society"}` : ""}</span>
                </div>
                <span className={`text-xs ${p.status === "ok" ? "text-[#7dffa0]" : "text-[#ff9a3a]"}`}>
                  {p.status === "away" ? "reconnecting…" : p.status === "lag" ? "lagging" : p.role === "host" && !p.me ? "host" : `${Math.round(p.ping)} ms`}
                </span>
              </li>
            ))}
          </ul>
          {plan.role === "guest" && !s?.hostOnline && mp.ready && <p className="mt-2 text-xs text-[#ff9a3a]">The host is not connected right now.{s?.leadName ? ` ${s.standIn ? "You are" : `${s.leadName} is`} keeping the world running.` : ""}</p>}
          <p className="mt-3 text-xs text-white/50">
            In the host's realm you share everything: the same monsters and bosses (everyone who fights one gets their own reward), building and digging, and chests. In another realm you explore on your own and cannot change the world there.
          </p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {plan.role === "host" && <button onClick={() => { if (window.confirm("Make a new join code? The old one stops working.")) void mp.newCode(); }} className={BTN}>New join code</button>}
            <button onClick={() => void mp.leave()} className={BTN}>Leave world</button>
          </div>
        </div>
      )}
    </>
  );
}
