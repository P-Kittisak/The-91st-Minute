import type { Story } from '../engine/types';
import { commonMina } from './common-mina';
import { commonRin } from './common-rin';
import { rinPink, rinPinkEndings } from './rin-pink';

export const story: Story = { start: 'day1-office', scenes: [...commonRin, ...commonMina, ...rinPink], endings: [...rinPinkEndings], routes: { 'rin-pink': 'rp1' } };
