// Weather: what the sky does. It comes from the world's seed, the day and the hour (both shared in a multiplayer
// world) and the real season: the Living World has one sky over every biome, shown a little differently by the place
// (snow instead of rain on the snowfields and in winter, sand in the desert), so everyone sees the same weather.
// Each three-hour spell has its own weather; spells ease into each other. Nothing here touches the canvas.
import type { LBiome } from "./biomes";

export type WeatherKind = "clear" | "rain" | "heavy" | "fog" | "wind" | "storm" | "snow" | "heavysnow" | "spirit" | "sand";
export const WEATHER_NAME: Record<WeatherKind, string> = { clear: "Clear", rain: "Rain", heavy: "Heavy rain", fog: "Fog", wind: "Strong wind", storm: "Thunderstorm", snow: "Snowfall", heavysnow: "Heavy snow", spirit: "Spiritual storm", sand: "Sandstorm" };
export type Climate = LBiome | "living" | "hueco" | "soul";

// ---------- seasons: the real ones, from today's date (northern hemisphere, the same for every player) ----------
export type Season = "spring" | "summer" | "autumn" | "winter";
export const SEASON_NAME: Record<Season, string> = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" };
/** The season of a real date: spring March–May, summer June–August, autumn September–November, winter December–February (UTC). */
export function seasonOf(d: Date): Season { const m = d.getUTCMonth(); return m >= 2 && m <= 4 ? "spring" : m >= 5 && m <= 7 ? "summer" : m >= 8 && m <= 10 ? "autumn" : "winter"; }

/** The Living World has one sky: the same weather in every biome at the same time, more of it in some seasons. */
const SEASON_SKY: Record<Season, [WeatherKind, number][]> = {
  spring: [["clear", 5], ["rain", 3], ["heavy", 0.8], ["fog", 1], ["wind", 1], ["storm", 0.6]],
  summer: [["clear", 8], ["rain", 1], ["heavy", 0.5], ["fog", 0.3], ["wind", 0.8], ["storm", 1.2]],
  autumn: [["clear", 4], ["rain", 2.5], ["heavy", 1], ["fog", 2.2], ["wind", 2.2], ["storm", 0.6]],
  winter: [["clear", 4], ["rain", 3], ["heavy", 1], ["fog", 2], ["wind", 1.5], ["storm", 0.2]],
};
/** The other realms keep skies of their own. */
const REALM_SKY: Record<"hueco" | "soul", [WeatherKind, number][]> = { hueco: [["clear", 7], ["sand", 2], ["wind", 1]], soul: [["clear", 7], ["rain", 1], ["wind", 1]] };
/** How the one sky shows in a place: rain falls as snow in the snow biome (and everywhere but the desert in winter),
 *  the desert's wind lifts sand and its rain is only ever light, and storms over corruption turn spiritual. */
export function localKind(k: WeatherKind, climate: Climate, season: Season): WeatherKind {
  if (climate === "hueco" || climate === "soul") return k;
  if (climate === "desert") return k === "wind" ? "sand" : k === "heavy" || k === "storm" ? "rain" : k;
  if (climate === "corruption" && k === "storm") return "spirit";
  if (climate === "snow" || season === "winter") return k === "rain" ? "snow" : k === "heavy" || k === "storm" ? "heavysnow" : k;
  return k;
}
export interface WeatherNow { kind: WeatherKind; rain: number; snow: number; fog: number; wind: number; storm: number; spirit: number; sand: number; dim: number }

function hash(seed: number, a: number) {
  let h = Math.imul(seed ^ 0x6a09e667, 0x9e3779b1) ^ Math.imul(a + 0x3c6ef372, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const pickW = (list: [WeatherKind, number][], u: number): WeatherKind => { const tot = list.reduce((s, [, w]) => s + w, 0); let a = u * tot; for (const [v, w] of list) { a -= w; if (a < 0) return v; } return "clear"; };
/** The sky's weather for one spell (8 to a day): in the Living World the same for every biome, then shown locally. */
export function spellKind(seed: number, climate: Climate, slot: number, season: Season = "summer"): WeatherKind {
  const list = climate === "hueco" || climate === "soul" ? REALM_SKY[climate] : SEASON_SKY[season];
  return localKind(pickW(list, hash(seed + 404, slot)), climate, season);
}
const amounts = (k: WeatherKind) => ({
  rain: k === "rain" ? 0.55 : k === "heavy" ? 1 : k === "storm" ? 0.9 : 0, snow: k === "snow" ? 0.55 : k === "heavysnow" ? 1 : 0,
  fog: k === "fog" ? 1 : k === "heavy" ? 0.25 : k === "heavysnow" ? 0.35 : k === "spirit" ? 0.3 : 0,
  wind: k === "wind" ? 1 : k === "storm" ? 0.8 : k === "heavy" ? 0.5 : k === "heavysnow" ? 0.75 : k === "sand" ? 1 : k === "snow" ? 0.3 : 0.15, storm: k === "storm" ? 1 : 0, spirit: k === "spirit" ? 1 : 0, sand: k === "sand" ? 1 : 0,
});
/** The weather now: the current spell, easing over the last eighth of it into the next one. */
export function weatherAt(seed: number, climate: Climate, day: number, time: number, season: Season = "summer"): WeatherNow {
  const pos = (day * 8 + time * 8), slot = Math.floor(pos), f = pos - slot;
  const a = spellKind(seed, climate, slot, season), b = spellKind(seed, climate, slot + 1, season), k = f > 0.85 ? (f - 0.85) / 0.15 : 0, e = k * k * (3 - 2 * k);
  const A = amounts(a), B = amounts(b), mix = (x: number, y: number) => x * (1 - e) + y * e;
  const w: WeatherNow = { kind: e > 0.5 ? b : a, rain: mix(A.rain, B.rain), snow: mix(A.snow, B.snow), fog: mix(A.fog, B.fog), wind: mix(A.wind, B.wind), storm: mix(A.storm, B.storm), spirit: mix(A.spirit, B.spirit), sand: mix(A.sand, B.sand), dim: 1 };
  w.dim = 1 - w.rain * 0.22 - w.snow * 0.12 - w.fog * 0.12 - w.storm * 0.12 - w.spirit * 0.1;
  return w;
}
/** Whether lightning strikes in this second of a storm (the same second for everyone). */
export function lightningAt(seed: number, seconds: number, storm: number) { return storm > 0.5 && hash(seed + 909, Math.floor(seconds)) < 0.09 * storm; }
