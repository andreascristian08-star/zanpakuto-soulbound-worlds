// The full world map (M, or a click on the minimap): explored land in its real colours, the rest black.
// Drag to move it, the mouse wheel or the buttons to zoom, "Me" to come back to yourself.
import { useEffect, useRef, useState } from "react";
import type { Game } from "./engine";

const REALM_NAME = { living: "Living World", hueco: "Hueco Mundo", soul: "Soul Society" } as const;
const ZOOMS = [0.5, 1, 1.5, 2, 3, 4, 6];

export function WorldMap({ game, onClose }: { game: Game; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState(() => ({ ...game.mapHome(), s: 2 }));
  const viewRef = useRef(view);
  viewRef.current = view;
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);

  // draw now, and again a few times a second so people and bosses move on it
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const draw = () => {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      game.drawWorldMap(cv, viewRef.current);
    };
    draw();
    const iv = setInterval(draw, 250);
    return () => clearInterval(iv);
  }, [game, view]);

  const zoom = (dir: number, at?: { x: number; y: number }) => {
    const v = viewRef.current, i = ZOOMS.findIndex((z) => z >= v.s), next = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (i < 0 ? ZOOMS.length - 1 : i) + dir))] ?? v.s;
    if (next === v.s) return;
    const cv = ref.current;
    if (at && cv) { // keep the point under the cursor where it is
      const r = cv.getBoundingClientRect(), mx = at.x - r.left - r.width / 2, my = at.y - r.top - r.height / 2;
      const tx = v.cx + mx / v.s, ty = v.cy + my / v.s;
      setView({ cx: tx - mx / next, cy: ty - my / next, s: next });
    } else setView({ ...v, s: next });
  };
  const realm = game.realm;

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-black/80 p-3 backdrop-blur-sm animate-[panelIn_0.16s_ease-out]" role="dialog" aria-label="World map" data-testid="world-map">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="font-display text-2xl">Map</h2>
        <span className="rounded-md border border-[#a45cff]/60 bg-[#a45cff]/15 px-2 py-0.5 text-sm text-[#e2c4ff]" data-testid="map-realm">{REALM_NAME[realm]}</span>
        <span className="hidden text-xs text-white/50 md:inline">Drag to move · wheel to zoom · black is unexplored · your team's exploring shows here too</span>
        <span className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => zoom(-1)} aria-label="Zoom out" className="h-8 w-8 rounded-md border border-white/20 bg-black/50 text-lg transition-colors hover:border-[#a45cff]">−</button>
          <span className="w-12 text-center text-xs text-white/60" data-testid="map-zoom">{view.s}×</span>
          <button type="button" onClick={() => zoom(1)} aria-label="Zoom in" className="h-8 w-8 rounded-md border border-white/20 bg-black/50 text-lg transition-colors hover:border-[#a45cff]">+</button>
          <button type="button" onClick={() => setView({ ...game.mapHome(), s: view.s })} className="rounded-md border border-white/20 bg-black/50 px-3 py-1 text-sm transition-colors hover:border-[#a45cff]" data-testid="map-center">Centre on me</button>
          <button type="button" onClick={onClose} aria-label="Close map" className="rounded-md px-2 py-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white">✕</button>
        </span>
      </div>
      <canvas ref={ref} className="min-h-0 w-full flex-1 cursor-grab rounded-xl border border-white/15 active:cursor-grabbing" style={{ imageRendering: "pixelated" }} data-testid="map-canvas"
        onWheel={(e) => zoom(e.deltaY > 0 ? -1 : 1, { x: e.clientX, y: e.clientY })}
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy }; }}
        onPointerMove={(e) => { const d = drag.current; if (d) setView((v) => ({ ...v, cx: d.cx - (e.clientX - d.x) / v.s, cy: d.cy - (e.clientY - d.y) / v.s })); }}
        onPointerUp={() => { drag.current = null; }} />
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-white/70">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full border-2 border-[#a45cff] bg-white align-middle" />You</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-[#5fd4ff] align-middle" />Teammates</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rotate-45 bg-[#c084ff] align-middle" />Gates and rifts</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rotate-45 bg-[#ffd27a] align-middle" />Villages, houses, camps</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rotate-45 bg-[#e8e2d0] align-middle" />Ruins, caves, other places</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 bg-[#7dffa0] align-middle" />People</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-[#ff3b5c] align-middle" />Boss</span>
      </div>
    </div>
  );
}
