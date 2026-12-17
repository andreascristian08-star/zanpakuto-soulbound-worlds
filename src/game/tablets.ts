// Carved tablets. Every tablet in a world is written once, from a core account that is never used twice in
// that world, framed by a period, a scribe and a closing line, then checked against every tablet already
// written. The result is saved with the world, so a tablet never changes and never repeats.
import type { BossId, Realm, SiteKind } from "./story";

export interface Tablet { id: string; title: string; text: string; cat: string; needs?: BossId; secret?: boolean }
export interface TabletSlot { key: string; realm: Realm; kind: SiteKind; biome: "desert" | "forest" | "snow"; deep: boolean }
type Where = "deep" | "surface" | "desert" | "snow" | "forest";
interface Fact { c: string; t: string; x: string; r?: Realm; w?: Where; n?: BossId; s?: boolean }

export const TABLET_CATS = ["Ancient history", "Hollow origins", "Menos Grande sightings", "Arrancar experiments", "Quincy history", "Soul Reaper history", "Ancient wars", "Forgotten characters",
  "Lost techniques", "Ancient weapons", "Spiritual phenomena", "The three realms", "Ancient civilizations", "Secret encounters", "Hidden transformations", "Forgotten locations", "Omens"] as const;
const [HIST, ORIG, MENOS, ARR, QUI, REAP, WAR, CHAR, TECH, WEAP, PHEN, REALMS3, CIV, BOSS, FORM, LOC, OMEN] = TABLET_CATS;

const FACTS: Fact[] = [
  { c: HIST, t: "Before the split", x: "There was once a single world with no death in it: nothing ended, so nothing moved forward. Five families cut it into three and called the cutting mercy." },
  { c: HIST, t: "The price of the cycle", x: "A soul weighs the same in every world. When too many gather on one side, the walls bow like a shelf under books, and something must be taken off the shelf." },
  { c: HIST, t: "The first burial", x: "The first konso was an accident. A grieving woman pressed a sword hilt to her brother's brow to wake him, and he thanked her and was gone." },
  { c: HIST, t: "The sealed king", x: "He was not crowned. He was fastened in place, limbs taken so that he could not refuse, and the three worlds were hung from him like lanterns from a beam.", n: "fischer", s: true },
  { c: ORIG, t: "How the hole opens", x: "The chain on the chest gnaws itself, link by link. When the last link goes, the heart falls out through the hole it leaves and hardens over the face as a mask." },
  { c: ORIG, t: "What the mask keeps", x: "Break a Hollow's mask and for one breath the face beneath is the person it was. Most reapers learn not to look.", r: "living" },
  { c: ORIG, t: "Hunger has a direction", x: "A new Hollow always returns first to the one it loved most. That is not cruelty. It is the only road it still remembers.", r: "living" },
  { c: ORIG, t: "The ones who eat their own", x: "In the white desert there is no living soul to feed on, so they feed on each other. Stop eating and the mind slides backward into the animal.", r: "hueco" },
  { c: MENOS, t: "Count of the tall ones", x: "Three tall ones crossed in a single autumn. Each stood still for a full day before it moved, as though listening for the others inside it." },
  { c: MENOS, t: "The slow light", x: "Its red light gathers at the mouth for as long as a man holds a breath. Those who ran sideways lived. Those who ran straight back did not.", r: "living", w: "surface", s: true },
  { c: MENOS, t: "Where its weight rests", x: "The giant is hollow above the knee, all cloak and borrowed souls. Only its feet are truly heavy: stay out from under them and the rest is weather.", r: "living", s: true },
  { c: MENOS, t: "The forest that grows them", x: "Beneath the dunes stands a forest of stone trees where the tall ones gather in herds, grazing on one another until one of them remembers a name.", r: "hueco", w: "deep" },
  { c: ARR, t: "The torn mask", x: "A Hollow that tears away its own mask gains a blade and a face, and locks its true shape inside the sword. Drawing it back out is called a return.", r: "hueco" },
  { c: ARR, t: "The numbered ones", x: "They were carved with numbers in the order they were made, not the order of their strength, except for ten. Those ten were ranked by how much they could destroy.", r: "hueco" },
  { c: ARR, t: "A failed breaking", x: "Not every mask breaks clean. Some came out of the breaking with half a mind and a fine sword, and were sent across to see how long they would last.", r: "living", n: "menos", s: true },
  { c: ARR, t: "The second stage", x: "One of the ten found a form beyond his release and showed it to no one, not even his master: black wings, a tail, and a despair that pressed down like deep water.", r: "hueco", n: "vasto", s: true },
  { c: QUI, t: "The ones who destroy", x: "A reaper's blade washes a Hollow and sends it on. A Quincy's arrow ends it utterly. Each soul unmade this way is a weight missing from the scales forever." },
  { c: QUI, t: "Two hundred years gone", x: "When they would not stop, the court stopped them. The order was given once and carried out in every town in a single season." },
  { c: QUI, t: "Arrows made of the world", x: "They do not spend their own strength. They gather the loose spirit in the air and bind it into a bow, which is why they fight best where reishi lies thick.", s: true },
  { c: QUI, t: "The letter in the blood", x: "Their king shared out his soul by letters, one power to each chosen. What he gives returns to him when the bearer dies, a little larger than it left.", r: "soul", n: "vasto", s: true },
  { c: REAP, t: "Thirteen who were killers", x: "The first thirteen captains were not guardians. They were the worst murderers the old man could gather, and the court was built on what they did." , r: "soul" },
  { c: REAP, t: "The nameless blade", x: "Every reaper is handed the same empty sword. It becomes itself only after years of sleeping, eating and bleeding beside its owner, and then it tells them its name." },
  { c: REAP, t: "Two stages of a sword", x: "The first release answers when you call the blade by name. The second answers only when you can drag its spirit into the open and make it kneel." },
  { c: REAP, t: "The academy's first rule", x: "Students were taught the rule before the sword: a reaper who gives their power to a human has committed the gravest crime, however kind the reason.", r: "soul" },
  { c: WAR, t: "A thousand years back", x: "The court and the hidden empire fought once before, a thousand years ago. The old man won it with fire and never spoke of how close it ran.", r: "soul" },
  { c: WAR, t: "The war nobody sang about", x: "This ground was a battlefield for nine days. No side raised a stone for its dead, because neither wished to admit they had been here." },
  { c: WAR, t: "The sand remembers kings", x: "Before the palace there was an older king of bones on an open throne, who ruled the desert by being too proud to leave it. He was offered an alliance at sword point.", r: "hueco" },
  { c: WAR, t: "The winter the peaks burned", x: "Two captains settled a quarrel on these peaks. The ice still has not grown back over the black line one of them drew across it.", r: "living", w: "snow" },
  { c: CHAR, t: "The woman who taught healing", x: "The gentlest captain was once the first to hold the name of slaughter. She learned to heal so that her fights would not end too soon.", r: "soul" },
  { c: CHAR, t: "A shopkeeper's exile", x: "A captain was cast out for an experiment that put Hollow masks on his friends. He kept the blame and a small shop, and never stopped working on the cure.", r: "living" },
  { c: CHAR, t: "The thief of five houses", x: "One clan carried a goddess's speed in its blood. Its last princess walked away from her title in a single night and left only a cat's footprints.", r: "living" },
  { c: CHAR, t: "The child in the desert", x: "A small masked child once outran every hunter on the dunes, laughing. Those who watched closely saw she was not small at all, only broken smaller.", r: "hueco" },
  { c: CHAR, t: "The swordsmith above the clouds", x: "A single smith forged every empty blade the court has ever issued. He claims to remember each one, and to be insulted by most of their owners." },
  { c: TECH, t: "The forbidden step", x: "There is a way to bind time around a single body, and a way to bend space around another. Both are sealed, and the man who used them to save eight lives was banished for it." },
  { c: TECH, t: "Speaking the spell backward", x: "A kido spoken without its incantation loses two parts in three of its force. Spoken twice, once before and once after, it loses nothing and gains a second edge." },
  { c: TECH, t: "The skin that turns steel", x: "The strong ones of the desert harden their own spirit into skin. A blade that cannot match their pressure will not cut them at all, however sharp.", r: "hueco", s: true },
  { c: TECH, t: "The final teaching", x: "A blade can teach its last technique only once. To learn it, become the blade. To use it, give up everything it taught you.", n: "vasto", s: true },
  { c: TECH, t: "Walking on nothing", x: "Gather spirit under the sole and the air will hold you. Children of the court learn it before they learn to read.", w: "surface" },
  { c: WEAP, t: "The halberd of a million blades", x: "On the hill stands an executioner's blade that is truly a bird of fire. It has been used on a living soul only once, and failed.", r: "soul" },
  { c: WEAP, t: "The stone that kills spirit", x: "Sekkiseki drinks spiritual pressure the way sand drinks water. The court's walls are cut from it, and so are its prison cells." },
  { c: WEAP, t: "The orb that grants wishes", x: "It does not break the wall between reaper and Hollow, as its maker believed. It reads the heart of whoever stands nearest and gives them what they want most.", n: "vasto", s: true },
  { c: WEAP, t: "The saw that is not a sword", x: "The archers carry a thin blade of humming spirit that vibrates three million times a second. They insist it is an arrow. It loosens the bonds of whatever it cuts.", s: true },
  { c: WEAP, t: "The oldest fire", x: "The oldest sword holds ten thousand years of flame. When its master draws it fully, the court itself begins to dry out and rain stops falling in the living world.", r: "soul" },
  { c: PHEN, t: "Places where the dead pool", x: "Some towns sit where the worlds brush closest. Spirit pools there like rain in a hollow, and people born nearby see what they should not." , r: "living" },
  { c: PHEN, t: "The current between worlds", x: "The passage between the worlds has a tide. A cleaner sweeps it every seven days and erases whatever it touches, memory included." },
  { c: PHEN, t: "Pressure that crushes", x: "A strong enough spirit never needs to strike. Lesser souls nearby simply forget how to breathe, and kneel without knowing why." },
  { c: PHEN, t: "Lights under the ice", x: "On still nights the ice here glows from below. It is not treasure. It is the last warmth of souls that froze before anyone came for them.", r: "living", w: "snow" },
  { c: PHEN, t: "Petals that fall upward", x: "In this grove, for an hour each spring, the petals rise. The court's gardeners call it a blessing. The Twelfth Division calls it a leak.", w: "forest" },
  { c: REALMS3, t: "The sky that is painted", x: "The desert's black sky is real. The blue one inside the palace was built, so that its builder could watch every room at once.", r: "hueco" },
  { c: REALMS3, t: "Eighty districts", x: "Outside the white walls lie eighty districts in each direction. The first is gentle. By the eightieth, children fight over water.", r: "soul" },
  { c: REALMS3, t: "A fourth place", x: "The three worlds are not the only ones. Beneath them is a place for those whose sins in life no sword can wash, guarded by something that has no face." , n: "menos", s: true },
  { c: REALMS3, t: "The palace above", x: "Higher than the court floats a second city that no gate reaches. To enter, you need a key forged from a hundred thousand souls and a mile of living ground." , r: "soul", s: true },
  { c: CIV, t: "The people of the white stone", x: "Somebody built in the desert before the Hollows had words. Their doorways are too tall for any man and too narrow for any beast.", r: "hueco" },
  { c: CIV, t: "The buried town", x: "These walls were homes once, cut by people who could see spirits and chose to live underground rather than be seen in return.", w: "deep" },
  { c: CIV, t: "Keepers of the gate stones", x: "A guild of masons once raised a gate wherever the worlds touched, and a tablet beside each to say so. The gates are gone. The tablets, as you see, are stubborn." },
  { c: CIV, t: "The dune singers", x: "The first people of these sands buried their dead standing up, facing east, so that the wind would have to go around them.", r: "living", w: "desert" },
  { c: BOSS, t: "The crater has a door", x: "Where the giant leaned on the sky, the sky stayed thin. Something with a sword can step through at that spot, if it is given a reason to.", r: "living", n: "menos", s: true },
  { c: BOSS, t: "The one who moves", x: "He never stands where you last saw him. His cuts fly as far as twenty paces and stand as tall as a doorway, but they travel flat: the air above them is safe.", r: "living", n: "menos", s: true },
  { c: BOSS, t: "The angler", x: "It hunts with a lure shaped like a child. Those who can see her are the ones it wants. For fifty years no reaper who followed her came back.", r: "living", s: true },
  { c: BOSS, t: "Red on the ground", x: "When its light falls from above, the ground blushes red first, for one slow breath. Stand on bare earth and you live. Stand on the red and you do not.", r: "living", n: "kyoru", s: true },
  { c: BOSS, t: "The horn of the sands", x: "The king of the dunes does not hunt. It answers a horn made of its own kind's bone, and only when blown on its own ground.", r: "hueco", s: true },
  { c: FORM, t: "A mask worn on purpose", x: "A reaper who survives the Hollow inside them can call its mask at will. The strength is borrowed, and the lender keeps count of the seconds." },
  { c: FORM, t: "Wings of gathered light", x: "At their height the archers stop borrowing spirit and begin to enslave it. Wings of light open at their backs, and the ground beneath them greys.", s: true },
  { c: FORM, t: "The shape inside the sword", x: "What a broken-masked Hollow seals in its blade is itself. The release has one word in every tongue: return.", r: "hueco" },
  { c: FORM, t: "The third calling", x: "Some swords have a truth beyond their second release, a shape they wore before they agreed to be swords. Few owners live long enough to be shown it.", n: "fischer", s: true },
  { c: FORM, t: "Blood of two rivers", x: "Once in several hundred souls, one is born carrying two natures. Once in far more, three. The scales do not know which pan to put them in.", s: true },
  { c: LOC, t: "The valley of screams", x: "There is a pocket between the worlds where lost souls gather and forget. From inside, it looks like a canyon with a sky the wrong colour." },
  { c: LOC, t: "The room beneath the hill", x: "Under the execution hill is a training ground painted with a false sky, dug in one night by two friends who wanted somewhere to fail in private.", r: "soul" },
  { c: LOC, t: "The well that goes nowhere", x: "Travellers speak of a dry well in the dunes. Things dropped into it are heard to land a day later, somewhere far above.", w: "desert" },
  { c: LOC, t: "The steps nobody finished", x: "A stair was begun here, meant to reach the islands above the clouds. It stops at the forty-first step, and the mason's tools are still on it.", r: "living", w: "surface" },
  { c: LOC, t: "The library of the dead", x: "The court keeps every record ever written in one sunken archive. Its keepers say a single shelf holds the true cause of each war, filed under the wrong name.", r: "soul" },
  { c: OMEN, t: "The fourth shadow", x: "Three have come or will come to this world of the living. The stones count a fourth. Its name has been cut away by a careful hand.", r: "living", n: "kyoru", s: true },
  { c: OMEN, t: "What stirs under the court", x: "The shadows in the white city are a little deeper each year. Something lives in them the way a room lives behind a mirror.", r: "soul", s: true },
  { c: OMEN, t: "The moon that does not move", x: "The desert moon has never set. On the night it does, count the dunes: one of them will be walking.", r: "hueco" },
  { c: OMEN, t: "When the rain stops", x: "The old carvers left a warning in every district: when rain refuses to fall on the living for a full season, the oldest fire has been drawn." },
  { c: OMEN, t: "The scale-keeper's sum", x: "Souls unmade by arrows do not return. Someone has kept a tally on this stone. The last mark is recent." },
];

const PERIODS = ["before the court had walls", "in the reign of the first Head Captain", "the year the dunes turned white", "nine centuries back", "in the season of two moons", "after the long war", "when the thirteen were only seven", "in an age the archives skipped", "the winter the gate stood open", "in the time of the five houses"];
const SCRIBES = ["a mason of the gate guild", "an exiled captain", "a Rukongai child who could write", "a nameless Quincy scout", "the third seat of a forgotten squad", "a healer who had run out of patients", "someone who signed with a single claw mark", "a keeper of the sunken archive", "a traveller who did not expect to return", "a hand too steady to be afraid"];
const OPENERS = [
  (p: string, s: string) => `Carved ${p} by ${s}.`,
  (p: string, s: string) => `"${s[0]?.toUpperCase()}${s.slice(1)} set this down ${p}, so it would outlast the telling."`,
  (p: string) => `The cut of the letters dates it: ${p}.`,
  (_p: string, s: string) => `No date. Only a mark at the foot: ${s}.`,
  (p: string) => `A record, ${p}:`,
  (p: string, s: string) => `Written fast and deep, ${p}, by ${s} with no time to be neat.`,
  (_p: string, s: string) => `The first lines are a prayer and have been worn smooth. What ${s} carved beneath them is still sharp.`,
  (p: string) => `Someone wanted this remembered ${p}. They pressed hard enough to crack the stone.`,
  (_p: string, s: string) => `Half of it is in the old script. The rest, in a hurried modern hand, belongs to ${s}.`,
  (p: string) => `Water has run down this face for centuries, yet the account from ${p} is perfectly legible.`,
  (_p: string, s: string) => `It reads like a letter that was never sent. The sender, ${s}, did not finish the greeting.`,
  (p: string) => `A testimony, sworn ${p}, and witnessed by three marks that are not names.`,
  (_p: string, s: string) => `There are tally marks all around the edge, as if ${s} was counting days while carving.`,
  (p: string) => `Riddled with tiny holes, as if something fed on it. Still, the words from ${p} hold:`,
  (_p: string, s: string) => `You have to tilt your head to read it: ${s} cut it upside down, perhaps so only the curious would bother.`,
  (p: string) => `Fresh chisel dust lies at the foot of it, though the account itself is from ${p}.`,
];
const CLOSERS = [
  "Below, a second hand has added: \"I checked. It is true.\"", "The last line has been chiselled out on purpose.", "A riddle follows: \"I am lighter than a soul and heavier than a world. Carry me and you will not sink.\"",
  "It ends with a warning: do not read this aloud after dark.", "Someone has scratched a tally beside it. The tally stops at eleven.", "The stone is warm where the final word is cut.",
  "Underneath, smaller: \"If you are reading this, the scales have tipped again.\"", "A map was carved beside it once. Only the compass rose remains, and it points down.", "The carver signed it, then crossed the name out.",
  "Three handprints are pressed into the base, each smaller than the last.", "It closes: \"Tell no one in white.\"", "A riddle is cut below: \"I open without a hinge and close without a hand. What crosses me is never the same on the other side.\"",
  "The final word is one you do not know, and yet you can almost hear it.", "Moss has grown over everything except these lines.", "It ends mid-sentence, as if the carver looked up.", "Beside it, a child's drawing of a butterfly, cut very carefully.",
  "A later hand answers in the margin: \"Then why did you stay?\"", "The closing line reads: \"Leave something here. Everyone does.\"", "At the bottom is a date that has not happened yet.", "It is signed with a number instead of a name.",
];

function rng(seed: number) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter((w) => w.length > 3));
/** Share of meaningful words two inscriptions have in common (0 = nothing, 1 = identical). */
export function similarity(a: string, b: string) {
  const A = words(a), B = words(b);
  let both = 0;
  for (const w of A) if (B.has(w)) both++;
  return both / Math.max(1, A.size + B.size - both);
}
export const TOO_SIMILAR = 0.34;
const fits = (f: Fact, s: TabletSlot) => (!f.r || f.r === s.realm) && (!f.w || (f.w === "deep" ? s.deep : f.w === "surface" ? !s.deep : !s.deep && f.w === s.biome));

/** Write a tablet for every slot, never repeating anything already carved in this world (`taken`). */
export function makeTablets(seed: number, slots: TabletSlot[], taken: Tablet[] = []): Record<string, Tablet> {
  const out: Record<string, Tablet> = {}, all = [...taken];
  const usedTitles = new Set(all.map((t) => t.title)), usedIds = new Set(all.map((t) => t.id));
  const usedClosers = new Set<string>(), usedOpeners = new Set<number>();
  /** Which opening each tablet got, so no opening is reused until every one has been. */
  const openerOf = new Map<string, number>();
  for (const s of slots) {
    let h = seed >>> 0;
    for (const ch of s.key) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
    const r = rng(h), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)] as T;
    const fresh = FACTS.filter((f) => !usedTitles.has(f.t));
    // facts that belong to this exact kind of place come first, so some tablets are only ever found there
    const local = fresh.filter((f) => fits(f, s) && (f.r || f.w)), open = fresh.filter((f) => fits(f, s) && !f.r && !f.w);
    const pool = local.length && (r() < 0.7 || !open.length) ? local : open.length ? open : fresh.filter((f) => !f.r || f.r === s.realm);
    let best: Tablet | null = null, bestSim = 9;
    for (let attempt = 0; attempt < 24; attempt++) {
      const f = pool.length ? pick(pool) : undefined;
      const closers = CLOSERS.filter((c) => !usedClosers.has(c));
      const openers = OPENERS.filter((_, i) => !usedOpeners.has(i)), open1 = pick(openers.length ? openers : OPENERS);
      const closer = pick(closers.length ? closers : CLOSERS), opener = open1(pick(PERIODS), pick(SCRIBES));
      // when every account has been used, the stone is a fragment: only its framing survives
      const core = f ? f.x : `${pick(["Most of the face has sheared away.", "A Hollow's claws have raked across it.", "It has split in two along a vein of quartz.", "Soot covers all but a corner.", "Someone tried to sand it blank and gave up."])} What is left reads only: "...${pick(["and the", "until the", "because the", "never trust the", "count again the"])} ${pick(["scales", "gate", "moon", "mask", "arrow", "blade", "butterfly", "king", "desert", "chain"])} ${pick(["was returned", "did not hold", "is still counting", "waits below", "remembers your name", "was never ours", "opens twice", "has a twin"])}${pick([".", " ...", ", and then the stone breaks off.", " (the rest is gone)."])}"`;
      const text = `${opener} ${core} ${closer}`;
      const sim = all.reduce((m, t) => Math.max(m, similarity(t.text, text)), 0);
      let id = "";
      for (let n = 0; !id || usedIds.has(id); n++) id = `${s.realm === "living" ? "LW" : s.realm === "hueco" ? "HM" : "SS"}-${((h + n * 7919 + attempt) >>> 0).toString(36).toUpperCase().slice(-5).padStart(5, "0")}`;
      openerOf.set(text, OPENERS.indexOf(open1));
      const cand: Tablet = { id, title: f ? f.t : `Broken stone ${id.slice(-3)}`, text, cat: f ? f.c : "Ancient history", ...(f?.n ? { needs: f.n } : {}), ...(f?.s ? { secret: true } : {}) };
      if (sim < bestSim) { best = cand; bestSim = sim; }
      if (sim < TOO_SIMILAR) break; // otherwise write it again
    }
    if (!best) continue;
    out[s.key] = best; all.push(best); usedTitles.add(best.title); usedIds.add(best.id);
    const c = CLOSERS.find((q) => best.text.endsWith(q)); if (c) usedClosers.add(c);
    const o = openerOf.get(best.text); if (o !== undefined && o >= 0) usedOpeners.add(o);
    if (usedOpeners.size >= OPENERS.length) usedOpeners.clear();
    if (usedClosers.size >= CLOSERS.length) usedClosers.clear();
  }
  return out;
}
