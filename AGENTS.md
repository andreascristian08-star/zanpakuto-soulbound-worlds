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
- The hotbar is per-game state (Game.hotbar), changed only through give()/assign(). Why: the HUD mirrors it from snapshot().
- The player sprite comes only from bodyRects() in src/game/look.ts, used by the engine and the creator preview. Why: one source keeps the preview identical to the in-game character.
- Enemy pursuit goes through Game.sees() (range + line of sight); non-boss enemies wander otherwise. Why: owner rule, covered by src/test/engine.test.ts.
- New tile or item ids are appended, never renumbered, and generate() is left unchanged. Why: saves store tile ids and a diff against the generated map.
