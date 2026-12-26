import type { Condition, Effects, Heroine, Tone } from './types';

export interface ReceiptItem { label: string; note: string }

export interface GameState {
  scene: string;
  step: number;
  role: number;
  heart: number;
  pressure: number;
  money: number;
  facts: string[];
  items: ReceiptItem[];
  heroine: Heroine | null;
  tone: Tone | null;
}

export const newState = (scene: string): GameState => ({
  scene, step: 0, role: 40, heart: 10, pressure: 0, money: 0,
  facts: [], items: [], heroine: null, tone: null,
});

const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** Pressure dulls every gain of heart, so pushing her never pays. */
export const heartGain = (base: number, pressure: number) =>
  base <= 0 ? base : Math.round(base * (1 - pressure / 100));

export const datePay = (role: number, costs: number) => 1000 + role * 20 - costs;

export function applyEffects(state: GameState, fx: Effects = {}): GameState {
  return {
    ...state,
    role: clamp(state.role + (fx.role ?? 0)),
    heart: clamp(state.heart + heartGain(fx.heart ?? 0, state.pressure)),
    pressure: clamp(state.pressure + (fx.pressure ?? 0)),
    money: state.money + (fx.money ?? 0),
    facts: fx.set ? [...new Set([...state.facts, ...fx.set])] : state.facts,
    items: fx.item ? [...state.items, fx.item] : state.items,
  };
}

export function meets(state: GameState, c?: Condition): boolean {
  if (!c) return true;
  return (c.has ?? []).every((f) => state.facts.includes(f))
    && !(c.not ?? []).some((f) => state.facts.includes(f))
    && state.heart >= (c.heartMin ?? 0)
    && state.pressure <= (c.pressureMax ?? 100)
    && state.role >= (c.roleMin ?? 0);
}
