// The four songs of the music section, written for it: each a loop without a seam.
//   node tools/tunes.mjs          -> assets/audio/tune-0.m4a ... tune-3.m4a (uses the Mac's afconvert)
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Song, note, reseed, master, wav, clamp, tri, SR, TAU } from './synth.mjs';
const n = t => t.split(' ').map(note), OUT = new URL('../assets/audio/', import.meta.url).pathname, BEFORE = 0.1, AFTER = 0.3;

const keys = (s, b, notes, v, secs = 2.4) => notes.forEach((q, i) => s.bell(b + i * 0.012, q, v * (i ? 0.62 : 0.8), { ratio: 1, bite: 1.1, decay: 1.7, secs, pan: -0.45 + 0.9 * i / notes.length, hall: 0.3, echo: 0.08, name: 'keys' }));
const strum = (s, b, notes, v, up) => (up ? [...notes].reverse() : notes).forEach((q, i) => s.pluck(b + i * 0.028, q, v * (1 - i * 0.07), { pan: -0.3 + 0.15 * i, decay: up ? 13 : 8, open: 3600, echo: 0, hall: 0.18, name: 'keys' }));
const whistle = (s, b, q, len, v) => { let p = 0; const L = len * s.beat; s.put('lead', b * s.beat, L + 0.1, t => { p += 440 * 2 ** ((q - 69 - 0.9 * Math.exp(-t * 38) + 0.16 * Math.sin(TAU * 5.4 * t) * clamp((t - 0.14) * 5)) / 12) / SR; return (Math.sin(TAU * p) + 0.16 * tri(p % 1)) * Math.min(1, t * 34) * (t > L ? Math.exp(-(t - L) * 38) : 1); }, { gain: v * 0.3, pan: 0.1, hall: 0.4, echo: 0.22 }); };

const SONGS = [
  { name: 'Slow Sun', bpm: 84, beats: 16, air: 1.9, gains: { drums: 0.95, bass: 0.46, keys: 1.15, lead: 0.8 }, duck: { bass: 0.4, keys: 0.22 }, room: 0.8, decay: 2.6, play(s) {
    const swing = 0.09;
    [['F3 A3 C4 E4 G4', 'F1'], ['E3 G3 B3 D4 G4', 'E1'], ['D3 F3 A3 C4 E4', 'D2'], ['C3 G3 B3 D4 E4', 'C2']].forEach(([c, r], i) => {
      const b = i * 4, k = n(c), q = note(r) + (r === 'E1' || r === 'F1' ? 12 : 0);
      keys(s, b, k, 0.95), keys(s, b + 1.5 + swing, k.slice(1), 0.42, 1.2), keys(s, b + 2.75, k.slice(2), 0.5, 1.4);
      s.bass(b, q, 1.25, 0.9, 0.35), s.bass(b + 2.5 + swing, q + 7, 0.35, 0.6, 0.35), s.bass(b + 3.25, q + 12, 0.4, 0.5, 0.35);
      s.kick(b, 0.85), s.kick(b + 2.5 + swing, 0.7), i % 2 && s.kick(b + 3.75, 0.35);
      for (const at of [1, 3]) s.snare(b + at, 0.36), s.rim(b + at, 0.5, 0.2);
      for (let h = 0; h < 8; h++) s.hat(b + h / 2 + (h % 2 ? swing : 0), h % 2 ? 0.5 : 0.28, h === 7, 0.3), s.shaker(b + h / 2 + 0.25 + swing / 2, 0.22);
    });
    [[0.5, 'A4', 0.6], [1, 'C5', 0.7], [2, 'E5', 0.9], [3.5, 'G5', 0.45], [4.5, 'D5', 0.8], [5.5, 'B4', 0.6], [6.5, 'G4', 0.6], [8.5, 'C5', 0.8], [9.5, 'A4', 0.6], [10, 'F4', 0.5], [11, 'E4', 0.7], [12, 'G4', 0.8], [14.5, 'B4', 0.55], [15, 'D5', 0.7]].forEach(([b, q, v]) => s.bell(b + (b % 1 ? swing : 0), note(q) + 12, v * 0.8, { ratio: 2, bite: 0.7, decay: 2.6, hall: 0.55, echo: 0.35 }));
  } },
  { name: 'Paper Boats', bpm: 126, beats: 24, air: 1.1, gains: { drums: 0.7, bass: 0.46, keys: 1, lead: 0.95, fx: 0.6 }, duck: {}, room: 0.95, decay: 2.4, play(s) {
    ['G3 B3 D4 G4', 'E3 B3 D4 G4', 'C3 G3 B3 E4', 'D3 A3 D4 F#4', 'B2 G3 B3 D4', 'C3 G3 C4 E4', 'A2 E3 G3 C4', 'D3 A3 C4 F#4'].forEach((c, i) => {
      const k = n(c), b = i * 3;
      [0, 1, 2, 3, 2, 1].forEach((q, j) => s.pluck(b + j / 2, k[q] + 12, j ? 0.42 : 0.55, { pan: j % 2 ? 0.5 : -0.4, decay: 8, open: 2600, hall: 0.35, echo: 0.12, name: 'keys' }));
      s.bass(b, k[0] - (k[0] > 50 ? 12 : 0), 0.9, 0.8, 0.22), s.bass(b + 2, k[1] - 12, 0.4, 0.35, 0.2);
      s.kick(b, 0.4), s.rim(b + 1, 0.4, -0.3, 1500), s.rim(b + 2, 0.55, 0.3, 1900), s.shaker(b + 0.5, 0.25), s.shaker(b + 1.5, 0.35), s.shaker(b + 2.5, 0.3);
      s.wood(b + 1, k[2] + 24, 0.14, { pan: 0.6 }), s.wood(b + 2.5, k[3] + 12, 0.12, { pan: -0.6 });
    });
    [[0, 'B5', 1], [1, 'D6', 0.8], [2, 'G6', 0.9], [3, 'F#6', 0.9], [5, 'E6', 0.7], [6, 'E6', 0.9], [7, 'G6', 0.75], [8, 'B6', 0.85], [9, 'A6', 0.9], [11, 'F#6', 0.7], [12, 'D6', 0.9], [13, 'G6', 0.75], [14, 'B6', 0.85], [15, 'C7', 0.9], [17, 'B6', 0.6], [18, 'A6', 0.85], [19, 'G6', 0.7], [20, 'E6', 0.7], [21, 'F#6', 0.9]].forEach(([b, q, v]) => s.bell(b, note(q) - 12, v * 0.85, { ratio: 4, bite: 0.8, decay: 3.6, hall: 0.5, echo: 0.2, pan: 0.05 }));
  } },
  { name: 'Night Tram', bpm: 104, beats: 32, air: 1.3, gains: { drums: 0.95, bass: 0.5, pad: 0.95, keys: 0.7, lead: 0.72 }, duck: { bass: 0.5, pad: 0.5, keys: 0.25 }, room: 0.75, decay: 2.2, play(s) {
    [['A2 E3 A3 B3 C4 E4', 'A1'], ['F2 C3 A3 C4 E4', 'F1'], ['C3 G3 C4 D4 E4', 'C2'], ['G2 D3 G3 A3 B3 D4', 'G1']].forEach(([c, r], i) => {
      const b = i * 8, k = n(c), q = note(r), up = k.slice(-4);
      s.chord(b, k, 7.6, { v: 0.62, open: 2100, shut: 800, close: 0.45, attack: 0.16, release: 0.3, name: 'pad', hall: 0.4 });
      for (let e = 0; e < 16; e++) s.bass(b + e / 2, q + (e % 4 === 3 ? 12 : 0), 0.36, e % 2 ? 0.72 : 0.9, 0.8);
      for (let e = 0; e < 32; e++) if (e % 8 !== 7) s.pluck(b + e / 4, up[[0, 2, 1, 3, 2, 1, 3, 0][e % 8] % up.length] + 12, e % 4 ? 0.34 : 0.46, { pan: Math.sin(e * 0.8) * 0.65, decay: 12, open: 3400, echo: 0.34, name: 'keys' });
      for (const at of [0, 2.5, 4, 6.5]) s.kick(b + at, at % 4 ? 0.7 : 0.95);
      for (const at of [1, 3, 5, 7]) s.snare(b + at, 0.8), s.clap(b + at, 0.45, 0.5);
      for (let e = 0; e < 16; e++) s.hat(b + e / 2, e % 2 ? 0.55 : 0.32, e % 8 === 7, 0.25);
      i === 3 && [7, 7.25, 7.5, 7.75].forEach((at, j) => s.snare(b + at, 0.4 + j * 0.1));
    });
    [[0, 'E5', 1.4], [1.5, 'D5', 0.45], [2, 'C5', 0.95], [3, 'A4', 0.95], [4, 'B4', 1.4], [5.5, 'C5', 2], [8, 'A5', 1.4], [9.5, 'G5', 0.45], [10, 'E5', 0.95], [11, 'C5', 0.95], [12, 'D5', 1.4], [13.5, 'E5', 2], [16, 'G5', 1.4], [17.5, 'E5', 0.45], [18, 'D5', 0.95], [19, 'C5', 0.95], [20, 'D5', 1.4], [21.5, 'G5', 2], [24, 'B4', 1.4], [25.5, 'D5', 0.45], [26, 'G5', 1.4], [27.5, 'F#5', 0.45], [28, 'D5', 2.9]].forEach(([b, q, len]) => s.lead(b, note(q === 'F#5' ? 'F5' : q), len, 0.8));
  } },
  { name: 'Kites', bpm: 118, beats: 32, air: 1.6, gains: { drums: 0.85, bass: 0.48, keys: 1.15, lead: 0.9 }, duck: { bass: 0.35, keys: 0.15 }, room: 0.7, decay: 1.7, play(s) {
    const C = [['D4 F#4 A4 D5', 'D2'], ['C#4 E4 A4 E5', 'A1'], ['D4 F#4 B4 D5', 'B1'], ['D4 G4 B4 D5', 'G1']];
    for (let i = 0; i < 8; i++) {
      const [c, r] = C[i % 4], b = i * 4, k = n(c), q = note(r);
      strum(s, b, k, 0.72), strum(s, b + 1, k, 0.5), strum(s, b + 1.5, k, 0.42, 1), strum(s, b + 2.5, k, 0.46, 1), strum(s, b + 3, k, 0.55), strum(s, b + 3.5, k, 0.4, 1);
      s.bass(b, q, 0.8, 0.9, 0.45), s.bass(b + 1.5, q, 0.35, 0.6, 0.45), s.bass(b + 2, q + 7, 0.7, 0.75, 0.45), s.bass(b + 3.5, q + 12, 0.35, 0.5, 0.45);
      for (let e = 0; e < 4; e++) s.kick(b + e, e % 2 ? 0.45 : 0.8), e % 2 && s.clap(b + e, 0.75);
      for (let e = 0; e < 16; e++) s.shaker(b + e / 4, [0.5, 0.2, 0.38, 0.24][e % 4], 0.35), e % 4 === 2 && s.hat(b + e / 4, 0.45, false, -0.3);
      i % 4 === 3 && [3, 3.5, 3.75].forEach(at => s.rim(b + at, 0.6, 0.4, 1300));
    }
    [[0, 'A5', 0.9], [1, 'B5', 0.45], [1.5, 'A5', 0.45], [2, 'F#5', 0.9], [3, 'D5', 0.9], [4, 'E5', 1.4], [5.5, 'C#5', 0.45], [6, 'E5', 1.7], [8, 'F#5', 0.9], [9, 'G5', 0.45], [9.5, 'F#5', 0.45], [10, 'D5', 0.9], [11, 'B4', 0.9], [12, 'D5', 1.4], [13.5, 'E5', 0.45], [14, 'D5', 1.7],
      [16, 'A5', 0.9], [17, 'B5', 0.45], [17.5, 'A5', 0.45], [18, 'D6', 0.9], [19, 'A5', 0.9], [20, 'C#6', 1.4], [21.5, 'B5', 0.45], [22, 'A5', 1.7], [24, 'B5', 0.9], [25, 'A5', 0.45], [25.5, 'F#5', 0.45], [26, 'F#5', 0.9], [27, 'D5', 0.9], [28, 'E5', 0.9], [29, 'F#5', 0.45], [29.5, 'G5', 0.45], [30, 'D5', 1.6]].forEach(([b, q, len]) => whistle(s, b, note(q), len, 0.85));
  } },
];

mkdirSync(OUT, { recursive: true });
const lengths = [];
SONGS.forEach((song, i) => {
  if (process.env.ONLY && +process.env.ONLY !== i) return;
  const L = Math.round(song.beats * 60 / song.bpm * SR), s = new Song(3 * L / SR, song.bpm);
  for (let k = 0; k < 3; k++) reseed(100 + i), (s.shift = k * L), song.play(s);      // three times the same, and the middle one is kept
  const { sound, loud } = master(s.mix({ gains: song.gains, duck: song.duck, room: song.room, decay: song.decay, back: 0.34 }), { target: -16, peak: 0.84, air: song.air });
  const a = L - Math.round(BEFORE * SR), z = 2 * L + Math.round(AFTER * SR), file = join(process.env.KEEP || tmpdir(), `deskbar-tune-${i}.wav`), out = join(OUT, `tune-${i}.m4a`);
  let worst = 0; for (let k = 0; k < 2000; k++) worst = Math.max(worst, Math.abs(sound[0][L + k] - sound[0][2 * L + k]));
  wav(file, sound.map(c => c.subarray(a, z)));
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '112000', '-s', '2', file, out]);
  process.env.KEEP || rmSync(file), (lengths[i] = +(L / SR).toFixed(6));
  console.log(`${song.name}: ${(L / SR).toFixed(3)} s, ${loud.toFixed(1)} LUFS, ${(statSync(out).size / 1024).toFixed(0)} KB, seam ${(worst * 100).toFixed(2)}%`);
});
console.log('loops in assets/js/site.js:', JSON.stringify(lengths), 'from', BEFORE);
