import { sound } from '../audio';
import { loadSet, readSave, SLOTS, type Look, type Save, type Slot } from '../engine/saves';
import { changeSettings, DEFAULTS, settings, type Settings } from '../engine/settings';
import type { Say } from '../engine/types';
import { story } from '../story';
import { PICTURES, PLACES, spriteFile } from '../story/art';
import { voiceId } from '../story/voice-id';
import { h } from './dom';

export const NAMES: Record<Say['who'], string> = { rin: 'ริน', mina: 'มินะ', khwankhao: 'ซานาเอะ', jane: 'อากาเนะ', nuan: 'ยูซึกิ', you: 'คุณ', narrator: '', client: 'ลูกค้า' };

/** A modal window. The browser traps focus and closes it on Escape. */
export function openDialog(title: string, body: (close: () => void) => (Node | string | false)[], className = ''): void {
  const back = document.activeElement as HTMLElement | null;
  const box = h('dialog', { className: `sheet ${className}` });
  const close = () => box.close();
  const id = `sheet-${Date.now()}`;
  box.setAttribute('aria-labelledby', id);
  box.append(h('header', {}, h('h2', { id }, title), h('button', { type: 'button', className: 'close', ariaLabel: 'ปิด', onclick: close }, '×')),
    h('div', { className: 'body' }, ...body(close).filter((x) => x !== false)));
  box.addEventListener('close', () => { box.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); });
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  document.body.append(box);
  box.showModal();
  sound.play('card');
}

export const dialogOpen = () => !!document.querySelector('dialog[open]');

export function confirmDialog(title: string, text: string, action: string, act: () => void): void {
  openDialog(title, (close) => [h('p', {}, text), h('footer', {},
    h('button', { type: 'button', className: 'plain', onclick: close }, 'ยกเลิก'),
    h('button', { type: 'button', className: 'stamp', onclick: () => { close(); act(); } }, action))], 'small');
}

export function applyLook(): void {
  document.documentElement.style.setProperty('--text-size', String(settings.textSize));
  document.documentElement.classList.toggle('still', !settings.tremble);
  document.documentElement.classList.toggle('clean', settings.clean);
}

/** Rin's first words, played when the voice slider moves. */
const SAMPLE = voiceId('rin', 'ดีใจจังที่ได้เจอค่ะ วันนี้ฉันรอมาทั้งวันเลย');

export function settingsDialog(): void {
  openDialog('ตั้งค่า', () => {
    const host = h('div', { className: 'settings' });
    const set = (patch: Partial<Settings>) => { changeSettings(patch); applyLook(); sound.refresh(); };

    const slider = (label: string, key: 'textSpeed' | 'autoDelay' | 'textSize' | 'music' | 'ambience' | 'sfx' | 'voice', min: number, max: number, step: number, show: (v: number) => string, reverse = false) => {
      const flip = (v: number) => (reverse ? max + min - v : v);
      const out = h('output', {}, show(settings[key]));
      const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step) });
      input.value = String(flip(settings[key]));
      input.addEventListener('input', () => { set({ [key]: flip(Number(input.value)) }); out.textContent = show(settings[key]); });
      input.addEventListener('change', () => { if (key === 'textSpeed') preview(); else if (key === 'voice') sound.speak(SAMPLE); else sound.play('pick'); });
      return h('label', { className: 'row' }, h('span', {}, label), input, out);
    };
    const toggle = (label: string, note: string, key: 'tremble' | 'vibrate' | 'clean' | 'hold') => {
      const input = h('input', { type: 'checkbox', checked: settings[key] });
      input.addEventListener('change', () => { set({ [key]: input.checked }); sound.play('pick'); });
      return h('label', { className: 'row check' }, h('span', {}, label, h('small', {}, note)), input);
    };
    const sample = h('p', { className: 'sample text true', ariaHidden: 'true' });
    let run = 0;
    const preview = () => {
      const mine = ++run;
      const letters = [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment('นาฬิกาที่เดินช้าไม่ได้เสียนะ')].map((x) => x.segment);
      sample.replaceChildren();
      const add = (i: number) => {
        if (mine !== run || i >= letters.length) return;
        const span = h('span', {}, letters[i]!);
        span.style.setProperty('--i', String(i));
        sample.append(span);
        if (settings.textSpeed) setTimeout(() => add(i + 1), settings.textSpeed); else add(i + 1);
      };
      add(0);
    };

    const draw = () => {
      const percent = (v: number) => `${Math.round(v * 100)}%`;
      const timers: [Settings['timer'], string][] = [['normal', 'ปกติ'], ['long', 'นานขึ้น 2 เท่า'], ['off', 'ไม่จับเวลา']];
      const full = document.fullscreenEnabled ? [h('button', { type: 'button', className: 'plain', onclick: () => {
        void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
      } }, 'สลับเต็มจอ')] : [];
      host.replaceChildren(
        h('h3', {}, 'การอ่าน'), sample,
        slider('ความเร็วตัวอักษร', 'textSpeed', 0, 60, 2, (v) => (v === 0 ? 'ทันที' : v < 18 ? 'เร็ว' : v < 38 ? 'กลาง' : 'ช้า'), true),
        slider('ขนาดตัวอักษร', 'textSize', 0.85, 1.4, 0.05, percent),
        slider('รอก่อนไปต่ออัตโนมัติ', 'autoDelay', 0.4, 4, 0.2, (v) => `${v.toFixed(1)} วิ`),
        toggle('ตัวอักษรสั่นตอนหลุดบท', 'ปิดได้ถ้าอ่านยาก', 'tremble'),
        h('h3', {}, 'เสียง'),
        slider('เสียงพากย์', 'voice', 0, 1, 0.05, percent),
        toggle('พูดให้จบแม้กดไปต่อ', 'ปกติเสียงจะหยุดเมื่อขึ้นประโยคใหม่', 'hold'),
        slider('เพลง', 'music', 0, 1, 0.05, percent),
        slider('บรรยากาศ', 'ambience', 0, 1, 0.05, percent),
        slider('เอฟเฟกต์', 'sfx', 0, 1, 0.05, percent),
        h('h3', {}, 'การเล่น'),
        h('fieldset', { className: 'row pick' }, h('legend', {}, 'เวลาในตัวเลือก'), ...timers.map(([value, label]) => {
          const radio = h('input', { type: 'radio', name: 'timer', value, checked: settings.timer === value });
          radio.addEventListener('change', () => { set({ timer: value }); sound.play('pick'); });
          return h('label', {}, radio, label);
        })),
        toggle('ซ่อนเมนูระหว่างเล่น', 'เหลือแค่ปุ่มรูปตาจาง ๆ ไว้เรียกกลับ', 'clean'),
        toggle('สั่นตามจังหวะหัวใจ', 'เฉพาะมือถือที่รองรับ', 'vibrate'),
        h('footer', {}, ...full, h('button', { type: 'button', className: 'plain', onclick: () => { set({ ...DEFAULTS }); draw(); } }, 'คืนค่าเริ่มต้น')));
      preview();
    };
    draw();
    return [host];
  }, 'wide');
}

const art = (path: string) => `${import.meta.env.BASE_URL}art/${path}`;

/** A small picture of what was on screen when the game was saved. */
function thumb({ bg, show, cg }: Look): HTMLElement {
  const box = h('i', { className: 'thumb' }, show && !cg && h('img', { src: art(spriteFile(show.who, show.outfit, show.face)), alt: '' }));
  if (cg || bg) box.style.backgroundImage = `url("${art(cg ? `cg/${cg}.webp` : `bg/${bg}.webp`)}")`;
  return box;
}

const when = (ms: number) => new Date(ms).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function slotsDialog(mode: 'save' | 'load', pick: (slot: Slot, existing: Save | null) => void): void {
  openDialog(mode === 'save' ? 'บันทึก' : 'โหลด', (close) => [h('div', { className: 'slots' }, ...SLOTS.filter((s) => mode === 'load' || s !== 'auto').map((slot) => {
    const save = readSave(slot, story);
    const name = slot === 'auto' ? 'อัตโนมัติ' : `ช่อง ${slot}`;
    const where = save && [save.state.heroine && `${NAMES[save.state.heroine]} · ${TONES[save.state.tone!]}`, PLACES[save.look.bg ?? '']].filter(Boolean).join(' · ');
    return h('button', { type: 'button', className: `slot ${save ? 'filled' : ''}`, disabled: mode === 'load' && !save, onclick: () => { close(); pick(slot, save); } },
      h('b', {}, name), h('span', {}, save ? save.title : 'ว่าง'), where && h('small', {}, where), save && thumb(save.look),
      h('small', { className: 'saved' }, save ? `${when(save.savedAt)} · ${save.line}` : ''));
  }))], 'wide');
}

const TONES = { pink: 'แฟ้มชมพู', blue: 'แฟ้มน้ำเงิน', black: 'แฟ้มดำ' } as const;

export function endingsDialog(): void {
  const found = loadSet('endings');
  const count = story.endings.filter((e) => found.has(e.id)).length;
  openDialog(`ตอนจบที่พบ ${count} / ${story.endings.length}`, () => [h('div', { className: 'slots' }, ...story.endings.map((e) => {
    const got = found.has(e.id);
    return h('div', { className: `slot ending ${e.tone} ${got ? 'got' : ''}` }, h('b', {}, got ? e.title : 'ยังไม่พบ'),
      h('span', {}, `${NAMES[e.heroine]} · ${TONES[e.tone]}`), h('small', {}, got ? e.summary : ''));
  }))], 'wide');
}

/** The promotional film. Nothing of it is loaded before someone asks for it. */
export function trailerDialog(): void {
  const film = h('video', { src: `${import.meta.env.BASE_URL}trailer.mp4`, controls: true, playsInline: true, volume: Math.max(settings.music, settings.voice) });
  openDialog('ตัวอย่างเกม', (close) => { film.onended = close; return [film]; }, 'photo');
  film.onerror = () => film.replaceWith(h('p', { className: 'tip' }, 'เปิดคลิปไม่ได้ ลองเช็กอินเทอร์เน็ตแล้วเปิดใหม่อีกครั้ง'));
  film.closest('dialog')!.addEventListener('close', () => {
    film.onerror = null;
    film.pause();
    film.removeAttribute('src');
    film.load(); // stops the download
    sound.pause(false);
  });
  sound.pause(true);
  film.play().catch(() => { /* the play button is there */ });
}

export function galleryDialog(): void {
  const found = loadSet('pictures');
  const count = PICTURES.filter((p) => found.has(p.id)).length;
  const file = (id: string) => art(`cg/${id}.webp`);
  openDialog(`แกลเลอรี ${count} / ${PICTURES.length}`, () => [
    count < PICTURES.length && h('p', { className: 'tip' }, 'ทุกภาพอยู่ในตอนจบที่เธอยอมอยู่ต่อ ค่อยๆ ทำให้เธอไว้ใจ อย่ากดดัน แล้วพูดตรงๆ ในคืนสุดท้าย'),
    h('div', { className: 'gallery' }, ...PICTURES.map((p) => {
    const got = found.has(p.id);
    return h('button', { type: 'button', disabled: !got, onclick: () => openDialog(p.title, () => [h('img', { src: file(p.id), alt: p.title })], 'photo') },
      h('i', { className: got ? '' : 'veiled' }, h('img', { src: file(p.id), alt: '', loading: 'lazy' }), !got && h('em', {}, 'ยังไม่พบ')),
      h('b', {}, got ? p.title : `${NAMES[p.who]} · ${TONES[p.tone]}`), h('small', {}, got ? `${NAMES[p.who]} · ${TONES[p.tone]}` : `คำใบ้: ${p.hint}`));
  }))], 'wide');
}

export interface LogLine { who: Say['who']; text: string; voice?: Say['voice']; id?: string }

export function logDialog(lines: LogLine[]): void {
  openDialog('ประวัติบทสนทนา', () => {
    const list = h('div', { className: 'history', tabIndex: 0 }, ...(lines.length
      ? lines.map((l) => h('p', { className: l.voice ?? '' }, NAMES[l.who] ? h('b', { className: l.who }, NAMES[l.who]) : null, l.text,
        l.id && settings.voice > 0 && h('button', { type: 'button', className: 'again', ariaLabel: `ฟังซ้ำ: ${l.text}`, title: 'ฟังซ้ำ', onclick: () => sound.speak(l.id!) }, '▶')))
      : [h('p', {}, 'ยังไม่มีบทสนทนา')]));
    requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; list.focus(); });
    return [list];
  }, 'wide');
}
