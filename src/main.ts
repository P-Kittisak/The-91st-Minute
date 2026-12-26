import './style.css';
import { sound } from './audio';
import { Game } from './ui/game';
import { h } from './ui/dom';

const app = document.querySelector<HTMLElement>('#app')!;

function title(note = 'ตัวอย่างเดตแรกกับริน'): void {
  app.replaceChildren(h('main', { className: 'title' },
    h('img', { src: `${import.meta.env.BASE_URL}art/sprites/rin.webp`, alt: 'ริน ช่างซ่อมนาฬิกา', className: 'cover' }),
    h('h1', {}, 'เดตนี้', h('br'), 'มีใบเสร็จ'),
    h('p', {}, note),
    h('button', { type: 'button', className: 'stamp', onclick: () => { sound.unlock(); sound.play('stamp'); new Game(app, () => title('จบตัวอย่างแล้ว ขอบคุณที่ใช้บริการ')); } }, 'เริ่มงานวันแรก'),
    h('small', {}, 'ภาพในเกมสร้างด้วย AI')));
}

title();
