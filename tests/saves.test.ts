import { describe, expect, it } from 'vitest';
import { parseSave, type Save } from '../src/engine/saves';
import { DEFAULTS, parseSettings } from '../src/engine/settings';
import { newState } from '../src/engine/state';
import { story } from '../src/story';

const save = (patch: object = {}): string => JSON.stringify({ version: 1, savedAt: 1, title: '', line: '', look: {}, state: { ...newState(story.start), ...patch } } satisfies Save);

describe('settings', () => {
  it('falls back safely when storage is empty or damaged', () => {
    for (const bad of [null, '', '{', 'null', '[]', '"x"']) expect(parseSettings(bad)).toEqual(DEFAULTS);
  });
  it('keeps good values, limits extreme ones and drops wrong types', () => {
    expect(parseSettings('{"music":0.2,"textSize":99,"sfx":"loud","timer":"off","tremble":false,"clean":true}'))
      .toEqual({ ...DEFAULTS, music: 0.2, textSize: 1.4, timer: 'off', tremble: false, clean: true });
  });
});

describe('saves', () => {
  it('accepts a good save', () => expect(parseSave(save(), story)?.state.scene).toBe(story.start));
  it('rejects damaged saves and ones from scenes that no longer exist', () => {
    for (const bad of [null, '{', '{}', save({ scene: 'gone' }), save({ step: 999 }), save({ heart: null }), save({ facts: 'x' })]) expect(parseSave(bad, story)).toBeNull();
  });
});
