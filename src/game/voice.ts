// Spoken boss and story lines, with the browser's own speech synthesis (no files, no server).
// Each character has a voice style (pitch, speed, loudness). Where the browser has no speech, or sound is muted,
// nothing is spoken and the line is still shown on screen by the caller.

export type VoiceStyle = "girl" | "fischer1" | "fischer2" | "kyoru" | "menos" | "spirit";
const STYLE: Record<VoiceStyle, { pitch: number; rate: number; volume: number; prefer: RegExp }> = {
  girl: { pitch: 1.75, rate: 0.82, volume: 0.8, prefer: /female|zira|samantha|karen|moira|tessa|victoria|google uk english female/i },
  fischer1: { pitch: 0.1, rate: 0.72, volume: 1, prefer: /male|daniel|fred|alex|google uk english male/i },
  fischer2: { pitch: 0.45, rate: 0.86, volume: 0.95, prefer: /male|daniel|alex|google uk english male/i },
  kyoru: { pitch: 1.05, rate: 1.22, volume: 0.95, prefer: /male|alex|google us english/i },
  menos: { pitch: 0.05, rate: 0.6, volume: 1, prefer: /male|fred/i },
  /** A player's own spirit: pitch and pace come with it (its temperament), see speak's `tune`. */
  spirit: { pitch: 1, rate: 1, volume: 0.9, prefer: /google us english|samantha|daniel|alex/i },
};

let muted = false;
/** The game's sound switch also silences voices. */
export function setVoiceMuted(m: boolean) { muted = m; if (m) cancelVoice(); }
export function cancelVoice() { try { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); } catch { /* no speech */ } }

/** Speak a line in a character's voice. Interrupts that character's previous line, never another's. */
export function speak(text: string, style: VoiceStyle, tune?: { pitch: number; rate: number }) {
  if (muted || typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return;
  try {
    const s = STYLE[style], u = new SpeechSynthesisUtterance(text.replace(/[“”"]/g, ""));
    const voices = window.speechSynthesis.getVoices(), en = voices.filter((v) => /^en/i.test(v.lang));
    const v = en.find((q) => s.prefer.test(q.name)) ?? en[0];
    if (v) u.voice = v;
    u.pitch = tune?.pitch ?? s.pitch; u.rate = tune?.rate ?? s.rate; u.volume = s.volume;
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch { /* speech unavailable */ }
}

/** Picks lines without repeating the last ones used, per pool. */
export class LinePicker {
  private recent = new Map<string, string[]>();
  pick(pool: string, lines: readonly string[], r: () => number): string | null {
    if (!lines.length) return null;
    const used = this.recent.get(pool) ?? [], fresh = lines.filter((l) => !used.includes(l)), from = fresh.length ? fresh : lines;
    const line = from[Math.floor(r() * from.length)] ?? lines[0]!;
    used.push(line); while (used.length > Math.max(0, Math.min(2, lines.length - 1))) used.shift();
    this.recent.set(pool, used);
    return line;
  }
}
