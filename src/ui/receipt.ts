import type { ReceiptItem } from '../engine/state';

export interface ReceiptData { title: string; day: number; items: ReceiptItem[]; line: string; signed: string }

const W = 640;
const FONT = '"IBM Plex Sans Thai", "Leelawadee UI", "Sukhumvit Set", sans-serif';

/** Draws the receipt to a canvas so what the player saves is exactly what they see. */
export function drawReceipt(d: ReceiptData): HTMLCanvasElement {
  const height = 470 + d.items.length * 62;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = height;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fbf7ec';
  c.beginPath();
  c.moveTo(0, 12);
  for (let x = 0; x <= W; x += 20) c.lineTo(x, (x / 20) % 2 ? 0 : 12);
  for (let x = W; x >= 0; x -= 20) c.lineTo(x, height - ((x / 20) % 2 ? 0 : 12));
  c.fill();

  const text = (s: string, x: number, y: number, size: number, weight = 400, align: CanvasTextAlign = 'left', color = '#1c2b4a') => {
    c.font = `${weight} ${size}px ${FONT}`;
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(s, x, y, W - 88);
  };
  const rule = (y: number) => {
    c.strokeStyle = '#1c2b4a55';
    c.setLineDash([6, 6]);
    c.beginPath(); c.moveTo(44, y); c.lineTo(W - 44, y); c.stroke();
  };

  text('นัดหมาย', W / 2, 78, 40, 700, 'center');
  text('บริการให้เช่าเวลา ท่าลม', W / 2, 112, 20, 400, 'center', '#1c2b4aaa');
  rule(138);
  text(d.title, 44, 178, 24, 600);
  text(`วันที่ ${d.day}`, W - 44, 178, 22, 400, 'right');
  rule(202);
  let y = 244;
  for (const item of d.items) {
    text(item.label, 44, y, 23, 500);
    text(item.note, W - 44, y + 26, 19, 400, 'right', '#1c2b4aaa');
    y += 62;
  }
  rule(y - 14);
  text('ความเห็นจากคู่เดต', 44, y + 26, 19, 400, 'left', '#1c2b4aaa');
  c.save();
  c.translate(44, y + 78);
  c.rotate(-0.022);
  text(d.line, 0, 0, 27, 500, 'left', '#2a5fb0');
  text(`— ${d.signed}`, W - 100, 46, 24, 500, 'right', '#2a5fb0');
  c.restore();
  return canvas;
}
