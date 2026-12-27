import './style.css';
import { sound } from './audio';
import { readSave, type Save } from './engine/saves';
import { story } from './story';
import { applyLook, confirmDialog, endingsDialog, galleryDialog, settingsDialog, slotsDialog, trailerDialog } from './ui/dialogs';
import { Game } from './ui/game';
import { titleScreen } from './ui/title';

const app = document.querySelector<HTMLElement>('#app')!;

function play(save?: Save): void {
  void sound.unlock();
  sound.stopAll();
  sound.play('stamp');
  new Game(app, (finished) => title(finished ? 'ขอบคุณที่ใช้บริการ ยังมีแฟ้มอื่นรออยู่บนโต๊ะ' : undefined), save);
}

function title(note = 'เดตรับจ้างเก้าสิบนาที และหนึ่งนาทีที่ไม่มีใครจ้าง'): void {
  const last = readSave('auto', story);
  const fresh = () => (last ? confirmDialog('เริ่มใหม่ตั้งแต่วันแรก', 'เซฟอัตโนมัติจะถูกแทนที่ ส่วนเซฟ 6 ช่องยังอยู่ครบ', 'เริ่มใหม่', () => play()) : play());
  titleScreen(app, note, [
    ...(last ? [{ label: 'เล่นต่อ', act: () => play(last) }, { label: 'เริ่มใหม่', act: fresh }] : [{ label: 'เริ่มงานวันแรก', act: fresh }]),
    { label: 'โหลด', act: () => slotsDialog('load', (_slot, save) => { if (save) play(save); }) },
    { label: 'ตอนจบ', act: endingsDialog },
    { label: 'แกลเลอรี', act: galleryDialog },
    { label: 'ตัวอย่างเกม', act: trailerDialog },
    { label: 'ตั้งค่า', act: settingsDialog },
  ], last?.look.show?.who ?? 'rin');
}

applyLook();
title();
