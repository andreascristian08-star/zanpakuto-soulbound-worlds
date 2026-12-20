// Recurring people: characters who travel the Living World's new lands, keep the same face and name wherever they
// are met, and change as the story does. Each moves between biomes as their story moves on (`roam`: the last entry
// whose condition holds is where they are now), speaks differently after each Living World boss, and carries a
// questline of connected tasks: investigations, exploration, hidden finds, contracts, preparation for a boss.
// Three of them come only to one race; hybrids hear extra words. This file is data: story.ts folds it in, the
// engine places them (Game.people) and tracks the new kinds of objective.
import { outfitFor } from "./look";
import type { NpcDef, QuestDef } from "./story";

const L = (hair: string, style: number, skin: string, robe: string, sash: string, gear?: string[]) => ({ hair, style, skin, robe, sash, outfit: outfitFor(gear), ...(gear ? { gear } : {}) });
const AFTER = { menos: { boss: "menos" as const }, kyoru: { boss: "kyoru" as const }, fischer: { boss: "fischer" as const }, gate: { realm: "hueco" as const } };

export const RECURRING: NpcDef[] = [
  {
    id: "kaito", name: "Kaito Mizushima", title: "Research officer, on loan from the Twelfth", realm: "living", site: "camp", key: true, look: L("#2a3a5a", 3, "#f1d2b4", "#17171d", "#6a8aaa", ["glasses"]),
    trait: "Talks fast, measures everything, has not slept since he arrived.",
    roam: [{ biome: "town" }, { biome: "forest", when: AFTER.menos }, { biome: "corruption", when: AFTER.kyoru }, { biome: "cemetery", when: AFTER.fischer }, { biome: "town", when: AFTER.gate }],
    greet: [
      { text: "Don't step there, that's a sensor. Mizushima. Twelfth Division, sort of. Karakura's spiritual readings have been wrong for weeks and nobody else seems bothered." },
      { text: "You dropped the Menos. Do you understand what that means? Something that size does not wander. It was pushed. I want to know what by.", when: AFTER.menos },
      { text: "An Arrancar. In the Living World. Torn mask, a sword, and a temper. The readings around the crater were purple for three days after. Purple, in a reishi count! That is not a colour reishi should be.", when: AFTER.kyoru },
      { text: "Grand Fischer. That thing has eaten Soul Reapers for fifty years and you finished it. My instruments went quiet afterwards. I don't trust quiet.", when: AFTER.fischer },
      { text: "You've crossed over. You've stood in Hueco Mundo and come back with your soul in one piece. I have eleven hundred questions. Sit down.", when: AFTER.gate },
    ],
    topics: [
      { id: "kaito_who", label: "Who are you, really?", text: "A researcher the Twelfth lends out when it wants someone out of the way. I asked too many questions about where the Hogyoku research went. So: exile, with instruments. I'm making the most of it." },
      { id: "kaito_readings", label: "What do your readings say?", text: "The walls between the worlds are thin here, thinner every week. Hollows come through where they shouldn't. Tablets turn up in places that were bare stone a month ago. Something is pressing on this town from the other side." },
      { id: "kaito_menos", label: "Where did the Menos come from?", text: "It came through a tear somebody had already widened. Not by accident. The forest edges are full of the same scars. Help me find them.", when: AFTER.menos },
      { id: "kaito_purple", label: "What is the purple in the readings?", text: "Corrupted reishi. Spirit particles that forgot what they were. It pools where an Arrancar's pressure soaked into the ground. The land rots around it. I've named one zone. There will be more.", when: AFTER.kyoru },
      { id: "kaito_wall", label: "Why are you at the graves now?", text: "Because the dead don't stay quiet here any more. Fischer fed on souls for decades; the graves around his hunting grounds are empty in the wrong way. If the wall to Hueco Mundo is going to give, it gives where the dead are thin.", when: AFTER.fischer },
      { id: "kaito_key", label: "About the Garganta Key...", text: "Four fragments, four great Hollows. Each one carried a piece of a door it never knew it held. Fused at a Rift Altar, they force a Garganta open. I have the theory. You have the fragments. Let's not tell the Twelfth which of us did the work.", when: AFTER.fischer },
      { id: "kaito_hybrid", label: "Do my readings look strange to you?", text: "Strange? You read as two things at once, and both of them are loud. My instruments keep trying to decide what you are and giving up. Honestly, it's the best data I've had all month.", when: { hybrid: true } },
    ],
  },
  {
    id: "oriha", name: "Oriha Sendo", title: "Travelling merchant", realm: "living", site: "camp", key: true, look: L("#c8782e", 6, "#f4d8bc", "#5a3a5a", "#ffd23c", ["hat", "scarf"]),
    trait: "Laughs at her own prices. Remembers every face she's sold to.",
    roam: [{ biome: "village" }, { biome: "town", when: AFTER.menos }, { biome: "coast", when: AFTER.kyoru }, { biome: "river", when: AFTER.fischer }],
    greet: [
      { text: "A customer! In a dead village! Either you're lost or you're the kind of person I like. Oriha Sendo. I sell what the road gives me." },
      { text: "Business has been wonderful since the big one fell. People are brave again. Brave people buy lanterns.", when: AFTER.menos },
      { text: "I moved to the coast. Inland the air tastes like a struck match now, ever since that swordsman came through. You can't sell a lantern to someone too scared to walk at night.", when: AFTER.kyoru },
      { text: "The river towns say a monster with a lure finally died. They're throwing festivals. I'm selling the festival lanterns. Thank you for my best season ever.", when: AFTER.fischer },
    ],
    topics: [
      { id: "oriha_who", label: "Why travel the roads alone?", text: "My family ran a shop in a village like this one. Hollows came, the village emptied, the shop stayed. I take the road now so I'm never the last one left in a place." },
      { id: "oriha_see", label: "You can see Hollows?", text: "Since I was little. Most people in these parts can, a bit. It's the water, my grandmother said. Or the graves. She said a lot of things." },
      { id: "oriha_rumours", label: "Heard any rumours?", text: "The cemetery to the west has lanterns that light themselves. There's a shrine on a mountaintop nobody built. And a man in a white mask walks the black grass at night. I don't sell to him.", when: AFTER.menos },
      { id: "oriha_kyoru", label: "What do people say about the swordsman?", text: "That he wasn't hungry. That's what scared them. Hollows are hungry. That one was bored.", when: AFTER.kyoru },
    ],
  },
  {
    id: "ayame", name: "Professor Ayame Kurosawa", title: "Archaeologist of the old worlds", realm: "living", site: "ruin", key: true, look: L("#d8d4cc", 7, "#ecc8a8", "#6a5a3a", "#3a2a1a", ["glasses", "hat"]),
    trait: "Reads inscriptions aloud whether you asked or not.",
    roam: [{ biome: "plains" }, { biome: "mountain", when: AFTER.menos }, { biome: "village", when: AFTER.kyoru }, { biome: "cemetery", when: AFTER.fischer }],
    greet: [
      { text: "Mind the stones, they're older than the town. Kurosawa. I study what the worlds wrote down before anyone could read." },
      { text: "The giant fell and the tablets changed. I'm not being poetic. Inscriptions I copied last month say different things now.", when: AFTER.menos },
      { text: "I found a battlefield under the old village. Swords from both sides, and no record of either. Someone fought a war here and decided nobody should remember it.", when: AFTER.kyoru },
      { text: "Fifty years of missing souls, explained in one fight. The graves will tell their own stories now. I intend to listen.", when: AFTER.fischer },
    ],
    topics: [
      { id: "ayame_who", label: "How did you start this work?", text: "My teacher found a tablet in his garden that described his own death, dated forty years ahead. He was right to the day. I've been reading stones ever since, trying to understand who writes them." },
      { id: "ayame_tablets", label: "Who writes the tablets?", text: "Scribes of every world. Soul Reapers, Quincies, things that were never people. The stones seem to choose where they surface. I think they surface where they're needed." },
      { id: "ayame_peak", label: "What is on the mountain?", text: "A shrine nobody built, on a peak nobody climbs. The lanterns there are lit. I want to know who is keeping them lit.", when: AFTER.menos },
      { id: "ayame_war", label: "Tell me about the forgotten war.", text: "Nine days, by the tally marks. Quincy arrows and Soul Reaper blades in the same trench. If they fought each other here, it was before the purge. If they fought together, it was against something worse.", when: AFTER.kyoru },
    ],
  },
  {
    id: "stranger", name: "The Masked Stranger", title: "Seen where the grass turns black", realm: "living", site: "camp", when: AFTER.menos, look: L("#16161a", 9, "#e8e4dc", "#e9e6dc", "#16161a", ["maskside", "cape"]),
    trait: "Never stands in moonlight. Knows your name.",
    roam: [{ biome: "corruption" }, { biome: "cemetery", when: AFTER.kyoru }, { biome: "corruption", when: AFTER.fischer }],
    greet: [
      { text: "You killed the Gillian. Good. It was mine, once. A long time ago. Don't look so surprised. Even giants have a beginning." },
      { text: "The one with the sword came looking for me. He found you instead. He was always unlucky.", when: AFTER.kyoru },
      { text: "Fischer is gone. The hunting grounds are open. Others will come to feed on them. You've made a hole, little soul. Something will fill it.", when: AFTER.fischer },
      { text: "You stood in the white desert and kept your mind. Then you understand what I am, and why I stay on this side.", when: AFTER.gate },
    ],
    topics: [
      { id: "stranger_who", label: "What are you?", text: "Something that tore its mask halfway and stopped. Not Hollow enough to go home. Not anything enough to stay. I walk where the worlds are wounded because that is where I can breathe." },
      { id: "stranger_corrupt", label: "What made this black ground?", text: "Hunger pressed into the soil. When a strong Hollow stands in one place too long, the land starts to remember being eaten. It spreads." },
      { id: "stranger_kyoru", label: "Did you know Kyoru?", text: "I knew what he was going to become. That's a different thing. He wanted to be numbered among the strong. He was numbered among the dead instead.", when: AFTER.kyoru },
      { id: "stranger_hueco", label: "Tell me about Hueco Mundo.", text: "A desert under a moon that never moves. Sand made of bone. A forest of stone trees under it where the Menos graze on each other. Go, if you must. Do not go hungry.", when: AFTER.fischer },
      { id: "stranger_hollow", label: "I feel the hunger too.", text: "I know. I can smell it. Feed it on things that deserve it, and it will serve you instead of the other way round. That's the only advice I have ever been given that was worth anything.", when: { race: "hollow" } },
    ],
  },
  // ----- people of one race -----
  {
    id: "haruka", name: "Haruka Shiba", title: "Zanpakuto historian", realm: "living", site: "camp", when: { race: "reaper" }, look: L("#1a1a22", 4, "#f6dcc2", "#17171d", "#c8102e", ["swordback", "hairpieces"]),
    trait: "Has a notebook full of the names of swords whose owners are dead.",
    roam: [{ biome: "bamboo" }, { biome: "mountain", when: AFTER.kyoru }, { biome: "cemetery", when: AFTER.fischer }],
    greet: [
      { text: "A Shinigami out here? Then your sword hasn't spoken to you yet. They never send the ones who already know their blade's name." },
      { text: "Your zanpakuto has a name now. I can hear it in how you hold it. Don't tell me. A name is a promise between two souls.", when: { form: "shikai" } },
      { text: "Bankai. In my lifetime I've written down nine. Yours makes ten. Let me look at your hands... yes. They'll stop shaking in a year or so.", when: { form: "bankai" } },
    ],
    topics: [
      { id: "haruka_who", label: "Why record swords?", text: "Every zanpakuto dies with its owner. The name goes with them. I write them down so somebody remembers. My brother's is the first page." },
      { id: "haruka_inner", label: "What is the Inner World?", text: "Where your blade lives. A storm, a ruined city, a garden: it takes the shape of your soul. When the voice calls you there, go. It only calls a few times before it stops asking." },
      { id: "haruka_hybrid", label: "My blade and my other half quarrel.", text: "Then you carry two voices, and your sword has to share a house with a stranger. Be patient with it. And with the stranger.", when: { hybrid: true } },
    ],
  },
  {
    id: "oldbone", name: "Old Bone", title: "An ancient Hollow who stopped eating", realm: "living", site: "camp", when: { race: "hollow" }, look: L("#e8e4dc", 2, "#c8c0b0", "#3a3a40", "#e8e4dc", ["jawmask", "hornhelm"]),
    trait: "Older than the town. Talks like he has all the time in the world, because he does.",
    roam: [{ biome: "village" }, { biome: "corruption", when: AFTER.kyoru }, { biome: "mountain", when: AFTER.fischer }],
    greet: [
      { text: "Young one. You still have the hunger in your mouth. Sit. I won't eat you. I haven't eaten anyone in two hundred years." },
      { text: "You've torn your mask and kept your mind. Resurrección. I never managed it. Show an old Hollow what he missed.", when: { form: "res" } },
      { text: "The Arrancar is dead and the black ground spreads. His hunger outlived him. Be careful yours doesn't outlive you.", when: AFTER.kyoru },
    ],
    topics: [
      { id: "oldbone_who", label: "Why did you stop eating?", text: "I ate a monk once. He was praying when I did it. His prayer stayed with me, in my belly, saying itself over and over. After a century of it I found I'd stopped being hungry." },
      { id: "oldbone_evolve", label: "How do Hollows grow stronger?", text: "Eat. Then eat the ones who ate. Gillian, Adjuchas, Vasto Lorde: each step you lose a little more of who you were. The trick is to keep one thing. Hold on to one memory and never eat it." },
      { id: "oldbone_hybrid", label: "I have more than a Hollow inside me.", text: "Ha! Then your hunger has a roommate. That's not a curse. That's someone to argue with at night. Every Hollow should be so lucky.", when: { hybrid: true } },
    ],
  },
  {
    id: "elise", name: "Elise Ritter", title: "Quincy historian, in hiding", realm: "living", site: "camp", when: { race: "quincy" }, look: L("#f2e6c8", 8, "#f6e2cc", "#eef4ff", "#5aaad4", ["glasses", "cape"]),
    trait: "Keeps a Quincy cross under her collar and her voice low.",
    roam: [{ biome: "river" }, { biome: "town", when: AFTER.menos }, { biome: "cemetery", when: AFTER.fischer }],
    greet: [
      { text: "...You're one of us. Keep your voice down. Two hundred years since the purge and I still don't say the word out loud near a town." },
      { text: "Wings of light. Vollständig. My grandmother described it and I thought she was exaggerating. She wasn't.", when: { form: "voll" } },
      { text: "Fischer killed Quincies too, you know. Not only Shinigami. I'll light a candle tonight for the ones it took.", when: AFTER.fischer },
    ],
    topics: [
      { id: "elise_who", label: "Why hide?", text: "Because the court never apologised and never forgot. The last time Quincies gathered in the open, a whole season of us disappeared. We survive by being scattered." },
      { id: "elise_reishi", label: "Why is reishi thick here?", text: "The land around rivers holds it like a sponge. Old Quincy towns were built on riverbanks for that reason. Our bows drink from the water's memory." },
      { id: "elise_hybrid", label: "My Quincy blood fights my other half.", text: "Of course it does. We were made to end Hollows and to outlast Shinigami. Tell it to stand down. You're the one in charge. Remind it every morning.", when: { hybrid: true } },
    ],
  },
];

const Q = (q: QuestDef) => q;
/** Their questlines. Each step needs the one before it; the story's milestones open the later ones. */
export const RECURRING_QUESTS: QuestDef[] = [
  // Kaito: the disturbance, chapter by chapter
  Q({ id: "k1", npc: "kaito", title: "Strange Readings", desc: "Kaito's instruments flicker near something left behind. Find a sign of the disturbance: a broken blade, a marking, an old camp.", goal: "Discover a sign of the disturbance", obj: { kind: "count", what: "remnant", n: 1 },
    offer: "There's something out there leaking reishi. A thing someone dropped, or a mark someone made. Walk the land and look closely. Press [T] when you find it.", done: "That's it. That's the signature. You have good eyes. Keep them.", reward: [["shard", 8], ["reishi_crystal", 2]] }),
  Q({ id: "k2", npc: "kaito", title: "The Giant's Shadow", desc: "Bring Kaito Hollow masks to calibrate his instruments against something enormous.", goal: "Collect 8 Hollow Mask Fragments", obj: { kind: "collect", item: "mask", n: 8 }, when: { quest: "k1" },
    offer: "The big readings look like a shadow over the whole sky. To read a shadow, I need to know what casts it. Mask fragments. Eight should do.", done: "Huge. Hollow. Hungry. And pressing through the sky from the other side. Here. Bait, for when you're ready to meet it. Above ground, at night.", reward: [["bait", 1], ["crystal", 4]] }),
  Q({ id: "k3", npc: "kaito", title: "Purple Traces", desc: "Since the Menos fell, the readings have turned violet. Find where the land is corrupted and look for what is left there.", goal: "Find a sign of corruption in the Spiritual Corruption", obj: { kind: "find", biome: "corruption" }, when: { quest: "k2", boss: "menos" },
    offer: "Violet in a reishi count. Find the place where the land has gone black, and bring me back what you saw.", done: "Rot. Spiritual rot. It's spreading from where something strong stood still. This is new. This is very, very bad. Here, you've earned these.", reward: [["corrupt_reishi", 3], ["ember", 1]] }),
  Q({ id: "k4", npc: "kaito", title: "Arrancar Signatures", desc: "Strong Hollows carry the Arrancar's pressure now. Defeat elite foes so Kaito can study what is left.", goal: "Defeat 3 elite foes", obj: { kind: "count", what: "elite", n: 3 }, when: { quest: "k3", boss: "kyoru" },
    offer: "After Kyoru, some ordinary Hollows read like they've been near him. Faster, harder, wrong. Put three of the strong ones down. I'll read what they leave.", done: "Every one of them carried a trace of him. He didn't come alone. He came first.", reward: [["breachshard", 8], ["condensed_stone", 4]] }),
  Q({ id: "k5", npc: "kaito", title: "The Weight of the Wall", desc: "The wall between worlds is giving way in the Spiritual Breaches. Clear one, and bring Kaito what it showed you.", goal: "Clear a Spiritual Breach", obj: { kind: "count", what: "breach", n: 1 }, when: { quest: "k4", boss: "fischer" },
    offer: "The breaches are where the wall has already split. Go into one, reach its heart, come out. Then we'll know how long we have.", done: "Not long. Not long at all. The fragments, the key, the door. We need the door shut from the other side, which means somebody has to go through it.", reward: [["spirit_marble", 6], ["respec", 1]] }),
  Q({ id: "k6", npc: "kaito", title: "Readings from the Other Side", desc: "Cross into Hueco Mundo with the Garganta Key, then ask the Masked Stranger what he knows.", goal: "Reach Hueco Mundo, then speak to the Masked Stranger", obj: { kind: "talk" }, to: "stranger", when: { quest: "k5", realm: "hueco" },
    offer: "You've been through. Now find the stranger in the black grass. He's from over there. He'll talk to someone who's seen it.", done: "So you've been to my home. Tell the little researcher: the moon there doesn't move, and something under the sand is listening.", reward: [["sigil", 1], ["essence", 3]] }),
  // Oriha: the road's errands
  Q({ id: "o1", npc: "oriha", title: "Supplies for the Road", desc: "Oriha needs bamboo for crates. Cut it in a bamboo forest.", goal: "Collect 10 Bamboo", obj: { kind: "collect", item: "bamboo", n: 10 },
    offer: "My crates are falling apart. Bamboo! Ten canes. The forest of it is east of somewhere, I'm sure you'll find it.", done: "Perfect. Here, split planks and a couple of lanterns: you'll want both if you keep walking where I walk.", reward: [["bamboo_planks", 20], ["lantern", 2]] }),
  Q({ id: "o2", npc: "oriha", title: "Lamps for the Dark Streets", desc: "Make a street lamp and bring it to Oriha in Karakura Town.", goal: "Bring a Street Lamp", obj: { kind: "collect", item: "streetlamp", n: 1 }, when: { quest: "o1", boss: "menos" },
    offer: "The town wants light on every corner since the giant came. I sell lamps, I don't make them. You've got a furnace, haven't you?", done: "Beautiful. I'll sell ten like it before sundown. Take these: the finest tiles and windows on the road.", reward: [["window", 6], ["deco_tile", 12], ["marble", 8]] }),
  Q({ id: "o3", npc: "oriha", title: "Clear the Coast Road", desc: "Hollows prowl the coast road. Hunt them so Oriha's carts can pass.", goal: "Defeat 10 Hollows", obj: { kind: "kill", foe: "any", n: 10, realm: "living" }, when: { quest: "o2", boss: "kyoru" },
    offer: "A contract, then, a proper one. Ten Hollows off the coast road and I'll pay in things you can't buy anywhere else.", done: "The road's open, the fish are fresh, and you're owed. Crystal from a wreck and something that glows.", reward: [["quincy_crystal", 2], ["ember", 1], ["coral", 4]] }),
  Q({ id: "o4", npc: "oriha", title: "A Lantern for Every Grave", desc: "Oriha wants to honour the river towns' dead. Make stone lanterns and bring them.", goal: "Collect 4 Stone Lanterns", obj: { kind: "collect", item: "stone_lantern", n: 4 }, when: { quest: "o3", boss: "fischer" },
    offer: "Fischer's dead and the river towns can bury their people properly at last. Four stone lanterns. I'll carry them to the graves myself.", done: "For the ones it took. Thank you. Here, the last of my real treasures.", reward: [["spirit_marble", 8], ["spiritstone", 4], ["inscription", 1]] }),
  // Ayame: what the stones say
  Q({ id: "a1", npc: "ayame", title: "Words in Stone", desc: "Read two carved tablets for Professor Kurosawa.", goal: "Read 2 carved tablets", obj: { kind: "count", what: "tablet", n: 2 },
    offer: "There are stones all over this land with writing on them. Read two. Then come back and tell me what they said. I'll know if you're lying.", done: "Hmm. These two disagree with each other. Wonderful. Disagreement means someone is hiding something.", reward: [["inscription", 1], ["ancient_stone", 6]] }),
  Q({ id: "a2", npc: "ayame", title: "The Shrine on the Peak", desc: "Climb into the mountains and find the shrine nobody built.", goal: "Reach the Mountains", obj: { kind: "biome", biome: "mountain" }, when: { quest: "a1", boss: "menos" },
    offer: "Mountains, a peak, a shrine with its lanterns lit. Go and see who keeps them lit. Take a warm coat.", done: "Nobody? The lanterns lit themselves? ...Then the shrine is keeping itself. Take this stone. It came from the shrine's foundations.", reward: [["spiritstone", 4], ["stone_lantern", 2]] }),
  Q({ id: "a3", npc: "ayame", title: "The Forgotten War", desc: "Search an abandoned village for traces of the war nobody remembers.", goal: "Find a sign of the old war in an Abandoned Village", obj: { kind: "find", biome: "village" }, when: { quest: "a2", boss: "kyoru" },
    offer: "Under the old village is a battlefield. Look for what was left behind. A blade, a mark, anything.", done: "A Shinigami's blade with a Quincy's cross scratched in the guard. They fought together. Against what? ...I'll find out.", reward: [["ember", 1], ["masonry", 10], ["moss_brick", 10]] }),
  Q({ id: "a4", npc: "ayame", title: "What the Breaches Remember", desc: "The breaches hold the oldest writing of all. Clear two of them.", goal: "Clear 2 Spiritual Breaches", obj: { kind: "count", what: "breach", n: 2 }, when: { quest: "a3", boss: "fischer" },
    offer: "Inside the breaches the walls are covered in writing from before the split. Go in, twice. Copy what you can.", done: "Before the split there was one world. And something lived in all of it at once. I think it's waking up.", reward: [["sealed_stone", 4], ["inscription", 2], ["ancient_stone", 10]] }),
  // The Masked Stranger: what lies across
  Q({ id: "s1", npc: "stranger", title: "Hunger in the Dark", desc: "Hunt the strong ones the corruption breeds.", goal: "Defeat 2 elite foes", obj: { kind: "count", what: "elite", n: 2 }, when: { boss: "menos" },
    offer: "The black ground breeds strong hunters. Kill two. I want to see if you can.", done: "You can. Take their bones. Build something out of them that lasts longer than they did.", reward: [["bone_block", 6], ["mask", 12]] }),
  Q({ id: "s2", npc: "stranger", title: "A Name Without a Face", desc: "Go to the old cemetery and stand among the graves at night.", goal: "Reach the Old Cemetery", obj: { kind: "biome", biome: "cemetery" }, when: { quest: "s1", boss: "kyoru" },
    offer: "There's a grave in the old cemetery with no name on it. It was mine, once, before the mask. Go and stand by it. Tell me if it's still there.", done: "Still there. Good. Then someone remembers, even if it's only a stone.", reward: [["moon", 1], ["gravestone", 1]] }),
  Q({ id: "s3", npc: "stranger", title: "Beyond the Garganta", desc: "Force the Garganta open and set foot in Hueco Mundo.", goal: "Reach Hueco Mundo", obj: { kind: "realm", realm: "hueco" }, when: { quest: "s2", boss: "fischer" },
    offer: "Four fragments make the key. You have them, or soon will. Go through. See the moon that doesn't move. Then come back and tell me if it still looks hungry.", done: "...You came back whole. Few do. Take this sand. It's from home.", reward: [["essence", 3], ["breachshard", 10]] }),
  // Haruka (Soul Reapers)
  Q({ id: "h1", npc: "haruka", title: "The Sleeping Blade", desc: "Hear your zanpakuto's name: awaken Shikai.", goal: "Awaken Shikai", obj: { kind: "form", form: "shikai", name: "Shikai" }, when: { race: "reaper" },
    offer: "When your blade calls, go into your Inner World and win its name. Come back and I'll write it down. Or not. Your choice.", done: "I won't ask its name. Here: embers from my own forge. Feed them to what you've learned.", reward: [["ember", 2]] }),
  Q({ id: "h2", npc: "haruka", title: "Swords of the Fallen", desc: "Find a fallen Soul Reaper's blade in the old cemetery.", goal: "Find a sign of the fallen in the Old Cemetery", obj: { kind: "find", biome: "cemetery" }, when: { quest: "h1", boss: "fischer" },
    offer: "Fischer took Shinigami for fifty years. Their swords are somewhere. In the cemetery, if anyone was kind. Find one.", done: "Rusted, broken, nameless. I'll put it on the first empty page. Take this. You walk where they walked.", reward: [["reishi_crystal", 4], ["spiritstone", 2]] }),
  Q({ id: "h3", npc: "haruka", title: "The Tenth Bankai", desc: "Awaken your Bankai.", goal: "Awaken Bankai", obj: { kind: "form", form: "bankai", name: "Bankai" }, when: { quest: "h2" },
    offer: "Some never reach the second release. Some reach it and wish they hadn't. Go and find out which you are.", done: "The tenth. My brother's was the first. You'd have liked him.", reward: [["spiritstone", 6], ["ember", 2]] }),
  // Old Bone (Hollows)
  Q({ id: "b1", npc: "oldbone", title: "The First Hunger", desc: "Feed: defeat Hollows, as Hollows have always done.", goal: "Defeat 10 Hollows", obj: { kind: "kill", foe: "any", n: 10 }, when: { race: "hollow" },
    offer: "Go and eat, young one. Ten of them. Then come back and tell me if you still remember your name.", done: "You remember it? Good. Keep it. That's the only lesson.", reward: [["mask", 10], ["bone_block", 4]] }),
  Q({ id: "b2", npc: "oldbone", title: "Shed the Mask", desc: "Tear your mask and return to your true shape: awaken Resurrección.", goal: "Awaken Resurrección", obj: { kind: "form", form: "res", name: "Resurrección" }, when: { quest: "b1" },
    offer: "Tear it. Not all the way. Enough to see your own face behind it. I'll wait. I'm good at waiting.", done: "So that's what you looked like. Hm. Not bad. Take this. It's what my mask turned into when I stopped eating.", reward: [["ember", 2], ["corrupt_reishi", 3]] }),
  Q({ id: "b3", npc: "oldbone", title: "Hunting Signatures", desc: "Hunt the strong ones carrying the Arrancar's pressure.", goal: "Defeat 4 elite foes", obj: { kind: "count", what: "elite", n: 4 }, when: { quest: "b2", boss: "kyoru" },
    offer: "Kyoru's hunger leaked into the strong ones. Four of them. Eat what's left of him so it doesn't eat you.", done: "Done. You're not prey anymore. You haven't been for a while, I think.", reward: [["essence", 2], ["condensed_stone", 6]] }),
  // Elise (Quincies)
  Q({ id: "e1", npc: "elise", title: "Ashes of the Purge", desc: "Find a trace of the Quincies who died in the purge, in the old cemetery.", goal: "Find a sign of the purge in the Old Cemetery", obj: { kind: "find", biome: "cemetery" }, when: { race: "quincy" },
    offer: "Somewhere among the graves is a stone with a cross on it. Ours. Find it. Don't tell anyone what it is.", done: "A cross, worn almost smooth. Someone kept it clean, once. Here: crystal from my family's last bow.", reward: [["quincy_crystal", 3]] }),
  Q({ id: "e2", npc: "elise", title: "Reishi Thick as Rain", desc: "Gather reishi crystal from deep caves.", goal: "Collect 4 Reishi Crystals", obj: { kind: "collect", item: "reishi_crystal", n: 4 }, when: { quest: "e1" },
    offer: "Reishi grows into crystal deep under the riverlands. Bring four. I'll show you what an arrow drawn from them can do.", done: "Feel that? Your bow will. Sixty arrows, and marble to build a house a Quincy could live in.", reward: [["arrow", 60], ["spirit_marble", 4]] }),
  Q({ id: "e3", npc: "elise", title: "The Letter in the Blood", desc: "Take the wings of light: awaken Vollständig.", goal: "Awaken Vollständig", obj: { kind: "form", form: "voll", name: "Vollständig" }, when: { quest: "e2", boss: "fischer" },
    offer: "There is a form our grandmothers whispered about. Wings, a halo, the whole sky as a quiver. Find it in yourself.", done: "...She wasn't exaggerating. Grandmother, I'm sorry I doubted you.", reward: [["ember", 2], ["quincy_crystal", 4]] }),
];

// ---------- things the land remembers ----------
/** Discoveries: what a remnant in the land says, by biome (the same spot always says the same). */
export const REMNANT_TEXT: Record<string, string[]> = {
  forest: ["An empty camp. Three bedrolls, one fire, and a Soul Reaper's sash tied to a branch as if to mark the way back. Nobody came back.", "A shrine's offering bowl, still full of rainwater and a single coin from a reign two hundred years gone.", "A broken zanpakuto, snapped at the guard, pushed into a tree trunk as a grave marker."],
  village: ["A child's drawing of a Hollow, pinned to a door. It is accurate. The child saw it clearly.", "A Shinigami's blade with a Quincy cross scratched into its guard. Someone owned both.", "A well rope cut clean through. The bucket is still at the bottom, full of white sand."],
  cemetery: ["A grave with no name. The ground in front of it is worn smooth, as if someone stands here every night.", "A gravestone carved with a Quincy cross, worn almost flat. Someone has kept it free of moss.", "A rusted zanpakuto laid on a grave, its hilt wrapped in fresh cloth."],
  corruption: ["Claw marks in the stone, three metres up. Whatever made them was standing still, waiting.", "A torn half of a white mask, warm to the touch. It is not a Hollow's. It is too old.", "A violet sigil burned into the ground. Grass will not grow inside it, but flowers bloom right at its edge."],
  mountain: ["An old battle standard, faded to grey, wedged between rocks on the peak. The crest is a Quincy cross over a Soul Reaper's flower.", "A lantern that has been burning for longer than anyone can say. The oil never runs low."],
  town: ["A shop's back room with a hidden floor and a Senkaimon diagram scratched underneath. Someone was planning to leave.", "A note in a mailbox, addressed to nobody: 'The sky is thin over this street. Don't stand under it at night.'"],
  bamboo: ["A meditation stone, hollowed by knees. Next to it, a wooden sword with a name burned into the blade, then scratched out.", "A shrine with no deity, only a mirror. Your reflection blinks a moment after you do."],
  river: ["A riverboat's figurehead carved like a Hollow mask, as if to ward off the real ones.", "Quincy arrows of pale wood, stuck in the bank in a perfect circle. Nothing inside it has rotted."],
  coast: ["A wrecked fishing boat with a sword hilt nailed to the mast. It points out to sea.", "Footprints in wet sand that go out into the waves and do not come back."],
  plains: ["A field of flowers in a perfect ring, around a spot where nothing grows.", "A tablet fragment half-buried in the grass. The carving says: 'Here the first Hollow was buried as a man.'"],
};
/** Rare world events, one at a time, chosen by the day (the same for every player): each needs a place and a point in the story. */
export type WorldEvent = "surge" | "sky" | "apparition" | "whispers";
export const EVENT_TEXT: Record<WorldEvent, [string, string]> = {
  surge: ["Hollow activity", "The night is full of hunger. Hollows are coming through everywhere."],
  sky: ["Spiritual energy in the sky", "Violet light ripples across the sky. Something on the other side is pressing hard."],
  apparition: ["A figure among the graves", "Someone stands among the graves who was not there a moment ago."],
  whispers: ["Voices in the empty houses", "The abandoned houses whisper at night. None of the voices are alive."],
};
