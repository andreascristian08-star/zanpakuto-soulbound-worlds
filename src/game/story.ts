// Story data: realms, bosses, people, quests and lore. Everything here is plain data plus small pure
// helpers, so a new boss, person, quest or realm is added by appending an entry, not by editing the engine.
import { RECURRING, RECURRING_QUESTS } from "./recurring";
import type { Item } from "./engine";
import { outfitFor, type Look } from "./look";
import type { Race } from "./races";
import { weave } from "./racestory";

export type Realm = "living" | "hueco" | "soul";
export type BossId = "menos" | "kyoru" | "fischer" | "living4" | "vasto";
export type SiteKind = "house" | "sky" | "cave" | "ruin" | "deepruin" | "rift" | "camp" | "village" | "gate" | "hall" | "barracks" | "lab" | "arrival" | "senkaimon";
export type Foe = "hollow" | "flyer" | "leaper" | "caster" | "menos" | "adjuchas" | "brute" | "swordsman" | "fishbone" | "rift" | "any";

/** A condition on story progress. Every field given must hold. */
export interface Cond {
  boss?: BossId; quest?: string; realm?: Realm; met?: string;
  /** The player's soul carries this race (a hybrid carries two). */
  race?: Race;
  /** The player is a hybrid (true) or of one race only (false). */
  hybrid?: boolean;
  /** The player has awakened this transformation (shikai, bankai, res, segunda, voll, schrift...). */
  form?: string;
  /** The player is transformed right now. */
  released?: boolean;
  /** At least one of these holds. */
  any?: Cond[];
  /** The player has found this (a place, a biome "biome:<id>", a discovery "rem@<biome>"). */
  found?: string;
}
export interface StoryState {
  quests: Record<string, { s: "active" | "done"; n: number }>;
  bosses: BossId[]; lore: string[]; met: string[]; known: string[]; realms: Realm[]; found: string[];
  /** Carved tablets this player has read, by the tablet's place in the world. */
  tabs: string[];
  /** Kept current by the engine (not story progress): the player's races, the one they chose, the forms they have
   *  awakened, and the form they are in now (""), so people and quests can answer to who the player is. */
  races?: Race[]; pick?: Race; forms?: string[]; form?: string;
}
export const newStory = (): StoryState => ({ quests: {}, bosses: [], lore: [], met: [], known: [], realms: ["living"], found: [], tabs: [] });
export const holds = (s: StoryState, c?: Cond): boolean =>
  !c || ((!c.boss || s.bosses.includes(c.boss)) && (!c.quest || s.quests[c.quest]?.s === "done") && (!c.realm || s.realms.includes(c.realm)) && (!c.met || s.met.includes(c.met))
    && (!c.race || (s.races ?? ["reaper"]).includes(c.race)) && (c.hybrid === undefined || ((s.races?.length ?? 1) > 1) === c.hybrid)
    && (!c.form || (s.forms ?? []).includes(c.form)) && (c.released === undefined || !!s.form === c.released)
    && (!c.found || s.found.includes(c.found)) && (!c.any || c.any.some((a) => holds(s, a))));

// ---------------------------------------------------------------- realms
export interface RealmDef { name: string; blurb: string; via: Item | null; needs?: Cond; discover: string; lore?: string }
export const REALMS: Record<Realm, RealmDef> = {
  living: { name: "The Living World", blurb: "Forests, peaks and pale dunes where the living and the dead brush past each other.", via: null, discover: "" },
  // Hueco Mundo opens with a Garganta Key: its `needs` is set below to the last Living World boss that exists
  hueco: { name: "Hueco Mundo", blurb: "An endless white desert under a sky that never sees the sun. Home of the Hollows.", via: "gkey", needs: { boss: "fischer" },
    discover: "The tear your Garganta Key opened seals behind you. White sand, a black sky, and a moon that does not move.", lore: "desert" },
  // Soul Society opens only through its gates, the Senkaimon standing in each world
  soul: { name: "Soul Society", blurb: "The Seireitei: white walls, tiled roofs and the thirteen squads who guard the cycle of souls.", via: null, needs: { boss: "vasto" },
    discover: "Paper doors slide open onto stone paths and falling petals. You stand before the Seireitei.", lore: "seireitei" },
};
export const REALM_ORDER: Realm[] = ["living", "hueco", "soul"];

// ---------------------------------------------------------------- bosses
/** Bosses are fought in this order. Change hp/dmg/attack numbers here; the engine reads them when the boss appears. */
export interface BossDef {
  id: BossId; name: string; title: string; realm: Realm; kind: "grande" | "boss" | "kyoru" | "fischer";
  /** The item that calls it, or null when the story brings it (Grand Fischer comes to you as a girl). */
  summon: Item | null;
  /** A slot kept for a boss whose details have not been written yet: it is skipped by the order rules until filled in. */
  reserved?: boolean;
  /** The place it must be called at (a site tag): its arena. */
  at?: string; atName?: string;
  needs?: Cond; night?: boolean; surface?: boolean;
  hp: number; dmg: number; xp: number; atk: Record<string, number>;
  hint: string; intro: string; defeat: string; lines?: string[]; drops: [Item, number][]; lore?: string;
  /** Living World bosses: the one fragment only this boss leaves behind. Four of them make a Garganta Key. */
  fragment?: Item;
  /** Spoken lines by moment (intro, combat, cero, hurt, low, defeat, and for Grand Fischer phase2 / change1 / change2). */
  voice?: Partial<Record<"intro" | "combat" | "cero" | "hurt" | "low" | "defeat" | "phase2" | "change1" | "change2", string[]>>;
  /** Named bosses keep exactly this life whatever the party size (the owner's numbers). */
  fixedHp?: boolean;
}
export const BOSSES: BossDef[] = [
  {
    id: "menos", fragment: "frag_menos", name: "Menos Grande", title: "The giant behind the sky", realm: "living", kind: "grande", summon: "bait",
    needs: { quest: "rift" }, night: true, surface: true,
    // contact 8, stomp 15, Cero 8 every half second inside the beam
    hp: 500, dmg: 8, xp: 400, fixedHp: true, atk: { speed: 24, ceroCharge: 1.5, ceroTime: 2.6, ceroDmg: 8, ceroTick: 0.5, stompDmg: 15, summons: 0, rest: 2.2 },
    hint: "Hollow Bait draws it out. It can only tear through the sky at night, above ground.",
    intro: "The sky splits open. A white mask leans through the tear... the Menos Grande has come!",
    defeat: "The Menos Grande crumbles into light. The tear it came through leads somewhere.",
    drops: [["gillian", 1], ["core", 4], ["crystal", 10], ["mask", 12]], lore: "menos_fall",
  },
  {
    id: "kyoru", fragment: "frag_kyoru", name: "Kyoru", title: "The Arrancar who stepped through", realm: "living", kind: "kyoru", summon: "beacon",
    at: "living:rift", atName: "the scorched crater",
    // 350 life; sword hits do 20; each travelling slash does 20, flies 20 blocks and stands 7 blocks tall
    hp: 350, dmg: 0, xp: 600, fixedHp: true, atk: { slashDmg: 20, slashLen: 20, slashHigh: 7, slashSpeed: 520, dash: 720, windup: 0.3, rest: 0.35, swordDmg: 20, dashDmg: 12, ceroDmg: 14, crossDmg: 22, entrance: 3.6 },
    hint: "The sky stayed thin where the Menos Grande leaned on it. Light an Arrancar Beacon at the scorched crater and something with a sword will answer.",
    intro: "A seam opens in the air above the crater. A man in white steps out, already bored. \"So you are what killed the Gillian.\"",
    defeat: "Kyoru looks at the hole in his chest as if he had forgotten it. \"Faster than me. Huh.\" He comes apart like ash.",
    lines: ["Too slow.", "Over here.", "Is that all a Menos is worth?", "Keep up."],
    voice: {
      intro: ["So... you're the one who summoned me?", "Try to keep up.", "Let's see how long you last."],
      combat: ["Too slow!", "You couldn't even follow that?", "Come on! Fight back!", "You saw that coming? Impressive.", "Let's make this interesting."],
      cero: ["Cero!", "Disappear!", "Let's see you dodge this!"],
      hurt: ["Tch... lucky hit.", "You're starting to annoy me."],
      low: ["Enough playing around!", "I haven't even started!"],
      defeat: ["Impossible...", "This isn't over..."],
    },
    drops: [["fang", 1], ["core", 2], ["crystal", 12], ["mask", 10]], lore: "kyoru_fall",
  },
  {
    id: "fischer", fragment: "frag_fischer", name: "Grand Fischer", title: "The angler of souls", realm: "living", kind: "fischer", summon: null,
    at: "living:village", atName: "the empty village",
    // phase 1: 700 life, charge 25, falling Ceros 40 after exactly 1 s of warning. phase 2: 900 life, sword 8 a slash, same Ceros
    hp: 700, dmg: 0, xp: 1200, fixedHp: true, atk: { hp2: 900, chargeDmg: 25, chargeWind: 0.7, chargeSpeed: 560, ceroDmg: 40, ceroWarn: 1, ceros: 4, swordDmg: 8, swordReach: 70, cine: 5.2, girlCine: 4.8, shotDmg: 14 },
    hint: "After Kyoru falls, a girl is seen standing alone in the empty village. Only those who can see spirits can see her.",
    intro: "The girl's smile splits too wide. Fur and bone pour out of her like water from a cracked jar. \"You can see me. Then you are mine.\"",
    defeat: "Grand Fischer's sword breaks first, then the rest of him. For a moment a great many quiet faces look out of the dust, and are gone.",
    lines: ["Fifty years, and none of you learn.", "Shall I wear someone you miss?", "Run. It seasons the meat."],
    voice: {
      combat: ["You should have kept walking.", "You were foolish to trust me.", "Now... show me what you're capable of.", "You cannot escape me!", "Come closer!"],
      phase2: ["Now you understand.", "You thought that was my true form?", "Your struggle is meaningless.", "Let us finish this.", "You will not leave here alive."],
      change1: ["Did you really believe that I was helpless?"],
      change2: ["You have seen only a fraction of my power."],
    },
    drops: [["lure", 1], ["core", 5], ["crystal", 20], ["mask", 16]], lore: "fischer_fall",
  },
  {
    id: "living4", fragment: "frag_living4", name: "???", title: "The fourth shadow", realm: "living", kind: "boss", summon: null, reserved: true,
    hp: 1, dmg: 0, xp: 0, atk: {}, hint: "The stones count a fourth. Its name has been cut away.", intro: "", defeat: "", drops: [],
  },
  {
    id: "vasto", name: "Vasto Lorde", title: "King of the white desert", realm: "hueco", kind: "boss", summon: "horn",
    hp: 3200, dmg: 34, xp: 2500, atk: {},
    hint: "It answers only a Hollow King's Horn, and only on its own sands.",
    intro: "A crushing reiatsu descends... the Vasto Lorde has come!",
    defeat: "The Vasto Lorde is purified! It left a Hogyoku Fragment.",
    drops: [["hogyoku", 1], ["core", 2], ["crystal", 15], ["mask", 20]], lore: "vasto_fall",
  },
];
/** Bosses that can actually be fought, in story order (reserved slots are left out until they are written). */
export const BOSS_ORDER = () => BOSSES.filter((b) => !b.reserved);
export const bossById = (id: BossId) => BOSSES.find((b) => b.id === id);
/** What still stands between the player and summoning this boss, in order. Empty when it can be fought. */
export function bossBlockers(s: StoryState, b: BossDef): string[] {
  const out: string[] = [];
  for (const e of BOSS_ORDER()) { if (e.id === b.id) break; if (!s.bosses.includes(e.id)) out.push(`Defeat ${e.kind === "grande" || e.kind === "boss" ? "the " : ""}${e.name}`); }
  if (b.reserved) out.push("This enemy has not shown itself yet");
  if (!holds(s, b.needs)) out.push(condText(b.needs));
  if (!s.realms.includes(b.realm)) out.push(`Reach ${REALMS[b.realm].name}`);
  return out;
}

// ---------------------------------------------------------------- lore
export interface LoreDef { id: string; title: string; text: string; when?: Cond }
export const LORE: LoreDef[] = [
  { id: "gate1", title: "The gate that is not a door", text: "Soul Society does not let the living walk in. It raised these Senkaimon at the places where the boundary is thinnest, and sealed them. They open for one who has felled the king of the white desert, and for no one else. No key forged in this world will turn them." },
  { id: "gate2", title: "A warning in two hands", text: "The upper lines are formal: THIS GATE IS THE PROPERTY OF THE GOTEI 13. Below, scratched in a hurry: \"Tried a Garganta Key on it. Nothing. Tried a hammer. Worse than nothing.\"" },
  { id: "gate3", title: "Three gates, one road", text: "There are three gates in this world, the stone says, and all three lead to the same stone path outside the Seireitei's west wall. Whoever carved this had walked to all of them, and drawn a little map. The map is gone." },
  { id: "gate4", title: "The way home", text: "A gate stands here so that those who came from the Living World can return to it. The Seireitei is generous with exits. It is the entrances it guards." },
  { id: "worlds", title: "Three worlds", text: "The Living World is where souls are born. Soul Society is where they rest. Hueco Mundo is where the ones who lost their way go to feed. Soul reapers keep the three in balance." },
  { id: "hollows", title: "What a Hollow is", text: "A soul left too long with its regrets loses its heart. A hole opens in its chest and a white mask grows over what it was. A zanpakuto does not kill a Hollow: it washes it clean and sends it on." },
  { id: "rift", title: "Scorched ground", text: "The earth here is fused black. Something pressed against the sky from the other side until it cracked. Whatever it was, it was tall enough to look down on the treetops." },
  { id: "menos", title: "The Menos Grande", text: "Hundreds of starving Hollows devour each other until one body holds them all: a Menos Grande. It wears black, hides behind a white mask, and fires a blast called a Cero." },
  { id: "menos_fall", title: "After the giant", text: "A Menos never comes alone. If one could reach the Living World, the wall between the worlds is thinning, and the tear it used can be opened again from this side.", when: { boss: "menos" } },
  { id: "kyoru_fall", title: "The man in white", text: "He was an Arrancar: a Hollow that tore off its own mask and took a sword and a human shape. Someone is making them, and sending the unfinished ones across to test the wall.", when: { boss: "kyoru" } },
  { id: "fischer_fall", title: "The angler's lure", text: "For fifty years it fished with a lure shaped like a child, taking only those who could see her. When its mask came away it did not die: it found a sword instead. Hollows are learning to become something else.", when: { boss: "fischer" } },
  { id: "balance", title: "Stone of the first reapers", text: "\"For every soul sent on, one returns. Should the scales tip, the worlds will fold into one another.\" The carving is older than any building nearby." },
  { id: "konso", title: "The burial rite", text: "A carving of a sword hilt pressed to a forehead. Konso: the rite that sends a wandering soul to Soul Society before it can turn Hollow." },
  { id: "village", title: "The empty village", text: "Bowls still on the tables. Nobody ran: they simply stopped being here. Hollows do not leave bodies behind." },
  { id: "king", title: "The one above", text: "\"The king sleeps so that the three worlds may stay apart. Do not wake him.\" Someone has scratched the last line out.", when: { boss: "vasto" } },
  { id: "desert", title: "The white desert", text: "Hueco Mundo has no day. The sand is the dust of masks, the trees are quartz, and everything that lives here eats something else that lives here." },
  { id: "arrancar", title: "Arrancar", text: "A Hollow that tears off its own mask becomes an Arrancar: it gains a sword and a human face, and sometimes remembers how to be kind." },
  { id: "forest", title: "The Menos Forest", text: "Under the sand the quartz trees grow thick, and the Menos gather there in the dark by the hundreds. A soul reaper who falls in rarely climbs out." },
  { id: "noches", title: "Las Noches", text: "\"Here a lord of Hollows built a roof so that he might hang a false sun under it.\" The domed palace on the horizon has been empty for a long time." },
  { id: "vasto_fall", title: "The Hogyoku fragment", text: "The Vasto Lorde was guarding it. A splinter of something that grants what the heart nearby wants most. No Hollow made this.", when: { boss: "vasto" } },
  { id: "seireitei", title: "The Seireitei", text: "The Court of Pure Souls. Thirteen squads, each with a captain, sworn to guard the cycle. The walls are Sekkiseki: reiatsu cannot pass through them." },
  { id: "gotei", title: "The Thirteen Court Guard Squads", text: "Each squad has its duty: the Fourth heals, the Twelfth researches, the First commands. The Head Captain has held them together for a thousand years." },
  { id: "sokyoku", title: "Words on the wall", text: "\"What was sealed beneath the court was sealed by all thirteen. It will take fewer to let it out.\" The plaster around the carving is newer than the rest.", when: { boss: "vasto" } },
];
export const loreById = (id: string) => LORE.find((l) => l.id === id);
/** Stone tablets found in each realm show these, in order. */
export const TABLETS: Record<Realm, string[]> = { living: ["balance", "konso", "king"], hueco: ["noches", "forest", "arrancar"], soul: ["sokyoku", "gotei"] };

// ---------------------------------------------------------------- quests
export type Objective =
  | { kind: "kill"; foe: Foe; n: number; realm?: Realm }
  | { kind: "collect"; item: Item; n: number }
  | { kind: "visit"; place: string }
  | { kind: "boss"; boss: BossId }
  | { kind: "talk" }
  | { kind: "deliver"; item: Item }
  /** Awaken a transformation (shikai, bankai, res, segunda, voll, schrift). */
  | { kind: "form"; form: string; name: string }
  /** Reach a biome of the Living World. */
  | { kind: "biome"; biome: string }
  /** Do something n times after taking the quest: clear breaches, beat elites, read tablets, discover remnants. */
  | { kind: "count"; what: "breach" | "elite" | "tablet" | "remnant"; n: number }
  /** Discover something left behind in a biome. */
  | { kind: "find"; biome: string }
  /** Set foot in a realm. */
  | { kind: "realm"; realm: Realm };
/** What a quest becomes for one race: its own name, words, goal and reward. */
export type QuestVariant = Partial<Pick<QuestDef, "title" | "desc" | "goal" | "offer" | "done" | "reward" | "obj">>;
export interface QuestDef {
  id: string; npc: string; title: string; desc: string; goal: string; obj: Objective;
  /** Who to report to when it is not the giver. */
  to?: string;
  /** Show the way to the place in the quest tracker. */
  guide?: boolean;
  when?: Cond; offer: string; done: string; reward: [Item, number][]; lore?: string; knows?: string[];
  /** The quest as each race hears it (title, words, goal, reward); `hybrid` for souls with two natures. */
  as?: Partial<Record<Race | "hybrid", QuestVariant>>;
}
/** A quest in the words of this player's race (a hybrid's own version first, then the race they chose, then their other). */
export function localQuest(q: QuestDef, s: StoryState): QuestDef {
  if (!q.as) return q;
  const races = s.races ?? ["reaper"], order: (Race | "hybrid")[] = [...(races.length > 1 ? ["hybrid" as const] : []), ...(s.pick ? [s.pick] : []), ...races];
  const v = order.map((k) => q.as?.[k]).find(Boolean);
  return v ? { ...q, ...v } : q;
}
export const QUESTS: QuestDef[] = [
  { id: "rift", npc: "urahara", title: "A Tear in the Sky", desc: "Something scorched the ground not far from here. Find the crater and see what did it.", goal: "Find the scorched crater", obj: { kind: "visit", place: "living:rift" }, guide: true,
    offer: "My instruments keep twitching toward a patch of burnt ground. I would go myself, but the shop won't mind itself. Take a look for me?",
    done: "Fused black, you say? Then it is what I feared: a Menos Grande has been leaning on the sky. Better we choose when it comes through. Here: this is how Hollow Bait is made.",
    reward: [["shard", 8], ["torch", 10]], lore: "menos" },
  { id: "giant", npc: "urahara", title: "The Giant Behind the Sky", desc: "Make Hollow Bait and use it above ground at night. Put down what answers.", goal: "Defeat the Menos Grande", obj: { kind: "boss", boss: "menos" }, when: { quest: "rift" },
    offer: "Craft the bait, wait for nightfall, stand under open sky and crush it in your hand. Then try very hard not to stand in front of its mouth.",
    done: "You actually did it. Take this sigil: with the giant's mask it will hold a Garganta open. The white desert is on the other side.",
    reward: [["sigil", 1], ["elixir", 2]], lore: "menos_fall" },
  { id: "friend", npc: "urahara", title: "A Friend in High Places", desc: "Yoruichi keeps a house on an island in the sky. Climb up and say hello.", goal: "Find Yoruichi on her sky island", obj: { kind: "talk" }, to: "yoruichi",
    offer: "An old friend of mine lives above the clouds. Follow the wooden steps up. She likes people who do not look down.",
    done: "Kisuke sent you? Then you climbed all that way for a hello. Hello. Have some candy.", reward: [["candy", 3]], knows: ["yoruichi"] },
  { id: "second", npc: "yoruichi", title: "Step Like Lightning", desc: "There is a second island up here, long abandoned. Reach it.", goal: "Reach the abandoned sky island", obj: { kind: "visit", place: "living:skyruin" },
    offer: "You climb well enough. There is another island, with nobody on it and no steps I would trust. Show me you can get there.",
    done: "Good feet. This thread is spun from reishi: no Hollow drops it and no rock holds it. Somebody will make you something fine out of it.", reward: [["thread", 1], ["candy", 3]] },
  { id: "pride", npc: "uryu", title: "Pride of the Quincy", desc: "Purify a dozen Hollows. Uryu is keeping count.", goal: "Defeat 12 Hollows", obj: { kind: "kill", foe: "any", n: 12 },
    offer: "A soul reaper. Wonderful. Let us see whether you are any use: a dozen Hollows. I will know if you lie.",
    done: "Twelve. Adequate. Take these, and do not thank me.", reward: [["shard", 12], ["elixir", 2]] },
  { id: "lunch", npc: "orihime", title: "Lunch for Sado", desc: "Carry Orihime's parcel to Sado, who trains in a cave underground.", goal: "Bring the parcel to Sado", obj: { kind: "deliver", item: "parcel" }, to: "chad",
    offer: "Sado has been training underground for days and I just know he is not eating! Could you take him this? It is red bean paste and leek. And a little wasabi.",
    done: "...From Inoue. Thank you. I will eat it. All of it. Here, I found these while digging.", reward: [["crystal", 6], ["candy", 2]], knows: ["chad"] },
  { id: "weight", npc: "chad", title: "The Weight Below", desc: "Sado wants Spirit Crystals from the deep to test his arm against.", goal: "Bring 8 Spirit Crystals", obj: { kind: "collect", item: "crystal", n: 8 },
    offer: "My arm changes when Hollows are near. I want to understand it. Bring me crystals from deep down. Eight.",
    done: "These hum when I hold them. Good. Abuelo taught me to repay a kindness. This thread came from someone who is gone now.", reward: [["thread", 1]] },
  { id: "memento", npc: "isshin", title: "Something Left Behind", desc: "Old ruins sometimes hold a Lost Memento. Bring one back.", goal: "Find a Lost Memento in a ruin", obj: { kind: "collect", item: "relic", n: 1 },
    offer: "People leave things in old places. Bring me a memento from a ruin, will you? Call it a doctor's curiosity.",
    done: "Ha! Look at that. Older than it looks, like me. For your trouble.", reward: [["elixir", 3], ["crystal", 5]] },
  { id: "ruins", npc: "tessai", title: "Echoes in Stone", desc: "Find an old ruin standing on the surface.", goal: "Discover an ancient ruin", obj: { kind: "visit", place: "living:ruin" },
    offer: "There are stones in this land carved by the first soul reapers. Find one and read it, and you will fight with a clearer head.",
    done: "You read it? Then you know what is at stake. Take these.", reward: [["candy", 4], ["shard", 10]] },
  { id: "tag", npc: "nel", title: "Eternal Tag", desc: "The Adjuchas prowling the dunes keep chasing Nel. Thin them out.", goal: "Defeat 6 Adjuchas", obj: { kind: "kill", foe: "adjuchas", n: 6 },
    offer: "Nel is playing eternal tag! But the big white ones don't play nice. If you made six of them go away, Nel could stop running. Pwease?",
    done: "They're gone! Nel found this fluttering by. It doesn't belong here. Maybe it wants to go home with you.", reward: [["butterfly", 1], ["elixir", 2]], lore: "arrancar" },
  { id: "graves", npc: "ashido", title: "Graves of the Menos Forest", desc: "Ashido marks his fallen friends with Moonstone. Bring him ten.", goal: "Bring 10 Moonstone", obj: { kind: "collect", item: "moon", n: 10 },
    offer: "My squad fell down here a long time ago. I mark where each of them lies. I have run out of stone.",
    done: "That is all of them marked. A Hell Butterfly found me once and I could not follow it. Take it. And this thread, from my captain's sash.", reward: [["butterfly", 1], ["thread", 1]], lore: "forest" },
  { id: "outpost", npc: "pesche", title: "The Great Desert Survey", desc: "Find a ruin out on the white sands.", goal: "Discover a ruin in Hueco Mundo", obj: { kind: "visit", place: "hueco:ruin" },
    offer: "I, Pesche, am surveying this desert! It is very large and I am very busy. Find me a ruin so I can say I found it.",
    done: "Magnificent work by me! Your share of the glory.", reward: [["moon", 6], ["candy", 3]] },
  { id: "bigones", npc: "dondo", title: "Too Many Big Ones", desc: "Purify three of the huge horned brutes trampling the camp.", goal: "Defeat 3 Fishbone brutes", obj: { kind: "kill", foe: "fishbone", n: 3 },
    offer: "The big ones keep steppin' on our camp, don'tcha know! Three of 'em. Three!",
    done: "No more steppin'! Take these, we got lots, don'tcha know.", reward: [["core", 2], ["crystal", 8]] },
  { id: "greeting", npc: "jidanbo", title: "A Proper Greeting", desc: "City manners: present yourself to the Head Captain in the great hall.", goal: "Speak with the Head Captain", obj: { kind: "talk" }, to: "yamamoto",
    offer: "In the city we have rules! A guest greets the master of the house. The Head Captain sits in the great hall at the centre.",
    done: "The gatekeeper sent you. Then you have manners, at least.", reward: [["elixir", 2]], knows: ["yamamoto"] },
  { id: "trial", npc: "yamamoto", title: "Trial of the Head Captain", desc: "Huge Hollows gather outside the walls at night. Cut down ten.", goal: "Defeat 10 Huge Hollows", obj: { kind: "kill", foe: "brute", n: 10 },
    offer: "You walked through a gate that was not opened for you. Prove you are a soul reaper and not a thief. Ten of the beasts outside my walls.",
    done: "Hm. This seal marks you as one who may bear arms within the court. It cannot be bought and it cannot be found.", reward: [["seal", 1]], lore: "gotei" },
  { id: "medicine", npc: "unohana", title: "Medicine for the Fourth", desc: "The Fourth Squad needs Spirit Crystals for its remedies.", goal: "Bring 10 Spirit Crystals", obj: { kind: "collect", item: "crystal", n: 10 },
    offer: "Our stores are low and the wounded do not wait. Ten crystals would be a kindness.",
    done: "Thank you. Do take care of yourself out there. I would so hate to see you in my ward.", reward: [["thread", 1], ["elixir", 4]] },
  { id: "specimen", npc: "mayuri", title: "Specimen Retrieval", desc: "Mayuri wants two Lost Mementos for study.", goal: "Bring 2 Lost Mementos", obj: { kind: "collect", item: "relic", n: 2 },
    offer: "You found my laboratory. How irritating. Since you are here: two mementos from the old ruins. Intact.",
    done: "Acceptable. Take this and stop touching things.", reward: [["thread", 1], ["crystal", 12]] },
  { id: "sealed", npc: "byakuya", title: "What Lies Beneath", desc: "Something is wrong under the Twelfth Squad. Find the hidden laboratory below the court.", goal: "Find the laboratory under the Seireitei", obj: { kind: "visit", place: "soul:lab" },
    offer: "The ground beneath the Twelfth hums at night. It is not my place to pry. It could be yours.",
    done: "A laboratory, behind Sekkiseki. So. You have my thanks, and the seal of my house.", reward: [["seal", 1]] },
  { id: "fireworks", npc: "kukaku", title: "Fireworks for the Gate", desc: "Carry Kukaku's parcel to Jidanbo at the west gate.", goal: "Bring the parcel to Jidanbo", obj: { kind: "deliver", item: "parcel" }, to: "jidanbo",
    offer: "That big lug at the west gate has a birthday. Take him this. Don't drop it. Seriously, do not drop it.",
    done: "For me? From Kukaku? ...It's ticking. I love it!", reward: [["thread", 1], ["bomb", 6]], knows: ["jidanbo"] },
];
export const questById = (id: string, s?: StoryState) => { const q = QUESTS.find((x) => x.id === id); return q && s ? localQuest(q, s) : q; };
export const reportTo = (q: QuestDef) => q.to ?? q.npc;
/** How far along a quest is: `have` of `need`. */
export function questProgress(q: QuestDef, s: StoryState, inv: Record<Item, number>): { have: number; need: number } {
  const o = q.obj;
  if (o.kind === "kill") return { have: Math.min(o.n, s.quests[q.id]?.n ?? 0), need: o.n };
  if (o.kind === "collect") return { have: Math.min(o.n, inv[o.item]), need: o.n };
  if (o.kind === "visit") return { have: s.found.includes(o.place) ? 1 : 0, need: 1 };
  if (o.kind === "boss") return { have: s.bosses.includes(o.boss) ? 1 : 0, need: 1 };
  if (o.kind === "deliver") return { have: Math.min(1, inv[o.item]), need: 1 };
  if (o.kind === "form") return { have: (s.forms ?? []).includes(o.form) ? 1 : 0, need: 1 };
  if (o.kind === "biome") return { have: s.found.includes(`biome:${o.biome}`) ? 1 : 0, need: 1 };
  if (o.kind === "count") return { have: Math.min(o.n, s.quests[q.id]?.n ?? 0), need: o.n };
  if (o.kind === "find") return { have: s.found.includes(`rem@${o.biome}`) ? 1 : 0, need: 1 };
  if (o.kind === "realm") return { have: s.realms.includes(o.realm) ? 1 : 0, need: 1 };
  return { have: 1, need: 1 };
}
export const questReady = (q: QuestDef, s: StoryState, inv: Record<Item, number>) => { const p = questProgress(q, s, inv); return p.have >= p.need; };
/** Quests taken and not yet handed in. */
export const questsActive = (s: StoryState) => QUESTS.filter((q) => s.quests[q.id]?.s === "active").map((q) => localQuest(q, s));
/** Quests this person can hand out right now. */
export const questsOffered = (npc: string, s: StoryState) => QUESTS.filter((q) => q.npc === npc && !s.quests[q.id] && holds(s, q.when)).map((q) => localQuest(q, s));
/** Active quests that end at this person. */
export const questsDue = (npc: string, s: StoryState) => QUESTS.filter((q) => reportTo(q) === npc && s.quests[q.id]?.s === "active").map((q) => localQuest(q, s));

export function condText(c?: Cond): string {
  if (!c) return "";
  const out: string[] = [];
  if (c.boss) { const b = bossById(c.boss); out.push(`Defeat ${!b || b.kind === "grande" || b.kind === "boss" ? "the " : ""}${b?.name ?? "boss"}`); }
  if (c.quest) out.push(`Finish "${questById(c.quest)?.title ?? c.quest}"`);
  if (c.realm) out.push(`Reach ${REALMS[c.realm].name}`);
  if (c.met) out.push(`Meet ${npcById(c.met)?.name ?? c.met}`);
  if (c.form) out.push(`Awaken ${c.form}`);
  return out.join(", ");
}

// ---------------------------------------------------------------- people
export interface Line { text: string; when?: Cond }
export interface Topic { id: string; label: string; text: string; when?: Cond; lore?: string; knows?: string[] }
export interface NpcDef {
  id: string; name: string; title: string; realm: Realm; site: SiteKind; look: Look; trait: string;
  /** Always present. Others appear in a world with this chance (default 0.7). */
  key?: boolean; chance?: number;
  /** Only present while this holds, and gone once `until` has been defeated. */
  when?: Cond; until?: BossId;
  /** Gets a home of their own, added to the world after every other place (people who come to one race only). */
  own?: boolean;
  /** A choice in conversation that turns this person into a boss fight. */
  act?: { label: string; boss: BossId };
  /** A scripted conversation instead of topics: opening lines, one question, two answers with their own replies; then `boss`. */
  choice?: { open: string[]; question: string; answers: { label: string; reply: string[] }[]; boss: BossId; voice: "girl" };
  /** A traveller: where they are as the story moves on (the last entry whose condition holds), by Living World biome. */
  roam?: { biome: string; when?: Cond }[];
  /** Greetings: the last one whose condition holds is used. */
  greet: Line[]; topics: Topic[];
}
// NPCs wear the same base model as players: the outfit layer follows what they carry
const L = (hair: string, style: number, skin: string, robe: string, sash: string, gear?: string[]): Look => ({ hair, style, skin, robe, sash, outfit: outfitFor(gear), ...(gear ? { gear } : {}) });
export const NPCS: NpcDef[] = [
  { id: "girl", name: "A girl in a white dress", title: "Alone in the empty village", realm: "living", site: "village", look: { ...L("#2a1f3a", 2, "#f4e2d6", "#ece8e2", "#d8d0e0"), outfit: 6 }, trait: "She never blinks.",
    when: { boss: "kyoru" }, until: "fischer", act: { label: "Reach out and take her hand", boss: "fischer" },
    choice: {
      open: ["Oh... you're here...", "I'm so glad...", "I was so alone...", "Could you help me?"],
      question: "Why are you all alone out here? Where is your family?",
      answers: [
        { label: "Don't worry. I'll help you find someone.", reply: ["...You will? Really?", "Thank you... thank you...", "Please... don't leave me here.", "...Hee. You came so close. They always come so close."] },
        { label: "Something about this doesn't feel right. Who are you really?", reply: ["...", "......", "Clever. Most of them never ask.", "It doesn't matter. You can see me. That is enough."] },
      ],
      boss: "fischer", voice: "girl",
    },
    greet: [{ text: "...You can see me? Nobody sees me. I have been waiting by the river such a long time." }],
    topics: [
      { id: "who", label: "Who are you?", text: "I had a name. I think it washed away. Everyone here went somewhere without me. Will you stay? Just for a little while." },
      { id: "village", label: "What happened to this village?", text: "They came down to the water one at a time to help me. They were all so kind. They all had such bright, bright souls." },
      { id: "river", label: "There is no river here.", text: "No? ...How strange. There was one, where I was fishing. Come closer. I cannot hear you from there." },
    ] },
  { id: "urahara", name: "Kisuke Urahara", title: "Shopkeeper", realm: "living", site: "house", key: true, look: L("#f1d67a", 1, "#f8dcc0", "#173a2a", "#e9e6dc", ["hat"]), trait: "Cheerful, evasive, three steps ahead.",
    greet: [
      { text: "Welcome, welcome! A brand-new soul reaper with a blade that hasn't told you its secrets yet. Lucky me." },
      { text: "Back already? The ground has not stopped humming since you looked at that crater.", when: { quest: "rift" } },
      { text: "The one who put down a Menos Grande! I should start charging you more.", when: { boss: "menos" } },
      { text: "You smell of white sand. How is the desert? Dreadful? I thought so.", when: { realm: "hueco" } },
      { text: "A Vasto Lorde, gone. Soul Society will have felt that. Expect a gate to matter soon.", when: { boss: "vasto" } },
    ],
    topics: [
      { id: "worlds", label: "What are the three worlds?", text: "Here, where the living live. Soul Society, where souls rest. And Hueco Mundo, where the hungry ones go. You, my friend, are the broom that keeps them tidy.", lore: "worlds" },
      { id: "hollows", label: "What is a Hollow?", text: "A soul that lost its heart and grew a mask over the hole. Cut the mask and you free what is underneath. Yellow eyes have not seen you. Red eyes have.", lore: "hollows" },
      { id: "others", label: "Who else is out here?", text: "Yoruichi keeps a house in the sky. Sado trains in a cave. Others drift through: some worlds have them, some do not. Ask around.", knows: ["yoruichi", "chad"] },
      { id: "garganta", label: "How do I reach Hueco Mundo?", text: "With a Garganta Key. Every great Hollow that falls in this world leaves one fragment behind, and only that one. Gather a fragment from each of them, build a Rift Altar at your shrine, and fuse the fragments there. The key does not wear out: it opens the way there and back, as often as you like.", when: { boss: "menos" } },
      { id: "senkaimon", label: "And Soul Society?", text: "Not with that key. Soul Society keeps its own gates, the Senkaimon. A few stand around this world. They stay sealed until the desert's king is gone, and then they open for you, there and back.", when: { realm: "hueco" } },
    ] },
  { id: "yoruichi", name: "Yoruichi Shihoin", title: "Goddess of Flash", realm: "living", site: "sky", key: true, look: L("#3d2a55", 3, "#8a5a3c", "#e8712a", "#16161a"), trait: "Playful, quick, hard to impress.",
    greet: [
      { text: "Well. Somebody found the stairs." },
      { text: "The giant fell, I felt it from up here. Not bad for someone who walks everywhere.", when: { boss: "menos" } },
    ],
    topics: [
      { id: "sky", label: "Why live up here?", text: "Hollows look down for their food. Very few look up. And the view is good." },
      { id: "kisuke", label: "About Urahara", text: "He used to run the Twelfth Squad's research. Then he made something he should not have and we both left in a hurry. Do not ask him what.", when: { boss: "menos" } },
    ] },
  { id: "orihime", name: "Orihime Inoue", title: "Kind Heart", realm: "living", site: "house", key: true, look: L("#e8712a", 2, "#f8dcc0", "#e9e6dc", "#3fa0ff"), trait: "Warm, dreamy, cooks alarming food.",
    greet: [{ text: "Oh! A visitor! Are you hungry? I made too much again." }, { text: "Everyone felt that huge thing fall. Thank you for keeping us safe.", when: { boss: "menos" } }],
    topics: [{ id: "town", label: "Is it safe here?", text: "The doors keep the Hollows out. Mostly they only come at night. I leave a lamp on so nobody feels alone." }] },
  { id: "chad", name: "Yasutora Sado", title: "Gentle Giant", realm: "living", site: "cave", key: true, look: L("#7a4a2a", 1, "#8a5a3c", "#1c2450", "#16161a"), trait: "Quiet. Says what he means.",
    greet: [{ text: "...Hello." }, { text: "You fought the giant. I heard it. ...Good.", when: { boss: "menos" } }],
    topics: [{ id: "deep", label: "What is down here?", text: "Blue shards near the top. Purple crystals lower. At the bottom, black stone nothing breaks. I tried." }] },
  { id: "uryu", name: "Uryu Ishida", title: "The Last Quincy", realm: "living", site: "house", chance: 0.75, look: L("#1a1a22", 1, "#f8dcc0", "#e9e6dc", "#3fa0ff", ["glasses", "quincy", "cape"]), trait: "Proud, precise, secretly helpful.",
    greet: [{ text: "A soul reaper. I suppose it was only a matter of time." }, { text: "So the bait worked on a Menos. Remind me never to hand you anything dangerous.", when: { boss: "menos" } }],
    topics: [{ id: "bait", label: "About Hollow Bait", text: "A Quincy tool. Crush it and every Hollow nearby comes running. Use it under a thin sky at night and something much larger may answer." }] },
  { id: "isshin", name: "Isshin Kurosaki", title: "Clinic Doctor", realm: "living", site: "house", chance: 0.65, look: L("#1a1a22", 0, "#f1c9a5", "#e9e6dc", "#16161a"), trait: "Loud, silly, sharper than he lets on.",
    greet: [{ text: "A patient! No? A customer! No? Well, sit down anyway." }, { text: "I knew a captain once who would have liked how you handled that Menos.", when: { boss: "menos" } }],
    topics: [{ id: "past", label: "You know a lot about soul reapers.", text: "Do I? Must be all the reading. A doctor hears things. ...Keep your guard up in the desert, kid.", when: { boss: "menos" } }] },
  { id: "tessai", name: "Tessai Tsukabishi", title: "Kido Master", realm: "living", site: "ruin", chance: 0.6, look: L("#1a1a22", 3, "#c98f62", "#1c2450", "#e9e6dc", ["glasses"]), trait: "Solemn, formal, enormous.",
    greet: [{ text: "Tread respectfully. These stones were set by the first of our kind." }],
    topics: [{ id: "kido", label: "About Kido", text: "Hado destroys, Bakudo binds, Kaido mends. All three are forged at a Zanpakuto Shrine with Reishi Shards. Begin with Byakurai." }] },
  { id: "nel", name: "Nelliel", title: "Lost Child of the Desert", realm: "hueco", site: "camp", key: true, look: L("#3fae6a", 2, "#f8dcc0", "#3fae6a", "#e9e6dc", ["mask"]), trait: "Tiny, cheerful, far older than she seems.",
    greet: [{ text: "A soul weaper! Don't eat Nel! ...Oh. You're not gonna eat Nel?" }, { text: "The scawy king is gone! Nel can pway outside now!", when: { boss: "vasto" } }],
    topics: [
      { id: "mask", label: "Your mask is broken.", text: "Nel is an Awwancar. Nel took her mask off a long time ago. Then somebody bwoke the west of it. Nel doesn't wemember who.", lore: "arrancar" },
      { id: "king", label: "Who rules this desert?", text: "The Vasto Lorde. It only comes when it hears a King's Horn. Nel has seen Hollows make one from masks and moonstone and Menos cores." },
    ] },
  { id: "ashido", name: "Ashido Kano", title: "Forgotten Soul Reaper", realm: "hueco", site: "cave", key: true, look: L("#b3202c", 2, "#f1c9a5", "#17171d", "#f2f2f2", ["cape"]), trait: "Worn down, dutiful, still counting.",
    greet: [{ text: "A shihakusho. A real one. How many years has it been up there?" }, { text: "The Vasto Lorde is dead? Then my squad can rest. Go home, while there is a home.", when: { boss: "vasto" } }],
    topics: [{ id: "why", label: "Why stay down here?", text: "Every Menos I cut down here is one that never climbs to the Living World. Someone has to stand at the bottom.", lore: "forest" }] },
  { id: "pesche", name: "Pesche Guatiche", title: "Self-proclaimed Guardian", realm: "hueco", site: "camp", chance: 0.7, look: L("#e9e9f0", 4, "#e9e6dc", "#e9e6dc", "#3d2a55", ["mask"]), trait: "Dramatic and proud of it.",
    greet: [{ text: "Halt! You stand before Pesche, guardian of this dune! This dune here. Not that one." }],
    topics: [{ id: "noches", label: "What is the dome on the horizon?", text: "Las Noches! A palace with a fake sun inside. Nobody is home any more. We checked. From far away.", lore: "noches" }] },
  { id: "dondo", name: "Dondochakka", title: "Big Brother of the Sands", realm: "hueco", site: "ruin", chance: 0.6, look: L("#f1d67a", 4, "#f1d67a", "#3a2a4f", "#c8102e", ["mask"]), trait: "Huge, weepy, loyal.",
    greet: [{ text: "Waaah! A soul reaper! ...You're not here to purify us? Whew, don'tcha know." }],
    topics: [{ id: "menos", label: "Where do the Menos come from?", text: "Up from the forest under the sand, don'tcha know. Little ones eat little ones till there's a big one." }] },
  { id: "jidanbo", name: "Jidanbo Ikkanzaka", title: "Keeper of the West Gate", realm: "soul", site: "gate", key: true, look: L("#1a1a22", 3, "#c98f62", "#17171d", "#c8102e"), trait: "Booming, honourable, fond of rules.",
    greet: [{ text: "Ho! A traveller from the Living World, at MY gate! Nobody has got past me in three hundred years. ...But you came by Senkaimon, so it is allowed." }],
    topics: [{ id: "walls", label: "About the walls", text: "Sekkiseki, top to bottom. Inside them no Hollow walks. Outside, at night, the big ones come sniffing. Stay in after dark if you are soft.", lore: "seireitei" }] },
  { id: "yamamoto", name: "Genryusai Yamamoto", title: "Head Captain", realm: "soul", site: "hall", key: true, look: L("#e9e9f0", 4, "#f1c9a5", "#17171d", "#e9e6dc", ["beard", "haori"]), trait: "Ancient, immovable, speaks like a verdict.",
    greet: [
      { text: "So. The one who slew a Menos and a Vasto Lorde with a borrowed blade. Stand straight." },
      { text: "You carry the court's seal. Then hear this: something older than this court is stirring beneath it. When it is time, you will be called.", when: { quest: "trial" } },
    ],
    topics: [
      { id: "gotei", label: "What is this place?", text: "The Thirteen Court Guard Squads. We do not guard the living, nor the dead. We guard the balance between them.", lore: "gotei" },
      { id: "stir", label: "What is stirring?", text: "That is not yet yours to know. Grow stronger. The answer will come looking for you.", when: { quest: "trial" } },
    ] },
  { id: "unohana", name: "Retsu Unohana", title: "Captain of the Fourth", realm: "soul", site: "barracks", key: true, look: L("#1a1a22", 2, "#f8dcc0", "#17171d", "#e9e6dc", ["haori"]), trait: "Gentle voice, unsettling smile.",
    greet: [{ text: "Welcome to the Fourth Squad. Please do not bleed on the floor." }],
    topics: [{ id: "heal", label: "About healing", text: "Kaido mends what a blade opens. A campfire and a quiet moment will do the rest. Do rest, won't you." }] },
  { id: "byakuya", name: "Byakuya Kuchiki", title: "Captain of the Sixth", realm: "soul", site: "barracks", key: true, look: L("#1a1a22", 7, "#f8dcc0", "#17171d", "#f2f2f2", ["kenseikan", "scarf", "haori"]), trait: "Cold, exact, bound by duty.",
    greet: [{ text: "An outsider in the court. State your business briefly." }, { text: "You found it. I will not forget the service.", when: { quest: "sealed" } }],
    topics: [{ id: "law", label: "About the court's law", text: "Law is what remains when feeling fails. Without it the three worlds would have folded together long ago." }] },
  { id: "mayuri", name: "Mayuri Kurotsuchi", title: "Captain of the Twelfth", realm: "soul", site: "lab", key: true, look: L("#2f6f8f", 4, "#e9e6dc", "#17171d", "#d9b44a", ["haori"]), trait: "Brilliant, rude, alarming.",
    greet: [{ text: "You broke through Sekkiseki to get in here. I am almost impressed. Almost." }],
    topics: [{ id: "lab", label: "What are you studying?", text: "The Hogyoku fragment you are carrying, obviously. No? Not carrying one? Then come back when you are interesting." }] },
  { id: "kukaku", name: "Kukaku Shiba", title: "Fireworks Master", realm: "soul", site: "house", chance: 0.8, look: L("#1a1a22", 0, "#f1c9a5", "#b3202c", "#e9e6dc", ["bandana"]), trait: "Loud, generous, short fuse.",
    greet: [{ text: "Oi! Wipe your feet. This is a respectable house of explosives." }],
    topics: [{ id: "rukon", label: "Life outside the walls", text: "Out here in the Rukongai nobody guards us but us. Hollows come at night. I make sure they regret it." }] },
];
export const npcById = (id: string) => NPCS.find((n) => n.id === id);
export const greeting = (n: NpcDef, s: StoryState) => { let t = n.greet[0]?.text ?? "..."; for (const g of n.greet) if (holds(s, g.when)) t = g.text; return t; };

// ---------------------------------------------------------------- chapters
export interface Chapter { id: string; title: string; text: string; done: Cond }
export const CHAPTERS: Chapter[] = [
  { id: "c1", title: "A blade without a name", text: "You woke with a zanpakuto in your hand. A shopkeeper named Urahara lives close by: find his house and talk to him.", done: { met: "urahara" } },
  { id: "c2", title: "A tear in the sky", text: "Urahara's instruments point at a patch of scorched ground. Find the crater.", done: { quest: "rift" } },
  { id: "c3", title: "The giant behind the sky", text: "Craft Hollow Bait and use it above ground at night to draw out the Menos Grande.", done: { boss: "menos" } },
  { id: "c3b", title: "The one who stepped through", text: "The sky stayed thin where the giant leaned on it. Forge an Arrancar Beacon and light it at the scorched crater.", done: { boss: "kyoru" } },
  { id: "c3c", title: "The girl in the empty village", text: "People speak of a girl standing alone in the empty village. Find her, and be careful what you reach for.", done: { boss: "fischer" } },
  { id: "c3d", title: "The expanding disturbance", text: "The walls between the worlds are thinning. Find Kaito Mizushima in the new lands and help him chart the spreading disturbance: corruption, elite Hollows, breaches.", done: { any: [{ quest: "k5" }, { realm: "hueco" }] } },
  { id: "c4", title: "The dimensional gateway", text: "Each Living World boss left a fragment. Fuse them into the Garganta Key at a Rift Altar, bring word to Urahara, and step through to Hueco Mundo.", done: { realm: "hueco" } },
  { id: "c5", title: "King of the sands", text: "Earn the trust of the desert's lost souls, forge a Hollow King's Horn and face the Vasto Lorde.", done: { boss: "vasto" } },
  { id: "c6", title: "The gate of souls", text: "With two Hell Butterflies to guide you, forge a Senkaimon and cross to Soul Society.", done: { realm: "soul" } },
  { id: "c7", title: "The court of pure souls", text: "Present yourself to the Head Captain in the great hall and earn the court's seal.", done: { quest: "trial" } },
];
export const chapterOf = (s: StoryState) => { const i = CHAPTERS.findIndex((c) => !holds(s, c.done)); return { index: i < 0 ? CHAPTERS.length : i, chapter: i < 0 ? null : CHAPTERS[i] ?? null }; };
export const EPILOGUE = "The Head Captain says something old is stirring under the court. For now, the three worlds are quiet. This story is not over.";

/** The Living World bosses that exist so far (a reserved slot counts once it is written). Their fragments make the Garganta Key. */
export const KEY_BOSSES: BossDef[] = BOSSES.filter((b) => b.realm === "living" && !b.reserved && b.fragment);
// Hueco Mundo opens after the last of them (they are fought in order, so that means all of them).
REALMS.hueco.needs = { boss: (KEY_BOSSES[KEY_BOSSES.length - 1] ?? BOSSES[0]!).id };

// people and quests that answer to who the player is (racestory.ts)
weave(NPCS, QUESTS);
// recurring people of the new lands (recurring.ts)
NPCS.push(...RECURRING); QUESTS.push(...RECURRING_QUESTS);
