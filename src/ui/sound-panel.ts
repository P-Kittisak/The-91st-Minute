import { sound, type Bus } from '../audio';
import { h } from './dom';

const LABELS: Record<Bus, string> = { music: 'เพลง', ambience: 'บรรยากาศ', sfx: 'เอฟเฟกต์' };

export function soundButton(): HTMLElement {
  const panel = h('div', { className: 'mixer', hidden: true }, ...(Object.keys(LABELS) as Bus[]).map((bus) => {
    const slider = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(sound.levels[bus]) });
    slider.addEventListener('input', () => sound.setLevel(bus, Number(slider.value)));
    slider.addEventListener('change', () => sound.play('pick'));
    return h('label', {}, LABELS[bus], slider);
  }));
  const button = h('button', { type: 'button', ariaExpanded: 'false', onclick: () => {
    panel.hidden = !panel.hidden;
    button.ariaExpanded = String(!panel.hidden);
  } }, 'เสียง');
  return h('div', { className: 'sound' }, button, panel);
}
