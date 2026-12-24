// Takes the website's pictures of the bar: its own screens, drawn by its own program with
// made-up data, at 1280 x 344.   node tools/shots.mjs [name ...]
// Writes assets/shots/*.webp when sharp is around (npm i -D sharp, or SHARP=/path/to/node_modules/..),
// otherwise .png, and the list of them into assets/js/shots.js.
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), firmware = process.env.FIRMWARE || join(here, '../../deskbar/firmware'), out = join(here, '../assets/shots');
const { bar, png } = await import(join(firmware, 'web/build.mjs'));
let sharp;
try { sharp = createRequire(process.env.SHARP || import.meta.url)('sharp'); } catch { console.log('no sharp here: writing .png'); }

const DAY = Date.UTC(2026, 4, 14) / 1000;                 // a Thursday in May
const at = (h, m = 0) => DAY + h * 3600 + m * 60;
const lively = t => { for (let i = 0; i < 14; i++) band(t)[i] = 0.32 + 0.5 * Math.abs(Math.sin(i * 1.7 + 0.6)) * (1 - i / 26); };
const band = t => new Float32Array(t.c.memory.buffer, t.c.band(), 14);
const claude = (kind, secs, before = 1, more = {}) => (t, now) => { const say = k => t.claude(k, { five: 68, week: 83, project: 'website', ...more }); t.go('claude'), say('P'), t.run(before, now, 0.2); if (kind !== 'P') say(kind); t.run(secs, now); };
const home = (h, m, set = {}, weather) => ({ page: 'home', now: at(h, m), set, weather });

// name: [what it is called, one line about it, group, how to get there]
const LIST = {
  home: ['Home', 'The time over a small landscape, under the sky that is outside right now.', 'Pages', home(10, 24)],
  calendar: ['Calendar', 'Your next events, and public holidays.', 'Pages', { page: 'calendar', now: at(10, 24) }],
  weather: ['Weather', 'Now, the next three days, sunrise, sunset and the chance of rain.', 'Pages', { page: 'weather', now: at(10, 24) }],
  claude: ['Claude', 'Claude’s little creature lives here when there is nothing to do.', 'Pages', { page: 'claude', now: at(10, 24), run: 6 }],
  focus: ['Focus', 'A Pomodoro timer. The cat walks along the line.', 'Pages', { page: 'focus', now: at(11, 5), do: t => (t.c.focus_minutes(25), t.c.focus_put(1, 0, 14 * 60000 + 32000, 25 * 60000, 25, 2)) }],
  football: ['Football', 'Your team’s next match, the last result and the table.', 'Pages', { page: 'football', now: at(13, 0) }],
  planes: ['Planes', 'What is flying near you, where it is going and where to look.', 'Pages', { page: 'planes', now: at(13, 10), run: 4 }],
  music: ['Music', 'The cover, the song and the buttons for your Google Home speaker.', 'Pages', { page: 'music', now: at(17, 30), do: t => (t.c.song(0), t.c.player(-1, 0), t.c.player(5, 74), t.c.mic(1), lively(t)), keep: lively }],

  sunrise: ['Sunrise', 'The sky follows the real sunrise where you live.', 'Sky', home(6, 44)],
  sunset: ['Sunset', 'And the real sunset.', 'Sky', { ...home(20, 14), do: t => t.pet('sit') }],
  evening: ['Evening', 'Stars come out, the moon comes up.', 'Sky', { ...home(22, 6, {}, ['clear', 'Clear', 14]), do: t => t.pet('stretch'), run: 1.2 }],
  rain: ['Rain', 'When it rains outside, it rains on the bar.', 'Sky', { ...home(15, 12, {}, ['rain', 'Rain', 11]), seed: 4 }],
  snow: ['Snow', 'The same goes for snow.', 'Sky', { ...home(9, 30, { scene: 3, coat: 2 }, ['snow', 'Snow', -1]), do: t => t.pet('run'), run: 1.5 }],
  fog: ['Fog', 'Fog lies over the hills.', 'Sky', { ...home(8, 2, {}, ['fog', 'Fog', 7]), do: t => t.pet('wash'), run: 1.6 }],

  city: ['The city', 'One of four places the pet can live.', 'Places', { ...home(12, 40, { scene: 1, pet: 1 }), do: t => t.pet('run'), run: 1.1 }],
  citynight: ['The city at night', 'The windows light up one by one.', 'Places', { ...home(21, 48, { scene: 1, coat: 3 }, ['clear', 'Clear', 16]), do: t => t.pet('sit') }],
  seaside: ['The seaside', 'With a lighthouse that turns at night.', 'Places', { ...home(18, 55, { scene: 2, coat: 1 }, ['clear', 'Clear', 21]), seed: 31 }],
  mountains: ['The mountains', 'Snow on the tops, firs below.', 'Places', home(11, 20, { scene: 3, pet: 2 })],

  dog: ['The dog', 'Six coats, from golden to husky.', 'Pets', { ...home(14, 10, { pet: 1, coat: 4 }), do: t => t.pet('love'), run: 1.4 }],
  fox: ['The fox', 'Red, arctic, silver or fennec.', 'Pets', home(19, 58, { pet: 2, coat: 0 }, ['clear', 'Clear', 19])],
  rabbit: ['The rabbit', 'Hazel, snow, grey or tuxedo.', 'Pets', { ...home(9, 44, { pet: 3, coat: 0, scene: 2 }), do: t => t.pet('stretch'), run: 1 }],
  asleep: ['A nap', 'Pets nap when nothing is going on. Knock on the desk and they wake up.', 'Pets', { ...home(15, 40, { coat: 5 }), do: t => t.pet('nap'), run: 5 }],

  working: ['Claude works', 'Amber lamp: what it is doing, and for how long.', 'Claude', { now: at(10, 24), do: claude('b', 27) }],
  asking: ['Claude needs you', 'Red and blinking: a question or a permission.', 'Claude', { now: at(10, 24), do: claude('A', 5.3) }],
  done: ['Claude is done', 'Green, and how long it took.', 'Claude', { now: at(10, 24), do: claude('D', 3, 194) }],
  limit: ['Out of messages', 'Your limit is reached. It says when it is back.', 'Claude', { now: at(10, 24), do: claude('F', 3, 60, { five: 0, week: 41 }) }],

  live: ['Match on', 'The score, live.', 'Football', { page: 'football', now: at(20, 12), do: t => t.c.match(1), run: 3 }],
  goal: ['Goal!', 'Goals pop up on every page.', 'Pop-ups', { page: 'football', now: at(20, 17), do: t => (t.c.match(2), t.banner('goal', 'GOAL! Bayside', 'Bayside 1 - 0 Northgate')), run: 2.2 }],
  soon: ['Something soon', 'Ten minutes before an event starts.', 'Pop-ups', { page: 'home', now: at(9, 50), do: t => t.banner('event', 'Design review', 'In 10 minutes, online'), run: 2.2 }],
  needs: ['Claude calls', 'If you are on another page when it needs you.', 'Pop-ups', { page: 'weather', now: at(10, 24), do: t => t.banner('claude', 'Claude needs you', 'website'), run: 2.2 }],
  break: ['Take a break', 'Twenty-five minutes are over.', 'Pop-ups', { page: 'focus', now: at(11, 30), do: t => t.banner('focus', 'Nice work!', 'Take a few minutes off'), run: 2.2 }],

  wave: ['Wave', 'The same music as a wave.', 'Music', { page: 'music', now: at(17, 30), set: { visual: 1 }, do: t => (t.c.song(1), t.c.player(-1, 0), t.c.player(5, 61), t.c.mic(1), lively(t)), keep: lively }],
  lights: ['Lights', 'Or as coloured lights.', 'Music', { page: 'music', now: at(17, 30), set: { visual: 2 }, do: t => (t.c.song(2), t.c.player(-1, 0), t.c.player(5, 128), t.c.mic(1), lively(t)), keep: lively }],
  room: ['The sound in the room', 'No speaker on? Then it listens with its own microphones.', 'Music', { page: 'music', now: at(18, 20), do: t => (t.c.player(-3, 0), t.c.mic(1), lively(t)), keep: lively }],

  night: ['Good night', 'The sleep screen, from 23:00 to 07:00 or whenever you like.', 'Night', { now: at(23, 41), do: t => t.c.sleep(1), run: 14 }],
  menu: ['The menu', 'Hold a finger on the screen.', 'Set-up', { page: 'home', now: at(10, 24), do: t => { for (let i = 0; i < 30; i++) t.touch(true, 300, 90).step(0.05, at(10, 24)); t.touch(false, 300, 90); }, run: 1 }],
  pairing: ['The way in', 'Scan the code or type six numbers: that opens the control centre.', 'Set-up', { page: 'home', now: at(10, 24), do: t => t.pair('http://192.168.1.42/#482193', '482193'), run: 9 }],
  hello: ['The first time', 'A new bar shows you how to get it onto your Wi-Fi.', 'Set-up', { now: at(10, 24), do: t => t.c.wifi(1), run: 2 }],
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(out, { recursive: true });
  const only = process.argv.slice(2);
  await Promise.all(Object.entries(LIST).filter(([k]) => !only.length || only.includes(k)).map(async ([name, [, , , s]]) => {
    const t = await bar(s.seed ?? 12);
    t.set(s.set || {}).valueOf(), t.demo(s.now, 0);
    if (s.weather) t.weather(...s.weather);
    t.c.rules(0), t.run(0.2, s.now);
    if (s.page) t.go(s.page);
    t.run(1, s.now), s.do?.(t, s.now);
    for (let i = 0; i < (s.run ?? 3) * 20; i++) s.keep?.(t), t.step(0.05, s.now);
    const file = png(t.bytes(), t.w, t.h);
    if (sharp) await sharp(file).webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(join(out, `${name}.webp`)); else writeFileSync(join(out, `${name}.png`), file);
  }));
  const ext = sharp ? 'webp' : 'png';
  writeFileSync(join(here, '../assets/js/shots.js'), `// Made by tools/shots.mjs: every picture of the bar, its name, a line about it and its group.\nwindow.SHOTS = ${JSON.stringify(Object.entries(LIST).map(([k, [name, text, group]]) => ({ file: `${k}.${ext}`, name, text, group })), null, 1)};\n`);
  const files = readdirSync(out), size = files.reduce((n, f) => n + statSync(join(out, f)).size, 0);
  console.log(`${files.length} pictures, ${(size / 1024).toFixed(0)} KB`);
}
