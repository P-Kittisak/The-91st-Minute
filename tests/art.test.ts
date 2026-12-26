import { existsSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Face, Heroine, Outfit } from '../src/engine/types';
import { story } from '../src/story';
import { SPRITES, spriteFile } from '../src/story/art';

const root = new URL('../public/art/', import.meta.url);

it('lists exactly the sprite files that exist', () => {
  const listed = Object.entries(SPRITES).flatMap(([who, outfits]) => Object.entries(outfits).flatMap(([o, faces]) => faces.map((f) => `${who}-${o}-${f}.webp`)));
  expect(listed.sort()).toEqual(readdirSync(new URL('sprites/', root)).sort());
});

it('always finds a picture, even for faces that are not drawn yet', () => {
  const faces: Face[] = ['neutral', 'smile', 'shy', 'sad', 'surprised', 'annoyed', 'laugh', 'serious'];
  for (const who of ['rin', 'mina'] as Heroine[]) for (const o of ['work', 'date', 'festival'] as Outfit[]) for (const f of faces) {
    expect(existsSync(new URL(spriteFile(who, o, f), root))).toBe(true);
  }
});

it('has every background the story uses', () => {
  for (const s of story.scenes.flatMap((x) => x.steps)) if (s.kind === 'stage' && s.bg) expect(existsSync(new URL(`bg/${s.bg}.webp`, root))).toBe(true);
});
