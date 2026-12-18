import { describe, expect, it } from "vitest";
import { IDLE, POSE_FRAMES, spritePix, type Pose } from "../game/look";
import { LookSchema } from "../game/net/protocol";
import { RACES } from "../game/races";
import { initialLooks, randomAppearance, WARDROBE } from "../game/wardrobe";

describe("race wardrobes", () => {
  it("keeps older characters and rejects unsupported or oversized accessory lists", () => {
    const { gear, ...legacy } = initialLooks().reaper;
    expect(LookSchema.parse(legacy)).toEqual(legacy);
    expect(LookSchema.safeParse({ ...legacy, gear: ["unknown"] }).success).toBe(false);
    expect(LookSchema.safeParse({ ...legacy, gear: Array(5).fill("cape") }).success).toBe(false);
  });
  for (const race of RACES) {
    const w = WARDROBE[race];
    it(race + " only rolls cosmetics from its own wardrobe", () => {
      for (let i = 0; i < 50; i++) {
        const look = randomAppearance(race);
        expect(look.gear?.every((piece) => Object.hasOwn(w.layers, piece))).toBe(true);
        expect(w.robes).toContain(look.robe);
        expect(w.sashes).toContain(look.sash);
      }
    });
    it(
      race + " preserves all presets across the network and keeps outlines inside every frame",
      () => {
        const sprites = new Set<string>();
        for (const { look } of w.designs) {
          expect(LookSchema.parse(look)).toEqual(look);
          const sprite = spritePix(look, { races: [race] }, IDLE);
          sprites.add(sprite.data.join());
          for (const mode of Object.keys(POSE_FRAMES) as Pose["mode"][]) {
            for (let frame = 0; frame < POSE_FRAMES[mode]; frame++) {
              const { w, h, data } = spritePix(look, { races: [race] }, { ...IDLE, mode, frame });
              let count = 0,
                cropped = false;
              for (let i = 0; i < w * h; i++) {
                if (!data[i * 4 + 3]) continue;
                count++;
                if (i < w || i >= w * (h - 1) || i % w === 0 || i % w === w - 1) cropped = true;
              }
              expect(count).toBeGreaterThan(0);
              expect(cropped, mode + " " + frame).toBe(false);
            }
          }
        }
        expect(sprites.size).toBe(w.designs.length);
      },
    );
  }
});
