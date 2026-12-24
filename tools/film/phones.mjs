// The film's phone: the control centre's pet page with each pet chosen, from the demo.
//   PLAYWRIGHT=/path/to/package.json node tools/film/phones.mjs    writes tools/film/phone-0.png ... phone-3.png
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '../serve.mjs';
const here = dirname(fileURLToPath(import.meta.url)), { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright-core');
const server = await serve(join(here, '../..')), b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: 'dark', isMobile: true, hasTouch: true, timezoneId: 'Europe/London' })).newPage();
await p.clock.install({ time: new Date('2026-05-14T09:24:00Z') });
await p.goto(`${server.url}/demo/`), await p.waitForSelector('main .view');
await p.evaluate(() => { document.querySelector('.demo').style.display = 'none'; });
await p.click('.tabs [data-v=now]'), await p.waitForTimeout(500), await p.locator('main').getByText('Home', { exact: true }).first().click(), await p.waitForTimeout(800);
await p.click('.tabs [data-v=pet]'), await p.waitForTimeout(900);
for (const [i, name] of ['Cat', 'Dog', 'Fox', 'Rabbit'].entries()) {
  const card = p.locator('main').getByText(name, { exact: true }).first();
  await card.click(), await p.waitForTimeout(1500);
  await p.screenshot({ path: join(here, `phone-${i}.png`) });
  const r = await card.boundingBox();
  console.log(name, Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2));
}
await b.close(), server.close();
