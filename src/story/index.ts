import type { Story } from '../engine/types';
import { commonMina } from './common-mina';
import { commonRin } from './common-rin';
import { rinBlack, rinBlackEndings } from './rin-black';
import { rinBlue, rinBlueEndings } from './rin-blue';
import { rinPink, rinPinkEndings } from './rin-pink';

export const story: Story = { start: 'day1-office', scenes: [...commonRin, ...commonMina, ...rinPink, ...rinBlue, ...rinBlack], endings: [...rinPinkEndings, ...rinBlueEndings, ...rinBlackEndings], routes: { 'rin-pink': 'rp1', 'rin-blue': 'rb1', 'rin-black': 'rk1' } };
