import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import type { Json } from "@/integrations/supabase/types";
import { CAT_RACE, Game, ITEM_DESC, ITEM_NAME, STATION_NAME, TOOLS, recipes, type AbilityId, type Item, type Recipe, type RecipeCat, type SaveData, type Slot, type Snapshot, type Station } from "./engine";
import { iconRects, iconUrl, type IconId } from "./icons";
import { HeartBar, ReiatsuBar, XpBar } from "./Vitals";
import { ACCESSORIES, HAIR_COLORS, HAIR_STYLES, OUTFITS, ROBES, SASHES, SKINS, defaultLook, randomLook, type Look } from "./look";
import { AnimatedSprite } from "./Sprite";
import { ELEMENT_COLOR, ELEMENT_EFFECT, ZANPAKUTO, bladeOf, type Zanpakuto } from "./zanpakuto";
import { condText, holds } from "./story";
import { RACES, RACE_BLURB, RACE_COLOR, RACE_NAME, buildCharacter, type Character, type Dice, type Race } from "./races";
import { peekDice, primaryOf, primaryOfSave, useDice } from "./roll";
import { CharacterPanel, ChestPanel, NewCharacterReveal } from "./CharacterUI";
import { Banner, DialogLayer, Journal, Tracker } from "./StoryUI";
import { HandStack, SlotGrid } from "./SlotUI";
import { WorldMap } from "./MapUI";
import { BossBar } from "./BossBar";
import { MpHud, MultiplayerMenu, mpStartSave, useMultiplayer, type MenuAction, type MpPlan } from "./MultiplayerUI";
import { charOf, mergeSave } from "./net/saves";
import type { MpSession } from "./net/session";

/** The action bar. Q and F use the power of the race whose weapon is in hand; R transforms; Ctrl dodges. */
const ABILITY_KEYS: { id: AbilityId | "q" | "f" | "form" | "dodge"; key: string; label: string }[] = [
  { id: "q", key: "Q", label: "Power" }, { id: "byakurai", key: "X", label: "Hakuden" }, { id: "shakkaho", key: "Z", label: "Kaen" },
  { id: "rikujo", key: "C", label: "Bind" }, { id: "shunpo", key: "⇧", label: "Shunsoku" }, { id: "kaido", key: "H", label: "Heal" },
  { id: "form", key: "R", label: "Transform" }, { id: "hollow", key: "V", label: "Mask" }, { id: "f", key: "F", label: "Final" }, { id: "dodge", key: "Ctrl", label: "Dodge" },
];
const Q_ABILITY: Record<Race, AbilityId> = { reaper: "wave", hollow: "cero", quincy: "regen" };
const F_ABILITY: Record<Race, AbilityId> = { reaper: "final", hollow: "lanza", quincy: "sstrike" };
const PASSIVES: { id: AbilityId; label: string }[] = [
  { id: "shikai", label: "Kaiho" }, { id: "pick2", label: "Digger's Gloves" }, { id: "armor", label: "Reinforced Kuroshozoku" }, { id: "haori", label: "Captain's Haori" },
  { id: "charm", label: "Soul Charm" }, { id: "edge1", label: "Tempered Edge I" }, { id: "edge2", label: "Tempered Edge II" }, { id: "edge3", label: "Tempered Edge III" },
  { id: "edge4", label: "Spirit King's Edge" }, { id: "royal", label: "Royal Guard Kuroshozoku" },
];
/** Crafting tabs: everyone's first, then each race's own. Only tabs this character has recipes in are shown. */
const TABS: { id: RecipeCat | "all"; label: string }[] = [
  { id: "all", label: "All" }, { id: "basics", label: "Basics" }, { id: "tools", label: "Tools" }, { id: "blocks", label: "Blocks" }, { id: "furniture", label: "Doors, chests & furniture" },
  { id: "weapons", label: "Weapons" }, { id: "gear", label: "Gear" },
  { id: "zanpakuto", label: "Reiken & Kaiho" }, { id: "kido", label: "Jushiki" }, { id: "reaper_gear", label: "Kuroshozoku & armour" }, { id: "bankai", label: "Shinkai" },
  { id: "hollow_arts", label: "Mukuro arts" }, { id: "claws", label: "Claws" }, { id: "masks", label: "Masks" }, { id: "hollow_gear", label: "Coraza & armour" }, { id: "res", label: "Evolution & Kaigen" },
  { id: "bows", label: "Bows & blades" }, { id: "arrows", label: "Arrows & seirei" }, { id: "quincy_gear", label: "Seiyumi arts & armour" }, { id: "voll", label: "Seikō & Sigil" },
  { id: "realms", label: "Realms & bosses" },
];
const TAB_STYLE: Record<Race, string> = { reaper: "border-[#e8e8ee] text-[#e8e8ee]", hollow: "border-[#ff5468] text-[#ff9aa6]", quincy: "border-[#5fd4ff] text-[#bfefff]" };

const slotName = (s: Slot) => (s === "sword" ? "Reiken" : s === "pick" ? "Soul Pick" : ITEM_NAME[s]);
const STATION_MARK: Record<Station, string> = { bench: "🛠", furnace: "🔥", shrine: "⛩", altar: "◈" };
const recipeIcon = (r: Recipe): IconId => (r.item ? r.item.item : r.cat === "zanpakuto" || r.cat === "bankai" ? "sword" : r.cat === "kido" || r.cat === "hollow_arts" || r.cat === "arrows" ? "scroll" : r.cat === "masks" ? "mask" : r.cat === "claws" ? "claws" : r.cat === "bows" || r.cat === "voll" ? "kojaku" : "robe");
const BTN = "rounded-md border border-white/20 bg-black/55 px-3 py-1 text-sm backdrop-blur-sm transition-colors hover:border-[#a45cff] hover:bg-[#a45cff]/15";
/** The panels: dark glass with a violet edge, each opening with a quick rise. */
// no backdrop blur: blurring the live game behind a big panel every frame made the game stutter
const GLASS = "rounded-xl border border-white/12 bg-[#08060f]/[0.92] shadow-[0_12px_32px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(164,92,255,0.35)] animate-[panelIn_0.16s_ease-out]";
/** A Shift press shorter than this is a dash (Shunpo and the like); held longer, Shift is for running. */
const SHIFT_TAP_MS = 200;
const SECTION = "rounded-lg border border-white/10 bg-white/[0.03] p-2";
const SECTION_TITLE = "mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/55";

const ItemIcon = memo(function ItemIcon({ slot, color, dim, size = 30 }: { slot: IconId; color: string; dim?: boolean; size?: number }) {
  const url = iconUrl(slot, color);
  if (url) return <img src={url} width={size} height={size} alt="" aria-hidden="true" draggable={false} className="shrink-0" style={{ imageRendering: "pixelated", opacity: dim ? 0.3 : 1 }} />;
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true" className="shrink-0" style={{ opacity: dim ? 0.3 : 1 }}>
      {iconRects(slot).map((q, i) => <rect key={i} x={q[0]} y={q[1]} width={q[2]} height={q[3]} fill={q[4] === "sword" ? color : q[4]} />)}
    </svg>
  );
});

/** One recipe in the crafting list. Redrawn only when something it shows changes (its signature), not every tick. */
const RecipeRow = memo(function RecipeRow({ r, st, have, col, label, buttons }: { r: Recipe; st: { ok: boolean; learned: boolean }; have: number[]; col: string; label: string; buttons: ReactNode; sig: string }) {
  return (
    <div data-testid={`recipe-${r.id}`} className={`rounded-lg border p-2 transition-colors ${st.ok ? "border-[#a45cff]/80 bg-[#a45cff]/[0.08] hover:bg-[#a45cff]/[0.14]" : "border-white/10 bg-white/[0.02]"} ${st.learned ? "opacity-50" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-base" style={{ color: r.ability ? col : undefined }}><ItemIcon slot={recipeIcon(r)} color={col} size={24} />{r.name}{!st.ok && !st.learned && <span className="text-[10px] uppercase tracking-wide text-[#ff6b7a]">unavailable</span>}</span>
        <span className="shrink-0 text-xs text-white/60">{st.learned ? (r.ability ? "Learned" : "Owned") : label}</span>
      </div>
      <div className="text-xs text-white/70">{r.desc}</div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {(Object.entries(r.cost) as [Item, number][]).map(([k, v], i) => (
          <span key={k} className={`flex items-center gap-1 ${(have[i] ?? 0) >= v ? "text-white" : "text-[#ff6b7a]"}`}>
            <ItemIcon slot={k} color={col} size={16} />{ITEM_NAME[k]} <b>{have[i] ?? 0}</b>/{v}
          </span>
        ))}
      </div>
      {buttons}
    </div>
  );
}, (a, b) => a.sig === b.sig && a.r === b.r);

interface Session { z: Zanpakuto; seed: number; save: SaveData | null; worldId: string | null; look: Look;
  /** Set when this is a shared (multiplayer) world. */
  mp?: MpPlan;
  /** Changes when a shared world is reloaded, so the game screen starts fresh. */
  nonce?: number;
  /** The character for a new world (race, hybrid, hidden powers). Saved worlds carry their own. */
  char?: Character;
  /** Just created: show what the dice gave, once. */
  fresh?: boolean }

function CharacterPreview({ look }: { look: Look }) {
  return (
    <div className="flex w-full justify-center rounded-sm border-2 border-border bg-[#2a2440] pb-1 pt-2" data-testid="character-preview">
      <AnimatedSprite look={look} scale={4} />
    </div>
  );
}
/** One group of the creator: a small heading over its choices, so every row lines up. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}
function Swatches({ label, options, value, onPick }: { label: string; options: string[]; value: string; onPick: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="flex flex-wrap gap-1">
        {options.map((o, i) => (
          <button key={o} type="button" onClick={() => onPick(o)} aria-label={`${label} colour ${i + 1}`} aria-pressed={value === o}
            className={`h-7 w-7 rounded-sm border-2 ${value === o ? "border-primary ring-1 ring-primary" : "border-border"}`} style={{ background: o }} />
        ))}
      </div>
    </Field>
  );
}
/** A row of equal choice buttons. */
const CHOICE = "flex-auto whitespace-nowrap rounded-sm border-2 px-2 py-1 text-xs";
const on = (yes: boolean) => (yes ? "border-primary text-foreground" : "border-border text-muted-foreground hover:border-primary/60");
function Customizer({ look, onChange }: { look: Look; onChange: (l: Look) => void }) {
  return (
    <div className="mt-5 border-t-2 border-border pt-4 text-left">
      <p className="mb-3 text-center text-muted-foreground">Shape your character</p>
      <div className="grid gap-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <div className="flex flex-col items-stretch gap-2 sm:sticky sm:top-2 sm:self-start">
          <CharacterPreview look={look} />
          <button type="button" onClick={() => onChange(randomLook())} className="rounded-sm border-2 border-border px-3 py-1 text-sm hover:border-primary">Randomize</button>
        </div>
        <div className="space-y-3">
          <Field label="Hair style">
            <div className="flex flex-wrap gap-1">
              {HAIR_STYLES.map((n, i) => (
                <button key={n} type="button" title={n} onClick={() => onChange({ ...look, style: i })} aria-pressed={look.style === i} className={`${CHOICE} ${on(look.style === i)}`}>{n}</button>
              ))}
            </div>
          </Field>
          <Swatches label="Hair colour" options={HAIR_COLORS} value={look.hair} onPick={(hair) => onChange({ ...look, hair })} />
          <div className="grid grid-cols-1 gap-3">
            <Swatches label="Skin" options={SKINS} value={look.skin} onPick={(skin) => onChange({ ...look, skin })} />
            <Swatches label="Robe" options={ROBES} value={look.robe} onPick={(robe) => onChange({ ...look, robe })} />
            <Swatches label="Sash" options={SASHES} value={look.sash} onPick={(sash) => onChange({ ...look, sash })} />
          </div>
          <Field label="Outfit">
            <div className="flex flex-wrap gap-1">
              {OUTFITS.map((n, i) => (
                <button key={n} type="button" title={n} onClick={() => onChange({ ...look, outfit: i })} aria-pressed={(look.outfit ?? 0) === i} className={`${CHOICE} ${on((look.outfit ?? 0) === i)}`}>{n}</button>
              ))}
            </div>
          </Field>
          <Field label="Extras (any number)">
            <div className="flex flex-wrap gap-1">
              {ACCESSORIES.map(([id, n]) => {
                const yes = (look.gear ?? []).includes(id);
                return (
                  <button key={id} type="button" title={n} aria-pressed={yes} className={`${CHOICE} ${on(yes)}`}
                    onClick={() => onChange({ ...look, gear: yes ? (look.gear ?? []).filter((g) => g !== id) : [...(look.gear ?? []), id].slice(0, 6) })}>{yes ? "✓ " : ""}{n}</button>
                );
              })}
            </div>
          </Field>
        </div>
      </div>
    </div>
  );
}

/** The copyright line and the credits on the title screen. */
function Credits() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-8 font-pixel text-xs text-muted-foreground" data-testid="credits">
      <p>© 2026 the Soulbound Worlds team. All rights reserved.</p>
      <button onClick={() => setOpen((v) => !v)} className="mt-1 underline hover:text-foreground">{open ? "Hide credits" : "Credits"}</button>
      {open && (
        <div className="mx-auto mt-3 max-w-md space-y-1 rounded-sm border-2 border-border bg-card p-4 text-left">
          <p className="text-sm text-foreground">Soulbound Worlds</p>
          <p>Game design, story and world: the Soulbound Worlds team</p>
          <p>Characters, races, powers and places are original to this game. Any likeness to real people or other works is coincidental.</p>
          <p>Fonts: Pixelify Sans and Shippori Mincho (SIL Open Font License); Pixel Digits, made for this game</p>
          <p>Built with React, TanStack Start and Supabase</p>
        </div>
      )}
    </div>
  );
}

export function BleachGame() {
  const qc = useQueryClient();
  const [phase, setPhase] = useState<"title" | "roll" | "play" | "mp">("title");
  /** Character creation: the chosen race and the dice (from the server when signed in). */
  const [race, setRace] = useState<Race>("reaper");
  const [dice, setDice] = useState<{ dice: Dice; server: boolean } | null>(null);
  /** A shared world waiting for the player to roll and shape a character before entering it. */
  const [pendingMp, setPendingMp] = useState<MpPlan | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState("");
  const [authError, setAuthError] = useState("");

  const user = useQuery({
    queryKey: ["session-user"],
    queryFn: async () => { const { data } = await supabase.auth.getSession(); const u = data.session?.user; return u ? { id: u.id, email: u.email ?? "" } : null; },
  });
  const userId = user.data?.id ?? null;
  const worlds = useQuery({
    queryKey: ["worlds", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("worlds").select("id, wielder, day, updated_at").order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  /** Character creation: pick a race and a look. The power itself stays hidden until level 20. */
  const start = () => {
    setPhase("roll"); setDice(null);
    const z0 = ZANPAKUTO[0]!;
    setSession({ z: z0, seed: Math.floor(Math.random() * 1e9), save: null, worldId: null, look: randomLook() });
    void peekDice(!!userId).then(setDice);
  };
  const resume = async (id: string) => {
    setBusy(id);
    const { data, error } = await supabase.from("worlds").select("data").eq("id", id).maybeSingle();
    setBusy("");
    const save = data?.data as unknown as SaveData | undefined;
    const z = save ? primaryOfSave(save) : undefined;
    if (error || !save || !z) { setAuthError("That world could not be loaded."); return; }
    setSession({ z, seed: save.seed, save, worldId: id, look: save.look ?? defaultLook(z.wielder) }); setPhase("play");
  };
  const remove = async (id: string) => {
    if (!window.confirm("Delete this world for good?")) return;
    await supabase.from("worlds").delete().eq("id", id);
    void qc.invalidateQueries({ queryKey: ["worlds"] });
  };
  /** What the multiplayer menu asked for. */
  const mpAction = async (a: MenuAction) => {
    setAuthError("");
    if (a.kind === "host-new") { setPendingMp(a.plan); start(); return; }
    if (a.kind === "host-solo") {
      const { data } = await supabase.from("worlds").select("data").eq("id", a.soloId).maybeSingle();
      const save = data?.data as unknown as SaveData | undefined;
      const sz = save ? primaryOfSave(save) : undefined;
      if (!save || !sz) { setAuthError("That world could not be loaded."); return; }
      setPendingMp(null);
      setSession({ z: sz, seed: save.seed, save, worldId: null, look: save.look ?? defaultLook(sz.wielder), mp: a.plan }); setPhase("play");
      return;
    }
    const plan = a.plan, doc = plan.doc;
    if (!doc) return;
    const known = plan.char ?? (plan.role === "host" ? { wielder: doc.save.wielder, look: doc.save.look } : null);
    const kz = plan.char ? primaryOfSave(plan.char) : known ? primaryOfSave(doc.save) : undefined;
    if (known && kz) { // back in a world where this player already has a character
      setPendingMp(null);
      setSession({ z: kz, seed: doc.save.seed, save: null, worldId: null, look: known.look ?? defaultLook(kz.wielder), mp: plan }); setPhase("play");
      return;
    }
    setPendingMp(plan); start(); // first visit: make a character for this world
  };
  /** Make the character from the chosen race and the dice, and enter. */
  const enterRolled = () => {
    if (!dice || !session) return;
    const char = buildCharacter(race, dice.dice), z = primaryOf(char);
    void useDice(dice.server);
    const seed = pendingMp?.doc ? pendingMp.doc.save.seed : session.seed;
    setSession({ ...session, z, seed, char, fresh: true, ...(pendingMp ? { mp: pendingMp } : {}) });
    setPendingMp(null); setPhase("play");
  };
  const signIn = async (provider: "google" | "lovable") => {
    setAuthError("");
    const res = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (res.error) setAuthError("Sign-in did not complete. Please try again.");
  };
  const signOut = async () => { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); void qc.invalidateQueries(); };

  if (phase === "play" && session) {
    return <Play key={`${session.seed}-${session.worldId ?? session.mp?.worldId ?? "new"}-${session.nonce ?? 0}`} session={session} userId={userId}
      onQuit={() => { setPhase(session.mp ? "mp" : "title"); setSession(null); void qc.invalidateQueries({ queryKey: ["worlds"] }); }}
      onReload={(mp) => setSession((q) => (q ? { ...q, mp, nonce: Date.now() } : q))} />;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,var(--glow),transparent_60%)]" />
      <div className="relative w-full max-w-xl text-center">
        <p className="font-display text-sm tracking-[0.5em] text-primary">魂の世界</p>
        <h1 className="mt-2 font-display text-6xl font-bold tracking-tight sm:text-7xl">Soulbound Worlds</h1>
        <p className="mt-1 font-pixel text-lg text-muted-foreground">a 2D sandbox of spirit blades, masks and bows</p>
        {phase === "title" && (
          <div className="mt-10 space-y-3">
            <button onClick={start} className="w-64 rounded-sm border-2 border-primary bg-primary px-6 py-3 font-pixel text-xl text-primary-foreground transition hover:brightness-110">
              Create World
            </button>
            <div>
              <button onClick={() => { setAuthError(""); if (userId) setPhase("mp"); else setAuthError("Sign in below to play with friends: shared worlds are saved to your account."); }}
                data-testid="multiplayer" className="w-64 rounded-sm border-2 border-primary px-6 py-2 font-pixel text-lg text-primary transition hover:bg-primary hover:text-primary-foreground">
                Multiplayer
              </button>
            </div>
            <p className="font-pixel text-sm text-muted-foreground">Choose Tamamori, Mukuro or Seiyumi. Your power stays hidden until it awakens at level 20.</p>
            <div className="mx-auto mt-6 max-w-md rounded-sm border-2 border-border bg-card p-4 text-left font-pixel">
              {user.isLoading ? <p className="text-sm text-muted-foreground">Checking your account…</p> : userId ? (
                <>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h2 className="font-display text-xl">Your worlds</h2>
                    <button onClick={signOut} className="text-xs text-muted-foreground underline hover:text-foreground">Sign out</button>
                  </div>
                  {worlds.isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
                  {worlds.data?.length === 0 && <p className="text-sm text-muted-foreground">No saved worlds yet. Create one and it saves as you play.</p>}
                  <ul className="space-y-2">
                    {worlds.data?.map((w) => {
                      const wz = bladeOf(w.wielder), at = worlds.data?.indexOf(w) ?? 0;
                      return (
                        <li key={w.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-sm border border-border p-2">
                          <div className="min-w-0">
                            <p className="truncate text-base" style={{ color: wz ? ELEMENT_COLOR[wz.element] : undefined }}>World {(worlds.data?.length ?? 0) - at}</p>
                            <p className="text-xs text-muted-foreground">Day {w.day} · saved {new Date(w.updated_at).toLocaleString()}</p>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <button onClick={() => resume(w.id)} disabled={busy === w.id} className="rounded-sm border-2 border-primary px-3 py-1 text-sm hover:bg-primary hover:text-primary-foreground">{busy === w.id ? "Loading…" : "Continue"}</button>
                            <button onClick={() => remove(w.id)} aria-label={`Delete world of ${w.wielder}`} className="rounded-sm border-2 border-border px-2 py-1 text-sm text-muted-foreground hover:text-foreground">✕</button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <>
                  <p className="mb-3 text-center text-sm text-muted-foreground">Sign in to save your worlds and continue them later.</p>
                  <div className="flex flex-col items-center gap-2">
                    <button type="button" onClick={() => signIn("google")} className="flex h-10 w-60 items-center justify-center rounded-sm border border-[#8E918F] bg-[#131314] pl-3 pr-3 font-sans text-sm font-medium leading-5 text-[#E3E3E3]">
                      <svg aria-hidden="true" className="mr-[10px] h-[18px] w-[18px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                      Continue with Google
                    </button>
                    <button type="button" onClick={() => signIn("lovable")} className="flex h-10 w-60 items-center justify-center gap-[10px] rounded-sm border border-[#8E918F] bg-[#131314] px-3 font-sans text-sm font-medium leading-5 text-[#E3E3E3]">
                      <LovableMark className="h-[18px] w-[18px]" />
                      Continue with Lovable
                    </button>
                  </div>
                </>
              )}
              {authError && <p role="alert" className="mt-2 text-center text-sm text-destructive">{authError}</p>}
            </div>
          </div>
        )}
        {phase === "mp" && userId && (
          <MultiplayerMenu userId={userId} soloWorlds={worlds.data ?? []} onAction={(a) => void mpAction(a)} onBack={() => setPhase("title")} />
        )}
        {phase === "mp" && authError && <p role="alert" className="mt-2 text-center font-pixel text-sm text-destructive">{authError}</p>}
        {phase === "roll" && session && (
          <div className="mt-8 rounded-sm border-2 border-border bg-card p-6 font-pixel" data-testid="creator">
            <p className="font-display text-2xl">Create your character</p>
            <p className="mt-1 text-sm text-muted-foreground">Your soul chooses its path. What power sleeps inside it, you will learn at level 20.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Race">
              {RACES.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={race === r} onClick={() => setRace(r)} data-testid={`race-${r}`}
                  className={`rounded-sm border-2 p-3 text-left transition ${race === r ? "border-primary bg-primary/10" : "border-border hover:border-white/40"}`}>
                  <div className="font-display text-xl" style={{ color: RACE_COLOR[r] }}>{RACE_NAME[r]}</div>
                  <div className="mt-1 text-xs leading-snug text-muted-foreground">{RACE_BLURB[r]}</div>
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Some souls are born carrying two races, or all three. You will find out when you arrive.</p>
            <Customizer look={session.look} onChange={(look) => setSession((q) => (q ? { ...q, look } : q))} />
            {pendingMp && <p className="mt-4 text-sm text-muted-foreground">This character is yours in “{pendingMp.worldName}”.</p>}
            <button onClick={enterRolled} disabled={!dice} data-testid="enter-world" className="mt-6 w-56 rounded-sm border-2 border-primary bg-primary px-6 py-2 text-lg text-primary-foreground hover:brightness-110 disabled:opacity-50">
              {dice ? "Enter the world" : "Reading your soul…"}
            </button>
          </div>
        )}
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-1 text-left font-pixel text-sm text-muted-foreground sm:grid-cols-3">
          <span>A/D · move</span><span>Space · jump (twice in air)</span><span>1–0 / wheel · hotbar</span>
          <span>Click · attack / use</span><span>Right click · aim bow, open chest</span><span>E · inventory &amp; forge</span><span>K · character &amp; attributes</span><span>B · recipe book</span><span>J · journal &amp; quests</span><span>T · talk, read, use portals</span><span>Ctrl · dodge</span><span>R · transform</span><span>Q / F · race powers</span><span>S · drop through platforms</span>
        </div>
        <Credits />
      </div>
    </div>
  );
}

function Play({ session, userId, onQuit, onReload }: { session: Session; userId: string | null; onQuit: () => void; onReload: (mp: MpPlan) => void }) {
  const { z, seed } = session;
  const ref = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const worldId = useRef<string | null>(session.worldId);
  const saving = useRef(false);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  /** TAB: the inventory panel. E: the crafting panel. They are separate, and can be open together. */
  const [open, setOpen] = useState(false);
  const [craftOpen, setCraftOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [loadOpen, setLoadOpen] = useState(false);
  const [chalOpen, setChalOpen] = useState(false);
  const [craftQuery, setCraftQuery] = useState("");
  const refresh = () => { const gg = gameRef.current; if (gg) setSnap(gg.snapshot()); };
  const [saveMsg, setSaveMsg] = useState(userId ? "" : "Not signed in — this world won't be saved");
  const charKey = snap ? `${snap.char.pick}:${snap.char.races.join(",")}` : "";
  // each race has its own recipes: built from this character, never from a default one
  const recs = useMemo(() => recipes(z, gameRef.current?.char), [z, charKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const tabs = TABS.filter((t) => t.id === "all" || recs.some((r) => r.cat === t.id));
  const tabCls = (id: RecipeCat | "all", on: boolean) => {
    const race = id !== "all" ? CAT_RACE[id] : undefined;
    return on ? `border-primary text-white` : race ? `${TAB_STYLE[race]} opacity-70 hover:opacity-100` : "border-white/20 text-white/60 hover:text-white";
  };
  const [tab, setTab] = useState<RecipeCat | "all">("all");
  const [onlyReady, setOnlyReady] = useState(false);
  const [book, setBook] = useState(false);
  const [bookTab, setBookTab] = useState<RecipeCat | "all">("all");
  const [query, setQuery] = useState("");
  const [pickId, setPickId] = useState("bench");
  const [journal, setJournal] = useState(false);
  const [players, setPlayers] = useState(false);
  const [charOpen, setCharOpen] = useState(false);
  const [reveal, setReveal] = useState(!!session.fresh);
  const netRef = useRef<MpSession | null>(null);
  const mpPlan = session.mp;
  /** The live game, as state: the multiplayer connection follows it if it is ever replaced. */
  const [liveGame, setLiveGame] = useState<Game | null>(null);
  const mp = useMultiplayer({ plan: mpPlan, userId, game: liveGame, netRef, setSaveMsg: (m) => setSaveMsg(m), onReload, onQuit });
  const info = (r: Recipe, sn: Snapshot) => {
    const learned = r.ability ? sn.unlocked.includes(r.ability) : !!r.item && !!TOOLS[r.item.item] && sn.inv[r.item.item] > 0;
    const need = r.requires && !sn.unlocked.includes(r.requires) ? (recs.find((q) => q.ability === r.requires)?.name ?? "an earlier power") : null;
    const max = Math.min(...(Object.entries(r.cost) as [Item, number][]).map(([k, v]) => Math.floor(sn.inv[k] / v)));
    const far = !!r.station && !sn.near[r.station];
    const gate = r.needs && !holds(sn.story, r.needs) ? condText(r.needs) : "";
    const why = learned ? "" : gate ? `First: ${gate}` : need ? `Learn ${need} first` : max <= 0 ? "Missing materials" : far && r.station ? `Stand near a ${STATION_NAME[r.station]}` : "";
    return { learned, max, why, ok: !learned && !why, have: !learned && !need && !gate && max > 0 };
  };

  const save = async () => {
    if (mpPlan) { await mp.save(); return; } // shared worlds save through the multiplayer connection
    const g = gameRef.current;
    if (!g || !userId || saving.current) return;
    saving.current = true;
    const data = g.serialize() as unknown as NonNullable<Json>;
    let failed = false;
    if (worldId.current) {
      const { error } = await supabase.from("worlds").update({ data, day: g.day, updated_at: new Date().toISOString() }).eq("id", worldId.current);
      failed = !!error;
    } else {
      const { data: row, error } = await supabase.from("worlds").insert({ data, day: g.day, wielder: z.wielder }).select("id").single();
      if (row) worldId.current = row.id;
      failed = !!error;
    }
    saving.current = false;
    setSaveMsg(failed ? "Could not save — will retry" : `Saved ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`);
  };
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const fresh = () => charOf(new Game(document.createElement("canvas"), z, seed, undefined, session.look, session.char));
    const g = new Game(canvas, z, seed, (mpPlan ? mpStartSave(mpPlan, fresh, mergeSave) : undefined) ?? session.save ?? undefined, session.look, session.char);
    gameRef.current = g;
    setLiveGame(g);
    // a shared world: no pausing, and no world changes until the connection is up (the session lifts this for the host)
    if (mpPlan) { g.shared = true; g.readOnly = true; if (mpPlan.role === "host") g.readOnlyWhy = "Connecting to your shared world…"; }
    if (import.meta.env.DEV) (window as unknown as { __game?: Game }).__game = g; // lets browser checks set up a scene
    const onResize = () => g.resize(window.innerWidth, window.innerHeight);
    onResize();
    let raf = 0, last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(1 / 30, (t - last) / 1000); last = t;
      g.update(dt); netRef.current?.frame(); g.render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const iv = setInterval(() => { setSnap(g.snapshot()); if (miniRef.current) g.drawMini(miniRef.current); }, 100);
    // shared worlds save on their own schedule (useMultiplayer)
    const auto = setInterval(() => { if (!mpPlan) void saveRef.current(); }, 45000);
    const first = setTimeout(() => { if (!mpPlan) void saveRef.current(); }, 3000);
    let shiftAt = 0;
    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "escape") { setMapOpen(false); setOpen(false); setCraftOpen(false); g.returnHand(); setBook(false); setJournal(false); setPlayers(false); setCharOpen(false); setLoadOpen(false); setChalOpen(false); g.closeDialog(); return; }
      if (k === "tab") { e.preventDefault(); if (!g.dialog) { setOpen((o) => !o); g.returnHand(); } return; } // TAB: the inventory, and nothing else
      if (e.target instanceof HTMLInputElement) return;
      if (g.dialog) return; // a conversation is open: the buttons on screen drive it
      if (k === "t") { setOpen(false); setBook(false); setJournal(false); g.interact(); return; }
      if (k === "j") { setJournal((o) => !o); return; }
      if (k === "k") { setCharOpen((o) => !o); return; }
      if (k === "p" && mpPlan) { setPlayers((o) => !o); return; }
      if (k === " ") e.preventDefault();
      if (k === "b") { setBook((o) => !o); return; }
      if (k === "e") { setCraftOpen((o) => !o); return; }
      if (k === "m") { setMapOpen((o) => !o); return; } // the world map
      if (k === "i") { g.enterTrial(); return; } // answer the voice: the Inner World
      if (k === "u") { g.sense(); return; } // feel for spiritual pressure
      if (k === "l") { setLoadOpen((o) => !o); return; } // loadouts and mastery
      const slot = ["q", "x", "z", "c", "h", "v", "f", "y", "o"].indexOf(k);
      if (slot >= 0) { g.useSlot(slot); return; } // the ability on that key, from the loadout in use
      if (k === "n") { g.sfx.muted = !g.sfx.muted; return; }
      if (k.length === 1 && k >= "0" && k <= "9") g.sel = k === "0" ? 9 : Number(k) - 1;
      if (k === "shift" && !e.repeat) shiftAt = performance.now(); // hold Shift to run; a quick tap is the race's own dash (on release)
      if (k === "r") g.transform();
      if (k === "control" && !e.repeat) g.dodge();
      if (k === "g") g.cycleArrow();
      g.keys.add(k);
    };
    const ku = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      // a tap of Shift (let go within a fifth of a second): Shunpo, Sonido or Hirenkyaku, the race of the weapon in hand
      if (k === "shift" && shiftAt > 0 && performance.now() - shiftAt < SHIFT_TAP_MS && !g.dialog) g.raceMove();
      if (k === "shift") shiftAt = 0;
      g.keys.delete(k);
    };
    const mm = (e: MouseEvent) => { g.mouse.x = e.clientX; g.mouse.y = e.clientY; };
    // left button attacks and uses; right button aims a bow, or opens the chest under the cursor
    // a very quick tap (trackpads) can go down and up between two frames: keep it down for at least two frames
    const downAt = { l: 0, r: 0 };
    const md = (e: MouseEvent) => {
      if (e.target !== canvas) return; mm(e);
      if (e.button === 2) { g.mouse.right = true; g.rightTaps++; downAt.r = performance.now(); } else if (e.button === 0) { g.mouse.down = true; downAt.l = performance.now(); }
    };
    const mu = (e: MouseEvent) => {
      const k = e.button === 2 ? "r" : "l", left = Math.max(0, 40 - (performance.now() - downAt[k]));
      const up = () => { if (e.button === 2) g.mouse.right = false; else if (e.button === 0) g.mouse.down = false; };
      if (left > 0) setTimeout(up, left); else up();
    };
    const wh = (e: WheelEvent) => { if (e.target !== canvas) return; e.preventDefault(); const n = g.hotbar.length; g.sel = (g.sel + (e.deltaY > 0 ? 1 : -1) + n) % n; };
    const blur = () => { g.keys.clear(); g.mouse.down = false; g.mouse.right = false; };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    window.addEventListener("mousemove", mm); window.addEventListener("mousedown", md); window.addEventListener("mouseup", mu);
    window.addEventListener("blur", blur);
    canvas.addEventListener("wheel", wh, { passive: false });
    return () => {
      cancelAnimationFrame(raf); clearInterval(iv); clearInterval(auto); clearTimeout(first);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      window.removeEventListener("mousemove", mm); window.removeEventListener("mousedown", md); window.removeEventListener("mouseup", mu);
      window.removeEventListener("blur", blur);
      canvas.removeEventListener("wheel", wh);
      g.destroy();
      if (gameRef.current === g) gameRef.current = null;
    };
  }, [z, seed, session.save, session.look, mpPlan]);

  const g = gameRef.current;
  const col = ELEMENT_COLOR[z.element];
  const swordCol = snap?.unlocked.includes("shikai") ? col : "#d8dde6";
  const blade = snap?.revealed ? z.blade : "Reiken";
  const clickHotbar = (i: number) => { if (g) { g.sel = i; refresh(); } };
  const quit = async () => { if (mpPlan) { await mp.leave(); return; } await save(); onQuit(); };
  const ready = snap ? recs.filter((r) => r.ability && info(r, snap).have).length : 0;
  const stationLabel = (r: Recipe) => (r.station ? `${STATION_MARK[r.station]} ${STATION_NAME[r.station]}` : "By hand");
  const makeButtons = (r: Recipe, st: ReturnType<typeof info>) => st.learned ? null : (
    <div className="mt-2 flex flex-wrap items-center gap-1 text-xs">
      {r.ability || (r.item && TOOLS[r.item.item])
        ? <button type="button" disabled={!st.ok} onClick={() => gameRef.current?.craft(r)} className="rounded-sm border-2 border-primary px-3 py-0.5 disabled:border-white/15 disabled:text-white/35 enabled:hover:bg-primary">{r.ability ? "Forge" : "Make"}</button>
        : [1, 5, st.max].filter((n, i2, arr) => n > 0 && arr.indexOf(n) === i2 || i2 === 0).map((n, i2) => (
          <button key={i2} type="button" disabled={!st.ok || st.max < n} onClick={() => gameRef.current?.craft(r, n)}
            className="rounded-sm border-2 border-primary px-2 py-0.5 disabled:border-white/15 disabled:text-white/35 enabled:hover:bg-primary">{i2 === 2 ? `Make all (${n})` : `Make ${n}`}</button>
        ))}
      {st.why && <span className="ml-1 text-white/55">{st.why}</span>}
    </div>
  );
  const q = query.trim().toLowerCase();
  const bookList = recs.filter((r) => (bookTab === "all" || r.cat === bookTab) && (!q || r.name.toLowerCase().includes(q) || (Object.keys(r.cost) as Item[]).some((k) => ITEM_NAME[k].toLowerCase().includes(q))));
  const picked = recs.find((r) => r.id === pickId) ?? recs[0];
  const madeBy = (item: Item) => recs.find((r) => r.item?.item === item);
  const shown = snap ? recs.map((r) => ({ r, st: info(r, snap) })).filter(({ r, st }) => (tab === "all" || r.cat === tab) && (!onlyReady || st.ok)) : [];
  const cq = craftQuery.trim().toLowerCase();
  const craftShown = shown.filter(({ r }) => !cq || r.name.toLowerCase().includes(cq) || (Object.keys(r.cost) as Item[]).some((k) => ITEM_NAME[k].toLowerCase().includes(cq)));
  /** For tooltips: where an item comes from, and how many things it goes into. */
  const craftNote = (sl: Slot) => { const from = recs.find((r) => r.item?.item === sl), into = recs.filter((r) => (r.cost as Record<string, number>)[sl]).length; return [from ? `Made ${from.station ? `at a ${STATION_NAME[from.station]}` : "by hand"}` : "", into ? `Used in ${into} recipe${into > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · "); };

  return (
    <div className="relative h-screen w-screen select-none overflow-hidden bg-black font-pixel text-white" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={ref} data-testid="game-canvas" className="block cursor-crosshair" />
      {snap && (
        <>
          {/* hotbar */}
          <div className="absolute left-3 top-3 flex gap-1" data-testid="hotbar">
            {snap.pack.slice(0, 10).map((c, i) => {
              const s = c?.id ?? null;
              return (
                <button key={i} onClick={() => clickHotbar(i)} title={s ? slotName(s) : "Empty"} aria-label={`Hotbar slot ${i === 9 ? 0 : i + 1}: ${s ? slotName(s) : "empty"}`}
                  className={`relative flex h-12 w-12 flex-col items-center justify-center rounded-sm border-2 bg-black/60 text-[10px] leading-tight ${snap.sel === i ? "border-primary" : "border-white/25"}`}>
                  <span className="absolute left-1 top-0 text-[10px] text-white/60">{i === 9 ? 0 : i + 1}</span>
                  {s && <ItemIcon slot={s} color={swordCol} />}
                  {c && c.n > 1 && <span className="absolute bottom-0 right-1 text-xs">{c.n}</span>}
                </button>
              );
            })}
          </div>
          <div className="absolute left-3 top-16 text-sm text-white/80">
            {(() => { const s = snap.hotbar[snap.sel]; return s ? (s === "sword" ? blade : slotName(s)) : ""; })()}
          </div>
          {/* bars */}
          <div className="absolute right-3 top-3 w-64 space-y-1 text-right text-sm">
            <div>Life {Math.ceil(snap.hp)}/{snap.maxHp}</div>
            <HeartBar hp={snap.hp} max={snap.maxHp} />
            <div>Reiki {Math.floor(snap.rei)}/{snap.maxRei}</div>
            <ReiatsuBar rei={snap.rei} max={snap.maxRei} color={col} />
            <div className="h-1.5 w-full rounded-sm bg-black/60" title={`Stamina ${Math.floor(snap.stam)}/${snap.maxStam}`} data-testid="stamina"><div className="h-full rounded-sm bg-[#f0c04a]" style={{ width: `${(snap.stam / Math.max(1, snap.maxStam)) * 100}%` }} /></div>
            <div className="flex items-center justify-end gap-1.5 text-xs" data-testid="move-chip" title={`${snap.move.name} mastery ${snap.move.lvl}: ${snap.move.perk}${snap.move.nextPerk ? `\nNext: ${snap.move.nextPerk}` : ""}`}>
              {snap.counter && <span className="animate-pulse rounded-sm bg-[#9fe8ff]/20 px-1 font-bold text-[#9fe8ff]" data-testid="counter-ready">COUNTER</span>}
              <span className="text-white/60" title="Tap Shift for this; hold Shift to run">[Tap Shift]</span><span>{snap.move.name}</span>
              <span className="flex gap-0.5">{Array.from({ length: snap.move.chains }, (_, i) => <i key={i} className={`inline-block h-2 w-2 rounded-full ${i < snap.move.left ? "bg-[#9fe8ff]" : "bg-white/15"}`} />)}</span>
              <span className="rounded-sm bg-black/50 px-1 text-[10px] text-white/70">M{snap.move.lvl}{snap.move.next ? ` ${snap.move.xp}/${snap.move.next}` : ""}</span>
            </div>
            <button type="button" onClick={() => g?.sense()} data-testid="sense-btn" disabled={snap.sense.on || snap.sense.cd > 0}
              title={`Spiritual Pressure Detection: feel foes, hidden breaches and chambers, treasure and people nearby (${snap.sense.cost} reiki)`}
              className={`ml-auto flex items-center gap-1 rounded-sm px-1.5 text-xs ${snap.sense.on ? "bg-[#9fe8ff]/30 text-white" : snap.sense.cd > 0 ? "bg-black/40 text-white/40" : "bg-black/50 text-white/85 hover:bg-white/15"}`}>
              <span className="text-white/60">[U]</span> Sense{snap.sense.on ? " · active" : snap.sense.cd > 0 ? ` · ${Math.ceil(snap.sense.cd)}s` : ""}
            </button>
            <button type="button" onClick={() => setCharOpen((o) => !o)} className="block w-full text-right" data-testid="level">
              {snap.points > 0 && <span className="rounded-sm bg-primary px-1.5 text-xs text-primary-foreground">+{snap.points} points · K</span>}
              <XpBar level={snap.level} xp={snap.xp} need={snap.xpNeed} points={snap.points} />
            </button>
            <div className="pt-1 text-white/70">Day {snap.day} · {snap.time} {snap.invasion ? "☠ Mukuro Invasion" : snap.night ? "☾ Night" : "☀ Day"}{snap.season ? ` · ${snap.season}` : ""}{snap.weather.kind !== "clear" ? ` · ${snap.weather.name}` : ""}</div>
            {snap.event && <div className="text-[#c9a7ff]" title={snap.event.text} data-testid="world-event">✦ {snap.event.name}</div>}
            <div className="text-white/70">{snap.place}{snap.depth > 0 ? ` · depth ${snap.depth}` : ""}</div>
            <div className="font-display text-lg" style={{ color: col }}>{snap.revealed ? z.blade : snap.char.races.map((r) => RACE_NAME[r]).join(" + ")}{snap.bankai ? ` · ${(snap.forms.find((f) => f.id === snap.form)?.name ?? "Released").toUpperCase()}` : ""}{snap.hollow > 0 ? ` · MASK ${Math.ceil(snap.hollow)}s` : ""}</div>
            <canvas ref={miniRef} width={128} height={80} aria-label="Minimap: click for the world map" title="World map (M)" onClick={() => setMapOpen(true)} data-testid="minimap" className="ml-auto h-[120px] w-[192px] cursor-pointer rounded-md border-2 border-white/25 transition-colors hover:border-[#a45cff] [image-rendering:pixelated]" />
            <Tracker snap={snap} />
          </div>
          <Banner note={snap.note} />
          {snap.prompt && <div className="pointer-events-none absolute bottom-[7.75rem] left-1/2 -translate-x-1/2 rounded-sm border border-white/30 bg-black/70 px-3 py-1 text-sm" data-testid="prompt">Press <span className="rounded-sm border border-primary px-1 font-sans text-xs font-bold text-primary">T</span> · {snap.prompt}</div>}
          {/* boss bar */}
          {snap.boss && <BossBar boss={snap.boss} game={gameRef.current} />}
          {/* abilities: the loadout in use, then movement, transform and dodge */}
          <div className="absolute bottom-12 left-1/2 flex -translate-x-1/2 gap-1.5" data-testid="ability-bar">
            {snap.loadout.slots.map((sl, i) => {
              const has = sl.open && !!sl.real && snap.unlocked.includes(sl.real as AbilityId);
              const cd = sl.real ? snap.cds[sl.real] ?? 0 : 0, active = sl.id === "hollow" && snap.hollow > 0;
              if (!sl.open && i >= 7) return (
                <div key={i} title={`Opens at level ${sl.level}`} className="flex h-14 w-[3.1rem] flex-col items-center justify-center rounded-sm border-2 border-dashed border-white/15 bg-black/40 opacity-50">
                  <span className="text-lg">{sl.key}</span><span className="text-[9px]">Lv {sl.level}</span>
                </div>);
              return (
                <button type="button" key={i} onClick={() => setLoadOpen(true)} title={sl.id ? `${sl.name}${sl.real ? ` (${sl.real})` : ""}` : "Empty: set it in Loadouts [L]"}
                  className={`relative flex h-14 w-[3.1rem] flex-col items-center justify-center rounded-sm border-2 bg-black/60 ${active ? "border-primary" : "border-white/20"} ${has ? "" : "opacity-35"}`}>
                  <span className="text-lg" style={{ color: has ? col : undefined }}>{sl.key}</span>
                  <span className="text-[10px]">{sl.id ? (has ? sl.name : "Locked") : "—"}</span>
                  {cd > 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm">{cd.toFixed(1)}</span>}
                </button>);
            })}
            {([{ id: "form", key: "R", label: "Transform" }, { id: "dodge", key: "Ctrl", label: "Dodge" }] as const).map((a) => {
              const has = a.id === "dodge" ? true : snap.forms.some((f) => f.unlocked), cd = snap.cds[a.id] ?? 0;
              return (
                <div key={a.id} className={`relative flex h-14 w-[3.1rem] flex-col items-center justify-center rounded-sm border-2 bg-black/60 ${a.id === "form" && snap.bankai ? "border-primary" : "border-white/20"} ${has ? "" : "opacity-35"}`}>
                  <span className="text-lg" style={{ color: has ? col : undefined }}>{a.key}</span><span className="text-[10px]">{has ? a.label : "Locked"}</span>
                  {cd > 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm">{cd.toFixed(1)}</span>}
                </div>);
            })}
          </div>
          {snap.combo && (
            <div className="pointer-events-none absolute bottom-[8rem] right-3 rounded-sm border border-[#ffd23c]/50 bg-black/70 px-2 py-1 text-right text-xs" data-testid="combo">
              <div className="font-bold text-[#ffd23c]">{snap.combo.name} {snap.combo.step}/3</div><div className="text-white/80">Next: {snap.combo.next}</div>
            </div>
          )}
          {loadOpen && g && <LoadoutPanel snap={snap} game={g} onClose={() => setLoadOpen(false)} />}
          {chalOpen && g && <ChallengePanel snap={snap} game={g} onClose={() => setChalOpen(false)} />}
          {/* pickups + log */}
          <div className="pointer-events-none absolute bottom-20 left-3 max-w-md space-y-0.5 text-sm">
            <div className="mb-2 space-y-1" data-testid="pickups">
              {snap.pickups.map((q) => (
                <div key={q.item} className="flex w-fit items-center gap-2 rounded-sm border border-white/25 bg-black/70 px-2 py-0.5">
                  <ItemIcon slot={q.item} color={swordCol} size={20} />
                  <span>+{q.n} {ITEM_NAME[q.item]}</span><span className="text-white/50">({snap.inv[q.item]})</span>
                </div>
              ))}
            </div>
            {snap.log.map((l, i) => <div key={i} className="drop-shadow-[0_1px_0_#000]" style={{ opacity: 1 - i * 0.18 }}>{l}</div>)}
          </div>
          <div className="absolute bottom-3 right-3 flex flex-col items-end gap-1">
            {saveMsg && <span className="text-xs text-white/60">{saveMsg}</span>}
            <div className="flex gap-2">
              <button onClick={() => { setOpen((o) => !o); g?.returnHand(); }} className={BTN} data-testid="inventory-button">Inventory (Tab)</button>
              <button onClick={() => setCraftOpen((o) => !o)} className={BTN} data-testid="crafting-button">Crafting (E){ready > 0 ? ` · ${ready} to forge` : ""}</button>
              <button onClick={() => setBook((o) => !o)} className={BTN}>Recipe book (B)</button>
              <button onClick={() => setCharOpen((o) => !o)} className={BTN} data-testid="character-button">Character (K){snap.points + snap.skillPoints > 0 ? ` · ${snap.points + snap.skillPoints} to spend` : ""}</button>
              <button onClick={() => setJournal((o) => !o)} className={BTN}>Journal (J)</button>
              {mpPlan && <button onClick={() => setPlayers((o) => !o)} className={BTN}>Players (P)</button>}
              {userId && <button onClick={() => void save()} className={BTN}>Save</button>}
              <button onClick={() => { if (g) g.sfx.muted = !g.sfx.muted; }} className={BTN}>{snap.muted ? "Sound off (N)" : "Sound on (N)"}</button>
              <button onClick={() => void quit()} className={BTN}>{mpPlan ? "Save & leave world" : userId ? "Save & quit" : "Quit"}</button>
            </div>
          </div>
          {open && g && (
            <div className={`absolute left-3 top-24 flex max-h-[76vh] w-[39rem] max-w-[calc(100vw-1.5rem)] flex-col gap-2 overflow-y-auto p-3 ${GLASS}`} data-testid="inventory" role="dialog" aria-label="Inventory">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl">Inventory</h2>
                <button type="button" onClick={() => { setOpen(false); g.returnHand(); }} aria-label="Close inventory" className="rounded-md px-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white">✕</button>
              </div>
              <section className={SECTION}>
                <h3 className={SECTION_TITLE}>Backpack</h3>
                <SlotGrid cells={snap.pack} where="pack" start={10} cols={10} game={g} refresh={refresh} color={swordCol} blade={blade} testid="pack" craft={craftNote} />
              </section>
              <section className="rounded-lg border border-[#7a5aa8]/50 bg-[#1c1230]/70 p-2 shadow-[inset_0_0_18px_rgba(164,92,255,0.15)]" data-testid="hotbar-section">
                <h3 className={`${SECTION_TITLE} text-[#c9a8ff]`}>Hotbar <span className="normal-case tracking-normal text-white/40">· 1–0, mouse wheel or click to select</span></h3>
                <SlotGrid cells={snap.pack} where="pack" start={0} count={10} cols={10} big game={g} refresh={refresh} sel={snap.sel} color={swordCol} blade={blade} testid="pack-hotbar" craft={craftNote} />
              </section>
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
                <section className={SECTION}>
                  <h3 className={SECTION_TITLE}>Equipment</h3>
                  <div className="flex items-center gap-2">
                    <SlotGrid cells={[snap.hammer]} where="hammer" count={1} cols={1} game={g} refresh={refresh} color={swordCol} blade={blade} testid="hammer-slot" craft={craftNote} />
                    <div className="w-28 text-[11px] leading-tight text-white/55">{snap.inv.hammer > 0 ? "Builder's Hammer block slot: put a building block here to place walls." : "Make a Builder's Hammer to build background walls."}</div>
                  </div>
                </section>
                <section className={`${SECTION} text-xs text-white/55`}>
                  {snap.hand ? <><span className="text-sm text-white">{snap.hand.id === "sword" ? blade : slotName(snap.hand.id)}</span><span className="block">{ITEM_DESC[snap.hand.id]}</span></>
                    : "Drag or click a stack to move it; let go on another slot to put it there. Right click takes half (or puts down one). Shift-click moves between the hotbar and the backpack. Stacks hold 100."}
                </section>
              </div>
              <section className={SECTION}>
                <h3 className={SECTION_TITLE}>Powers</h3>
                <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                  {PASSIVES.map((a) => <li key={a.id} className={snap.unlocked.includes(a.id) ? "" : "text-white/35"}>{snap.unlocked.includes(a.id) ? "◆" : "◇"} {a.label}</li>)}
                  {ABILITY_KEYS.flatMap((a) => (a.id === "q" || a.id === "f" || a.id === "form" || a.id === "dodge" ? [] : [{ ...a, id: a.id }])).map((a) => <li key={a.id} className={snap.unlocked.includes(a.id) ? "" : "text-white/35"}>{snap.unlocked.includes(a.id) ? "◆" : "◇"} [{a.key}] {a.label}</li>)}
                </ul>
              </section>
              <button type="button" onClick={() => { if (g.dropHand()) refresh(); }} disabled={!snap.hand} data-testid="drop-zone"
                className={`rounded-lg border-2 border-dashed px-3 py-2 text-sm transition-colors ${snap.hand ? "border-[#ff7a8a]/70 bg-[#ff7a8a]/10 text-white hover:bg-[#ff7a8a]/25" : "border-white/15 text-white/35"}`}>
                {snap.hand ? `Drop ${snap.hand.n > 1 ? `${snap.hand.n} × ` : ""}${snap.hand.id === "sword" ? blade : slotName(snap.hand.id)} on the ground` : "Pick up a stack, then click here to drop it on the ground"}
              </button>
              <HandStack hand={snap.hand} color={swordCol} />
            </div>
          )}
          {craftOpen && (
            <div className={`absolute right-3 top-24 flex max-h-[76vh] w-[34rem] max-w-[calc(100vw-1.5rem)] flex-col p-3 ${GLASS}`} data-testid="crafting" role="dialog" aria-label="Crafting">
              <div className="mb-2 flex items-center gap-2">
                <h2 className="font-display text-xl">Crafting</h2>
                <input value={craftQuery} onChange={(e) => setCraftQuery(e.target.value)} placeholder="Search recipes or ingredients" aria-label="Search crafting recipes" data-testid="craft-search"
                  className="ml-auto w-52 rounded-md border border-white/20 bg-black/50 px-2 py-1 text-sm outline-hidden transition-colors focus:border-[#a45cff]" />
                <button type="button" onClick={() => setCraftOpen(false)} aria-label="Close crafting" className="rounded-md px-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white">✕</button>
              </div>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                {(Object.keys(STATION_NAME) as Station[]).map((st) => <span key={st} className={snap.near[st] ? "text-[#c9a8ff]" : "text-white/35"} title={snap.near[st] ? `${STATION_NAME[st]} nearby` : `No ${STATION_NAME[st]} nearby`}>{STATION_MARK[st]} {STATION_NAME[st]}</span>)}
                <button type="button" onClick={() => setBook(true)} className="ml-auto rounded-md border border-white/20 px-2 transition-colors hover:border-[#a45cff]">All recipes (B)</button>
              </div>
              <div className="mb-2 flex flex-wrap items-center gap-1 text-xs">
                {tabs.map((t) => (
                  <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
                    className={`rounded-md border px-2 py-0.5 transition-colors ${tabCls(t.id, tab === t.id)}`}>{t.label}</button>
                ))}
                <button type="button" onClick={() => setOnlyReady((v) => !v)} aria-pressed={onlyReady}
                  className={`ml-auto rounded-md border px-2 py-0.5 transition-colors ${onlyReady ? "border-[#a45cff] text-white" : "border-white/20 text-white/60 hover:text-white"}`}>Can make now</button>
              </div>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                {craftShown.length === 0 && <p className="py-4 text-center text-sm text-white/50">Nothing to make here right now.</p>}
                {craftShown.map(({ r, st }) => {
                  const have = (Object.keys(r.cost) as Item[]).map((k) => snap.inv[k]);
                  return <RecipeRow key={r.id} r={r} st={st} have={have} col={col} label={stationLabel(r)} buttons={makeButtons(r, st)} sig={`${st.ok}|${st.learned}|${st.max}|${st.why ?? ""}|${have.join(",")}|${col}`} />;
                })}
              </div>
            </div>
          )}
          {mapOpen && g && <WorldMap game={g} onClose={() => setMapOpen(false)} />}
          {g && snap.sleep && (
            <div className={`pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 px-4 py-2 text-center text-sm ${GLASS}`} data-testid="sleep-note">
              {snap.sleep.awake > 0 ? `Asleep · waiting for ${snap.sleep.awake} more ${snap.sleep.awake === 1 ? "player" : "players"} to sleep` : "Asleep · the night passes..."} <span className="text-white/50">(move to get up)</span>
            </div>
          )}
          {g && snap.dead && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px]" role="dialog" aria-label="You fell" data-testid="death-screen">
              <div className={`w-[26rem] max-w-[calc(100vw-2rem)] p-6 text-center ${GLASS}`}>
                <h2 className="font-display text-4xl text-[#ff5468]">You fell</h2>
                <p className="mt-2 text-sm text-white/75">Your belongings lie in a crate where you fell. It lasts one minute, then everything in it is lost. Your own weapon stays with you.</p>
                <div className="mt-5 flex flex-col gap-2">
                  <button type="button" autoFocus onClick={() => { g.respawn(); refresh(); }} className={BTN} data-testid="respawn">Respawn {snap.dead.bed ? "at your futon" : "where you first woke"}</button>
                  <button type="button" onClick={() => void quit()} className={BTN} data-testid="to-menu">{mpPlan ? "Save & leave to the main menu" : "Leave to the main menu"}</button>
                </div>
              </div>
            </div>
          )}
          {g && snap.breach && (
            <div className="absolute left-3 top-24 w-72 rounded-lg border border-white/15 bg-[#06080c]/75 p-2 text-sm backdrop-blur-sm" data-testid="breach-panel">
              <div className="text-xs uppercase tracking-[0.2em] text-[#9fe8ff]">Spiritual Breach</div>
              <div className="font-display text-lg">{snap.breach.name}</div>
              {snap.breach.stars > 0 && <div className={`text-xs ${snap.breach.stars === 3 ? "text-[#ff4a5a]" : snap.breach.stars === 2 ? "text-[#ffb02b]" : "text-[#ffe680]"}`} data-testid="breach-stars">{"★".repeat(snap.breach.stars)} {snap.breach.diff}</div>}
              <div className="text-xs text-white/80">{snap.breach.done ? "Cleared: open the heart's chest and leave [T]" : `Room ${snap.breach.room}/${snap.breach.rooms} · ${snap.breach.here}${snap.breach.foes ? ` · ${snap.breach.foes} foes` : ""}`}</div>
              {snap.breach.puzzle > 0 && <div className="text-xs text-[#ffb02b]" data-testid="breach-puzzle">Lanterns fade in {snap.breach.puzzle.toFixed(1)}s</div>}
              {snap.breach.mods.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{snap.breach.mods.map((m) => <span key={m} className="rounded-sm bg-[#a43cff]/25 px-1.5 text-[10px] text-[#e3c8ff]">{m}</span>)}</div>}
            </div>
          )}
          {g && snap.trial && !snap.trial.inside && !snap.breach && (
            <button type="button" onClick={() => g.enterTrial()} data-testid="trial-call"
              className="absolute left-1/2 top-16 -translate-x-1/2 animate-pulse rounded-lg border border-[#a45cff] bg-[#12081f]/80 px-4 py-2 text-center text-sm shadow-[0_0_24px_#a45cff66] backdrop-blur-sm transition-colors hover:bg-[#2a1240]/90">
              <span className="block text-xs uppercase tracking-[0.2em] text-[#c9a8ff]">{snap.trial.race === "reaper" ? "A voice is calling" : snap.trial.race === "hollow" ? "Something stirs inside" : "Your blood is singing"}</span>
              <span className="block font-display text-lg">{snap.trial.formName}: {snap.trial.title}</span>
              <span className="text-xs text-white/70">[I] Enter your Inner World{snap.trial.step >= 2 ? " · the duel waits" : snap.trial.tries ? ` · attempts: ${snap.trial.tries}` : ""}</span>
            </button>
          )}
          {g && snap.trial?.inside && (
            <div className="absolute left-1/2 top-16 w-80 -translate-x-1/2 rounded-lg border border-white/15 bg-[#08060f]/75 p-2 text-center text-sm backdrop-blur-sm" data-testid="trial-panel">
              <div className="text-xs uppercase tracking-[0.2em] text-[#c9a8ff]">{snap.trial.place}</div>
              <div className="font-display text-lg">{snap.trial.formName} · {snap.trial.title}</div>
              {snap.trial.won ? <div className="text-[#ffd23c]">The spirit gives its name...</div>
                : snap.trial.spirit ? (
                  <div>
                    <div className="flex justify-between text-xs"><span>{snap.trial.spirit.name}</span><span>{snap.trial.spirit.hp}/{snap.trial.spirit.max}</span></div>
                    <div className="h-2 rounded-sm bg-black/60"><div className="h-full rounded-sm bg-[#a45cff]" style={{ width: `${(snap.trial.spirit.hp / Math.max(1, snap.trial.spirit.max)) * 100}%` }} /></div>
                    <div className="mt-0.5 h-1 rounded-sm bg-black/60"><div className="h-full rounded-sm bg-[#ffd23c]" style={{ width: `${snap.trial.spirit.post * 100}%` }} /></div>
                    {snap.trial.spirit.guard && <div className="mt-1 text-xs text-white/70">Its guard holds: break its posture with parries, finishers and counters.</div>}
                  </div>
                ) : <div className="text-xs text-white/80">Echoes {snap.trial.wave}/{snap.trial.waves} · {snap.trial.left} left · beware {snap.trial.hazard}</div>}
              {!snap.trial.won && <button type="button" onClick={() => g.exitTrial(false)} className="mt-1 text-xs text-white/50 underline-offset-2 hover:text-white hover:underline" data-testid="trial-leave">Leave (what you passed is kept)</button>}
            </div>
          )}
          {book && picked && (
            <div className="absolute left-1/2 top-1/2 flex h-[min(40rem,84vh)] w-[min(60rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 flex-col rounded-sm border-2 border-white/30 bg-[#0b0b10]/[0.97] p-3" role="dialog" aria-label="Recipe book" data-testid="recipe-book">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl">Recipe book</h2>
                <span className="text-xs text-white/60">{recs.length} things to make · {recs.filter((r) => info(r, snap).ok).length} ready now</span>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or ingredient" aria-label="Search recipes"
                  className="ml-auto w-56 rounded-sm border-2 border-white/25 bg-black/60 px-2 py-1 text-sm outline-hidden focus:border-primary" />
                <button type="button" onClick={() => setBook(false)} className={BTN}>Close</button>
              </div>
              <div className="mb-2 flex flex-wrap gap-1 text-xs">
                {tabs.map((t) => (
                  <button key={t.id} type="button" onClick={() => setBookTab(t.id)} aria-pressed={bookTab === t.id}
                    className={`rounded-sm border px-2 py-0.5 ${tabCls(t.id, bookTab === t.id)}`}>{t.label}</button>
                ))}
              </div>
              <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_19rem] gap-3">
                <div className="grid auto-rows-min grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] content-start gap-1 overflow-y-auto pr-1">
                  {bookList.length === 0 && <p className="col-span-full py-6 text-center text-sm text-white/50">Nothing matches that search.</p>}
                  {bookList.map((r) => {
                    const st = info(r, snap);
                    return (
                      <button key={r.id} type="button" onClick={() => setPickId(r.id)} aria-pressed={picked.id === r.id} data-testid={`book-${r.id}`}
                        className={`flex items-center gap-2 rounded-sm border-2 bg-white/5 p-1.5 text-left text-xs leading-tight ${picked.id === r.id ? "border-primary" : st.ok ? "border-[#58b947]/70" : "border-white/10"} ${st.learned ? "opacity-50" : ""} hover:border-white/60`}>
                        <ItemIcon slot={recipeIcon(r)} color={col} size={28} />
                        <span className="min-w-0">{r.name}<span className={`block text-[10px] ${st.ok ? "text-[#7ed560]" : "text-white/45"}`}>{st.learned ? (r.ability ? "Learned" : "Owned") : st.ok ? "Ready" : stationLabel(r)}</span></span>
                      </button>
                    );
                  })}
                </div>
                <div className="overflow-y-auto rounded-sm border-2 border-white/15 p-3" data-testid="book-detail">
                  {(() => {
                    const r = picked, st = info(r, snap);
                    const uses = r.item ? recs.filter((o) => r.item && o.cost[r.item.item]) : [];
                    return (
                      <>
                        <div className="flex items-center gap-3">
                          <span className="rounded-sm border-2 border-white/20 bg-white/5 p-1"><ItemIcon slot={recipeIcon(r)} color={col} size={56} /></span>
                          <div className="min-w-0"><div className="text-lg leading-tight" style={{ color: r.ability ? col : undefined }}>{r.name}</div><div className="text-xs text-white/60">{stationLabel(r)}</div></div>
                        </div>
                        <p className="mt-2 text-sm text-white/80">{r.desc}</p>
                        {r.item && <p className="mt-1 text-xs text-white/55">{ITEM_DESC[r.item.item]}</p>}
                        <h3 className="mt-3 text-xs uppercase tracking-wide text-white/50">You need</h3>
                        <ul className="mt-1 space-y-1 text-sm">
                          {(Object.entries(r.cost) as [Item, number][]).map(([k, v]) => {
                            const src = madeBy(k);
                            return (
                              <li key={k}>
                                <span className={`flex items-center gap-2 ${snap.inv[k] >= v ? "" : "text-[#ff6b7a]"}`}><ItemIcon slot={k} color={col} size={20} />{ITEM_NAME[k]} <span className="ml-auto">{snap.inv[k]}/{v}</span></span>
                                {src ? <button type="button" onClick={() => { setPickId(src.id); setBookTab("all"); setQuery(""); }} className="ml-7 text-xs text-primary underline">How to make it</button>
                                  : <span className="ml-7 block text-xs text-white/50">{ITEM_DESC[k]}</span>}
                              </li>
                            );
                          })}
                        </ul>
                        {makeButtons(r, st)}
                        {st.learned && <p className="mt-2 text-xs text-white/55">{r.ability ? "You have learned this." : "You already own this tool."}</p>}
                        {uses.length > 0 && (
                          <>
                            <h3 className="mt-3 text-xs uppercase tracking-wide text-white/50">Used to make</h3>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {uses.map((o) => <button key={o.id} type="button" onClick={() => { setPickId(o.id); setBookTab("all"); setQuery(""); }} title={o.name} aria-label={o.name} className="rounded-sm border border-white/20 bg-white/5 p-0.5 hover:border-primary"><ItemIcon slot={recipeIcon(o)} color={col} size={24} /></button>)}
                            </div>
                          </>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
          {journal && !snap.dialog && <Journal snap={snap} onClose={() => setJournal(false)} onChallenges={() => { setJournal(false); setChalOpen(true); }} />}
          {g && snap.dialog?.kind !== "chest" && <DialogLayer snap={snap} game={g} />}
          {g && snap.chest && <ChestPanel key={snap.chest.key} snap={snap} game={g} refresh={refresh} color={swordCol} />}
          {g && charOpen && <CharacterPanel snap={snap} game={g} onClose={() => setCharOpen(false)} />}
          {reveal && <NewCharacterReveal snap={snap} onClose={() => setReveal(false)} />}
        </>
      )}
      {mpPlan && <MpHud plan={mpPlan} mp={mp} panel={players} setPanel={setPlayers} />}
    </div>
  );
}

/** [L] Loadouts and mastery: which ability sits on which key (several saved, one in use), how far each ability is
 *  mastered and what the next level changes, and this character's race combinations. */
function LoadoutPanel({ snap, game, onClose }: { snap: Snapshot; game: Game; onClose: () => void }) {
  const lo = snap.loadout, [, redraw] = useState(0), act = (f: () => unknown) => { f(); redraw((n) => n + 1); };
  const [naming, setNaming] = useState("");
  return (
    <div className="absolute left-1/2 top-1/2 z-30 max-h-[86%] w-[46rem] max-w-[96%] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-white/20 bg-[#07080d]/95 p-4 text-sm shadow-2xl" data-testid="loadout-panel"
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); else if ((e.target as HTMLElement).tagName === "INPUT") e.stopPropagation(); /* typing a name is not playing */ }}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-xl">Loadouts &amp; Mastery</h2>
        <button type="button" onClick={onClose} className="rounded-sm border border-white/20 px-2 hover:bg-white/10">Close [L]</button>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {lo.names.map((n, i) => (
          <button type="button" key={i} onClick={() => act(() => game.selectLoadout(i))} data-testid={`loadout-${i}`}
            className={`rounded-sm border px-2 py-0.5 ${i === lo.active ? "border-primary bg-primary/20" : "border-white/20 hover:bg-white/10"}`}>{n}</button>
        ))}
        {lo.names.length < 4 && <button type="button" onClick={() => act(() => game.newLoadout())} className="rounded-sm border border-dashed border-white/30 px-2 py-0.5 hover:bg-white/10" data-testid="loadout-new">+ New (copy)</button>}
        <input value={naming} onChange={(e) => setNaming(e.target.value)} placeholder="Rename this loadout" maxLength={24} className="ml-auto w-40 rounded-sm border border-white/20 bg-black/50 px-2 py-0.5" />
        <button type="button" disabled={!naming.trim()} onClick={() => act(() => { game.renameLoadout(lo.active, naming); setNaming(""); })} className="rounded-sm border border-white/20 px-2 py-0.5 hover:bg-white/10 disabled:opacity-40">Rename</button>
        {lo.names.length > 1 && <button type="button" onClick={() => act(() => game.deleteLoadout(lo.active))} className="rounded-sm border border-red-400/40 px-2 py-0.5 text-red-300 hover:bg-red-500/10">Delete</button>}
      </div>
      <div className="grid grid-cols-3 gap-2" data-testid="loadout-slots">
        {lo.slots.map((sl, i) => (
          <label key={i} className={`flex items-center gap-2 rounded-sm border border-white/15 bg-black/40 p-1.5 ${sl.open ? "" : "opacity-45"}`}>
            <span className="w-8 rounded-sm bg-white/10 text-center font-bold">{sl.key}</span>
            {sl.open ? (
              <select value={sl.id} onChange={(e) => act(() => game.setSlot(i, e.target.value))} className="flex-1 rounded-sm border border-white/20 bg-black/70 px-1 py-0.5" data-testid={`slot-${i}`}>
                <option value="">— empty —</option>
                {lo.choices.map((c) => <option key={c.id} value={c.id}>{c.name}{c.has ? "" : " (not learned)"}</option>)}
              </select>
            ) : <span className="flex-1 text-white/60">Opens at level {sl.level}</span>}
          </label>
        ))}
      </div>
      <p className="mt-1 text-xs text-white/50">"Power" and "Final" use the race of the weapon in your hand. Putting an ability on a new key takes it off the old one.</p>
      <h3 className="mt-4 mb-1 font-display text-lg">Ability mastery</h3>
      <div className="grid grid-cols-2 gap-1.5" data-testid="mastery-list">
        {snap.abil.filter((a) => a.has || a.xp > 0).map((a) => (
          <div key={a.id} className="rounded-sm border border-white/10 bg-black/40 p-1.5">
            <div className="flex justify-between"><span>{a.name}</span><span className="text-white/60">M{a.lvl}{a.next ? ` · ${a.xp}/${a.next}` : " · mastered"}</span></div>
            <div className="mt-0.5 h-1 rounded-sm bg-white/10"><div className="h-full rounded-sm bg-[#9fe8ff]" style={{ width: `${a.next ? Math.min(100, (a.xp / a.next) * 100) : 100}%` }} /></div>
            <div className="mt-0.5 text-xs text-white/75">{a.perk}</div>
            {a.nextPerk && <div className="text-xs text-[#9fe8ff]/80">Next: {a.nextPerk}</div>}
          </div>
        ))}
        {!snap.abil.some((a) => a.has || a.xp > 0) && <p className="text-white/50">Learn abilities at the crafting menus; using them masters them.</p>}
      </div>
      <h3 className="mt-4 mb-1 font-display text-lg">Race combinations</h3>
      {snap.combos.map((c) => (
        <div key={c.name} className="mb-1 rounded-sm border border-[#ffd23c]/30 bg-black/40 p-1.5">
          <div className="flex justify-between"><span className="font-bold text-[#ffd23c]">{c.name}</span><span className="text-xs text-white/60">{c.done ? `done ${c.done}×` : "not yet done"}</span></div>
          <ol className="ml-4 list-decimal text-xs text-white/80">{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
      ))}
    </div>
  );
}

/** Boss rematches: pick a beaten boss and challenge modifiers; see the party, the difficulty and what it pays. */
function ChallengePanel({ snap, game, onClose }: { snap: Snapshot; game: Game; onClose: () => void }) {
  const ch = snap.challenge, [pick, setPick] = useState<string>(ch.bosses.find((b) => b.beaten)?.id ?? ""), [mods, setMods] = useState<string[]>([]), [, redraw] = useState(0);
  const boss = ch.bosses.find((b) => b.id === pick), n = mods.length;
  const diff = game.challengeDifficulty(mods as never);
  const pays = [`${4 + 3 * n} Breach Shards`, `${4 + 4 * n} Spirit Crystals`, ...(n >= 2 ? [`${1 + Math.floor(n / 3)} Mastery Ember`] : []), ...(n >= 3 ? [`${n - 2} Coloso Core`] : []), ...(n >= 5 ? ["an Ancient Inscription"] : [])];
  return (
    <div className="absolute left-1/2 top-1/2 z-30 max-h-[86%] w-[42rem] max-w-[96%] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-[#ff5468]/40 bg-[#0b0508]/95 p-4 text-sm shadow-2xl" data-testid="challenge-panel"
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-xl text-[#ff8a98]">Boss Challenges</h2><button type="button" onClick={onClose} className="rounded-sm border border-white/20 px-2 hover:bg-white/10">Close</button></div>
      <p className="mb-2 text-xs text-white/55">Call a boss you have beaten back, harder. The first fight is never changed; a challenge pays its own rewards every time.</p>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {ch.bosses.map((b) => (
          <button type="button" key={b.id} disabled={!b.beaten} onClick={() => setPick(b.id)} data-testid={`chal-boss-${b.id}`}
            className={`rounded-sm border px-2 py-1 text-left ${pick === b.id ? "border-[#ff5468] bg-[#ff5468]/15" : "border-white/20 hover:bg-white/10"} disabled:opacity-35`}>
            <div>{b.beaten ? b.name : "???"}</div><div className="text-[10px] text-white/55">{b.beaten ? (b.wins ? `${b.wins} wins · best ${b.best} mods` : "not yet challenged") : "not beaten yet"}</div>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {ch.mods.map((m) => { const on = mods.includes(m.id); return (
          <button type="button" key={m.id} onClick={() => setMods((o) => (on ? o.filter((q) => q !== m.id) : [...o, m.id]))} data-testid={`chal-mod-${m.id}`}
            className={`rounded-sm border p-1.5 text-left ${on ? "border-[#ffd23c] bg-[#ffd23c]/10" : "border-white/15 hover:bg-white/5"}`}>
            <div className={on ? "text-[#ffd23c]" : ""}>{on ? "◆" : "◇"} {m.name}</div><div className="text-xs text-white/55">{m.desc}</div>
          </button>); })}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 rounded-sm border border-white/10 bg-black/40 p-2 text-center" data-testid="chal-summary">
        <div><div className="text-[10px] uppercase text-white/50">Party</div><div className="text-lg">{ch.party}</div></div>
        <div><div className="text-[10px] uppercase text-white/50">Difficulty</div><div className="text-lg text-[#ff8a98]">{diff}</div></div>
        <div><div className="text-[10px] uppercase text-white/50">Modifiers</div><div className="text-lg">{n}</div></div>
      </div>
      <div className="mt-2 text-xs text-white/75"><span className="text-white/50">Rewards: </span>{pays.join(", ")}{boss?.trail && n >= 2 ? `, and the first time: the "${boss.trail}" movement trail` : ""}{n >= 4 ? `, the title "${boss?.name ?? ""} Conqueror"` : ""}.</div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" disabled={!boss?.beaten || !!boss.why || !ch.canStart} onClick={() => { if (boss && game.challenge(boss.id, mods as never)) onClose(); }} data-testid="chal-start"
          className="rounded-sm border border-[#ff5468] bg-[#ff5468]/20 px-3 py-1 font-bold hover:bg-[#ff5468]/35 disabled:opacity-40">Start challenge</button>
        {boss?.why && <span className="text-xs text-[#ffb3bd]">{boss.why}</span>}
      </div>
      {ch.trails.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-1 font-display text-lg">Movement trail</h3>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => { game.setTrail(""); redraw((x) => x + 1); }} className={`rounded-sm border px-2 py-0.5 ${!ch.trail ? "border-primary" : "border-white/20"}`}>Your race's own</button>
            {ch.trails.map((t) => <button type="button" key={t.id} onClick={() => { game.setTrail(t.id); redraw((x) => x + 1); }} className={`rounded-sm border px-2 py-0.5 ${ch.trail === t.id ? "border-primary" : "border-white/20"}`}><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: t.color }} />{t.name}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}
