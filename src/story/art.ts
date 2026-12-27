import type { Face, Heroine, Outfit, Tone } from '../engine/types';

const ALL: Face[] = ['neutral', 'smile', 'shy', 'sad', 'surprised', 'annoyed', 'laugh', 'serious'];

/** Which finished sprites exist in public/art/sprites, as who-outfit-face.webp. */
export const SPRITES: Record<Heroine, Partial<Record<Outfit, Face[]>>> = {
  rin: { work: ALL, date: ALL, festival: ALL },
  mina: { work: ALL, date: ALL, festival: ALL },
  khwankhao: { work: ALL, date: ALL, festival: ALL },
  jane: { work: ALL, date: ALL, festival: ALL },
  nuan: { work: ALL, date: ALL, festival: ALL },
};

/** The nearest picture to stand in while a face is not drawn yet. */
const NEAR: Record<Face, Face[]> = {
  neutral: ['serious', 'smile'], smile: ['laugh', 'neutral'], shy: ['smile', 'neutral'], sad: ['serious', 'neutral'],
  surprised: ['neutral', 'smile'], annoyed: ['serious', 'neutral'], laugh: ['smile', 'neutral'], serious: ['neutral', 'smile'],
};

export function spriteFile(who: Heroine, outfit: Outfit, face: Face): string {
  const dressed = SPRITES[who][outfit] ? outfit : 'work';
  const faces = SPRITES[who][dressed] ?? [];
  const pick = [face, ...NEAR[face]].find((f) => faces.includes(f)) ?? faces[0];
  if (!pick) throw new Error(`No sprite for ${who}`);
  return `sprites/${who}-${dressed}-${pick}.webp`;
}

/** Faces that already laugh with both eyes shut have nothing to blink. */
const SHUT: Partial<Record<Heroine, Face[]>> = { khwankhao: ['laugh'], jane: ['laugh'] };

/** The same face with the eyes closed, laid over the sprite for a blink. Heads match in every outfit. */
export const lidsFile = (who: Heroine, face: Face): string | null => (SHUT[who]?.includes(face) ? null : `lids/${who}-${face}.webp`);

/** The round picture shown beside her name in chats. */
export const avatarFile = (who: Heroine): string => `avatars/${who}.webp`;

/** hint nudges the player towards a picture they have not found, without giving the scene away. */
export interface Picture { id: string; who: Heroine; tone: Tone; title: string; hint: string }

/** Full-screen pictures in public/art/cg, in gallery order. */
export const PICTURES: Picture[] = [
  { id: 'rin-pink', who: 'rin', tone: 'pink', title: 'ก๋วยเตี๋ยวหลังแผนพัง', hint: 'ตอนเขียนแผนบรรทัดสุดท้าย เขียนสิ่งที่คุณอยากให้เป็นจริง' },
  { id: 'rin-blue', who: 'rin', tone: 'blue', title: 'สิบเก้าเรือนที่เดินไม่ตรงกัน', hint: 'บอกเธอว่าครั้งหน้าคุณอยากมาเอง ไม่ต้องมีใครจ้าง' },
  { id: 'rin-black', who: 'rin', tone: 'black', title: 'ประตูตอนสี่โมงห้าสิบสอง', hint: 'เหลืออีกสองนาที ลองเป็นคนที่มารับเธอ' },
  { id: 'mina-pink', who: 'mina', tone: 'pink', title: 'ดาดฟ้ากับถ้วยขวัญใจคนดู', hint: 'ถึงเวลาเพิ่มกฎข้อที่สาม แล้วเลิกแกล้ง' },
  { id: 'mina-blue', who: 'mina', tone: 'blue', title: 'ลึกแค่ข้อเท้า', hint: 'ไม่ต้องชวนลงน้ำ แค่ขอนั่งข้างๆ' },
  { id: 'mina-black', who: 'mina', tone: 'black', title: 'หลังเจ็ดวินาทีสุดท้าย', hint: 'บางคลิปแค่ดูไปด้วยกันก็พอ ไม่ต้องพูดอะไร' },
  { id: 'khwankhao-pink', who: 'khwankhao', tone: 'pink', title: 'เค้กหนึ่งชิ้น ส้อมสองคัน', hint: 'กลุ่มควบคุมก็ลาออกได้ ถ้ากล้าข้ามถนน' },
  { id: 'khwankhao-blue', who: 'khwankhao', tone: 'blue', title: 'เทปม้วนสุดท้ายของยาย', hint: 'เธอจะกดปุ่มหรือไม่ก็ได้ ขอแค่คุณยังอยู่ตรงนั้น' },
  { id: 'khwankhao-black', who: 'khwankhao', tone: 'black', title: 'กาแฟกับหมายเลขเจ็ด', hint: 'ลองเสนอบรรทัดใหม่ให้งานวิจัยของเธอ' },
  { id: 'jane-pink', who: 'jane', tone: 'pink', title: 'ใบลาที่ต้องมีคนเซ็น', hint: 'นัดเจ้านายในฐานะคนธรรมดา' },
  { id: 'jane-blue', who: 'jane', tone: 'blue', title: 'แก้กฎด้วยดินสอ', hint: 'ปลดหรือไม่ปลดก็ได้ บอกเธอว่าคุณชอบทั้งสองแบบ' },
  { id: 'jane-black', who: 'jane', tone: 'black', title: 'ใบเสร็จที่ปะด้วยเทปใส', hint: 'อยู่ช่วยปิดออฟฟิศสักคืน โดยไม่ลงเวลา' },
  { id: 'nuan-pink', who: 'nuan', tone: 'pink', title: 'รถไม่ได้เสียแล้ว', hint: 'ภาวนาให้ช่างมาช้าที่สุด' },
  { id: 'nuan-blue', who: 'nuan', tone: 'blue', title: 'ข้าวสองกล่องจากบ้านปลายราง', hint: 'รอที่ป้าย เพราะอยากรอ ไม่ใช่เพราะต้องรอ' },
  { id: 'nuan-black', who: 'nuan', tone: 'black', title: 'ผู้โดยสารหนึ่งคน รอคนขับ', hint: 'ขึ้นรถเที่ยวสุดท้าย แล้วอย่าเพิ่งลง' },
];

/** Place names for the save list. */
export const PLACES: Record<string, string> = {
  office: 'ออฟฟิศ', cafe: 'คาเฟ่ริมทางรถราง', clockshop: 'ร้านนาฬิกา', pier: 'ท่าเรือ', nightmarket: 'ตลาดกลางคืน', pool: 'สระว่ายน้ำ',
  beach: 'ชายหาด', tram: 'รถราง', tramnight: 'รถรางเที่ยวดึก', rooftop: 'ดาดฟ้า', pavilion: 'ศาลากลางสระบัว',
};
