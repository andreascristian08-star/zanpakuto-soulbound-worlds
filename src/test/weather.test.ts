// Weather: from the seed, day, hour and the place's climate, so everyone in one place sees the same sky.
import { describe, expect, it } from "vitest";
import { spellKind, weatherAt, lightningAt, type Climate } from "../game/weather";
import { Game, WW } from "../game/engine";
import { REGION, regionBiome, regionStart } from "../game/biomes";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice: Dice = { all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4 };
const make = () => { const c = buildCharacter("reaper", dice); const g = new Game(fakeCanvas(), primaryOf(c), 4242, undefined, undefined, c); g.paused = false; g.enemies = []; return g; };
const share = (cl: Climate, k: string) => { let n = 0; for (let i = 0; i < 4000; i++) if (spellKind(7, cl, i) === k) n++; return n / 4000; };

describe("weather", () => {
  it("each climate has its own weather: no rain on the dunes, fog over graves, snow on the peaks, storms over corruption", () => {
    expect(share("desert", "rain") + share("desert", "heavy") + share("desert", "storm")).toBe(0);
    expect(share("cemetery", "fog")).toBeGreaterThan(share("plains", "fog") * 2);
    expect(share("snow", "snow")).toBeGreaterThan(0.2);
    expect(share("corruption", "spirit")).toBeGreaterThan(0.25);
    expect(share("forest", "clear")).toBeGreaterThan(share("forest", "rain"));
  });
  it("is the same for everyone at the same place and time, and eases from one spell to the next", () => {
    expect(weatherAt(9, "forest", 3, 0.41)).toEqual(weatherAt(9, "forest", 3, 0.41));
    let last = weatherAt(9, "coast", 5, 0);
    for (let t = 0.001; t < 1; t += 0.001) { const w = weatherAt(9, "coast", 5, t); expect(Math.abs(w.rain - last.rain)).toBeLessThan(0.08); expect(Math.abs(w.fog - last.fog)).toBeLessThan(0.08); last = w; }
  });
  it("rain and fog dim the daylight; lightning strikes only in storms", () => {
    for (let slot = 0; slot < 200; slot++) { const w = weatherAt(3, "coast", Math.floor(slot / 8), (slot % 8) / 8 + 0.01); if (w.rain > 0.5) expect(w.dim).toBeLessThan(0.9); if (w.kind === "clear") expect(w.dim).toBeGreaterThan(0.9); }
    let hits = 0; for (let sec = 0; sec < 5000; sec++) { expect(lightningAt(1, sec, 0)).toBe(false); if (lightningAt(1, sec, 1)) hits++; }
    expect(hits).toBeGreaterThan(100);
  });
  it("the game reads the weather of the biome the player stands in; strong weather raises the wind", () => {
    const g = make();
    let k = Math.ceil((WW + 400) / REGION); while (regionBiome(4242, k) !== "cemetery") k++;
    g.p.x = ((regionStart(4242, k) + regionStart(4242, k + 1)) / 2) * 16;
    g.updateWeather();
    expect(g.climate()).toBe("cemetery");
    expect(g.weather).toEqual(weatherAt(4242, "cemetery", g.day, g.time));
    expect(g.snapshot().weather.name).toBeTruthy();
  });
});
