// A character drawn exactly as in the game (look.ts spritePix: the base model, outlined), for menus:
// the character creator's preview (which plays the animations) and the portraits of the people you talk to.
import { useEffect, useRef, useState } from "react";
import { POSE_FRAMES, spritePix, type BodyOpts, type Look, type Pose } from "./look";

export function CharSprite({ look, opts = { arm: true }, pose, scale = 4, crop, label, testid }: {
  look: Look; opts?: BodyOpts; pose: Pose; scale?: number; label: string; testid?: string | undefined;
  /** Show only these rows of the sprite (head-top is 0): e.g. [-10, 20] for a portrait. */
  crop?: [number, number] | undefined;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sp = spritePix(look, opts, pose), y0 = crop ? sp.oy + crop[0] : 0, h = crop ? crop[1] - crop[0] : sp.h;
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext("2d");
    if (!cv || !c) return;
    c.clearRect(0, 0, cv.width, cv.height);
    c.putImageData(new ImageData(sp.data, sp.w, sp.h), 0, -y0);
  });
  return <canvas ref={ref} width={sp.w} height={h} role="img" aria-label={label} data-testid={testid} style={{ width: sp.w * scale, height: h * scale, imageRendering: "pixelated" }} />;
}

/** The creator's preview: plays idle, walk, attack, ranged and jump in turn, like the reference sheet. */
const SHOW: Pose["mode"][] = ["idle", "walk", "attack", "ranged", "jump", "hurt"];
export function AnimatedSprite({ look, scale = 4, testid }: { look: Look; scale?: number; testid?: string | undefined }) {
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), 150); return () => clearInterval(t); }, []);
  const per = 12, m = SHOW[Math.floor(tick / per) % SHOW.length]!, f = tick % POSE_FRAMES[m];
  return (
    <div className="flex flex-col items-center">
      <CharSprite look={look} pose={{ mode: m, phase: 0, t: 0, frame: f }} scale={scale} crop={[-5, 30]} label="Your character" testid={testid} />
      <span className="text-xs capitalize text-muted-foreground">{m}</span>
    </div>
  );
}
