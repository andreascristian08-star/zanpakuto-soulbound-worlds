// Slot screens, Terraria / Minecraft style. Left click (or press and drag) picks up a whole stack and puts it
// down in another cell; right click picks up half, or lays down one; shift-click sends a stack across
// (pack ⇄ chest, or hotbar ⇄ pack). The engine does every move (Game.slotClick); this only shows it.
import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ITEM_NAME, type Game, type Slot } from "./engine";
import { descOf, rarityColor, rarityName, statLines } from "./itemInfo";
import { iconRects, iconUrl, type IconId } from "./icons";
import type { Cell } from "./bag";

export type Where = "pack" | "chest" | "hammer";

export const SlotIcon = memo(function SlotIcon({ id, color, size = 30 }: { id: IconId; color: string; size?: number }) {
  const url = iconUrl(id, color);
  if (url) return <img src={url} width={size} height={size} alt="" aria-hidden="true" draggable={false} className="pointer-events-none shrink-0" style={{ imageRendering: "pixelated" }} />;
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true" className="pointer-events-none shrink-0">
      {iconRects(id).map((q, i) => <rect key={i} x={q[0]} y={q[1]} width={q[2]} height={q[3]} fill={q[4] === "sword" ? color : q[4]} />)}
    </svg>
  );
});

export const slotLabel = (s: Slot, blade = "Zanpakuto") => (s === "sword" ? blade : s === "pick" ? "Soul Pick" : ITEM_NAME[s]);

/** How an item is made or used, for tooltips (filled in by the screen that knows this character's recipes). */
export type CraftNote = (s: Slot) => string;
/** The tooltip over a hovered cell: name in its rarity's colour, rarity, numbers, description, how it is made. */
export function ItemTip({ slot, n, x, y, blade, craft }: { slot: Slot; n: number; x: number; y: number; blade?: string | undefined; craft?: CraftNote | undefined }) {
  const lines = statLines(slot), note = craft?.(slot) ?? "";
  const left = Math.min(x + 18, (typeof window !== "undefined" ? window.innerWidth : 1200) - 270);
  return (
    <div className="pointer-events-none fixed z-[60] w-64 animate-[panelIn_0.12s_ease-out] rounded-md border border-white/15 bg-[#0a0812]/90 p-2 text-xs shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-sm" style={{ left, top: y + 12 }} data-testid="item-tip">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-base leading-tight" style={{ color: rarityColor(slot) }}>{slotLabel(slot, blade)}</span>
        {n > 1 && <span className="text-white/60">×{n}</span>}
      </div>
      <div className="mb-1 uppercase tracking-wider" style={{ color: rarityColor(slot) }}>{rarityName(slot)}</div>
      {lines.map((l) => <div key={l} className="text-[#e2c4ff]">{l}</div>)}
      {descOf(slot) && <div className="mt-1 text-white/75">{descOf(slot)}</div>}
      {note && <div className="mt-1 border-t border-white/10 pt-1 text-white/55">{note}</div>}
    </div>
  );
}

/** Where a press started, so letting go over another cell finishes a drag. Shared by every grid on screen. */
const drag: { from: { where: Where; i: number } | null; moved: boolean } = { from: null, moved: false };

export function SlotGrid({ cells, where, start = 0, count, cols = 10, game, refresh, sel, color, blade, testid, craft, big }: {
  cells: Cell<Slot>[]; where: Where; start?: number; count?: number; cols?: number; game: Game; refresh: () => void;
  sel?: number; color: string; blade?: string; testid?: string; craft?: CraftNote | undefined;
  /** The hotbar's own, larger slots. */
  big?: boolean;
}) {
  const n = count ?? cells.length - start;
  const [tip, setTip] = useState<{ i: number; x: number; y: number } | null>(null);
  const act = (i: number, full: boolean, shift: boolean) => { game.slotClick(where, i, full, shift); refresh(); setTip(null); };
  const tc = tip ? cells[tip.i] ?? null : null;
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, ${big ? "3.4rem" : "3rem"})` }} data-testid={testid}>
      {tc && tip && !game.hand && <ItemTip slot={tc.id} n={tc.n} x={tip.x} y={tip.y} blade={blade} craft={craft} />}
      {Array.from({ length: n }, (_, k) => {
        const i = start + k, c = cells[i] ?? null;
        return (
          <button key={i} type="button" data-cell={`${where}-${i}`}
            title={c ? `${slotLabel(c.id, blade)}${c.n > 1 ? ` ×${c.n}` : ""}` : "Empty"}
            aria-label={c ? `${slotLabel(c.id, blade)}, ${c.n}` : "Empty slot"}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              if (e.button !== 0 && e.button !== 2) return;
              e.preventDefault();
              drag.from = { where, i }; drag.moved = false;
              act(i, e.button === 0, e.shiftKey);
            }}
            onPointerEnter={(e) => { if (drag.from) drag.moved = true; setTip({ i, x: e.clientX, y: e.clientY }); }}
            onPointerMove={(e) => setTip({ i, x: e.clientX, y: e.clientY })}
            onPointerLeave={() => setTip((t) => (t?.i === i ? null : t))}
            onPointerUp={(e) => {
              // pressed on one cell and let go on another: put the stack down here
              if (e.button === 0 && drag.from && drag.moved && (drag.from.where !== where || drag.from.i !== i) && game.hand) act(i, true, false);
              drag.from = null;
            }}
            className={`relative flex ${big ? "h-14 w-14" : "h-12 w-12"} items-center justify-center rounded-md border-2 transition-[border-color,background-color,transform] duration-100 hover:-translate-y-px hover:border-white/70 hover:bg-white/10 active:scale-95 ${big ? "bg-[#2a1d3d]/70" : "bg-white/[0.04]"} ${sel === i ? "border-[#c084ff] shadow-[0_0_10px_#a45cff99]" : big ? "border-[#7a5aa8]/60" : "border-white/12"}`}>
            {where === "pack" && i < 10 && start === 0 && <span className="pointer-events-none absolute left-1 top-0 text-[10px] text-white/50">{i === 9 ? 0 : i + 1}</span>}
            {c && <span className="pointer-events-none absolute inset-x-1 bottom-0.5 h-0.5 rounded-full opacity-80" style={{ background: rarityColor(c.id) }} />}
            {c && <SlotIcon id={c.id} color={color} size={big ? 34 : 30} />}
            {c && c.n > 1 && <span className="pointer-events-none absolute bottom-0 right-1 text-xs drop-shadow-[0_1px_0_#000]">{c.n}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** The stack on the cursor, following the mouse while a slot screen is open. */
/** Where the pointer last was, known before a stack is picked up (so the stack appears under it at once). */
const pointer = { x: -100, y: -100 };
if (typeof window !== "undefined") window.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { capture: true, passive: true });
/** The stack held on the cursor. Drawn in a layer on the page itself, not inside the panel: a panel with blur or an
 *  animation would otherwise move "fixed" things with it, leaving the stack far from the pointer. */
export function HandStack({ hand, color }: { hand: Cell<Slot>; color: string }) {
  const [pos, setPos] = useState({ ...pointer });
  useEffect(() => {
    const mv = (e: PointerEvent) => setPos({ x: e.clientX, y: e.clientY });
    const up = () => { drag.from = null; };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
    setPos({ ...pointer });
    return () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
  }, []);
  if (!hand || typeof document === "undefined") return null;
  return createPortal(
    <div className="pointer-events-none fixed z-[100] drop-shadow-[0_3px_6px_rgba(0,0,0,0.8)]" style={{ left: pos.x - 18, top: pos.y - 18, transform: "scale(1.1)" }} data-testid="hand">
      <SlotIcon id={hand.id} color={color} size={32} />
      {hand.n > 1 && <span className="absolute -bottom-1 right-0 text-xs font-bold drop-shadow-[0_1px_0_#000]">{hand.n}</span>}
    </div>,
    document.body,
  );
}
