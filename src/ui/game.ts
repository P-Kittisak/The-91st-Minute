import { sound } from '../audio';
import { Runner } from '../engine/runner';
import { loadSet, readFork, storeSet, writeFork, writeSave, type Look, type Save } from '../engine/saves';
import { changeSettings, settings } from '../engine/settings';
import { applyEffects, meets } from '../engine/state';
import type { Chat, Choice, Heroine, Option, Outfit, Receipt, Say, Stage } from '../engine/types';
import { story } from '../story';
import { avatarFile, PICTURES, SPRITES, spriteFile } from '../story/art';
import { jobs, type PlanCard } from '../story/plans';
import { hasVoice, voiceId } from '../story/voice-id';
import { applyLook, confirmDialog, dialogOpen, endingsDialog, logDialog, NAMES, openDialog, settingsDialog, slotsDialog, type LogLine } from './dialogs';
import { h, wait } from './dom';
import { drawReceipt } from './receipt';
import { anyRoute, routePicker } from './route-picker';

const GLANCE: Record<Heroine, string> = { rin: 'มองนาฬิกาอยู่เหรอคะ ...ปกติคนที่มองคือฉัน', mina: 'เฮ้ ฉันอยู่ทางนี้ ไม่ได้อยู่ในนาฬิกา',
  khwankhao: 'คุณดูนาฬิกาครั้งที่สองแล้วค่ะ ...ฉันจดไว้', jane: 'เวลาเป็นเงินเป็นทอง แต่มองฉันไม่คิดเงิน', nuan: 'ไม่ต้องรีบ เที่ยวสุดท้ายรอคนเสมอ' };
const art = (path: string) => `${import.meta.env.BASE_URL}art/${path}`;
const ICONS = {
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20 20 4"/>',
  frame: '<path d="M3 8V4h5M16 4h5v4M21 16v4h-5M8 20H3v-4"/>',
};
/** Keys that belong to taking a screenshot must not bring the menus back. */
const CAPTURE_KEYS = /^(Shift|Control|Alt|Meta|PrintScreen|F\d+)$/;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Game {
  private readonly bg = h('div', { className: 'bg' });
  private readonly sprite = h('img', { alt: '' });
  private readonly lids = h('img', { className: 'lids', alt: '' });
  private readonly actor = h('div', { className: 'sprite' }, this.sprite, this.lids);
  private readonly cg = h('div', { className: 'cg', role: 'img' });
  private readonly box = h('button', { className: 'box', type: 'button' });
  private readonly layer = h('div', { className: 'layer' });
  private readonly clock = h('button', { className: 'clock', type: 'button', ariaLabel: 'มองนาฬิกา' }, h('i'));
  private readonly toast = h('p', { className: 'toast', role: 'status' });
  private readonly autoButton = this.tool('อัตโนมัติ', 'A', () => this.setAuto(!this.auto));
  private readonly skipButton = this.tool('ข้าม', 'S', () => this.setSkip(!this.skip));
  private readonly tools = h('nav', { className: 'tools', ariaLabel: 'เครื่องมือ' },
    this.tool('เมนู', 'Esc', () => this.menu()), this.tool('ประวัติ', 'L', () => logDialog(this.log)), this.autoButton, this.skipButton,
    this.iconTool('ซ่อนเมนู', 'U', 'eyeOff', 'tuck', () => this.setClean(true)), this.iconTool('ซ่อนทั้งหมด', 'H', 'frame', 'all', () => this.bare()),
    this.iconTool('แสดงเมนู', 'U', 'eye', 'untuck', () => this.setClean(false)));
  private readonly root = h('main', { className: 'game' }, this.bg, this.actor, this.cg, this.clock, this.toast, this.box, this.layer, this.tools);
  private readonly runner: Runner;
  private readonly seen = loadSet('seen');
  private readonly log: LogLine[] = [];
  private readonly listeners = new AbortController();
  private static hinted = false;
  private look: Look = {};
  private auto = false;
  private skip = false;
  private glanced = '';
  private lastLine = '';
  private spoken: string | undefined;
  private toastTimer = 0;
  /** Changes whenever the screen moves on, so older waits know to stop. */
  private turn = 0;
  private finishTyping: (() => void) | null = null;
  private readonly fetched = new Map<string, HTMLImageElement>();

  constructor(host: HTMLElement, private readonly onExit: (finished: boolean) => void, save?: Save) {
    host.replaceChildren(this.root);
    this.runner = new Runner(story, save && structuredClone(save.state));
    if (save) { this.lastLine = save.line; this.stage(save.look, true); }
    const signal = this.listeners.signal;
    this.box.addEventListener('click', () => this.press());
    this.root.addEventListener('pointermove', (e) => {
      this.root.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
      this.root.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
    });
    let stare = 0;
    this.clock.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') stare = window.setTimeout(() => this.notice(), 1800); });
    this.clock.addEventListener('pointerleave', () => clearTimeout(stare));
    this.clock.addEventListener('click', () => this.notice());
    this.root.addEventListener('click', (e) => { if (this.root.classList.contains('bare')) { e.stopPropagation(); this.root.classList.remove('bare'); } }, { capture: true });
    document.addEventListener('keydown', (e) => this.key(e), { signal });
    if (!calm()) this.blink();
    void this.show();
  }

  /** Blinks at uneven intervals, now and then twice in a row, like people do. */
  private blink(): void {
    const close = () => { this.actor.classList.add('blink'); setTimeout(() => this.actor.classList.remove('blink'), 120); };
    const timer = window.setTimeout(() => {
      close();
      if (Math.random() < 0.2) setTimeout(close, 260);
      this.blink();
    }, 2200 + Math.random() * 3800);
    this.listeners.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  }

  private tool(label: string, key: string, act: () => void): HTMLButtonElement {
    return h('button', { type: 'button', title: `${label} (${key})`, onclick: act }, label);
  }

  private iconTool(label: string, key: string, icon: keyof typeof ICONS, className: string, act: () => void): HTMLButtonElement {
    const picture = h('i', { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg>` });
    return h('button', { type: 'button', className, title: `${label} (${key})`, ariaLabel: label, onclick: act }, picture, h('span', {}, label));
  }

  /** Tucks the toolbar and clock away while the story carries on. */
  private setClean(on: boolean): void {
    changeSettings({ clean: on });
    applyLook();
    sound.play('card');
  }

  /** Hides everything but the picture until the next tap or key, for screenshots. */
  private bare(): void {
    this.setSkip(false);
    this.toast.classList.remove('on');
    this.root.classList.add('bare');
    if (!Game.hinted) this.say_('แตะตรงไหนก็ได้เพื่อเรียกกลับ', 1500);
    Game.hinted = true;
  }

  private paused(): boolean {
    return dialogOpen() || document.hidden || this.root.classList.contains('bare');
  }

  private key(e: KeyboardEvent): void {
    if (dialogOpen() || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (this.root.classList.contains('bare')) { if (CAPTURE_KEYS.test(e.key)) return; e.preventDefault(); this.root.classList.remove('bare'); return; }
    // e.code keeps the shortcuts working on a Thai keyboard layout.
    if (e.code === 'Escape') { e.preventDefault(); this.menu(); }
    else if (e.code === 'KeyL') logDialog(this.log);
    else if (e.code === 'KeyA') this.setAuto(!this.auto);
    else if (e.code === 'KeyS') this.setSkip(!this.skip);
    else if (e.code === 'KeyV' && this.spoken) sound.speak(this.spoken);
    else if (e.code === 'KeyH') this.bare();
    else if (e.code === 'KeyU') this.setClean(!settings.clean);
    else if ((e.code === 'Space' || e.code === 'Enter') && !this.box.hidden && !(document.activeElement instanceof HTMLButtonElement && document.activeElement !== this.box)) {
      e.preventDefault();
      this.press();
    } else if (/^Digit[1-9]$/.test(e.code)) {
      this.layer.querySelectorAll<HTMLButtonElement>('.choices button')[Number(e.code.slice(5)) - 1]?.click();
    }
  }

  private press(): void {
    if (this.auto) this.setAuto(false);
    if (this.skip) this.setSkip(false);
    if (this.finishTyping) return this.finishTyping();
    sound.play('next');
    this.advance();
  }

  private setAuto(on: boolean): void {
    this.auto = on;
    this.autoButton.ariaPressed = String(on);
    if (on) { this.setSkip(false); if (!this.box.hidden && !this.finishTyping) void this.autoNext(this.turn, this.lastLine.length); }
  }

  private setSkip(on: boolean): void {
    if (on && !this.box.hidden && !this.wasSeen) { this.say_('ข้ามได้เฉพาะบทที่เคยอ่านแล้ว'); on = false; }
    this.skip = on;
    this.skipButton.ariaPressed = String(on);
    if (on) { this.setAuto(false); if (!this.box.hidden) { this.finishTyping?.(); this.advance(); } }
  }

  private wasSeen = false;

  private say_(text: string, ms = 3600): void {
    this.toast.textContent = text;
    this.toast.classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('on'), ms);
  }

  private menu(): void {
    openDialog('พักเดต', (close) => {
      const item = (label: string, act: () => void) => h('button', { type: 'button', className: 'plain', onclick: () => { close(); act(); } }, label);
      return [h('div', { className: 'menu' },
        item('เล่นต่อ', () => {}),
        item('บันทึก', () => this.save()),
        item('โหลด', () => slotsDialog('load', (_slot, save) => { if (save) this.leave(() => new Game(this.root.parentElement!, this.onExit, save)); })),
        item('ตั้งค่า', settingsDialog),
        item(settings.clean ? 'แสดงเมนู' : 'ซ่อนเมนูระหว่างเล่น', () => this.setClean(!settings.clean)),
        item('ซ่อนทั้งหมดเพื่อแคปหน้าจอ', () => this.bare()),
        item('กลับหน้าแรก', () => this.leave(() => this.onExit(false)))),
      h('p', { className: 'keys' }, 'Space ไปต่อ · 1-9 เลือกคำตอบ · A อัตโนมัติ · S ข้าม · L ประวัติ · V ฟังซ้ำ · U ซ่อนเมนู · H ซ่อนทั้งหมด')];
    }, 'small');
  }

  private snapshot(): Save {
    const day = this.runner.scene.day;
    return { version: 1, savedAt: Date.now(), title: [day && `วันที่ ${day}`, this.runner.scene.title].filter(Boolean).join(' · '), line: this.lastLine.slice(0, 60), look: this.look, state: this.runner.state };
  }

  private save(): void {
    slotsDialog('save', (slot, existing) => {
      const write = () => {
        const ok = writeSave(slot, this.snapshot());
        if (ok) sound.play('stamp');
        this.say_(ok ? `บันทึกลงช่อง ${slot} แล้ว` : 'เบราว์เซอร์ไม่ยอมให้บันทึก ลองออกจากโหมดส่วนตัว');
      };
      if (existing) confirmDialog(`ช่อง ${slot} มีข้อมูลอยู่`, `${existing.title} จะถูกเขียนทับ`, 'เขียนทับ', write); else write();
    });
  }

  private leave(then: () => void): void {
    this.turn++;
    this.listeners.abort();
    clearTimeout(this.toastTimer);
    sound.stopAll();
    then();
  }

  /** Loads the next few spoken lines early, so she never answers late. */
  private prepareVoices(): void {
    const next = this.runner.scene.steps.slice(this.runner.state.step + 1).filter((s): s is Say => s.kind === 'say' && hasVoice(s)).slice(0, 4);
    sound.prepare(next.map((s) => voiceId(s.who, s.text)));
  }

  private advance(): void {
    this.runner.next();
    void this.show();
  }

  /** She notices when the player looks at the clock, once per scene. */
  private notice(): void {
    const scene = this.runner.state.scene;
    if (!this.look.show || this.glanced === scene) return;
    this.glanced = scene;
    this.runner.state = applyEffects(this.runner.state, { heart: -1, item: { label: 'แอบดูนาฬิกา', note: 'เธอเห็น' } });
    sound.play('noticed');
    this.say_(GLANCE[this.look.show.who]);
  }

  private preload(who: Heroine, outfit: Outfit): void {
    for (const face of SPRITES[who][outfit] ?? []) {
      const src = art(spriteFile(who, outfit, face));
      if (this.fetched.has(src)) continue;
      const img = new Image();
      img.src = src;
      this.fetched.set(src, img);
    }
  }

  private stage(step: Look, quiet = false): void {
    if (step.bg) {
      this.bg.style.backgroundImage = `url("${art(`bg/${step.bg}.webp`)}")`;
      sound.scene(step.bg);
      if (!quiet) sound.play('door');
    }
    if (step.music) sound.music(step.music);
    if (step.show !== undefined) {
      if (step.show && step.show.who !== this.look.show?.who && !quiet) sound.play('enter');
      this.actor.classList.toggle('on', !!step.show);
      if (step.show) this.preload(step.show.who, step.show.outfit);
      if (step.show) { this.sprite.src = art(spriteFile(step.show.who, step.show.outfit, step.show.face)); this.sprite.alt = NAMES[step.show.who]; this.lids.src = art(`lids-${step.show.who}.webp`); }
    }
    if (step.cg !== undefined) {
      this.cg.classList.toggle('on', !!step.cg);
      if (step.cg) {
        this.cg.style.backgroundImage = `url("${art(`cg/${step.cg}.webp`)}")`;
        this.cg.ariaLabel = PICTURES.find((p) => p.id === step.cg)?.title ?? '';
        const found = loadSet('pictures');
        found.add(step.cg);
        storeSet('pictures', found);
        if (!quiet) sound.play('shutter');
      }
    }
    const { bg, show, music, cg } = step as Stage;
    this.look = { ...this.look, ...(bg && { bg }), ...(music && { music }), ...(show !== undefined && { show }), ...(cg !== undefined && { cg }) };
    this.clock.hidden = !this.look.show || !!this.look.cg;
  }

  private async show(): Promise<void> {
    const turn = ++this.turn;
    const step = this.runner.current();
    this.layer.replaceChildren();
    this.box.hidden = step.kind !== 'say';
    if (step.kind !== 'stage' && step.kind !== 'say') { this.setSkip(false); this.spoken = undefined; if (!settings.hold) sound.hush(); }
    if (step.kind !== 'stage') writeSave('auto', this.snapshot());
    switch (step.kind) {
      case 'stage': this.stage(step); return this.advance();
      case 'say': return this.speak(step, turn);
      case 'choice': return this.choice(step, turn);
      case 'chat': return this.chat(step, turn);
      case 'plan': return this.plan(step.job);
      case 'receipt': return this.receipt(step);
      case 'pickRoute':
        if (!anyRoute()) return this.leave(() => this.onExit(true));
        writeFork(this.snapshot());
        this.layer.replaceChildren(routePicker((who, tone) => { this.runner.startRoute(who, tone); void this.show(); }));
        return;
      default: return this.ending(step.id);
    }
  }

  private async speak(step: Say, turn: number): Promise<void> {
    const text = h('p', { className: `text ${step.voice ?? ''}` });
    text.setAttribute('aria-label', step.text);
    this.box.replaceChildren(...(NAMES[step.who] ? [h('strong', { className: `name ${step.who}` }, NAMES[step.who])] : []), text);
    const on = this.look.show;
    if (step.face && on && on.who === step.who) this.stage({ show: { ...on, face: step.face } }, true);
    this.lastLine = step.text;
    const id = hasVoice(step) ? voiceId(step.who, step.text) : undefined;
    if (id && !this.skip) sound.speak(id); else if (!settings.hold || this.skip) sound.hush();
    this.spoken = id;
    this.prepareVoices();
    this.log.push({ who: step.who, text: step.text, voice: step.voice, id });
    if (this.log.length > 300) this.log.shift();
    const place = `${this.runner.state.scene}#${this.runner.state.step}`;
    this.wasSeen = this.seen.has(place);
    this.seen.add(place);
    storeSet('seen', this.seen);
    if (this.skip && !this.wasSeen) this.setSkip(false);
    if (!dialogOpen()) this.box.focus({ preventScroll: true });
    if (step.voice === 'true' && !this.skip) {
      sound.play('slip');
      sound.play('heart');
      if (settings.vibrate) navigator.vibrate?.([35, 90, 35]);
    }
    let instant = calm() || this.skip || settings.textSpeed === 0;
    this.finishTyping = () => { instant = true; };
    // Thai marks must stay with their base letter, so split by grapheme.
    let i = 0;
    for (const { segment } of new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(step.text)) {
      const span = h('span', {}, segment);
      span.style.setProperty('--i', String(i));
      text.append(span);
      if (!instant) {
        if (i % 2 === 0 && segment !== ' ' && !(id && settings.voice > 0)) sound.play(step.voice === 'true' ? 'typeTrue' : 'type');
        await wait(settings.textSpeed * (step.voice === 'true' ? 1.8 : 1));
        if (turn !== this.turn) return;
      }
      i++;
    }
    this.finishTyping = null;
    this.box.classList.add('done');
    if (this.skip) { await wait(45); if (turn === this.turn && this.skip) this.advance(); }
    else if (this.auto) void this.autoNext(turn, step.text.length);
  }

  private async autoNext(turn: number, length: number): Promise<void> {
    let left = settings.autoDelay * 1000 + length * 34;
    while (left > 0 || sound.speaking) {
      await wait(100);
      if (turn !== this.turn || !this.auto) return;
      if (!this.paused()) left -= 100;
    }
    this.advance();
  }

  private choice(step: Choice, turn: number): void {
    const answer = (o: Omit<Option, 'text'>, text: string, quiet: boolean) => {
      if (turn !== this.turn) return;
      sound.play(quiet ? 'silence' : 'pick');
      this.log.push({ who: 'you', text });
      this.runner.choose(o);
      void this.show();
    };
    sound.play('options');
    const list = h('div', { className: 'choices' }, ...this.runner.options().map((o) =>
      h('button', { type: 'button', onclick: () => answer(o, o.text, false) }, o.text)));
    this.layer.replaceChildren(list);
    if (!dialogOpen()) list.querySelector('button')?.focus({ preventScroll: true });
    if (!step.timer) return;
    const silence = step.timer.silence;
    const stay = () => answer(silence, '(เงียบ)', true);
    if (settings.timer === 'off') {
      list.append(h('button', { type: 'button', className: 'quiet', onclick: stay }, '(ไม่พูดอะไรเลย)'));
      return;
    }
    const bar = h('div', { className: 'silence' }, h('i'), h('span', {}, 'หรือไม่พูดอะไรเลย'));
    list.append(bar);
    void this.countdown(turn, bar, step.timer.seconds * (settings.timer === 'long' ? 2 : 1) * 1000, stay);
  }

  /** The clock stops while a menu is open, the screen is cleared or the tab is hidden. */
  private async countdown(turn: number, bar: HTMLElement, total: number, done: () => void): Promise<void> {
    let left = total;
    let last = performance.now();
    while (left > 0) {
      await wait(50);
      if (turn !== this.turn) return;
      const now = performance.now();
      if (!this.paused()) {
        const before = Math.ceil(left / 1000);
        left -= Math.min(now - last, 250);
        if (left > 0 && Math.ceil(left / 1000) < before) sound.play('countdown');
      }
      last = now;
      bar.style.setProperty('--left', String(Math.max(0, left / total)));
    }
    done();
  }

  private async chat(step: Chat, turn: number): Promise<void> {
    const log = h('div', { className: 'log', role: 'log' });
    const draft = h('p', { className: 'draft', ariaHidden: 'true' });
    const next = h('button', { type: 'button', className: 'stamp', hidden: true, onclick: () => this.advance() }, 'วางมือถือ');
    let fast = calm();
    const face = () => h('img', { src: art(avatarFile(step.with)), alt: '' });
    const phone = h('section', { className: 'phone', ariaLabel: `แชตกับ${NAMES[step.with]}`, onclick: () => { fast = true; } }, h('header', {}, face(), h('b', {}, NAMES[step.with])), log, draft, next);
    this.layer.replaceChildren(phone);
    sound.play('phone');
    const pause = async (ms: number) => { if (!fast) await wait(ms); return turn === this.turn; };
    let last = '';
    for (const m of step.messages) {
      if (m.from === 'them' && m.erased) {
        const n = m.erased.length;
        for (let i = 1; i <= n; i++) { draft.textContent = `${m.erased.slice(0, i)}|`; if (!fast) sound.play('key'); if (!await pause(55)) return; }
        if (!await pause(650)) return;
        for (let i = n; i >= 0; i--) { draft.textContent = `${m.erased.slice(0, i)}|`; if (!fast && i % 2) sound.play('erase'); if (!await pause(28)) return; }
      } else if (m.from === 'them') draft.textContent = 'กำลังพิมพ์...';
      if (!await pause(650)) return;
      draft.textContent = '';
      sound.play(m.from === 'them' ? 'receive' : 'send');
      log.append(h('div', { className: `line ${m.from}` }, m.from === 'them' && last !== 'them' && face(), h('p', {}, m.text)));
      last = m.from;
      log.scrollTop = log.scrollHeight;
      this.log.push({ who: m.from === 'them' ? step.with : 'you', text: m.text });
    }
    next.hidden = false;
    if (!dialogOpen()) next.focus({ preventScroll: true });
  }

  private plan(id: string): void {
    const job = jobs[id];
    if (!job) throw new Error(`Unknown job: ${id}`);
    const picked: (PlanCard | null)[] = job.slots.map(() => null);
    const total = (key: 'cost' | 'minutes') => picked.reduce((n, c) => n + (c?.[key] ?? 0), 0);
    const sum = h('p', { className: 'sum', role: 'status' });
    const go = h('button', { type: 'button', className: 'stamp', onclick: () => {
      sound.play('stamp');
      const cost = total('cost');
      for (const c of picked) this.runner.state = applyEffects(this.runner.state, c!.effects);
      this.runner.state = applyEffects(this.runner.state, { money: -cost, item: { label: picked.map((c) => c!.name).join(' · '), note: `${cost} บาท` } });
      this.advance();
    } }, 'ประทับตราแผน');
    const refresh = () => {
      const over = total('cost') > job.budget || total('minutes') > job.minutes;
      const missing = picked.filter((c) => !c).length;
      sum.replaceChildren(h('b', {}, `${total('cost')} / ${job.budget} บาท`), h('b', {}, `${total('minutes')} / ${job.minutes} นาที`),
        h('span', {}, over ? 'เกินแผน ลองเปลี่ยนการ์ด' : missing ? `เลือกอีก ${missing} อย่าง` : 'พร้อมออกเดต'));
      sum.classList.toggle('over', over);
      go.disabled = over || missing > 0;
    };
    const slots = job.slots.map((slot, i) => {
      const cards = slot.cards.map((card) => h('button', { type: 'button', className: 'card', ariaPressed: 'false', onclick: () => {
        sound.play('card');
        picked[i] = card;
        cards.forEach((el, k) => { el.ariaPressed = String(slot.cards[k] === card); });
        refresh();
      } }, h('b', {}, card.name), h('span', {}, card.note), h('small', {}, `${card.cost ? `${card.cost} บาท` : 'ฟรี'} · ${card.minutes} นาที`)));
      return h('fieldset', {}, h('legend', {}, slot.name), h('div', { className: 'cards' }, ...cards));
    });
    this.layer.replaceChildren(h('section', { className: 'plan' }, h('div', { className: 'scroll' }, h('h2', {}, job.title), h('p', {}, job.brief), ...slots), h('footer', {}, sum, go)));
    refresh();
  }

  private ending(id: string): void {
    const end = story.endings.find((e) => e.id === id);
    if (!end) throw new Error(`Unknown ending: ${id}`);
    const found = loadSet('endings');
    const isNew = !found.has(id);
    found.add(id);
    storeSet('endings', found);
    this.stage({ show: null }, true);
    sound.play(end.good ? 'slip' : 'door');
    const fork = readFork(story);
    const again = h('button', { type: 'button', className: 'stamp', onclick: () => {
      if (fork) this.leave(() => new Game(this.root.parentElement!, this.onExit, fork)); else this.leave(() => this.onExit(true));
    } }, fork ? 'เปิดแฟ้มอื่น' : 'กลับหน้าแรก');
    this.layer.replaceChildren(h('section', { className: `finale ${end.good ? 'good' : ''}` },
      h('small', {}, isNew ? 'ตอนจบใหม่' : 'ตอนจบ'), h('h2', {}, end.title), h('p', {}, end.summary),
      h('footer', {}, again, h('button', { type: 'button', className: 'plain', onclick: endingsDialog }, 'ดูตอนจบทั้งหมด'),
        ...(fork ? [h('button', { type: 'button', className: 'plain', onclick: () => this.leave(() => this.onExit(true)) }, 'กลับหน้าแรก')] : []))));
    again.focus({ preventScroll: true });
  }

  private receipt(step: Receipt): void {
    const { items } = this.runner.state;
    const day = this.runner.scene.day ?? 1;
    const line = meets(this.runner.state, step.trueIf) ? step.trueLine : step.line;
    const canvas = drawReceipt({ title: step.title, signed: NAMES[step.signed], line, day, items });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `ใบเสร็จ ${step.title}: ${items.map((i) => `${i.label} ${i.note}`).join(', ')} ${line}`);
    sound.play('print');
    const save = h('button', { type: 'button', className: 'plain', onclick: () => {
      sound.play('shutter');
      h('a', { href: canvas.toDataURL('image/png'), download: `receipt-day${day}.png` }).click();
    } }, 'เก็บเป็นรูป');
    const next = h('button', { type: 'button', className: 'stamp', onclick: () => { sound.play('stamp'); this.runner.closeReceipt(); void this.show(); } }, 'ปิดวัน');
    this.layer.replaceChildren(h('section', { className: 'slip' }, canvas, h('footer', {}, save, next)));
    next.focus({ preventScroll: true });
  }
}
