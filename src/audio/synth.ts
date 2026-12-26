/** Small sound-making tools. Everything in the game is synthesised; there are no audio files. */
export type Ctx = BaseAudioContext;

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const rand = (min: number, max: number) => min + Math.random() * (max - min);

const noises = new WeakMap<Ctx, AudioBuffer>();
function noiseBuffer(ctx: Ctx): AudioBuffer {
  let buf = noises.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(ctx, buf);
  }
  return buf;
}

export interface Tone { freq: number; to?: number; type?: OscillatorType; gain: number; attack?: number; length: number }

export function tone(ctx: Ctx, out: AudioNode, at: number, t: Tone): void {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = t.type ?? 'sine';
  osc.frequency.setValueAtTime(t.freq, at);
  if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, at + t.length);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.linearRampToValueAtTime(t.gain, at + (t.attack ?? 0.005));
  amp.gain.exponentialRampToValueAtTime(0.0001, at + t.length);
  osc.connect(amp).connect(out);
  osc.start(at);
  osc.stop(at + t.length + 0.02);
}

export interface Puff { freq: number; to?: number; q?: number; filter?: BiquadFilterType; gain: number; attack?: number; length: number }

export function puff(ctx: Ctx, out: AudioNode, at: number, p: Puff): void {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  filter.type = p.filter ?? 'bandpass';
  filter.Q.value = p.q ?? 1;
  filter.frequency.setValueAtTime(p.freq, at);
  if (p.to) filter.frequency.exponentialRampToValueAtTime(p.to, at + p.length);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.linearRampToValueAtTime(p.gain, at + (p.attack ?? 0.004));
  amp.gain.exponentialRampToValueAtTime(0.0001, at + p.length);
  src.connect(filter).connect(amp).connect(out);
  src.start(at, rand(0, 3));
  src.stop(at + p.length + 0.02);
}

export interface Bed { freq: number; q?: number; filter?: BiquadFilterType; gain: number; swell?: { every: number; depth: number } }

/** A continuous layer of filtered noise, such as sea, rain or a fan. Returns a stop function. */
export function bed(ctx: Ctx, out: AudioNode, b: Bed): () => void {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  filter.type = b.filter ?? 'lowpass';
  filter.frequency.value = b.freq;
  filter.Q.value = b.q ?? 0.5;
  amp.gain.value = b.gain;
  src.connect(filter).connect(amp).connect(out);
  src.start(0, rand(0, 3));
  const nodes: AudioScheduledSourceNode[] = [src];
  if (b.swell) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 1 / b.swell.every;
    depth.gain.value = b.gain * b.swell.depth;
    lfo.connect(depth).connect(amp.gain);
    lfo.start();
    nodes.push(lfo);
  }
  return () => nodes.forEach((n) => n.stop());
}
