// The sound of the place: biome music that gives way to bosses, weather and water, muffled caves, and sounds that never pile up.
import { describe, expect, it } from "vitest";
import { Ambience } from "../game/audio";
import { Game, WW } from "../game/engine";
import { REGION, regionBiome, regionStart, type LBiome } from "../game/biomes";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice: Dice = { all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4 };
const make = () => { const c = buildCharacter("reaper", dice); const g = new Game(fakeCanvas(), primaryOf(c), 4242, undefined, undefined, c); g.paused = false; g.enemies = []; return g; };
const goTo = (g: Game, b: LBiome) => { let k = Math.ceil((WW + 400) / REGION); while (regionBiome(4242, k) !== b) k++; const x = Math.round((regionStart(4242, k) + regionStart(4242, k + 1)) / 2); g.p.x = x * 16; g.p.y = ((g.topAt(x) ?? 60) - 2) * 16; return x; };
/** A stand-in for the browser's audio: counts notes started. */
function fakeAC() {
  let started = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = () => ({ connect() {}, gain: param(), frequency: param(), Q: param(), detune: param(), pan: param(), type: "", start() { started++; }, stop() {}, buffer: null, loop: false, playbackRate: param() });
  const ac = { currentTime: 0, sampleRate: 8000, destination: {}, createGain: node, createOscillator: node, createBiquadFilter: node, createStereoPanner: node, createBufferSource: node,
    createBuffer: (_c: number, n: number) => ({ getChannelData: () => new Float32Array(n) }) };
  return { ac: ac as unknown as AudioContext, started: () => started, tick: (t: number) => { ac.currentTime = t; } };
}

describe("the sound of the place", () => {
  it("each biome has its own music; night changes the town; caves deepen; a boss takes over", () => {
    const g = make();
    const scenes = new Set<string>();
    for (const b of ["town", "bamboo", "mountain", "coast", "village", "cemetery", "corruption", "river", "plains", "forest"] as LBiome[]) { goTo(g, b); g.time = 0.5; scenes.add(g.scene()); }
    expect(scenes.size).toBe(10);
    goTo(g, "town"); g.time = 0.95; expect(g.scene()).toBe("townnight");
    g.p.y += 30 * 16; expect(g.scene()).toBe("cave");
    g.p.y += 80 * 16; expect(g.scene()).toBe("deepcave");
    goTo(g, "town"); g.time = 0.5; const e = g.mkEnemy("hollow", g.p.x + 100, g.p.y); e.boss = "kyoru"; e.kind = "kyoru";
    expect(g.scene()).toBe("kyoru");
  });
  it("hears rain, water close by, how deep the player is, and steps back when someone speaks", () => {
    const g = make(); goTo(g, "river");
    let env = g.soundEnv(1);
    expect(env.water).toBeGreaterThan(0);
    g.weather = { ...g.weather, rain: 1 }; g.dialog = { kind: "talk", id: "x" };
    env = g.soundEnv(1);
    expect(env.rain).toBeGreaterThan(0.9); expect(env.duck).toBe(true);
    g.dialog = null; g.p.y += 40 * 16; expect(g.soundEnv(1).depth).toBeGreaterThan(30);
  });
  it("one shared set of layers, and the same nearby sound never plays twice inside its pause", () => {
    const f = fakeAC(), a = new Ambience();
    a.tick(f.ac, "forest", false, 0.016);
    const layers = f.started();
    for (let i = 0; i < 100; i++) a.tick(f.ac, i % 2 ? "town" : "cemetery", false, 0.001); // place changes retune, never add layers
    const afterSwitch = f.started();
    expect(afterSwitch - layers).toBeLessThan(10); // a handful of notes at most, no new layers
    const before = f.started();
    for (let i = 0; i < 20; i++) a.spot(f.ac, "bell", 0.2, 1);
    expect(f.started() - before).toBeLessThanOrEqual(2); // one bell (two partials)
    f.tick(10); a.spot(f.ac, "bell", 0.2, 1);
    expect(f.started() - before).toBeLessThanOrEqual(4);
  });
});
