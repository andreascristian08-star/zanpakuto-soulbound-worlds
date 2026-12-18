// Location-based ambience and music, synthesised with WebAudio so no sound files are needed.
// One wind layer, one drone layer and one note sequencer are shared by every place: changing place
// only retunes them with a smooth ramp, so two places never play on top of each other.
export type Scene = "forest" | "night" | "snow" | "dunes" | "cave" | "sky" | "hueco" | "huecocave" | "soul" | "boss" | "menos" | "kyoru" | "girl" | "fischer1" | "fischer2";

interface SceneDef {
  wind: number; windHz: number; drone: number; droneHz: number;
  /** Scale in semitones above `root` (Hz), seconds per step, chance a step sounds, and the voice used. */
  scale: number[]; root: number; step: number; chance: number; wave: OscillatorType; vol: number; len: number;
  event?: "birds" | "crickets" | "drip" | "howl" | "chime";
}
const SCENES: Record<Scene, SceneDef> = {
  forest: { wind: 0.018, windHz: 700, drone: 0, droneHz: 110, scale: [0, 2, 4, 7, 9, 12], root: 262, step: 0.9, chance: 0.4, wave: "sine", vol: 0.022, len: 1.2, event: "birds" },
  night: { wind: 0.014, windHz: 420, drone: 0.006, droneHz: 82, scale: [0, 3, 7, 10, 12], root: 196, step: 1.3, chance: 0.3, wave: "sine", vol: 0.02, len: 1.8, event: "crickets" },
  snow: { wind: 0.04, windHz: 1100, drone: 0, droneHz: 110, scale: [0, 2, 7, 9, 14], root: 330, step: 1.5, chance: 0.3, wave: "sine", vol: 0.018, len: 2.2 },
  dunes: { wind: 0.035, windHz: 500, drone: 0.006, droneHz: 98, scale: [0, 1, 5, 7, 8], root: 220, step: 1.6, chance: 0.28, wave: "triangle", vol: 0.018, len: 1.6 },
  cave: { wind: 0.008, windHz: 200, drone: 0.014, droneHz: 55, scale: [0, 3, 5, 10], root: 147, step: 2.2, chance: 0.25, wave: "sine", vol: 0.018, len: 2.6, event: "drip" },
  sky: { wind: 0.05, windHz: 1500, drone: 0, droneHz: 110, scale: [0, 4, 7, 11, 14], root: 392, step: 1.1, chance: 0.35, wave: "sine", vol: 0.018, len: 2 },
  hueco: { wind: 0.055, windHz: 320, drone: 0.016, droneHz: 49, scale: [0, 1, 6, 7], root: 110, step: 2.4, chance: 0.3, wave: "sawtooth", vol: 0.01, len: 2.8, event: "howl" },
  huecocave: { wind: 0.012, windHz: 160, drone: 0.022, droneHz: 41, scale: [0, 1, 6], root: 98, step: 3, chance: 0.25, wave: "sawtooth", vol: 0.009, len: 3, event: "howl" },
  soul: { wind: 0.01, windHz: 600, drone: 0.004, droneHz: 147, scale: [0, 1, 5, 7, 8, 12], root: 294, step: 0.6, chance: 0.5, wave: "triangle", vol: 0.03, len: 0.9, event: "chime" },
  boss: { wind: 0.02, windHz: 300, drone: 0.02, droneHz: 55, scale: [0, 3, 5, 6, 7, 10], root: 110, step: 0.21, chance: 0.95, wave: "sawtooth", vol: 0.022, len: 0.2 },
  // the Menos Grande: slow, heavy, a deep drone and distant howls
  menos: { wind: 0.04, windHz: 220, drone: 0.03, droneHz: 41, scale: [0, 1, 6, 7], root: 82, step: 0.62, chance: 0.6, wave: "sawtooth", vol: 0.02, len: 0.9, event: "howl" },
  // Kyoru: fast and tight, a racing pulse
  kyoru: { wind: 0.01, windHz: 600, drone: 0.012, droneHz: 73, scale: [0, 2, 3, 7, 8, 10, 12], root: 147, step: 0.15, chance: 0.9, wave: "square", vol: 0.016, len: 0.12 },
  // the girl: a slow music box, hushed
  girl: { wind: 0.006, windHz: 500, drone: 0.004, droneHz: 110, scale: [0, 3, 7, 8, 12, 15], root: 523, step: 0.85, chance: 0.75, wave: "sine", vol: 0.02, len: 1.6, event: "chime" },
  // Grand Fischer, Hollow: ominous, low and dragging
  fischer1: { wind: 0.02, windHz: 260, drone: 0.026, droneHz: 49, scale: [0, 1, 3, 6, 7], root: 98, step: 0.32, chance: 0.85, wave: "sawtooth", vol: 0.02, len: 0.35, event: "howl" },
  // Grand Fischer, Awakened: the same theme, faster and higher, more urgent
  fischer2: { wind: 0.02, windHz: 320, drone: 0.022, droneHz: 55, scale: [0, 1, 3, 6, 7, 10, 12], root: 131, step: 0.17, chance: 0.95, wave: "sawtooth", vol: 0.022, len: 0.16 },
};

/** Fight music: how often the bass pulses, the kick, and the lift every fourth bar. */
const PULSE: Partial<Record<Scene, { every: number; drum: number; kick: number; lift: number; vol: number; len: number }>> = {
  boss: { every: 1, drum: 4, kick: 60, lift: 1.189, vol: 0.03, len: 0.16 },
  menos: { every: 2, drum: 2, kick: 45, lift: 1.06, vol: 0.035, len: 0.5 },
  kyoru: { every: 1, drum: 2, kick: 70, lift: 1.335, vol: 0.026, len: 0.1 },
  fischer1: { every: 2, drum: 4, kick: 52, lift: 1.06, vol: 0.03, len: 0.3 },
  fischer2: { every: 1, drum: 2, kick: 58, lift: 1.189, vol: 0.032, len: 0.14 },
};
export class Ambience {
  scene: Scene | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private drones: OscillatorNode[] = [];
  private stepT = 0; private eventT = 4; private beat = 0; private last = 0;

  private init(ac: AudioContext) {
    this.master = ac.createGain(); this.master.gain.value = 0; this.master.connect(ac.destination);
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    this.windFilter = ac.createBiquadFilter(); this.windFilter.type = "bandpass"; this.windFilter.Q.value = 0.6;
    this.windGain = ac.createGain(); this.windGain.gain.value = 0;
    src.connect(this.windFilter); this.windFilter.connect(this.windGain); this.windGain.connect(this.master); src.start();
    this.droneGain = ac.createGain(); this.droneGain.gain.value = 0; this.droneGain.connect(this.master);
    for (const det of [0, 7]) { const o = ac.createOscillator(); o.type = "sine"; o.detune.value = det; o.connect(this.droneGain); o.start(); this.drones.push(o); }
  }
  private note(ac: AudioContext, wave: OscillatorType, hz: number, vol: number, len: number, to = hz) {
    if (!this.master) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = wave; o.frequency.setValueAtTime(hz, t); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + len + 0.05);
  }
  /** Call every frame with the place the player is in. Does nothing until the page has made a sound. */
  tick(ac: AudioContext | null, scene: Scene, muted: boolean, dt: number) {
    if (!ac) return;
    try {
      if (!this.master) this.init(ac);
      const t = ac.currentTime, s = SCENES[scene];
      this.master?.gain.setTargetAtTime(muted ? 0 : 1, t, 0.2);
      if (scene !== this.scene) { // retune the shared layers over about two seconds
        this.scene = scene;
        this.windGain?.gain.setTargetAtTime(s.wind, t, 0.7); this.windFilter?.frequency.setTargetAtTime(s.windHz, t, 0.7);
        this.droneGain?.gain.setTargetAtTime(s.drone, t, 0.7);
        for (const o of this.drones) o.frequency.setTargetAtTime(s.droneHz, t, 0.7);
        this.stepT = PULSE[scene] ? 0.3 : 1.5; this.eventT = 3; this.beat = 0;
      }
      if (muted) return;
      this.windGain?.gain.setTargetAtTime(s.wind * (0.7 + 0.5 * Math.sin(t * 0.35) ** 2), t, 0.5);
      this.stepT -= dt;
      if (this.stepT <= 0) {
        this.stepT += s.step; this.beat++;
        const pu = PULSE[scene];
        if (pu) { // a driving pulse under the fight, each boss its own
          if (this.beat % pu.every === 0) this.note(ac, "square", s.root / 2 * (this.beat % 16 < 12 ? 1 : pu.lift), pu.vol, pu.len);
          if (this.beat % pu.drum === 0) this.note(ac, "triangle", pu.kick, 0.07, 0.18, pu.kick * 0.55);
        }
        if (Math.random() < s.chance) {
          let i = this.last + (Math.random() < 0.7 ? (Math.random() < 0.5 ? -1 : 1) : Math.floor(Math.random() * 5) - 2);
          i = Math.max(0, Math.min(s.scale.length - 1, i)); this.last = i;
          this.note(ac, s.wave, s.root * 2 ** ((s.scale[i] ?? 0) / 12), s.vol, s.len);
        }
      }
      this.eventT -= dt;
      if (this.eventT <= 0 && s.event) {
        this.eventT = 3 + Math.random() * 7;
        if (s.event === "birds") { const f = 2200 + Math.random() * 1500; for (let i = 0; i < 3; i++) setTimeout(() => this.note(ac, "sine", f, 0.012, 0.09, f * 1.25), i * 130); }
        else if (s.event === "crickets") { for (let i = 0; i < 5; i++) setTimeout(() => this.note(ac, "square", 4200, 0.004, 0.04), i * 70); }
        else if (s.event === "drip") { this.note(ac, "sine", 1100, 0.02, 0.12, 600); setTimeout(() => this.note(ac, "sine", 1100, 0.007, 0.12, 600), 260); }
        else if (s.event === "howl") this.note(ac, "sawtooth", 170 + Math.random() * 60, 0.012, 2.4, 80);
        else this.note(ac, "sine", 1568, 0.012, 2.5);
      }
    } catch { /* audio unavailable */ }
  }
}
