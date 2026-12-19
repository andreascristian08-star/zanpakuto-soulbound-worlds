// How a shared world is saved. The world (seed + tile diffs, chests, tablets, clock, beds) is saved by the host
// alone; every player, host included, keeps their own character beside it. To play, the two are merged into
// one ordinary SaveData, so the engine loads a shared world exactly the way it loads a single-player one and
// generate() is never involved beyond what it already does.
import type { Game, SaveData } from "../engine";
import type { Character } from "../races";
import type { Look } from "../look";
import type { Realm } from "../story";

/** What mp_worlds.data holds. */
export interface WorldDoc { save: SaveData; tileSeq: number }

type PlayerPart = Pick<SaveData, "hp" | "rei" | "maxHp" | "inv" | "hotbar" | "pack" | "unlocked" | "story" | "rpg" | "known" | "stam" | "arrow" | "hammer" | "prog">;
/** What mp_characters.data holds: one player's own progress in one shared world. */
export interface CharSave {
  v: 1; wielder: string; look: Look; char: Character; player: PlayerPart;
  realm: Realm; x: number; y: number; at: Partial<Record<Realm, [number, number]>>;
}

/** This player's character, from their running game. One serialize() call. */
export function charOf(g: Game): CharSave {
  const s = g.serialize();
  return {
    v: 1, wielder: s.wielder, look: s.look ?? g.look, char: s.char ?? g.char,
    player: defined({ hp: s.hp, rei: s.rei, maxHp: s.maxHp, inv: s.inv, hotbar: s.hotbar, pack: s.pack, unlocked: s.unlocked, story: s.story, rpg: s.rpg, known: s.known, stam: s.stam, arrow: s.arrow, hammer: s.hammer, prog: s.prog }) as PlayerPart,
    realm: s.realm ?? "living", x: s.x, y: s.y, at: s.at ?? {},
  };
}

/** The host's world, ready to store. */
export function worldOf(g: Game, tileSeq: number): WorldDoc { return { save: g.serialize(), tileSeq }; }

/** One save the engine can load: the shared world, with this player's own character in it. */
export function mergeSave(world: SaveData, c: CharSave): SaveData {
  // the host's pack is never this player's: a character saved before packs existed rebuilds its own from inv + hotbar
  const { pack: _hostPack, ...rest } = world;
  return { ...rest, ...c.player, wielder: c.wielder, look: c.look, char: c.char, realm: c.realm, x: c.x, y: c.y, at: { ...c.at } };
}

/** Drop fields that are undefined, so optional fields stay absent rather than present-but-empty. */
function defined<T extends object>(o: T): T { return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T; }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Data read back from the database is checked before the engine sees it. */
export function asWorldDoc(v: unknown): WorldDoc | null {
  if (!isObj(v) || !isObj(v["save"]) || !isNum(v["tileSeq"])) return null;
  const s = v["save"];
  if (!isNum(s["seed"]) || typeof s["wielder"] !== "string" || !Array.isArray(s["diff"]) || !isObj(s["inv"]) || !Array.isArray(s["hotbar"])) return null;
  return v as unknown as WorldDoc;
}
export function asCharSave(v: unknown): CharSave | null {
  if (!isObj(v) || v["v"] !== 1 || typeof v["wielder"] !== "string" || !isObj(v["look"]) || !isObj(v["char"]) || !isNum(v["x"]) || !isNum(v["y"])) return null;
  if (!["living", "hueco", "soul"].includes(v["realm"] as string)) return null;
  const p = v["player"];
  if (!isObj(p) || !isObj(p["inv"]) || !Array.isArray(p["hotbar"]) || !Array.isArray(p["unlocked"]) || (p["pack"] !== undefined && !Array.isArray(p["pack"])) || !isNum(p["hp"]) || !isNum(p["maxHp"])) return null;
  return v as unknown as CharSave;
}
