import { sound } from '../audio';
import type { Heroine } from '../engine/types';
import { avatarFile, spriteFile } from '../story/art';
import { STARS, type Part } from '../story/greetings';
import { voiceId } from '../story/voice-id';
import { dial } from './dial';
import { dialogOpen } from './dialogs';
import { h, wait } from './dom';
import { PEOPLE } from './route-picker';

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
  let aloud = false;

  const cast = PEOPLE.map((p) => h('button', { type: 'button', ariaLabel: `ดู${p.name}`, title: p.name, onclick: () => { sound.play('enter'); void feature(p.id, true); } },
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
    h('small', { className: 'credit' }, 'ภาพและเสียงพากย์สร้างด้วย AI'), gate);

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

  /** She only speaks aloud when the player called her, not each time the page turns by itself. */
  async function feature(who: Heroine, called = false): Promise<void> {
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
    aloud = called;
    if (aloud) sound.speak(voiceId(who, line.textContent));
    cast.forEach((b, i) => { b.ariaPressed = String(PEOPLE[i]!.id === who); });
    if (opened) sound.scene(place);

    if (!await hold(SWEEP, mine)) return;
    page.classList.add('over');
    face.src = real.src;
    line.textContent = slip;
    if (aloud) sound.speak(voiceId(who, slip));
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
      const who = page.dataset.who as Heroine | undefined;
      if (!who) return;
      sound.scene(STARS[who].place);
      if (tapped) { aloud = true; sound.speak(voiceId(who, line.textContent!)); }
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
