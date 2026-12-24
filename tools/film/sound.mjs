// The film's music and noises, made from nothing: 32 beats at 128 a minute, each sound on its picture.
//   node sound.mjs OUT.wav
import { Song, Filter, note, noise, rnd, reseed, saw, tri, clamp, lerp, master, loudness, wav, SR, TAU } from '../synth.mjs';
const BPM = 128, B = 60 / BPM, s = new Song(15, BPM), n = t => t.split(' ').map(note);
reseed(7);
const D = n('D3 A3 E4 F#4 A4'), G = n('G3 B3 D4 F#4 A4'), A = n('A3 C#4 E4 A4 B4'), Bm = n('B3 D4 F#4 A4'), ROOT = { D: note('D2'), G: note('G1'), A: note('A1'), B: note('B1') };

// -- little noises of its own --------------------------------------------------------------------------
const put = (b, secs, make, o = {}) => s.put('fx', b * B, secs, make, o);
const chirp = (b, len, way, v = 0.3, o = {}) => { let p = 0; const L = len * B; put(b, L, t => { const u = t / L, i = Math.min(way.length - 2, Math.floor(u * (way.length - 1))), k = u * (way.length - 1) - i, f = way[i] * (way[i + 1] / way[i]) ** k; (p += f / SR) >= 1 && p--; return (Math.sin(TAU * p) * 0.75 + tri(p) * 0.35) * Math.min(1, u * 14) * Math.min(1, (1 - u) * 6); }, { gain: v, hall: 0.18, ...o }); };
const clack = (b, f, v = 0.5, pan = 0, die = 55) => put(b, 0.14, t => (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 2.71 * t) + 0.35 * Math.sin(TAU * f * 4.17 * t)) * Math.exp(-t * die) * 0.5 + noise() * 0.5 * Math.exp(-t * 420), { gain: v, pan, hall: 0.12 });
const thud = (b, v = 0.4, f = 120) => { let p = 0; put(b, 0.2, t => { p += (f * 0.5 + f * Math.exp(-t * 45)) / SR; return Math.sin(TAU * p) * Math.exp(-t * 26) + noise() * 0.14 * Math.exp(-t * 300); }, { gain: v }); };
const pat = (b, v = 0.12, pan = 0) => { const f = new Filter(); f.set(900 + 500 * rnd(), 1.6); put(b, 0.06, t => f.run(noise()).band * Math.exp(-t * 95), { gain: v, pan }); };
const hiss = (from, to, f, q, shape, v, { side = 0.85, hall = 0.1, kind = 'band' } = {}) => { for (const k of [-1, 1]) { const a = new Filter(), L = (to - from) * B; let slow = 0; put(from, L, (t, i) => { const u = t / L; if (!(i & 63)) slow += (noise() - slow) * 0.02; a.set(typeof f === 'function' ? f(u) : f, q); return a.run(noise())[kind] * shape(u, t) * (1 + slow * 3); }, { gain: v, pan: k * side, hall }); } };

// -- the band --------------------------------------------------------------------------------------------
const stab = (b, notes, len = 0.32, o = {}) => s.chord(b, notes, len, { v: 0.8, open: 5200, shut: 900, close: 9, ...o });
const RIFF = [[0, 'F#5', 0.5], [0.75, 'A5', 0.5], [1.5, 'B5', 0.6], [2.25, 'A5', 0.22], [2.5, 'F#5', 0.42], [3, 'E5', 0.42], [3.5, 'D5', 0.42]];
function groove(from, to, chords, { riff = true, last = 'D5', v = 1, clap = true } = {}) {
  for (let b = from; b < to; b++) {
    const [name, notes] = chords[(b - from) % chords.length], r = ROOT[name];
    s.kick(b, 0.95 * v), clap && (b - from) % 2 === 1 && s.clap(b, 0.9 * v);
    for (let k = 0; k < 4; k++) k !== 2 && s.hat(b + k / 4, (k ? 0.42 : 0.3) * v, false, k % 2 ? 0.35 : -0.25);
    s.hat(b + 0.5, 0.72 * v, true, 0.1), s.shaker(b + 0.25, 0.4 * v), s.shaker(b + 0.75, 0.55 * v);
    s.bass(b + 0.5, r, 0.2, 0.9 * v), s.bass(b + 0.75, r + ((b - from) % 4 === 3 ? 7 : 12), 0.18, 0.75 * v), s.bass(b, r, 0.16, 0.5 * v);
    const arp = [0, 2, 1, 3, 2, 4, 3, 1];
    for (let k = 0; k < 4; k++) s.pluck(b + k / 4, notes[arp[(b * 4 + k) % 8] % notes.length] + 12, (k % 2 ? 0.34 : 0.46) * v, { pan: k % 2 ? 0.55 : -0.55, echo: 0.2, decay: 11 });
  }
  for (let b = from; b < to - 0.1; b += 2) for (const at of [0, 0.75, 1.5]) if (b + at < to) { const c = chords[(Math.floor(b + at) - from) % chords.length][1]; stab(b + at, c, at === 1.5 ? 0.42 : 0.3, { v: 0.72 * v }); }
  if (riff) for (const [at, q, len] of RIFF) if (from + at < to) { const m = at === 3.5 ? last : q; s.lead(from + at, note(m), len, 0.85 * v, { from: note(m) - 2 }), s.bell(from + at, note(m) + 12, 0.32 * v, { decay: 6, hall: 0.3 }); }
}
const roll = (from, to, v = 0.6) => { for (let b = from; b < to - 0.01; b += (b - from) / (to - from) < 0.5 ? 0.25 : 0.125) { const u = (b - from) / (to - from); s.snare(b, v * (0.25 + 0.75 * u)); } };
const riser = (from, to, v = 0.5) => { s.whoosh(from, to, to - 0.02, 300, 7000, v, { q: 1.4, up: 2.6, down: 1, hall: 0.25 }), s.tone(from, to, 150, 900, v * 0.16, { shape: 'saw', up: 0.8, down: 0.02, hall: 0.3, curve: 1.5 }); };

// == 0 to 4: a moon hops, and each hop is a note of the tune
s.chord(0, n('D3 A3 D4 E4'), 3.6, { v: 0.42, open: 1500, shut: 420, close: 0.35, attack: 0.5, release: 0.2, name: 'pad', hall: 0.6 });
[[0.02, 'D6', 0.5, -0.4], [0.3, 'A6', 0.3, 0.5], [0.52, 'E6', 0.26, -0.2]].forEach(([b, q, v, pan]) => s.bell(b, note(q), v, { pan, decay: 4, echo: 0.5 }));
s.tone(0.1, 1, 1250, 420, 0.075, { curve: 1.6, pan: 0.3, hall: 0.5, up: 0.4 });
[['D', D, 'D5', 110], ['D', n('D3 A3 F#4 B4'), 'F#5', 122], ['G', G, 'A5', 136]].forEach(([, c, q, f], i) => {
  const b = i + 1;
  s.kick(b, 0.8), thud(b, 0.4, f), s.wood(b, note(q), 1), s.bell(b, note(q), 0.95, { echo: 0.42 }), s.bell(b, note(q) + 12, 0.35, { decay: 6 });
  stab(b, c, 0.5, { v: 0.62 + 0.1 * i, open: 2600 + 1300 * i, hall: 0.4 }), s.bass(b, i < 2 ? ROOT.D : ROOT.G, 0.4, 0.8), s.clap(b, 0.25 + 0.12 * i);
  if (i < 2) s.whoosh(b + 0.02, b + 0.96, b + 0.46, 500, 2400, 0.3, { pan: [0.7, -0.7], q: 1 }), s.hat(b + 0.5, 0.5, true), s.hat(b + 0.75, 0.4);
  chirp(b + 0.03, 0.42, [q === 'D5' ? 420 : 500 + 60 * i, 900 + 160 * i], 0.05, { pan: 0 });
});
roll(3, 4, 0.55), riser(2, 4, 0.55), s.whoosh(3.42, 4.02, 3.98, 2600, 240, 0.7, { q: 0.9, up: 3 });

// == 4 to 8: it lands, and the day goes by
s.boom(4, 0.95, 1.4), s.crash(4, 1), thud(4 + 0.2 / B, 0.35, 95), thud(4 + 0.32 / B, 0.16, 110);
groove(4, 8, [['D', D], ['D', D], ['G', G], ['A', A]], { last: 'C#5' });
chirp(4.56, 0.2, [620, 1050, 900], 0.15, { pan: -0.4 }), chirp(4.78, 0.22, [900, 1280], 0.1, { pan: -0.4 }), pat(5.02, 0.5, -0.45);
for (let b = 5.12, i = 0; b < 6.95; b += 0.125, i++) pat(b, i % 2 ? 0.16 : 0.24, lerp(-0.5, 0.6, (b - 5) / 2));
for (let k = 0; k < 22; k++) { const u = k / 21, b = 5.75 + 1.22 * u; s.click(b, 0.16 + 0.1 * Math.sin(u * Math.PI), k % 2 ? 3400 : 2500, { pan: k % 2 ? 0.3 : -0.3, decay: 260 }); }
chirp(6.98, 0.46, [1150, 1500, 520, 260], 0.12, { pan: 0.6 });
s.whoosh(7.05, 8.06, 7.97, 260, 5200, 0.95, { q: 1.1, up: 2.4, down: 1, hall: 0.3 }), roll(7.5, 8, 0.5);

// == 8 to 12: planes, then rain
s.boom(8, 0.6, 1), s.crash(8, 0.5);
s.chord(8, n('B2 F#3 B3 D4 A4'), 1.9, { v: 0.62, open: 2300, shut: 900, close: 1.2, attack: 0.02, name: 'pad', hall: 0.45 });
s.chord(10, n('G2 D3 B3 F#4 A4'), 1.85, { v: 0.6, open: 1700, shut: 700, close: 1, attack: 0.03, name: 'pad', hall: 0.5 });
for (const b of [8, 9, 9.75, 10, 11]) s.kick(b, b === 9.75 ? 0.5 : 0.85);
s.clap(9, 0.7), s.clap(11, 0.5);
for (let b = 8; b < 12; b += 0.25) s.hat(b, (b * 4 % 4 === 2 ? 0.55 : 0.28) * (b > 11.4 ? 0.6 : 1), b * 4 % 4 === 2 && b < 11, b * 4 % 2 ? 0.4 : -0.3);
[[8, 'B'], [8.75, 'B'], [9.5, 'B'], [10, 'G'], [10.75, 'G'], [11.5, 'A']].forEach(([b, r]) => s.bass(b, ROOT[r], 0.4, 0.85, 0.7));
for (const [b, v] of [[8, 1], [9, 0.75]]) { let p = 0; put(b, 1.5, t => { p += (1480 + 40 * Math.exp(-t * 30)) / SR; return Math.sin(TAU * p) * Math.exp(-t * 5) * Math.min(1, t * 500); }, { gain: 0.24 * v, pan: b > 8.5 ? 0.3 : -0.3, hall: 0.7, echo: 0.6 }); }
s.whoosh(8, 8.55, 8.22, 700, 3000, 0.35, { pan: [-0.8, 0.4] });
{ let p = 0, q = 0; const f = new Filter(), g = new Filter(), L = 1.75 * B; put(8.75, L, t => {      // it comes over your head from the right
  const b = 8.75 + t / B, near = 1 / (1 + ((b - 9.55) / 0.17) ** 2), dop = 1 + 0.22 * Math.tanh((9.55 - b) * 7);
  (p += 118 * dop / SR) >= 1 && p--, (q += 121.7 * dop / SR) >= 1 && q--, f.set(300 + 2600 * near * dop, 0.9), g.set(900 * dop + 2400 * near, 0.8);
  return (f.run(saw(p, 0.0025) * 0.5 + saw(q, 0.0025) * 0.5).low * 0.6 + g.run(noise()).band * 1.1) * (0.05 + near) * Math.min(1, t * 5) * Math.min(1, (L - t) * 6);
}, { gain: 0.95, pan: u => clamp(0.9 - 2.4 * Math.max(0, u - 0.25), -0.95, 0.9), hall: 0.25 }); }
for (let k = 0; k < 11; k++) s.wood(9.42 + k * 0.036, 79 - k * 2 + (k % 2) * 3, 0.2, { pan: 0.8 - k * 0.16 });      // the letters, scattered
hiss(9.68, 12.05, 5200, 0.6, u => Math.min(1, u * 5) * Math.min(1, (1 - u) * 6), 0.12), hiss(9.68, 12.05, 1500, 0.7, u => Math.min(1, u * 5) * Math.min(1, (1 - u) * 6), 0.09);
for (let i = 0; i < 46; i++) s.wood(9.9 + 1.9 * rnd(), 92 + Math.floor(rnd() * 5) * 2.4, 0.05 + 0.07 * rnd(), { pan: noise() * 0.9, hall: 0.3 });
const DROPS = n('D6 F#6 A5 B5 D5 E6 F#5 A6 B6 D6 E5');
for (let k = 0; k < 11; k++) if (k !== 6) s.bell(10.22 + ((k * 7) % 11) * 0.03, DROPS[k], 0.34, { pan: (k - 5) / 6, decay: 7, bite: 1.2 });
for (const [b, v] of [[11, 1], [11.5, 0.7]]) {
  const f = new Filter(), h = new Filter(); f.set(210, 0.9), h.set(2600, 0.5); let r = 0;
  put(b, 1.3, (t, i) => { if (!(i & 255)) r = 0.55 + 0.45 * rnd(); return f.run(noise()).low * 3.4 * Math.exp(-t * 3.2) * r + h.run(noise()).high * 0.5 * Math.exp(-t * 26); }, { gain: 0.95 * v, pan: b > 11.2 ? -0.35 : 0.35, hall: 0.35 });
}
s.whoosh(11.5, 12.04, 11.98, 400, 5000, 0.5, { up: 2 });

// == 12 to 14: the lights go on, a shot, GOAL
[[12, -0.8, 1], [12.25, 0.8, 1], [12.5, -0.3, 0.8], [12.5, 0.4, 0.8]].forEach(([b, pan, v], i) => { clack(b, 215 + i * 18, 0.62 * v, pan, 24), thud(b, 0.34 * v, 84), s.click(b + 0.03, 0.4 * v, 4200, { pan }); });
s.chord(12, n('A2 E3 A3 D4 E4'), 0.95, { v: 0.5, open: 3400, shut: 700, close: -0.9, attack: 0.02, release: 0.03, name: 'pad' });
for (let k = 0; k < 8; k++) s.kick(12 + k / 8 * 1, 0.35 + 0.05 * k * (k % 2 ? 0.6 : 1)); roll(12.25, 13, 0.62), riser(12, 13, 0.5);
thud(12.02, 0.85, 170), s.click(12.02, 0.55, 1500), s.whoosh(12.05, 12.99, 12.9, 500, 1900, 0.35, { pan: [0.5, -0.2], q: 1.6 });
const crowd = u => (u < 0.3 ? 0.18 + 0.6 * (u / 0.3) ** 2 : u < 0.36 ? 1.5 : 1.5 * Math.exp(-(u - 0.36) * 5.2)) * Math.min(1, u * 12) * Math.min(1, (1 - u) * 5);
hiss(12, 15.3, 620, 1.6, crowd, 0.36), hiss(12, 15.3, 1250, 1.5, crowd, 0.36), hiss(12, 15.3, 2600, 1.2, crowd, 0.18);
s.boom(13, 1, 1.5), s.crash(13, 1.1), s.kick(13, 1), s.clap(13, 0.9), s.kick(13.5, 0.95), s.clap(13.5, 0.6);
for (const [b, len] of [[13, 0.4], [13.5, 0.62]]) s.chord(b, n('D3 A3 D4 F#4 A4 D5'), len, { v: 1.05, open: 7000, shut: 2600, close: 4, attack: 0.006, release: 0.08, hall: 0.4 }), s.bass(b, ROOT.D, len, 1);
s.lead(13, note('A5'), 0.42, 0.95, { from: note('D5') }), s.lead(13.5, note('D6'), 0.55, 1, { from: note('A5') });
s.whoosh(13, 13.45, 13.03, 5200, 1800, 0.55, { q: 0.8, up: 0.6, down: 2 });                     // the net
s.whoosh(13.45, 14.05, 13.97, 350, 4200, 0.6, { up: 2 });

// == 14 to 16: it hears the music, until somebody turns it off
s.crash(14, 0.8);
groove(14, 16, [['G', G], ['A', A]], { riff: false });
[[14, 'D5', 0.4], [14.5, 'F#5', 0.2], [14.75, 'B5', 0.6], [15.25, 'A5', 0.2], [15.5, 'C#6', 0.45]].forEach(([b, q, len]) => (s.lead(b, note(q), len, 0.9, { from: note(q) - 2 }), s.bell(b, note(q) + 12, 0.3, { decay: 6 })));

// == 16 to 20: a lamp in a dark room
s.click(16.02, 0.95, 2300, { hall: 0.3 }), clack(16.02, 330, 0.5, -0.2, 70), [16.07, 16.13, 16.18, 16.23].forEach((b, i) => s.click(b, 0.3, 4800 - i * 500, { pan: -0.2 }));
{ let p = 0; const f = new Filter(); f.set(420, 0.8); put(16.02, 1.62, t => { p = (p + 98 / SR) % 1; return f.run(saw(p, 98 / SR)).low * (t < 0.1 && (t * 37) % 1 < 0.45 ? 0.1 : 1) * Math.min(1, t * 90); }, { gain: 0.05, pan: -0.15 }); }
s.chord(16.05, n('B2 F#3 B3 D4'), 1.35, { v: 0.5, open: 760, shut: 420, close: 0.6, attack: 0.05, release: 0.05, name: 'pad', hall: 0.5 });
s.bass(16.05, ROOT.B, 1.2, 0.6, 0.25), s.kick(16.5, 0.35), s.kick(17, 0.4), s.kick(17.25, 0.3);
for (let i = 0, b = 16.32; b < 17.44; i++, b += [0.08, 0.06, 0.1, 0.07, 0.13, 0.06, 0.09][i % 7]) s.click(b, 0.16 + 0.12 * rnd(), 1500 + 1500 * rnd(), { pan: 0.25 + 0.3 * noise(), decay: 150 }), thud(b, 0.05, 190 + 60 * rnd());
[[16.5, 'B4'], [16.75, 'F#5'], [17, 'D5'], [17.25, 'F#5']].forEach(([b, q]) => s.pluck(b, note(q), 0.3, { open: 1200, hall: 0.5, echo: 0.5 }));
for (let k = 0; k < 6; k++) { const b = 17.5 + k / 4, hi = !(k & 1); s.bell(b, note(hi ? 'B5' : 'F#5'), hi ? 0.95 : 0.6, { ratio: 2, bite: 1.6, decay: 7, hall: 0.35, echo: 0.2, pan: hi ? -0.15 : 0.15 }), hi && (s.kick(b, 0.8), s.bass(b, ROOT.B, 0.3, 0.95, 1.1), stab(b, n('B3 D4 F#4 B4'), 0.2, { v: 0.6, open: 3400 })); }
s.whoosh(17.42, 17.7, 17.5, 1500, 5000, 0.35), chirp(17.5, 0.4, [380, 1100, 760], 0.16), [17.92, 18.42, 18.92].forEach((b, i) => (thud(b, 0.22, 200), chirp(b, 0.16, [640 + i * 60, 900 + i * 80], 0.07)));
s.kick(19, 1), s.crash(19, 0.7), s.clap(19, 0.7), thud(19, 0.5, 240), s.whoosh(19, 19.4, 19.02, 4000, 1400, 0.45, { up: 0.5 });
n('D5 F#5 A5 D6 F#6').forEach((q, i) => s.bell(19 + i * 0.07, q, 0.85 - i * 0.08, { pan: -0.5 + i * 0.25, echo: 0.4 })), s.chord(19, D, 0.7, { v: 0.95, open: 5600, shut: 1500, close: 3.4, release: 0.2, hall: 0.5 }), s.bass(19, ROOT.D, 0.7, 0.95);
s.kick(19.5, 0.6), chirp(19.46, 0.2, [700, 1250], 0.08);
s.whoosh(19.5, 20.38, 19.99, 420, 4600, 1.05, { pan: [0.9, -0.9], q: 1, up: 2.2, down: 1.6 });

// == 20 to 24: four animals, each with a voice
s.crash(20, 0.85), groove(20, 24, [['D', D], ['G', G], ['B', Bm], ['A', A]], { last: 'C#5' });
s.whoosh(20.1, 20.6, 20.4, 500, 2400, 0.32, { pan: [0.9, 0.4] });
chirp(20.1, 0.55, [640, 980, 900, 620], 0.17, { pan: -0.35 });                                    // mew
[21.12, 21.42].forEach((b, i) => { let p = 0; const f = new Filter(); f.set(950, 1.6); put(b, 0.12, t => { p = (p + (250 + 260 * Math.exp(-t * 22) - i * 25) / SR) % 1; return f.run(saw(p, 0.008) * 0.8 + noise() * 0.35).band * Math.min(1, t * 220) * Math.exp(-t * 17); }, { gain: 0.62, pan: -0.35, hall: 0.2 }); });   // woof woof
[22.12, 22.34, 22.52].forEach((b, i) => chirp(b, 0.17, [980 + 90 * i, 1500 + 60 * i, 1050], 0.13, { pan: -0.35 }));                                     // yip
[23.14, 23.4].forEach((b, i) => (thud(b, 0.45, 150 + 50 * i), chirp(b, 0.2, [300 + 80 * i, 760 + 160 * i], 0.12, { pan: -0.35 })));                                     // hop
[21, 22, 23].forEach((b, i) => { s.click(b, 0.75, 1900, { pan: 0.4 }), s.bell(b, note(['D6', 'F#6', 'A6'][i]), 0.6, { pan: 0.4, decay: 6 }), s.whoosh(b, b + 0.42, b + 0.16, 900, 3800, 0.4, { pan: [0.6, -0.4] }), s.crash(b, 0.22); });
s.whoosh(23.55, 24, 23.8, 2200, 500, 0.4, { pan: [0.3, 0.6] }), roll(23.5, 24, 0.55), riser(23, 24, 0.4);

// == 24 to 28: what's inside, and what isn't
s.boom(24, 0.5, 0.9), s.crash(24, 0.6), s.whoosh(24, 24.62, 24.05, 5200, 320, 0.8, { up: 0.5, down: 1.6 }), s.kick(24, 0.9), s.bass(24, ROOT.G, 0.4, 0.9), stab(24, G, 0.36, { v: 0.6 });
[[24.5, 'G', G, 'D5'], [25.25, 'A', A, 'E5'], [26, 'B', Bm, 'F#5'], [26.75, 'D', n('D3 A3 D4 F#4 A4 D5'), 'A5']].forEach(([b, r, c, q], i) => {
  s.kick(b, 0.95), s.clap(b, 0.5 + 0.1 * i), stab(b, c, i === 3 ? 0.62 : 0.42, { v: 0.95, open: 5200 + 700 * i, hall: 0.4 }), s.bass(b, ROOT[r], 0.42, 1), s.bell(b, note(q), 0.8, { echo: 0.45 }), s.bell(b, note(q) + 12, 0.35, { decay: 6, pan: 0.3 }), s.crash(b, 0.18 + 0.1 * i);
  s.click(b + 0.02, 0.4, 3000);
  if (i < 3) s.hat(b + 0.25, 0.5), s.hat(b + 0.5, 0.6, true), s.kick(b + 0.375, 0.4), s.shaker(b + 0.125, 0.5), s.shaker(b + 0.625, 0.5);
});
[[24.5, 180, -0.7], [24.56, 260, -0.35], [24.62, 330, 0], [24.69, 420, 0.35], [24.77, 520, 0.7]].forEach(([b, f, pan]) => clack(b, f, 0.5, pan, 48)), s.whoosh(24.45, 25, 24.6, 900, 3000, 0.4);
s.whoosh(26.95, 27.52, 27.49, 300, 6500, 0.75, { up: 3, down: 1 }), s.tone(27.26, 27.5, 260, 1400, 0.1, { shape: 'saw', up: 0.7, down: 0.02 }), [27.36, 27.41, 27.45, 27.48].forEach((b, i) => clack(b, 480 - i * 60, 0.4, 0.6 - i * 0.4, 60));
s.click(27.5, 1, 2000, { hall: 0.35 }), clack(27.5, 190, 0.9, 0, 30), s.clap(27.5, 0.9), thud(27.5, 0.8, 130);
s.tone(27.52, 27.99, 1300, 150, 0.09, { curve: 1.4, hall: 0.5, vib: 0.03 }), s.whoosh(27.5, 28.01, 27.96, 1800, 260, 0.6, { up: 1.6, down: 1 });

// == 28 to 32: good night
s.boom(28, 1.05, 2.4), s.crash(28, 1.05, 2.6), s.kick(28, 1), thud(28 + 0.2 / B, 0.3, 90), thud(28 + 0.32 / B, 0.14, 105);
s.chord(28, n('D3 A3 D4 F#4 A4 E5'), 1.7, { v: 0.95, open: 5200, shut: 700, close: 2.1, release: 0.5, hall: 0.6 }), s.bass(28, ROOT.D, 1.5, 0.95, 0.6);
s.chord(29.9, n('G2 D3 B3 D4 F#4'), 1, { v: 0.5, open: 1500, shut: 600, close: 0.9, attack: 0.12, release: 0.35, name: 'pad', hall: 0.7 }), s.bass(30, ROOT.G, 0.8, 0.5, 0.2);
s.chord(30.95, n('D3 A3 E4 F#4'), 0.72, { v: 0.42, open: 1300, shut: 500, close: 0.8, attack: 0.12, release: 0.3, name: 'pad', hall: 0.7 }), s.bass(31, ROOT.D, 0.6, 0.4, 0.2);
n('D5 F#5 A5 B5 D6 F#6 A6').forEach((q, i) => s.bell(28.06 + i * 0.075, q, 0.7 - i * 0.05, { pan: -0.6 + i * 0.2, echo: 0.4 }));
[[29, 'F#5', 0.75], [29.75, 'A5', 0.7], [30.5, 'B5', 0.55], [31, 'A5', 0.45], [31.4, 'F#5', 0.3]].forEach(([b, q, v]) => (s.bell(b, note(q), v, { hall: 0.6, echo: 0.35, decay: 2.6 }), s.bell(b, note(q) - 12, v * 0.4, { hall: 0.5, decay: 3 })));
chirp(28.72, 0.2, [600, 980, 860], 0.12, { pan: 0.2 }), chirp(28.95, 0.2, [860, 1180], 0.08, { pan: 0.3 }), pat(29.16, 0.6, 0.35), pat(29.55, 0.25, 0.35), pat(29.9, 0.35, 0.35);
{ const f = new Filter(); f.set(190, 1.2); put(30, 1.7 * B, t => f.run(noise()).band * (0.5 + 0.5 * Math.sin(TAU * 24 * t)) ** 1.5 * (0.7 + 0.3 * Math.sin(TAU * 1.1 * t)) * Math.min(1, t * 4) * Math.min(1, (1.7 * B - t) * 3), { gain: 0.42, pan: 0.3 }); }          // purrrr
for (const [at, f, pan] of [[28.9, 4350, -0.8], [29.35, 4720, 0.75]]) for (let b = at; b < 31.6; b += 0.94) for (let k = 0; k < 3; k++) put(b + k * 0.075, 0.03, t => Math.sin(TAU * f * t) * Math.sin(Math.PI * t / 0.03), { gain: 0.028, pan, hall: 0.4 });      // crickets
s.whoosh(31.1, 31.95, 31.6, 1500, 300, 0.28, { up: 2, down: 2 });

// -- the desk ---------------------------------------------------------------------------------------------
const LEVEL = { drums: 0.78, bass: 0.5, chords: 1.35, pad: 1.05, lead: 0.86, fx: 0.86 };
// how loud each part of the film is: [beat, level]
const RIDE = [[0, 0.62], [1, 0.62], [3.9, 0.8], [3.98, 1.1], [5, 1], [8, 0.9], [12, 0.8], [12.95, 0.95], [13, 1.2], [14, 1.05], [15.5, 1], [16, 0.5], [17.45, 0.55], [17.5, 0.82], [18.95, 0.82], [19, 1.05], [20, 1.05], [24, 1], [27.45, 1], [27.6, 0.8], [27.97, 0.7], [28, 1.25], [29, 0.95], [32, 0.8]];
const ride = b => { let i = 0; while (i < RIDE.length - 2 && b >= RIDE[i + 1][0]) i++; const [p, q] = [RIDE[i], RIDE[i + 1]]; return lerp(p[1], q[1], clamp((b - p[0]) / (q[0] - p[0]))); };
if (process.env.SOLO) for (const k of Object.keys(LEVEL)) process.env.SOLO.split(',').includes(k) || (LEVEL[k] = 0);
const out = s.mix({ gains: LEVEL, duck: { bass: 0.75, chords: 0.72, pad: 0.55, lead: 0.3, fx: 0.12 }, room: 0.55, decay: 1.9, echo: 0.75, back: 0.36, fade: t => clamp((15 - t) / 0.5) ** 0.7 * ride(t / B) });
{ // somebody turns the music off: it slows down and stops, 15.5 to 15.97
  const a = Math.round(15.5 * B * SR), L = Math.round(0.47 * B * SR), end = Math.round(16 * B * SR);
  for (const c of out) { const was = c.slice(a, a + L); for (let i = 0; i < end - a; i++) { const u = i / L, at = i < L ? L * (u - u * u * u / 3) * 0.98 : 0, k = Math.floor(at); c[a + i] = i < L ? lerp(was[k], was[Math.min(L - 1, k + 1)], at - k) * (1 - u ** 5) : 0; } }
}
const file = process.argv[2];
if (process.env.PARTS) for (const [k, b] of Object.entries(s.buses)) console.log(k.padEnd(7), [[0, 4], [4, 8], [8, 12], [12, 14], [14, 15.5], [16, 19], [20, 24], [24, 27.5], [28, 30], [30, 32]].map(([p, q]) => { const l = loudness(b, Math.round(p * B * SR), Math.round(q * B * SR)).all + 20 * Math.log10(LEVEL[k] ?? 0.55); return `${p}-${q}: ${l < -60 ? '  - ' : l.toFixed(0).padStart(4)}`; }).join('  '));
const { sound, loud } = master(out, { target: -14, peak: 0.86 });
wav(file, sound);
console.log(`${file}: ${loud.toFixed(1)} LUFS`);
export { sound };
