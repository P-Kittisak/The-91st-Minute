import { bed, puff, rand, tone, type Bed, type Ctx } from './synth';

type Shot = (ctx: Ctx, out: AudioNode, at: number) => void;
/** every: average seconds between sounds. steady ones keep exact time. */
interface Event { every: number; steady?: boolean; play: Shot }
export interface Ambience { beds: Bed[]; events: Event[] }

const sea: Bed = { freq: 480, gain: 0.16, swell: { every: 7.5, depth: 0.7 } };
const farSea: Bed = { freq: 300, gain: 0.09, swell: { every: 9, depth: 0.6 } };
const crowd: Bed = { filter: 'bandpass', freq: 520, q: 0.9, gain: 0.1, swell: { every: 3.7, depth: 0.35 } };

const tick: Shot = (c, o, t) => puff(c, o, t, { freq: 2900, q: 5, gain: 0.3, length: 0.04 });
const slowTick: Shot = (c, o, t) => puff(c, o, t, { freq: 1500, q: 5, gain: 0.34, length: 0.06 });
const glass: Shot = (c, o, t) => [2350, 3710].forEach((f, i) => tone(c, o, t + i * 0.03, { freq: f * rand(0.96, 1.05), gain: 0.022, length: 0.5 }));
const tramBell: Shot = (c, o, t) => [0, 0.32].forEach((d) => [1040, 1572].forEach((f) => tone(c, o, t + d, { freq: f, gain: 0.03, length: 0.9 })));
const chirp: Shot = (c, o, t) => { for (let i = 0; i < 3; i++) tone(c, o, t + i * 0.13, { freq: rand(2500, 2900), to: 3500, gain: 0.022, attack: 0.02, length: 0.1 }); };
const gull: Shot = (c, o, t) => [0, 0.38].forEach((d) => tone(c, o, t + d, { freq: 1150, to: 760, type: 'triangle', gain: 0.02, attack: 0.05, length: 0.32 }));
const cricket: Shot = (c, o, t) => { for (let i = 0; i < 6; i++) tone(c, o, t + i * 0.055, { freq: 4250, gain: 0.012, length: 0.04 }); };
const drip: Shot = (c, o, t) => tone(c, o, t, { freq: rand(700, 1000), to: 1700, gain: 0.035, length: 0.09 });
const lap: Shot = (c, o, t) => puff(c, o, t, { freq: 700, to: 320, q: 1.2, gain: 0.12, attack: 0.12, length: 0.7 });
const creak: Shot = (c, o, t) => tone(c, o, t, { freq: 210, to: 150, type: 'sawtooth', gain: 0.012, attack: 0.15, length: 0.6 });
const sizzle: Shot = (c, o, t) => puff(c, o, t, { filter: 'highpass', freq: 4200, gain: 0.035, attack: 0.3, length: 2.2 });
const rail: Shot = (c, o, t) => [0, 0.17].forEach((d) => puff(c, o, t + d, { freq: 170, q: 2, gain: 0.5, length: 0.13 }));
const chime: Shot = (c, o, t) => [0, 1.1, 2.2].forEach((d) => tone(c, o, t + d, { freq: 523, gain: 0.03, length: 1.8 }));

export const AMBIENCE: Record<string, Ambience> = {
  office: { beds: [farSea, { freq: 210, gain: 0.12, swell: { every: 4, depth: 0.25 } }], events: [{ every: 1, steady: true, play: tick }, { every: 13, play: gull }] },
  cafe: { beds: [crowd], events: [{ every: 5, play: glass }, { every: 24, play: tramBell }] },
  clockshop: { beds: [{ freq: 160, gain: 0.05 }], events: [{ every: 1, steady: true, play: tick }, { every: 1.31, steady: true, play: slowTick }, { every: 0.77, steady: true, play: tick }, { every: 30, play: chime }] },
  pier: { beds: [sea], events: [{ every: 3.4, play: lap }, { every: 8, play: creak }, { every: 12, play: gull }] },
  nightmarket: { beds: [{ ...crowd, gain: 0.19 }], events: [{ every: 4, play: sizzle }, { every: 6, play: glass }] },
  pool: { beds: [{ filter: 'bandpass', freq: 850, q: 0.7, gain: 0.035, swell: { every: 5, depth: 0.5 } }], events: [{ every: 2.6, play: lap }, { every: 3.8, play: drip }, { every: 8, play: chirp }] },
  beach: { beds: [{ ...sea, gain: 0.22 }], events: [{ every: 14, play: gull }] },
  tram: { beds: [{ freq: 130, gain: 0.3 }], events: [{ every: 1.4, steady: true, play: rail }, { every: 26, play: tramBell }] },
  tramnight: { beds: [{ freq: 115, gain: 0.24 }, farSea], events: [{ every: 1.9, steady: true, play: rail }, { every: 9, play: creak }, { every: 40, play: tramBell }] },
  rooftop: { beds: [farSea, { filter: 'bandpass', freq: 330, q: 1, gain: 0.05, swell: { every: 6, depth: 0.7 } }], events: [{ every: 1.7, play: cricket }] },
  pavilion: { beds: [{ filter: 'highpass', freq: 1500, gain: 0.045, swell: { every: 8, depth: 0.25 } }], events: [{ every: 0.7, play: drip }, { every: 15, play: chirp }] },
};

/** Starts a scene's beds and returns a scheduler for its single sounds. */
export function startAmbience(ctx: Ctx, out: AudioNode, name: string) {
  const def = AMBIENCE[name];
  if (!def) throw new Error(`No ambience for scene: ${name}`);
  const stops = def.beds.map((b) => bed(ctx, out, b));
  const next = def.events.map((e) => ctx.currentTime + (e.steady ? 0.1 : rand(0.2, e.every)));
  return {
    schedule(until: number) {
      def.events.forEach((e, i) => {
        while (next[i]! < until) {
          e.play(ctx, out, next[i]!);
          next[i]! += e.steady ? e.every : e.every * rand(0.5, 1.5);
        }
      });
    },
    stop: () => stops.forEach((s) => s()),
  };
}
