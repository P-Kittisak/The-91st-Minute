// Renders the clip. Usage: node trailer/render.mjs [--at 1,5,12.3]      (stills only: trailer/output/at-*.jpg)
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, FPS } from './browser.mjs';

const OUT = fileURLToPath(new URL('./output/', import.meta.url));
const i = process.argv.indexOf('--at');
const stills = i > 0 ? process.argv[i + 1].split(',').map(Number) : null;
const browser = await launch();
async function open() {
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto('http://127.0.0.1:5191/trailer/index.html');
  await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
  return page;
}
const shoot = async (page, t, path) => { await page.evaluate((x) => window.render(x), t); await page.screenshot({ path, type: 'jpeg', quality: 95 }); };
if (stills) {
  const page = await open();
  for (const t of stills) await shoot(page, t, `${OUT}at-${t}.jpg`);
} else {
  const dir = `${OUT}frames/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const first = await open();
  const total = Math.floor(await first.evaluate(() => window.TOTAL) * FPS);
  let next = 0;
  const work = async (page) => { while (next < total) { const f = next++; await shoot(page, f / FPS, `${dir}${String(f).padStart(5, '0')}.jpg`); } };
  await Promise.all([work(first), ...Array.from({ length: 6 }, async () => work(await open()))]);
  console.log(total, 'frames', (total / FPS).toFixed(1), 's');
}
await browser.close();
