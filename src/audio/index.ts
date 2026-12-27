import { settings } from '../engine/settings';
import { startAmbience } from './ambience';
import { startMusic } from './music';
import { SFX, type Sfx } from './sfx';
import { Voice } from './voice';

export type Bus = 'music' | 'ambience' | 'sfx' | 'voice';
export type Levels = Record<Bus, number>;

const AHEAD = 1.5;
/** Evens out the groups, measured from rendered samples. */
const TRIM: Levels = { music: 1.3, ambience: 2.2, sfx: 1.4, voice: 0.95 };
const BUSES = ['music', 'ambience', 'sfx', 'voice'] as const;
/** How far the music and the room step back while someone talks. */
const DUCK = 0.42;

interface Player { schedule(until: number): void; stop?(): void }
interface Layer { name: string; gain: GainNode; player: Player }

class Sound {
  private ctx: AudioContext | null = null;
  private buses: Record<Bus, GainNode> | null = null;
  private layers: { music?: Layer; ambience?: Layer } = {};
  private voice: Voice | null = null;
  private paused = false;

  /** Browsers only allow sound after a click, so the start button calls this. */
  async unlock(): Promise<void> {
    if (this.ctx) return;
    const ctx = new AudioContext();
    const limit = ctx.createDynamicsCompressor();
    limit.connect(ctx.destination);
    const duck = ctx.createGain();
    duck.connect(limit);
    // Voices skip the limiter: squeezing them would lift the quiet between words into audible hiss.
    const outs: Record<Bus, AudioNode> = { music: duck, ambience: duck, sfx: limit, voice: ctx.destination };
    const bus = (b: Bus) => { const g = ctx.createGain(); g.gain.value = settings[b] * TRIM[b]; g.connect(outs[b]); return g; };
    this.ctx = ctx;
    this.buses = { music: bus('music'), ambience: bus('ambience'), sfx: bus('sfx'), voice: bus('voice') };
    this.voice = new Voice(ctx, this.buses.voice, (on) => duck.gain.setTargetAtTime(on ? DUCK : 1, ctx.currentTime, on ? 0.08 : 0.35));
    setInterval(() => {
      if (ctx.state === 'running') Object.values(this.layers).forEach((l) => l.player.schedule(ctx.currentTime + AHEAD));
    }, 300);
    document.addEventListener('visibilitychange', () => void (document.hidden || this.paused ? ctx.suspend() : ctx.resume()));
    await ctx.resume();
  }

  /** Brings the volumes in line with the current settings. */
  refresh(): void {
    if (!this.ctx) return;
    for (const b of BUSES) this.buses![b].gain.setTargetAtTime(settings[b] * TRIM[b], this.ctx.currentTime, 0.03);
  }

  play(name: Sfx): void {
    if (this.ctx?.state === 'running') SFX[name](this.ctx, this.buses!.sfx, this.ctx.currentTime + 0.005);
  }

  /** Says a recorded line, replacing whatever is being said. Quiet when the player turned voices off. */
  speak(id: string): void { if (settings.voice > 0) void this.voice?.speak(id); }
  hush(): void { this.voice?.hush(); }
  prepare(ids: string[]): void { if (settings.voice > 0) ids.forEach((id) => void this.voice?.preload(id)); }
  get speaking(): boolean { return !!this.voice?.speaking; }

  scene(name: string): void { this.swap('ambience', name, startAmbience); }
  music(name: string): void { this.swap('music', name, startMusic); }

  stopAll(): void { this.fade('music'); this.fade('ambience'); this.hush(); }

  /** Makes room for a film with its own sound, then brings everything back where it was. */
  pause(on: boolean): void {
    this.paused = on;
    const ctx = this.ctx;
    if (!ctx) return;
    if (!on) { void ctx.resume(); this.refresh(); return; }
    this.hush();
    for (const b of BUSES) this.buses![b].gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    setTimeout(() => { if (this.paused) void ctx.suspend(); }, 400);
  }

  private swap(kind: 'music' | 'ambience', name: string, start: (c: AudioContext, o: AudioNode, n: string) => Player): void {
    if (!this.ctx || this.layers[kind]?.name === name) return;
    this.fade(kind);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 1.4);
    gain.connect(this.buses![kind]);
    const player = start(this.ctx, gain, name);
    player.schedule(this.ctx.currentTime + AHEAD);
    this.layers[kind] = { name, gain, player };
  }

  private fade(kind: 'music' | 'ambience'): void {
    const old = this.layers[kind];
    if (!old || !this.ctx) return;
    delete this.layers[kind];
    old.gain.gain.cancelScheduledValues(this.ctx.currentTime);
    old.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
    setTimeout(() => { old.player.stop?.(); old.gain.disconnect(); }, 2200);
  }
}

export const sound = new Sound();
