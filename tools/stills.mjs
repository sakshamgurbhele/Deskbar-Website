// The site's still pictures that come from the film: its poster, and the picture shown with a link to the site.
//   SHARP=.../package.json ENCODER=.../encode node tools/stills.mjs MASTER.mov
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [, , film] = process.argv, root = new URL('..', import.meta.url).pathname, sharp = createRequire(process.env.SHARP)('sharp');
if (!film) throw new Error('which film?');
const png = join(tmpdir(), 'deskbar-poster.png'), said = f => console.log(f, (statSync(join(root, f)).size / 1024).toFixed(0) + ' KB');
execFileSync(process.env.ENCODER, ['frame', film, String(30.4 * 60 / 128), png]);
await sharp(png).webp({ quality: 84, smartSubsample: true }).toFile(join(root, 'assets/film/poster.webp')), said('assets/film/poster.webp');
await sharp(png).extract({ left: 0, top: 36, width: 1920, height: 1008 }).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(join(root, 'assets/og.jpg')), said('assets/og.jpg');
rmSync(png);
