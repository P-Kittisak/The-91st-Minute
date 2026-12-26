import './style.css';
import { sound } from './audio';
import { readSave, type Save } from './engine/saves';
import { story } from './story';
import { dial } from './ui/dial';
import { applyLook, confirmDialog, endingsDialog, galleryDialog, settingsDialog, slotsDialog } from './ui/dialogs';
import { h } from './ui/dom';
import { Game } from './ui/game';

const app = document.querySelector<HTMLElement>('#app')!;

function play(save?: Save): void {
  sound.unlock();
  sound.play('stamp');
  new Game(app, (finished) => title(finished ? 'ขอบคุณที่ใช้บริการ ยังมีแฟ้มอื่นรออยู่บนโต๊ะ' : undefined), save);
}

function title(note = 'เดตรับจ้างเก้าสิบนาที และหนึ่งนาทีที่ไม่มีใครจ้าง'): void {
  const last = readSave('auto', story);
  const fresh = () => (last ? confirmDialog('เริ่มใหม่ตั้งแต่วันแรก', 'เซฟอัตโนมัติจะถูกแทนที่ ส่วนเซฟ 6 ช่องยังอยู่ครบ', 'เริ่มใหม่', () => play()) : play());
  const item = (label: string, act: () => void, main = false) => h('button', { type: 'button', className: main ? 'stamp' : 'link', onclick: act }, label);
  app.replaceChildren(h('main', { className: 'title' }, dial(),
    h('img', { src: `${import.meta.env.BASE_URL}art/sprites/rin-work-smile.webp`, alt: 'ริน ช่างซ่อมนาฬิกา', className: 'cover' }),
    h('h1', {}, 'นาทีที่', h('br'), 'เก้าสิบเอ็ด'),
    h('p', {}, note),
    h('nav', { className: 'start' },
      ...(last ? [item('เล่นต่อ', () => play(last), true), item('เริ่มใหม่', fresh)] : [item('เริ่มงานวันแรก', fresh, true)]),
      item('โหลด', () => slotsDialog('load', (_slot, save) => { if (save) play(save); })),
      item('ตอนจบ', endingsDialog),
      item('แกลเลอรี', galleryDialog),
      item('ตั้งค่า', settingsDialog)),
    h('small', {}, 'ภาพในเกมสร้างด้วย AI')));
}

applyLook();
title();
