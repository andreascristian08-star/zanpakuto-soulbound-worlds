// Awakening trials: reaching a form's level no longer awakens it by itself; it opens a trial in the player's own
// Inner World. Everything about the trial comes from the character's power (its element, its name, a temperament
// drawn from it) and race: the place, the hazards, the echoes that fight there, the spirit's look, voice and words.
// Plain data and pure helpers; the engine runs the trial (Game.enterTrial and friends).
import type { Element } from "./zanpakuto";
import type { FormId, Power, Race } from "./races";
import type { Look } from "./look";

// tile ids (as in engine.ts)
const T = { DIRT: 1, GRASS: 2, STONE: 3, SAND: 12, SANDSTONE: 13, SNOW: 14, ICE: 15, QUARTZ: 18, DARK: 20, BRICK: 23, GLASS: 26, ICEBRICK: 29, DEEPBRICK: 31, SHARDBLOCK: 33, CRYSTALBLOCK: 34, QUARTZBLOCK: 37, WHITEWALL: 51 } as const;

export type Hazard = "embers" | "frost" | "lightning" | "gust" | "tide" | "dark" | "mirror" | "poison" | "rocks" | "drain";
export type Deco = "city" | "islands" | "spires" | "garden" | "ruins" | "snowfield" | "swamp" | "battlefield" | "dunes" | "cathedral";
export interface Theme {
  id: string; name: string;
  /** Sky from top to horizon, and the colour of the far shapes. */ sky: [string, string]; far: string;
  /** The floor and what lies under it. */ ground: number; under: number;
  deco: Deco; hazard: Hazard; mote: string;
  /** How much light the place holds (0..1) and its tint. */ light: number; tint: [number, number, number];
}
/** A Soul Reaper's Inner World is shaped by the blade's element. */
const REAPER_THEMES: Record<Element, Theme> = {
  fire: { id: "pyre", name: "The Burning Field", sky: ["#2a0606", "#a8361a"], far: "#3a0d08", ground: T.DEEPBRICK, under: T.STONE, deco: "battlefield", hazard: "embers", mote: "#ff9a3a", light: 0.85, tint: [40, 6, 0] },
  ice: { id: "snowfield", name: "The Endless Snow", sky: ["#2a3d5a", "#cfe3f5"], far: "#8aa6c4", ground: T.SNOW, under: T.ICE, deco: "snowfield", hazard: "frost", mote: "#ffffff", light: 0.95, tint: [10, 20, 40] },
  lightning: { id: "stormplain", name: "The Storm Plateau", sky: ["#0d0f24", "#3d3a6a"], far: "#1f1d3a", ground: T.STONE, under: T.DARK, deco: "spires", hazard: "lightning", mote: "#ffe14d", light: 0.7, tint: [10, 10, 30] },
  wind: { id: "skyislands", name: "The Floating Sky", sky: ["#4a8ad8", "#d8f2ff"], far: "#ffffff", ground: T.GRASS, under: T.DIRT, deco: "islands", hazard: "gust", mote: "#9dffb0", light: 1, tint: [0, 10, 20] },
  water: { id: "drowned", name: "The Drowned City", sky: ["#082038", "#2f6f8f"], far: "#103a55", ground: T.QUARTZBLOCK, under: T.STONE, deco: "city", hazard: "tide", mote: "#3fa0ff", light: 0.8, tint: [0, 10, 30] },
  dark: { id: "darkcity", name: "The City Without Dawn", sky: ["#050308", "#1d1230"], far: "#0e0a18", ground: T.BRICK, under: T.DARK, deco: "city", hazard: "dark", mote: "#6b3cff", light: 0.5, tint: [14, 4, 28] },
  light: { id: "garden", name: "The Quiet Garden", sky: ["#f2c8e0", "#fff4fa"], far: "#e8a8c8", ground: T.GRASS, under: T.DIRT, deco: "garden", hazard: "mirror", mote: "#ffd6f2", light: 1, tint: [20, 10, 16] },
  poison: { id: "mire", name: "The Rotting Mire", sky: ["#14081e", "#3c2448"], far: "#241030", ground: T.DIRT, under: T.DARK, deco: "swamp", hazard: "poison", mote: "#b45cff", light: 0.65, tint: [16, 4, 24] },
  earth: { id: "ruins", name: "The Fallen Fortress", sky: ["#3a2c1c", "#c9a05a"], far: "#5a4228", ground: T.SANDSTONE, under: T.STONE, deco: "ruins", hazard: "rocks", mote: "#c9a05a", light: 0.9, tint: [24, 14, 4] },
  blood: { id: "crimson", name: "The Crimson Waste", sky: ["#1a0206", "#6a0a18"], far: "#2a0408", ground: T.DEEPBRICK, under: T.DARK, deco: "battlefield", hazard: "drain", mote: "#ff2347", light: 0.7, tint: [30, 0, 6] },
};
/** A Hollow's instinct lives in a white desert under a black sky; a Quincy's awakening in a hall of blue light. */
export function themeFor(race: Race, power: Power): Theme {
  const base = REAPER_THEMES[power.element];
  if (race === "hollow") return { ...base, id: `instinct-${power.element}`, name: "The Hunger Beneath", sky: ["#020104", "#12091c"], far: "#e8e4dc", ground: T.SAND, under: T.SANDSTONE, deco: "dunes", light: 0.6, tint: [8, 2, 14] };
  if (race === "quincy") return { ...base, id: `reishi-${power.element}`, name: "The Hall of Gathered Light", sky: ["#061428", "#2a5a8a"], far: "#bfe9ff", ground: T.ICEBRICK, under: T.QUARTZ, deco: "cathedral", light: 0.9, tint: [0, 10, 30] };
  return base;
}

// ---------- the spirit's temperament, look and voice ----------
export type Persona = "proud" | "calm" | "mocking" | "wild" | "gentle" | "stern";
const PERSONAS: Persona[] = ["proud", "calm", "mocking", "wild", "gentle", "stern"];
export function hashOf(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; }
export const personaOf = (power: Power) => PERSONAS[hashOf(power.id) % PERSONAS.length] ?? "calm";
/** Voice: pitch and pace by temperament (and a deeper, rougher voice for a Hollow's instinct). */
export function voiceOf(race: Race, persona: Persona): { pitch: number; rate: number } {
  const v: Record<Persona, { pitch: number; rate: number }> = { proud: { pitch: 0.7, rate: 0.9 }, calm: { pitch: 0.9, rate: 0.82 }, mocking: { pitch: 1.3, rate: 1.1 }, wild: { pitch: 1.1, rate: 1.25 }, gentle: { pitch: 1.5, rate: 0.85 }, stern: { pitch: 0.5, rate: 0.8 } };
  const b = v[persona];
  return race === "hollow" ? { pitch: Math.max(0.05, b.pitch * 0.35), rate: b.rate * 0.85 } : b;
}
const HAIRS: Record<Element, string[]> = {
  fire: ["#e8712a", "#b3202c", "#1a1a22"], ice: ["#e9e9f0", "#9fe8ff", "#2f6f8f"], lightning: ["#f1d67a", "#e9e9f0", "#1a1a22"], wind: ["#3fae6a", "#e9e9f0", "#7a4a2a"],
  water: ["#2f6f8f", "#1a1a22", "#9fe8ff"], dark: ["#1a1a22", "#3d2a55", "#e9e9f0"], light: ["#ff8fc0", "#f1d67a", "#e9e9f0"], poison: ["#3d2a55", "#3fae6a", "#1a1a22"],
  earth: ["#7a4a2a", "#1a1a22", "#c9a05a"], blood: ["#b3202c", "#1a1a22", "#e9e9f0"],
};
const SKIN = ["#f1c9a5", "#e0b08a", "#c68a5e", "#8d5a3a", "#f4e2d6", "#d8d0e0"];
/** How the spirit looks: its own hair, clothes and gear, drawn on the same base model as everyone. A later trial
 *  shows a fuller form (a cloak, a mask piece). */
export function spiritLook(race: Race, power: Power, tier: number, robe: string): Look {
  const h = hashOf(power.id + race), hairs = HAIRS[power.element];
  const gear = race === "hollow" ? ["jawmask"] : race === "quincy" ? ["tearmarks"] : [];
  if (tier >= 2) gear.push(race === "hollow" ? "hornhelm" : race === "quincy" ? "cape" : "maskside");
  if (tier >= 3) gear.push("cape");
  if (h % 3 === 0 && race !== "hollow") gear.push("scarf");
  return { hair: race === "hollow" ? "#e9e9f0" : hairs[h % hairs.length] ?? "#1a1a22", style: (h >> 3) % 4, skin: race === "hollow" ? "#f4f2ee" : SKIN[(h >> 6) % SKIN.length] ?? "#f1c9a5", robe, sash: tier >= 3 ? "#ffd23c" : "#f2f2f2", gear, outfit: race === "hollow" ? 5 : race === "quincy" ? 4 : tier >= 2 ? 1 : 0 };
}

// ---------- what each trial asks ----------
export interface TrialDef {
  form: FormId; race: Race; tier: number;
  /** Echo waves before the duel: how many in each. */ waves: number[];
  /** The spirit's life and how hard it presses; whether it can only really be hurt while its posture is broken (proof of mastery). */
  spiritHp: number; spiritPower: number; mastery: boolean;
  /** Seconds between hazards. */ hazardEvery: number;
  title: string;
}
export const TRIALS: Record<FormId, TrialDef> = {
  shikai: { form: "shikai", race: "reaper", tier: 1, waves: [3, 4], spiritHp: 420, spiritPower: 1, mastery: false, hazardEvery: 6, title: "Hear the Name" },
  bankai: { form: "bankai", race: "reaper", tier: 2, waves: [4, 5, 5], spiritHp: 1800, spiritPower: 2.2, mastery: true, hazardEvery: 4, title: "Bring the Spirit to Its Knees" },
  true: { form: "true", race: "reaper", tier: 3, waves: [5, 6, 6], spiritHp: 4200, spiritPower: 3.4, mastery: true, hazardEvery: 3, title: "The Blade's First Shape" },
  res: { form: "res", race: "hollow", tier: 1, waves: [3, 4], spiritHp: 450, spiritPower: 1, mastery: false, hazardEvery: 6, title: "Feed the Instinct" },
  segunda: { form: "segunda", race: "hollow", tier: 2, waves: [4, 5, 5], spiritHp: 1900, spiritPower: 2.2, mastery: true, hazardEvery: 4, title: "Devour What You Were" },
  voll: { form: "voll", race: "quincy", tier: 1, waves: [3, 4], spiritHp: 400, spiritPower: 1, mastery: false, hazardEvery: 6, title: "Gather the Light" },
  schrift: { form: "schrift", race: "quincy", tier: 2, waves: [4, 5, 5], spiritHp: 1700, spiritPower: 2.2, mastery: true, hazardEvery: 4, title: "Read Your Letter" },
};
/** Steps of a trial: 0 the call (open, not entered), 1 the echoes, 2 the duel. Passed: done. */
export const STEP = { called: 0, echoes: 1, duel: 2 } as const;

/** What the spirit is called before it gives its name. */
export function spiritTitle(race: Race) { return race === "reaper" ? "Your zanpakuto's spirit" : race === "hollow" ? "Your instinct" : "The light in your blood"; }
export const HAZARD_NAME: Record<Hazard, string> = { embers: "falling embers", frost: "freezing ground", lightning: "lightning strikes", gust: "howling gusts", tide: "a rising tide", dark: "a smothering dark", mirror: "mirrored echoes", poison: "pools of rot", rocks: "falling stones", drain: "a thirst that drinks your life" };

// ---------- words ----------
export type Moment = "call" | "enter" | "wave" | "duel" | "half" | "win" | "lose" | "retry";
const W: Record<Persona, Partial<Record<Moment, string[]>>> = {
  proud: { call: ["Can you hear me?", "Still deaf... How long must I wait for you?", "Come to me. If you dare."], enter: ["So you finally came.", "Look around. This is your soul."], wave: ["These are your doubts. Cut them down.", "Weak. Again."], duel: ["Now face me.", "Prove you are worthy of my name."], half: ["Better. But not enough!"], win: ["Hmph. You have earned it."], lose: ["Pathetic. Come back when you are ready."], retry: ["Back again? Good. I hate quitters."] },
  calm: { call: ["Can you hear me?", "Listen... beneath the noise.", "I have been waiting a long time."], enter: ["Welcome. Breathe.", "Everything here is you."], wave: ["Do not hurry. Watch.", "Each of these is a fear you carry."], duel: ["Then let us see each other clearly.", "Draw."], half: ["You are starting to listen."], win: ["You heard me. Now say my name."], lose: ["Rest. The road waits."], retry: ["Again, then. Calmly."] },
  mocking: { call: ["Hey. Hey! Can you hear me?", "You look so serious out there. Ha!", "Come play. I'm bored."], enter: ["Ta-da! Like my place?", "Took you long enough."], wave: ["Oops, more of them!", "You call that a swing?"], duel: ["My turn! Try not to cry.", "Catch me if you can."], half: ["Okay, okay, that one stung."], win: ["Fine, fine. You win. This time."], lose: ["Down already? Boring!"], retry: ["You came back! I knew you missed me."] },
  wild: { call: ["Can you hear me?!", "Let me OUT!", "Fight! Fight me!"], enter: ["FINALLY!", "No more waiting! Fight!"], wave: ["More! Tear them apart!", "Faster! FASTER!"], duel: ["Now YOU! Come on!", "Don't hold back!"], half: ["HA! That's it! More!"], win: ["Yes... YES! We're one now!"], lose: ["Too slow! Get up next time!"], retry: ["Round two! I've been dying for this!"] },
  gentle: { call: ["Can you hear me?", "Please... listen to me.", "I am right here. I always was."], enter: ["You came. Thank you.", "Don't be afraid of this place."], wave: ["These shadows hurt you once. Let them go.", "You can do it."], duel: ["I have to test you. Forgive me.", "Show me your resolve."], half: ["You are stronger than you know."], win: ["You heard me. Call me, and I will answer."], lose: ["It is all right. Come back to me."], retry: ["I'm glad you returned."] },
  stern: { call: ["Can you hear me?", "Answer.", "You are not listening."], enter: ["Stand up straight.", "This place is your discipline."], wave: ["Again. Without hesitation.", "Your form is sloppy."], duel: ["Defend yourself.", "Show me control."], half: ["Adequate. Continue."], win: ["Acceptable. You may use my name."], lose: ["Insufficient. Train."], retry: ["You return. Begin."] },
};
const HOLLOW_W: Partial<Record<Moment, string[]>> = { call: ["...hungry...", "Can you hear me? I'm so hungry.", "Let me out. Let me EAT."], enter: ["Here we are. Just us.", "Smell that? Fear. Yours."], wave: ["Devour them!", "More... more..."], duel: ["Now I eat YOU.", "Only one of us gets to be the real one."], half: ["You bite back. Good."], win: ["Fine... we hunt together now."], lose: ["Tasty. Come back fatter."], retry: ["You came back to feed me."] };
const QUINCY_W: Partial<Record<Moment, string[]>> = { call: ["Can you hear me? The light in your blood...", "Your ancestors are watching.", "Gather it. All of it."], enter: ["This is the light you carry.", "Every Quincy who came before stood here."], wave: ["Strike them down. Waste nothing.", "Gather the reishi of the fallen."], duel: ["Show me your bow.", "Hold nothing back."], half: ["Your aim steadies."], win: ["The light accepts you."], lose: ["Your light wavers. Return."], retry: ["Again. The light is patient."] };
/** The spirit's lines for a moment: its temperament's own, a Hollow's or a Quincy's, with its element in them, and
 *  more as the trials go on (a later trial knows the earlier ones). Hybrids hear the other blood stir too. */
export function linesFor(race: Race, power: Power, moment: Moment, tier: number, tries: number, hybrid: boolean): string[] {
  const persona = personaOf(power);
  const pool = race === "hollow" ? HOLLOW_W : race === "quincy" ? QUINCY_W : W[persona];
  let lines = [...(pool[moment] ?? W[persona][moment] ?? [])];
  const el = power.element;
  if (moment === "enter") lines.push(EL_LINE[el]);
  if (moment === "win") lines.push(race === "reaper" ? `My name is ${power.name}!` : race === "hollow" ? `Call our name: ${power.name}!` : `Your power: ${power.name}${power.second ? ` — "${power.second}"` : ""}!`);
  if (tier >= 2 && moment === "duel") lines.unshift(race === "reaper" ? "You think Shikai is enough? Bring me to my knees, then." : race === "hollow" ? "You wore my shape. Now become something more." : "Your wings are not your letter. Read it.");
  if (tier >= 3 && moment === "enter") lines.unshift("So. You have come to see what I truly am.");
  if (moment === "retry" && tries >= 3) lines.push("How many times will you fall? ...As many as it takes, I suppose.");
  if (hybrid && moment === "enter") lines.push(race === "hollow" ? "Something else lives in you. I can smell it." : race === "reaper" ? "There is another power beside me. It does not frighten me." : "Your blood is mixed. The light still answers.");
  return lines;
}
const EL_LINE: Record<Element, string> = {
  fire: "Everything here burns. So do you.", ice: "Cold, isn't it? That's how you keep your heart.", lightning: "Hear the storm? It never stops.", wind: "Up here nothing holds you down.",
  water: "This city drowned long ago. Only the tide remains.", dark: "There is no dawn here. There never was.", light: "Sit. The flowers do not mind you.", poison: "Breathe slowly. The air here bites.",
  earth: "These walls stood for a thousand years. Then they fell.", blood: "Every step here costs something.",
};
