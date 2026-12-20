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
  { id: "rukia", name: "Aoi Shirasagi", title: "Thirteenth Division", realm: "living", site: "house", own: true, when: { race: "reaper" }, look: L("#1a1a22", 5, "#f8dcc0", "#17171d", "#f2f2f2"), trait: "Stern, proud, draws badly.",
    greet: [
      { text: "So you are the one the Thirteenth was told about. A Tamamori stationed in Hoshimiya does not sleep at night. Is that understood?" },
      { text: "You have released your reiken. Good. Now learn to listen to it, not just to swing it.", when: { form: "shikai" } },
      { text: "Shinkai... in this town. Do not let it go to your head. Captains have fallen with Shinkai in their hands.", when: { form: "bankai" } },
      { text: "Seal it. You are frightening the living, and their souls can feel you from three streets away.", when: { released: true } },
    ],
    topics: [
      { id: "konso", label: "What is Okuri?", text: "The soul burial. You press the hilt to a lost soul's brow and send it to Takamahara. A Mukuro you cut is sent on too: cutting the mask washes away the sins it did as a Mukuro." },
      { id: "patrol", label: "What are my duties?", text: "Patrol at night. Answer every spiritual disturbance. Purify every Mukuro you find before it feeds. And report. Always report." },
      { id: "blade", label: "My reiken is silent.", text: "Then you have not asked it properly. Every reiken has a name and a will. When you are strong enough to hear it, it will tell you. Level twenty, they say, for most." },
    ] },
  { id: "grimmjow", name: "Gael Montero", title: "Sixth Fang", realm: "living", site: "ruin", own: true, when: { race: "hollow" }, look: L("#3fa0ff", 9, "#f1c9a5", "#e9e6dc", "#16161a", ["arrancar", "hollow"]), trait: "Restless, violent, honest about it.",
    greet: [
      { text: "Heh. Another one crawled out of the sand. You still smell like you're starving. Good. Starving ones get strong." },
      { text: "You've got a Kaigen now. Show me sometime. Then maybe I'll bother learning your name.", when: { form: "res" } },
      { text: "Nidan Kaigen? ...Tch. Fine. You're not prey anymore.", when: { form: "segunda" } },
      { text: "THAT's more like it! Your reiki's shaking the whole street. Don't put it away on my account.", when: { released: true } },
    ],
    topics: [
      { id: "hunger", label: "Why am I always hungry?", text: "Because that hole in you never closes. You fill it by eating souls: humans, Mukuro, it doesn't matter. Eat enough Mukuro and you change. Stop eating and you rot back into a Coloso." },
      { id: "evolve", label: "How do Mukuro evolve?", text: "Coloso, Cazador, Rey Vacío. You eat your way up. Most get stuck. Some lose their minds on the way. The ones at the top tear their masks off and become Rotos, like me." },
      { id: "reapers", label: "What about the Tamamori?", text: "They'll cut you the second they feel you. Don't run. Make them regret it." },
    ] },
  { id: "ryuken", name: "Ryoichi Tenkai", title: "Director of Hoshimiya General", realm: "living", site: "house", own: true, when: { race: "quincy" }, look: L("#e9e9f0", 8, "#f8dcc0", "#e9e6dc", "#3fa0ff", ["glasses", "quincy"]), trait: "Cold, precise, insists he has quit.",
    greet: [
      { text: "A Seiyumi. I had hoped the bloodline in this town ended with my son. Sit down. You are bleeding seirei everywhere." },
      { text: "Seikō. So the old power still answers. Do not mistake it for something holy.", when: { form: "voll" } },
      { text: "A Sigil. ...You have a letter now. Someone, somewhere, will want it back.", when: { form: "schrift" } },
      { text: "Put your wings away in my hospital.", when: { released: true } },
    ],
    topics: [
      { id: "history", label: "What happened to the Seiyumi?", text: "Two hundred years ago the Tamamori wiped us out. We destroyed the Mukuro we shot, soul and all, and that broke the balance between the worlds. Whether they were right is a question I stopped asking." },
      { id: "arrows", label: "How do spirit arrows work?", text: "You do not make seirei. You gather it from the air, the ground, the walls, and bind it into a bow and arrows. A Seiyumi who cannot gather is just a person with a cross on a string." },
      { id: "kojaku", label: "My bow feels weak.", text: "Then gather more. And practise on moving targets. The things that fly are the honest test." },
    ] },
];

/** Quests only one race is given. */
export const RACE_QUESTS: QuestDef[] = [
  // ---- Soul Reaper: patrols, disturbances, the zanpakuto's name
  { id: "patrol", npc: "rukia", when: { race: "reaper" }, title: "Night Patrol, Hoshimiya", desc: "Purify the Mukuro that come out after dark. Aoi wants a full report.", goal: "Purify 10 Mukuro", obj: { kind: "kill", foe: "hollow", n: 10 },
    offer: "Okuri duty starts tonight. Ten Mukuro. Every one you purify is a soul that does not get eaten. Go.",
    done: "Ten. Your report is late and your handwriting is terrible, but ten. The Thirteenth sends supplies.", reward: [["elixir", 3], ["shard", 12]] },
  { id: "disturbance", npc: "rukia", when: { race: "reaper", quest: "patrol" }, title: "Spiritual Disturbance", desc: "Grieta are tearing open over the town at night. Close two of them.", goal: "Close 2 Grieta", obj: { kind: "kill", foe: "rift", n: 2 },
    offer: "The Technology Bureau flagged tears in the sky. Something is opening Grieta on purpose. Find them at night and break them before more Mukuro come through.",
    done: "Two tears closed. Whoever opens them will notice. Be careful from now on.", reward: [["crystal", 8], ["elixir", 2]] },
  { id: "bladesmen", npc: "rukia", when: { race: "reaper", quest: "disturbance" }, title: "Mukuro with Swords", desc: "Mukuro carrying bone blades have been seen. Find out how good they are.", goal: "Defeat 4 sword Mukuro", obj: { kind: "kill", foe: "swordsman", n: 4 },
    offer: "Mukuro do not use swords. These do. Cut down four and tell me how they fight.",
    done: "They copy Tamamori. Someone is teaching them. I will take this to the captain.", reward: [["ironbar", 6], ["crystal", 6]] },
  { id: "name", npc: "rukia", when: { race: "reaper" }, title: "Hear Its Name", desc: "Awaken your Kaiho: grow strong enough for your reiken to tell you its name.", goal: "Awaken your Kaiho", obj: { kind: "form", form: "shikai", name: "Kaiho" },
    offer: "Your blade is still an Mumei to everyone but itself. Grow strong enough and it will speak. Then come back and tell me its name. ...If you want to.",
    done: "So that is its name. Treat it like a partner, not a tool, and it will not betray you.", reward: [["crystal", 15], ["core", 1]] },
  { id: "bankai_trial", npc: "rukia", when: { race: "reaper", form: "shikai" }, title: "The Second Release", desc: "Materialise your reiken's spirit and subdue it: awaken your Shinkai.", goal: "Awaken your Shinkai", obj: { kind: "form", form: "bankai", name: "Shinkai" },
    offer: "Shinkai takes ten years for most. It took Ren three days and nearly killed him. Whichever you are, do not stop.",
    done: "...Shinkai. I will be reporting this, and they will not believe me.", reward: [["hogyoku", 1], ["crystal", 20]] },
  // ---- Hollow: hunting, devouring, evolving
  { id: "hunt", npc: "grimmjow", when: { race: "hollow" }, title: "Hunger", desc: "Devour other Mukuro. Gael wants to see if you can keep up.", goal: "Devour 12 Mukuro", obj: { kind: "kill", foe: "any", n: 12 },
    offer: "You're weak. Eat. Twelve of them, anything with a mask, and you'll feel the difference. Don't come back hungry.",
    done: "Feel that? That's what a full stomach does. Here. Don't waste it.", reward: [["essence", 1], ["mask", 10]] },
  { id: "prey", npc: "grimmjow", when: { race: "hollow", quest: "hunt" }, title: "Bigger Prey", desc: "The horned brutes are bigger than you. Eat them anyway.", goal: "Devour 3 Huesopez brutes", obj: { kind: "kill", foe: "fishbone", n: 3 },
    offer: "Little ones won't do it anymore. There are big horned bastards around at night. Three. Go.",
    done: "Ha! You're starting to look like something. That's how Cazador are made.", reward: [["essence", 2], ["core", 1]] },
  { id: "evolution", npc: "grimmjow", when: { race: "hollow", quest: "prey" }, title: "Evolution", desc: "Gather the essence of what you have eaten. A Mukuro evolves from it.", goal: "Bring 4 Mukuro Essence", obj: { kind: "collect", item: "essence", n: 4 },
    offer: "Eating isn't enough if it just runs through you. Hold it. Four lumps of essence. That's what you'll change from.",
    done: "Keep it inside you. That's the difference between a Mukuro and an Rotos: knowing what you are.", reward: [["crystal", 12], ["moon", 4]] },
  { id: "res_trial", npc: "grimmjow", when: { race: "hollow" }, title: "Grind, Pantera", desc: "Find the shape you were before the mask was broken: awaken your Kaigen.", goal: "Awaken your Kaigen", obj: { kind: "form", form: "res", name: "Kaigen" },
    offer: "Rotos seal their real power in a sword. Release it and you go back to what you were, but stronger. Find yours.",
    done: "There it is. Now you've got something worth fighting.", reward: [["essence", 2], ["crystal", 15]] },
  { id: "segunda_trial", npc: "grimmjow", when: { race: "hollow", form: "res" }, title: "Nidan Kaigen", desc: "Go past your release. Awaken the second stage that almost nobody reaches.", goal: "Awaken Nidan Kaigen", obj: { kind: "form", form: "segunda", name: "Nidan Kaigen" },
    offer: "There's a stage past Kaigen. Only one Fang ever showed it. You want to beat me? That's where you'll have to go.",
    done: "...Tch. Fine. You win this one. Don't get used to it.", reward: [["hogyoku", 1], ["crystal", 20]] },
  // ---- Quincy: history, arrows, reishi
  { id: "gather", npc: "ryuken", when: { race: "quincy" }, title: "Gathering Seirei", desc: "A Seiyumi's power is what they gather. Bring Ryoichi Seirei Shards from the caves.", goal: "Bring 25 Seirei Shards", obj: { kind: "collect", item: "shard", n: 25 },
    offer: "Before you shoot anything, learn to gather. Twenty-five shards of seirei from the caves. Raw, unbound. Bring them.",
    done: "Adequate. I bound some into tubes for you. Do not waste them on show.", reward: [["ginto", 6], ["crystal", 4]] },
  { id: "flying", npc: "ryuken", when: { race: "quincy", quest: "gather" }, title: "Moving Targets", desc: "Shoot down the Mukuro that fly. The honest test of an archer.", goal: "Destroy 8 flying Mukuro", obj: { kind: "kill", foe: "flyer", n: 8 },
    offer: "Anything can hit a Mukuro standing still. The winged ones decide whether you are an archer. Eight.",
    done: "Your aim is acceptable. Your stance is not. Here.", reward: [["crystal", 10], ["ginto", 4]] },
  { id: "lastquincy", npc: "ryuken", when: { race: "quincy", quest: "flying" }, title: "The Last Seiyumi", desc: "Find Sora Tenkai and speak to him. His father will not.", goal: "Speak with Sora Tenkai", obj: { kind: "talk" }, to: "uryu",
    offer: "My son thinks he is the last Seiyumi. Go and correct him. Do not tell him I sent you.",
    done: "...My father sent you, didn't he. Don't answer that. Fine. Two Seiyumi in one town. Try to keep up.", reward: [["crystal", 8]], knows: ["uryu"] },
  { id: "voll_trial", npc: "ryuken", when: { race: "quincy" }, title: "Seikō", desc: "Draw in more seirei than your body should hold: awaken your Seikō.", goal: "Awaken Seikō", obj: { kind: "form", form: "voll", name: "Seikō" },
    offer: "The final form of a Seiyumi. Wings of seirei, a halo, and everything around you pulled apart into power. Most die without seeing it.",
    done: "You did not die. That puts you ahead of most of our family.", reward: [["crystal", 18], ["core", 2]] },
  { id: "schrift_trial", npc: "ryuken", when: { race: "quincy", form: "voll" }, title: "A Letter of Your Own", desc: "Receive a Sigil: the letter that names your power.", goal: "Receive your Sigil", obj: { kind: "form", form: "schrift", name: "Sigil" },
    offer: "There are Seiyumi who were given letters by their king. A Sigil. A power with a name. If one is coming to you, it will come.",
    done: "A letter. ...I hope you never learn who gave it to you.", reward: [["hogyoku", 1], ["seal", 1]] },
  // ---- a soul with two natures
  { id: "twosouls", npc: "urahara", when: { hybrid: true, quest: "rift" }, title: "Two Souls, One Body", desc: "Kasamatsu wants to measure what you are. Purify Mukuro while he watches the readings.", goal: "Purify 15 Mukuro", obj: { kind: "kill", foe: "any", n: 15 },
    offer: "Two natures in one soul... my instruments do not know what to call you, and neither do I. Fight. Fifteen Mukuro. I will watch the needle.",
    done: "Fascinating. The needle went both ways at once. Take these, and please do not explode in my shop.", reward: [["crystal", 15], ["essence", 1], ["ginto", 3]] },
];

/** Older quests in each race's own words. */
export const QUEST_AS: Record<string, Partial<Record<Race | "hybrid", QuestVariant>>> = {
  rift: {
    hollow: { title: "Scent of the Rift", desc: "Something huge came through near here. Follow the smell to the scorched crater.", offer: "You can smell it too, can't you? Something enormous came through near here. I would very much like to know what. You'd find it faster than me." },
    quincy: { title: "The Burnt Crater", desc: "Something tore the sky open. Find the crater and read the seirei left behind.", offer: "A Seiyumi can read seirei better than my instruments. Something burnt the ground nearby. Would you mind reading it for me?" },
  },
  giant: {
    hollow: { title: "Eat the Giant", desc: "A Coloso is many Mukuro in one body. Call it down with Mukuro Bait and devour it.", goal: "Devour the Coloso", done: "You ate a Coloso. Hm. I did not expect to see that today. Here, for the indigestion.", reward: [["sigil", 1], ["essence", 2]] },
    quincy: { title: "The Largest Target", desc: "Make Mukuro Bait, draw the Coloso into the open at night, and bring it down.", done: "Shot down a Coloso. Your ancestors would be insufferable about it. Take this.", reward: [["sigil", 1], ["ginto", 4]] },
  },
  pride: {
    reaper: { title: "Rivalry with a Seiyumi", desc: "Sora refuses to let a Tamamori outscore him. Purify a dozen Mukuro.", offer: "A Tamamori. Of course. Let's settle this properly: twelve Mukuro. Whoever purifies them first.", done: "...Fine. You won. This time. Don't expect me to say it again." },
    hollow: { title: "Prey for a Seiyumi", desc: "Sora will only trust a Mukuro that hunts its own kind. Destroy a dozen Mukuro in front of him.", offer: "A Mukuro. Talking. ...If you are really on our side, prove it. Twelve of your own kind. I'll be watching with an arrow nocked.", done: "You actually did it. I don't trust you. But I'll stop aiming at you.", reward: [["essence", 1], ["elixir", 2]] },
    quincy: { title: "Two Seiyumi, One Count", desc: "Sora wants to see what another Seiyumi can do. Destroy a dozen Mukuro.", offer: "Another Seiyumi? Then we keep count together. Twelve. Show me your arrows.", done: "Your form is sloppy. Your aim is not. Take these, a Seiyumi should never run out.", reward: [["ginto", 6], ["crystal", 5]] },
  },
  tag: {
    hollow: { title: "Eternal Tag (Pim's rules)", desc: "The Cazador chasing Pim are hunting you too. Eat six of them.", offer: "You're a Mukuro too! Then you can play tag with Pim! The Cazador are It. Eat six!", reward: [["essence", 2], ["moon", 3]] },
  },
  trial: {
    hollow: { title: "A Mukuro at the Court", desc: "The Head Captain will not cut down a Mukuro who kills ten of the beasts at his walls. Probably.", offer: "A Mukuro, inside my gates. Under any other day you would already be ash. Ten of the beasts outside. Then we will speak.", done: "You fought for the court. I do not understand it, and I will not forget it. Take this seal." },
    quincy: { title: "A Seiyumi at the Court", desc: "The Head Captain remembers the war with the Seiyumi. Earn his tolerance: ten beasts outside the walls.", offer: "The last time a Seiyumi stood in this hall, half of it burned. Ten of the beasts outside my walls, and I may forget your cross.", done: "Hm. You fight cleanly. That will not be forgotten either." },
  },
  bigones: {
    hollow: { title: "Bigger Bites", desc: "Bongo thinks you can eat the horned brutes trampling the camp. Three of them.", offer: "You're one of us, ya hear! The big horned ones are stompin' on the camp. Eat three!", reward: [["essence", 2], ["moon", 2]] },
  },
};

/** Greetings by race, slotted in after each person's first line (later lines about the story still win).
 *  `released`: what they say while the player is transformed. `hybrid`: to a soul with two natures. */
export const GREET_AS: Record<string, Partial<Record<Race | "hybrid" | "released", string>>> = {
  urahara: {
    reaper: "Welcome, welcome! A brand-new Tamamori with a blade that hasn't told you its secrets yet. Lucky me.",
    hollow: "Oh my. A Mukuro at my door, polite and everything. Come in, quickly, before Gantetsu sees your mask and does something regrettable.",
    quincy: "A Seiyumi! How nostalgic. Your people never liked mine very much. I hope you'll make an exception for a humble shopkeeper.",
    hybrid: "Two natures in one soul. My instruments are spinning. Please come in and stand very still while I take notes.",
    released: "Ah. Could you perhaps do that outside? The shelves are fragile and so am I.",
  },
  yoruichi: {
    hollow: "A Mukuro that climbs stairs. Now I've seen everything.", quincy: "A Seiyumi up here? Your people usually stay on the ground and shoot up.",
    hybrid: "You smell like two different things. Interesting.", released: "Show-off. Do that again and I'll race you.",
  },
  orihime: {
    hollow: "Oh! You have a mask... but you're not scary at all! Are you hungry? I mean, normal food hungry?",
    quincy: "You have a cross just like Tenkai-kun's! Are all Seiyumi this serious?", released: "Wow, you're glowing! Is that normal? Should I get a blanket?",
  },
  chad: { hollow: "...You have a hole like the Rotos. But your eyes are not hungry. Good.", quincy: "...Tenkai's people. Welcome.", released: "...Strong. Very strong." },
  uryu: {
    reaper: "A Tamamori. Wonderful. Another one who thinks a sword solves everything.",
    hollow: "Don't move. ...You're talking. Mukuro don't talk like that. What are you?",
    quincy: "Another Seiyumi? That's not possible. I'm supposed to be the last one.",
    hybrid: "Your reiki is wrong. Not weak, wrong. Like two people standing in the same place.",
    released: "Put that away before you hurt somebody. Probably me.",
  },
  isshin: { reaper: "Ho! A Tamamori in my clinic! Don't tell my kids. Seriously, don't.", hollow: "Huh. Haven't seen a mask like that since... never mind. Come in, you look like you need patching up.", quincy: "A Seiyumi. My wife was one, you know. Take care of that cross." },
  tessai: { reaper: "A Tamamori. I shall prepare tea.", hollow: "Halt. ...The manager has vouched for you. I shall prepare tea. And watch you drink it.", quincy: "A Seiyumi. The manager will be pleased. I shall prepare tea." },
  nel: {
    reaper: "A Tamamori! Are you here to play? You look like Wen a bit!", hollow: "You're a Mukuro like Pim! Are you lost too? Pim is lost a lot. It's fine!",
    quincy: "Ooh, a Seiyumi! Do you shoot Mukuro? Please don't shoot Pim!", released: "Waaah! So much reiki! Pim's hair is standing up!",
  },
  ashido: {
    reaper: "A Tamamori in the Coloso Forest. The first I've seen in... I don't know how long. Stay close. The trees have teeth.",
    hollow: "A Mukuro that hasn't attacked me yet. Either you're not hungry, or you're smarter than the rest. Stay that way.",
    quincy: "A Seiyumi, here? Your arrows destroy souls. Be careful what you shoot down here: some of them were my friends.",
  },
  pesche: { reaper: "A Tamamori?! Stay back! I, Pancho, am a very dangerous guardian!", hollow: "Ah, a fellow Mukuro! A gentleman, I hope? Welcome to our humble sands!", quincy: "A Seiyumi! Please do not shoot me. I am mostly Infinite Slick and very little meat." },
  dondo: { reaper: "A Tamamori, ya hear! You won't hurt Pim, right? Right?!", hollow: "Another big brother of the sands! Welcome, ya hear!", quincy: "A Seiyumi?! Uh... nice bow, ya hear?" },
  jidanbo: { hollow: "HALT! A MUKURO AT MY GATE! ...But you came through the Kamimon properly. ...Hmm. Manners still apply!", quincy: "A Seiyumi! The old rules say I should not let you in. The new rules say you came through the gate. I am confused!", released: "Too much reiki! My gate is trembling!" },
  yamamoto: {
    reaper: "So. A Tamamori who came the long way. Stand straight in this hall.",
    hollow: "A Mukuro, in the First Division's hall. Speak quickly. My patience is a thousand years old and very thin.",
    quincy: "A Seiyumi. I burned your people's last war down to the ground. Do not make me light another.",
    hybrid: "Two natures. The Central 46 would have you dissected. I have not decided whether to tell them.",
    released: "Release your power in this hall again and you will learn what mine looks like.",
  },
  unohana: { reaper: "Welcome to the Fourth. Do sit. You look as though you've been cut recently.", hollow: "A Mukuro who wants healing? How unusual. Lie down; I promise only to look.", quincy: "A Seiyumi. Your blood vessels shine like a lantern. Fascinating. Do sit.", released: "Please don't do that in my ward." },
  byakuya: { reaper: "A Tamamori of no house. You may speak.", hollow: "A Mukuro, at the Sixth. You have one sentence.", quincy: "A Seiyumi. The noble houses still keep records of your people. None of them are kind.", released: "Lower your reiki. You are being rude." },
  mayuri: { reaper: "A Tamamori. Disappointingly ordinary.", hollow: "A Mukuro that thinks! Hold still, I only need a small sample.", quincy: "A Seiyumi! I studied your kind once. In great detail. Do come closer.", hybrid: "Two races in one specimen?! Nemi, prepare the table. Gently. For now." },
  kukaku: { reaper: "A Tamamori, huh? Don't touch the fireworks.", hollow: "A Mukuro?! ...You're polite. Fine. Don't eat anyone in my house.", quincy: "A Seiyumi. My brother would've liked you. Don't touch the fireworks." },
};

/** Things only one race (or a hybrid, or a transformed player) can ask about. */
export const TOPICS_AS: Record<string, Topic[]> = {
  urahara: [
    { id: "power_r", label: "What is my reiken?", text: "Half of your soul, made into a blade. It has a name and a will. When you hear the name, that's Kaiho. When you bring its spirit out into the world and beat it, that's Shinkai.", when: { race: "reaper" } },
    { id: "power_h", label: "What am I?", text: "A Mukuro who kept their mind. That makes you rare and, forgive me, rather valuable. Eat, evolve, and one day tear that mask off yourself. Do not let anyone else do it.", when: { race: "hollow" } },
    { id: "power_q", label: "What can a Seiyumi do?", text: "Gather seirei from everything around you and shape it. Bows, arrows, blades, even wings, later on. Just remember: your arrows don't send souls on. They end them.", when: { race: "quincy" } },
    { id: "power_x", label: "Why do I feel two things at once?", text: "Because you are two things at once. Your powers will pull at each other. Switch between them and listen to the moment they overlap: that resonance is yours alone.", when: { hybrid: true } },
  ],
  yamamoto: [{ id: "war", label: "About the Seiyumi war", text: "A thousand years ago they came with their king, and we answered. It was not a war anyone should be proud of. That is all you will get from me.", when: { race: "quincy" } }],
  ashido: [{ id: "eat", label: "Do you think I will eat you?", text: "Every Mukuro down here has tried. You're the first who asked first. That's something.", when: { race: "hollow" } }],
  nel: [{ id: "mask", label: "Your mask is cracked.", text: "Pim's mask broke a long time ago! Pim forgot how. Your mask is nice though! Don't let anybody break it!", when: { race: "hollow" } }],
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
