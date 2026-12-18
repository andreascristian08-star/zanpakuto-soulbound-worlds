// The database side of shared worlds. Every write is one of the mp_* functions from
// docs/multiplayer/phase1-migration.sql, which check the caller and refuse stale saves.
// The generated Supabase types do not know these tables until Lovable regenerates them after the migration,
// so calls go through a small typed wrapper instead.
import { supabase } from "@/integrations/supabase/client";
import { asCharSave, asWorldDoc, type CharSave, type WorldDoc } from "./saves";

interface DbError { message: string; code?: string }
type Res<T> = PromiseLike<{ data: T | null; error: DbError | null }>;
interface Query<T> { eq(col: string, v: string): Query<T>; order(col: string, o: { ascending: boolean }): Query<T>; maybeSingle(): Res<T>; then: Res<T[]>["then"] }
interface Loose {
  rpc<T>(fn: string, args?: Record<string, unknown>): Res<T>;
  from(table: string): { select<T>(cols: string): Query<T> };
}
const db = supabase as unknown as Loose;

/** Errors from the database, as players should read them. */
export function friendly(e: DbError | null | undefined): string {
  const m = e?.message ?? "";
  if (/too many attempts/.test(m)) return "Too many tries. Wait a minute, then try the code again.";
  if (/world is full/.test(m)) return "That world is full.";
  if (/already hosted in another tab/.test(m)) return "This world is already open in another tab or window.";
  if (/only the owner/.test(m)) return "Only the world's owner can do that.";
  if (/not a member/.test(m)) return "You are not a member of that world.";
  if (/stale/.test(m)) return "A newer save exists (another tab?). This one stopped saving so nothing is overwritten.";
  if (/too many worlds/.test(m)) return "You already own 20 shared worlds. Delete one first.";
  if (/too large/.test(m)) return "This world is too large to share.";
  if (/name required/.test(m)) return "Enter a player name.";
  if (/function .* does not exist|relation .* does not exist|schema cache/i.test(m)) return "Multiplayer is not set up on the server yet (the database update has not been applied).";
  return m ? `Something went wrong: ${m}` : "Something went wrong. Check your connection.";
}
export const isStale = (e: DbError | null | undefined) => !!e && (e.code === "40001" || /stale/.test(e.message));

export interface MemberRow { user_id: string; display_name: string; role: "host" | "guest"; last_seen: string }
export interface WorldRow {
  id: string; name: string; wielder: string; join_code: string; max_players: number; day: number; updated_at: string; owner_id: string;
  host_seen: string | null; mp_members: MemberRow[];
}

export async function listMyWorlds(): Promise<WorldRow[]> {
  const { data, error } = await db.from("mp_worlds").select<WorldRow>("id, name, wielder, join_code, max_players, day, updated_at, owner_id, host_seen, mp_members(user_id, display_name, role, last_seen)").order("updated_at", { ascending: false });
  if (error) throw new Error(friendly(error));
  return data ?? [];
}

export async function createWorld(a: { name: string; wielder: string; doc: WorldDoc; day: number; displayName: string; maxPlayers: number }) {
  const { data, error } = await db.rpc<{ world_id: string; join_code: string }[]>("mp_create_world", {
    p_name: a.name, p_wielder: a.wielder, p_data: a.doc, p_day: a.day, p_display_name: a.displayName, p_max_players: a.maxPlayers,
  });
  const row = data?.[0];
  if (error || !row) throw new Error(friendly(error));
  return { worldId: row.world_id, code: row.join_code };
}

export async function joinWorld(code: string, displayName: string): Promise<string> {
  const { data, error } = await db.rpc<string>("mp_join_world", { p_code: code.trim().toUpperCase(), p_display_name: displayName });
  if (error) throw new Error(friendly(error));
  if (!data) throw new Error("No world has that code. Check it with your friend.");
  return data;
}

export interface LoadedWorld { id: string; name: string; ownerId: string; code: string; maxPlayers: number; version: number; doc: WorldDoc }
export async function loadWorld(id: string): Promise<LoadedWorld> {
  const { data, error } = await db.from("mp_worlds").select<{ id: string; name: string; owner_id: string; join_code: string; max_players: number; version: number; data: unknown }>("id, name, owner_id, join_code, max_players, version, data").eq("id", id).maybeSingle();
  if (error) throw new Error(friendly(error));
  const doc = asWorldDoc(data?.data);
  if (!data || !doc) throw new Error("That world could not be loaded.");
  return { id: data.id, name: data.name, ownerId: data.owner_id, code: data.join_code, maxPlayers: data.max_players, version: Number(data.version), doc };
}

export async function loadCharacter(worldId: string, userId: string): Promise<{ char: CharSave; version: number } | null> {
  const { data, error } = await db.from("mp_characters").select<{ data: unknown; version: number }>("data, version").eq("world_id", worldId).eq("user_id", userId).maybeSingle();
  if (error) throw new Error(friendly(error));
  if (!data) return null;
  const char = asCharSave(data.data);
  if (!char) throw new Error("Your character in this world could not be read.");
  return { char, version: Number(data.version) };
}

export async function claimHost(worldId: string, session: string, force = false): Promise<number> {
  const { data, error } = await db.rpc<number>("mp_claim_host", { p_world: worldId, p_session: session, p_force: force });
  if (error || data === null) throw Object.assign(new Error(friendly(error)), { code: error?.code });
  return Number(data);
}
export async function heartbeat(worldId: string, session: string) {
  const { data } = await db.rpc<boolean>("mp_host_heartbeat", { p_world: worldId, p_session: session });
  return data !== false;
}
export async function releaseHost(worldId: string, session: string) { await db.rpc("mp_release_host", { p_world: worldId, p_session: session }); }

/** Resolves to the new version, or rejects; `stale` is set when a newer save exists. */
export async function saveWorld(worldId: string, session: string, expected: number, doc: WorldDoc, day: number): Promise<number> {
  const { data, error } = await db.rpc<number>("mp_save_world", { p_world: worldId, p_session: session, p_expected: expected, p_data: doc, p_day: day });
  if (error || data === null) throw Object.assign(new Error(friendly(error)), { stale: isStale(error) });
  return Number(data);
}
/** A stand-in saves the shared world while the owner is away (docs/update-5-migration.sql). */
export async function standinSaveWorld(worldId: string, doc: WorldDoc, day: number): Promise<number> {
  const { data, error } = await db.rpc<number>("mp_standin_save_world", { p_world: worldId, p_data: doc, p_day: day });
  if (error || data === null) throw Object.assign(new Error(friendly(error)), { stale: isStale(error), missing: /does not exist|schema cache/i.test(error?.message ?? ""), hostBack: /host is online/.test(error?.message ?? "") });
  return Number(data);
}
export async function saveCharacter(worldId: string, expected: number, char: CharSave): Promise<number> {
  const { data, error } = await db.rpc<number>("mp_save_character", { p_world: worldId, p_expected: expected, p_data: char });
  if (error || data === null) throw Object.assign(new Error(friendly(error)), { stale: isStale(error) });
  return Number(data);
}
export async function updateSettings(worldId: string, maxPlayers: number, newCode: boolean): Promise<string> {
  const { data, error } = await db.rpc<string>("mp_update_settings", { p_world: worldId, p_max_players: maxPlayers, p_new_code: newCode });
  if (error || !data) throw new Error(friendly(error));
  return data;
}
export async function leaveWorld(worldId: string) {
  const { error } = await db.rpc("mp_leave_world", { p_world: worldId });
  if (error) throw new Error(friendly(error));
}
