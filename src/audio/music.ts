import { hz, tone, type Ctx } from './synth';

/** Original pieces, written as chords plus a melody in steps of half a beat (null = rest). */
interface Piece { bpm: number; chords: number[][]; melody: (number | null)[]; lead: OscillatorType; soft: number }
const _ = null;

export const MUSIC: Record<string, Piece> = {
  // The front page: a hopeful tune that keeps almost resolving, then holds its last note too long.
  title: { bpm: 88, lead: 'triangle', soft: 1, chords: [[50, 57, 62, 66], [49, 57, 61, 64], [47, 54, 62, 66], [43, 55, 59, 62], [42, 57, 61, 66], [43, 50, 59, 66], [40, 55, 59, 62], [45, 52, 62, 64]],
    melody: [78, _, _, 76, 74, _, 69, _, 73, _, _, 76, _, _, 69, _, 74, _, 78, _, 81, _, _, 78, 79, _, _, _, 78, _, 74, _,
      76, _, _, 73, 69, _, 73, _, 74, _, _, 78, _, _, 83, _, 81, _, 79, _, 76, _, 74, _, 76, _, _, _, _, _, _, _] },
  // Easy morning walk, a little crooked.
  office: { bpm: 92, lead: 'triangle', soft: 1, chords: [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 59, 62], [45, 52, 57, 61]],
    melody: [74, _, 78, _, 76, 74, _, 69, 71, _, _, 74, 73, _, 71, _, 67, _, 71, 74, _, 76, _, _, 73, _, 76, _, 69, _, _, _] },
  // The rehearsed date: tidy and polite.
  date: { bpm: 78, lead: 'sine', soft: 1, chords: [[48, 55, 64, 71], [45, 52, 60, 67], [41, 53, 57, 64], [43, 50, 59, 65]],
    melody: [76, _, _, 79, _, 83, _, _, 81, _, 79, _, 76, _, _, _, 77, _, _, 81, _, 84, _, 83, 79, _, 77, _, 74, _, _, _] },
  night: { bpm: 60, lead: 'sine', soft: 0.8, chords: [[45, 52, 60, 64], [41, 48, 57, 64], [48, 55, 60, 67], [43, 50, 59, 62]],
    melody: [72, _, _, _, 76, _, 74, _, 72, _, _, _, 69, _, _, _, 67, _, _, 72, _, _, 76, _, 74, _, _, _, _, _, _, _] },
  // The minute nobody paid for: the rehearsed tune's chords, slowed down and left open.
  minute91: { bpm: 52, lead: 'sine', soft: 0.85, chords: [[41, 53, 60, 64], [48, 55, 62, 64], [45, 52, 59, 64], [43, 50, 57, 62]],
    melody: [_, _, 84, _, _, _, 83, _, 79, _, _, _, _, _, _, _, _, _, 81, _, _, 83, _, _, 76, _, _, _, _, _, _, _] },
  pink: { bpm: 112, lead: 'triangle', soft: 1, chords: [[53, 57, 60, 65], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64]],
    melody: [77, 81, _, 84, _, 81, 79, _, 77, _, 74, 77, _, _, 81, _, 82, _, 81, 79, _, 77, _, 74, 76, _, 79, _, 84, _, _, _] },
  blue: { bpm: 58, lead: 'sine', soft: 0.9, chords: [[47, 54, 62, 66], [43, 50, 59, 66], [50, 57, 62, 66], [45, 52, 61, 64]],
    melody: [78, _, _, _, _, 76, 74, _, 71, _, _, _, 74, _, _, _, 73, _, _, 74, _, _, 78, _, 76, _, _, _, _, _, _, _] },
  black: { bpm: 70, lead: 'triangle', soft: 0.8, chords: [[40, 47, 55, 59], [40, 48, 55, 60], [42, 48, 57, 60], [47, 54, 57, 63]],
    melody: [71, _, _, 72, _, _, _, _, 67, _, _, 66, _, _, _, _, 69, _, _, 72, _, 71, _, _, 63, _, _, _, 66, _, _, _] },
};

export function startMusic(ctx: Ctx, out: AudioNode, name: string) {
  const piece = MUSIC[name];
  if (!piece) throw new Error(`No music called: ${name}`);
  const step = 30 / piece.bpm;
  let n = 0;
  let at = ctx.currentTime + 0.12;
  return {
    schedule(until: number) {
      for (; at < until; at += step, n++) {
        const i = n % piece.melody.length;
        const pass = Math.floor(n / piece.melody.length);
        const chord = piece.chords[Math.floor(i / 8)]!;
        const v = piece.soft;
        if (i % 8 === 0) {
          tone(ctx, out, at, { freq: hz(chord[0]! - 12), gain: 0.11 * v, attack: 0.03, length: step * 7.5 });
          chord.slice(1).forEach((m) => tone(ctx, out, at, { freq: hz(m), gain: 0.03 * v, attack: step * 1.5, length: step * 8.6 }));
        }
        tone(ctx, out, at, { freq: hz(chord[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]!]! + 12), gain: 0.026 * v, length: step * 2.2 });
        const note = piece.melody[i];
        // The tune rests every third pass so long scenes do not wear out.
        if (note && pass % 3 !== 2) tone(ctx, out, at, { freq: hz(note), type: piece.lead, gain: 0.062 * v, attack: 0.012, length: step * 3.2 });
      }
    },
  };
}
