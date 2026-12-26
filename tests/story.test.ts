import { expect, it } from 'vitest';
import { Runner } from '../src/engine/runner';
import { validateStory } from '../src/engine/validate';
import { story } from '../src/story';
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
  expect([...scenes].sort()).toEqual(story.scenes.map((s) => s.id).sort());
});

it('has sound for every scene and every piece of music the story asks for', () => {
  for (const step of story.scenes.flatMap((s) => s.steps)) {
    if (step.kind !== 'stage') continue;
    if (step.bg) expect(AMBIENCE).toHaveProperty(step.bg);
    if (step.music) expect(MUSIC).toHaveProperty(step.music);
  }
});
