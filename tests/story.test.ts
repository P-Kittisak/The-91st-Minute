import { expect, it } from 'vitest';
import { Runner } from '../src/engine/runner';
import { applyEffects } from '../src/engine/state';
import type { Heroine, Tone } from '../src/engine/types';
import { validateStory } from '../src/engine/validate';
import { story } from '../src/story';
import { jobs } from '../src/story/plans';
import { AMBIENCE } from '../src/audio/ambience';
import { MUSIC } from '../src/audio/music';

it('has no dead ends, broken links or unknown facts', () => expect(validateStory(story)).toEqual([]));

/** Plays every combination of answers and returns the scenes and facts reached. */
function explore() {
  const scenes = new Set<string>();
  let finished = 0;
  const visited = new Set<string>();
  const walk = (state: Runner['state']) => {
    const r = new Runner(story, structuredClone(state));
    for (;;) {
      const step = r.current();
      scenes.add(r.state.scene);
      const key = JSON.stringify({ ...r.state, items: 0, money: 0 });
      if (visited.has(key)) return;
      visited.add(key);
      if (step.kind === 'pickRoute' || step.kind === 'ending') { finished++; return; }
      if (step.kind !== 'choice') { r.next(); continue; }
      const answers = [...r.options(), ...(step.timer ? [step.timer.silence] : [])];
      for (const a of answers) {
        const copy = new Runner(story, structuredClone(r.state));
        copy.choose(a);
        walk(copy.state);
      }
      return;
    }
  };
  walk(new Runner(story).state);
  return { scenes, finished };
}

it('can be finished with every combination of answers, and reaches every scene', () => {
  const { scenes, finished } = explore();
  expect(finished).toBeGreaterThan(100);
  expect([...scenes].sort()).toEqual(story.scenes.map((s) => s.id).filter((id) => id.startsWith('day')).sort());
});

it('has sound for every scene and every piece of music the story asks for', () => {
  for (const step of story.scenes.flatMap((s) => s.steps)) {
    if (step.kind !== 'stage') continue;
    if (step.bg) expect(AMBIENCE).toHaveProperty(step.bg);
    if (step.music) expect(MUSIC).toHaveProperty(step.music);
  }
});

/** A repeatable random source, so a failure can be reproduced. */
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

it.each(Object.keys(story.routes))('route %s always finishes and can reach every one of its endings', (route) => {
  const [who, tone] = route.split('-') as [Heroine, Tone];
  const roll = dice(91);
  const reached: Record<string, number> = {};
  for (let game = 0; game < 3000; game++) {
    const r = new Runner(story);
    for (let guard = 0; ; guard++) {
      if (guard > 2000) throw new Error('never ends');
      const step = r.current();
      if (step.kind === 'ending') { reached[step.id] = (reached[step.id] ?? 0) + 1; break; }
      if (step.kind === 'pickRoute') r.startRoute(who, tone);
      else if (step.kind === 'plan') {
        for (const slot of jobs[step.job]!.slots) r.state = applyEffects(r.state, slot.cards[Math.floor(roll() * slot.cards.length)]!.effects);
        r.next();
      } else if (step.kind === 'choice') {
        const all = [...r.options(), ...(step.timer ? [step.timer.silence] : [])];
        r.choose(all[Math.floor(roll() * all.length)]!);
      } else r.next();
    }
  }
  const mine = story.endings.filter((e) => e.heroine === who && e.tone === tone);
  expect(mine).toHaveLength(2);
  expect(Object.keys(reached).sort()).toEqual(mine.map((e) => e.id).sort());
  const share = (reached[mine.find((e) => e.good)!.id] ?? 0) / 3000;
  console.log(route, 'random players reach the love ending', `${(share * 100).toFixed(1)}%`);
  // Careful players should get there; luck alone usually should not.
  expect(share).toBeGreaterThan(0.01);
  expect(share).toBeLessThan(0.4);
});
