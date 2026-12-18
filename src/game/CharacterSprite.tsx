import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { IDLE, spritePix, type Look } from "./look";
import type { Race } from "./races";

type Props = ComponentPropsWithoutRef<"canvas"> & { look: Look; race?: Race };

// Show the engine's complete idle frame in the creator, dialogue and People journal.
// NPCs carry their own accessories in look.gear, independent of the player's race.
export function CharacterSprite({ look, race, ...props }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const sp = spritePix(look, race ? { races: [race] } : {}, IDLE);
    canvas.width = sp.w;
    canvas.height = sp.h;
    canvas.getContext("2d")?.putImageData(new ImageData(sp.data, sp.w, sp.h), 0, 0);
  }, [look, race]);
  return (
    <canvas
      {...props}
      ref={ref}
      role="img"
      style={{ ...props.style, imageRendering: "pixelated" }}
    />
  );
}
