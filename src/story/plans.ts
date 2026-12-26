import type { Effects } from '../engine/types';

export interface PlanCard { name: string; note: string; cost: number; minutes: number; effects: Effects }
export interface Job { title: string; brief: string; budget: number; minutes: number; slots: { name: string; cards: PlanCard[] }[] }

export const jobs: Record<string, Job> = {
  'practice-mina': {
    title: 'ซ้อมเดต: มีนา', brief: 'ตลาดกลางคืนริมทะเล ไม่ให้เกินงบและเวลา', budget: 700, minutes: 90,
    slots: [
      { name: 'เส้นทาง', cards: [
        { name: 'ถนนกลางตลาด', note: 'คนเยอะ เสียงดัง ไฟสวย', cost: 0, minutes: 20, effects: { role: 4 } },
        { name: 'ซอยหลังร้านขนม', note: 'แคบ แต่ไม่มีใครเรียกชื่อเธอ', cost: 0, minutes: 30, effects: { heart: 3 } },
        { name: 'ทางเลียบท่าน้ำ', note: 'วิวดีที่สุด ติดน้ำที่สุด', cost: 0, minutes: 20, effects: { pressure: 8 } },
      ] },
      { name: 'ของกิน', cards: [
        { name: 'ปลาหมึกย่างแบ่งกัน', note: 'เลอะเท่ากันทั้งคู่', cost: 180, minutes: 20, effects: { heart: 3 } },
        { name: 'ชุดใหญ่ถ่ายลงโซเชียล', note: 'กินไม่หมดแน่นอน', cost: 480, minutes: 30, effects: { role: 6, pressure: 3 } },
        { name: 'ให้เธอเลือกทุกร้าน', note: 'งบอาจบานปลาย', cost: 350, minutes: 40, effects: { heart: 4, role: 1 } },
      ] },
      { name: 'กิจกรรม', cards: [
        { name: 'ปาลูกโป่ง', note: 'เธอชนะแน่ คุณแค่ถือของ', cost: 120, minutes: 20, effects: { role: 4, heart: 1 } },
        { name: 'นั่งเฉยๆ สักพัก', note: 'ไม่มีอะไรให้ทำ นั่นแหละคือแผน', cost: 0, minutes: 20, effects: { heart: 4 } },
        { name: 'ร้องเพลงบนเวที', note: 'เธอเคยขู่เด็กไว้ด้วยเรื่องนี้', cost: 100, minutes: 30, effects: { role: 7, pressure: 5 } },
      ] },
    ],
  },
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
