import type { Story } from '../engine/types';
import { commonMina } from './common-mina';
import { commonRin } from './common-rin';

export const story: Story = { start: 'day1-office', scenes: [...commonRin, ...commonMina], endings: [], routes: {} };
