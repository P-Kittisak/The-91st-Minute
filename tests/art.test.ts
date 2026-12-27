import { existsSync, readdirSync, statSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Face, Heroine, Outfit } from '../src/engine/types';
import { story } from '../src/story';
import { avatarFile, lidsFile, PICTURES, PLACES, SPRITES, spriteFile } from '../src/story/art';

const root = new URL('../public/art/', import.meta.url);

it('lists exactly the sprite files that exist', () => {
  const listed = Object.entries(SPRITES).flatMap(([who, outfits]) => Object.entries(outfits).flatMap(([o, faces]) => faces.map((f) => `${who}-${o}-${f}.webp`)));
  expect(listed.sort()).toEqual(readdirSync(new URL('sprites/', root)).sort());
});

it('has closed eyes for exactly the faces that blink', () => {
  const listed = (Object.keys(SPRITES) as Heroine[]).flatMap((who) => SPRITES[who].work!.map((f) => lidsFile(who, f))).filter((f) => f !== null);
  expect(listed.sort()).toEqual(readdirSync(new URL('lids/', root)).map((f) => `lids/${f}`).sort());
});

it('always finds a picture, even for faces that are not drawn yet', () => {
  const faces: Face[] = ['neutral', 'smile', 'shy', 'sad', 'surprised', 'annoyed', 'laugh', 'serious'];
  for (const who of ['rin', 'mina'] as Heroine[]) for (const o of ['work', 'date', 'festival'] as Outfit[]) for (const f of faces) {
    expect(existsSync(new URL(spriteFile(who, o, f), root))).toBe(true);
  }
});

it('has a chat picture for everyone', () => {
  for (const who of Object.keys(SPRITES) as Heroine[]) expect(existsSync(new URL(avatarFile(who), root))).toBe(true);
});

it('has the trailer behind the title menu, small enough for a phone', () => {
  expect(statSync(new URL('../trailer.mp4', root)).size).toBeLessThan(10_000_000);
});

it('has every background the story uses', () => {
  for (const s of story.scenes.flatMap((x) => x.steps)) if (s.kind === 'stage' && s.bg) {
    expect(existsSync(new URL(`bg/${s.bg}.webp`, root))).toBe(true);
    expect(PLACES[s.bg]).toBeTruthy();
  }
});

it('lists every full-screen picture the story shows, and each file exists', () => {
  const shown = new Set(story.scenes.flatMap((x) => x.steps).flatMap((s) => (s.kind === 'stage' && s.cg ? [s.cg] : [])));
  expect([...shown].sort()).toEqual(PICTURES.map((p) => p.id).sort());
  for (const p of PICTURES) {
    expect(existsSync(new URL(`cg/${p.id}.webp`, root))).toBe(true);
    expect(p.id).toBe(`${p.who}-${p.tone}`);
    expect(p.hint).not.toBe('');
  }
});
