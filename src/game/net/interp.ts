// Smooth movement for other players. Updates arrive a few times a second, unevenly; drawing them as they
// arrive would stutter. Instead each player is drawn INTERP_DELAY_MS in the past, blended between the two
// updates either side of that moment. If updates stop, the player glides on briefly, then holds still.

export interface Sample { t: number; x: number; y: number; vx: number; vy: number }

const MAX_SAMPLES = 32;
/** A jump this large between two updates is a teleport (respawn, portal): snap instead of sliding. */
const TELEPORT = 160;
/** How far past the newest update a player may be carried on by their speed. */
const EXTRAPOLATE_MS = 200;

export class Interpolator {
  private s: Sample[] = [];
  /** Estimate of (our clock - their clock). The smallest gap seen is the one with the least delay in it. */
  private offset: number | null = null;
  private offsetAge = 0;

  constructor(private delay: number) {}

  push(sample: Sample, receivedAt: number) {
    const gap = receivedAt - sample.t;
    // track the clock offset; let it drift upward slowly so one lucky fast message cannot pin it forever
    if (this.offset === null || gap < this.offset) { this.offset = gap; this.offsetAge = receivedAt; }
    else if (receivedAt - this.offsetAge > 10000) { this.offset += Math.min(gap - this.offset, 20); this.offsetAge = receivedAt; }
    const last = this.s[this.s.length - 1];
    if (last && sample.t <= last.t) return; // out of order or repeated: already past it
    this.s.push(sample);
    if (this.s.length > MAX_SAMPLES) this.s.shift();
  }

  get latest(): Sample | undefined { return this.s[this.s.length - 1]; }
  get size() { return this.s.length; }

  /** Where to draw the player at local time `now`. */
  at(now: number): { x: number; y: number } | null {
    const n = this.s.length;
    if (!n || this.offset === null) return null;
    const t = now - this.offset - this.delay;
    const first = this.s[0]!, last = this.s[n - 1]!;
    if (t <= first.t) return { x: first.x, y: first.y };
    if (t >= last.t) {
      const dt = Math.min(t - last.t, EXTRAPOLATE_MS) / 1000;
      return { x: last.x + last.vx * dt, y: last.y + last.vy * dt };
    }
    let i = n - 1;
    while (i > 0 && this.s[i - 1]!.t > t) i--;
    const a = this.s[i - 1]!, b = this.s[i]!;
    if (Math.hypot(b.x - a.x, b.y - a.y) > TELEPORT) return { x: b.x, y: b.y };
    const k = (t - a.t) / Math.max(1, b.t - a.t);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
}
