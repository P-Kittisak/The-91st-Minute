// Films the real game frame by frame. Usage: node trailer/capture.mjs [segment ...] [--still]
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, FPS } from './browser.mjs';

const OUT = new URL('./output/', import.meta.url);
const cafe = { bg: 'cafe', music: 'date', show: { who: 'rin', outfit: 'date', face: 'neutral' } };
const click = (sel, nth = 0) => (page) => page.evaluate(([s, n]) => document.querySelectorAll(s)[n].click(), [sel, nth]);
const items = [['คำถามนอกบท', '1 ข้อ'], ['ความเงียบ', '40 วินาที ไม่คิดเงิน'], ['นาทีที่ 91', 'ไม่มีราคา']].map(([label, note]) => ({ label, note }));

/** from: seconds of play before filming starts. length: seconds of film. speed: below 1 is slow motion. acts: [film second, action]. */
const BAR = 240 / 88;
const SEGMENTS = {
  plan: { from: 0.4, length: 2 * BAR, view: [1280, 720], css: '.layer { justify-items: end; padding-right: 3.2rem; } .plan { width: 52rem; margin-top: 0; max-height: 94dvh; } .plan .scroll { overflow: hidden; }',
    start: { scene: 'day1-office', kind: 'plan', look: { bg: 'office', music: 'office' } },
    acts: [[1.36, click('.plan fieldset:nth-of-type(1) .card', 0)], [2.39, click('.plan fieldset:nth-of-type(2) .card', 1)], [3.41, click('.plan fieldset:nth-of-type(3) .card', 1)]] },
  silence: { from: 5.6, length: 3 * BAR, view: [1024, 576], start: { scene: 'day1-cafe', kind: 'choice', nth: 1, look: cafe }, acts: [] },
  chat: { from: 0.3, length: 3 * BAR, speed: 0.68, view: [800, 450], css: '.layer:has(.phone) { padding-right: 4rem; } .phone { width: 22rem; } .draft { color: #16243f; font-size: 1.15rem; }',
    start: { scene: 'day1-receipt', kind: 'chat', look: { bg: 'office', music: 'night' } }, acts: [] },
  receipt: { from: 0, length: 2 * BAR, view: [1152, 648], css: '.layer { justify-items: end; padding-right: 9rem; } .slip footer { visibility: hidden; height: 0; margin: 0; } .slip canvas { max-height: 88dvh; max-width: 32rem; }',
    start: { scene: 'day1-receipt', kind: 'receipt', look: { bg: 'cafe', music: 'date' }, state: { items, facts: ['rin-lost-time'] } }, acts: [] },
};

async function film(browser, name, still) {
  const s = SEGMENTS[name];
  const context = await browser.newContext({ viewport: { width: s.view[0], height: s.view[1] }, deviceScaleFactor: 1920 / s.view[0] });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(name, 'ERROR', e.message));
  await page.addInitScript(() => localStorage.setItem('minute91.settings', JSON.stringify({ clean: true, vibrate: false })));
  await page.goto('http://127.0.0.1:5191/trailer/stage.html');
  await page.waitForFunction(() => window.ready);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.evaluate((x) => window.start(x), s.start);
  // Filming only: no toolbar, no keyboard focus ring, and the panel moved aside for the caption.
  await page.addStyleTag({ content: `.tools, .clock { display: none !important; } :focus-visible { outline: none !important; } ${s.css ?? ''}` });
  await page.waitForLoadState('networkidle');
  const dir = new URL(`${name}/`, OUT);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const acts = [...s.acts];
  const speed = s.speed ?? 1, ms = 1000 / FPS * speed;
  const first = Math.round(s.from * FPS / speed), total = first + Math.round(s.length * FPS);
  for (let f = 0; f < total; f++) {
    while (acts.length && f >= first + acts[0][0] * FPS) await acts.shift()[1](page);
    await page.clock.runFor(Math.round((f + 1) * ms) - Math.round(f * ms));
    await page.evaluate((m) => window.tick(m), ms);
    if (f >= first && (!still || (f - first) % 30 === 15)) {
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
      await page.screenshot({ path: new URL(`${String(f - first).padStart(4, '0')}.jpg`, dir).pathname.slice(1).replaceAll('%20', ' '), type: 'jpeg', quality: 94 });
    }
  }
  const sounds = (await page.evaluate(() => window.sounds)).map((x) => ({ ...x, at: +((x.at - s.from) / speed).toFixed(3) }));
  writeFileSync(new URL(`${name}.json`, OUT), JSON.stringify(sounds, null, 1));
  console.log(name, total - first, 'frames', sounds.filter((x) => x.kind === 'voice'));
  await context.close();
}

const args = process.argv.slice(2);
const still = args.includes('--still');
const names = args.filter((a) => !a.startsWith('--'));
const browser = await launch();
await Promise.all((names.length ? names : Object.keys(SEGMENTS)).map((n) => film(browser, n, still)));
await browser.close();
