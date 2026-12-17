// The character screens: Attributes (spend level-up points, with a confirm step), Skills (race skill trees),
// Powers (hidden until level 20, then the transformations), Mastery (weapon proficiency); the chest storage
// window; and the one-time reveal of what a new character's dice gave. Everything here reads the snapshot and
// acts through the engine's own methods, which check every rule (caps, points, levels, races).
import { useMemo, useState } from "react";
import type { Game, Item, Snapshot } from "./engine";
import { ITEM_NAME, ITEM_COLOR } from "./engine";
import { ATTRS, ATTR_CAP, ATTR_INFO, SKILLS, WTYPE_NAME, masteryLevel, masteryNext, skillBlock, effective, type Attr, type WType } from "./rpg";
import { RACE_COLOR, RACE_NAME, REVEAL_LEVEL, TRAITS, ALL_ODDS, HYBRID_ODDS, type Race } from "./races";
import { ELEMENT_COLOR, ELEMENT_EFFECT } from "./zanpakuto";
import { iconRects } from "./icons";

const BTN = "rounded-sm border-2 border-white/30 bg-black/60 px-3 py-1 text-sm hover:border-primary disabled:opacity-35 disabled:hover:border-white/30";
const PANEL = "rounded-sm border-2 border-white/30 bg-[#0b0b10]/[0.97]";
const TABS = ["Attributes", "Skills", "Powers", "Mastery"] as const;
type Tab = (typeof TABS)[number];

function Icon({ item, size = 22 }: { item: Item; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
      {iconRects(item).map((q, i) => <rect key={i} x={q[0]} y={q[1]} width={q[2]} height={q[3]} fill={q[4] === "sword" ? ITEM_COLOR[item] : q[4]} />)}
    </svg>
  );
}

export function CharacterPanel({ snap, game, onClose }: { snap: Snapshot; game: Game; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>(snap.points > 0 ? "Attributes" : "Attributes");
  return (
    <div className={`absolute left-1/2 top-16 z-20 flex max-h-[80vh] w-[min(46rem,calc(100vw-1.5rem))] -translate-x-1/2 flex-col p-4 ${PANEL}`} role="dialog" aria-label="Character" data-testid="character-panel">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">Level {snap.level} <span className="text-base">{snap.char.races.map((r) => <span key={r} style={{ color: RACE_COLOR[r] }} className="mr-1">{RACE_NAME[r]}</span>)}</span></h2>
          <p className="text-xs text-white/60">{snap.xp}/{snap.xpNeed || "—"} experience to the next level · {snap.points} attribute point{snap.points === 1 ? "" : "s"} · {snap.skillPoints} skill point{snap.skillPoints === 1 ? "" : "s"}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="text-white/60 hover:text-white">✕</button>
      </div>
      <div className="mb-3 flex gap-1" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded-sm border-2 px-3 py-0.5 text-sm ${tab === t ? "border-primary" : "border-white/20 text-white/60"}`}>
            {t}{t === "Attributes" && snap.points > 0 ? ` (${snap.points})` : t === "Skills" && snap.skillPoints > 0 ? ` (${snap.skillPoints})` : ""}
          </button>
        ))}
      </div>
      <div className="min-h-0 overflow-y-auto pr-1">
        {tab === "Attributes" && <Attributes snap={snap} game={game} />}
        {tab === "Skills" && <Skills snap={snap} game={game} />}
        {tab === "Powers" && <Powers snap={snap} />}
        {tab === "Mastery" && <Mastery snap={snap} />}
      </div>
    </div>
  );
}

function Attributes({ snap, game }: { snap: Snapshot; game: Game }) {
  const [plan, setPlan] = useState<Partial<Record<Attr, number>>>({});
  const [confirm, setConfirm] = useState(false);
  const planned = ATTRS.reduce((s, a) => s + (plan[a] ?? 0), 0), left = snap.points - planned;
  const add = (a: Attr, d: number) => {
    setConfirm(false);
    setPlan((p) => {
      const n = Math.max(0, (p[a] ?? 0) + d);
      if (d > 0 && (left <= 0 || snap.attrs[a] + n > ATTR_CAP)) return p;
      return { ...p, [a]: n };
    });
  };
  const apply = () => { if (game.spendPoints(plan)) { setPlan({}); setConfirm(false); } };
  return (
    <div data-testid="attributes">
      <p className="mb-2 text-sm text-white/70">Each level gives 3 points. The first 20 points in an attribute count in full, the rest count half, and no attribute goes past {ATTR_CAP}.</p>
      <ul className="space-y-1">
        {ATTRS.map((a) => {
          const v = snap.attrs[a], p = plan[a] ?? 0, info = ATTR_INFO[a];
          return (
            <li key={a} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-sm border border-white/10 px-2 py-1">
              <div className="min-w-0">
                <div className="text-sm">{info.name} <span className="text-white/90">{v}</span>{p > 0 && <span className="text-[#7dffa0]"> +{p}</span>}{v > 20 && <span className="ml-1 text-xs text-white/45">(counts as {effective(v).toFixed(1)})</span>}</div>
                <div className="text-xs text-white/50">{info.desc} · {info.each} per point</div>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" className={BTN} aria-label={`Less ${info.name}`} disabled={p <= 0} onClick={() => add(a, -1)}>−</button>
                <button type="button" className={BTN} aria-label={`More ${info.name}`} data-testid={`add-${a}`} disabled={left <= 0 || v + p >= ATTR_CAP} onClick={() => add(a, 1)}>+</button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-sm text-white/70">{left} point{left === 1 ? "" : "s"} left</span>
        {!confirm
          ? <button type="button" className={`${BTN} ml-auto`} disabled={planned === 0} onClick={() => setConfirm(true)} data-testid="spend">Spend {planned} point{planned === 1 ? "" : "s"}</button>
          : <>
              <span className="ml-auto text-sm text-[#ffd23c]">Spend for good? Only a Kikanshinki can take them back.</span>
              <button type="button" className={BTN} onClick={() => setConfirm(false)}>Cancel</button>
              <button type="button" className={`${BTN} border-primary`} onClick={apply} data-testid="confirm-spend">Confirm</button>
            </>}
        {snap.inv.respec > 0 && <button type="button" className={BTN} onClick={() => { if (window.confirm("Use a Kikanshinki to take back every attribute point?")) game.useRespec(); }}>Reset with Kikanshinki ({snap.inv.respec})</button>}
      </div>
    </div>
  );
}

function Skills({ snap, game }: { snap: Snapshot; game: Game }) {
  const rpg = useMemo(() => ({ level: snap.level, xp: snap.xp, points: snap.points, attrs: snap.attrs, skills: snap.skills, mastery: snap.mastery }), [snap]);
  const mine = SKILLS.filter((s) => snap.char.races.includes(s.race));
  const branches = [...new Set(mine.map((s) => `${s.race}|${s.branch}`))];
  return (
    <div data-testid="skills">
      <p className="mb-2 text-sm text-white/70">You earn a skill point at level 5 and every 10 levels. Each branch opens one step at a time, so choose where to go deep.</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {branches.map((b) => {
          const [race, branch] = b.split("|") as [Race, string];
          return (
            <div key={b} className="rounded-sm border border-white/15 p-2">
              <div className="mb-1 text-sm" style={{ color: RACE_COLOR[race] }}>{branch}</div>
              <ol className="space-y-1">
                {mine.filter((s) => s.race === race && s.branch === branch).map((s) => {
                  const learned = snap.skills.includes(s.id), why = learned ? null : skillBlock(rpg, snap.char, s.id);
                  return (
                    <li key={s.id} className={`rounded-sm border px-2 py-1 text-xs ${learned ? "border-[#7dffa0]/60 bg-[#7dffa0]/10" : "border-white/10"}`}>
                      <div className="text-sm">{s.name}</div>
                      <div className="text-white/60">{s.desc}</div>
                      {learned ? <div className="mt-0.5 text-[#7dffa0]">Learned</div>
                        : why ? <div className="mt-0.5 text-white/40">{why}</div>
                        : <button type="button" className={`${BTN} mt-1`} onClick={() => game.learnSkill(s.id)}>Learn</button>}
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Powers({ snap }: { snap: Snapshot }) {
  const trait = TRAITS.find((t) => t.id === snap.char.trait);
  return (
    <div data-testid="powers">
      {snap.powers.map((p) => (
        <div key={p.race} className="mb-2 rounded-sm border border-white/15 p-2">
          <div className="text-xs uppercase tracking-wide" style={{ color: RACE_COLOR[p.race] }}>{RACE_NAME[p.race]} power</div>
          {snap.revealed ? (
            <>
              <div className="font-display text-xl" style={{ color: ELEMENT_COLOR[p.element] }}>{p.name}</div>
              <div className="text-sm text-white/70">{p.wielder !== "???" && `Of ${p.wielder}. `}Signature: {p.technique}. {ELEMENT_EFFECT[p.element]}.{p.second ? ` Schrift: “${p.second}”.` : ""}</div>
            </>
          ) : (
            <>
              <div className="font-display text-xl text-white/50">Still asleep</div>
              <div className="text-sm text-white/60">It answers to no name yet. It will tell you at level {REVEAL_LEVEL}. You can feel only that it leans towards <span style={{ color: ELEMENT_COLOR[p.element] }}>{p.element}</span>.</div>
            </>
          )}
        </div>
      ))}
      {trait && <p className="mb-2 text-sm text-white/70">Temperament: <span className="text-white">{trait.name}</span>, {trait.desc}.</p>}
      <h3 className="mb-1 mt-3 text-xs uppercase tracking-wide text-white/50">Transformations</h3>
      <ul className="space-y-1">
        {snap.forms.map((f) => (
          <li key={f.id} className={`rounded-sm border px-2 py-1 text-sm ${f.unlocked ? "border-[#7dffa0]/60" : "border-white/10 text-white/55"}`}>
            <span style={{ color: RACE_COLOR[f.race] }}>{f.name}</span> · level {f.level} {f.unlocked ? <span className="text-[#7dffa0]">· awakened</span> : snap.level < f.level ? `· ${f.level - snap.level} levels to go` : ""}
            <div className="text-xs text-white/55">{f.blurb}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Mastery({ snap }: { snap: Snapshot }) {
  return (
    <ul className="space-y-1" data-testid="mastery">
      <p className="mb-2 text-sm text-white/70">Weapons you use often get better: each mastery level adds 2% damage with that kind of weapon.</p>
      {(Object.keys(WTYPE_NAME) as WType[]).map((w) => {
        const hits = snap.mastery[w] ?? 0, lv = masteryLevel(hits), next = masteryNext(hits);
        return (
          <li key={w} className="flex items-center gap-2 rounded-sm border border-white/10 px-2 py-1 text-sm">
            <span className="w-20">{WTYPE_NAME[w]}</span><span>Mastery {lv}/20</span>
            <span className="ml-auto text-xs text-white/50">{next ? `${next} more hits to level ${lv + 1}` : "Mastered"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** A chest's contents beside the player's. Click moves one, shift-click moves the whole stack. */
export function ChestPanel({ snap, game }: { snap: Snapshot; game: Game }) {
  const ch = snap.chest;
  const [name, setName] = useState(ch?.name ?? "Chest");
  if (!ch) return null;
  const mine = (Object.keys(snap.inv) as Item[]).filter((k) => snap.inv[k] > 0 && k !== "claws" && k !== "kojaku");
  const inside = (Object.keys(ch.items) as Item[]).filter((k) => (ch.items[k] ?? 0) > 0);
  const Row = ({ item, n, onMove }: { item: Item; n: number; onMove: (all: boolean) => void }) => (
    <button type="button" onClick={(e) => onMove(e.shiftKey)} title="Click: move one · Shift-click: move all"
      className="flex w-full items-center gap-2 rounded-sm border border-white/10 px-2 py-0.5 text-left text-sm hover:border-primary">
      <Icon item={item} /><span className="min-w-0 flex-1 truncate">{ITEM_NAME[item]}</span><span className="text-white/70">{n}</span>
    </button>
  );
  return (
    <div className={`absolute left-1/2 top-20 z-20 w-[min(44rem,calc(100vw-1.5rem))] -translate-x-1/2 p-4 ${PANEL}`} role="dialog" aria-label="Chest" data-testid="chest-panel">
      <div className="mb-2 flex items-center gap-2">
        <input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onBlur={() => game.renameChest(name)} onKeyDown={(e) => { if (e.key === "Enter") game.renameChest(name); }}
          aria-label="Chest name" className="w-56 rounded-sm border-2 border-white/20 bg-black/40 px-2 py-0.5 font-display text-lg outline-none focus:border-primary" />
        <span className="text-xs text-white/50">Click moves one · Shift-click moves all</span>
        <button type="button" className={`${BTN} ml-auto`} onClick={() => game.closeDialog()}>Close</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <h3 className="mb-1 text-xs uppercase tracking-wide text-white/50">Your bag</h3>
          <div className="max-h-[50vh] space-y-1 overflow-y-auto pr-1">{mine.map((k) => <Row key={k} item={k} n={snap.inv[k]} onMove={(all) => game.stash(k, all ? snap.inv[k] : 1)} />)}</div>
        </div>
        <div>
          <h3 className="mb-1 text-xs uppercase tracking-wide text-white/50">In the chest</h3>
          <div className="max-h-[50vh] space-y-1 overflow-y-auto pr-1">
            {inside.length === 0 && <p className="text-sm text-white/40">Empty.</p>}
            {inside.map((k) => <Row key={k} item={k} n={ch.items[k] ?? 0} onMove={(all) => game.unstash(k, all ? ch.items[k] ?? 0 : 1)} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Shown once, right after a new character arrives: what the dice decided. */
export function NewCharacterReveal({ snap, onClose }: { snap: Snapshot; onClose: () => void }) {
  const c = snap.char, trait = TRAITS.find((t) => t.id === c.trait);
  const rare = c.kind === "all" ? `All three races. Only 1 soul in ${ALL_ODDS} is born like this.` : c.kind === "hybrid" ? `A hybrid of two races. Only 1 soul in ${HYBRID_ODDS} is born like this.` : null;
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60" role="dialog" aria-label="Your character" data-testid="reveal">
      <div className={`w-[min(30rem,92vw)] p-5 text-center ${PANEL} ${rare ? "border-[#ffd23c]" : ""}`}>
        <p className="text-xs uppercase tracking-[0.3em] text-white/60">Your soul has arrived</p>
        <p className="mt-2 font-display text-3xl">{c.races.map((r, i) => <span key={r} style={{ color: RACE_COLOR[r] }}>{i ? " + " : ""}{RACE_NAME[r]}</span>)}</p>
        {rare && <p className="mt-2 text-base text-[#ffd23c]" data-testid="rare">{rare}</p>}
        {trait && <p className="mt-2 text-sm text-white/75">Temperament: {trait.name}, {trait.desc}.</p>}
        <p className="mt-3 text-sm text-white/70">Your power is still asleep. It will reveal its name, and its first transformation, at level {REVEAL_LEVEL}. Press K at any time to see your character and spend points.</p>
        <button type="button" className={`${BTN} mt-4`} onClick={onClose}>Begin</button>
      </div>
    </div>
  );
}
