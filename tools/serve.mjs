// Serves this folder on this computer, for looking at the site and for the other tools:
//   node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', wasm: 'application/wasm', ttf: 'font/ttf', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', svg: 'image/svg+xml', mp4: 'video/mp4', m4a: 'audio/mp4', txt: 'text/plain; charset=utf-8', xml: 'application/xml', webmanifest: 'application/manifest+json' };
export function serve(root, port = 0) {
  const server = createServer((q, r) => {
    let file = join(root, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (!file.startsWith(root)) return r.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    const found = existsSync(file), from = found ? file : join(root, '404.html');
    if (!existsSync(from)) return r.writeHead(404).end('Not found');
    const size = statSync(from).size, head = { 'content-type': TYPE[extname(from).slice(1)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-cache' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    if (m && found) {                       // films are asked for in pieces
      const a = m[1] ? +m[1] : size - +m[2], b = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
      if (a > b || a >= size) return r.writeHead(416, { 'content-range': `bytes */${size}` }).end();
      r.writeHead(206, { ...head, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 });
      return q.method === 'HEAD' ? r.end() : createReadStream(from, { start: a, end: b }).pipe(r);
    }
    r.writeHead(found ? 200 : 404, { ...head, 'content-length': size });
    q.method === 'HEAD' ? r.end() : createReadStream(from).pipe(r);
  });
  return new Promise(ok => server.listen(port, '127.0.0.1', () => ok({ url: `http://localhost:${server.address().port}`, close: () => server.close() })));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) serve(join(dirname(fileURLToPath(import.meta.url)), '..'), +process.argv[2] || 8791).then(s => console.log(`The website is at ${s.url}`));
