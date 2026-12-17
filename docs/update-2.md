# Update 2 — what changed and the one setup step

## One setup step (2 minutes)
Run `docs/update-2-migration.sql` once in Lovable: **More → Database → Manage → SQL editor**, paste, **Run**.
It adds server-side character dice so a rare 1 in 200 hybrid or 1 in 800 all-races roll cannot be rerolled by refreshing.
Until it is run, the game still works and rolls in the browser instead.

## Character
- New characters choose **Soul Reaper, Hollow or Quincy** and shape their look. The power stays hidden (no name anywhere) until level 20.
- 1 in 800: all three races; otherwise 1 in 200: a hybrid of two. Shown right after the character arrives.
- **Character panel (K or the Character button):** Attributes (spend level-up points with + / −, then confirm; Kikanshinki resets), Skills (three trees per race), Powers (hidden until 20, then the name, technique and transformations), Mastery.
- HUD: stamina bar, level and experience bar, unspent points badge.

## Controls
- Left click: attack / use. **Right click:** aim a bow (then left click to draw and release), open a chest.
- **R** transform · **Q / F** your race's powers · **Ctrl** dodge · **G** change arrow type · **K** character · Shift sprint.

## Fixes
- Every carved tablet now shows its own inscription (the reading window used the old shared lore). The journal lists every tablet found. More varied openings and fragments.
- The power's name no longer appears early (HUD, inventory, creation, world lists).

## Multiplayer (built on the existing system)
In the host's realm, everyone shares: the same monsters and bosses (hits checked by the host; everyone who fought gets their own XP, drops and boss credit, once), digging and building through the host, and chests (items move only on the host's yes; two players can't take the same item). Guests can call bosses; boss life grows with the party. Enemy shots and falling-Cero warnings are shared. In another realm, a guest explores alone.

## Look and feel
Walk, run, jump, fall, landing squash, take-off stretch, dodge lean, hit recoil, breathing and blinking; a ready stance with weapons; swaying grass; textured dirt, stone, sand, snow, sandstone and ice; glinting gems.

## Tests
65 automated tests (engine, multiplayer with several clients over lossy networks, and the new RPG systems).
