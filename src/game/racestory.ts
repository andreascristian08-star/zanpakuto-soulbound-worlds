// Who the player is changes how people speak to them and what they ask. Soul Reapers are sent on patrols and
// Konso duty and asked about their zanpakuto; Hollows are hunted, feared, or recruited, and talk turns to hunger,
// evolution and Resurrección; Quincies carry an old grudge and an older pride. Hybrids unsettle everyone.
// This file holds that writing as data; story.ts folds it into the people and quests.
import { outfitFor } from "./look";
import type { Line, NpcDef, QuestDef, QuestVariant, Topic } from "./story";
import type { Race } from "./races";

// NPCs wear the same base model as players: the outfit layer follows what they carry
const L = (hair: string, style: number, skin: string, robe: string, sash: string, gear?: string[]) => ({ hair, style, skin, robe, sash, outfit: outfitFor(gear), ...(gear ? { gear } : {}) });

/** People who come only to souls of one race, each with a place of their own. */
export const RACE_NPCS: NpcDef[] = [
  { id: "rukia", name: "Rukia Kuchiki", title: "Thirteenth Division", realm: "living", site: "house", own: true, when: { race: "reaper" }, look: L("#1a1a22", 5, "#f8dcc0", "#17171d", "#f2f2f2"), trait: "Stern, proud, draws badly.",
    greet: [
      { text: "So you are the one the Thirteenth was told about. A Soul Reaper stationed in Karakura does not sleep at night. Is that understood?" },
      { text: "You have released your zanpakuto. Good. Now learn to listen to it, not just to swing it.", when: { form: "shikai" } },
      { text: "Bankai... in this town. Do not let it go to your head. Captains have fallen with Bankai in their hands.", when: { form: "bankai" } },
      { text: "Seal it. You are frightening the living, and their souls can feel you from three streets away.", when: { released: true } },
    ],
    topics: [
      { id: "konso", label: "What is Konso?", text: "The soul burial. You press the hilt to a lost soul's brow and send it to Soul Society. A Hollow you cut is sent on too: cutting the mask washes away the sins it did as a Hollow." },
      { id: "patrol", label: "What are my duties?", text: "Patrol at night. Answer every spiritual disturbance. Purify every Hollow you find before it feeds. And report. Always report." },
      { id: "blade", label: "My zanpakuto is silent.", text: "Then you have not asked it properly. Every zanpakuto has a name and a will. When you are strong enough to hear it, it will tell you. Level twenty, they say, for most." },
    ] },
  { id: "grimmjow", name: "Grimmjow Jaegerjaquez", title: "Sexta Espada", realm: "living", site: "ruin", own: true, when: { race: "hollow" }, look: L("#3fa0ff", 9, "#f1c9a5", "#e9e6dc", "#16161a", ["arrancar", "hollow"]), trait: "Restless, violent, honest about it.",
    greet: [
      { text: "Heh. Another one crawled out of the sand. You still smell like you're starving. Good. Starving ones get strong." },
      { text: "You've got a Resurrección now. Show me sometime. Then maybe I'll bother learning your name.", when: { form: "res" } },
      { text: "Segunda Etapa? ...Tch. Fine. You're not prey anymore.", when: { form: "segunda" } },
      { text: "THAT's more like it! Your reiatsu's shaking the whole street. Don't put it away on my account.", when: { released: true } },
    ],
    topics: [
      { id: "hunger", label: "Why am I always hungry?", text: "Because that hole in you never closes. You fill it by eating souls: humans, Hollows, it doesn't matter. Eat enough Hollows and you change. Stop eating and you rot back into a Gillian." },
      { id: "evolve", label: "How do Hollows evolve?", text: "Gillian, Adjuchas, Vasto Lorde. You eat your way up. Most get stuck. Some lose their minds on the way. The ones at the top tear their masks off and become Arrancar, like me." },
      { id: "reapers", label: "What about the Soul Reapers?", text: "They'll cut you the second they feel you. Don't run. Make them regret it." },
    ] },
  { id: "ryuken", name: "Ryuken Ishida", title: "Director of Karakura General", realm: "living", site: "house", own: true, when: { race: "quincy" }, look: L("#e9e9f0", 8, "#f8dcc0", "#e9e6dc", "#3fa0ff", ["glasses", "quincy"]), trait: "Cold, precise, insists he has quit.",
    greet: [
      { text: "A Quincy. I had hoped the bloodline in this town ended with my son. Sit down. You are bleeding reishi everywhere." },
      { text: "Vollständig. So the old power still answers. Do not mistake it for something holy.", when: { form: "voll" } },
      { text: "A Schrift. ...You have a letter now. Someone, somewhere, will want it back.", when: { form: "schrift" } },
      { text: "Put your wings away in my hospital.", when: { released: true } },
    ],
    topics: [
      { id: "history", label: "What happened to the Quincy?", text: "Two hundred years ago the Soul Reapers wiped us out. We destroyed the Hollows we shot, soul and all, and that broke the balance between the worlds. Whether they were right is a question I stopped asking." },
      { id: "arrows", label: "How do spirit arrows work?", text: "You do not make reishi. You gather it from the air, the ground, the walls, and bind it into a bow and arrows. A Quincy who cannot gather is just a person with a cross on a string." },
      { id: "kojaku", label: "My bow feels weak.", text: "Then gather more. And practise on moving targets. The things that fly are the honest test." },
    ] },
];

/** Quests only one race is given. */
export const RACE_QUESTS: QuestDef[] = [
  // ---- Soul Reaper: patrols, disturbances, the zanpakuto's name
  { id: "patrol", npc: "rukia", when: { race: "reaper" }, title: "Night Patrol, Karakura", desc: "Purify the Hollows that come out after dark. Rukia wants a full report.", goal: "Purify 10 Hollows", obj: { kind: "kill", foe: "hollow", n: 10 },
    offer: "Konso duty starts tonight. Ten Hollows. Every one you purify is a soul that does not get eaten. Go.",
    done: "Ten. Your report is late and your handwriting is terrible, but ten. The Thirteenth sends supplies.", reward: [["elixir", 3], ["shard", 12]] },
  { id: "disturbance", npc: "rukia", when: { race: "reaper", quest: "patrol" }, title: "Spiritual Disturbance", desc: "Garganta are tearing open over the town at night. Close two of them.", goal: "Close 2 Garganta", obj: { kind: "kill", foe: "rift", n: 2 },
    offer: "The Technology Bureau flagged tears in the sky. Something is opening Garganta on purpose. Find them at night and break them before more Hollows come through.",
    done: "Two tears closed. Whoever opens them will notice. Be careful from now on.", reward: [["crystal", 8], ["elixir", 2]] },
  { id: "bladesmen", npc: "rukia", when: { race: "reaper", quest: "disturbance" }, title: "Hollows with Swords", desc: "Hollows carrying bone blades have been seen. Find out how good they are.", goal: "Defeat 4 sword Hollows", obj: { kind: "kill", foe: "swordsman", n: 4 },
    offer: "Hollows do not use swords. These do. Cut down four and tell me how they fight.",
    done: "They copy Soul Reapers. Someone is teaching them. I will take this to the captain.", reward: [["ironbar", 6], ["crystal", 6]] },
  { id: "name", npc: "rukia", when: { race: "reaper" }, title: "Hear Its Name", desc: "Awaken your Shikai: grow strong enough for your zanpakuto to tell you its name.", goal: "Awaken your Shikai", obj: { kind: "form", form: "shikai", name: "Shikai" },
    offer: "Your blade is still an Asauchi to everyone but itself. Grow strong enough and it will speak. Then come back and tell me its name. ...If you want to.",
    done: "So that is its name. Treat it like a partner, not a tool, and it will not betray you.", reward: [["crystal", 15], ["core", 1]] },
  { id: "bankai_trial", npc: "rukia", when: { race: "reaper", form: "shikai" }, title: "The Second Release", desc: "Materialise your zanpakuto's spirit and subdue it: awaken your Bankai.", goal: "Awaken your Bankai", obj: { kind: "form", form: "bankai", name: "Bankai" },
    offer: "Bankai takes ten years for most. It took Ichigo three days and nearly killed him. Whichever you are, do not stop.",
    done: "...Bankai. I will be reporting this, and they will not believe me.", reward: [["hogyoku", 1], ["crystal", 20]] },
  // ---- Hollow: hunting, devouring, evolving
  { id: "hunt", npc: "grimmjow", when: { race: "hollow" }, title: "Hunger", desc: "Devour other Hollows. Grimmjow wants to see if you can keep up.", goal: "Devour 12 Hollows", obj: { kind: "kill", foe: "any", n: 12 },
    offer: "You're weak. Eat. Twelve of them, anything with a mask, and you'll feel the difference. Don't come back hungry.",
    done: "Feel that? That's what a full stomach does. Here. Don't waste it.", reward: [["essence", 1], ["mask", 10]] },
  { id: "prey", npc: "grimmjow", when: { race: "hollow", quest: "hunt" }, title: "Bigger Prey", desc: "The horned brutes are bigger than you. Eat them anyway.", goal: "Devour 3 Fishbone brutes", obj: { kind: "kill", foe: "fishbone", n: 3 },
    offer: "Little ones won't do it anymore. There are big horned bastards around at night. Three. Go.",
    done: "Ha! You're starting to look like something. That's how Adjuchas are made.", reward: [["essence", 2], ["core", 1]] },
  { id: "evolution", npc: "grimmjow", when: { race: "hollow", quest: "prey" }, title: "Evolution", desc: "Gather the essence of what you have eaten. A Hollow evolves from it.", goal: "Bring 4 Hollow Essence", obj: { kind: "collect", item: "essence", n: 4 },
    offer: "Eating isn't enough if it just runs through you. Hold it. Four lumps of essence. That's what you'll change from.",
    done: "Keep it inside you. That's the difference between a Hollow and an Arrancar: knowing what you are.", reward: [["crystal", 12], ["moon", 4]] },
  { id: "res_trial", npc: "grimmjow", when: { race: "hollow" }, title: "Grind, Pantera", desc: "Find the shape you were before the mask was broken: awaken your Resurrección.", goal: "Awaken your Resurrección", obj: { kind: "form", form: "res", name: "Resurrección" },
    offer: "Arrancar seal their real power in a sword. Release it and you go back to what you were, but stronger. Find yours.",
    done: "There it is. Now you've got something worth fighting.", reward: [["essence", 2], ["crystal", 15]] },
  { id: "segunda_trial", npc: "grimmjow", when: { race: "hollow", form: "res" }, title: "Segunda Etapa", desc: "Go past your release. Awaken the second stage that almost nobody reaches.", goal: "Awaken Segunda Etapa", obj: { kind: "form", form: "segunda", name: "Segunda Etapa" },
    offer: "There's a stage past Resurrección. Only one Espada ever showed it. You want to beat me? That's where you'll have to go.",
    done: "...Tch. Fine. You win this one. Don't get used to it.", reward: [["hogyoku", 1], ["crystal", 20]] },
  // ---- Quincy: history, arrows, reishi
  { id: "gather", npc: "ryuken", when: { race: "quincy" }, title: "Gathering Reishi", desc: "A Quincy's power is what they gather. Bring Ryuken Reishi Shards from the caves.", goal: "Bring 25 Reishi Shards", obj: { kind: "collect", item: "shard", n: 25 },
    offer: "Before you shoot anything, learn to gather. Twenty-five shards of reishi from the caves. Raw, unbound. Bring them.",
    done: "Adequate. I bound some into tubes for you. Do not waste them on show.", reward: [["ginto", 6], ["crystal", 4]] },
  { id: "flying", npc: "ryuken", when: { race: "quincy", quest: "gather" }, title: "Moving Targets", desc: "Shoot down the Hollows that fly. The honest test of an archer.", goal: "Destroy 8 flying Hollows", obj: { kind: "kill", foe: "flyer", n: 8 },
    offer: "Anything can hit a Hollow standing still. The winged ones decide whether you are an archer. Eight.",
    done: "Your aim is acceptable. Your stance is not. Here.", reward: [["crystal", 10], ["ginto", 4]] },
  { id: "lastquincy", npc: "ryuken", when: { race: "quincy", quest: "flying" }, title: "The Last Quincy", desc: "Find Uryu Ishida and speak to him. His father will not.", goal: "Speak with Uryu Ishida", obj: { kind: "talk" }, to: "uryu",
    offer: "My son thinks he is the last Quincy. Go and correct him. Do not tell him I sent you.",
    done: "...My father sent you, didn't he. Don't answer that. Fine. Two Quincies in one town. Try to keep up.", reward: [["crystal", 8]], knows: ["uryu"] },
  { id: "voll_trial", npc: "ryuken", when: { race: "quincy" }, title: "Vollständig", desc: "Draw in more reishi than your body should hold: awaken your Vollständig.", goal: "Awaken Vollständig", obj: { kind: "form", form: "voll", name: "Vollständig" },
    offer: "The final form of a Quincy. Wings of reishi, a halo, and everything around you pulled apart into power. Most die without seeing it.",
    done: "You did not die. That puts you ahead of most of our family.", reward: [["crystal", 18], ["core", 2]] },
  { id: "schrift_trial", npc: "ryuken", when: { race: "quincy", form: "voll" }, title: "A Letter of Your Own", desc: "Receive a Schrift: the letter that names your power.", goal: "Receive your Schrift", obj: { kind: "form", form: "schrift", name: "Schrift" },
    offer: "There are Quincies who were given letters by their king. A Schrift. A power with a name. If one is coming to you, it will come.",
    done: "A letter. ...I hope you never learn who gave it to you.", reward: [["hogyoku", 1], ["seal", 1]] },
  // ---- a soul with two natures
  { id: "twosouls", npc: "urahara", when: { hybrid: true, quest: "rift" }, title: "Two Souls, One Body", desc: "Urahara wants to measure what you are. Purify Hollows while he watches the readings.", goal: "Purify 15 Hollows", obj: { kind: "kill", foe: "any", n: 15 },
    offer: "Two natures in one soul... my instruments do not know what to call you, and neither do I. Fight. Fifteen Hollows. I will watch the needle.",
    done: "Fascinating. The needle went both ways at once. Take these, and please do not explode in my shop.", reward: [["crystal", 15], ["essence", 1], ["ginto", 3]] },
];

/** Older quests in each race's own words. */
export const QUEST_AS: Record<string, Partial<Record<Race | "hybrid", QuestVariant>>> = {
  rift: {
    hollow: { title: "Scent of the Rift", desc: "Something huge came through near here. Follow the smell to the scorched crater.", offer: "You can smell it too, can't you? Something enormous came through near here. I would very much like to know what. You'd find it faster than me." },
    quincy: { title: "The Burnt Crater", desc: "Something tore the sky open. Find the crater and read the reishi left behind.", offer: "A Quincy can read reishi better than my instruments. Something burnt the ground nearby. Would you mind reading it for me?" },
  },
  giant: {
    hollow: { title: "Eat the Giant", desc: "A Menos Grande is many Hollows in one body. Call it down with Hollow Bait and devour it.", goal: "Devour the Menos Grande", done: "You ate a Menos. Hm. I did not expect to see that today. Here, for the indigestion.", reward: [["sigil", 1], ["essence", 2]] },
    quincy: { title: "The Largest Target", desc: "Make Hollow Bait, draw the Menos Grande into the open at night, and bring it down.", done: "Shot down a Menos. Your ancestors would be insufferable about it. Take this.", reward: [["sigil", 1], ["ginto", 4]] },
  },
  pride: {
    reaper: { title: "Rivalry with a Quincy", desc: "Uryu refuses to let a Soul Reaper outscore him. Purify a dozen Hollows.", offer: "A Soul Reaper. Of course. Let's settle this properly: twelve Hollows. Whoever purifies them first.", done: "...Fine. You won. This time. Don't expect me to say it again." },
    hollow: { title: "Prey for a Quincy", desc: "Uryu will only trust a Hollow that hunts its own kind. Destroy a dozen Hollows in front of him.", offer: "A Hollow. Talking. ...If you are really on our side, prove it. Twelve of your own kind. I'll be watching with an arrow nocked.", done: "You actually did it. I don't trust you. But I'll stop aiming at you.", reward: [["essence", 1], ["elixir", 2]] },
    quincy: { title: "Two Quincies, One Count", desc: "Uryu wants to see what another Quincy can do. Destroy a dozen Hollows.", offer: "Another Quincy? Then we keep count together. Twelve. Show me your arrows.", done: "Your form is sloppy. Your aim is not. Take these, a Quincy should never run out.", reward: [["ginto", 6], ["crystal", 5]] },
  },
  tag: {
    hollow: { title: "Eternal Tag (Nel's rules)", desc: "The Adjuchas chasing Nel are hunting you too. Eat six of them.", offer: "You're a Hollow too! Then you can play tag with Nel! The Adjuchas are It. Eat six!", reward: [["essence", 2], ["moon", 3]] },
  },
  trial: {
    hollow: { title: "A Hollow at the Court", desc: "The Head Captain will not cut down a Hollow who kills ten of the beasts at his walls. Probably.", offer: "A Hollow, inside my gates. Under any other day you would already be ash. Ten of the beasts outside. Then we will speak.", done: "You fought for the court. I do not understand it, and I will not forget it. Take this seal." },
    quincy: { title: "A Quincy at the Court", desc: "The Head Captain remembers the war with the Quincy. Earn his tolerance: ten beasts outside the walls.", offer: "The last time a Quincy stood in this hall, half of it burned. Ten of the beasts outside my walls, and I may forget your cross.", done: "Hm. You fight cleanly. That will not be forgotten either." },
  },
  bigones: {
    hollow: { title: "Bigger Bites", desc: "Dondochakka thinks you can eat the horned brutes trampling the camp. Three of them.", offer: "You're one of us, don'tcha know! The big horned ones are stompin' on the camp. Eat three!", reward: [["essence", 2], ["moon", 2]] },
  },
};

/** Greetings by race, slotted in after each person's first line (later lines about the story still win).
 *  `released`: what they say while the player is transformed. `hybrid`: to a soul with two natures. */
export const GREET_AS: Record<string, Partial<Record<Race | "hybrid" | "released", string>>> = {
  urahara: {
    reaper: "Welcome, welcome! A brand-new Soul Reaper with a blade that hasn't told you its secrets yet. Lucky me.",
    hollow: "Oh my. A Hollow at my door, polite and everything. Come in, quickly, before Tessai sees your mask and does something regrettable.",
    quincy: "A Quincy! How nostalgic. Your people never liked mine very much. I hope you'll make an exception for a humble shopkeeper.",
    hybrid: "Two natures in one soul. My instruments are spinning. Please come in and stand very still while I take notes.",
    released: "Ah. Could you perhaps do that outside? The shelves are fragile and so am I.",
  },
  yoruichi: {
    hollow: "A Hollow that climbs stairs. Now I've seen everything.", quincy: "A Quincy up here? Your people usually stay on the ground and shoot up.",
    hybrid: "You smell like two different things. Interesting.", released: "Show-off. Do that again and I'll race you.",
  },
  orihime: {
    hollow: "Oh! You have a mask... but you're not scary at all! Are you hungry? I mean, normal food hungry?",
    quincy: "You have a cross just like Ishida-kun's! Are all Quincies this serious?", released: "Wow, you're glowing! Is that normal? Should I get a blanket?",
  },
  chad: { hollow: "...You have a hole like the Arrancar. But your eyes are not hungry. Good.", quincy: "...Ishida's people. Welcome.", released: "...Strong. Very strong." },
  uryu: {
    reaper: "A Soul Reaper. Wonderful. Another one who thinks a sword solves everything.",
    hollow: "Don't move. ...You're talking. Hollows don't talk like that. What are you?",
    quincy: "Another Quincy? That's not possible. I'm supposed to be the last one.",
    hybrid: "Your reiatsu is wrong. Not weak, wrong. Like two people standing in the same place.",
    released: "Put that away before you hurt somebody. Probably me.",
  },
  isshin: { reaper: "Ho! A Soul Reaper in my clinic! Don't tell my kids. Seriously, don't.", hollow: "Huh. Haven't seen a mask like that since... never mind. Come in, you look like you need patching up.", quincy: "A Quincy. My wife was one, you know. Take care of that cross." },
  tessai: { reaper: "A Soul Reaper. I shall prepare tea.", hollow: "Halt. ...The manager has vouched for you. I shall prepare tea. And watch you drink it.", quincy: "A Quincy. The manager will be pleased. I shall prepare tea." },
  nel: {
    reaper: "A Soul Reaper! Are you here to play? You look like Itsygo a bit!", hollow: "You're a Hollow like Nel! Are you lost too? Nel is lost a lot. It's fine!",
    quincy: "Ooh, a Quincy! Do you shoot Hollows? Please don't shoot Nel!", released: "Waaah! So much reiatsu! Nel's hair is standing up!",
  },
  ashido: {
    reaper: "A Soul Reaper in the Menos Forest. The first I've seen in... I don't know how long. Stay close. The trees have teeth.",
    hollow: "A Hollow that hasn't attacked me yet. Either you're not hungry, or you're smarter than the rest. Stay that way.",
    quincy: "A Quincy, here? Your arrows destroy souls. Be careful what you shoot down here: some of them were my friends.",
  },
  pesche: { reaper: "A Soul Reaper?! Stay back! I, Pesche, am a very dangerous guardian!", hollow: "Ah, a fellow Hollow! A gentleman, I hope? Welcome to our humble sands!", quincy: "A Quincy! Please do not shoot me. I am mostly Infinite Slick and very little meat." },
  dondo: { reaper: "A Soul Reaper, don'tcha know! You won't hurt Nel, right? Right?!", hollow: "Another big brother of the sands! Welcome, don'tcha know!", quincy: "A Quincy?! Uh... nice bow, don'tcha know?" },
  jidanbo: { hollow: "HALT! A HOLLOW AT MY GATE! ...But you came through the Senkaimon properly. ...Hmm. Manners still apply!", quincy: "A Quincy! The old rules say I should not let you in. The new rules say you came through the gate. I am confused!", released: "Too much reiatsu! My gate is trembling!" },
  yamamoto: {
    reaper: "So. A Soul Reaper who came the long way. Stand straight in this hall.",
    hollow: "A Hollow, in the First Division's hall. Speak quickly. My patience is a thousand years old and very thin.",
    quincy: "A Quincy. I burned your people's last war down to the ground. Do not make me light another.",
    hybrid: "Two natures. The Central 46 would have you dissected. I have not decided whether to tell them.",
    released: "Release your power in this hall again and you will learn what mine looks like.",
  },
  unohana: { reaper: "Welcome to the Fourth. Do sit. You look as though you've been cut recently.", hollow: "A Hollow who wants healing? How unusual. Lie down; I promise only to look.", quincy: "A Quincy. Your blood vessels shine like a lantern. Fascinating. Do sit.", released: "Please don't do that in my ward." },
  byakuya: { reaper: "A Soul Reaper of no house. You may speak.", hollow: "A Hollow, at the Sixth. You have one sentence.", quincy: "A Quincy. The noble houses still keep records of your people. None of them are kind.", released: "Lower your reiatsu. You are being rude." },
  mayuri: { reaper: "A Soul Reaper. Disappointingly ordinary.", hollow: "A Hollow that thinks! Hold still, I only need a small sample.", quincy: "A Quincy! I studied your kind once. In great detail. Do come closer.", hybrid: "Two races in one specimen?! Nemu, prepare the table. Gently. For now." },
  kukaku: { reaper: "A Soul Reaper, huh? Don't touch the fireworks.", hollow: "A Hollow?! ...You're polite. Fine. Don't eat anyone in my house.", quincy: "A Quincy. My brother would've liked you. Don't touch the fireworks." },
};

/** Things only one race (or a hybrid, or a transformed player) can ask about. */
export const TOPICS_AS: Record<string, Topic[]> = {
  urahara: [
    { id: "power_r", label: "What is my zanpakuto?", text: "Half of your soul, made into a blade. It has a name and a will. When you hear the name, that's Shikai. When you bring its spirit out into the world and beat it, that's Bankai.", when: { race: "reaper" } },
    { id: "power_h", label: "What am I?", text: "A Hollow who kept their mind. That makes you rare and, forgive me, rather valuable. Eat, evolve, and one day tear that mask off yourself. Do not let anyone else do it.", when: { race: "hollow" } },
    { id: "power_q", label: "What can a Quincy do?", text: "Gather reishi from everything around you and shape it. Bows, arrows, blades, even wings, later on. Just remember: your arrows don't send souls on. They end them.", when: { race: "quincy" } },
    { id: "power_x", label: "Why do I feel two things at once?", text: "Because you are two things at once. Your powers will pull at each other. Switch between them and listen to the moment they overlap: that resonance is yours alone.", when: { hybrid: true } },
  ],
  yamamoto: [{ id: "war", label: "About the Quincy war", text: "A thousand years ago they came with their king, and we answered. It was not a war anyone should be proud of. That is all you will get from me.", when: { race: "quincy" } }],
  ashido: [{ id: "eat", label: "Do you think I will eat you?", text: "Every Hollow down here has tried. You're the first who asked first. That's something.", when: { race: "hollow" } }],
  nel: [{ id: "mask", label: "Your mask is cracked.", text: "Nel's mask broke a long time ago! Nel forgot how. Your mask is nice though! Don't let anybody break it!", when: { race: "hollow" } }],
};

/** Fold the race writing into the people and quests. */
export function weave(npcs: NpcDef[], quests: QuestDef[]) {
  for (const n of npcs) {
    const g = GREET_AS[n.id];
    if (g) {
      const lines: Line[] = [];
      for (const r of ["reaper", "hollow", "quincy"] as const) { const t = g[r]; if (t) lines.push({ text: t, when: { race: r, hybrid: false } }); }
      if (g.hybrid) lines.push({ text: g.hybrid, when: { hybrid: true } });
      n.greet.splice(1, 0, ...lines);
      if (g.released) n.greet.push({ text: g.released, when: { released: true } });
    }
    const t = TOPICS_AS[n.id];
    if (t) n.topics.push(...t);
  }
  for (const q of quests) { const v = QUEST_AS[q.id]; if (v) q.as = { ...(q.as ?? {}), ...v }; }
  npcs.push(...RACE_NPCS);
  quests.push(...RACE_QUESTS);
}
