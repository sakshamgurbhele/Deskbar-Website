// Draws the film. Look at some moments:      node tools/film/render.mjs look OUTDIR beat beat beat ...
//                  Look at a stretch:        node tools/film/render.mjs look OUTDIR 4-8/16        (16 pictures from beat 4 to 8)
//                  Make the whole thing:     node tools/film/render.mjs film MASTER.mov SOUND.wav
// Needs playwright-core (PLAYWRIGHT=/path/to/a/package.json that has it), the bar's sharp programs
// (sh web/wasm.sh 4 and 6 in the firmware folder) and, for the film, the encoder (encode.swift).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), SITE = join(HERE, '../..'), BAR = join(SITE, '../deskbar/firmware/web/out');
const { chromium } = createRequire(process.env.PLAYWRIGHT || join(SITE, 'package.json'))('playwright-core');
const [what, out, ...rest] = process.argv.slice(2), TYPE = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', ttf: 'font/ttf', webp: 'image/webp', json: 'application/json' };
let encoder;
const whole = new Map();
const server = createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') {                 // a finished picture
    const parts = [];
    q.on('data', d => parts.push(d)).on('end', () => {
      const b = Buffer.concat(parts), name = u.searchParams.get('name');
      if (name) return writeFileSync(join(out, name), b), r.end();
      const n = u.searchParams.get('n'), p = whole.get(n) || whole.set(n, []).get(n), go = () => { p.forEach(q => q.r.end()), whole.delete(n); };
      p[+u.searchParams.get('k')] = { b, r };
      if (p.filter(Boolean).length < 6) return;
      p.slice(0, 5).forEach(q => encoder.stdin.write(q.b));
      if (encoder.stdin.write(p[5].b)) go(); else encoder.stdin.once('drain', go);
    });
    return;
  }
  const p = u.pathname, f = p.startsWith('/bar/') ? join(BAR, p.slice(5)) : p.startsWith('/assets/') ? join(SITE, p) : join(HERE, p);
  if (!existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(f));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await b.newPage({ viewport: { width: 960, height: 540 } });
page.on('console', m => console.log(m.text())), page.on('pageerror', e => { console.log('!', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | ')); process.exitCode = 1; });
await page.goto(`http://localhost:${server.address().port}/film.html`);
await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
if (what === 'look') {
  mkdirSync(out, { recursive: true });
  const beats = rest.flatMap(a => { const m = /^([\d.]+)-([\d.]+)\/(\d+)$/.exec(a); return m ? Array.from({ length: +m[3] }, (_, i) => +m[1] + (m[2] - m[1]) * i / (m[3] - 1)) : [+a]; });
  await page.evaluate(([bs, sub]) => window.look(bs, sub), [beats, +process.env.SUB || 5]);
} else {
  encoder = spawn(process.env.ENCODER || join(HERE, 'encode'), ['master', out, rest[0]], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t = Date.now(), done = new Promise(ok => encoder.on('exit', ok));
  await page.evaluate(([sub, a, z]) => window.shoot(sub, a, z), [+process.env.SUB || 12, +process.env.FROM || 0, +process.env.TO || 900]);
  encoder.stdin.end(), console.log('encoder ended with', await done, ((Date.now() - t) / 1000).toFixed(0) + ' s');
}
await b.close(), server.close();
