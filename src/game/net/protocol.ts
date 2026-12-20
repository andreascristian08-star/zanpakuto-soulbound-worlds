// Wire format for shared worlds. Every message that arrives is parsed here before the game sees it:
// another player's browser is never trusted, so anything malformed, oversized or out of range is dropped.
import { z } from "zod";
import { WH, WW, TS } from "../engine";
import { ELITES } from "../combat";

export const PROTOCOL = 3;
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
export const LookSchema = z.object({ hair: color, style: z.number().int().min(-8).max(16), skin: color, robe: color, sash: color,
  outfit: z.number().int().min(0).max(16).optional(), gear: z.array(z.string().max(16)).max(8).optional() });

// ---------------------------------------------------------------- the host's monsters, shots and warnings
const big = num(-1e7, 1e7), int = z.number().int();
export const KINDS = ["hollow", "flyer", "leaper", "caster", "menos", "boss", "adjuchas", "brute", "grande", "kyoru", "fischer", "swordsman", "fishbone", "rift", "spirit"] as const;
export const BOSS_IDS = ["menos", "kyoru", "fischer", "living4", "vasto"] as const;
/** One enemy as the host's game has it. Guests draw exactly this; they never decide its life. */
export const FoeSchema = z.object({
  id: int.min(1), kind: z.enum(KINDS), x: big, y: big, vx: big, vy: big, w: num(1, 600), h: num(1, 600), hp: num(-1e6, 1e6), max: num(1, 1e6),
  face: num(-1, 1), state: big, st: big, t: big, hurt: big, aggro: z.boolean(), bind: big, slow: big,
  boss: z.enum(BOSS_IDS).optional(), ph: big.optional(), aim: big.optional(), n: big.optional(), tick: big.optional(),
  /** Posture left (0..1), broken now, armour: 0 none, 1 plated, 2 broken open. */
  po: num(0, 1).optional(), bk: z.boolean().optional(), ar: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
  /** An elite variant. */ el: z.enum(ELITES).optional(),
  /** A boss rematch's challenge modifiers (bit mask). */ ch: int.min(0).max(127).optional(),
});
export type Foe = z.infer<typeof FoeSchema>;
export const ShotSchema = z.object({
  x: big, y: big, vx: big, vy: big, r: num(0, 400), color: z.string().max(32), shape: z.enum(["wave", "orb", "beam", "slash", "arrow"]),
  life: num(0, 60), tall: num(0, 400).optional(), grav: big.optional(),
});
const big2 = z.number().finite().min(-1e8).max(1e8);
const fxColor = z.string().max(32);
const TREE_KINDS = ["oak", "birch", "bushy", "pine", "snowpine", "dead", "ancient", "dark", "cherry", "spirit", "hueco", "willow", "autumn", "palm", "corrupt"] as const;
/** A visible effect a player made (a shot, a burst, an explosion, a tree falling or shaking, an action pose). Look only. */
export const FxSchema = z.discriminatedUnion("k", [
  z.object({ k: z.literal("s"), x: big2, y: big2, vx: num(-1e4, 1e4), vy: num(-1e4, 1e4), r: num(0, 400), c: fxColor, sh: z.enum(["wave", "orb", "beam", "slash", "arrow"]), l: num(0, 30), pi: z.boolean(), ex: num(0, 600), b: z.boolean(), tall: num(0, 400).optional(), g: num(-5000, 5000).optional() }),
  z.object({ k: z.literal("b"), x: big2, y: big2, n: z.number().int().min(0).max(80), c: fxColor, sp: num(0, 3000), l: num(0, 10), s: num(0, 20), g: num(-3000, 3000) }),
  z.object({ k: z.literal("x"), x: big2, y: big2, c: fxColor }),
  z.object({ k: z.literal("f"), kind: z.enum(TREE_KINDS), h: z.number().int().min(1).max(80), x: z.number().int().min(-2_000_000).max(2_000_000), y: z.number().int().min(0).max(WH), dir: num(-1, 1), cr: z.boolean() }),
  z.object({ k: z.literal("c"), x: z.number().int().min(-2_000_000).max(2_000_000), y: z.number().int().min(0).max(WH), dir: num(-1, 1) }),
  z.object({ k: z.literal("p"), m: z.enum(["attack", "ranged", "dash", "hurt", "block"]), d: num(0, 3) }),
  z.object({ k: z.literal("v"), x: big2, y: big2, t: z.string().max(120), s: z.enum(["girl", "fischer1", "fischer2", "kyoru", "menos", "spirit"]) }),
  /** A race movement burst (Shunpo, Sonido, Hirenkyaku): where from, where to, the trail's colour. */
  z.object({ k: z.literal("m"), s: z.enum(["shunpo", "sonido", "hirenkyaku"]), x: big2, y: big2, x2: big2, y2: big2, c: fxColor }),
]);
export const HazSchema = z.object({ x: big, gy: big, warn: num(-10, 30), fire: num(-10, 30), dmg: num(0, 1e4) });

/** One player's visible state: everything another player needs to draw them. */
export const StateSchema = z.object({
  k: z.literal("st"), v: z.literal(PROTOCOL), from: id, seq: z.number().int().min(0), t: num(0, 1e15),
  name, role: z.enum(["host", "guest"]), realm,
  // x: the land goes on past the map's edges
  x: num(-TS * 2_000_000, TS * 2_000_000), y: num(-TS * 40, WH * TS + TS * 4), vx: num(-5000, 5000), vy: num(-5000, 5000),
  face: z.union([z.literal(1), z.literal(-1)]), ground: z.boolean(), moving: z.boolean(),
  /** 0 when not swinging, otherwise how far through the swing (0..1). */
  swing: num(0, 1), held: z.string().max(24).nullable(), form: z.string().max(16), mask: z.boolean(),
  hp: num(0, 100000), maxHp: num(1, 100000), level: z.number().int().min(1).max(100), race: z.string().max(60),
  look: LookSchema, ping: num(0, 60000),
  /** Drawing a bow: how far it is drawn (0..1) and the aim angle, so others see the draw. */
  bc: num(0, 1).optional(), aa: num(-4, 4).optional(),
  /** Only the host's state carries the world clock. */
  clock: z.object({ time: num(0, 1), day: z.number().int().min(1).max(1e6) }).optional(),
  /** Host only: the newest block-change number, so a guest notices when the last batch it should have got was lost. */
  tseq: z.number().int().min(0).optional(),
  /** Host only, while guests share its realm: the monsters, enemy shots and falling-Cero warnings there. */
  foes: z.array(FoeSchema).max(80).optional(),
  /** A boss cinematic running on the host (Kyoru's entrance, the girl's transformation, the mask): every guest plays it too. */
  cine: z.object({ kind: z.enum(["kyoru", "girl", "mask"]), t: num(0, 30), dur: num(0, 30), x: big, y: big, title: z.string().max(80) }).optional(),
  shots: z.array(ShotSchema).max(160).optional(),
  haz: z.array(HazSchema).max(40).optional(),
  /** Host only: hits on the boss since its last message (damage, critical), so every health bar shows every hit. */
  bh: z.array(z.tuple([num(0, 1e6), z.boolean()])).max(40).optional(),
  /** What this player made happen since their last message, for everyone to see. */
  fx: z.array(FxSchema).max(60).optional(),
  /** A guest standing in for the owner while the owner is away (host migration): it runs the world until they return. */
  lead: z.boolean().optional(),
  /** In their own Inner World (an awakening trial): not drawn in the world meanwhile. */
  tr: z.boolean().optional(),
  /** Sailing a boat: others draw it under them. */
  bt: z.boolean().optional(),
  /** Host only: how many times each Corrupted Shrine has moved on. */
  sh: z.array(z.number().int().min(0).max(1_000_000)).max(64).optional(),
  /** Host only: rooms won in each standing Corrupted Shrine. */
  sp: z.array(z.tuple([z.string().max(32), z.array(z.number().int().min(0).max(63)).max(64)])).max(40).optional(),
  /** Host only: crates of belongings and their seconds left. */
  cr: z.array(z.tuple([z.string().max(32), num(0, 600)])).max(40).optional(),
  /** Asleep on a futon. */
  zz: z.boolean().optional(),
  /** Host only: scattered breaches that have moved on ("realm:stretch", times). */
  bg: z.array(z.tuple([z.string().max(24), z.number().int().min(0).max(1_000_000)])).max(400).optional(),
  /** Map cells this player explored since their last message: pairs of [column, row bitmask], for the shared map. */
  ex: z.object({ realm, c: z.array(z.number().int().min(-1e9).max(1e9)).max(400) }).optional(),
});
export type StateMsg = z.infer<typeof StateSchema>;

/** Block changes made in the host's world, numbered so a guest can tell which it already has. */
export const TilesSchema = z.object({
  k: z.literal("tiles"), v: z.literal(PROTOCOL), from: id, realm,
  first: z.number().int().min(1), list: z.array(z.number().int()).max(TILE_BATCH_MAX * 3),
}).refine((m) => m.list.length % 3 === 0 && m.list.every((n, i) => (i % 3 === 0 ? Math.abs(n) < 2_000_000 : i % 3 === 1 ? n >= 0 && n < WH : n >= 0 && (n < 256 || (n >= 1000 && n < 1256)))), "bad tile list"); // x runs past the map's edges
export type TilesMsg = z.infer<typeof TilesSchema>;

/** A guest arrives (or comes back) and says which block change it last has. */
export const HelloSchema = z.object({ k: z.literal("hi"), v: z.literal(PROTOCOL), from: id, name, since: z.number().int().min(0) });
/** The host answers a guest: either the changes it missed, or "load the world again". */
export const WelcomeSchema = z.object({ k: z.literal("welcome"), v: z.literal(PROTOCOL), from: id, to: id, resync: z.boolean(), seq: z.number().int().min(0) });
export const PingSchema = z.object({ k: z.literal("ping"), v: z.literal(PROTOCOL), from: id, t: num(0, 1e15) });
export const PongSchema = z.object({ k: z.literal("pong"), v: z.literal(PROTOCOL), from: id, to: id, t: num(0, 1e15) });
export const ByeSchema = z.object({ k: z.literal("bye"), v: z.literal(PROTOCOL), from: id, host: z.boolean() });

// ---------------------------------------------------------------- shared combat and world changes
/** A guest hit one of the host's monsters. The host checks it is near, not too strong and not too often. */
export const HitSchema = z.object({ k: z.literal("hit"), v: z.literal(PROTOCOL), from: id, id: int.min(1), dmg: num(0, 1e5), kx: big, el: z.boolean(), crit: z.boolean(),
  /** This guest's hit number: a hit that arrives twice is counted once. */
  n: int.min(1),
  /** Posture this blow breaks (a parry sends only this, with no damage), and whether it is a heavy blow (finisher, counter). */
  po: num(0, 1e4).optional(), hv: z.boolean().optional(),
  /** A perfect parry of this monster's blow: the host staggers it. */
  pr: z.boolean().optional() });
/** The host's monster hurt a guest. `e`: which monster (a parry staggers it); `hv`: too heavy to parry. */
export const HurtSchema = z.object({ k: z.literal("hurt"), v: z.literal(PROTOCOL), from: id, to: id, dmg: num(0, 1e4), fx: big, tick: z.boolean(), e: int.min(1).optional(), hv: z.boolean().optional() });
/** A monster fell: everyone who hit it gets their own reward, once. */
export const KillSchema = z.object({
  k: z.literal("kill"), v: z.literal(PROTOCOL), from: id, id: int.min(1), kind: z.enum(KINDS), max: num(1, 1e6), x: big, y: big, w: num(1, 600), h: num(1, 600),
  boss: z.enum(BOSS_IDS).optional(), to: z.array(id).max(8), el: z.enum(ELITES).optional(), ch: int.min(0).max(127).optional(),
  /** Bosses: each rewarded player's share of the experience, by damage dealt (0 for none dealt). */
  shares: z.record(id, num(0, 1)).optional(),
});
/** A guest asks the host to change the world. `rid` numbers the ask, so a repeat is answered, not done twice. */
export const ReqSchema = z.object({
  k: z.literal("req"), v: z.literal(PROTOCOL), from: id, rid: int.min(1), op: z.enum(["dig", "place", "open", "put", "take", "name", "summon", "wall", "unwall", "shrine", "sroom", "crate", "bfall"]),
  x: int.min(-2_000_000).max(2_000_000).optional(), y: int.min(0).max(100000).optional(), t: int.min(0).max(255).optional(), item: z.string().max(24).optional(), n: int.min(1).max(9999).optional(),
  key: z.string().max(32).optional(), name: z.string().max(24).optional(), boss: z.enum(BOSS_IDS).optional(), at: z.object({ x: big, y: big }).nullable().optional(),
  /** Chests: the slot the items go into or come from. */
  cell: int.min(0).max(99).optional(),
  /** A boss rematch: its challenge modifiers (bit mask). */
  ch: int.min(0).max(127).optional(),
  /** A Corrupted Shrine cleared: which one, and which of its lives. */
  sl: int.min(0).max(63).optional(), gen: int.min(0).max(1_000_000).optional(),
  /** A fallen player's belongings, for their crate. */
  items: z.array(z.tuple([z.string().max(24), int.min(1).max(9999)])).max(80).optional(),
});
export type ReqMsg = z.infer<typeof ReqSchema>;
const ChestBody = z.object({ name: z.string().max(24), cells: z.array(z.object({ id: z.string().max(24), n: int.min(1).max(100) }).nullable()).max(100) });
/** The host's answer to one ask. */
export const AckSchema = z.object({
  k: z.literal("ack"), v: z.literal(PROTOCOL), from: id, to: id, rid: int.min(1), ok: z.boolean(), why: z.string().max(200).optional(),
  drops: z.array(z.tuple([z.string().max(24), int.min(1).max(9999)])).max(40).optional(), heart: z.boolean().optional(), chest: ChestBody.optional(), key: z.string().max(32).optional(),
});
export type AckMsg = z.infer<typeof AckSchema>;
/** A chest changed on the host: anyone looking into it sees the new contents. */
export const ChestSchema = z.object({ k: z.literal("chest"), v: z.literal(PROTOCOL), from: id, key: z.string().max(32), chest: ChestBody });

export const MessageSchema = z.union([StateSchema, TilesSchema, HelloSchema, WelcomeSchema, PingSchema, PongSchema, ByeSchema, HitSchema, HurtSchema, KillSchema, ReqSchema, AckSchema, ChestSchema]);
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
