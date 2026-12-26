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

const SEEN = 'minute91.seen';
export function loadSeen(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN) ?? '[]') as string[]); } catch { return new Set(); }
}
export function storeSeen(seen: Set<string>): void {
  try { localStorage.setItem(SEEN, JSON.stringify([...seen])); } catch { /* skipping simply stays off */ }
}
