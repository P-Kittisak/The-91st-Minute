import type { Story } from '../engine/types';
import { commonMina } from './common-mina';
import { commonRin } from './common-rin';
import { khwankhaoEndings, khwankhaoScenes } from './khwankhao';
import { minaBlack, minaBlackEndings } from './mina-black';
import { minaBlue, minaBlueEndings } from './mina-blue';
import { minaPink, minaPinkEndings } from './mina-pink';
import { rinBlack, rinBlackEndings } from './rin-black';
import { rinBlue, rinBlueEndings } from './rin-blue';
import { rinPink, rinPinkEndings } from './rin-pink';

export const story: Story = { start: 'day1-office', scenes: [...commonRin, ...commonMina, ...rinPink, ...rinBlue, ...rinBlack, ...minaPink, ...minaBlue, ...minaBlack, ...khwankhaoScenes], endings: [...rinPinkEndings, ...rinBlueEndings, ...rinBlackEndings, ...minaPinkEndings, ...minaBlueEndings, ...minaBlackEndings, ...khwankhaoEndings], routes: { 'rin-pink': 'rp1', 'rin-blue': 'rb1', 'rin-black': 'rk1', 'mina-pink': 'mp1', 'mina-blue': 'mb1', 'mina-black': 'mk1',
    'khwankhao-pink': 'hp1', 'khwankhao-blue': 'hb1', 'khwankhao-black': 'hk1' } };
