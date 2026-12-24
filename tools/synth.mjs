// A small music machine in plain JavaScript: drums, bass, chords, plucks, noises, echo and a hall.
// Used for the film's sound (film/sound.mjs) and for the tunes in the music section (tunes.mjs).
import { writeFileSync } from 'node:fs';
export const SR = 48000, TAU = Math.PI * 2;
export const hz = n => 440 * 2 ** ((n - 69) / 12);                       // 60 is the C in the middle
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const note = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); return STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
let seed = 1;
export const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, noise = () => rnd() * 2 - 1, reseed = n => { seed = n; };

const blep = (t, d) => (t < d ? ((t /= d), t + t - t * t - 1) : t > 1 - d ? ((t = (t - 1) / d), t * t + t + t + 1) : 0);
export const saw = (p, d) => 2 * p - 1 - blep(p, d);
export const square = (p, d, w = 0.5) => { const q = p + w > 1 ? p + w - 1 : p + w; return saw(p, d) - saw(q, d); };
export const tri = p => 4 * Math.abs(p - 0.5) - 1;
export class Filter {                        // one that can be swept without clicking
  constructor() { this.a = this.b = 0, this.f = -1, this.q = -1; }
  set(f, q) { if (Math.abs(f - this.f) < 0.5 && q === this.q) return; (this.f = f), (this.q = q); const g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR); (this.k = 1 / q), (this.g1 = 1 / (1 + g * (g + this.k))), (this.g2 = g * this.g1), (this.g3 = g * this.g2); }
  run(x) { const v = x - this.b, b = this.g1 * this.a + this.g2 * v, l = this.b + this.g2 * this.a + this.g3 * v; (this.a = 2 * b - this.a), (this.b = 2 * l - this.b), (this.low = l), (this.band = b), (this.high = x - this.k * b - l); return this; }
}

export class Song {
  constructor(secs, bpm) { (this.n = Math.ceil(secs * SR)), (this.beat = 60 / bpm), (this.buses = {}), (this.kicks = []), (this.shift = 0); }
  bus(name) { return (this.buses[name] ||= [new Float32Array(this.n), new Float32Array(this.n)]); }
  // make(t, i) gives one sample; pan -1 to 1 (or a function of 0..1), hall and echo: how much goes there
  put(name, at, secs, make, { gain = 1, pan = 0, hall = 0, echo = 0 } = {}) {
    const [l, r] = this.bus(name), H = hall ? this.bus('hall') : 0, D = echo ? this.bus('echo') : 0, from = Math.round(at * SR) + this.shift, len = Math.round(secs * SR), moves = typeof pan === 'function';
    let a = Math.cos((moves ? 0 : pan) * Math.PI / 4 + Math.PI / 4) * 1.414 * gain, b = Math.sin((moves ? 0 : pan) * Math.PI / 4 + Math.PI / 4) * 1.414 * gain;
    for (let i = 0; i < len; i++) {
      const k = from + i;
      if (k >= this.n) break;
      if (moves && !(i & 31)) { const p = clamp(pan(i / len), -1, 1) * Math.PI / 4 + Math.PI / 4; (a = Math.cos(p) * 1.414 * gain), (b = Math.sin(p) * 1.414 * gain); }
      let s = make(i / SR, i);
      if (i > len - 240) s *= (len - i) / 240;            // no clicks at the end
      if (k < 0) continue;
      (l[k] += s * a), (r[k] += s * b);
      if (H) (H[0][k] += s * a * hall), (H[1][k] += s * b * hall);
      if (D) (D[0][k] += s * a * echo), (D[1][k] += s * b * echo);
    }
  }

  // -- drums; at in beats
  kick(b, v = 1, name = 'drums') { this.kicks.push([b * this.beat + this.shift / SR, v]); let p = 0; this.put(name, b * this.beat, 0.42, t => { p += (47 + 118 * Math.exp(-t * 34) + 700 * Math.exp(-t * 260)) / SR; return Math.tanh(2 * Math.sin(TAU * p) * Math.exp(-t * 7) * Math.min(1, t * 1500)) * 0.86 + noise() * 0.1 * Math.exp(-t * 420); }, { gain: v }); }
  clap(b, v = 1, hall = 0.22) { const f = [new Filter(), new Filter()]; f.forEach(q => q.set(1500, 0.9)); for (const k of [0, 1]) this.put('drums', b * this.beat, 0.34, t => { const e = [0, 0.011, 0.023].reduce((s, d) => s + (t >= d ? Math.exp(-(t - d) * 230) : 0), 0) + (t > 0.023 ? 0.62 * Math.exp(-(t - 0.023) * 19) : 0); return f[k].run(noise()).band * e * 1.15; }, { gain: v * 0.62, pan: k ? 0.6 : -0.6, hall }); }
  hat(b, v = 1, open = false, pan = 0.18) { const f = new Filter(); f.set(8200, 0.8); let p = 0; this.put('drums', b * this.beat, open ? 0.24 : 0.07, t => { p += 1 / SR; const m = (square((p * 5123) % 1, 0.1) + square((p * 7411) % 1, 0.15)) * 0.16; return f.run(noise() * 0.8 + m).high * Math.exp(-t * (open ? 15 : 78)); }, { gain: v * 0.3, pan }); }
  shaker(b, v = 1, pan = -0.3) { const f = new Filter(); f.set(6400, 1.4); this.put('drums', b * this.beat, 0.09, t => f.run(noise()).band * Math.min(1, t * 90) * Math.exp(-t * 42), { gain: v * 0.42, pan }); }
  snare(b, v = 1) { const f = new Filter(); f.set(2100, 0.7); let p = 0; this.put('drums', b * this.beat, 0.22, t => { p += (185 + 90 * Math.exp(-t * 60)) / SR; return (f.run(noise()).band * 1.1 * Math.exp(-t * 24) + Math.sin(TAU * p) * 0.55 * Math.exp(-t * 26)); }, { gain: v * 0.62, hall: 0.12 }); }
  rim(b, v = 1, pan = 0, f0 = 1700) { this.put('drums', b * this.beat, 0.06, t => Math.sin(TAU * f0 * t) * Math.exp(-t * 95) + Math.sin(TAU * f0 * 1.62 * t) * 0.5 * Math.exp(-t * 150), { gain: v * 0.4, pan, hall: 0.12 }); }
  crash(b, v = 1, secs = 1.9) { for (const k of [-1, 1]) { const f = new Filter(); f.set(5200, 0.6); this.put('drums', b * this.beat, secs, t => f.run(noise()).high * Math.exp(-t * 3.1) * (0.7 + 0.3 * Math.sin(t * 90 + k)), { gain: v * 0.2, pan: k * 0.75, hall: 0.3 }); } }
  // -- things that sing
  bass(b, n, len, v = 1, bright = 1) { const f = new Filter(), w = hz(n) / SR; let p = rnd(), q = 0; this.put('bass', b * this.beat, len * this.beat + 0.03, t => { (p += w) >= 1 && p--; (q += w) >= 1 && q--; f.set(130 + 950 * bright * Math.exp(-t * 13) + 160 * bright, 1.1); const e = Math.min(1, t * 400) * (t > len * this.beat ? Math.exp(-(t - len * this.beat) * 160) : 1); return Math.tanh((f.run(saw(p, w) * 0.75 + square(p, w, 0.36) * 0.3).low * 1.25 + Math.sin(TAU * q) * 0.7) * e * 1.2) * 0.72; }, { gain: v }); }
  // seven slightly different saws a note, spread out: chords
  chord(b, notes, len, { v = 1, open = 2600, shut = 700, close = 7, attack = 0.004, release = 0.12, spread = 0.011, name = 'chords', hall = 0.3, echo = 0, q = 0.8 } = {}) {
    const L = len * this.beat, total = L + release * 4;
    for (const side of [-1, 1]) {
      const vo = notes.flatMap(n => [-1, -0.62, -0.28, 0, 0.31, 0.66, 0.94].map((d, k) => { const w = hz(n) * (1 + d * spread * (1 + 0.12 * side)) / SR; return { p: rnd(), w, g: (k === 3 ? 1 : 0.62) * (0.62 + 0.38 * Math.sign(d || 1) * side) }; })), f = new Filter(), f2 = new Filter(), k = 0.34 / Math.sqrt(vo.length);
      this.put(name, b * this.beat, total, t => {
        let s = 0;
        for (const o of vo) { (o.p += o.w) >= 1 && o.p--; s += saw(o.p, o.w) * o.g; }
        const e = Math.min(1, t / attack) * (t > L ? Math.exp(-(t - L) / release) : 1);
        f.set(shut + (open - shut) * Math.exp(-t * close), q), f2.set(170, 0.7);
        return f2.run(f.run(s * k).low).high * e;
      }, { gain: v, pan: side * 0.8, hall, echo });
    }
  }
  pluck(b, n, v = 1, { pan = 0, hall = 0.25, echo = 0.32, decay = 7.5, open = 5200, name = 'lead' } = {}) { const f = new Filter(), w = hz(n) / SR; let p = rnd(), q = rnd(); this.put(name, b * this.beat, 0.7, t => { (p += w) >= 1 && p--; (q += w * 1.0043) >= 1 && q--; f.set(420 + open * Math.exp(-t * 20), 1.3); return f.run(saw(p, w) * 0.5 + square(q, w, 0.32) * 0.35 + tri(p) * 0.4).low * Math.min(1, t * 700) * Math.exp(-t * decay); }, { gain: v * 0.42, pan, hall, echo }); }
  lead(b, n, len, v = 1, { from = n, pan = 0 } = {}) { const f = new Filter(); let p = 0, q = 0.3; this.put('lead', b * this.beat, len * this.beat + 0.16, t => { const g = Math.min(1, t / 0.035), w = hz(from + (n - from) * g + 0.13 * Math.sin(TAU * 5.6 * t) * clamp((t - 0.12) * 6)) / SR, L = len * this.beat; (p += w) >= 1 && p--; (q += w * 1.006) >= 1 && q--; f.set(1500 + 3300 * Math.exp(-t * 5), 0.9); return f.run(saw(p, w) * 0.5 + saw(q, w) * 0.5).low * Math.min(1, t * 260) * (t > L ? Math.exp(-(t - L) * 26) : 1); }, { gain: v * 0.34, pan, hall: 0.3, echo: 0.3 }); }
  bell(b, n, v = 1, { pan = 0, hall = 0.45, echo = 0.22, decay = 3.4, ratio = 3.5, bite = 2.1, name = 'lead', secs = 1.6 } = {}) { const w = hz(n); this.put(name, b * this.beat, secs, t => Math.sin(TAU * w * t + bite * Math.exp(-t * 8) * Math.sin(TAU * w * ratio * t)) * Math.exp(-t * decay) * Math.min(1, t * 900), { gain: v * 0.32, pan, hall, echo }); }
  wood(b, n, v = 1, { pan = 0, hall = 0.18, echo = 0, name = 'fx' } = {}) { const w = hz(n); this.put(name, b * this.beat, 0.34, t => (Math.sin(TAU * w * t) * Math.exp(-t * 15) + 0.42 * Math.sin(TAU * w * 3.93 * t) * Math.exp(-t * 48) + 0.12 * noise() * Math.exp(-t * 600)) * Math.min(1, t * 1500), { gain: v * 0.42, pan, hall, echo }); }
  // -- noises
  whoosh(b, to, peak, f0, f1, v = 1, { pan = [0, 0], q = 1.1, hall = 0.2, up = 2.2, down = 2.2, name = 'fx' } = {}) { const f = new Filter(), g = new Filter(), L = (to - b) * this.beat, k = (peak - b) / (to - b); this.put(name, b * this.beat, L, t => { const u = t / L, e = u < k ? (u / k) ** up : ((1 - u) / (1 - k)) ** down; f.set(f0 * (f1 / f0) ** u, q); return f.run(noise()).band * e; }, { gain: v, pan: u => lerp(pan[0], pan[1], u), hall }); }
  tone(b, to, f0, f1, v = 1, { curve = 1, hall = 0.2, pan = 0, shape = 'sine', name = 'fx', vib = 0, up = 0.02, down = 0.05, echo = 0 } = {}) { let p = 0; const L = (to - b) * this.beat; this.put(name, b * this.beat, L, t => { const u = t / L, w = f0 * (f1 / f0) ** (u ** curve) * (1 + vib * Math.sin(TAU * 7 * t)) / SR; (p += w) >= 1 && p--; const s = shape === 'sine' ? Math.sin(TAU * p) : shape === 'tri' ? tri(p) : saw(p, w); return s * Math.min(1, u / up) * Math.min(1, (1 - u) / down); }, { gain: v, pan, hall, echo }); }
  boom(b, v = 1, secs = 1.5, f0 = 92) { let p = 0; const f = new Filter(); f.set(240, 0.8); this.put('fx', b * this.beat, secs, t => { p += (31 + (f0 - 31) * Math.exp(-t * 7)) / SR; return Math.tanh(1.7 * Math.sin(TAU * p) * Math.exp(-t * 3.1) * Math.min(1, t * 900)) * 0.8 + f.run(noise()).low * 1.6 * Math.exp(-t * 20); }, { gain: v, hall: 0.12 }); }
  click(b, v = 1, f0 = 2600, { pan = 0, hall = 0.08, decay = 180 } = {}) { const f = new Filter(); f.set(f0, 3.2); this.put('fx', b * this.beat, 0.05, t => (f.run(noise()).band * 1.6 + Math.sin(TAU * f0 * 0.5 * t) * 0.4) * Math.exp(-t * decay), { gain: v, pan, hall }); }

  // -- putting it together. Buses that duck under the kick: how deep. Returns [left, right]
  mix({ gains = {}, duck = {}, echo = 0.75, back = 0.4, room = 1, decay = 2.3, fade } = {}) {
    const n = this.n, out = [new Float32Array(n), new Float32Array(n)], dip = new Float32Array(n);
    for (const [at, v] of this.kicks) { const from = Math.round(at * SR), L = Math.round(0.30 * SR); for (let i = 0; i < L; i++) if (from + i < n && from + i >= 0) dip[from + i] = Math.max(dip[from + i], Math.min(1, v) * (i < 200 ? i / 200 : (1 - i / L) ** 1.7)); }
    const E = this.buses.echo, H = this.bus('hall');
    if (E) {                                 // the echo goes from side to side
      const d = Math.round(echo * this.beat * SR), lp = [0, 0], hp = [0, 0], w = [new Float32Array(n), new Float32Array(n)];
      for (let i = 0; i < n; i++) for (const c of [0, 1]) { let s = (c ? 0 : (E[0][i] + E[1][i]) * 0.7) + (i >= d ? w[1 - c][i - d] * (c ? 1 : back) : 0); (lp[c] += (s - lp[c]) * 0.42), (hp[c] += (lp[c] - hp[c]) * 0.03), (w[c][i] = lp[c] - hp[c]); }
      for (let i = d; i < n; i++) for (const c of [0, 1]) { const s = w[c][i - d] * 0.8; (out[c][i] += s * (1 - 0.5 * dip[i])), (H[c][i] += s * 0.25); }
    }
    const wet = hall(H[0], H[1], decay);
    for (const [name, [l, r]] of Object.entries(this.buses)) {
      if (name === 'hall' || name === 'echo') continue;
      const g = gains[name] ?? 1, k = duck[name] ?? 0;
      for (let i = 0; i < n; i++) { const m = g * (1 - k * dip[i]); (out[0][i] += l[i] * m), (out[1][i] += r[i] * m); }
    }
    for (let i = 0; i < n; i++) { const m = room * (1 - 0.35 * dip[i]); (out[0][i] += wet[0][i] * m), (out[1][i] += wet[1][i] * m); }
    if (fade) for (let i = 0; i < n; i++) { const m = fade(i / SR); (out[0][i] *= m), (out[1][i] *= m); }
    return out;
  }
}
function hall(l, r, decay) {                 // eight echoes that feed each other
  const n = l.length, D = [1433, 1801, 2251, 2707, 3203, 3673, 4297, 4793], lines = D.map(d => new Float32Array(d)), at = D.map(() => 0), damp = D.map(() => 0), low = [0, 0], g = D.map(d => 10 ** (-3 * d / SR / decay)), out = [new Float32Array(n), new Float32Array(n)], pre = Math.round(0.017 * SR), ap = [[241, 397, 613], [263, 419, 577]].map(a => a.map(d => ({ b: new Float32Array(d), i: 0 })));
  for (let i = 0; i < n; i++) {
    const x = [l, r].map((s, c) => { let v = i >= pre ? s[i - pre] : 0; for (const a of ap[c]) { const y = a.b[a.i], w = v + y * 0.62; (a.b[a.i] = w), (a.i = (a.i + 1) % a.b.length), (v = y - w * 0.62); } low[c] += (v - low[c]) * 0.02; return v - low[c]; });
    const o = lines.map((b, k) => (damp[k] += (b[at[k]] - damp[k]) * 0.62) * g[k]), s = o.reduce((a, v) => a + v, 0) / 4;
    for (let k = 0; k < 8; k++) (lines[k][at[k]] = o[k] - s + x[k & 1] * 0.5), (at[k] = (at[k] + 1) % D[k]);
    (out[0][i] = (o[0] + o[2] - o[5] + o[7]) * 0.7), (out[1][i] = (o[1] + o[3] - o[4] + o[6]) * 0.7);
  }
  return out;
}

// -- the last steps: as loud as the web likes it, never too loud
export function loudness([l, r], from = 0, to = l.length) {   // in LUFS, after ITU-R BS.1770
  const biquad = (b0, b1, b2, a1, a2) => x => { const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; (x2 = x1), (x1 = x[i]), (y2 = y1), (y1 = v), (y[i] = v); } return y; };
  const shelf = biquad(1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585), rumble = biquad(1, -2, 1, -1.99004745483398, 0.99007225036621), k = [l, r].map(c => rumble(shelf(c.subarray(from, to))));
  const size = 0.4 * SR, power = [];
  for (let i = 0; i + size <= to - from; i += size / 4) { let s = 0; for (const c of k) for (let j = i; j < i + size; j++) s += c[j] * c[j]; power.push(s / size); }
  const db = p => -0.691 + 10 * Math.log10(p + 1e-12), mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), some = power.filter(p => db(p) > -70), gate = db(mean(some)) - 10;
  return { all: db(mean(some.filter(p => db(p) > gate))), parts: power.map(db) };
}
export function master([l, r], { target = -14, peak = 0.87, air = 0 } = {}) {
  const n = l.length;
  if (air) for (const c of [l, r]) { const f = new Filter(); f.set(3200, 0.6); for (let i = 0; i < n; i++) c[i] += air * f.run(c[i]).high; }        // a little more sparkle
  for (const c of [l, r]) { let a = 0; for (let i = 0; i < n; i++) (a += (c[i] - a) * 0.0036), (c[i] -= a); }            // nothing below 27 Hz
  let env = 0;
  let g = 10 ** ((target - loudness([l, r]).all) / 20);
  for (let round = 0; round < 3; round++) {
    const L = new Float32Array(n), R = new Float32Array(n), ahead = 240, need = new Float32Array(n);
    env = 0;
    for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(l[i]), Math.abs(r[i])) * g, over = Math.max(0, 20 * Math.log10(p + 1e-9) + 11); env = over > env ? env + (over - env) * 0.006 : env + (over - env) * 0.00012; const m = 10 ** (-env * 0.28 / 20) * g; (L[i] = l[i] * m), (R[i] = r[i] * m); }   // holds the loud parts back a little
    for (let i = 0; i < n; i++) for (const c of [L, R]) { const x = c[i], a = Math.abs(x); if (a > 0.62) c[i] = Math.sign(x) * (0.62 + 0.38 * Math.tanh((a - 0.62) / 0.38)); }      // rounds the tops off
    let hold = 1;
    for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(L[Math.min(n - 1, i + ahead)]), Math.abs(R[Math.min(n - 1, i + ahead)])), want = p > peak ? peak / p : 1; hold = want < hold ? Math.max(want, hold - 1 / ahead) : hold + (1 - hold) * 0.0004; need[i] = Math.min(hold, 1); }
    for (let i = 0; i < n; i++) (L[i] = clamp(L[i] * need[i], -peak, peak)), (R[i] = clamp(R[i] * need[i], -peak, peak));
    const now = loudness([L, R]).all;
    if (round === 2 || Math.abs(now - target) < 0.15) return { sound: [L, R], loud: now };
    g *= 10 ** ((target - now) / 20);
  }
}
export function wav(file, [l, r]) {
  const n = l.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0), b.writeUInt32LE(36 + n * 4, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(2, 22), b.writeUInt32LE(SR, 24), b.writeUInt32LE(SR * 4, 28), b.writeUInt16LE(4, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(clamp(l[i], -1, 1) * 32766 + rnd() - 0.5), 44 + i * 4), b.writeInt16LE(Math.round(clamp(r[i], -1, 1) * 32766 + rnd() - 0.5), 46 + i * 4);
  writeFileSync(file, b);
}
