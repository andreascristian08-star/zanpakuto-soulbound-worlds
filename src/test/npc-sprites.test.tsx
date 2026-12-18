import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { expect, it, vi } from "vitest";
import { CharacterSprite } from "../game/CharacterSprite";
import { IDLE, spritePix } from "../game/look";
import { NPCS } from "../game/story";

it("shows every NPC's full in-world idle frame and accessories in portraits", () => {
  const putImageData = vi.fn();
  const context = vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue({ putImageData } as unknown as CanvasRenderingContext2D);
  vi.stubGlobal(
    "ImageData",
    class {
      constructor(
        public data: Uint8ClampedArray,
        public width: number,
        public height: number,
      ) {}
    },
  );
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    expect(NPCS.length).toBeGreaterThan(0);
    for (const npc of NPCS) {
      const frame = spritePix(npc.look, {}, { ...IDLE, frame: 0 });
      flushSync(() => root.render(<CharacterSprite look={npc.look} aria-label={npc.name} />));
      const canvas = container.querySelector("canvas")!;
      expect(canvas.getAttribute("aria-label")).toBe(npc.name);
      expect([canvas.width, canvas.height]).toEqual([frame.w, frame.h]);
      expect(putImageData).toHaveBeenLastCalledWith(
        expect.objectContaining({ data: frame.data, width: frame.w, height: frame.h }),
        0,
        0,
      );
    }
  } finally {
    root.unmount();
    context.mockRestore();
    vi.unstubAllGlobals();
  }
});
