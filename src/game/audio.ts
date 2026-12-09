// Location-based ambience and music, synthesised with WebAudio so no sound files are needed.
// One wind layer, one drone layer and one note sequencer are shared by every place: changing place
// only retunes them with a smooth ramp, so two places never play on top of each other.
export type Scene = "forest" | "night" | "snow" | "dunes" | "cave" | "sky" | "hueco" | "huecocave" | "soul" | "boss";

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
        this.stepT = scene === "boss" ? 0.3 : 1.5; this.eventT = 3; this.beat = 0;
      }
      if (muted) return;
      this.windGain?.gain.setTargetAtTime(s.wind * (0.7 + 0.5 * Math.sin(t * 0.35) ** 2), t, 0.5);
      this.stepT -= dt;
      if (this.stepT <= 0) {
        this.stepT += s.step; this.beat++;
        if (scene === "boss") { // a driving pulse with stabs on top
          this.note(ac, "square", s.root / 2 * (this.beat % 16 < 12 ? 1 : 1.189), 0.03, 0.16);
          if (this.beat % 4 === 0) this.note(ac, "triangle", 60, 0.07, 0.18, 35);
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
