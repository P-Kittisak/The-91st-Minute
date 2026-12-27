// Playwright is not a dependency of the game; any copy that npx has fetched will do.
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

export const FPS = 30;
export async function launch() {
  const cache = join(process.env.LOCALAPPDATA ?? '', 'npm-cache', '_npx');
  const found = (existsSync(cache) ? readdirSync(cache) : []).map((d) => join(cache, d, 'node_modules', 'playwright-core')).filter((p) => existsSync(p));
  for (const p of found) {
    try { return await createRequire(import.meta.url)(p).chromium.launch(); } catch { /* its browser is not installed */ }
  }
  return createRequire(import.meta.url)(found[0] ?? 'playwright-core').chromium.launch({ channel: 'chrome' });
}
