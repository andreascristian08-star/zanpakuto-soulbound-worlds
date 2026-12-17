// Wire format for shared worlds. Every message that arrives is parsed here before the game sees it:
// another player's browser is never trusted, so anything malformed, oversized or out of range is dropped.
import { z } from "zod";
import { WH, WW, TS } from "../engine";

export const PROTOCOL = 1;
/** Movement is sent this often while a player moves, and at IDLE_HZ while they stand still. */
export const SEND_HZ = 6;
export const IDLE_HZ = 1;
/** Remote players are drawn this far in the past, so there are always two updates to blend between. */
export const INTERP_DELAY_MS = 200;
/** Silence after which a player counts as lagging, and after which they are dropped. */
export const LAG_MS = 3000;
export const DROP_MS = 12000;
/** How long guests wait for the host before saying the host has gone. */
export const HOST_AWAY_MS = 5000;
export const PING_MS = 2000;
export const MAX_PLAYERS = 4;
/** Most tile changes the host keeps for guests who need to catch up. */
export const TILE_LOG_MAX = 20000;
export const TILE_BATCH_MAX = 600;

const realm = z.enum(["living", "hueco", "soul"]);
const id = z.string().min(8).max(64).regex(/^[A-Za-z0-9-]+$/);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const num = (lo: number, hi: number) => z.number().finite().min(lo).max(hi);
const name = z.string().min(1).max(20);

// style can be negative: defaultLook() in look.ts uses a signed shift, and saved characters keep that value
export const LookSchema = z.object({ hair: color, style: z.number().int().min(-8).max(8), skin: color, robe: color, sash: color });

/** One player's visible state: everything another player needs to draw them. */
export const StateSchema = z.object({
  k: z.literal("st"), v: z.literal(PROTOCOL), from: id, seq: z.number().int().min(0), t: num(0, 1e15),
  name, role: z.enum(["host", "guest"]), realm,
  x: num(-TS * 4, WW * TS + TS * 4), y: num(-TS * 40, WH * TS + TS * 4), vx: num(-5000, 5000), vy: num(-5000, 5000),
  face: z.union([z.literal(1), z.literal(-1)]), ground: z.boolean(), moving: z.boolean(),
  /** 0 when not swinging, otherwise how far through the swing (0..1). */
  swing: num(0, 1), held: z.string().max(24).nullable(), form: z.string().max(16), mask: z.boolean(),
  hp: num(0, 100000), maxHp: num(1, 100000), level: z.number().int().min(1).max(100), race: z.string().max(60),
  look: LookSchema, ping: num(0, 60000),
  /** Only the host's state carries the world clock. */
  clock: z.object({ time: num(0, 1), day: z.number().int().min(1).max(1e6) }).optional(),
  /** Host only: the newest block-change number, so a guest notices when the last batch it should have got was lost. */
  tseq: z.number().int().min(0).optional(),
});
export type StateMsg = z.infer<typeof StateSchema>;

/** Block changes made in the host's world, numbered so a guest can tell which it already has. */
export const TilesSchema = z.object({
  k: z.literal("tiles"), v: z.literal(PROTOCOL), from: id, realm,
  first: z.number().int().min(1), list: z.array(z.number().int().min(0)).max(TILE_BATCH_MAX * 3),
}).refine((m) => m.list.length % 3 === 0 && m.list.every((n, i) => (i % 3 === 0 ? n < WW : i % 3 === 1 ? n < WH : n < 256)), "bad tile list");
export type TilesMsg = z.infer<typeof TilesSchema>;

/** A guest arrives (or comes back) and says which block change it last has. */
export const HelloSchema = z.object({ k: z.literal("hi"), v: z.literal(PROTOCOL), from: id, name, since: z.number().int().min(0) });
/** The host answers a guest: either the changes it missed, or "load the world again". */
export const WelcomeSchema = z.object({ k: z.literal("welcome"), v: z.literal(PROTOCOL), from: id, to: id, resync: z.boolean(), seq: z.number().int().min(0) });
export const PingSchema = z.object({ k: z.literal("ping"), v: z.literal(PROTOCOL), from: id, t: num(0, 1e15) });
export const PongSchema = z.object({ k: z.literal("pong"), v: z.literal(PROTOCOL), from: id, to: id, t: num(0, 1e15) });
export const ByeSchema = z.object({ k: z.literal("bye"), v: z.literal(PROTOCOL), from: id, host: z.boolean() });

export const MessageSchema = z.union([StateSchema, TilesSchema, HelloSchema, WelcomeSchema, PingSchema, PongSchema, ByeSchema]);
export type Message = z.infer<typeof MessageSchema>;
export type MessageOf<K extends Message["k"]> = Extract<Message, { k: K }>;

/** Presence: who is connected right now, as the realtime server tracks it. */
export const PresenceSchema = z.object({ sid: id, uid: z.string().max(64), name, role: z.enum(["host", "guest"]), at: num(0, 1e15) });
export type PresenceMeta = z.infer<typeof PresenceSchema>;

export function parse(raw: unknown): Message | null {
  const r = MessageSchema.safeParse(raw);
  return r.success ? r.data : null;
}
export function parsePresence(raw: unknown): PresenceMeta | null {
  const r = PresenceSchema.safeParse(raw);
  return r.success ? r.data : null;
}
