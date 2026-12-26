import { hz, puff, rand, tone, type Ctx } from './synth';

type Sound = (ctx: Ctx, out: AudioNode, t: number) => void;

export const SFX = {
  type: (c, o, t) => tone(c, o, t, { freq: rand(500, 560), type: 'triangle', gain: 0.035, length: 0.035 }),
  typeTrue: (c, o, t) => tone(c, o, t, { freq: rand(290, 330), gain: 0.05, length: 0.07 }),
  next: (c, o, t) => puff(c, o, t, { freq: 1700, to: 900, gain: 0.12, length: 0.08 }),
  options: (c, o, t) => [67, 74].forEach((m, i) => tone(c, o, t + i * 0.07, { freq: hz(m), type: 'triangle', gain: 0.07, length: 0.3 })),
  pick: (c, o, t) => { tone(c, o, t, { freq: hz(79), type: 'triangle', gain: 0.09, length: 0.22 }); puff(c, o, t, { freq: 2400, gain: 0.1, length: 0.04 }); },
  silence: (c, o, t) => [62, 69].forEach((m) => tone(c, o, t, { freq: hz(m), gain: 0.07, attack: 0.25, length: 1.7 })),
  countdown: (c, o, t) => puff(c, o, t, { freq: 2100, q: 9, gain: 0.3, length: 0.05 }),
  card: (c, o, t) => puff(c, o, t, { freq: 3100, to: 1500, gain: 0.16, attack: 0.01, length: 0.09 }),
  stamp: (c, o, t) => { tone(c, o, t, { freq: 150, to: 55, gain: 0.5, length: 0.17 }); puff(c, o, t, { filter: 'lowpass', freq: 1300, gain: 0.35, length: 0.07 }); },
  print: (c, o, t) => {
    for (let i = 0; i < 15; i++) puff(c, o, t + i * 0.055, { freq: i % 2 ? 2700 : 2200, q: 4, gain: 0.17, length: 0.042 });
    puff(c, o, t + 0.88, { filter: 'highpass', freq: 2600, gain: 0.2, attack: 0.03, length: 0.16 });
  },
  shutter: (c, o, t) => [0, 0.09].forEach((d) => puff(c, o, t + d, { freq: 3300, q: 2, gain: 0.3, length: 0.04 })),
  phone: (c, o, t) => [0, 0.24].forEach((d) => tone(c, o, t + d, { freq: 128, type: 'square', gain: 0.045, length: 0.17 })),
  key: (c, o, t) => puff(c, o, t, { freq: rand(2300, 2800), q: 3, gain: 0.1, length: 0.022 }),
  erase: (c, o, t) => puff(c, o, t, { freq: 1250, q: 3, gain: 0.1, length: 0.026 }),
  receive: (c, o, t) => [76, 83].forEach((m, i) => tone(c, o, t + i * 0.09, { freq: hz(m), gain: 0.09, length: 0.28 })),
  send: (c, o, t) => tone(c, o, t, { freq: 480, to: 880, gain: 0.07, length: 0.12 }),
  noticed: (c, o, t) => { [0, 0.5].forEach((d) => puff(c, o, t + d, { freq: 2600, q: 9, gain: 0.35, length: 0.05 })); tone(c, o, t + 0.1, { freq: hz(66), gain: 0.05, attack: 0.05, length: 0.9 }); },
  slip: (c, o, t) => [74, 81, 86].forEach((m, i) => tone(c, o, t + i * 0.11, { freq: hz(m), gain: 0.045, attack: 0.03, length: 1.3 })),
  heart: (c, o, t) => [0, 0.2].forEach((d, i) => tone(c, o, t + d, { freq: 72, to: 42, gain: i ? 0.3 : 0.45, length: 0.2 })),
  enter: (c, o, t) => puff(c, o, t, { freq: 600, to: 1300, gain: 0.08, attack: 0.1, length: 0.28 }),
  door: (c, o, t) => { [88, 91].forEach((m, i) => tone(c, o, t + i * 0.12, { freq: hz(m), gain: 0.05, length: 0.9 })); puff(c, o, t, { filter: 'lowpass', freq: 380, gain: 0.3, length: 0.14 }); },
} satisfies Record<string, Sound>;

export type Sfx = keyof typeof SFX;
