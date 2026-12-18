// Slot-based storage for the player's pack and for chests: each cell holds one stack of one thing,
// at most STACK of it (unique things, like tools and weapons, one per cell). Every move between cells
// keeps the total the same, so nothing can vanish or be copied by moving it around.

/** A stack: what it is and how many. `id` is an item, or "sword" / "pick" for the soul-bound tools. */
export interface Stack<T extends string = string> { id: T; n: number }
export type Cell<T extends string = string> = Stack<T> | null;

/** Most of one thing a single cell can hold. */
export const STACK = 100;
/** The first HOTBAR cells of the pack are the hotbar. */
export const HOTBAR = 10;
/** Cells in the pack, hotbar included: the hotbar and four rows of ten. */
export const PACK = 50;

export class Bag<T extends string = string> {
  /** Changes every time a cell changes, so totals can be cached. */
  version = 0;
  private counted = -1;
  private totals = new Map<string, number>();
  /** The cell to take from first when something is used up (the held hotbar slot). */
  prefer = -1;

  constructor(public cells: Cell<T>[], private max: (id: T) => number) {}

  touch() { this.version++; }
  limit(id: T) { return Math.max(1, Math.min(STACK, this.max(id))); }

  count(id: string): number {
    if (this.counted !== this.version) {
      this.totals.clear();
      for (const c of this.cells) if (c) this.totals.set(c.id, (this.totals.get(c.id) ?? 0) + c.n);
      this.counted = this.version;
    }
    return this.totals.get(id) ?? 0;
  }

  /** How many more of `id` fit. */
  room(id: T): number {
    const lim = this.limit(id);
    let r = 0;
    for (const c of this.cells) r += !c ? lim : c.id === id ? Math.max(0, lim - c.n) : 0;
    return r;
  }

  /** Put `n` of `id` in: topping up stacks first, then empty cells (from `firstEmpty` on, then the rest).
   *  Returns how many did not fit. */
  add(id: T, n: number, firstEmpty = 0): number {
    if (!(n > 0)) return 0;
    const lim = this.limit(id);
    let left = Math.floor(n);
    for (const c of this.cells) {
      if (left <= 0) break;
      if (c && c.id === id && c.n < lim) { const k = Math.min(lim - c.n, left); c.n += k; left -= k; }
    }
    const order = [...this.cells.keys()].filter((i) => i >= firstEmpty).concat([...this.cells.keys()].filter((i) => i < firstEmpty));
    for (const i of order) {
      if (left <= 0) break;
      if (!this.cells[i]) { const k = Math.min(lim, left); this.cells[i] = { id, n: k }; left -= k; }
    }
    this.touch();
    return left;
  }

  /** Take up to `n` of `id` out: the preferred cell first, then from the back. Emptied cells become empty.
   *  Returns how many were taken. */
  remove(id: string, n: number): number {
    if (!(n > 0)) return 0;
    let left = Math.floor(n);
    const take = (i: number) => {
      const c = this.cells[i];
      if (!c || c.id !== id || left <= 0) return;
      const k = Math.min(c.n, left); c.n -= k; left -= k;
      if (c.n <= 0) this.cells[i] = null;
    };
    if (this.prefer >= 0 && this.prefer < this.cells.length) take(this.prefer);
    // the pack proper before the hotbar, so what you hold stays in your hand longest
    for (let i = this.cells.length - 1; i >= HOTBAR && left > 0; i--) take(i);
    for (let i = Math.min(HOTBAR, this.cells.length) - 1; i >= 0 && left > 0; i--) take(i);
    this.touch();
    return Math.floor(n) - left;
  }

  /** Plain data for a save: [id, count] or null per cell. */
  toJSON(): ([T, number] | null)[] { return this.cells.map((c) => (c ? [c.id, c.n] : null)); }
}

/**
 * The hand-held stack in a slot screen ("cursor"), and what a click on a cell does with it, in the way of
 * Terraria and Minecraft. `full`: left button (whole stack); otherwise right button (half / one).
 * `ok(id)` says whether `id` may go into these cells at all (a chest refuses soul-bound tools).
 * Returns the new hand. Totals across the cells and the hand never change.
 */
export function clickCell<T extends string>(bag: Bag<T>, i: number, hand: Cell<T>, full: boolean, ok: (id: T) => boolean = () => true): Cell<T> {
  const c = bag.cells[i];
  if (i < 0 || i >= bag.cells.length) return hand;
  if (!hand) {
    if (!c) return null;
    const k = full ? c.n : Math.ceil(c.n / 2); // right button picks up half
    c.n -= k;
    if (c.n <= 0) bag.cells[i] = null;
    bag.touch();
    return { id: c.id, n: k };
  }
  if (!ok(hand.id)) return hand;
  const lim = bag.limit(hand.id);
  if (!c) {
    const k = full ? Math.min(lim, hand.n) : 1; // right button lays down one
    bag.cells[i] = { id: hand.id, n: k }; bag.touch();
    return hand.n - k > 0 ? { id: hand.id, n: hand.n - k } : null;
  }
  if (c.id === hand.id) {
    const k = Math.min(lim - c.n, full ? hand.n : 1);
    if (k <= 0) return hand;
    c.n += k; bag.touch();
    return hand.n - k > 0 ? { id: hand.id, n: hand.n - k } : null;
  }
  if (hand.n > lim) return hand; // cannot swap in more than fits
  bag.cells[i] = hand; bag.touch();
  return c; // swap
}

/** Shift-click: move a whole cell into another set of cells (pack ⇄ chest). Returns how many moved. */
export function quickMove<T extends string>(from: Bag<T>, i: number, to: Bag<T>, ok: (id: T) => boolean = () => true, firstEmpty = 0): number {
  const c = from.cells[i];
  if (!c || !ok(c.id)) return 0;
  const fit = Math.min(c.n, to.room(c.id));
  if (fit <= 0) return 0;
  to.add(c.id, fit, firstEmpty);
  c.n -= fit;
  if (c.n <= 0) from.cells[i] = null;
  from.touch();
  return fit;
}

/** Cells from saved data, dropping anything malformed or unknown. */
export function cellsFrom<T extends string>(raw: unknown, size: number, known: (id: string) => id is T, max: (id: T) => number): Cell<T>[] {
  const out: Cell<T>[] = Array.from({ length: size }, () => null);
  if (!Array.isArray(raw)) return out;
  raw.slice(0, Math.max(size, raw.length)).forEach((v, i) => {
    if (!Array.isArray(v) || typeof v[0] !== "string" || !known(v[0]) || typeof v[1] !== "number" || !Number.isFinite(v[1])) return;
    const n = Math.min(Math.floor(v[1]), Math.max(1, Math.min(STACK, max(v[0]))));
    if (n > 0) out[i] = { id: v[0], n };
  });
  return out;
}
