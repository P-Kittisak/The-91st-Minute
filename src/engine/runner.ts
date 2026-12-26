import { applyEffects, meets, newState, type GameState } from './state';
import type { Effects, Heroine, Option, Scene, Step, Story, Tone } from './types';

/** Steps the player sees or answers; the rest run silently on the way to them. */
export type Stop = Exclude<Step, { kind: 'apply' | 'branch' | 'goto' }>;

export class Runner {
  private readonly scenes: Map<string, Scene>;

  constructor(readonly story: Story, public state: GameState = newState(story.start)) {
    this.scenes = new Map(story.scenes.map((s) => [s.id, s]));
  }

  get scene(): Scene {
    const scene = this.scenes.get(this.state.scene);
    if (!scene) throw new Error(`Unknown scene: ${this.state.scene}`);
    return scene;
  }

  /** The current stop, after running any silent steps before it. */
  current(): Stop {
    for (let guard = 0; guard < 1000; guard++) {
      const step = this.scene.steps[this.state.step];
      if (!step) throw new Error(`Scene ${this.state.scene} ends without going anywhere`);
      if (step.kind === 'apply') {
        this.state = applyEffects(this.state, step.effects);
        this.state.step++;
      } else if (step.kind === 'goto') {
        this.jump(step.scene);
      } else if (step.kind === 'branch') {
        this.jump(step.when.find((w) => meets(this.state, w.if))?.goto ?? step.otherwise);
      } else if (step.kind === 'say' && !meets(this.state, step.if)) {
        this.state = { ...this.state, step: this.state.step + 1 };
      } else {
        return step;
      }
    }
    throw new Error(`Endless loop at scene ${this.state.scene}`);
  }

  next(): void {
    this.state = { ...this.state, step: this.state.step + 1 };
  }

  jump(scene: string): void {
    this.state = { ...this.state, scene, step: 0 };
  }

  options(): Option[] {
    const step = this.current();
    return step.kind === 'choice' ? step.options.filter((o) => meets(this.state, o.if)) : [];
  }

  choose(option: { effects?: Effects; goto?: string }): void {
    this.state = applyEffects(this.state, option.effects);
    if (option.goto) this.jump(option.goto);
    else this.next();
  }

  staySilent(): void {
    const step = this.current();
    if (step.kind !== 'choice' || !step.timer) throw new Error('This choice has no timer');
    this.choose(step.timer.silence);
  }

  /** Each route starts from the same meters, so replaying one is fair. */
  startRoute(heroine: Heroine, tone: Tone): void {
    const scene = this.story.routes[`${heroine}-${tone}`];
    if (!scene) throw new Error(`Route ${heroine}-${tone} is not written yet`);
    this.state = { ...this.state, heroine, tone, scene, step: 0 };
  }

  closeReceipt(): void {
    this.state = { ...this.state, items: [], step: this.state.step + 1 };
  }
}
