export type Heroine = 'rin' | 'mina' | 'khwankhao' | 'jane' | 'nuan';
export type Tone = 'pink' | 'blue' | 'black';
export type Speaker = Heroine | 'you' | 'narrator' | 'client';
export type Face = 'neutral' | 'smile' | 'shy' | 'sad' | 'surprised' | 'annoyed' | 'laugh' | 'serious';
export type Outfit = 'work' | 'date' | 'festival';

/** role = performing the script, true = the mask slips. */
export type Voice = 'role' | 'true';

export interface Effects {
  role?: number;
  heart?: number;
  pressure?: number;
  money?: number;
  /** Facts the characters remember. */
  set?: string[];
  /** A line item for the receipt at the end of the date. */
  item?: { label: string; note: string };
}

export interface Condition {
  has?: string[];
  not?: string[];
  heartMin?: number;
  pressureMax?: number;
  roleMin?: number;
}

export interface Say {
  kind: 'say';
  who: Speaker;
  text: string;
  voice?: Voice;
  face?: Face;
  if?: Condition;
}

export interface Stage {
  kind: 'stage';
  bg?: string;
  /** null clears the character from the stage. */
  show?: { who: Heroine; outfit: Outfit; face: Face } | null;
  music?: string;
  cg?: string | null;
}

export interface Option {
  text: string;
  effects?: Effects;
  goto?: string;
  if?: Condition;
}

export interface Choice {
  kind: 'choice';
  options: Option[];
  /** With a timer, saying nothing is an answer of its own. */
  timer?: { seconds: number; silence: Omit<Option, 'text' | 'if'> };
}

export interface Chat {
  kind: 'chat';
  with: Heroine;
  /** erased is typed and deleted on screen before text is sent. */
  messages: { from: 'them' | 'you'; text: string; erased?: string }[];
}

export interface Apply { kind: 'apply'; effects: Effects }
export interface Plan { kind: 'plan'; job: string }
export interface Receipt { kind: 'receipt'; title: string; signed: Heroine; line: string; trueLine: string; trueIf: Condition }
export interface Branch { kind: 'branch'; when: { if: Condition; goto: string }[]; otherwise: string }
export interface Goto { kind: 'goto'; scene: string }
export interface PickRoute { kind: 'pickRoute' }
export interface EndingStep { kind: 'ending'; id: string }

export type Step = Say | Stage | Choice | Chat | Apply | Plan | Receipt | Branch | Goto | PickRoute | EndingStep;

export interface Scene { id: string; title?: string; day?: number; steps: Step[] }

export interface Ending { id: string; heroine: Heroine; tone: Tone; good: boolean; title: string; summary: string }

export interface Story {
  start: string;
  scenes: Scene[];
  endings: Ending[];
  /** First scene of every route, keyed `${heroine}-${tone}`. */
  routes: Partial<Record<`${Heroine}-${Tone}`, string>>;
}
