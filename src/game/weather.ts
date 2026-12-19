// Weather: what the sky does at a place and time. It comes from the world's seed, the day and the hour (both shared
// in a multiplayer world), and the climate of the place, so players in the same place always see the same weather.
// Each three-hour spell has its own weather; spells ease into each other. Nothing here touches the canvas.
import type { LBiome } from "./biomes";

export type WeatherKind = "clear" | "rain" | "heavy" | "fog" | "wind" | "storm" | "snow" | "spirit" | "sand";
export const WEATHER_NAME: Record<WeatherKind, string> = { clear: "Clear", rain: "Rain", heavy: "Heavy rain", fog: "Fog", wind: "Strong wind", storm: "Thunderstorm", snow: "Snowfall", spirit: "Spiritual storm", sand: "Sandstorm" };
export type Climate = LBiome | "living" | "hueco" | "soul";
const CLIMATE: Record<Climate, [WeatherKind, number][]> = {
  living: [["clear", 5], ["rain", 2], ["heavy", 0.7], ["fog", 1], ["wind", 1.2], ["storm", 0.5]],
  forest: [["clear", 5], ["rain", 2.2], ["heavy", 0.8], ["fog", 1.4], ["wind", 1], ["storm", 0.5]],
  plains: [["clear", 6], ["rain", 1.6], ["wind", 1.8], ["storm", 0.6], ["fog", 0.6]],
  town: [["clear", 5], ["rain", 2], ["heavy", 0.7], ["wind", 0.8], ["storm", 0.4], ["fog", 0.5]],
  mountain: [["clear", 4], ["wind", 2.5], ["fog", 2], ["rain", 1], ["storm", 0.6], ["snow", 0.8]],
  bamboo: [["clear", 4], ["rain", 2], ["fog", 2], ["wind", 0.8]],
  coast: [["clear", 4], ["rain", 2], ["heavy", 1], ["wind", 2], ["storm", 1], ["fog", 1]],
  village: [["clear", 4], ["fog", 2], ["rain", 1.5], ["wind", 1.2], ["storm", 0.5]],
  cemetery: [["fog", 3], ["clear", 3], ["rain", 1.5], ["wind", 0.6]],
  corruption: [["spirit", 3], ["clear", 2], ["storm", 1.5], ["fog", 1]],
  river: [["clear", 5], ["rain", 2.2], ["fog", 1.5], ["heavy", 0.6]],
  snow: [["clear", 4], ["snow", 3], ["wind", 1.5], ["fog", 1]],
  desert: [["clear", 7], ["sand", 1.6], ["wind", 1.5]],
  hueco: [["clear", 7], ["sand", 2], ["wind", 1]],
  soul: [["clear", 7], ["rain", 1], ["wind", 1]],
};
export interface WeatherNow { kind: WeatherKind; rain: number; snow: number; fog: number; wind: number; storm: number; spirit: number; sand: number; dim: number }

function hash(seed: number, a: number) {
  let h = Math.imul(seed ^ 0x6a09e667, 0x9e3779b1) ^ Math.imul(a + 0x3c6ef372, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const pickW = (list: [WeatherKind, number][], u: number): WeatherKind => { const tot = list.reduce((s, [, w]) => s + w, 0); let a = u * tot; for (const [v, w] of list) { a -= w; if (a < 0) return v; } return "clear"; };
/** The weather of one spell (8 to a day) for a climate. */
export function spellKind(seed: number, climate: Climate, slot: number): WeatherKind { return pickW(CLIMATE[climate], hash(seed + 404, slot)); }
const amounts = (k: WeatherKind) => ({
  rain: k === "rain" ? 0.55 : k === "heavy" ? 1 : k === "storm" ? 0.9 : 0, snow: k === "snow" ? 1 : 0, fog: k === "fog" ? 1 : k === "heavy" ? 0.25 : k === "spirit" ? 0.3 : 0,
  wind: k === "wind" ? 1 : k === "storm" ? 0.8 : k === "heavy" ? 0.5 : k === "sand" ? 1 : k === "snow" ? 0.35 : 0.15, storm: k === "storm" ? 1 : 0, spirit: k === "spirit" ? 1 : 0, sand: k === "sand" ? 1 : 0,
});
/** The weather now: the current spell, easing over the last eighth of it into the next one. */
export function weatherAt(seed: number, climate: Climate, day: number, time: number): WeatherNow {
  const pos = (day * 8 + time * 8), slot = Math.floor(pos), f = pos - slot;
  const a = spellKind(seed, climate, slot), b = spellKind(seed, climate, slot + 1), k = f > 0.85 ? (f - 0.85) / 0.15 : 0, e = k * k * (3 - 2 * k);
  const A = amounts(a), B = amounts(b), mix = (x: number, y: number) => x * (1 - e) + y * e;
  const w: WeatherNow = { kind: e > 0.5 ? b : a, rain: mix(A.rain, B.rain), snow: mix(A.snow, B.snow), fog: mix(A.fog, B.fog), wind: mix(A.wind, B.wind), storm: mix(A.storm, B.storm), spirit: mix(A.spirit, B.spirit), sand: mix(A.sand, B.sand), dim: 1 };
  w.dim = 1 - w.rain * 0.22 - w.fog * 0.12 - w.storm * 0.12 - w.spirit * 0.1;
  return w;
}
/** Whether lightning strikes in this second of a storm (the same second for everyone). */
export function lightningAt(seed: number, seconds: number, storm: number) { return storm > 0.5 && hash(seed + 909, Math.floor(seconds)) < 0.09 * storm; }
