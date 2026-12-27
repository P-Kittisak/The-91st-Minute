import { sound } from '../audio';
import type { Heroine } from '../engine/types';
import { avatarFile, spriteFile } from '../story/art';
import { dial } from './dial';
import { dialogOpen } from './dialogs';
import { h, wait } from './dom';
import { PEOPLE } from './route-picker';

type Part = 'morning' | 'day' | 'evening' | 'night';
interface Star { place: string; hello: Record<Part, string>; slip: string }

/** What each of them says at the player's own time of day, then the line that slips out in minute 91. */
const STARS: Record<Heroine, Star> = {
  rin: { place: 'clockshop', slip: 'ครบเวลาแล้วค่ะ ...แต่เข็มเรือนนี้เดินช้า นั่งต่อได้นะคะ', hello: {
    morning: 'อรุณสวัสดิ์ค่ะ มาก่อนเวลาสองนาที ฉันจดไว้แล้ว', day: 'สวัสดีค่ะ วันนี้นาฬิกาในร้านเดินตรงทุกเรือน',
    evening: 'เย็นแล้วนะคะ ร้านยังเปิดอยู่ค่ะ', night: 'ดึกแล้วนะคะ นาฬิกาควรได้พัก คุณก็ด้วย' } },
  mina: { place: 'beach', slip: 'เฮ้ อย่าเพิ่งกลับสิ ฉันยังไม่ได้เล่ามุกที่คิดไว้เลย', hello: {
    morning: 'ตื่นแล้วเหรอ! ยืดแขนก่อนนะ หนึ่ง สอง', day: 'ทาครีมกันแดดหรือยัง ถามในฐานะครูเลยนะ',
    evening: 'แดดกำลังดีเลย ไปเดินเล่นกันไหม', night: 'ยังไม่นอนอีกเหรอ พรุ่งนี้ฉันสอนเช้านะ' } },
  khwankhao: { place: 'cafe', slip: 'ข้อนี้ไม่อยู่ในแบบสอบถามค่ะ ...ฉันแค่อยากรู้เอง', hello: {
    morning: 'อรุณสวัสดิ์ค่ะ ขอถามหนึ่งข้อ เมื่อคืนฝันว่าอะไรคะ', day: 'นั่งตรงนี้ได้ค่ะ โต๊ะนี้เห็นคนเยอะที่สุด',
    evening: 'คนเริ่มกลับบ้านกันแล้วค่ะ คุณล่ะคะ', night: 'คนที่ยังตื่นตอนนี้ มีเรื่องให้คิดเสมอค่ะ' } },
  jane: { place: 'pier', slip: 'นาทีนี้ไม่คิดเงิน ห้ามเอาไปบอกใคร', hello: {
    morning: 'มาเช้าดี แต่ไม่มีโบนัสให้นะ', day: 'พักเที่ยงได้หนึ่งชั่วโมง ฉันจับเวลาอยู่',
    evening: 'เลิกงานแล้ว ยืนดูทะเลฟรีได้สิบนาที', night: 'ทำงานดึกไม่มีค่าล่วงเวลา กลับไปนอน' } },
  nuan: { place: 'tramnight', slip: 'เลยป้ายของคุณมาแล้ว ...ฉันเห็นนะ แต่ไม่ได้เรียก', hello: {
    morning: 'เที่ยวเช้าไม่ใช่กะของฉัน แต่วันนี้แวะมา', day: 'ที่นั่งแถวสามยังว่าง ฉันเก็บไว้ให้',
    evening: 'ไฟในรถเพิ่งเปิด ขึ้นมาก่อนสิ', night: 'เที่ยวสุดท้ายแล้ว ไม่ต้องรีบ ฉันรอได้' } },
};
const art = (path: string) => `${import.meta.env.BASE_URL}art/${path}`;
const partOf = (hour: number): Part => (hour >= 5 && hour < 11 ? 'morning' : hour >= 11 && hour < 17 ? 'day' : hour >= 17 && hour < 21 ? 'evening' : 'night');
/** How long the hand takes over the ninety paid marks, matching .dial .hand in the stylesheet. */
const SWEEP = 8000;
const SLIP = 6500;

export interface MenuItem { label: string; act: () => void }

/** Sound needs a tap first, so the first visit opens on a tap-to-start screen. */
let opened = false;

/** The front page: one heroine at a time, posing for ninety marks and dropping the act on the next. */
export function titleScreen(host: HTMLElement, note: string, items: MenuItem[], first: Heroine): void {
  const places = h('div', { className: 'places' });
  const face = h('img', { alt: '' });
  const lids = h('img', { className: 'lids', alt: '' });
  const star = h('div', { className: 'star' }, face, lids);
  const name = h('b');
  const job = h('small');
  const line = h('p');
  let clock = dial();
  let turn = 0;

  const cast = PEOPLE.map((p) => h('button', { type: 'button', ariaLabel: `ดู${p.name}`, title: p.name, onclick: () => { sound.play('enter'); void feature(p.id); } },
    h('img', { src: art(avatarFile(p.id)), alt: '' })));
  const buttons = items.map((item, i) => h('button', { type: 'button', className: i ? '' : 'main', onclick: item.act, onpointerenter: (e) => { if (e.pointerType === 'mouse') sound.play('type'); } }, item.label));
  const gate = h('button', { type: 'button', className: 'gate', onclick: (e) => { open(true); if (!e.detail) buttons[0]!.focus({ preventScroll: true }); } }, h('span', {}, 'แตะเพื่อเริ่ม'), h('small', {}, 'เกมนี้มีเพลงและเสียงประกอบ'));
  const front = h('div', { className: 'front' },
    h('h1', {}, h('span', {}, 'นาทีที่'), ' ', h('span', {}, 'เก้าสิบเอ็ด')), h('p', { className: 'note' }, note), h('nav', { ariaLabel: 'เมนูหลัก' }, ...buttons));
  const page = h('main', { className: 'title' }, places, clock, star,
    h('div', { className: 'motes', ariaHidden: 'true' }, ...Array.from({ length: 16 }, (_, i) => {
      const mote = h('i');
      mote.style.cssText = `left:${(i * 37) % 100}%;--size:${3 + (i % 4) * 2}px;animation-duration:${11 + (i % 5) * 3}s;animation-delay:-${i * 2.3}s`;
      return mote;
    })),
    h('div', { className: 'shade' }), front,
    h('aside', {}, h('div', { className: 'says' }, h('header', {}, name, job), line), h('div', { className: 'cast' }, ...cast)),
    h('small', { className: 'credit' }, 'ภาพในเกมสร้างด้วย AI'), gate);

  const current = (mine: number) => mine === turn && page.isConnected;
  /** Waits without counting time spent in a menu or another tab. */
  const hold = async (ms: number, mine: number): Promise<boolean> => {
    for (let left = ms; left > 0; left -= 100) {
      await wait(100);
      if (!current(mine)) return false;
      if (dialogOpen() || document.hidden) left += 100;
    }
    return true;
  };

  async function feature(who: Heroine): Promise<void> {
    const mine = ++turn;
    const { place, hello, slip } = STARS[who];
    const person = PEOPLE.find((p) => p.id === who)!;
    const pose = art(spriteFile(who, 'date', 'smile'));
    const real = new Image();
    real.src = art(spriteFile(who, 'date', 'shy'));
    // Both pictures are ready before anything changes, so nobody stands in the wrong scene.
    await Promise.allSettled([pose, art(`bg/${place}.webp`)].map((src) => { const i = new Image(); i.src = src; return i.decode(); }));
    if (!current(mine)) return;

    const scene = h('div');
    scene.style.backgroundImage = `url("${art(`bg/${place}.webp`)}")`;
    places.append(scene);
    setTimeout(() => { while (places.children.length > 1 && places.firstChild !== scene) places.firstChild!.remove(); }, 1300);
    face.src = pose;
    lids.src = art(`lids-${who}.webp`);
    star.getAnimations().forEach((a) => { a.cancel(); a.play(); });
    const fresh = dial();
    clock.replaceWith(fresh);
    clock = fresh;
    page.dataset.who = who;
    page.classList.remove('over');
    name.textContent = person.name;
    job.textContent = person.line;
    line.textContent = hello[partOf(new Date().getHours())];
    cast.forEach((b, i) => { b.ariaPressed = String(PEOPLE[i]!.id === who); });
    if (opened) sound.scene(place);

    if (!await hold(SWEEP, mine)) return;
    page.classList.add('over');
    face.src = real.src;
    line.textContent = slip;
    if (!await hold(SLIP, mine) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    void feature(PEOPLE[(PEOPLE.indexOf(person) + 1) % PEOPLE.length]!.id);
  }

  function open(tapped: boolean): void {
    opened = true;
    page.classList.remove('gated');
    gate.remove();
    void sound.unlock().then(() => {
      if (!page.isConnected) return;
      if (tapped) sound.play('stamp');
      sound.music('title');
      if (page.dataset.who) sound.scene(STARS[page.dataset.who as Heroine].place);
    });
  }

  page.addEventListener('pointermove', (e) => {
    page.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
    page.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
  });
  host.replaceChildren(page);
  const blink = () => setTimeout(() => {
    if (!page.isConnected) return;
    star.classList.add('blink');
    setTimeout(() => star.classList.remove('blink'), 120);
    blink();
  }, 2400 + Math.random() * 3200);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) blink();
  if (opened) open(false); else { page.classList.add('gated'); gate.focus({ preventScroll: true }); }
  void feature(first);
}
