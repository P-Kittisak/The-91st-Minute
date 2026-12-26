import type { Story } from '../engine/types';
import { commonMina } from './common-mina';
import { commonRin } from './common-rin';
import { janeEndings, janeScenes } from './jane';
import { khwankhaoEndings, khwankhaoScenes } from './khwankhao';
import { minaBlack, minaBlackEndings } from './mina-black';
import { minaBlue, minaBlueEndings } from './mina-blue';
import { minaPink, minaPinkEndings } from './mina-pink';
import { nuanEndings, nuanScenes } from './nuan';
import { rinBlack, rinBlackEndings } from './rin-black';
import { rinBlue, rinBlueEndings } from './rin-blue';
import { rinPink, rinPinkEndings } from './rin-pink';

export const story: Story = { start: 'day1-office', scenes: [...commonRin, ...commonMina, ...rinPink, ...rinBlue, ...rinBlack, ...minaPink, ...minaBlue, ...minaBlack, ...khwankhaoScenes, ...janeScenes, ...nuanScenes], endings: [...rinPinkEndings, ...rinBlueEndings, ...rinBlackEndings, ...minaPinkEndings, ...minaBlueEndings, ...minaBlackEndings, ...khwankhaoEndings, ...janeEndings, ...nuanEndings], routes: { 'rin-pink': 'rp1', 'rin-blue': 'rb1', 'rin-black': 'rk1', 'mina-pink': 'mp1', 'mina-blue': 'mb1', 'mina-black': 'mk1',
    'khwankhao-pink': 'hp1', 'khwankhao-blue': 'hb1', 'khwankhao-black': 'hk1',
    'jane-pink': 'jp1', 'jane-blue': 'jb1', 'jane-black': 'jk1',
    'nuan-pink': 'np1', 'nuan-blue': 'nb1', 'nuan-black': 'nk1' } };
