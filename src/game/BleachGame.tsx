import { useEffect, useMemo, useRef, useState } from "react";
import { Game, HOTBAR, ITEM_NAME, recipes, type AbilityId, type Item, type Snapshot } from "./engine";
import { ELEMENT_COLOR, ELEMENT_EFFECT, ZANPAKUTO, type Zanpakuto } from "./zanpakuto";

const ABILITY_KEYS: { id: AbilityId; key: string; label: string }[] = [
  { id: "wave", key: "Q", label: "Signature" }, { id: "byakurai", key: "X", label: "Byakurai" },
  { id: "shunpo", key: "⇧", label: "Shunpo" }, { id: "kaido", key: "H", label: "Kaido" },
  { id: "bankai", key: "R", label: "Bankai" }, { id: "hollow", key: "V", label: "Mask" },
];
const SLOT_LABEL: Record<string, string> = { sword: "Zanpakuto", pick: "Soul Pick" };
const ITEM_DOT: Record<Item, string> = {
  dirt: "#6b4428", stone: "#6c6f78", wood: "#5a3a22", planks: "#a8743f", torch: "#ffb02b", shrine: "#c8102e",
  shard: "#5fd4ff", crystal: "#c69bff", mask: "#f5f5f5", core: "#ff2b4a", sekki: "#3a3846",
};

export function BleachGame() {
  const [phase, setPhase] = useState<"title" | "roll" | "play">("title");
  const [z, setZ] = useState<Zanpakuto | null>(null);
  const [rollName, setRollName] = useState("");
  const [seed, setSeed] = useState(0);

  const start = () => {
    setPhase("roll");
    let n = 0;
    const iv = setInterval(() => {
      const pick = ZANPAKUTO[Math.floor(Math.random() * ZANPAKUTO.length)];
      if (pick) setRollName(`${pick.blade} — ${pick.wielder}`);
      if (++n > 28) {
        clearInterval(iv);
        const final = ZANPAKUTO[Math.floor(Math.random() * ZANPAKUTO.length)] ?? ZANPAKUTO[0];
        if (final) setZ(final);
        setSeed(Math.floor(Math.random() * 1e9));
      }
    }, 70);
  };

  if (phase === "play" && z) return <Play z={z} seed={seed} onQuit={() => { setPhase("title"); setZ(null); }} />;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,var(--glow),transparent_60%)]" />
      <div className="relative w-full max-w-xl text-center">
        <p className="font-display text-sm tracking-[0.5em] text-primary">死神</p>
        <h1 className="mt-2 font-display text-6xl font-bold tracking-tight sm:text-7xl">Soul Reaper</h1>
        <p className="mt-1 font-pixel text-lg text-muted-foreground">a 2D sandbox of Hollows and Zanpakuto</p>
        {phase === "title" && (
          <div className="mt-10 space-y-3">
            <button onClick={start} className="w-64 rounded-sm border-2 border-primary bg-primary px-6 py-3 font-pixel text-xl text-primary-foreground transition hover:brightness-110">
              Create World
            </button>
            <p className="font-pixel text-sm text-muted-foreground">Each world grants a random zanpakuto from {ZANPAKUTO.length} soul reapers.</p>
          </div>
        )}
        {phase === "roll" && !z && (
          <div className="mt-10 font-pixel">
            <p className="text-muted-foreground">Your soul resonates with…</p>
            <p className="mt-3 text-2xl text-primary">{rollName}</p>
          </div>
        )}
        {phase === "roll" && z && (
          <div className="mt-8 rounded-sm border-2 border-border bg-card p-6 font-pixel">
            <p className="text-muted-foreground">Your zanpakuto has awakened</p>
            <p className="mt-2 font-display text-4xl font-bold" style={{ color: ELEMENT_COLOR[z.element] }}>{z.blade}</p>
            <p className="mt-1 text-lg">{z.canon ? `Wielded by ${z.wielder}` : `${z.wielder}'s unnamed blade`}</p>
            <p className="mt-3 text-sm text-muted-foreground">Element: {z.element} · {ELEMENT_EFFECT[z.element]}</p>
            <p className="text-sm text-muted-foreground">Signature technique: {z.technique}</p>
            <button onClick={() => setPhase("play")} className="mt-6 w-56 rounded-sm border-2 border-primary bg-primary px-6 py-2 text-lg text-primary-foreground hover:brightness-110">
              Enter the world
            </button>
          </div>
        )}
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-1 text-left font-pixel text-sm text-muted-foreground sm:grid-cols-3">
          <span>A/D · move</span><span>Space · jump</span><span>1–9 / wheel · hotbar</span>
          <span>Click · use</span><span>E · crafting</span><span>Q X ⇧ H R V · abilities</span>
        </div>
      </div>
    </div>
  );
}

function Play({ z, seed, onQuit }: { z: Zanpakuto; seed: number; onQuit: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [craftOpen, setCraftOpen] = useState(false);
  const recs = useMemo(() => recipes(z), [z]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = new Game(canvas, z, seed);
    gameRef.current = g;
    const onResize = () => g.resize(window.innerWidth, window.innerHeight);
    onResize();
    let raf = 0, last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(1 / 30, (t - last) / 1000); last = t;
      g.update(dt); g.render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const iv = setInterval(() => setSnap(g.snapshot()), 100);
    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === " ") e.preventDefault();
      if (k === "e" || k === "c") { setCraftOpen((o) => !o); return; }
      if (k === "escape") { setCraftOpen(false); return; }
      const n = Number(k);
      if (n >= 1 && n <= HOTBAR.length) g.sel = n - 1;
      if (k === "q") g.useAbility("wave");
      if (k === "x") g.useAbility("byakurai");
      if (k === "shift") g.useAbility("shunpo");
      if (k === "h") g.useAbility("kaido");
      if (k === "r") g.useAbility("bankai");
      if (k === "v") g.useAbility("hollow");
      g.keys.add(k);
    };
    const ku = (e: KeyboardEvent) => g.keys.delete(e.key.toLowerCase());
    const mm = (e: MouseEvent) => { g.mouse.x = e.clientX; g.mouse.y = e.clientY; };
    const md = (e: MouseEvent) => { if (e.target === canvas) { g.mouse.down = true; mm(e); } };
    const mu = () => { g.mouse.down = false; };
    const wh = (e: WheelEvent) => { if (e.target !== canvas) return; e.preventDefault(); g.sel = (g.sel + (e.deltaY > 0 ? 1 : -1) + HOTBAR.length) % HOTBAR.length; };
    const blur = () => { g.keys.clear(); g.mouse.down = false; };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    window.addEventListener("mousemove", mm); window.addEventListener("mousedown", md); window.addEventListener("mouseup", mu);
    window.addEventListener("blur", blur);
    canvas.addEventListener("wheel", wh, { passive: false });
    return () => {
      cancelAnimationFrame(raf); clearInterval(iv);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      window.removeEventListener("mousemove", mm); window.removeEventListener("mousedown", md); window.removeEventListener("mouseup", mu);
      window.removeEventListener("blur", blur);
      canvas.removeEventListener("wheel", wh);
    };
  }, [z, seed]);

  const g = gameRef.current;
  const col = ELEMENT_COLOR[z.element];
  return (
    <div className="relative h-screen w-screen select-none overflow-hidden bg-black font-pixel text-white" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={ref} data-testid="game-canvas" className="block cursor-crosshair" />
      {snap && (
        <>
          {/* hotbar */}
          <div className="absolute left-3 top-3 flex gap-1">
            {HOTBAR.map((s, i) => {
              const count = s === "sword" || s === "pick" ? null : snap.inv[s];
              return (
                <button key={s} onClick={() => { if (g) g.sel = i; }} title={SLOT_LABEL[s] ?? ITEM_NAME[s as Item]}
                  className={`relative flex h-12 w-12 flex-col items-center justify-center rounded-sm border-2 bg-black/60 text-[10px] leading-tight ${snap.sel === i ? "border-primary" : "border-white/25"}`}>
                  <span className="absolute left-1 top-0 text-[10px] text-white/60">{i + 1}</span>
                  {s === "sword" ? <span className="h-1 w-8 rotate-[-35deg] rounded-sm" style={{ background: snap.unlocked.includes("shikai") ? col : "#d8dde6" }} /> :
                    s === "pick" ? <span className="text-lg">⛏</span> :
                      <span className="h-5 w-5 rounded-[2px]" style={{ background: ITEM_DOT[s as Item], opacity: count ? 1 : 0.3 }} />}
                  {count !== null && <span className="absolute bottom-0 right-1 text-xs">{count}</span>}
                </button>
              );
            })}
          </div>
          <div className="absolute left-3 top-16 text-sm text-white/80">{SLOT_LABEL[HOTBAR[snap.sel] ?? ""] ?? ITEM_NAME[(HOTBAR[snap.sel] ?? "dirt") as Item]}</div>
          {/* bars */}
          <div className="absolute right-3 top-3 w-64 space-y-1 text-right text-sm">
            <div>Life {Math.ceil(snap.hp)}/100</div>
            <div className="h-3 w-full rounded-sm bg-black/60"><div className="h-full rounded-sm bg-[#d7263d]" style={{ width: `${snap.hp}%` }} /></div>
            <div>Reiatsu {Math.floor(snap.rei)}/100</div>
            <div className="h-3 w-full rounded-sm bg-black/60"><div className="h-full rounded-sm" style={{ width: `${snap.rei}%`, background: col }} /></div>
            <div className="pt-1 text-white/70">{snap.time} {snap.night ? "☾ Night — Hollows roam" : "☀ Day"} · depth {Math.max(0, snap.depth)}</div>
            <div className="font-display text-lg" style={{ color: col }}>{z.blade}{snap.bankai ? " · BANKAI" : ""}{snap.hollow > 0 ? ` · MASK ${Math.ceil(snap.hollow)}s` : ""}</div>
          </div>
          {/* abilities */}
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
            {ABILITY_KEYS.map((a) => {
              const has = snap.unlocked.includes(a.id), cd = snap.cds[a.id] ?? 0;
              const active = (a.id === "bankai" && snap.bankai) || (a.id === "hollow" && snap.hollow > 0);
              return (
                <div key={a.id} className={`relative flex h-14 w-16 flex-col items-center justify-center rounded-sm border-2 bg-black/60 ${active ? "border-primary" : "border-white/20"} ${has ? "" : "opacity-35"}`}>
                  <span className="text-lg" style={{ color: has ? col : undefined }}>{a.key}</span>
                  <span className="text-[10px]">{has ? a.label : "Locked"}</span>
                  {cd > 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm">{cd.toFixed(1)}</span>}
                </div>
              );
            })}
          </div>
          {/* log */}
          <div className="absolute bottom-20 left-3 max-w-md space-y-0.5 text-sm">
            {snap.log.map((l, i) => <div key={i} className="drop-shadow-[0_1px_0_#000]" style={{ opacity: 1 - i * 0.18 }}>{l}</div>)}
          </div>
          <div className="absolute bottom-3 right-3 flex gap-2">
            <button onClick={() => setCraftOpen((o) => !o)} className="rounded-sm border-2 border-white/30 bg-black/60 px-3 py-1 text-sm hover:border-primary">Craft (E)</button>
            <button onClick={onQuit} className="rounded-sm border-2 border-white/30 bg-black/60 px-3 py-1 text-sm hover:border-primary">New world</button>
          </div>
          {craftOpen && (
            <div className="absolute left-3 top-24 max-h-[70vh] w-[26rem] overflow-y-auto rounded-sm border-2 border-white/25 bg-black/85 p-3">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-xl">Forge</h2>
                <span className={`text-xs ${snap.nearShrine ? "text-primary" : "text-white/50"}`}>{snap.nearShrine ? "⛩ Near shrine" : "No shrine nearby"}</span>
              </div>
              <div className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/80">
                {(Object.keys(snap.inv) as Item[]).filter((k) => snap.inv[k] > 0).map((k) => (
                  <span key={k} className="flex items-center gap-1"><span className="h-2 w-2" style={{ background: ITEM_DOT[k] }} />{ITEM_NAME[k]} {snap.inv[k]}</span>
                ))}
              </div>
              <div className="space-y-2">
                {recs.map((r) => {
                  const learned = r.ability ? snap.unlocked.includes(r.ability) : false;
                  const locked = r.requires ? !snap.unlocked.includes(r.requires) : false;
                  const afford = (Object.entries(r.cost) as [Item, number][]).every(([k, v]) => snap.inv[k] >= v);
                  const ok = !learned && !locked && afford && (!r.shrine || snap.nearShrine);
                  return (
                    <button key={r.id} disabled={!ok} onClick={() => gameRef.current?.craft(r)}
                      className={`block w-full rounded-sm border-2 p-2 text-left ${ok ? "border-primary/80 hover:bg-white/5" : "border-white/10"} ${learned ? "opacity-50" : ""}`}>
                      <div className="flex justify-between"><span className="text-base" style={{ color: r.ability ? col : undefined }}>{r.name}</span><span className="text-xs text-white/60">{learned ? "Learned" : locked ? "Locked" : r.shrine ? "⛩" : ""}</span></div>
                      <div className="text-xs text-white/70">{r.desc}</div>
                      <div className="mt-1 flex flex-wrap gap-2 text-xs">
                        {(Object.entries(r.cost) as [Item, number][]).map(([k, v]) => (
                          <span key={k} className={snap.inv[k] >= v ? "text-white" : "text-[#ff6b7a]"}>{ITEM_NAME[k]} {snap.inv[k]}/{v}</span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-white/50">Mine Reishi Shards (blue) in caves, Spirit Crystals (purple) deep below. Slay Hollows for Mask Fragments; Menos Grande appear at night and drop Menos Cores.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
