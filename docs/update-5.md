# Update 5 — shared animations, host migration, accessories

## For the owner: one SQL step (optional but recommended)
Run `docs/update-5-migration.sql` in the SQL editor (Lovable Cloud → SQL editor), as with earlier updates.
It adds one function so the player who keeps the world running while you are away can **save** it.
Without it, play still goes on when you leave, and what others build is handed to you when you come back,
as long as one of them is still in the world.

## What changed
- **The world keeps going when the host leaves.** One of the other players takes over at once (or after 5 s if the host just drops). The rest follow them; building, chests, monsters and bosses keep working. When the host returns, everything changed meanwhile is handed back.
- **Everyone sees everything.** Other players' attacks, Ceros, arrows and abilities, explosions, dashes (with afterimages), getting hurt, blocking, falling down, trees being chopped and falling, all play on every screen. These are looks only: someone else's shot never hits twice.
- **Accessories redrawn** for the new body, and the character creator laid out in aligned groups.
- Protocol is now 3: **everyone must refresh** after the update.
