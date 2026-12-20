// Story screens drawn over the game: the quest tracker, milestone banner, conversations, carved stones,
// portal travel and the journal. They only read the engine's snapshot and call its story methods.
import { useEffect, useState } from "react";
import { ITEM_NAME, type Game, type Item, type Snapshot } from "./engine";
import { CharSprite } from "./Sprite";
import { speak } from "./voice";
import {
  BOSSES, CHAPTERS, EPILOGUE, LORE, NPCS, QUESTS, REALMS, REALM_ORDER, bossBlockers, chapterOf, condText, greeting, holds, localQuest, loreById, npcById, questProgress, questsActive, questsDue, questsOffered, reportTo,
  type NpcDef, type QuestDef, type Realm, type StoryState,
} from "./story";

const BTN = "rounded-sm border-2 border-white/30 bg-black/60 px-3 py-1 text-sm hover:border-primary";
const PANEL = "rounded-sm border-2 border-white/30 bg-[#0b0b10]/[0.97]";
const rewardText = (q: QuestDef) => q.reward.map(([i, n]) => `${n} ${ITEM_NAME[i]}`).join(", ");

function way(d?: [number, number]) {
  if (!d) return "";
  const [dx, dy] = d, parts: string[] = [];
  if (Math.abs(dx) > 3) parts.push(`${Math.abs(dx)} ${dx < 0 ? "west" : "east"}`);
  if (Math.abs(dy) > 8) parts.push(`${Math.abs(dy)} ${dy < 0 ? "up" : "down"}`);
  return parts.length ? parts.join(", ") : "right here";
}
/** Where to go next for a quest, when the game knows. */
function questWay(q: QuestDef, snap: Snapshot, ready: boolean) {
  const who = npcById(ready || q.obj.kind === "talk" || q.obj.kind === "deliver" ? reportTo(q) : "");
  if (who) return who.realm === snap.realm ? `${who.name}: ${way(snap.where[who.id])}` : `${who.name} is in ${REALMS[who.realm].name}`;
  if (q.obj.kind === "visit" && q.guide) return way(snap.where[q.obj.place]);
  return "";
}

function Portrait({ npc, size = 84 }: { npc: NpcDef; size?: number }) {
  // the person as they stand in the world: the same base model, head and shoulders
  return (
    <div className="flex shrink-0 justify-center overflow-hidden rounded-sm border-2 border-white/25 bg-[#2a3350]" style={{ width: size, height: size * 1.1 }}>
      <CharSprite look={npc.look} pose={{ mode: "idle", phase: 0, t: 0, frame: 0 }} crop={[-1, 21]} scale={(size * 1.1) / 22} label={npc.name} />
    </div>
  );
}

export function Tracker({ snap }: { snap: Snapshot }) {
  const { chapter, index } = chapterOf(snap.story), active = questsActive(snap.story).slice(0, 3);
  return (
    <div className="ml-auto mt-2 w-64 rounded-sm border border-white/20 bg-black/55 p-2 text-left text-xs" data-testid="tracker">
      <div className="text-[10px] uppercase tracking-wide text-primary">{chapter ? `Chapter ${index + 1}` : "To be continued"}</div>
      <div className="text-sm leading-tight">{chapter?.title ?? "The three worlds are quiet"}</div>
      <div className="mt-0.5 text-white/65">{chapter?.text ?? EPILOGUE}</div>
      {active.map((q) => {
        const p = questProgress(q, snap.story, snap.inv), ready = p.have >= p.need, w = questWay(q, snap, ready);
        return (
          <div key={q.id} className="mt-1.5 border-t border-white/15 pt-1">
            <div className={ready ? "text-[#7dffa0]" : "text-[#ffd23c]"}>{ready ? "✔" : "◇"} {q.title}</div>
            <div className="text-white/75">{ready && q.obj.kind !== "talk" && q.obj.kind !== "deliver" ? `Return to ${npcById(reportTo(q))?.name ?? "them"}` : q.goal}{p.need > 1 ? ` (${p.have}/${p.need})` : ""}</div>
            {w && <div className="text-white/50">{w}</div>}
          </div>
        );
      })}
    </div>
  );
}

export function Banner({ note }: { note: Snapshot["note"] }) {
  if (!note) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-[22%] w-[min(34rem,80vw)] -translate-x-1/2 border-y-2 border-primary/80 bg-black/70 py-2 text-center" role="status" data-testid="banner">
      <div className="text-xs uppercase tracking-[0.3em] text-primary">{note.title}</div>
      <div className="font-display text-3xl drop-shadow-[0_2px_0_#000]">{note.sub}</div>
    </div>
  );
}

/** A scripted conversation (the girl in the empty village): her lines one by one, spoken softly; the question; two
 *  answers, each with its own replies; then what she really is. */
function ChoiceTalk({ npc, game }: { npc: NpcDef; game: Game }) {
  const ch = npc.choice!;
  const [step, setStep] = useState<{ at: "open"; i: number } | { at: "ask" } | { at: "reply"; a: number; i: number }>({ at: "open", i: 0 });
  const text = step.at === "open" ? ch.open[step.i]! : step.at === "ask" ? ch.question : ch.answers[step.a]!.reply[step.i]!;
  const who = step.at === "ask" ? "You" : npc.name;
  useEffect(() => { if (step.at !== "ask" && !game.mutedVoice) speak(text, ch.voice); }, [text, step.at, ch.voice, game]);
  const next = () => {
    if (step.at === "open") setStep(step.i + 1 < ch.open.length ? { at: "open", i: step.i + 1 } : { at: "ask" });
    else if (step.at === "reply") { const r = ch.answers[step.a]!.reply; if (step.i + 1 < r.length) setStep({ ...step, i: step.i + 1 }); else game.provoke(); }
  };
  return (
    <div className={`absolute bottom-24 left-1/2 w-[min(46rem,calc(100vw-1.5rem))] -translate-x-1/2 p-3 ${PANEL}`} role="dialog" aria-label={`Talking to ${npc.name}`} data-testid="dialog">
      <div className="flex gap-3">
        <Portrait npc={npc} />
        <div className="min-w-0 flex-1">
          <div className="font-display text-xl leading-tight">{who === "You" ? "You" : npc.name}</div>
          <div className="text-xs text-white/55">{npc.title}</div>
          <p className={`mt-2 min-h-12 text-base leading-snug ${who === "You" ? "text-[#ffd23c]" : "italic text-[#efe6ff]"}`} data-testid="choice-line">{who === "You" ? `"${text}"` : text}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {step.at === "ask"
          ? ch.answers.map((a, i) => <button key={a.label} type="button" className={`${BTN} border-primary`} data-testid={`answer-${i}`} onClick={() => setStep({ at: "reply", a: i, i: 0 })}>{a.label}</button>)
          : <button type="button" className={`${BTN} border-primary`} data-testid="choice-next" onClick={next}>{step.at === "reply" && step.i + 1 >= ch.answers[step.a]!.reply.length ? "..." : "Continue"}</button>}
        {step.at === "open" && <button type="button" className={BTN} onClick={() => game.closeDialog()}>Walk away</button>}
      </div>
    </div>
  );
}

function Talk({ npc, snap, game }: { npc: NpcDef; snap: Snapshot; game: Game }) {
  const [view, setView] = useState<{ kind: "greet" } | { kind: "say"; text: string } | { kind: "offer"; q: QuestDef }>({ kind: "greet" });
  const st = snap.story;
  const due = questsDue(npc.id, st), offered = questsOffered(npc.id, st), topics = npc.topics.filter((t) => holds(st, t.when));
  const text = view.kind === "greet" ? greeting(npc, st) : view.kind === "say" ? view.text : view.q.offer;
  return (
    <div className={`absolute bottom-24 left-1/2 w-[min(46rem,calc(100vw-1.5rem))] -translate-x-1/2 p-3 ${PANEL}`} role="dialog" aria-label={`Talking to ${npc.name}`} data-testid="dialog">
      <div className="flex gap-3">
        <Portrait npc={npc} />
        <div className="min-w-0 flex-1">
          <div className="font-display text-xl leading-tight">{npc.name}</div>
          <div className="text-xs text-white/55">{npc.title} · {npc.trait}</div>
          <p className="mt-2 min-h-12 text-base leading-snug">{text}</p>
          {view.kind === "offer" && (
            <div className="mt-2 rounded-sm border border-white/20 p-2 text-sm">
              <div className="text-[#ffd23c]">{view.q.title}</div>
              <div className="text-white/75">{view.q.desc}</div>
              <div className="mt-1 text-xs text-white/60">Reward: {rewardText(view.q)} · can be done once</div>
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {view.kind === "offer" ? (
          <>
            <button type="button" className={`${BTN} border-primary`} onClick={() => { if (game.accept(view.q.id)) setView({ kind: "say", text: `Good. ${view.q.goal}.` }); }}>Accept</button>
            <button type="button" className={BTN} onClick={() => setView({ kind: "greet" })}>Not now</button>
          </>
        ) : (
          <>
            {due.map((q) => {
              const p = questProgress(q, st, snap.inv), ready = p.have >= p.need;
              return ready
                ? <button key={q.id} type="button" className={`${BTN} border-[#7dffa0] text-[#7dffa0]`} onClick={() => { if (game.complete(q.id)) setView({ kind: "say", text: `${q.done} (You received ${rewardText(q)}.)` }); }}>✔ Complete: {q.title}</button>
                : <button key={q.id} type="button" className={`${BTN} text-white/70`} onClick={() => setView({ kind: "say", text: `Not done yet. ${q.goal}${p.need > 1 ? ` (${p.have}/${p.need})` : ""}.` })}>◇ {q.title}</button>;
            })}
            {offered.map((q) => <button key={q.id} type="button" className={`${BTN} border-[#ffd23c] text-[#ffd23c]`} onClick={() => setView({ kind: "offer", q })}>! Quest: {q.title}</button>)}
            {topics.map((t) => <button key={t.id} type="button" className={BTN} onClick={() => { game.topic(t.id); setView({ kind: "say", text: t.text }); }}>{t.label}</button>)}
            <button type="button" className={BTN} onClick={() => game.closeDialog()}>Goodbye</button>
          </>
        )}
      </div>
    </div>
  );
}

function RealmRows({ snap, game }: { snap: Snapshot; game?: Game }) {
  return (
    <ul className="space-y-2">
      {REALM_ORDER.map((r) => {
        const d = REALMS[r], here = snap.realm === r, been = snap.story.realms.includes(r), open = holds(snap.story, d.needs);
        const block = snap.travel?.[r] ?? null;
        return (
          <li key={r} className={`rounded-sm border-2 p-2 ${here ? "border-primary" : been ? "border-white/30" : "border-white/10"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-lg">{been || open ? d.name : "???"}</span>
              <span className={`text-xs ${here ? "text-primary" : been ? "text-[#7dffa0]" : open ? "text-[#ffd23c]" : "text-[#ff6b7a]"}`}>{here ? "You are here" : been ? "Visited" : open ? "Way open" : "🔒 Locked"}</span>
            </div>
            <div className="text-xs text-white/70">{been || open ? d.blurb : "You do not know the way yet."}</div>
            {!been && r !== "living" && <div className="mt-1 text-xs text-[#ffd23c]">{r === "hueco"
              ? (open ? "Fuse a fragment from each great Hollow of the Living World into a Garganta Key at a Rift Altar, then use the key." : `To unlock: ${condText(d.needs)}, then fuse their fragments into a Garganta Key.`)
              : (open ? "Find one of Soul Society's gates, a Senkaimon, and step through." : `To unlock: ${condText(d.needs)}. Then any Senkaimon gate opens for you.`)}</div>}
            {game && snap.travel && !here && (block
              ? <div className="mt-1 text-xs text-white/50">{block}</div>
              : <button type="button" className={`${BTN} mt-2 border-primary`} onClick={() => game.travel(r)}>Travel to {d.name}</button>)}
          </li>
        );
      })}
    </ul>
  );
}

/** The conversation, carved stone or portal the engine has opened. */
export function DialogLayer({ snap, game }: { snap: Snapshot; game: Game }) {
  const d = snap.dialog;
  if (!d) return null;
  if (d.kind === "talk") { const npc = npcById(d.id); if (npc?.choice && holds(snap.story, npc.when) && !snap.story.bosses.includes(npc.choice.boss)) return <ChoiceTalk key={npc.id} npc={npc} game={game} />; return npc ? <Talk key={npc.id} npc={npc} snap={snap} game={game} /> : null; }
  if (d.kind === "lore" && snap.reading) {
    // a carved tablet: each one in a world has its own inscription, written once and saved with the world
    const r = snap.reading;
    return (
      <div className={`absolute bottom-24 left-1/2 w-[min(40rem,calc(100vw-1.5rem))] -translate-x-1/2 p-4 text-center ${PANEL}`} role="dialog" aria-label="Carved tablet" data-testid="dialog">
        <div className="text-xs uppercase tracking-[0.3em] text-[#9fe8ff]">Carved tablet · {r.cat}{r.id ? ` · No. ${r.id}` : ""}</div>
        <div className="mt-1 font-display text-2xl">{r.sealed ? "Sealed carvings" : r.title}</div>
        <p className="mt-2 whitespace-pre-line text-base leading-snug text-white/85" data-testid="tablet-text">{r.sealed ? `The carvings will not come clear yet. ${r.sealed} first.` : r.text}</p>
        <button type="button" className={`${BTN} mt-3`} onClick={() => game.closeDialog()}>Step away</button>
      </div>
    );
  }
  if (d.kind === "lore") {
    const l = loreById(d.id), ok = !!l && holds(snap.story, l.when);
    return (
      <div className={`absolute bottom-24 left-1/2 w-[min(40rem,calc(100vw-1.5rem))] -translate-x-1/2 p-4 text-center ${PANEL}`} role="dialog" aria-label="Carved stone" data-testid="dialog">
        <div className="text-xs uppercase tracking-[0.3em] text-[#9fe8ff]">Carved stone</div>
        <div className="mt-1 font-display text-2xl">{ok ? l.title : "Worn carvings"}</div>
        <p className="mt-2 text-base leading-snug text-white/85">{ok ? l.text : `The lines are too worn to follow. Perhaps they will mean something later. (${condText(l?.when)})`}</p>
        <button type="button" className={`${BTN} mt-3`} onClick={() => game.closeDialog()}>Step away</button>
      </div>
    );
  }
  return (
    <div className={`absolute left-1/2 top-1/2 w-[min(36rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 p-4 ${PANEL}`} role="dialog" aria-label="Realm travel" data-testid="dialog">
      <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-2xl">{d.id === "hueco" ? "Garganta" : "Senkaimon"}</h2><button type="button" className={BTN} onClick={() => game.closeDialog()}>Step back</button></div>
      <RealmRows snap={snap} game={game} />
    </div>
  );
}

const JTABS = ["Story", "Quests", "People", "Lore", "Knowledge", "Bosses", "Realms"] as const;
type JTab = (typeof JTABS)[number];

function BossRows({ st }: { st: StoryState }) {
  const next = BOSSES.findIndex((b) => !st.bosses.includes(b.id));
  return (
    <ul className="space-y-2">
      {BOSSES.map((b, i) => {
        const beaten = st.bosses.includes(b.id), shown = beaten || i === next, blockers = bossBlockers(st, b);
        return (
          <li key={b.id} className={`rounded-sm border-2 p-2 ${beaten ? "border-[#7dffa0]/60" : shown ? "border-primary" : "border-white/10"}`} data-testid={`boss-${b.id}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-lg">{i + 1}. {shown ? b.name : "???"}</span>
              <span className={`text-xs ${beaten ? "text-[#7dffa0]" : shown && !blockers.length ? "text-[#ffd23c]" : "text-[#ff6b7a]"}`}>{beaten ? "✔ Defeated" : shown && !blockers.length ? "Can be summoned" : "🔒 Locked"}</span>
            </div>
            {shown ? (
              <>
                <div className="text-xs text-white/60">{b.title} · {REALMS[b.realm].name}</div>
                {!beaten && <div className="mt-1 text-xs text-white/80">{b.summon ? `Summon with: ${ITEM_NAME[b.summon]}. ` : ""}{b.hint}</div>}
                {!beaten && blockers.length > 0 && <div className="mt-1 text-xs text-[#ff6b7a]">Still needed: {blockers.join(" · ")}</div>}
              </>
            ) : <div className="text-xs text-white/45">Revealed once the {BOSSES[i - 1]?.name ?? "one before it"} has fallen.</div>}
          </li>
        );
      })}
      <li className="rounded-sm border-2 border-dashed border-white/10 p-2 text-xs text-white/45">{next < 0 ? "Every known enemy has fallen. Something older is still out there." : "Bosses must be faced in this order. More will be revealed."}</li>
    </ul>
  );
}

export function Journal({ snap, onClose, onChallenges }: { snap: Snapshot; onClose: () => void; onChallenges?: () => void }) {
  const [tab, setTab] = useState<JTab>("Story");
  const st = snap.story, { index } = chapterOf(st);
  const done = QUESTS.filter((q) => st.quests[q.id]?.s === "done").map((q) => localQuest(q, st)), active = questsActive(st);
  const people = NPCS.filter((n) => st.met.includes(n.id) || st.known.includes(n.id));
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className={`absolute left-1/2 top-1/2 flex h-[min(38rem,84vh)] w-[min(46rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 flex-col p-3 ${PANEL}`} role="dialog" aria-label="Journal" data-testid="journal">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="font-display text-2xl">Journal</h2>
        <div className="flex flex-wrap gap-1 text-xs">
          {JTABS.map((t) => <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={`rounded-sm border px-2 py-0.5 ${tab === t ? "border-primary text-white" : "border-white/20 text-white/60 hover:text-white"}`}>{t}</button>)}
        </div>
        <button type="button" onClick={onClose} className={`${BTN} ml-auto`}>Close</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1 text-sm">
        {tab === "Story" && (
          <ol className="space-y-2">
            {CHAPTERS.map((c, i) => i > index ? null : (
              <li key={c.id} className={`rounded-sm border-2 p-2 ${i === index ? "border-primary" : "border-white/10 text-white/60"}`}>
                <div className="text-[10px] uppercase tracking-wide text-primary">Chapter {i + 1}{i < index ? " · done" : ""}</div>
                <div className="font-display text-lg leading-tight">{c.title}</div>
                <div className="text-xs">{c.text}</div>
              </li>
            ))}
            {index >= CHAPTERS.length ? <li className="rounded-sm border-2 border-primary p-2 text-xs">{EPILOGUE}</li>
              : <li className="rounded-sm border-2 border-dashed border-white/10 p-2 text-xs text-white/40">{CHAPTERS.length - index - 1} more {CHAPTERS.length - index - 1 === 1 ? "chapter" : "chapters"} still unwritten…</li>}
          </ol>
        )}
        {tab === "Quests" && (
          <>
            <h3 className="mb-1 text-xs uppercase tracking-wide text-white/50">In progress</h3>
            {active.length === 0 && <p className="text-white/50">Nothing in progress. People with a yellow ! over their head have something to ask.</p>}
            <ul className="space-y-2">
              {active.map((q) => {
                const p = questProgress(q, st, snap.inv), ready = p.have >= p.need, w = questWay(q, snap, ready);
                return (
                  <li key={q.id} className="rounded-sm border-2 border-[#ffd23c]/50 p-2">
                    <div className="flex justify-between gap-2"><span className="text-base">{q.title}</span><span className="text-xs text-white/55">from {npcById(q.npc)?.name}</span></div>
                    <div className="text-xs text-white/70">{q.desc}</div>
                    <div className={`mt-1 text-xs ${ready ? "text-[#7dffa0]" : "text-[#ffd23c]"}`}>{ready ? "✔" : "◇"} {q.goal}{p.need > 1 ? ` (${p.have}/${p.need})` : ""}{ready ? ` — report to ${npcById(reportTo(q))?.name}` : ""}</div>
                    {w && <div className="text-xs text-white/50">{w}</div>}
                    <div className="text-xs text-white/50">Reward: {rewardText(q)}</div>
                  </li>
                );
              })}
            </ul>
            <h3 className="mb-1 mt-3 text-xs uppercase tracking-wide text-white/50">Completed ({done.length})</h3>
            <ul className="space-y-1">{done.map((q) => <li key={q.id} className="text-white/60">✔ {q.title} <span className="text-xs text-white/40">— {npcById(q.npc)?.name}</span></li>)}</ul>
          </>
        )}
        {tab === "People" && (
          <ul className="space-y-2">
            {people.length === 0 && <p className="text-white/50">You have not met anyone yet. Green dots on the map are people.</p>}
            {people.map((n) => {
              const met = st.met.includes(n.id);
              return (
                <li key={n.id} className="flex items-center gap-3 rounded-sm border-2 border-white/10 p-2">
                  <Portrait npc={n} size={40} />
                  <div className="min-w-0">
                    <div className="text-base leading-tight">{n.name} <span className="text-xs text-white/50">{n.title}</span></div>
                    <div className="text-xs text-white/60">{met ? n.trait : "You have heard the name."}</div>
                    {met && (() => { const qs = QUESTS.filter((q) => q.npc === n.id), done = qs.filter((q) => st.quests[q.id]?.s === "done").length; return qs.length > 1 ? <div className="text-xs text-[#ffd23c]" title={`${done} of ${qs.length} of their tasks done`} data-testid={`trust-${n.id}`}>Trust {"★".repeat(Math.min(5, Math.round((done / qs.length) * 5)))}{"☆".repeat(5 - Math.min(5, Math.round((done / qs.length) * 5)))}</div> : null; })()}
                    <div className="text-xs text-white/45">{n.realm !== snap.realm ? REALMS[n.realm].name : snap.where[n.id] ? way(snap.where[n.id]) : "Not in this world, it seems."}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {tab === "Lore" && (
          <>
            <p className="mb-2 text-xs text-white/50">{st.lore.length} of {LORE.length} entries recorded. Read carved stones and ask people what they know.</p>
            <ul className="space-y-2">{st.lore.map((id) => { const l = loreById(id); return l ? <li key={id} className="rounded-sm border-2 border-white/10 p-2"><div className="font-display text-lg leading-tight">{l.title}</div><div className="text-xs text-white/75">{l.text}</div></li> : null; })}</ul>
            <h3 className="mb-1 mt-4 text-xs uppercase tracking-wide text-white/50">Carved tablets · {snap.tablets.length} of {snap.tabletCount} found in this world</h3>
            <ul className="space-y-2" data-testid="journal-tablets">{snap.tablets.map((t) => <li key={t.id} className="rounded-sm border-2 border-[#9fe8ff]/20 p-2"><div className="text-[10px] uppercase tracking-wide text-[#9fe8ff]">{t.cat} · No. {t.id}</div><div className="font-display text-lg leading-tight">{t.title}</div><div className="whitespace-pre-line text-xs text-white/75">{t.text}</div></li>)}</ul>
          </>
        )}
        {tab === "Knowledge" && (
          <div data-testid="journal-knowledge">
            <p className="mb-2 text-xs text-white/50">Ancient Knowledge: read carved tablets and breach inscriptions. Each collection, once complete, unlocks something.</p>
            <ul className="space-y-2">
              {snap.knowledge.collections.map((c) => (
                <li key={c.id} className={`rounded-sm border-2 p-2 ${c.done ? "border-[#ffd23c]/60" : "border-white/10"}`}>
                  <div className="flex justify-between gap-2"><span className="font-display text-lg leading-tight">{c.name}</span><span className="text-xs text-white/60">{c.done ? "✔ complete" : `${c.have}/${c.need}`}</span></div>
                  <div className="mt-0.5 h-1 rounded-sm bg-white/10"><div className="h-full rounded-sm bg-[#ffd23c]" style={{ width: `${(c.have / c.need) * 100}%` }} /></div>
                  <div className="mt-1 text-[10px] uppercase tracking-wide text-[#9fe8ff]/80">{c.cats.map((q) => `${q} (${snap.knowledge.cats[q] ?? 0})`).join(" · ")}</div>
                  <div className={`text-xs ${c.done ? "text-[#ffd23c]" : "text-white/55"}`}>{c.done ? "Unlocked: " : "Unlocks: "}{c.unlock}</div>
                </li>
              ))}
            </ul>
            {snap.discoveries.length > 0 && (<>
              <h3 className="mb-1 mt-4 text-xs uppercase tracking-wide text-white/50">Discoveries · {snap.discoveries.length}</h3>
              <ul className="space-y-1" data-testid="journal-discoveries">{snap.discoveries.map((t, i) => <li key={i} className="text-xs text-white/75">◆ {t}</li>)}</ul>
            </>)}
            {snap.knowledge.inscriptions.length > 0 && (<>
              <h3 className="mb-1 mt-4 text-xs uppercase tracking-wide text-white/50">Breach inscriptions · {snap.knowledge.inscriptions.length}</h3>
              <ul className="space-y-1">{snap.knowledge.inscriptions.map((t) => <li key={t} className="text-xs italic text-white/75">“{t}”</li>)}</ul>
            </>)}
            {snap.knowledge.titles.length > 0 && (<>
              <h3 className="mb-1 mt-4 text-xs uppercase tracking-wide text-white/50">Titles</h3>
              <div className="flex flex-wrap gap-1">{snap.knowledge.titles.map((t) => <span key={t} className="rounded-sm bg-[#ffd23c]/15 px-1.5 text-xs text-[#ffd23c]">{t}</span>)}</div>
            </>)}
          </div>
        )}
        {tab === "Bosses" && (<>
          {onChallenges && <button type="button" onClick={onChallenges} data-testid="challenge-button" className={`${BTN} mb-2 border-[#ff5468]/60 text-[#ffb3bd]`}>Boss challenges: call a beaten boss back, harder</button>}
          <BossRows st={st} />
        </>)}
        {tab === "Realms" && <RealmRows snap={snap} />}
      </div>
    </div>
  );
}

/** Items that only quests give out, for the inventory description. */
export const QUEST_ONLY: Item[] = ["sigil", "butterfly", "thread", "seal"];
