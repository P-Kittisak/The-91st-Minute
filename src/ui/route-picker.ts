import { sound } from '../audio';
import type { Heroine, Tone } from '../engine/types';
import { story } from '../story';
import { SPRITES, spriteFile } from '../story/art';
import { h } from './dom';

const art = (path: string) => `${import.meta.env.BASE_URL}art/${path}`;
const ALL_PEOPLE: { id: Heroine; name: string; line: string; soon: string }[] = [
  { id: 'rin', name: 'ริน', line: 'ช่างซ่อมนาฬิกาที่จบเดตตรงวินาที', soon: '' },
  { id: 'mina', name: 'มินะ', line: 'ครูสอนว่ายน้ำที่ไม่เคยลงน้ำ', soon: '' },
  { id: 'khwankhao', name: 'ซานาเอะ', line: 'นักวิจัยความเหงาที่ไม่เคยถูกถาม', soon: 'เธอจดทุกอย่าง ยกเว้นเรื่องตัวเอง' },
  { id: 'jane', name: 'อากาเนะ', line: 'เจ้าของกฎที่เขียนไว้ห้ามตัวเอง', soon: 'คนตั้งกฎ ย่อมมีเหตุผลที่ต้องตั้ง' },
  { id: 'nuan', name: 'ยูซึกิ', line: 'คนขับรถรางที่ไม่เคยลงป้ายสุดท้าย', soon: 'เธอจำได้ว่าทุกคนลงป้ายไหน' },
];
/** A partner opens once her pictures and at least one story are in the game. */
const isReady = (id: Heroine) => !!SPRITES[id].work && Object.keys(story.routes).some((r) => r.startsWith(`${id}-`));
export const PEOPLE = ALL_PEOPLE.filter((p) => isReady(p.id));
const SOON = ALL_PEOPLE.filter((p) => !isReady(p.id) && p.id !== 'nuan').map((p) => ({ ...p, line: p.soon }));
const FOLDERS: { id: Tone; name: string; genre: string; line: string }[] = [
  { id: 'pink', name: 'แฟ้มชมพู', genre: 'โรแมนติกคอมเมดี้', line: 'แผนเดตจะพังทุกข้อ และนั่นอาจเป็นข้อดี' },
  { id: 'blue', name: 'แฟ้มน้ำเงิน', genre: 'ดราม่า', line: 'เรื่องเก่าที่เธอไม่เคยเล่า' },
  { id: 'black', name: 'แฟ้มดำ', genre: 'ลึกลับ', line: 'มีลูกค้าคนหนึ่งรู้เรื่องของเธอมากเกินไป' },
];

export const anyRoute = () => Object.keys(story.routes).length > 0;

/** First the partner, then the folder that decides what kind of story it becomes. */
export function routePicker(done: (heroine: Heroine, tone: Tone) => void): HTMLElement {
  const host = h('section', { className: 'picker' });
  const people = () => {
    host.replaceChildren(h('h2', {}, 'เลือกคนที่จะทำงานด้วย'), h('div', { className: 'people' },
      ...PEOPLE.map((p) => h('button', { type: 'button', className: `person ${p.id}`, onclick: () => { sound.play('pick'); folders(p.id); } },
        h('img', { src: art(spriteFile(p.id, 'work', 'smile')), alt: '' }), h('b', {}, p.name), h('span', {}, p.line))),
      ...SOON.map((p) => h('div', { className: 'person soon' }, h('img', { src: art(`soon/${p.id}.webp`), alt: '' }), h('b', {}, p.name), h('span', {}, p.line), h('small', {}, 'Coming soon')))));
    host.querySelector('button')?.focus({ preventScroll: true });
  };
  const folders = (who: Heroine) => {
    host.replaceChildren(h('h2', {}, `เลือกแฟ้มงานของ${PEOPLE.find((p) => p.id === who)!.name}`), h('div', { className: 'folders' },
      ...FOLDERS.map((f) => {
        const ready = !!story.routes[`${who}-${f.id}`];
        return h('button', { type: 'button', className: `folder ${f.id}`, disabled: !ready, onclick: () => { sound.play('stamp'); done(who, f.id); } },
          h('b', {}, f.name), h('strong', {}, f.genre), h('span', {}, ready ? f.line : 'ยังไม่เปิดแฟ้ม'));
      })), h('button', { type: 'button', className: 'plain', onclick: people }, 'เลือกคนใหม่'));
    host.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true });
  };
  people();
  return host;
}
