// Weather: from the seed, day, hour and the place's climate, so everyone in one place sees the same sky.
import { describe, expect, it } from "vitest";
import { seasonOf, spellKind, weatherAt, lightningAt, type Climate, type Season } from "../game/weather";
import { Game, WW } from "../game/engine";
import { REGION, regionBiome, regionStart } from "../game/biomes";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice: Dice = { all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4 };
const make = () => { const c = buildCharacter("reaper", dice); const g = new Game(fakeCanvas(), primaryOf(c), 4242, undefined, undefined, c); g.paused = false; g.enemies = []; return g; };
const share = (cl: Climate, k: string) => { let n = 0; for (let i = 0; i < 4000; i++) if (spellKind(7, cl, i) === k) n++; return n / 4000; };

describe("weather", () => {
  it("one sky over the Living World: every biome has the same weather, shown its own way", () => {
    const biomes: Climate[] = ["forest", "plains", "town", "mountain", "bamboo", "coast", "village", "cemetery", "river", "living"];
    for (const season of ["spring", "summer", "autumn"] as const) for (let slot = 0; slot < 400; slot++) {
      const k = spellKind(7, "forest", slot, season);
      for (const b of biomes) expect(spellKind(7, b, slot, season)).toBe(k);
      // the snowfields: rain falls as snow, heavy rain and storms as heavy snow
      expect(spellKind(7, "snow", slot, season)).toBe(k === "rain" ? "snow" : k === "heavy" || k === "storm" ? "heavysnow" : k);
      // the desert: wind lifts sand, and only light rain ever falls
      expect(spellKind(7, "desert", slot, season)).toBe(k === "wind" ? "sand" : k === "heavy" || k === "storm" ? "rain" : k);
      expect(spellKind(7, "corruption", slot, season)).toBe(k === "storm" ? "spirit" : k);
    }
  });
  it("seasons follow the real calendar and change the sky: snow in winter, more sun in summer, more fog and wind in autumn", () => {
    expect(seasonOf(new Date(Date.UTC(2026, 11, 20)))).toBe("winter");
    expect(seasonOf(new Date(Date.UTC(2027, 1, 28)))).toBe("winter");
    expect(seasonOf(new Date(Date.UTC(2027, 2, 1)))).toBe("spring");
    expect(seasonOf(new Date(Date.UTC(2027, 6, 15)))).toBe("summer");
    expect(seasonOf(new Date(Date.UTC(2027, 9, 31)))).toBe("autumn");
    const share = (cl: Climate, k: string, season: Season) => { let n = 0; for (let i = 0; i < 4000; i++) if (spellKind(7, cl, i, season) === k) n++; return n / 4000; };
    expect(share("forest", "rain", "winter") + share("forest", "heavy", "winter")).toBe(0); // it snows instead
    expect(share("forest", "snow", "winter")).toBeGreaterThan(0.15);
    expect(share("desert", "snow", "winter") + share("desert", "heavysnow", "winter")).toBe(0); // never on the dunes
    expect(share("forest", "clear", "summer")).toBeGreaterThan(share("forest", "clear", "autumn") + 0.1);
    expect(share("forest", "fog", "autumn")).toBeGreaterThan(share("forest", "fog", "summer") * 3);
    for (const season of ["spring", "summer", "autumn", "winter"] as const) expect(share("snow", "rain", season) + share("snow", "heavy", season)).toBe(0); // the snowfields never thaw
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
    expect(g.weather).toEqual(weatherAt(4242, "cemetery", g.day, g.time, g.season()));
    g.seasonPin = "winter"; g.updateWeather(); expect(g.snapshot().season).toBe("Winter");
    let k2 = Math.ceil((WW + 400) / REGION); while (regionBiome(4242, k2) !== "desert") k2++;
    const atDesert = ((regionStart(4242, k2) + regionStart(4242, k2 + 1)) / 2) * 16;
    for (let day = 1; day < 40; day++) { g.day = day; g.p.x = atDesert; g.updateWeather(); const a = g.weather.kind; g.p.x = ((regionStart(4242, k) + regionStart(4242, k + 1)) / 2) * 16; g.updateWeather(); const b = g.weather.kind; expect(a === b || (a === "sand" && b === "wind") || (a === "rain" && (b === "snow" || b === "heavysnow")) || (a === "clear" && b === "clear")).toBe(true); }
    expect(g.snapshot().weather.name).toBeTruthy();
  });
});

describe("seasons on the land", () => {
  it("trees change with the seasons: autumn colours, bare and snowy in winter; evergreens keep their needles", async () => {
    const { paintCrown, leafColors } = await import("../game/trees");
    const colours = (k: Parameters<typeof paintCrown>[0], s: Parameters<typeof paintCrown>[3]) => { const p = paintCrown(k, 6, 1, s), set = new Set<string>(); for (let i = 0; i < p.data.length; i += 4) if (p.data[i + 3]) set.add(`${p.data[i]},${p.data[i + 1]},${p.data[i + 2]}`); return set; };
    expect([...colours("oak", "autumn")].some((c) => c === "196,90,34")).toBe(true); // #c45a22
    expect([...colours("oak", "summer")].some((c) => c === "196,90,34")).toBe(false);
    expect(colours("oak", "winter").has("255,255,255")).toBe(true);
    expect(leafColors("oak", "winter")).toEqual([]); expect(leafColors("pine", "winter").length).toBeGreaterThan(0);
    expect(colours("pine", "winter").has("255,255,255")).toBe(true);
  });
  it("every player sees the same season and weather in a place", () => {
    const a = make(), b = make();
    for (const g of [a, b]) { g.day = 7; g.time = 0.3; g.updateWeather(); }
    expect(a.season()).toBe(b.season()); expect(a.weather).toEqual(b.weather);
  });
});
