import { applyEffects } from '../engine/state';
import { Runner, type Stop } from '../engine/runner';
import type { Choice, Heroine, Say } from '../engine/types';
import { story } from '../story';
import { jobs, type PlanCard } from '../story/plans';
import { sound } from '../audio';
import { h, wait } from './dom';
import { drawReceipt } from './receipt';
import { soundButton } from './sound-panel';

const NAMES: Record<Say['who'], string> = { rin: 'ริน', mina: 'มีนา', jane: 'เจน', you: 'คุณ', narrator: '', client: 'ลูกค้า' };
const GLANCE: Record<Heroine, string> = { rin: 'มองนาฬิกาอยู่เหรอคะ ...ปกติคนที่มองคือฉัน', mina: 'เฮ้ ฉันอยู่ทางนี้ ไม่ได้อยู่ในนาฬิกา' };
const art = (path: string) => `${import.meta.env.BASE_URL}art/${path}`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Game {
  private readonly bg = h('div', { className: 'bg' });
  private readonly sprite = h('img', { className: 'sprite', alt: '' });
  private readonly box = h('button', { className: 'box', type: 'button' });
  private readonly layer = h('div', { className: 'layer' });
  private readonly clock = h('button', { className: 'clock', type: 'button', ariaLabel: 'นาฬิกา' }, h('i'));
  private readonly whisper = h('p', { className: 'whisper', role: 'status' });
  private readonly root = h('main', { className: 'game' }, this.bg, this.sprite, this.clock, this.whisper, this.box, this.layer, soundButton());
  private readonly runner = new Runner(story);
  private onStage: Heroine | null = null;
  private glanced = '';
  private skipTyping: (() => void) | null = null;

  constructor(host: HTMLElement, private readonly onEnd: () => void) {
    host.replaceChildren(this.root);
    this.box.addEventListener('click', () => {
      if (this.skipTyping) return this.skipTyping();
      sound.play('next');
      this.advance();
    });
    this.root.addEventListener('pointermove', (e) => {
      const dx = e.clientX / innerWidth - 0.5;
      const dy = e.clientY / innerHeight - 0.5;
      this.root.style.setProperty('--px', dx.toFixed(3));
      this.root.style.setProperty('--py', dy.toFixed(3));
    });
    let stare = 0;
    this.clock.addEventListener('pointerenter', () => { stare = window.setTimeout(() => this.notice(), 1800); });
    this.clock.addEventListener('pointerleave', () => clearTimeout(stare));
    this.clock.addEventListener('click', () => this.notice());
    void this.show();
  }

  private advance(): void {
    this.runner.next();
    void this.show();
  }

  /** She notices when the player stares at the clock, once per scene. */
  private notice(): void {
    const scene = this.runner.state.scene;
    if (!this.onStage || this.glanced === scene) return;
    this.glanced = scene;
    this.runner.state = applyEffects(this.runner.state, { heart: -1, item: { label: 'แอบดูนาฬิกา', note: 'เธอเห็น' } });
    sound.play('noticed');
    this.whisper.textContent = GLANCE[this.onStage];
    this.whisper.classList.add('on');
    setTimeout(() => this.whisper.classList.remove('on'), 3600);
  }

  private async show(): Promise<void> {
    const step: Stop = this.runner.current();
    this.layer.replaceChildren();
    this.box.hidden = step.kind !== 'say';
    switch (step.kind) {
      case 'stage': {
        if (step.bg) {
          this.bg.style.backgroundImage = `url("${art(`bg/${step.bg}.webp`)}")`;
          sound.scene(step.bg);
          sound.play('door');
        }
        if (step.music) sound.music(step.music);
        if (step.show && step.show.who !== this.onStage) sound.play('enter');
        if (step.show !== undefined) {
          this.onStage = step.show?.who ?? null;
          this.sprite.classList.toggle('on', !!step.show);
          if (step.show) this.sprite.src = art(`sprites/${step.show.who}.webp`);
        }
        this.clock.hidden = !this.onStage;
        return this.advance();
      }
      case 'say': return this.say(step);
      case 'choice': return this.choice(step);
      case 'chat': return this.chat(step.with, step.messages);
      case 'plan': return this.plan(step.job);
      case 'receipt': {
        const s = this.runner.state;
        const open = this.runner.state.heart >= (step.trueIf.heartMin ?? 0) && (step.trueIf.has ?? []).every((f) => s.facts.includes(f));
        return this.receipt(step.title, NAMES[step.signed], open ? step.trueLine : step.line);
      }
      default:
        sound.stopAll();
        return this.onEnd();
    }
  }

  private async say(step: Say): Promise<void> {
    const text = h('p', { className: `text ${step.voice ?? ''}` });
    this.box.replaceChildren(...(NAMES[step.who] ? [h('strong', { className: `name ${step.who}` }, NAMES[step.who])] : []), text);
    this.box.dataset.voice = step.voice ?? '';
    // Thai marks must stay with their base letter, so split by grapheme.
    const letters = [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(step.text)].map((s) => h('span', {}, s.segment));
    text.setAttribute('aria-label', step.text);
    if (step.voice === 'true') { sound.play('slip'); sound.play('heart'); navigator.vibrate?.([35, 90, 35]); }
    let skipped = calm();
    this.skipTyping = () => { skipped = true; };
    for (const [i, el] of letters.entries()) {
      el.style.setProperty('--i', String(i));
      text.append(el);
      if (!skipped && i % 2 === 0 && el.textContent !== ' ') sound.play(step.voice === 'true' ? 'typeTrue' : 'type');
      if (!skipped) await wait(step.voice === 'true' ? 46 : 24);
    }
    this.skipTyping = null;
  }

  private choice(step: Choice): void {
    let done = false;
    const answer = (act: () => void) => { if (!done) { done = true; clearTimeout(timer); clearInterval(beat); act(); void this.show(); } };
    let timer = 0;
    let beat = 0;
    sound.play('options');
    const list = h('div', { className: 'choices' }, ...this.runner.options().map((o) =>
      h('button', { type: 'button', onclick: () => { sound.play('pick'); answer(() => this.runner.choose(o)); } }, o.text)));
    if (step.timer) {
      const bar = h('div', { className: 'silence' }, h('i'), h('span', {}, 'หรือไม่พูดอะไรเลย'));
      bar.style.setProperty('--t', `${step.timer.seconds}s`);
      list.append(bar);
      beat = window.setInterval(() => sound.play('countdown'), 1000);
      timer = window.setTimeout(() => { sound.play('silence'); answer(() => this.runner.staySilent()); }, step.timer.seconds * 1000);
    }
    this.layer.replaceChildren(list);
    list.querySelector('button')?.focus({ preventScroll: true });
  }

  private async chat(who: Heroine | 'jane', messages: { from: 'them' | 'you'; text: string; erased?: string }[]): Promise<void> {
    const log = h('div', { className: 'log', role: 'log' });
    const draft = h('p', { className: 'draft' });
    const next = h('button', { type: 'button', className: 'stamp', hidden: true, onclick: () => this.advance() }, 'วางมือถือ');
    this.layer.replaceChildren(h('section', { className: 'phone' }, h('header', {}, NAMES[who]), log, draft, next));
    const pace = calm() ? 0 : 1;
    sound.play('phone');
    for (const m of messages) {
      if (m.from === 'them') {
        if (m.erased) {
          for (let i = 1; i <= m.erased.length; i++) { draft.textContent = `${m.erased.slice(0, i)}|`; sound.play('key'); await wait(55 * pace); }
          await wait(650);
          for (let i = m.erased.length; i >= 0; i--) { draft.textContent = `${m.erased.slice(0, i)}|`; if (i % 2) sound.play('erase'); await wait(28 * pace); }
        } else draft.textContent = 'กำลังพิมพ์...';
        await wait(700 * pace);
        draft.textContent = '';
      } else await wait(500 * pace);
      sound.play(m.from === 'them' ? 'receive' : 'send');
      log.append(h('p', { className: m.from }, m.text));
      log.scrollTop = log.scrollHeight;
    }
    next.hidden = false;
    next.focus({ preventScroll: true });
  }

  private plan(id: string): void {
    const job = jobs[id];
    if (!job) throw new Error(`Unknown job: ${id}`);
    const picked: (PlanCard | null)[] = job.slots.map(() => null);
    const sum = h('p', { className: 'sum', role: 'status' });
    const go = h('button', { type: 'button', className: 'stamp', disabled: true, onclick: () => {
      sound.play('stamp');
      const cost = picked.reduce((n, c) => n + c!.cost, 0);
      for (const c of picked) this.runner.state = applyEffects(this.runner.state, c!.effects);
      this.runner.state = applyEffects(this.runner.state, { money: -cost, item: { label: picked.map((c) => c!.name).join(' · '), note: `${cost} บาท` } });
      this.advance();
    } }, 'ประทับตราแผน');
    const refresh = () => {
      const cost = picked.reduce((n, c) => n + (c?.cost ?? 0), 0);
      const min = picked.reduce((n, c) => n + (c?.minutes ?? 0), 0);
      const over = cost > job.budget || min > job.minutes;
      sum.textContent = `${cost}/${job.budget} บาท   ${min}/${job.minutes} นาที${over ? '   เกินแผน' : ''}`;
      sum.classList.toggle('over', over);
      go.disabled = over || picked.includes(null);
    };
    const slots = job.slots.map((slot, i) => {
      const cards = slot.cards.map((card) => h('button', { type: 'button', className: 'card', ariaPressed: 'false', onclick: () => {
        sound.play('card');
        picked[i] = card;
        cards.forEach((el, k) => { el.ariaPressed = String(slot.cards[k] === card); });
        refresh();
      } }, h('b', {}, card.name), h('span', {}, card.note), h('small', {}, `${card.cost} บาท · ${card.minutes} นาที`)));
      return h('fieldset', {}, h('legend', {}, slot.name), h('div', { className: 'cards' }, ...cards));
    });
    this.layer.replaceChildren(h('section', { className: 'plan' }, h('h2', {}, job.title), h('p', {}, job.brief), ...slots, h('footer', {}, sum, go)));
    refresh();
  }

  private receipt(title: string, signed: string, line: string): void {
    const canvas = drawReceipt({ title, signed, line, day: this.runner.scene.day ?? 1, items: this.runner.state.items });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `ใบเสร็จ ${title}: ${this.runner.state.items.map((i) => `${i.label} ${i.note}`).join(', ')} ${line}`);
    sound.play('print');
    const save = h('button', { type: 'button', onclick: () => {
      sound.play('shutter');
      h('a', { href: canvas.toDataURL('image/png'), download: `receipt-day${this.runner.scene.day ?? 1}.png` }).click();
    } }, 'เก็บเป็นรูป');
    const next = h('button', { type: 'button', className: 'stamp', onclick: () => { sound.play('stamp'); this.runner.closeReceipt(); void this.show(); } }, 'ปิดวัน');
    this.layer.replaceChildren(h('section', { className: 'slip' }, canvas, h('footer', {}, save, next)));
  }
}
