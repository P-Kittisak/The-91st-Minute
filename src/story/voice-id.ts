import type { Say } from '../engine/types';

/** Lines made only of dots or marks are silent on purpose. */
export const hasVoice = (step: Pick<Say, 'who' | 'text'>): boolean =>
  !['you', 'narrator', 'client'].includes(step.who) && /[ก-๙a-z0-9]/i.test(step.text);

/** File name of a spoken line, made from who says it and the Thai text, so edits elsewhere never shift it. */
export function voiceId(who: string, text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const c of `${who}|${text}`) {
    const n = c.codePointAt(0)!;
    a = Math.imul(a ^ n, 2654435761);
    b = Math.imul(b ^ n, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `${who}-${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
}
