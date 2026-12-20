<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture
- The game lives in src/game: engine.ts (canvas engine class, no React), zanpakuto.ts (roster data), BleachGame.tsx (React HUD). Why: keeps the 60fps loop out of React renders; HUD polls engine.snapshot() every 100ms.
- Engine is constructed only inside useEffect. Why: canvas/window are browser-only and the route is SSR'd.
- Saves live in the Cloud table `worlds` (one row per world, own rows only) and are written from the browser client in BleachGame.tsx. Why: RLS scopes rows to the player, so no server function is needed.
- A save stores the world seed plus a diff against the freshly generated tiles (Game.serialize/load), never the whole map. Why: keeps rows small; changing generate() invalidates old saves, so bump SaveData.v when it changes.
- Game.update() must not touch the canvas or DOM. Why: src/test/engine.test.ts runs it headless with a fake canvas.
- The pack is Game.bag (src/game/bag.ts): 50 cells, the first 10 are the hotbar; stacks hold up to 100 (tools, weapons and keys 1). Game.inv is a view over it (reading counts, writing adds or removes). Moves go through Game.slotClick/returnHand only. Why: one place keeps totals right, so items never vanish or copy.
- The player sprite comes only from look.ts (bodyPix → spritePix), used by the engine and the creator preview. Why: one source keeps the preview identical to the in-game character.
- Enemy pursuit goes through Game.sees() (range + line of sight); non-boss enemies wander otherwise. Why: owner rule, covered by src/test/engine.test.ts.
- New tile or item ids are appended, never renumbered, and generate() is left unchanged. Why: saves store tile ids and a diff against the generated map.
- Item pixel art lives only in src/game/icons.ts (iconRects); the HUD, drops, held items and tiles in TILE_ART all draw from it. Why: an item must look the same in the menu and in the world.
- Every Item needs an entry in ITEMS, ITEM_NAME, ITEM_COLOR, ITEM_DESC and icons.ts BUILD. Why: the Record types fail the typecheck otherwise, and inventory is built from ITEMS.
- Digging tools are entries in TOOLS, resolved through toolOf(); block-to-tool matching is TOOL_CLASS. Why: one place decides dig speed and tier gates, covered by src/test/engine.test.ts.
- A recipe names its crafting station in Recipe.station (none = by hand); Game.nearStation() checks it. Why: the forge list and recipe book read the same field.
- Doors are in DOORS and SOLID; only Game.hits() lets the player through them. Why: enemies, shots and sight must still be blocked.
- window.__game is set in dev only, for browser checks to set up scenes. Why: there is no other way to reach the engine from a test page.
- Story content (realms, bosses, people, quests, lore, chapters) is plain data in src/game/story.ts; the engine only reads it. Why: a new boss or quest is an appended entry, and boss numbers are tuned in BOSSES.
- Each realm is its own map: generate() run with a realm-seeded rng, then plan()/stamp() add sites; SaveData holds one tile diff per realm. Why: generate() stays untouched and a realm is identical on every visit.
- v1 saves diff against the map without buildings (Game.legacy): take `orig` before stamping tiles for them. Why: older worlds must keep loading.
- Story progress changes only through Game.accept/complete/summon/travel, which enforce once-only quests and boss order. Why: owner rules, covered by src/test/engine.test.ts.
- Story screens live in src/game/StoryUI.tsx and read the snapshot; ambience is src/game/audio.ts, one shared layer set retuned per scene. Why: no overlapping sound, HUD stays out of the engine.

- Multiplayer (docs/multiplayer/README.md) is host-authoritative: the owner's hosting tab owns the world, each player owns only their character. Why: no server; saved world changes must come from one place.
- Shared-world code lives in src/game/net (protocol, session, transport, saves, api) and src/game/MultiplayerUI.tsx; the engine only exposes netState(), applyTile(), others/drawRemote and the flags shared/readOnly/coop. Why: keeps networking out of the 60fps engine and testable headless.
- Every incoming network message goes through net/protocol.ts parse(); never read raw payloads. Why: other players' browsers are untrusted.
- A shared save is WorldDoc (host: seed + diffs + tileSeq) plus one CharSave per player, merged with mergeSave() before new Game(). Why: the engine loads shared and single-player worlds the same way; generate() stays untouched.
- Clients never write mp_* tables directly: only through the mp_* SECURITY DEFINER functions, with version checks. Why: RLS + no stale overwrites. Schema changes go through Lovable (docs/multiplayer/phase1-migration.sql).
- A guest in the host's realm shares the host's monsters (host runs them, guests draw them and send hits) and changes the world only through NetHooks; the host checks every ask in Game.host*(). Elsewhere a guest is readOnly. Why: one authority, so items and rewards are never lost or copied.
- Every guest ask carries a rid and is answered once (repeats get the cached answer); items leave a guest's bag before a chest put and arrive only after the host's yes. Why: lossy networks must not duplicate items.
- Block changes made by generating a realm are not player changes: swap() silences onSet while generating. Why: guests generate the same realm themselves.
- src/test/multiplayer.test.ts runs several real Game clients over MemoryHub; extend it for every multiplayer feature. Why: the only way to test two players without a live backend.
- New characters choose a race; the rare outcomes come from server dice (docs/update-2-migration.sql, roll.ts) that stay fixed until used. Why: refreshing must not reroll 1 in 200 / 1 in 800.
- A power's name stays hidden in every screen until Snapshot.revealed (level 20). Why: owner rule; check new UI against it.
- Tablets are read through Snapshot.reading (Game.tabletAt), never loreById(dialog.id). Why: each tablet has its own saved inscription.
- Natural blocks draw from Game.tileTex (cached 16x16 textures); body animation comes from the Pose in look.ts bodyRects. Why: one source for every sprite, and fast drawing.
- src/test/rpg.test.ts covers tablets, rolls, forms, attributes, skills, bows, dodge and chests.
- Hueco Mundo is reached only with the Garganta Key (one fragment from each boss in story.ts KEY_BOSSES, fused at a Rift Altar); Soul Society only through the generated Senkaimon gates in Game.gateKeys. A boss with `fragment` set joins the key recipe automatically. Why: owner rule; covered in src/test/engine.test.ts.
- New generated sites are appended at the end of plan() with their own rng (as the Senkaimon are). Why: existing worlds must keep every older place where it was.
- Boss damage is recorded per player only through Game.recordBossDmg (clamped to remaining life; guest hits carry a hit number the host counts once). On a boss's fall the host's MpSession.bossSplit decides who is within BOSS_REWARD_RANGE (200 blocks) and each one's experience share; everything else in the reward goes to all of them. Why: no duplicate or out-of-range rewards.
- The boss health bar (src/game/BossBar.tsx) reads Snapshot.boss; hits reach it through Game.noteBossHit (the host relays them to guests in StateMsg.bh). Why: every player sees the same hits.
- Chests are Chest { name, cells } sized by their tile (CHEST_SIZE: 20/30/40/50/60); older saves' item counts become cells via chestFrom(). Guests move chest stacks only through chestPut/chestTake with a cell number, answered by the host. Why: one authority; nothing lost from old saves.
- Recipes belong to races through Recipe.races / CAT_RACE, filed per race with Recipe.cats; Game.craft refuses recipes not in this character's list. Why: owner rule, each race has its own menu.
- Trees are drawn whole from trees.ts (kind by place, leaves and column: Game.kindAt); LOG/QUARTZ/leaf tiles still hold the shape and are never drawn one by one. Each kind gives its own wood (TREE[kind].wood). Why: generate() stays untouched, old worlds get the new trees.
- New worlds get gen = 2 (SaveData.gen): Game.reshape() runs right after generate() (fewer cave mouths, long tunnels). Old worlds keep gen 1 and their shape. Why: a save is a diff against the generated map.
- Light is spread block by block (Game.spreadLight), slowed by solid blocks; held torches and lanterns add a light at the hand. Why: caves light up, rock blocks light.
- Ordinary Hollows are drawn from hollows.ts by look (Game.lookOf); every non-boss spawn goes through Game.allowedKind (no Adjuchas outside Hueco Mundo, no Menos Grande or Vasto Lorde except from spawnBoss). Why: owner rule.
- Every humanoid (player, other players, NPCs) is drawn from look.ts spritePix frames (POSE_FRAMES) with an outline; Look.gear adds named pieces. Why: one base model, as on the reference sheet.
- The sealed zanpakuto is the same for every Soul Reaper; Shikai/Bankai/True Bankai shapes and how each Bankai fights come from blades.ts (bladeStyle). Why: owner rule.
- Race people and quest variants are data in racestory.ts (woven into NPCS/QUESTS); conditions can ask race, hybrid, form and released. Game.syncStory keeps story.races/forms/form current. Why: dialogue answers to who the player is.
- Past the map's edges the world is endless (chunks.ts, 64-block chunks made from the seed). Use Game.get/set/topAt/wallAt/tkey for any x; never index tiles/top/walls with an x that may be outside 0..WW. Chunk changes are saved in SaveData.chunks. Why: the map itself and old saves are unchanged.

- Characters (players and NPCs) share one base model in look.ts: `bodyRects` → `spritePix`. A Look may carry `outfit` (index into OUTFITS) and `gear` (ids from ACCESSORIES). Both are optional and travel in the net LookSchema. Menus draw people with `CharSprite`/`AnimatedSprite` from Sprite.tsx, so they match the game. NPC outfits follow their gear (`outfitFor`). The body is the owner's reference base model copied pixel for pixel (17×27, parts HEAD/TORSO/ARM_BACK/ARM_FRONT/HIPS/LEG_* in look.ts); animations move those parts, never redraw them. Hair styles are pixel maps (HAIR) on the same grid. A held item is drawn at Sprite.hand; the holding arm is part of the sprite (BodyOpts.armAng, one of ARM_STEPS, via Game.armStep/armWorld), so it stays joined to the shoulder. Add new outfits or accessories at the end of those lists; do not reorder them.
- Light from other players (their body glow, Bankai form and a held torch/lantern/lamp/campfire) is part of the light map on every screen. `heldLightOf` is the one table for what a held item lights.

- Host migration: when the owner leaves (or is silent for HOST_AWAY_MS), the present guest with the lowest session id stands in (MpSession.elect/promote): it runs monsters, answers asks and numbers block changes after the newest one known. Guests keep a log of applied block changes so a stand-in can catch others up. When the owner returns, the stand-in hands over the changes past the owner's tseq (handOver → takeHandover, accepted only right after hosting starts) and steps back. A stand-in saves the world with mp_standin_save_world (docs/update-5-migration.sql: members only, only while the owner's tab is silent, never older). Why: play goes on without the host; nothing built meanwhile is lost.
- Everything a player makes visible (shots, bursts, explosions, felled trees, chops, attack/cast/dash/hurt/block poses) is recorded as Fx in Game.fxOut and sent in StateMsg.fx; others replay it with Game.playFx, look only (ghost shots hurt nothing). Add an fx() call when adding a new visible effect. Why: every player sees every animation.
- Menos Grande, Kyoru, the lost girl and both forms of Grand Fischer are drawn from frames cut out of the owner's own reference sheets (public/bosses/<name>.png + .json atlases; src/game/sheets.ts loads them; feet anchored by ax/ay). bosses.ts / hollows.ts drawings are only the fallback before the atlases load and in headless tests. The Fischer cinematics show the sheet's own painted panels (fischer_mask, art_*). Why: owner rule, the bosses must look exactly like their sheets.

- Private instances ("pockets": Game.inner for awakening trials, Game.dungeon for Spiritual Breaches) have their own small tile map; get/set/topAt/wallAt route to `Game.pocket`, and the world's enemies, shots, drops, hazards and NPCs are stashed and restored on exit. netState reports the stashed world position with `tr: true`; the world's fight is never sent into a pocket. Why: nothing done inside touches the shared world, and saves keep the world position.
- Breach mouths are not tiles: dungeons.ts breachesIn() places them from the seed over the realm's *generated* ground (Game.origSolid), so every player finds the same ones and generate()/plan() stay untouched. The inside is laid out anew per run (layoutBreach). Why: deterministic for multiplayer, replayable with varying layouts.
- Elite foes (combat.ts ELITES) are made only through Game.makeElite (never bosses, after allowedKind); the variant travels in FoeSchema.el and KillSchema.el so guests draw it and get its reward. Why: one place keeps spawn rules and rewards right.
- Action keys (Q X Z C H V F, then Y at level 15 and O at 35) come from the loadout in use (Game.loadout, saved in Prog.loadouts; abilities.ts SLOT_KEYS). The HUD calls Game.useSlot(i); "power"/"final" follow the race of the weapon in hand. Ability mastery (Prog.abil, abilities.ts ABIL_PERKS) is gained in Game.useAbility and changes how castAbility works at each level. Race combinations (COMBOS) are tracked in Game.combo through comboStart/comboCast/comboMelee/comboArrow. Why: one place per concern; guests' finishes are ordinary hits the host judges.
- Ancient Knowledge (knowledge.ts COLLECTIONS) is counted from tablets read (story.tabs → tablet cat) and breach inscriptions (Prog.know.tablets "insc:i"); Game.checkKnowledge completes collections and applies their unlock (Recipe.know gates crafting; Prog.know.research raises damage against a boss or softens trials; "breaches" reveals hidden breaches). Why: unlocks are real and saved per character.
- Boss rematches (challenges.ts) are started only through Game.challenge/startChallenge (guests: the summon ask with `ch`); every rematch carries the REMATCH bit in Enemy.ch, so the story's drops and fragments are never paid twice. Challenge numbers come from chalAtk/chalHp, never by editing BOSSES. Why: owner rule, first-encounter stats stay unchanged.
- New blocks (ids 71 and up) are entries in src/game/blocks.ts BLOCKS: mining, drop, placement, collision, light and their 16x16 pixel pattern (blockPixels) come from the entry; the engine merges them into its tables at load and icons.ts draws their icons from the same pixels. Decorations and water (DECO) never block and can be built over (REPLACE). Append new blocks at the end of BLOCKS; add new item keys to BLOCK_ITEM_KEYS. Why: one source per block, ids never renumbered.
- The Living World's new biomes exist only in endless chunks made by livingchunk.ts makeLivingChunk; which chunks those are is SaveData.biomeFront ([west, east] chunk indices made the old way). New worlds get [0, 0]; older worlds get the explored range plus one chunk, decided once and saved (Game.frontOf). generate() and makeChunk are unchanged. Why: explored or built land never changes; every player gets the same land from the seed.
- Weather comes only from weather.ts weatherAt(seed, climate, day, time): the climate is the biome or realm at the player (Game.climate), and day/time are shared in multiplayer, so players in one place see the same weather and lightning (lightningAt by world-time second). Game.weather feeds the wind, the daylight (dim) and the sky; drawAtmosphere/drawBiomeBack draw it. Why: no weather state to sync or save.
- Environmental sound stays one shared layer set in audio.ts Ambience (wind, drone, rain, water, a closing low-pass for caves, a music bus that ducks under speech): Game.scene picks the music by biome/time/depth (bosses first), Game.soundEnv passes weather, depth and nearby water and plays rate-limited positional one-shots (Ambience.spot) and footsteps by ground. Why: no overlapping loops; boss music always wins.

## Recurring people, discoveries and world events (recurring.ts)
- RECURRING NpcDefs have `roam`: a list of `{ when, biome }` stages. `travellerSpot(id)` finds the spot for the latest stage that holds, from the player's own story, so each player sees people where their own story puts them. plan() skips roam NPCs, so the core map is unchanged.
- Questlines live in RECURRING_QUESTS. Objective kinds `count` (breach/elite/tablet/remnant via countQuest), `find` (remnant of a biome via discoverRemnant), `biome` (via discover) and `realm`.
- REMNANT blocks (unmineable) carry REMNANT_TEXT per biome; found ones go in story.found as `rem@<biome>` and show in the journal Knowledge tab.
- worldEvent() is deterministic by seed, day and place; add new events to WorldEvent and EVENT_TEXT and draw them in render, never in update.

## The sea (boats, breath, deep sea, wrecks)
- Breach doorways are DOOR_W (3) wide and open DOOR_H (4) above the higher floor, with steps; the dungeon test checks every layout. Gates only fill and clear the open part of a doorway.
- No breach mouth within a few blocks of original water (origWet), and spawnEnemy skips spots with water (wetNear).
- Boat: `boat` item, boardBoat/leaveBoat/sail; netState `bt` lets others draw it. Breath: BREATH_PER_BUBBLE seconds per bubble, 6 (9 with a tide_charm), updateBreath in update, drawBreath in render.
- Deep sea: coast basins, oysters (OYSTER drops pearl) and wrecks (WRECK_WOOD, sunken chests use seaLoot) only in chunks outside `seaFront` (saved; old worlds keep explored coasts as they were).

## Seasons and the shared sky (weather.ts, trees.ts)
- The Living World has one sky: spellKind draws from SEASON_SKY by season, then localKind shows it per biome (snow biome and winter: rain→snow, heavy/storm→heavysnow; desert: wind→sand, heavy/storm→rain; corruption: storm→spirit). Hueco and Soul Society keep REALM_SKY.
- Season = seasonOf(real UTC date) (Game.season(), pin with seasonPin in tests). Trees repaint per season (paintCrown season arg, cache key includes it), leafColors for falling leaves, drawSeasonTop paints snow / fallen leaves / flowers over open ground (render only). The snow biome is unchanged all year.

## Corrupted Shrines (dungeons.ts + engine)
- The Living World always has SHRINE_COUNT (15) named shrines: slot i in its gen-th life stands near shrineSpot(seed, i, gen), nudged onto dry ground by Game.shrineAt. `shrineGens` is world state (saved as `shrines`, sent by the host as `sh`; a guest asks with req op "shrine"). applyShrineFall only moves the life that was cleared.
- Every breach's layout is layoutSeed(b, prog.breaches.runs[id]): fixed until cleared. prog.breaches.inside keeps rooms/chests done when a player leaves part-way.
- Foe strength: breachPower(b, level) (hp and damage, by stars 1 Medium / 2 Hard / 3 Nightmare), damage applied through Enemy.pw in strike().
- Background changes between biomes cross-fade (biomeFadeStep / drawBiomeLayer); the old-land sky blend (skyWd/skyWs) eases instead of jumping.

## Death, crates, futons, sealed shrines
- Death: after the animation `fallen()` (breach: exitBreach(false, true)), `dropBelongings()` (everything but Game.bound items) into a DEATH_CRATE chest via makeCrate (host; guests ask with req op "crate"), then `deadWait` until the UI calls respawn(). Crates last CRATE_LIFE seconds (host `crates`, broadcast as `cr`).
- Futons: BED + FUTON_R (two blocks). Right click → useFuton: spawn point; at night sleep. The night passes when this player and every remote (`zz`) sleep; only the host moves the clock.
- Breaches are sealed until the heart falls (or the player dies). Shrine rooms won are world state `shrineProg` (req op "sroom", host state `sp`); noteShrineRoom applies another player's win inside the same shrine.
- Fog: drawFog (cached soft noise textures per light level, three parallax layers anchored to the ground).
- Scattered breaches move on when cleared too: `breachGens` ("realm:stretch" → times, world state, host `bg`, req op "bfall"); breachesIn takes the generation per stretch.
- HUD vitals (Vitals.tsx) redraw at most every STEP_MS from pre-drawn sprites and banded fills; keep per-pixel loops out of them.

## Names (the game is sold)
- Everything a player can read uses this game's own names: Tamamori / Mukuro / Seiyumi, Reiken, Kaiho / Shinkai / Zenkai, Reiki, Takamahara, Páramo Blanco and so on. Never write names, terms or catchphrases from other works into display text.
- Code ids stay as they were ("reaper", "hollow", "quincy", item and NPC ids) so saves keep working. Old saved power ids and wielder names are mapped by fingerprint (`nameKey` in zanpakuto.ts, `RENAMED` in races.ts, `bladeOf`).
- The boss art sheets in public/bosses were drawn from outside reference sheets and should be redrawn before release.
