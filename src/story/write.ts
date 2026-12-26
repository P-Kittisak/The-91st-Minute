import type { Choice, Condition, Effects, Face, Heroine, Option, Outfit, Say, Speaker, Stage, Step } from '../engine/types';

// Short helpers so that story files read like a script.
const line = (who: Speaker, voice?: Say['voice']) => (text: string, face?: Face, when?: Condition): Say =>
  ({ kind: 'say', who, text, voice, face, if: when });

export const say = line('narrator');
export const you = line('you');
/** Rin performing the job. */
export const rin = line('rin', 'role');
/** Rin when the mask slips. */
export const rinTrue = line('rin', 'true');
export const mina = line('mina', 'role');
export const minaTrue = line('mina', 'true');
export const jane = line('jane');

export const at = (bg: string, music?: string): Stage => ({ kind: 'stage', bg, music, show: null, cg: null });
export const enter = (who: Heroine, outfit: Outfit, face: Face = 'neutral'): Stage => ({ kind: 'stage', show: { who, outfit, face } });
export const leave = (): Stage => ({ kind: 'stage', show: null });
export const go = (scene: string): Step => ({ kind: 'goto', scene });
export const opt = (text: string, effects?: Effects, goto?: string): Option => ({ text, effects, goto });
export const ask = (...options: Option[]): Choice => ({ kind: 'choice', options });
export const askTimed = (seconds: number, silence: { effects?: Effects; goto?: string }, ...options: Option[]): Choice =>
  ({ kind: 'choice', options, timer: { seconds, silence } });
