# Multiplayer — Phase 1

Host-authoritative co-op for 2–4 players on Supabase (Lovable Cloud). No external server.

## What works in Phase 1

- **Multiplayer menu** (title screen → Multiplayer): My Worlds, Host World, Join World, player name.
- **Host a world**: brand-new (roll a zanpakuto) or a *copy* of one of your single-player worlds (the original is untouched).
- **Private join codes**: 6 characters, unique. Owners can make a new code (the old one stops working at once) and set the player limit (2–4).
- **Own character per player per world**: race, powers, level, attributes, inventory, skills, quests, look and position are saved separately for every player.
- **Real-time sync**: position, facing, walking/jumping, swings, held item, Bankai/forms, Hollow mask, level, life. Movement is interpolated (drawn 200 ms in the past, blended between updates), so it stays smooth at 6 updates/second.
- **Name tags** with ★ for the host, level, life bar, and "lagging" / "reconnecting…" labels. Other players also show on the minimap.
- **Players panel** (P key or the Players button): connected players, role, level, race, realm, ping, the join code with a Copy button, New join code (host), Leave world.
- **Connection pill**: online/reconnecting, player count, ping.
- **The host's world reaches everyone**: block changes are numbered and sent; guests that miss some (lost message, reconnect) ask for exactly those; a guest too far behind reloads the saved world automatically. Guests follow the host's day/night.
- **Disconnect and reconnect**: short drops keep the player ("reconnecting…"); after 12 s they are removed and everyone is told. Closing the tab says goodbye at once.
- **Host leaves or drops**: guests see a clear notice at once (or after 5 s for a drop), their character is saved immediately, they can keep exploring or leave, and they are told when the host is back.
- **Safe saving**: the host autosaves the world every 30 s (and when someone joins); every player autosaves their own character (20–30 s), plus on leave. Saves carry a version number: an older tab or stale copy can never overwrite a newer save.
- **One host tab per world**: a second tab is refused, with a "Host here instead" option.

### Deliberately not in Phase 1 (comes in Phase 2)

Guests cannot change the world yet (blocks, chests, bosses). They get a clear message if they try. This is what prevents duplicated or lost items until shared building, chests and combat are added properly.
Each player fights their own monsters for now; the host's monsters are not shared.

## Setup (one time)

1. **Apply the database change.** In Lovable, send this message:

   > Apply the SQL migration in `docs/multiplayer/phase1-migration.sql` exactly as written. It only adds new tables (mp_worlds, mp_members, mp_characters, mp_join_attempts), their row level security, the mp_* functions and two policies on realtime.messages for private channels. Do not change the existing `worlds` table or any game code. After applying it, regenerate the Supabase types.

2. **Realtime**: Lovable Cloud includes Supabase Realtime. Private channels are used (`mp:<world id>`), authorised by the policies in the migration. Nothing else to switch on.

3. Play: sign in → Multiplayer → Host World → give the code to a friend → they sign in → Multiplayer → Join World.

## How it fits together

```
Game (engine.ts)  ←→  MpSession (net/session.ts)  ←→  Transport (net/transport.ts)
  netState()           movement, block log,            SupabaseTransport: Realtime
  applyTile()          interpolation, presence,          broadcast + presence
  others / drawRemote  host-away, catch-up              MemoryHub: in-process (tests)
        ↑
  MultiplayerUI.tsx: menu, useMultiplayer (hosting claim, autosave, notices), MpHud
        ↓
  net/api.ts → mp_* database functions (the only way to write)      net/saves.ts → WorldDoc + CharSave
```

| File | Role |
|---|---|
| `src/game/net/protocol.ts` | Message formats; every incoming message is validated (zod) and range-checked |
| `src/game/net/session.ts` | One player's connection: host/guest roles, sends, interpolation, block sync, timeouts |
| `src/game/net/interp.ts` | Smooth movement between updates |
| `src/game/net/transport.ts` | Transport interface + in-memory hub for tests (latency, jitter, loss, duplicates, drops) |
| `src/game/net/supabaseTransport.ts` | Supabase Realtime private channel |
| `src/game/net/saves.ts` | World save vs character save, merged into one SaveData for the engine |
| `src/game/net/api.ts` | Database calls |
| `src/game/MultiplayerUI.tsx` | Menu, connection hook, in-game overlays |
| `docs/multiplayer/phase1-migration.sql` | Tables, RLS, functions, realtime policies |

Engine changes are small: flags `shared`, `readOnly`, `coop`; `netState()`, `applyTile()`, `drawRemote()`, `drawNameTags()`; realm generation no longer reported as block changes; a shared world never pauses for one player's menu.

## Security

- Tables are read-only to clients. All writes go through `SECURITY DEFINER` functions that check `auth.uid()`.
- Only members can read a world or subscribe to its channel. A join code alone does not open the channel; joining runs through `mp_join_world`.
- Join attempts are limited to 10 a minute per player.
- Only the hosting tab of the owner can save the world; each player can save only their own character; both use optimistic version checks.
- No secret keys in the browser.

**Known limit (by design of host-authority without a server):** members of a world are trusted not to forge movement messages for each other. That can only affect what others *see*, never saved data. Saved world changes come only from the owner's hosting tab through the database. A dedicated server (Phase 2+ option) removes this.

## Limits to know

- The world is live only while the host is in it. Guests can still enter a world whose host is offline (it is shown as offline) and explore it read-only; host migration is not implemented.
- Supabase counts realtime messages (sent + received). Four players all moving at once is about 96 messages/second, close to the Free plan's ~100/s limit; 2–3 players are well inside it. The Pro plan's limit is much higher.

## How Phase 1 was verified

- `src/test/multiplayer.test.ts` (25 tests): two to five independent game clients through the real session code: joining, names and list, smooth interpolation, jitter/loss/duplicates (20 random lossy networks, 40 % loss), appearance/forms, block sync across realms, reconnect catch-up, resync, drop and leave, host away/back/left, clock, guest read-only, malformed and spoofed messages, 4 players + 5th refused, realm separation, stopping without snap-back, and saving/restoring world and characters (including converting a single-player world).
- The SQL was run on PostgreSQL 16 with stand-ins for Supabase's auth/realtime: 36 security checks (outsiders, direct writes, rate limit, full world, stale saves, second tab, channel access, anon).
- Two real Chrome tabs running the real engine and session (connected through the browser instead of Supabase) saw each other, matched blocks exactly and drew each other correctly.
- The real app in Chrome: title → Multiplayer → Host World → in-game panel → Leave, with database calls answered by a stand-in. Single-player checked unchanged.
- **Not yet verified:** the live Supabase Realtime connection between two real accounts. That needs the migration applied to your project; the first real two-account session is the final check.
