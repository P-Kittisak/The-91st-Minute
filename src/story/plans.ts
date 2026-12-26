import type { Effects } from '../engine/types';

export interface PlanCard { name: string; note: string; cost: number; minutes: number; effects: Effects }
export interface Job { title: string; brief: string; budget: number; minutes: number; slots: { name: string; cards: PlanCard[] }[] }

export const jobs: Record<string, Job> = {
  'practice-rin': {
    title: 'ซ้อมเดต: ริน', brief: 'คาเฟ่ริมทางรถราง ไม่ให้เกินงบและเวลา', budget: 600, minutes: 90,
    slots: [
      { name: 'ที่นั่ง', cards: [
        { name: 'ริมหน้าต่าง', note: 'เห็นรถรางผ่านทุกเก้านาที', cost: 0, minutes: 10, effects: { heart: 2 } },
        { name: 'กลางร้าน', note: 'คนมองเยอะ เหมาะกับการแสดง', cost: 0, minutes: 10, effects: { role: 5 } },
        { name: 'ห้องส่วนตัว', note: 'แพง และเงียบเกินไปสำหรับครั้งแรก', cost: 350, minutes: 10, effects: { role: 3, pressure: 6 } },
      ] },
      { name: 'เครื่องดื่ม', cards: [
        { name: 'กาแฟดำสองแก้ว', note: 'ไม่ถามก่อน ก็ถือว่าเดา', cost: 160, minutes: 20, effects: { role: 3 } },
        { name: 'ถามเธอก่อนสั่ง', note: 'ช้ากว่า แต่ได้คำตอบ', cost: 180, minutes: 30, effects: { heart: 3 } },
        { name: 'ชุดคู่รักถ่ายรูปสวย', note: 'มีหลอดรูปหัวใจ', cost: 320, minutes: 30, effects: { role: 6, pressure: 4 } },
      ] },
      { name: 'หัวข้อคุย', cards: [
        { name: 'งานอดิเรก', note: 'ปลอดภัย ใครๆ ก็ถาม', cost: 0, minutes: 30, effects: { role: 3 } },
        { name: 'เสียงที่ชอบ', note: 'แปลก แต่เธออาจมีคำตอบ', cost: 0, minutes: 40, effects: { heart: 4 } },
        { name: 'ความรักครั้งเก่า', note: 'เร็วไปไหม', cost: 0, minutes: 50, effects: { pressure: 9 } },
      ] },
    ],
  },
};
