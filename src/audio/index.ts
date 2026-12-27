import { settings } from '../engine/settings';
import { startAmbience } from './ambience';
import { startMusic } from './music';
import { SFX, type Sfx } from './sfx';

export type Bus = 'music' | 'ambience' | 'sfx';
export type Levels = Record<Bus, number>;

const AHEAD = 1.5;
/** Evens out the three groups, measured from rendered samples. */
const TRIM: Levels = { music: 1.3, ambience: 2.2, sfx: 1.4 };

interface Player { schedule(until: number): void; stop?(): void }
interface Layer { name: string; gain: GainNode; player: Player }

class Sound {
  private ctx: AudioContext | null = null;
  private buses: Record<Bus, GainNode> | null = null;
  private layers: { music?: Layer; ambience?: Layer } = {};

  /** Browsers only allow sound after a click, so the start button calls this. */
  async unlock(): Promise<void> {
    if (this.ctx) return;
    const ctx = new AudioContext();
    const limit = ctx.createDynamicsCompressor();
    limit.connect(ctx.destination);
    const bus = (b: Bus) => { const g = ctx.createGain(); g.gain.value = settings[b] * TRIM[b]; g.connect(limit); return g; };
    this.ctx = ctx;
    this.buses = { music: bus('music'), ambience: bus('ambience'), sfx: bus('sfx') };
    setInterval(() => {
      if (ctx.state === 'running') Object.values(this.layers).forEach((l) => l.player.schedule(ctx.currentTime + AHEAD));
    }, 300);
    document.addEventListener('visibilitychange', () => void (document.hidden ? ctx.suspend() : ctx.resume()));
    await ctx.resume();
  }

  /** Brings the volumes in line with the current settings. */
  refresh(): void {
    if (!this.ctx) return;
    for (const b of ['music', 'ambience', 'sfx'] as const) this.buses![b].gain.setTargetAtTime(settings[b] * TRIM[b], this.ctx.currentTime, 0.03);
  }

  play(name: Sfx): void {
    if (this.ctx?.state === 'running') SFX[name](this.ctx, this.buses!.sfx, this.ctx.currentTime + 0.005);
  }

  scene(name: string): void { this.swap('ambience', name, startAmbience); }
  music(name: string): void { this.swap('music', name, startMusic); }

  stopAll(): void { this.fade('music'); this.fade('ambience'); }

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
