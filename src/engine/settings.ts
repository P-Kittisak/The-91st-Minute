export interface Settings {
  /** Milliseconds per letter; 0 shows the whole line at once. */
  textSpeed: number;
  /** Extra seconds to wait before auto mode moves on. */
  autoDelay: number;
  textSize: number;
  tremble: boolean;
  timer: 'normal' | 'long' | 'off';
  vibrate: boolean;
  /** Play with the toolbar and clock tucked away; the story text stays. */
  clean: boolean;
  music: number;
  ambience: number;
  sfx: number;
  voice: number;
  /** Let a spoken line finish after the player moves on. */
  hold: boolean;
}

export const DEFAULTS: Settings = {
  textSpeed: 26, autoDelay: 1.4, textSize: 1, tremble: true, timer: 'normal', vibrate: true, clean: false,
  music: 0.6, ambience: 0.7, sfx: 0.8, voice: 0.9, hold: false,
};

const RANGES = { textSpeed: [0, 60], autoDelay: [0.4, 4], textSize: [0.85, 1.4], music: [0, 1], ambience: [0, 1], sfx: [0, 1], voice: [0, 1] } as const;

/** Reads stored settings, falling back per field so one bad value never loses the rest. */
export function parseSettings(json: string | null): Settings {
  let raw: Record<string, unknown> = {};
  try { raw = JSON.parse(json ?? '{}') ?? {}; } catch { /* damaged: use defaults */ }
  const out = { ...DEFAULTS };
  for (const key of Object.keys(RANGES) as (keyof typeof RANGES)[]) {
    const v = raw[key];
    if (typeof v === 'number' && Number.isFinite(v)) out[key] = Math.min(RANGES[key][1], Math.max(RANGES[key][0], v));
  }
  if (typeof raw.tremble === 'boolean') out.tremble = raw.tremble;
  if (typeof raw.vibrate === 'boolean') out.vibrate = raw.vibrate;
  if (typeof raw.hold === 'boolean') out.hold = raw.hold;
  if (typeof raw.clean === 'boolean') out.clean = raw.clean;
  if (raw.timer === 'normal' || raw.timer === 'long' || raw.timer === 'off') out.timer = raw.timer;
  return out;
}

const KEY = 'minute91.settings';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

export const settings: Settings = parseSettings(read(KEY));

export function changeSettings(patch: Partial<Settings>): void {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private window: keep for this visit */ }
}
