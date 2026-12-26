import { describe, expect, it } from 'vitest';
import { applyEffects, datePay, heartGain, meets, newState } from '../src/engine/state';
import { Runner } from '../src/engine/runner';
import { validateStory } from '../src/engine/validate';
import type { Story } from '../src/engine/types';

const story = (): Story => ({
  start: 'a',
  routes: { 'rin-pink': 'route' },
  endings: [{ id: 'e1', heroine: 'rin', tone: 'pink', good: true, title: 't', summary: 's' }],
  scenes: [
    { id: 'a', steps: [
      { kind: 'apply', effects: { set: ['met'] } },
      { kind: 'say', who: 'rin', text: 'hidden', if: { not: ['met'] } },
      { kind: 'say', who: 'rin', text: 'hello' },
      { kind: 'choice',
        options: [{ text: 'kind', effects: { heart: 8 } }, { text: 'locked', if: { heartMin: 90 } }],
        timer: { seconds: 5, silence: { effects: { set: ['silent'] } } } },
      { kind: 'pickRoute' },
    ] },
    { id: 'route', steps: [
      { kind: 'branch', when: [{ if: { has: ['silent'] }, goto: 'quiet' }], otherwise: 'end' },
    ] },
    { id: 'quiet', steps: [{ kind: 'say', who: 'rin', text: '...' }, { kind: 'goto', scene: 'end' }] },
    { id: 'end', steps: [{ kind: 'ending', id: 'e1' }] },
  ],
});

describe('meters', () => {
  it('follows the worked examples in the plan', () => {
    expect(heartGain(8, 25)).toBe(6);
    expect(datePay(60, 700)).toBe(1500);
  });
  it('does not soften losses and stays within 0-100', () => {
    expect(heartGain(-5, 80)).toBe(-5);
    const s = applyEffects(newState('a'), { heart: -50, role: 500 });
    expect([s.heart, s.role]).toEqual([0, 100]);
  });
  it('checks every part of a condition', () => {
    const s = applyEffects(newState('a'), { set: ['x'], pressure: 40 });
    expect(meets(s, { has: ['x'], pressureMax: 40 })).toBe(true);
    expect(meets(s, { pressureMax: 39 })).toBe(false);
    expect(meets(s, { not: ['x'] })).toBe(false);
  });
});

describe('runner', () => {
  it('skips hidden lines and offers only open options', () => {
    const r = new Runner(story());
    expect(r.current()).toMatchObject({ text: 'hello' });
    r.next();
    expect(r.options().map((o) => o.text)).toEqual(['kind']);
  });
  it('treats silence as its own answer', () => {
    const r = new Runner(story());
    r.current(); r.next(); r.staySilent();
    expect(r.current().kind).toBe('pickRoute');
    r.startRoute('rin', 'pink');
    expect(r.current()).toMatchObject({ text: '...' });
    r.next();
    expect(r.current()).toMatchObject({ kind: 'ending', id: 'e1' });
  });
  it('survives being saved and loaded in the middle', () => {
    const r = new Runner(story());
    r.current(); r.next();
    const loaded = new Runner(story(), JSON.parse(JSON.stringify(r.state)));
    expect(loaded.current()).toEqual(r.current());
  });
});

describe('story checker', () => {
  it('accepts a sound story', () => expect(validateStory(story())).toEqual([]));
  it('reports broken links, dead ends, orphans, unknown facts and missing art', () => {
    const s = story();
    s.scenes[2]!.steps.pop();
    s.scenes.push({ id: 'lost', steps: [{ kind: 'stage', bg: 'moon' }, { kind: 'say', who: 'rin', text: 'x', if: { has: ['never'] } }, { kind: 'goto', scene: 'nowhere' }] });
    const text = validateStory(s, { backgrounds: [], cgs: [], sprites: [] }).join('\n');
    for (const part of ['quiet: ends without', 'lost: no path', 'unknown scene nowhere', '"never"', 'missing background moon']) expect(text).toContain(part);
  });
});
