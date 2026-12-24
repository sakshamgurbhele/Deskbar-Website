// Takes the website's pictures of the control centre, from the demo page, on a phone and on a
// laptop.   PLAYWRIGHT=/path/to/package.json SHARP=/path/to/package.json node tools/control.mjs
// Writes assets/control/*.webp. Needs playwright-core with a Chromium, and sharp.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const need = (from, name) => createRequire(process.env[from] || import.meta.url)(name);
const { chromium } = need('PLAYWRIGHT', 'playwright-core'), sharp = need('SHARP', 'sharp');
const site = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(site, 'assets/control'), VIEWS = ['now', 'pages', 'pet', 'night', 'rules', 'bar'];
mkdirSync(out, { recursive: true });
const server = await serve(site), browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
async function take(kind, scheme, views) {
  const phone = kind === 'phone', c = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: phone ? 2 : 1.5, colorScheme: scheme, isMobile: phone, hasTouch: phone, timezoneId: 'Europe/London' });
  const p = await c.newPage();
  p.on('pageerror', e => console.log('page error', String(e)));
  await p.clock.install({ time: new Date('2026-05-14T09:24:00Z') });
  await p.goto(`${server.url}/demo/`), await p.waitForSelector('main .view');
  await p.evaluate(() => { document.querySelector('.demo').style.display = 'none'; });
  for (const v of views) {
    await p.click(`.tabs [data-v=${v}]`), await p.waitForTimeout(1400);
    await sharp(await p.screenshot()).webp({ quality: 86, effort: 6 }).toFile(join(out, `${kind}-${v}${scheme === 'light' ? '-light' : ''}.webp`));
  }
  await c.close();
}
await Promise.all([take('phone', 'dark', VIEWS), take('phone', 'light', ['now', 'pet', 'pages']), take('laptop', 'dark', ['now', 'pages', 'pet'])]);
await browser.close(), server.close();
console.log('assets/control done');
