// One clock for picture and sound. All times are seconds.
export const BAR = 240 / 88;          // the title tune runs at 88 beats a minute
export const T0 = 14.4;               // the title lands here
const bar = (n) => T0 + n * BAR;

/** The scripted date, then the slip. */
export const OPEN = { place: 2.2, first: 2.7, spin: 7.5, thanks: 8.2, slip: 12.5, voice: 12.75 };

const cast = [
  { who: 'rin', name: 'ริน', job: 'ช่างซ่อมนาฬิกาที่จบเดตตรงวินาที', bg: 'clockshop', outfit: 'work', glow: '#a9d3ee', voice: 'rin-273ow3wlsi2', at: .75, faces: [[0, 'neutral'], [2.4, 'smile']], text: 'อรุณสวัสดิ์ค่ะ มาก่อนเวลาสองนาที ฉันจดไว้แล้ว' },
  { who: 'mina', name: 'มินะ', job: 'ครูสอนว่ายน้ำที่ไม่เคยลงน้ำ', bg: 'beach', outfit: 'work', glow: '#ffc7b0', voice: 'mina-1zfheb83iid', at: .7, faces: [[0, 'smile'], [2.6, 'laugh']], text: 'กฎข้อสอง ถ้าฉันเล่นมุกแล้วไม่ขำ ให้ปรบมือแทน' },
  { who: 'khwankhao', name: 'ซานาเอะ', job: 'นักวิจัยความเหงาที่ไม่เคยถูกถาม', bg: 'cafe', outfit: 'work', glow: '#cfe0c4', voice: 'khwankhao-1mcmo5moyry', at: .25, faces: [[0, 'neutral'], [1.7, 'serious']], text: 'ข้อหนึ่ง กินหมูกระทะคนเดียว เริ่มเย็นนี้ค่ะ' },
  { who: 'jane', name: 'อากาเนะ', job: 'เจ้าของกฎที่เขียนไว้ห้ามตัวเอง', bg: 'rooftop', outfit: 'date', glow: '#f0c3cb', voice: 'jane-296hhoiw1x8', at: .3, faces: [[0, 'serious'], [3.6, 'shy']], text: 'ฉันเขียนคู่มือเดตสี่สิบหน้า ...จากการสังเกต' },
  { who: 'nuan', name: 'ยูซึกิ', job: 'คนขับรถรางที่ไม่เคยลงป้ายสุดท้าย', bg: 'tramnight', outfit: 'work', glow: '#d3c8ea', voice: 'nuan-6mkplscquo', at: .8, faces: [[0, 'neutral'], [2.6, 'smile']], text: 'ที่นั่งแถวสามยังว่าง ฉันเก็บไว้ให้' },
];
export const CAST = cast.map((c, i) => ({ ...c, from: bar(2 + i * 2), to: bar(4 + i * 2) }));

export const PLAY = [
  { id: 'plan', bars: 2, head: ['จัดแผนเดต', 'ด้วยตัวเอง'], note: 'งบจำกัด เวลาแค่เก้าสิบนาที', look: [.68, .5, 1.03], dark: 30 },
  { id: 'silence', bars: 3, head: ['ความเงียบ', 'ก็เป็นคำตอบ'], note: 'ไม่พูดอะไรเลย แล้วดูว่าเธอตอบว่าอะไร', look: [.5, .5, 1.03], dark: 46, high: true },
  { id: 'chat', bars: 3, head: ['บางข้อความ', 'ถูกลบก่อนส่ง'], note: 'คุณเห็นทัน เธอไม่รู้', look: [.7, .5, 1.02], dark: 47 },
  { id: 'receipt', bars: 2, head: ['ทุกเดต', 'จบที่ใบเสร็จ'], note: 'บางรายการไม่มีราคา', look: [.75, .45, 1.1], dark: 42 },
];
let n = 12;
for (const p of PLAY) { p.from = bar(n); n += p.bars; p.to = bar(n); }

export const TONES = [
  { cg: 'mina-pink', colour: '#a93a63', name: 'โรแมนติกคอมเมดี้', file: 'แฟ้มชมพู' },
  { cg: 'rin-blue', colour: '#2a5fb0', name: 'ดราม่า', file: 'แฟ้มน้ำเงิน' },
  { cg: 'nuan-black', colour: '#1b1f2a', name: 'ลึกลับ', file: 'แฟ้มดำ' },
].map((t, i) => ({ ...t, from: bar(22 + i), to: bar(23 + i) }));

export const COUNT = { from: bar(25), to: bar(27) };
export const LAST = { from: bar(27), voice: bar(27) + 1.1, to: bar(27) + 11.2 };
export const END = { from: LAST.to, to: LAST.to + 8.6 };
export const TOTAL = END.to;
