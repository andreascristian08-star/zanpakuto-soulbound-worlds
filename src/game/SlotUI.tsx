// Slot screens, Terraria / Minecraft style. Left click (or press and drag) picks up a whole stack and puts it
// down in another cell; right click picks up half, or lays down one; shift-click sends a stack across
// (pack ⇄ chest, or hotbar ⇄ pack). The engine does every move (Game.slotClick); this only shows it.
import { useEffect, useRef, useState } from "react";
import { ITEM_NAME, type Game, type Slot } from "./engine";
import { iconRects, type IconId } from "./icons";
import type { Cell } from "./bag";

export type Where = "pack" | "chest";

export function SlotIcon({ id, color, size = 30 }: { id: IconId; color: string; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true" className="pointer-events-none shrink-0">
      {iconRects(id).map((q, i) => <rect key={i} x={q[0]} y={q[1]} width={q[2]} height={q[3]} fill={q[4] === "sword" ? color : q[4]} />)}
    </svg>
  );
}

export const slotLabel = (s: Slot, blade = "Zanpakuto") => (s === "sword" ? blade : s === "pick" ? "Soul Pick" : ITEM_NAME[s]);

/** Where a press started, so letting go over another cell finishes a drag. Shared by every grid on screen. */
const drag: { from: { where: Where; i: number } | null; moved: boolean } = { from: null, moved: false };

export function SlotGrid({ cells, where, start = 0, count, cols = 10, game, refresh, sel, color, blade, testid }: {
  cells: Cell<Slot>[]; where: Where; start?: number; count?: number; cols?: number; game: Game; refresh: () => void;
  sel?: number; color: string; blade?: string; testid?: string;
}) {
  const n = count ?? cells.length - start;
  const act = (i: number, full: boolean, shift: boolean) => { game.slotClick(where, i, full, shift); refresh(); };
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 3rem)` }} data-testid={testid}>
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
            onPointerEnter={() => { if (drag.from) drag.moved = true; }}
            onPointerUp={(e) => {
              // pressed on one cell and let go on another: put the stack down here
              if (e.button === 0 && drag.from && drag.moved && (drag.from.where !== where || drag.from.i !== i) && game.hand) act(i, true, false);
              drag.from = null;
            }}
            className={`relative flex h-12 w-12 items-center justify-center rounded-sm border-2 bg-white/5 transition-colors hover:border-white/70 hover:bg-white/10 ${sel === i ? "border-primary" : "border-white/15"}`}>
            {where === "pack" && i < 10 && start === 0 && <span className="pointer-events-none absolute left-1 top-0 text-[10px] text-white/50">{i === 9 ? 0 : i + 1}</span>}
            {c && <SlotIcon id={c.id} color={color} />}
            {c && c.n > 1 && <span className="pointer-events-none absolute bottom-0 right-1 text-xs drop-shadow-[0_1px_0_#000]">{c.n}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** The stack on the cursor, following the mouse while a slot screen is open. */
export function HandStack({ hand, color }: { hand: Cell<Slot>; color: string }) {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const ref = useRef(pos);
  useEffect(() => {
    const mv = (e: PointerEvent) => { ref.current = { x: e.clientX, y: e.clientY }; setPos(ref.current); };
    const up = () => { drag.from = null; };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
  }, []);
  if (!hand) return null;
  return (
    <div className="pointer-events-none fixed z-50 scale-110 drop-shadow-[0_3px_6px_rgba(0,0,0,0.8)]" style={{ left: pos.x - 16, top: pos.y - 16 }} data-testid="hand">
      <SlotIcon id={hand.id} color={color} size={32} />
      {hand.n > 1 && <span className="absolute -bottom-1 right-0 text-xs font-bold drop-shadow-[0_1px_0_#000]">{hand.n}</span>}
    </div>
  );
}
