type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Partial<Omit<HTMLElementTagNameMap[K], 'style'>> & { data?: Record<string, string> } = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  const { data, ...rest } = props;
  Object.assign(el, rest);
  if (data) Object.assign(el.dataset, data);
  el.append(...children.filter((c): c is Node | string => !!c));
  return el;
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
