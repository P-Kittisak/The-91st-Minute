// Mixes the soundtrack to trailer/output/sound.f32 (48 kHz stereo). Usage: node trailer/sound.mjs [music|room|sfx|voice]
import { writeFileSync } from 'node:fs';
import { launch } from './browser.mjs';

const browser = await launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.goto('http://127.0.0.1:5191/trailer/sound.html');
await page.waitForFunction(() => window.ready);
const only = process.argv[2];
const data = Buffer.from(await page.evaluate((k) => window.mix(k), only), 'base64');
writeFileSync(new URL(`./output/sound${only ? `-${only}` : ''}.f32`, import.meta.url), data);
console.log((data.length / 8 / 48000).toFixed(2), 's');
await browser.close();
