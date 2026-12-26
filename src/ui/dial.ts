const NS = 'http://www.w3.org/2000/svg';

/** The title clock: 90 white marks for the paid minutes and one brass mark after them. */
export function dial(): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('class', 'dial');
  svg.setAttribute('aria-hidden', 'true');
  const mark = (angle: number, inner: number, outer: number, name: string) => {
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', '100'); line.setAttribute('x2', '100');
    line.setAttribute('y1', String(100 - outer)); line.setAttribute('y2', String(100 - inner));
    line.setAttribute('transform', `rotate(${angle} 100 100)`);
    line.setAttribute('class', name);
    svg.append(line);
  };
  for (let i = 1; i <= 90; i++) mark(i * 3.56, i % 10 ? 91 : 86, 96, i % 10 ? '' : 'major');
  mark(332, 82, 98, 'extra');
  const hand = document.createElementNS(NS, 'line');
  hand.setAttribute('x1', '100'); hand.setAttribute('x2', '100');
  hand.setAttribute('y1', '100'); hand.setAttribute('y2', '16');
  hand.setAttribute('class', 'hand');
  svg.append(hand);
  return svg;
}
