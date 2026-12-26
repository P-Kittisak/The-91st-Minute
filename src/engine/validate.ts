import type { Condition, Story } from './types';

export interface Assets { backgrounds: string[]; cgs: string[]; sprites: string[] }

/** Finds writing mistakes a player would hit: dead ends, missing art, unreachable scenes. */
export function validateStory(story: Story, assets?: Assets): string[] {
  const problems: string[] = [];
  const scenes = new Map(story.scenes.map((s) => [s.id, s]));
  if (scenes.size !== story.scenes.length) problems.push('Two scenes share the same id');
  const links = new Map<string, string[]>();
  const facts = new Set<string>();
  const asked: [string, string][] = [];
  const usedEndings = new Set<string>();

  for (const scene of story.scenes) {
    const out: string[] = [];
    const at = (i: number) => `${scene.id}#${i}`;
    const need = (where: string, c?: Condition) =>
      [...(c?.has ?? []), ...(c?.not ?? [])].forEach((f) => asked.push([where, f]));

    scene.steps.forEach((step, i) => {
      if (step.kind === 'say') {
        need(at(i), step.if);
        if (!step.text.trim()) problems.push(`${at(i)}: empty line`);
      }
      if (step.kind === 'apply') step.effects.set?.forEach((f) => facts.add(f));
      if (step.kind === 'goto') out.push(step.scene);
      if (step.kind === 'receipt') need(at(i), step.trueIf);
      if (step.kind === 'ending') usedEndings.add(step.id);
      if (step.kind === 'pickRoute') out.push(...Object.values(story.routes));
      if (step.kind === 'branch') {
        step.when.forEach((w) => { need(at(i), w.if); out.push(w.goto); });
        out.push(step.otherwise);
      }
      if (step.kind === 'choice') {
        if (!step.options.some((o) => !o.if)) problems.push(`${at(i)}: every option has a condition, so the player can get stuck`);
        [...step.options, ...(step.timer ? [step.timer.silence] : [])].forEach((o) => {
          o.effects?.set?.forEach((f) => facts.add(f));
          if (o.goto) out.push(o.goto);
        });
        step.options.forEach((o) => need(at(i), o.if));
      }
      if (assets && step.kind === 'stage') {
        if (step.bg && !assets.backgrounds.includes(step.bg)) problems.push(`${at(i)}: missing background ${step.bg}`);
        if (step.cg && !assets.cgs.includes(step.cg)) problems.push(`${at(i)}: missing picture ${step.cg}`);
        const s = step.show;
        if (s && !assets.sprites.includes(`${s.who}-${s.outfit}`)) problems.push(`${at(i)}: missing sprite ${s.who}-${s.outfit}`);
      }
    });

    const last = scene.steps.at(-1);
    const leaves = last && (['goto', 'branch', 'ending', 'pickRoute'].includes(last.kind)
      || (last.kind === 'choice' && last.options.every((o) => o.goto) && (!last.timer || !!last.timer.silence.goto)));
    if (!leaves) problems.push(`${scene.id}: ends without going anywhere`);
    links.set(scene.id, out);
  }

  for (const [from, targets] of links) {
    for (const t of targets) if (!scenes.has(t)) problems.push(`${from}: goes to unknown scene ${t}`);
  }
  for (const [where, f] of asked) if (!facts.has(f)) problems.push(`${where}: asks about "${f}", which nothing sets`);

  const seen = new Set<string>();
  const queue = [story.start];
  while (queue.length) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...(links.get(id) ?? []));
  }
  for (const id of scenes.keys()) if (!seen.has(id)) problems.push(`${id}: no path leads here`);
  for (const id of usedEndings) if (!story.endings.some((e) => e.id === id)) problems.push(`Ending ${id} is not in the list`);
  for (const e of story.endings) if (!usedEndings.has(e.id)) problems.push(`Ending ${e.id} is never used`);
  return problems;
}
