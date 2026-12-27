import type { Effects } from '../engine/types';

export interface PlanCard { name: string; note: string; cost: number; minutes: number; effects: Effects }
export interface Job { title: string; brief: string; budget: number; minutes: number; slots: { name: string; cards: PlanCard[] }[] }

export const jobs: Record<string, Job> = {
  'contest-mina': {
    title: 'เตรียมตัวด่านจับโกหก', brief: 'ประวัติคู่รักปลอมต้องแน่น หรือไม่ก็ต้องจริง', budget: 500, minutes: 90,
    slots: [
      { name: 'ซ้อมเรื่องที่เล่า', cards: [
        { name: 'ท่องประวัติปลอมสามปี', note: 'รวมนกนางนวลด้วย', cost: 0, minutes: 40, effects: { role: 6 } },
        { name: 'แลกเรื่องจริงคนละเรื่อง', note: 'เธอเริ่มก่อนไม่ได้', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'ไม่ซ้อม ไปสดหน้างาน', note: 'เธอชอบแบบนี้ คุณไม่ค่อย', cost: 0, minutes: 10, effects: { heart: 2, role: 2 } },
      ] },
      { name: 'ของกินระหว่างรอ', cards: [
        { name: 'ปลาหมึกร้านเดิม', note: 'ห้ามไหม้', cost: 120, minutes: 20, effects: { heart: 4 } },
        { name: 'น้ำเปล่า', note: 'เศร้า', cost: 20, minutes: 10, effects: { pressure: 3 } },
        { name: 'ไอศกรีมสองรส', note: 'เธอจะแย่งของคุณ', cost: 160, minutes: 20, effects: { heart: 3, role: 1 } },
      ] },
      { name: 'ถ้าแพ้', cards: [
        { name: 'ฉลองอยู่ดี', note: 'มีงบเหลือไว้แล้ว', cost: 200, minutes: 20, effects: { heart: 4 } },
        { name: 'วิเคราะห์ข้อผิดพลาด', note: 'ทำเป็นตาราง', cost: 0, minutes: 30, effects: { role: 4, pressure: 4 } },
        { name: 'ปรบมือให้ที่หนึ่ง', note: 'ดังๆ', cost: 0, minutes: 10, effects: { heart: 3 } },
      ] },
    ],
  },
  'water-mina': {
    title: 'เช้าวันแรกที่หาด', brief: 'เธอเป็นคนกำหนดว่าลึกแค่ไหน', budget: 300, minutes: 90,
    slots: [
      { name: 'เวลา', cards: [
        { name: 'หกโมงเช้า', note: 'ไม่มีใครเห็น', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'บ่ายวันเสาร์', note: 'คนเต็มหาด', cost: 0, minutes: 30, effects: { pressure: 6 } },
        { name: 'แล้วแต่เธอตื่น', note: 'ไม่นัดเป๊ะ', cost: 0, minutes: 30, effects: { heart: 3 } },
      ] },
      { name: 'ของที่เตรียม', cards: [
        { name: 'ผ้าขนหนูกับชาอุ่น', note: 'ไว้หลังขึ้นจากน้ำ', cost: 90, minutes: 20, effects: { heart: 4 } },
        { name: 'ชุดว่ายน้ำใหม่ให้เธอ', note: 'เร็วไปมาก', cost: 290, minutes: 10, effects: { pressure: 8 } },
        { name: 'นาฬิกาจับเวลา', note: 'เธอเห็นมาพอแล้ว', cost: 150, minutes: 10, effects: { role: 3, pressure: 5 } },
      ] },
      { name: 'เป้าหมาย', cards: [
        { name: 'ไม่มีเป้าหมาย', note: 'ไปดูทะเลเฉยๆ', cost: 0, minutes: 40, effects: { heart: 5 } },
        { name: 'ถึงเข่า', note: 'ฟังดูไม่มาก', cost: 0, minutes: 30, effects: { role: 3, pressure: 5 } },
        { name: 'เก็บเปลือกหอยสิบอัน', note: 'ต้องเข้าใกล้น้ำเองโดยไม่รู้ตัว', cost: 0, minutes: 40, effects: { heart: 4, role: 1 } },
      ] },
    ],
  },
  'search-mina': {
    title: 'ไปสระเก่า', brief: 'หาคนถ่ายคลิป โดยเธอเลี้ยวกลับได้ทุกเมื่อ', budget: 400, minutes: 90,
    slots: [
      { name: 'การเดินทาง', cards: [
        { name: 'รถราง ลงก่อนหนึ่งป้าย', note: 'เผื่อเธออยากเดินช้าๆ', cost: 40, minutes: 30, effects: { heart: 4 } },
        { name: 'แท็กซี่ถึงหน้าประตู', note: 'เร็ว ไม่มีเวลาคิด', cost: 180, minutes: 10, effects: { role: 3, pressure: 4 } },
        { name: 'ปั่นจักรยาน', note: 'เธอนำแน่นอน', cost: 100, minutes: 30, effects: { heart: 3, role: 2 } },
      ] },
      { name: 'ข้อตกลง', cards: [
        { name: 'คำลับสำหรับกลับบ้าน', note: '"น้ำเปล่า"', cost: 0, minutes: 10, effects: { heart: 5 } },
        { name: 'ไปให้สุดทาง', note: 'อย่าเสียเที่ยว', cost: 0, minutes: 10, effects: { role: 3, pressure: 7 } },
        { name: 'ผลัดกันถามคนละข้อ', note: 'ยุติธรรมดี', cost: 0, minutes: 20, effects: { heart: 3, role: 1 } },
      ] },
      { name: 'ของติดมือ', cards: [
        { name: 'ขนมฝากคนเฝ้าสระ', note: 'ใครๆ ก็ชอบขนม', cost: 120, minutes: 20, effects: { heart: 3, role: 2 } },
        { name: 'แบบแปลนสระ', note: 'ยืมจากหอสมุด', cost: 0, minutes: 40, effects: { role: 5 } },
        { name: 'เสื้อคลุมอีกตัว', note: 'ในตึกนั้นหนาว', cost: 0, minutes: 10, effects: { heart: 4 } },
      ] },
    ],
  },
  'night-nuan': {
    title: 'เดตบนราง', brief: 'รถทั้งคัน เก้าสิบนาที จอดได้ทุกป้าย', budget: 400, minutes: 90,
    slots: [
      { name: 'บนรถมี', cards: [
        { name: 'ผ้าห่มกับกระติกชา', note: 'หน้าต่างบานที่สามปิดไม่สนิท', cost: 90, minutes: 20, effects: { heart: 4 } },
        { name: 'ไฟประดับทั้งคัน', note: 'สวย และกินไฟ', cost: 350, minutes: 40, effects: { role: 5, pressure: 2 } },
        { name: 'มาม่าสองถ้วย', note: 'ความลับทางการค้า', cost: 40, minutes: 10, effects: { heart: 4 } },
      ] },
      { name: 'จอดนานที่', cards: [
        { name: 'สะพานปากอ่าว', note: 'เห็นไฟทุกบ้าน', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'ตลาดกลางคืน', note: 'คนถ่ายรูปรถเยอะ', cost: 0, minutes: 20, effects: { role: 5 } },
        { name: 'ไม่จอดเลย', note: 'ตรงตามตาราง', cost: 0, minutes: 10, effects: { role: 3 } },
      ] },
      { name: 'ใครประกาศป้าย', cards: [
        { name: 'สลับกัน', note: 'คุณจะขำชื่อป้าย', cost: 0, minutes: 20, effects: { heart: 4, role: 1 } },
        { name: 'ยูซึกิคนเดียว', note: 'มืออาชีพ', cost: 0, minutes: 10, effects: { role: 4 } },
        { name: 'ให้เธอประกาศความในใจ', note: 'กลางไมค์', cost: 0, minutes: 20, effects: { pressure: 9 } },
      ] },
    ],
  },
  'laststop-nuan': {
    title: 'ไปให้ถึงบ้านปลายราง', brief: 'ไม่ต้องลงก็ได้ แค่เข้าใกล้อีกนิด', budget: 300, minutes: 90,
    slots: [
      { name: 'คืนแรก', cards: [
        { name: 'ชะลอหน้าบ้าน', note: 'แค่ช้าลง ไม่จอด', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'จอดแล้วเปิดประตู', note: 'เร็วไปสำหรับเธอ', cost: 0, minutes: 20, effects: { pressure: 8 } },
        { name: 'ผ่านไปเหมือนเดิม', note: 'กดกระดิ่งหนึ่งที', cost: 0, minutes: 20, effects: { heart: 2, role: 2 } },
      ] },
      { name: 'ของฝาก', cards: [
        { name: 'ขนมที่พ่อเธอชอบ', note: 'เธอจำได้โดยไม่ต้องคิด', cost: 80, minutes: 20, effects: { heart: 5 } },
        { name: 'หลอดไฟใหม่', note: 'เผื่อดวงนั้นขาด', cost: 60, minutes: 10, effects: { heart: 4 } },
        { name: 'จดหมายที่คุณเขียนแทน', note: 'ไม่ใช่คำของเธอ', cost: 0, minutes: 30, effects: { pressure: 7 } },
      ] },
      { name: 'ถ้าเธอเปลี่ยนใจ', cards: [
        { name: 'นั่งไปจนถึงอู่ด้วยกัน', note: 'ไม่ถามอะไร', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'นัดใหม่พรุ่งนี้', note: 'ลงปฏิทินไว้', cost: 0, minutes: 10, effects: { role: 4 } },
        { name: 'เตือนว่าเสียเวลามาหกปีแล้ว', note: 'เธอรู้อยู่แล้ว', cost: 0, minutes: 10, effects: { pressure: 9 } },
      ] },
    ],
  },
  'depot-nuan': {
    title: 'ตามผู้โดยสารที่ไม่ลง', brief: 'หาตัวให้เจอ โดยไม่ทำให้เขากลัว', budget: 300, minutes: 90,
    slots: [
      { name: 'วิธีตาม', cards: [
        { name: 'นั่งไปด้วยจนถึงอู่', note: 'ไม่ซ่อนตัว', cost: 0, minutes: 40, effects: { heart: 4 } },
        { name: 'ดูจากกระจกคนขับ', note: 'ยูซึกิถนัดที่สุด', cost: 0, minutes: 30, effects: { heart: 3, role: 2 } },
        { name: 'ล็อกประตูทุกบาน', note: 'ถ้าเขาตกใจล่ะ', cost: 0, minutes: 20, effects: { pressure: 7 } },
      ] },
      { name: 'ของติดตัว', cards: [
        { name: 'ข้าวเหนียวหมูปิ้งสามชุด', note: 'เผื่อเขาหิว', cost: 90, minutes: 10, effects: { heart: 5 } },
        { name: 'ไฟฉาย', note: 'อู่มืดมาก', cost: 120, minutes: 10, effects: { role: 4 } },
        { name: 'กล้องวงจรปิดยืมมา', note: 'หลักฐานชัด', cost: 250, minutes: 20, effects: { role: 3, pressure: 4 } },
      ] },
      { name: 'ถ้าเจอเขา', cards: [
        { name: 'ให้ยูซึกิทักก่อน', note: 'รถของเธอ', cost: 0, minutes: 20, effects: { heart: 5 } },
        { name: 'ถามชื่อ แล้วนั่งลง', note: 'ช้าๆ', cost: 0, minutes: 20, effects: { heart: 4 } },
        { name: 'ขอดูบัตรประชาชน', note: 'ตามระเบียบ', cost: 0, minutes: 10, effects: { role: 3, pressure: 5 } },
      ] },
    ],
  },
  'coach-jane': {
    title: 'ตารางฝึกเจ้านาย', brief: 'หกคิว หนึ่งวัน นักเรียนหนึ่งคน', budget: 500, minutes: 90,
    slots: [
      { name: 'บทเรียน', cards: [
        { name: 'ถามแล้วรอฟัง', note: 'ห้ามจดตัวเลข', cost: 0, minutes: 30, effects: { heart: 4 } },
        { name: 'ท่องประโยคหวาน', note: 'เธอจะท่องแม่นมาก', cost: 0, minutes: 30, effects: { role: 5 } },
        { name: 'ยิ้มค้างสามวินาที', note: 'น่ากลัวกว่าที่คิด', cost: 0, minutes: 20, effects: { role: 3, pressure: 2 } },
      ] },
      { name: 'พักกลางวัน', cards: [
        { name: 'ข้าวแกงร้านประจำ', note: 'ป้าให้ไข่อากาเนะเพิ่มเสมอ', cost: 90, minutes: 20, effects: { heart: 4 } },
        { name: 'ร้านดาดฟ้าโรงแรม', note: 'เธอจะตรวจบิลสองรอบ', cost: 460, minutes: 40, effects: { role: 4, pressure: 3 } },
        { name: 'กินไปประชุมไป', note: 'แบบที่เธอทำทุกวัน', cost: 40, minutes: 20, effects: { role: 3 } },
      ] },
      { name: 'ถ้าเธอพลาด', cards: [
        { name: 'หัวเราะด้วยกัน', note: 'ไม่ใช่หัวเราะเยาะ', cost: 0, minutes: 10, effects: { heart: 5 } },
        { name: 'จดข้อผิดพลาดให้', note: 'เธอขอเอง', cost: 0, minutes: 20, effects: { role: 4, heart: 1 } },
        { name: 'ให้ซ้อมซ้ำสิบรอบ', note: 'เข้มไปนิด', cost: 0, minutes: 40, effects: { pressure: 8 } },
      ] },
    ],
  },
  'closing-jane': {
    title: 'วันปิดบัญชี', brief: 'เป็นพยานหนึ่งคน ให้เธอไม่ต้องอยู่ลำพัง', budget: 400, minutes: 90,
    slots: [
      { name: 'ที่นัด', cards: [
        { name: 'คาเฟ่ริมรถราง', note: 'เป็นกลาง คนไม่เยอะ', cost: 160, minutes: 30, effects: { heart: 4 } },
        { name: 'ที่บริษัท', note: 'ทุกมุมมีความทรงจำ', cost: 0, minutes: 30, effects: { pressure: 6 } },
        { name: 'สำนักงานทนาย', note: 'จบเร็ว เย็นชา', cost: 300, minutes: 20, effects: { role: 5 } },
      ] },
      { name: 'ที่นั่งของคุณ', cards: [
        { name: 'ข้างเธอ', note: 'ไม่ต้องพูดอะไร', cost: 0, minutes: 20, effects: { heart: 5 } },
        { name: 'โต๊ะถัดไป', note: 'เห็นกันตลอด', cost: 0, minutes: 20, effects: { heart: 3, role: 1 } },
        { name: 'ตรงข้ามเขา', note: 'ดูเหมือนมาหาเรื่อง', cost: 0, minutes: 20, effects: { pressure: 5 } },
      ] },
      { name: 'หลังเซ็นเสร็จ', cards: [
        { name: 'เดินเลียบทะเลเงียบๆ', note: 'ไกลเท่าที่เธออยากเดิน', cost: 0, minutes: 40, effects: { heart: 5 } },
        { name: 'กลับไปทำงานต่อ', note: 'เธอจะเสนอเอง', cost: 0, minutes: 10, effects: { role: 4 } },
        { name: 'ฉลอง', note: 'ยังเร็วไปไหม', cost: 220, minutes: 40, effects: { role: 2, pressure: 4 } },
      ] },
    ],
  },
  'ledger-jane': {
    title: 'ไล่บัญชีห้าปี', brief: 'หาลูกค้าคนแรก จากตัวเลขที่ไม่มีใครดู', budget: 300, minutes: 90,
    slots: [
      { name: 'เริ่มจาก', cards: [
        { name: 'ค่าเช่าตึก', note: 'น่าเบื่อที่สุด เลยไม่มีใครเช็ก', cost: 0, minutes: 30, effects: { heart: 3, role: 2 } },
        { name: 'สมุดนัดเล่มแรก', note: 'ลายมือเธอตอนยังมีหวัง', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'จ้างนักสืบ', note: 'แพงและเสียงดัง', cost: 290, minutes: 20, effects: { role: 2, pressure: 6 } },
      ] },
      { name: 'กลางดึก', cards: [
        { name: 'ข้าวต้มสองถ้วย', note: 'เธอลืมกินตั้งแต่เที่ยง', cost: 100, minutes: 20, effects: { heart: 5 } },
        { name: 'กาแฟดำแก้วที่สี่', note: 'เธอขอมา', cost: 60, minutes: 10, effects: { role: 4 } },
        { name: 'ปิดไฟไล่เธอกลับ', note: 'ได้ผล แต่เธอไม่ชอบ', cost: 0, minutes: 0, effects: { pressure: 6 } },
      ] },
      { name: 'ถ้าเจอชื่อ', cards: [
        { name: 'บอกเธอเบาๆ', note: 'แล้วรอ', cost: 0, minutes: 20, effects: { heart: 5 } },
        { name: 'ทำสรุปหนึ่งหน้า', note: 'รูปแบบที่เธอคุ้น', cost: 0, minutes: 30, effects: { role: 5 } },
        { name: 'ไปหาเขาก่อนคนเดียว', note: 'ข้ามหน้าเธอ', cost: 0, minutes: 30, effects: { pressure: 7 } },
      ] },
    ],
  },
  'lonely-khwankhao': {
    title: 'การทดลองข้อสอง', brief: 'ทำคนเดียว โดยมีคุณอยู่ห่างสามโต๊ะ', budget: 500, minutes: 90,
    slots: [
      { name: 'กิจกรรม', cards: [
        { name: 'ดูหนังเรื่องเศร้า', note: 'ที่นั่งคนละแถว', cost: 180, minutes: 40, effects: { heart: 3 } },
        { name: 'คาราโอเกะห้องเล็ก', note: 'ห้องติดกัน ผนังบาง', cost: 200, minutes: 40, effects: { heart: 4, role: 1 } },
        { name: 'นั่งในสวนเฉยๆ', note: 'ข้อมูลน้อยไปหน่อย', cost: 0, minutes: 30, effects: { heart: 2, role: 2 } },
      ] },
      { name: 'สัญญาณฉุกเฉิน', cards: [
        { name: 'โบกมือ', note: 'ไม่ผิดระเบียบ', cost: 0, minutes: 10, effects: { heart: 5 } },
        { name: 'ข้อความตัวเลข 1-10', note: 'เป็นวิทยาศาสตร์ดี', cost: 0, minutes: 10, effects: { role: 4 } },
        { name: 'ไม่มีสัญญาณ', note: 'ผลจะแม่นที่สุด', cost: 0, minutes: 0, effects: { role: 2, pressure: 4 } },
      ] },
      { name: 'หลังทดลอง', cards: [
        { name: 'ให้เธอเล่าก่อน', note: 'ยังไม่ต้องสรุป', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'กรอกแบบฟอร์มทันที', note: 'ความจำยังสด', cost: 0, minutes: 20, effects: { role: 5 } },
        { name: 'ถามว่ารู้สึกยังไงทุกห้านาที', note: 'ละเอียดเกินไป', cost: 0, minutes: 40, effects: { pressure: 8 } },
      ] },
    ],
  },
  'tape-khwankhao': {
    title: 'บ่ายฟังเทป', brief: 'ฟังเสียงยายโดยไม่พูดทับ', budget: 300, minutes: 90,
    slots: [
      { name: 'ที่ฟัง', cards: [
        { name: 'ครัวบ้านยาย', note: 'กระทะยังแขวนอยู่', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'ห้องสมุด', note: 'ต้องใช้หูฟังคนละข้าง', cost: 0, minutes: 30, effects: { role: 3, heart: 2 } },
        { name: 'สตูดิโออัดเสียง', note: 'เสียงชัดมาก บรรยากาศไม่มี', cost: 280, minutes: 30, effects: { role: 4, pressure: 3 } },
      ] },
      { name: 'ของกิน', cards: [
        { name: 'ผัดผักบุ้งตามเสียงในเทป', note: 'ยายบอกสูตรไว้ม้วนห้า', cost: 80, minutes: 30, effects: { heart: 5 } },
        { name: 'ขนมซื้อจากตลาด', note: 'ง่ายดี', cost: 100, minutes: 10, effects: { heart: 2 } },
        { name: 'ไม่กินอะไร', note: 'กลัวเปื้อนเทป', cost: 0, minutes: 0, effects: { role: 3 } },
      ] },
      { name: 'ถ้าเธอร้องไห้', cards: [
        { name: 'กดหยุดเทป แล้วรอ', note: 'ให้เธอเป็นคนกดต่อ', cost: 0, minutes: 20, effects: { heart: 5 } },
        { name: 'เปลี่ยนไปม้วนตลกๆ', note: 'ม้วนสามยายด่าไก่', cost: 0, minutes: 20, effects: { heart: 4 } },
        { name: 'ชวนคุยเรื่องวิทยานิพนธ์', note: 'เธอจะเก่งขึ้นมาทันที', cost: 0, minutes: 20, effects: { role: 5, pressure: 3 } },
      ] },
    ],
  },
  'archive-khwankhao': {
    title: 'ตามหาหมายเลขเจ็ด', brief: 'ค้นโดยไม่ทำให้เจ้าของคำตอบอับอาย', budget: 300, minutes: 90,
    slots: [
      { name: 'แหล่งข้อมูล', cards: [
        { name: 'กล่องโครงการนำร่อง', note: 'ฝุ่นหนามาก', cost: 0, minutes: 40, effects: { heart: 3, role: 1 } },
        { name: 'ถามอาจารย์ที่ปรึกษา', note: 'ต้องนัดล่วงหน้า', cost: 0, minutes: 30, effects: { role: 4 } },
        { name: 'ติดประกาศตามหา', note: 'ทุกคนจะเห็น', cost: 120, minutes: 20, effects: { pressure: 8 } },
      ] },
      { name: 'ระหว่างค้น', cards: [
        { name: 'นับบันไดหอสมุดไปด้วยกัน', note: 'สี่สิบเอ็ดขั้น', cost: 0, minutes: 20, effects: { heart: 5 } },
        { name: 'แบ่งกันคนละกล่อง', note: 'เร็วเป็นสองเท่า', cost: 0, minutes: 20, effects: { role: 4 } },
        { name: 'ซื้อกาแฟมาฝาก', note: 'ร้านหน้าหอสมุด', cost: 120, minutes: 10, effects: { heart: 4 } },
      ] },
      { name: 'ถ้าเจอชื่อ', cards: [
        { name: 'ให้ซานาเอะอ่านก่อน', note: 'เธอเริ่มเรื่องนี้', cost: 0, minutes: 20, effects: { heart: 5 } },
        { name: 'ติดต่อเจ้าตัวทันที', note: 'ไม่รอช้า', cost: 0, minutes: 20, effects: { role: 3, pressure: 4 } },
        { name: 'ปิดซองไว้ก่อน', note: 'คิดดีๆ แล้วค่อยเปิด', cost: 0, minutes: 10, effects: { heart: 3, role: 1 } },
      ] },
    ],
  },
  'repair-rin': {
    title: 'คืนซ่อมเรือนที่ยี่สิบ', brief: 'เธอจ้างให้มานั่งอยู่ด้วย เตรียมอะไรไปบ้าง', budget: 400, minutes: 90,
    slots: [
      { name: 'ของที่ถือไป', cards: [
        { name: 'ข้าวกล่องสองชุด', note: 'เผื่อเธอลืมกินอีก', cost: 140, minutes: 20, effects: { heart: 4 } },
        { name: 'ชุดเครื่องมือใหม่', note: 'เธอมีของที่ดีกว่านี้อยู่แล้ว', cost: 390, minutes: 10, effects: { role: 4, pressure: 3 } },
        { name: 'มือเปล่า', note: 'แค่ไปให้ตรงเวลา', cost: 0, minutes: 10, effects: { heart: 2 } },
      ] },
      { name: 'ที่นั่ง', cards: [
        { name: 'ข้างโคมไฟ', note: 'ช่วยส่องได้ ไม่บังมือ', cost: 0, minutes: 30, effects: { heart: 4 } },
        { name: 'ตรงข้ามเธอ', note: 'เห็นหน้าชัด เธอก็เห็นคุณ', cost: 0, minutes: 30, effects: { role: 3, pressure: 3 } },
        { name: 'หน้าร้าน', note: 'เผื่อมีลูกค้า', cost: 0, minutes: 30, effects: { role: 3 } },
      ] },
      { name: 'ถ้าเธอเงียบ', cards: [
        { name: 'เงียบด้วย', note: 'ร้านนี้มีเสียงพอแล้ว', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'ชวนคุยเรื่องลูกค้า', note: 'ปลอดภัย', cost: 0, minutes: 30, effects: { role: 4 } },
        { name: 'ถามเรื่องพ่อ', note: 'เธออาจยังไม่พร้อม', cost: 0, minutes: 40, effects: { heart: 1, pressure: 7 } },
      ] },
    ],
  },
  'stakeout-rin': {
    title: 'แผนดักรอวันพุธ', brief: 'หาคำตอบโดยไม่ทำให้ใครตกใจ', budget: 500, minutes: 90,
    slots: [
      { name: 'จุดเฝ้า', cards: [
        { name: 'รถรางเที่ยวแรก', note: 'คนส่งต้องผ่านทางนี้', cost: 40, minutes: 40, effects: { heart: 3 } },
        { name: 'หน้าตู้ไปรษณีย์', note: 'ชัดเจน แต่ถูกเห็นง่าย', cost: 0, minutes: 40, effects: { role: 4 } },
        { name: 'ติดกล้องในร้าน', note: 'เธอต้องทำงานใต้กล้อง', cost: 450, minutes: 20, effects: { role: 3, pressure: 8 } },
      ] },
      { name: 'เสบียง', cards: [
        { name: 'ขนมไข่กับชาร้อน', note: 'กลิ่นเดียวกับในกล่อง', cost: 90, minutes: 10, effects: { heart: 5 } },
        { name: 'กาแฟกระป๋อง', note: 'ตาสว่างแน่นอน', cost: 60, minutes: 10, effects: { role: 3 } },
        { name: 'ไม่ต้องเตรียม', note: 'นักสืบตัวจริงไม่หิว', cost: 0, minutes: 0, effects: { pressure: 2, role: 2 } },
      ] },
      { name: 'ถ้าเจอตัว', cards: [
        { name: 'ให้รินตัดสินใจ', note: 'เรื่องนี้เป็นของเธอ', cost: 0, minutes: 30, effects: { heart: 5 } },
        { name: 'เข้าไปถามทันที', note: 'เร็วและตรง', cost: 0, minutes: 20, effects: { role: 3, pressure: 5 } },
        { name: 'ตามไปห่างๆ', note: 'ได้ข้อมูลครบก่อน', cost: 0, minutes: 40, effects: { role: 4, heart: 1 } },
      ] },
    ],
  },
  'festival-rin': {
    title: 'แผนคืนงานเรือกระดาษ', brief: 'วางให้ครบทุกข้อ ส่วนจะเป็นไปตามนี้ไหมเป็นอีกเรื่อง', budget: 900, minutes: 90,
    slots: [
      { name: 'ชุดเข้าคู่', cards: [
        { name: 'ชุดผ้าทอสีคราม', note: 'เข้ากับนาฬิกาพกของเธอ', cost: 400, minutes: 20, effects: { role: 4, heart: 2 } },
        { name: 'เสื้อยืดงานวัด', note: 'ถูกและลุยได้', cost: 160, minutes: 10, effects: { heart: 3 } },
        { name: 'ชุดเต็มยศ', note: 'สวยมาก ขยับไม่ได้', cost: 650, minutes: 40, effects: { role: 7, pressure: 5 } },
      ] },
      { name: 'ก่อนขึ้นเวที', cards: [
        { name: 'ซ้อมคำตอบรอบสุดท้าย', note: 'แม่นยำทุกวินาที', cost: 0, minutes: 30, effects: { role: 6, pressure: 3 } },
        { name: 'กินขนมไข่', note: 'ซื้อสองถุง เผื่อพ่อเธอด้วย', cost: 80, minutes: 20, effects: { heart: 5 } },
        { name: 'เดินดูเรือของคนอื่น', note: 'สืบราชการลับ', cost: 0, minutes: 20, effects: { heart: 3, role: 2 } },
      ] },
      { name: 'กระดาษทำเรือ', cards: [
        { name: 'ใบเสร็จเก่า', note: 'มีเหลือเยอะ จมไวแน่', cost: 0, minutes: 20, effects: { heart: 5 } },
        { name: 'กระดาษไขอย่างดี', note: 'กันน้ำ ตามตำรา', cost: 120, minutes: 20, effects: { role: 4 } },
        { name: 'ให้ช่างทำให้', note: 'สวย แต่ไม่ใช่ของเรา', cost: 300, minutes: 10, effects: { role: 5, pressure: 2 } },
      ] },
    ],
  },
  'practice-mina': {
    title: 'ซ้อมเดต: มินะ', brief: 'ตลาดกลางคืนริมทะเล ไม่ให้เกินงบและเวลา', budget: 700, minutes: 90,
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
