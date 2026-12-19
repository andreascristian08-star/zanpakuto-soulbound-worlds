// The boss health bar: name, portrait, a bar that drains smoothly with a trailing "recent damage" band,
// current / max life, and the damage of each hit flashing in the middle of the bar. Hits close together
// are added up into one number so they never pile on top of each other; critical hits are gold and shake.
import { useEffect, useRef, useState } from "react";
import type { Game, Snapshot } from "./engine";

type Boss = NonNullable<Snapshot["boss"]>;
interface Pop { key: number; dmg: number; crit: boolean; born: number }

/** Hits this close together (ms) show as one number. */
const MERGE_MS = 160;
/** How long a number stays, and how many may show at once. */
const POP_MS = 900, MAX_POPS = 3;
const ROMAN = ["", "I", "II", "III", "IV", "V"];

export function BossBar({ boss, game }: { boss: Boss; game: Game | null }) {
  const portrait = useRef<HTMLCanvasElement>(null);
  const seen = useRef<{ boss: number; hit: number }>({ boss: -1, hit: 0 });
  const [pops, setPops] = useState<Pop[]>([]);
  const [shake, setShake] = useState(0);
  const [flash, setFlash] = useState(0);
  const phase = useRef(boss.ph);

  // new hits: merge with the newest number if it is still fresh, else start a new one
  useEffect(() => {
    const s = seen.current;
    if (s.boss !== boss.id) { s.boss = boss.id; s.hit = boss.hits.length ? Math.max(...boss.hits.map((h) => h.id)) : 0; setPops([]); return; }
    const fresh = boss.hits.filter((h) => h.id > s.hit);
    if (!fresh.length) return;
    s.hit = fresh[fresh.length - 1]!.id;
    const now = performance.now();
    setPops((old) => {
      let list = old.filter((p) => now - p.born < POP_MS);
      for (const h of fresh) {
        const last = list[list.length - 1];
        if (last && now - last.born < MERGE_MS) list = [...list.slice(0, -1), { ...last, dmg: last.dmg + h.dmg, crit: last.crit || h.crit }];
        else list = [...list, { key: h.id, dmg: h.dmg, crit: h.crit, born: now }];
      }
      return list.slice(-MAX_POPS);
    });
    if (fresh.some((h) => h.crit)) setShake((n) => n + 1);
  }, [boss.id, boss.hits]);

  // a new phase: the bar flashes as it fills again
  useEffect(() => {
    if (boss.ph !== phase.current) { phase.current = boss.ph; setFlash((n) => n + 1); }
  }, [boss.ph]);

  // tidy away numbers that have finished
  useEffect(() => {
    if (!pops.length) return;
    const t = setTimeout(() => setPops((l) => l.filter((p) => performance.now() - p.born < POP_MS)), POP_MS);
    return () => clearTimeout(t);
  }, [pops]);

  useEffect(() => { if (portrait.current && game) game.bossPortrait(portrait.current); });

  const pct = Math.max(0, Math.min(100, (boss.hp / boss.max) * 100));
  return (
    <div className="pointer-events-none absolute left-1/2 top-20 w-[min(34rem,62vw)] -translate-x-1/2 select-none" data-testid="boss-bar">
      <div key={`s${shake}`} className={`flex items-center gap-2 ${shake ? "animate-[bossShake_0.28s_ease-out]" : ""}`}>
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sm border-2 border-[#ff5468]/70 bg-[radial-gradient(circle_at_50%_35%,#3a1020,#0b0508)] shadow-[0_0_12px_#ff546855]">
          <canvas ref={portrait} width={56} height={56} aria-label={`${boss.name} portrait`} className="h-full w-full [image-rendering:pixelated]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-xl text-[#ff5468] drop-shadow-[0_1px_0_#000]" data-testid="boss-name">{boss.name}</div>
          <div className="relative h-5 w-full overflow-hidden rounded-sm border-2 border-white/35 bg-black/75 shadow-[inset_0_2px_4px_#000]">
            {/* recent damage: catches up a moment after the real bar */}
            <div className="absolute inset-y-0 left-0 bg-[#ffd9a0] transition-[width] delay-300 duration-700 ease-in" style={{ width: `${pct}%` }} />
            <div className="absolute inset-y-0 left-0 bg-gradient-to-b from-[#ff4a5f] via-[#d7263d] to-[#8e1022] transition-[width] duration-200 ease-out" style={{ width: `${pct}%` }} data-testid="boss-fill" />
            <div className="absolute inset-x-0 top-0 h-1/3 bg-white/15" />
            {flash > 0 && <div key={`f${flash}`} className="absolute inset-0 animate-[bossFlash_0.9s_ease-out_forwards] bg-white" />}
            <span className="absolute inset-y-0 right-1.5 flex items-center text-[11px] font-bold tabular-nums text-white drop-shadow-[0_1px_0_#000]" data-testid="boss-hp">
              {boss.hp.toLocaleString()} / {boss.max.toLocaleString()}
            </span>
          </div>
          <div className="mt-0.5 truncate text-[11px] uppercase tracking-wider text-white/60 drop-shadow-[0_1px_0_#000]">
            {boss.ph > 1 ? <span className="font-bold text-[#ffb13c]">Phase {ROMAN[boss.ph] ?? boss.ph}</span> : boss.title}
          </div>
          {boss.mods.length > 0 && <div className="mt-0.5 flex flex-wrap gap-1" data-testid="boss-mods">{boss.mods.map((m) => <span key={m} className="rounded-sm bg-[#ff5468]/25 px-1 text-[10px] font-bold uppercase text-[#ffb3bd]">{m}</span>)}</div>}
          {/* damage numbers, in the middle of the bar, newest on top */}
          <div className="relative h-0">
            {pops.map((p, i) => (
              <span key={p.key} data-testid="boss-dmg"
                className={`absolute left-1/2 font-display tabular-nums drop-shadow-[0_2px_0_#000] animate-[bossPop_0.9s_ease-out_forwards] ${p.crit ? "text-2xl text-[#ffd23c]" : "text-lg text-white"}`}
                style={{ top: `${-46 - (pops.length - 1 - i) * 18}px`, transform: "translateX(-50%)" }}>
                -{p.dmg.toLocaleString()}{p.crit && <span className="ml-1 align-top text-[10px] tracking-widest text-[#ffb13c]">CRIT</span>}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
