import type { GameState } from './state';
import type { Stage, Story } from './types';

export type Look = Pick<Stage, 'bg' | 'show' | 'music' | 'cg'>;
export interface Save { version: 1; savedAt: number; title: string; line: string; look: Look; state: GameState }

export const SLOTS = ['auto', '1', '2', '3', '4', '5', '6'] as const;
export type Slot = (typeof SLOTS)[number];

/** Returns null for anything the current story cannot continue from. */
export function parseSave(json: string | null, story: Story): Save | null {
  if (!json) return null;
  try {
    const save = JSON.parse(json) as Save;
    const s = save.state;
    const scene = story.scenes.find((x) => x.id === s.scene);
    const numbers = [s.step, s.role, s.heart, s.pressure, s.money, save.savedAt];
    const sound = save.version === 1 && scene && s.step >= 0 && s.step < scene.steps.length
      && numbers.every(Number.isFinite) && Array.isArray(s.facts) && Array.isArray(s.items);
    return sound ? save : null;
  } catch { return null; }
}

const key = (slot: Slot) => `minute91.save.${slot}`;

export function readSave(slot: Slot, story: Story): Save | null {
  try { return parseSave(localStorage.getItem(key(slot)), story); } catch { return null; }
}

/** False when the browser refuses to store it, so the player can be told. */
export function writeSave(slot: Slot, save: Save): boolean {
  try { localStorage.setItem(key(slot), JSON.stringify(save)); return true; } catch { return false; }
}

/** Where the story splits, kept so another folder can be opened without replaying the start. */
const FORK = 'minute91.fork';
export function readFork(story: Story): Save | null {
  try { return parseSave(localStorage.getItem(FORK), story); } catch { return null; }
}
export function writeFork(save: Save): void {
  try { localStorage.setItem(FORK, JSON.stringify(save)); } catch { /* the player can still use a normal save */ }
}

type Shelf = 'seen' | 'endings' | 'pictures';
export function loadSet(name: Shelf): Set<string> {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(`minute91.${name}`) ?? '[]');
    return new Set(Array.isArray(list) ? list : []);
  } catch { return new Set(); }
}
export function storeSet(name: Shelf, set: Set<string>): void {
  try { localStorage.setItem(`minute91.${name}`, JSON.stringify([...set])); } catch { /* kept for this visit only */ }
}
