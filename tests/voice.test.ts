import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Say } from '../src/engine/types';
import { story } from '../src/story';
import { STARS } from '../src/story/greetings';
import { hasVoice, voiceId } from '../src/story/voice-id';

const spoken = new Map<string, string>();
const add = (who: string, text: string) => {
  const id = voiceId(who, text);
  expect(spoken.get(id) ?? text).toBe(text);
  spoken.set(id, text);
};
for (const s of story.scenes.flatMap((x) => x.steps)) if (s.kind === 'say' && hasVoice(s as Say)) add(s.who, s.text);
for (const [who, star] of Object.entries(STARS)) for (const text of [...Object.values(star.hello), star.slip]) add(who, text);

it('has a Japanese script for exactly the lines the game speaks', () => {
  const script = JSON.parse(readFileSync(new URL('../voice/script.json', import.meta.url), 'utf8')) as { id: string; ja: string }[];
  expect(script.map((l) => l.id).sort()).toEqual([...spoken.keys()].sort());
  for (const l of script) expect(l.ja).toMatch(/[ぁ-んァ-ヶ一-龯]/);
});

it('has a recording for exactly those lines', () => {
  expect(readdirSync(new URL('../public/voice/', import.meta.url)).sort()).toEqual([...spoken.keys()].map((id) => `${id}.mp3`).sort());
});
