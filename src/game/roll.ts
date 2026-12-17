// Character dice. Signed-in players get theirs from the database (docs/update-2-migration.sql): the same dice
// come back until a character is made with them, so refreshing the creation screen cannot reroll a 1 in 200
// or 1 in 800 outcome. Signed-out players cannot save anyway, so their dice are rolled in the browser.
import { supabase } from "@/integrations/supabase/client";
import { localDice, powerById, asZanpakuto, legacyCharacter, type Character, type Dice } from "./races";
import { ZANPAKUTO, type Zanpakuto } from "./zanpakuto";

type Rpc = (fn: string) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
const rpc: Rpc = (fn) => (supabase as unknown as { rpc: Rpc }).rpc(fn);

const isDice = (v: unknown): v is Dice =>
  typeof v === "object" && v !== null && ["all", "hybrid", "partner", "reaper", "hollow", "quincy", "trait"].every((k) => {
    const n = (v as Record<string, unknown>)[k];
    return typeof n === "number" && n >= 0 && n < 1;
  });

/** The dice for the next character. `server` says whether they came from the database. */
export async function peekDice(signedIn: boolean): Promise<{ dice: Dice; server: boolean }> {
  if (!signedIn) return { dice: localDice(), server: false };
  const { data, error } = await rpc("char_roll_peek");
  if (!error && isDice(data)) return { dice: data, server: true };
  // the database update is not applied yet: keep the game playable
  return { dice: localDice(), server: false };
}
/** Mark the server dice as used once the character exists. */
export async function useDice(server: boolean) { if (server) await rpc("char_roll_use"); }

/** The zanpakuto-shaped primary power the engine is built around, for a character. */
export function primaryOf(c: Character): Zanpakuto {
  const p = powerById(c.powers[c.pick]);
  return p ? asZanpakuto(p) : (ZANPAKUTO[0] as Zanpakuto);
}
/** The same, for a saved world: newer saves carry their character, older ones only a wielder name. */
export function primaryOfSave(s: { wielder: string; char?: Character }): Zanpakuto | undefined {
  if (s.char) return primaryOf(s.char);
  return ZANPAKUTO.find((q) => q.wielder === s.wielder) ?? primaryOf(legacyCharacter(s.wielder));
}
