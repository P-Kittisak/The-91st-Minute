import type { Face, Heroine, Outfit } from '../engine/types';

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

/** The round picture shown beside her name in chats. */
export const avatarFile = (who: Heroine): string => `avatars/${who}.webp`;

export interface Picture { id: string; title: string }

/** Full-screen pictures in public/art/cg, in gallery order. */
export const PICTURES: Picture[] = [
  { id: 'rin-pink', title: 'ก๋วยเตี๋ยวหลังแผนพัง' },
  { id: 'rin-blue', title: 'สิบเก้าเรือนที่เดินไม่ตรงกัน' },
  { id: 'rin-black', title: 'ประตูตอนสี่โมงห้าสิบสอง' },
  { id: 'mina-pink', title: 'ดาดฟ้ากับถ้วยขวัญใจคนดู' },
  { id: 'mina-blue', title: 'ลึกแค่ข้อเท้า' },
  { id: 'mina-black', title: 'หลังเจ็ดวินาทีสุดท้าย' },
  { id: 'khwankhao-pink', title: 'เค้กหนึ่งชิ้น ส้อมสองคัน' },
  { id: 'khwankhao-blue', title: 'เทปม้วนสุดท้ายของยาย' },
  { id: 'khwankhao-black', title: 'กาแฟกับหมายเลขเจ็ด' },
  { id: 'jane-pink', title: 'ใบลาที่ต้องมีคนเซ็น' },
  { id: 'jane-blue', title: 'แก้กฎด้วยดินสอ' },
  { id: 'jane-black', title: 'ใบเสร็จที่ปะด้วยเทปใส' },
  { id: 'nuan-pink', title: 'รถไม่ได้เสียแล้ว' },
  { id: 'nuan-blue', title: 'ข้าวสองกล่องจากบ้านปลายราง' },
  { id: 'nuan-black', title: 'ผู้โดยสารหนึ่งคน รอคนขับ' },
];
