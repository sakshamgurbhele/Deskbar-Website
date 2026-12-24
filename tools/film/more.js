// The rest of the film: four worlds that burst out of the bar, Claude's lamp, the pets, the inside, good night.
'use strict';
const at2 = (pts, t) => {                    // a smooth way through [when, ...values]
  let i = 0;
  while (i < pts.length - 2 && t > pts[i + 1][0]) i++;
  const p = k => pts[Math.max(0, Math.min(pts.length - 1, k))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], u = clamp((t - b[0]) / (c[0] - b[0]), -0.5, 1.5);
  return b.slice(1).map((_, k) => { k++; const m0 = (c[k] - a[k]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m1 = (d[k] - b[k]) / (d[0] - b[0] || 1) * (c[0] - b[0]), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1; });
};
const whirl = (b, from, to, s = 1.1) => {    // 0 to 1, drawing back first and swinging past the end
  const u = clamp((b - from) / (to - from)), v = 2 * u;
  return u < 0.5 ? v * v * ((s + 1) * v - s) / 2 : ((v - 2) ** 2 * ((s + 1) * (v - 2) + s) + 2) / 2;
};
const grad = (x, y0, y1, a, b) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, css(a)), g.addColorStop(1, css(b)); return g; };
const glowAt = (x, cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, css(c, a)), g.addColorStop(1, css(c, 0)), (x.fillStyle = g), x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };

function jet(x, px, py, s, turn, a = 1, c = 0xffffff) {       // seen from above, its nose to the right
  x.save(), x.translate(px, py), x.rotate(turn), x.scale(s, s), (x.globalAlpha *= a);
  const wing = k => { x.beginPath(), x.moveTo(0.3, 0.07 * k), x.lineTo(-0.2, 0.98 * k), x.quadraticCurveTo(-0.27, 1.04 * k, -0.4, 1.0 * k), x.lineTo(-0.2, 0.07 * k), x.closePath(), x.fill(), x.beginPath(), x.moveTo(-0.74, 0.04 * k), x.lineTo(-0.98, 0.38 * k), x.lineTo(-1.1, 0.38 * k), x.lineTo(-0.98, 0.03 * k), x.closePath(), x.fill(); };
  x.fillStyle = css(mixc(c, 0x0a3d33, 0.12)), wing(-1), (x.fillStyle = css(mixc(c, 0x0a3d33, 0.26))), wing(1);
  for (const k of [-1, 1]) pill(x, -0.02, 0.4 * k - 0.055, 0.26, 0.11, 0.055, css(mixc(c, 0x0a3d33, 0.4)));
  const body = (y0, col) => { x.fillStyle = col, x.beginPath(), x.moveTo(1.05, 0), x.bezierCurveTo(0.96, y0 * 0.8, 0.7, y0, 0.5, y0), x.lineTo(-0.6, y0), x.bezierCurveTo(-0.9, y0 * 0.8, -1.05, y0 * 0.4, -1.12, 0), x.closePath(), x.fill(); };
  body(-0.105, css(c)), body(0.105, css(mixc(c, 0x0a3d33, 0.14)));
  x.restore();
}
function cloud(x, cx, cy, s, c) {
  x.fillStyle = c, x.beginPath(), x.arc(cx - 1.1 * s, cy, 0.76 * s, 0, TAU), x.arc(cx - 0.1 * s, cy - 0.55 * s, 1.12 * s, 0, TAU), x.arc(cx + 1.15 * s, cy - 0.06 * s, 0.86 * s, 0, TAU), x.fill(), pill(x, cx - 1.86 * s, cy - 0.3 * s, 3.87 * s, 1.1 * s, 0.55 * s, c);
}
// a football: twelve black patches on a ball that really turns
const ICO = (() => { const p = (1 + Math.sqrt(5)) / 2, v = []; for (const a of [-1, 1]) for (const c of [-p, p]) v.push([0, a, c], [a, c, 0], [c, 0, a]); const l = Math.hypot(1, p); return v.map(q => q.map(n => n / l)); })();
function football(x, cx, cy, r, turn, tilt, tint = 0xffffff, dark = 1) {
  const c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt), spin = ([a, b, d]) => { const y = b * c - d * s, z = b * s + d * c; return [a * ct + z * st, y, z * ct - a * st]; };
  const V = ICO.map(spin), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  x.save(), x.translate(cx, cy), x.scale(r, r), x.beginPath(), x.arc(0, 0, 1, 0, TAU), x.clip();
  x.fillStyle = css(tint), x.fillRect(-1, -1, 2, 2);
  const corner = (a, b, t = 0.352) => { const d = b.map((v, i) => v - a[i] * dot(a, b)), l = Math.hypot(...d); return a.map((v, i) => v * Math.cos(t) + d[i] / l * Math.sin(t)); };
  x.strokeStyle = css(0x3a3f52, 0.7 * dark), x.lineWidth = 0.045;
  V.forEach((a, i) => {
    const near = V.map((q, k) => [k, dot(a, q)]).filter(([k, d]) => k !== i && d > 0.4).map(([k]) => k), up = Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const e1 = corner(a, up, Math.PI / 2), e2 = [a[1] * e1[2] - a[2] * e1[1], a[2] * e1[0] - a[0] * e1[2], a[0] * e1[1] - a[1] * e1[0]];
    const ring_ = near.map(k => corner(a, V[k])).sort((p, q) => Math.atan2(dot(p, e2), dot(p, e1)) - Math.atan2(dot(q, e2), dot(q, e1)));
    for (const k of near) if (k > i) { const p = corner(a, V[k]), q = corner(V[k], a); if (p[2] > -0.1 && q[2] > -0.1) x.beginPath(), x.moveTo(p[0], p[1]), x.lineTo(q[0], q[1]), x.stroke(); }
    if (a[2] > -0.25) x.fillStyle = css(0x23263a, dark), x.beginPath(), ring_.forEach((p, k) => { const z = p[2] < 0 ? 1 / Math.hypot(p[0], p[1]) : 1; k ? x.lineTo(p[0] * z, p[1] * z) : x.moveTo(p[0] * z, p[1] * z); }), x.closePath(), x.fill();
  });
  const g = x.createRadialGradient(-0.35, -0.42, 0.1, 0, 0, 1.12);
  g.addColorStop(0, `rgb(255 255 255 / ${0.35 * dark})`), g.addColorStop(0.5, 'rgb(255 255 255 / 0)'), g.addColorStop(1, `rgb(40 20 50 / ${0.5 * dark})`), (x.fillStyle = g), x.fillRect(-1, -1, 2, 2), x.restore();
}

// == 8 to 16: planes, rain, a goal, a song ===========================================================
const HEAD = 338, SIZE = 236;                 // the line of words behind the bar
const TINT = [[[0.26, 0.46, 0.40], [0.07, 0.22, 0.17]], [[0.30, 0.42, 0.58], [0.07, 0.13, 0.24]], [[0.66, 0.36, 0.48], [0.32, 0.05, 0.17]], [[0.78, 0.50, 0.32], [0.36, 0.12, 0.14]]];
const blend = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
function poseW(b) {
  const beat = hitAt(b, Math.floor(b + 1e-9), 8), t = (b - 8) * B, f1 = whirl(b, 9.46, 10.14), f2 = whirl(b, 11.5, 12.14), f3 = whirl(b, 13.5, 14.16), hop = (f, u) => Math.sin(clamp((b - f) / u) * Math.PI);
  const down = E.in2(clamp((b - 15.62) / 0.38)), pump = b > 14 && b < 15.6 ? 0.05 * hitAt(b, Math.floor(b * 2 + 1e-9) / 2, 11) : 0;
  return {
    at: { x: 960 + 26 * Math.sin(b * 0.8), y: lerp(774 + 8 * Math.sin(b * 1.6) - 130 * hop(9.46, 0.68) - 90 * hop(11.5, 0.64) - 215 * hop(13.5, 0.66), 742, down), w: lerp(170, 1150, E.expo(clamp((b - 8) / 0.62))) * (1 + 0.022 * beat + pump) * (1 - 0.2 * hop(13.5, 0.66)) },
    yaw: -16 + (b - 8) * 3.4 + 360 * f2 + 5 * ring((b - 11) * B, 6, 7), pitch: 360 * f1, roll: -360 * f3 + 3 * ring((b - 13) * B, 6, 6), high: lerp(9, 10, down), floor: false,
  };
}
const HERO = [[8.42, 690, 790, 22], [8.85, 1190, 730, 60], [9.18, 1640, 470, 120], [9.42, 1330, 262, 170], [9.7, 560, 250, 250], [10.0, -520, 330, 430], [10.3, -1700, 460, 600]];
function planes(x, b) {                       // a radar as big as the room
  const cx = 960, cy = 774, g = x.createRadialGradient(cx, cy, 60, cx, cy, 1250), turn = (b - 8) * Math.PI * 1.1 - 2.2;
  g.addColorStop(0, '#1c8468'), g.addColorStop(0.55, '#0d4a3c'), g.addColorStop(1, '#06261f'), (x.fillStyle = g), x.fillRect(-400, -400, W + 800, H + 800);
  const s = x.createConicGradient(turn - 1.5, cx, cy);
  s.addColorStop(0, 'rgb(90 240 185 / 0)'), s.addColorStop(1.5 / TAU, 'rgb(90 240 185 / .5)'), s.addColorStop(1.5 / TAU + 0.0005, 'rgb(90 240 185 / 0)'), s.addColorStop(1, 'rgb(90 240 185 / 0)');
  x.fillStyle = s, x.beginPath(), x.arc(cx, cy, 1400, 0, TAU), x.fill();
  for (let i = 1; i < 9; i++) hoop(x, cx, cy, 165 * i * E.out3(clamp((b - 7.98 - i * 0.03) / 0.5)), 3, 'rgb(120 245 200 / .34)');
  for (let i = 0; i < 4; i++) { const n = (b - 8) / 1 - i; if (n > 0 && n < 1) hoop(x, cx, cy, 1500 * E.out2(n), 26 * (1 - n), 'rgb(150 255 215 / .35)'); }
  for (let i = 0; i < 11; i++) {               // the others up there
    const r = 420 + 90 * ((i * 5) % 9), a = i * 2.399 + (b - 8) * 0.05, since = (((turn - a) % TAU) + TAU) % TAU, on = clamp((b - 8.1) * 4) * (0.3 + 0.7 * Math.exp(-since * 0.9)), px = cx + r * Math.cos(a), py = cy + r * Math.sin(a) * 0.98;
    jet(x, px, py, 30, i * 1.7, on, 0xd6ffef), hoop(x, px, py, 34 + 60 * (1 - Math.exp(-since * 3)), 3, css(0x8dfad0, 0.7 * Math.exp(-since * 2.4)));
  }
  const near = at2(HERO, b);
  type(x, 'spots planes', { at: [960, HEAD], size: SIZE, align: 0.5, each: (k, n, lx) => {
    const u = clamp((b - 8.06 - k * 0.022) / 0.5), e = 1 - E.out5(u);
    let hit = 9;                              // when the plane gets to this letter
    for (let q = 9.36; q < 10; q += 0.01) if (at2(HERO, q)[0] < lx + 60) { hit = q; break; }
    const t = Math.max(0, b - hit) * B, dir = k % 2 ? 1 : -1;
    return { x: -1300 * e - 2300 * t, y: 420 * e * e + dir * 1250 * t + 900 * t * t, turn: -0.9 * e + dir * 7 * t, a: u <= 0 ? 0 : 1 };
  } });
}
function hero(x, b) {
  if (b < 8.4 || b > 10.3) return;
  const [px, py, s] = at2(HERO, b), q = at2(HERO, b + 0.02), a = Math.atan2(q[1] - py, q[0] - px);
  for (const side of [-1, 1]) {                // two white trails, thinner the older they are
    x.beginPath();
    const pts = [];
    for (let i = 0; i <= 26; i++) { const t = b - i * 0.024; if (t < 8.42) break; const [ax, ay, as] = at2(HERO, t), n = at2(HERO, t + 0.02), d = Math.atan2(n[1] - ay, n[0] - ax); pts.push([ax - Math.sin(d) * side * as * 0.4 - Math.cos(d) * as * 0.2, ay + Math.cos(d) * side * as * 0.4 - Math.sin(d) * as * 0.2, as * 0.085 * (1 - i / 27)]); }
    for (let i = 1; i < pts.length; i++) x.strokeStyle = `rgb(255 255 255 / ${0.75 * (1 - i / 27)})`, x.lineWidth = pts[i][2] + 0.5, x.beginPath(), x.moveTo(pts[i - 1][0], pts[i - 1][1]), x.lineTo(pts[i][0], pts[i][1]), x.stroke();
  }
  x.save(), x.shadowColor = 'rgb(0 20 14 / .45)', x.shadowBlur = s * 0.3, x.shadowOffsetY = s * 0.35, jet(x, px, py, s, a, 1), x.restore();
}
function curtain(x, b) {                      // clouds pulled across by the plane
  const X = lerp(2500, -700, E.io(clamp((b - 9.55) / 0.5))), path = (off, r) => { x.beginPath(), x.rect(X + off, -500, 5000, 2200); for (let i = 0; i < 8; i++) { const q = r * (0.8 + 0.5 * rnd(i + 3)); x.moveTo(X + off + q, -40 + i * 170), x.arc(X + off + 20 * rnd(i), -40 + i * 170, q, 0, TAU); } };
  return { path, X };
}
const drop = (x, px, py, l, a, w = 5) => { x.strokeStyle = `rgb(214 234 255 / ${a})`, x.lineWidth = w, x.beginPath(), x.moveTo(px, py), x.lineTo(px - l * 0.16, py + l), x.stroke(); };
function shower(x, b, n, seed, top, bottom, w, a) {
  const t = (b - 9.6) * B;
  for (let i = 0; i < n; i++) { const v = 2100 + 900 * rnd(i + seed), l = 60 + 70 * rnd(i + seed + 9), h = bottom - top + l, y = (rnd(i + seed + 50) * h + v * t) % h; drop(x, rnd(i + seed + 90) * 2200 - y * 0.16, top - l + y, l, a * (0.5 + 0.5 * rnd(i + 4)), w * (0.6 + 0.6 * rnd(i + seed + 2))); }
}
const BOLT = [[0, 0], [-0.2, 0.4], [-0.04, 0.38], [-0.24, 0.72], [-0.09, 0.7], [-0.26, 1.06], [0.1, 0.56], [-0.05, 0.59], [0.17, 0.26], [0.02, 0.29], [0.16, 0]];
function rain(x, b) {
  x.fillStyle = grad(x, 0, H, 0x4b7fb4, 0x142b49), x.fillRect(-400, -400, W + 800, H + 800);
  const f = Math.max(hitAt(b, 11, 7), 0.75 * hitAt(b, 11.5, 9));
  for (const [c, y, r, v, seed] of [[0x5d88b8, 84, 150, 46, 1], [0x7ea7d2, 34, 138, 82, 30], [0xa5c5e6, -22, 128, 126, 60]]) { x.fillStyle = css(c), x.beginPath(), x.rect(-400, -400, W + 800, 400 + y); for (let i = 0; i < 16; i++) { const q = r * (0.62 + 0.5 * rnd(i + seed)), px = i * 160 - 260 + (b - 10) * v; x.moveTo(px + q, y - 18), x.arc(px, y - 18, q, 0, TAU); } x.fill(); }
  shower(x, b, 70, 300, 60, 1160, 4, 0.34);
  for (const [at, px, s] of [[11, 1500, 620], [11.5, 420, 560]]) if (b >= at && b < at + 0.42) {
    x.save(), x.translate(px, 40), x.scale(s, s), (x.globalAlpha = 1 - E.in3(clamp((b - at) / 0.42))), (x.fillStyle = '#fff3b0'), (x.shadowColor = '#ffe26b'), (x.shadowBlur = 70), x.beginPath(), BOLT.forEach(([p, q], i) => (i ? x.lineTo(p, q) : x.moveTo(p, q))), x.closePath(), x.fill(), x.restore();
  }
  type(x, 'smells rain', { at: [960, HEAD + 10], size: SIZE, align: 0.5, each: (k, n) => {     // each letter falls as a drop would, and splashes
    const at = 10.02 + ((k * 7) % 11) * 0.03, u = clamp((b - at) / 0.2), t = (b - at - 0.2) * B, sq = t > 0 ? ring(t, 5.5, 11) * 0.42 : 0, out = E.in2(clamp((b - 11.52 - ((k * 5) % 11) * 0.022) / 0.36));
    return { y: -900 * (1 - u * u) + (t > 0 ? SIZE * 0.0 : 0) + 1250 * out, sy: (u < 1 ? 1.35 : 1 - sq) + 0.3 * out, sx: u < 1 ? 0.8 : 1 + sq * 0.7, a: b < at ? 0 : 1 };
  } });
  for (let k = 0; k < 11; k++) { const t = (b - 10.22 - ((k * 7) % 11) * 0.03) * B; if (k !== 6) splash(x, 960 + (k - 5) * 118, HEAD + 14, t, k, 0.9); }
  if (f > 0.02) fill(x, css(0xeaf4ff, 0.75 * f));
}
function splash(x, px, py, t, seed, a = 0.8, s = 1) {
  if (t < 0 || t > 0.3) return;
  for (let i = 0; i < 5; i++) { const d = (i - 2) / 2 + 0.3 * (rnd(seed + i) - 0.5), h = 260 + 220 * rnd(seed + i + 7); disc(x, px + d * 190 * t * s * 1.6, py - (h * t - 1500 * t * t) * s, (7 - 18 * t) * s, `rgb(220 238 255 / ${a})`); }
}
const O = [742, 366], BALL = 196, BALLWAY = [[12.02, 1010, 760, 24], [12.3, 1330, 560, 58], [12.62, 1300, 250, 112], [13.0, O[0], O[1], BALL]];    // the ball ends up as the O
function net(x, b) {                          // a goal as wide as the frame, its net alive
  const t = (b - 13) * B, hit = t > 0 ? Math.exp(-t * 4.2) * Math.cos(t * 21) : 0, wave_ = t > 0 ? t * 2100 : 0;
  const at = (px, py) => { const dx = px - O[0], dy = py - O[1], d = Math.hypot(dx, dy), k = t > 0 ? 95 * Math.exp(-((d / 330) ** 2)) * hit + 26 * Math.exp(-(((d - wave_) / 150) ** 2)) * Math.exp(-t * 2.6) : 0; return [px + dx / (d + 60) * k, py + dy / (d + 60) * k * 0.9 + k * 0.4]; };
  x.strokeStyle = 'rgb(255 255 255 / .27)', x.lineWidth = 3.4;
  for (let i = -2; i < 34; i++) for (const dir of [0, 1]) { x.beginPath(); for (let j = 0; j <= 40; j++) { const p = dir ? at(130 + j * 41.5, 96 + i * 62) : at(130 + i * 62, 96 + j * 27); j ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); }
}
function goal(x, b) {
  const g = x.createRadialGradient(960, 420, 80, 960, 560, 1250);
  g.addColorStop(0, '#f0437e'), g.addColorStop(0.5, '#b3164f'), g.addColorStop(1, '#4d0826'), (x.fillStyle = g), x.fillRect(-400, -400, W + 800, H + 800);
  [[90, 12], [1830, 12.25], [560, 12.5], [1360, 12.5]].forEach(([lx, on], i) => {              // floodlights, one after the other
    if (b < on) return;
    const flick = b < on + 0.05 ? 0.4 : b < on + 0.09 ? 0.12 : 1, a = Math.PI / 2 + (lx < 960 ? -1 : 1) * (0.42 + 0.16 * Math.sin(b * 1.7 + i)), l = 1700, sp = 0.16;
    const q = x.createRadialGradient(lx, -50, 0, lx, -50, l); q.addColorStop(0, `rgb(255 240 246 / ${0.62 * flick})`), q.addColorStop(1, 'rgb(255 230 240 / 0)');
    x.fillStyle = q, x.beginPath(), x.moveTo(lx, -50), x.lineTo(lx + Math.cos(a - sp) * l, -50 + Math.sin(a - sp) * l), x.lineTo(lx + Math.cos(a + sp) * l, -50 + Math.sin(a + sp) * l), x.closePath(), x.fill(), disc(x, lx, -10, 60 * flick, '#fff');
  });
  net(x, b);
  const post = E.back(clamp((b - 12) / 0.4)), c = '#fff';
  pill(x, 112, 78 - 200 * (1 - post), 1696, 34, 17, c), pill(x, 112, 78 - 200 * (1 - post), 34, 1300, 17, c), pill(x, 1774, 78 - 200 * (1 - post), 34, 1300, 17, c);
  if (b < 13.02) type(x, 'shouts', { at: [960, HEAD + 60], size: SIZE * 1.15, align: 0.5, each: (k, n) => { const u = clamp((b - 12.04 - k * 0.03) / 0.36), o = E.in3(clamp((b - 12.82) / 0.2)); return { sx: E.bigback(u) * (1 - 0.6 * o), sy: E.bigback(u) * (1 - o), a: u <= 0 ? 0 : 1 }; } });
  else type(x, 'GOAL!', { at: [960, 560], size: 560, align: 0.5, track: -0.035, each: (k, n) => {
    if (k === 1) return null;
    const u = clamp((b - 13 - k * 0.035) / 0.3), t = (b - 13 - k * 0.035) * B, o = E.in3(clamp((b - 13.62 - k * 0.02) / 0.34)), pump = 0.07 * hitAt(b, 13.5, 10);
    return { sx: lerp(2.6, 1, E.out5(u)) + pump, sy: lerp(2.6, 1, E.out5(u)) + pump, y: 16 * ring(t, 7, 7) - 900 * o, turn: ring(t, 4, 7) * 0.12 * (k % 2 ? 1 : -1), a: u <= 0 ? 0 : clamp(u * 5) };
  } });
}
function ballAt(b) {
  if (b < 13) { const [x, y, r] = at2(BALLWAY, b); return { x, y, r, turn: b * 9 }; }
  const t = (b - 13) * B, k = Math.exp(-t * 5) * Math.cos(t * 21), u = E.io5(clamp((b - 13.5) / 0.62));       // it swings in the net, then comes for you and is the sun
  return { x: lerp(O[0] - 14 * k, 960, u), y: lerp(O[1] + 20 * k, 452, E.io(clamp((b - 13.5) / 0.62))) - 120 * Math.sin(Math.PI * clamp((b - 13.5) / 0.62)) * 0.4, r: lerp(BALL + 26 * k, 404, u), turn: 117 + 2.2 * (1 - Math.exp(-t * 3)) + u * 3 };
}
function confetti(x, b, at, n, seed, front) {
  const t = (b - at) * B;
  if (t < 0 || t > 1.5) return;
  const C = ['#ffd84a', '#ffffff', '#7fd4ff', '#ff9ac0', '#8ef0b6'];
  for (let i = 0; i < n; i++) {
    if ((i % 3 === 0) !== front) continue;
    const side = i % 2 ? 1 : -1, r = rnd(i + seed), v = 900 + 1500 * rnd(i + seed + 1), a = -Math.PI / 2 - side * (0.25 + 0.75 * rnd(i + seed + 2)), drag = (1 - Math.exp(-3.2 * t)) / 3.2, s = (front ? 1.7 : 1) * (12 + 15 * r);
    const px = 960 + side * 980 + Math.cos(a) * v * drag * 1.35, py = 900 + Math.sin(a) * v * drag * 1.5 + 640 * t * t, k = Math.cos(t * (9 + 8 * r) + i);
    x.save(), x.translate(px, py), x.rotate(t * (4 + 6 * r) * side + i), x.scale(1, k), (x.fillStyle = C[i % 5]), i % 4 === 1 ? disc(x, 0, 0, s * 0.5, C[i % 5]) : x.fillRect(-s * 0.5, -s * 0.32, s, s * 0.64), x.restore();
  }
}
const levelAt = (i, n, b) => {                // how loud each band is: kicks low, a tune that wanders, hats high
  const u = i / (n - 1), beat = Math.floor(b + 1e-9), eighth = Math.floor(b * 2 + 1e-9) / 2, six = Math.floor(b * 4 + 1e-9) / 4, tune = 0.5 + 0.32 * Math.sin(six * 5.3 + 1) * Math.cos(six * 2.1);
  return clamp(0.12 + 0.86 * hitAt(b, beat, 6.5) * Math.exp(-((u / 0.22) ** 2)) + 0.75 * hitAt(b, six, 6) * Math.exp(-(((u - tune) / 0.16) ** 2)) + 0.5 * hitAt(b, eighth, 12) * Math.exp(-(((u - 0.92) / 0.16) ** 2)) + 0.09 * Math.sin(b * 7 + i * 1.3));
};
function song(x, b) {
  const set = E.in3(clamp((b - 15.45) / 0.55)), k = clamp((b - 14) / 0.3), beat = hitAt(b, Math.floor(b + 1e-9), 7);
  x.fillStyle = grad(x, 0, H, mixc(0xffb765, 0x2a1238, set).map(v => Math.round(v * 255)).reduce((a, v) => a * 256 + v, 0), mixc(0xd9483b, 0x0b0712, set).map(v => Math.round(v * 255)).reduce((a, v) => a * 256 + v, 0)), x.fillRect(-400, -400, W + 800, H + 800);
  const cy = 452 + 1000 * set, r = 404 * (1 + 0.035 * beat);
  for (let i = 3; i > 0; i--) disc(x, 960, cy, r + i * (70 + 34 * beat) * E.out3(k), css(0xffe7b0, 0.10));
  if (b > 14.1) {
    disc(x, 960, cy, r, '#ffe7b0');
    x.save(), x.beginPath(), x.arc(960, cy, r, 0, TAU), x.clip(), (x.fillStyle = css(mixc(0xf08a4e, 0x3a1636, set)));       // the bands across it, as on the record's cover
    for (let i = 0; i < 6; i++) x.fillRect(400, cy + 40 + i * 62 + (((b - 14) * 20) % 62), 1200, (6 + i * 5) * E.out3(clamp((b - 14.05) / 0.35)));
    x.restore();
  }
  const n = 40, w = W / n;
  for (let i = 0; i < n; i++) {
    const h = (90 + 470 * levelAt(i, n, b)) * E.back(clamp((b - 14.02 - Math.abs(i - 19.5) * 0.009) / 0.34)) * (1 - E.in3(clamp((b - 15.5 - Math.abs(i - 19.5) * 0.01) / 0.32)));
    pill(x, i * w + 6, H + 40 - h, w - 12, h + 80, 14, css(mixc(0x8c2a4f, 0x5a1a47, i / n)));
  }
  type(x, 'feels the beat', { at: [960, HEAD - 6], size: SIZE * 0.92, align: 0.5, fill: css(0x3d1036), each: (k, m) => {
    const u = clamp((b - 14.06 - k * 0.02) / 0.42), q = b - k * 0.028, wave_ = 1.25 * hitAt(q, Math.floor(q + 1e-9), 8) * E.io(clamp((q % 1) / 0.16)), o = E.in3(clamp((b - 15.5 - k * 0.012) / 0.32));
    return { y: 500 * (1 - E.bigback(u)) - 62 * wave_ * (b > 14.5 ? 1 : 0) + 1100 * o, sy: 1 + 0.16 * wave_, a: u <= 0 ? 0 : 1 };
  } });
}
const ringWipe = (x, cx, cy, r, draw, c = '#fff') => { x.save(), x.beginPath(), x.arc(cx, cy, Math.max(0, r), 0, TAU), x.clip(), draw(), x.restore(), hoop(x, cx, cy, r, 46, c); };

const shotB = {
  from: 8, to: 16, past: 0.3, fast: b => (b > 9.4 && b < 10.2) || (b > 11.4 && b < 12.3) || (b > 13.4 && b < 14.3),
  enter() { T.c.bare(0), T.demo(DAY0 + 872 * 60, 0).set({ pet: 0, coat: 0, scene: 0, dots: 1, visual: 0 }), T.c.rules(0), T.go('planes').run(2.6, DAY0 + 872 * 60), (this.did = 0); },
  frame(b, dt) {
    const U = DAY0 + 872 * 60, does = [[9.8, () => (T.weather('rain', 'Rain', 14), T.go('weather').run(0.6, U))], [11.8, () => (T.c.match(1), T.go('football').run(0.8, U))], [13, () => (T.c.match(2), T.banner('goal', 'GOAL! Bayside', 'Bayside 1 - 0 Northgate'))], [13.82, () => (T.banner('', '', ''), T.c.song(0), T.c.player(-1, 0), T.c.player(5, 63), T.go('music').run(0.5, U))]];
    while (this.did < does.length && b >= does[this.did][0]) does[this.did++][1]();
    const band = new Float32Array(T.c.memory.buffer, T.c.band(), 14);
    for (let i = 0; i < 14; i++) band[i] = b > 13.8 ? levelAt(i, 14, b) : 0;
    T.step(dt, U), F.screen(T);
  },
  draw(b) {
    const p = poseW(b), w = b < 9.7 ? 0 : b < 10 ? (b - 9.7) / 0.3 : b < 11.9 ? 1 : b < 12.1 ? 1 + (b - 11.9) / 0.2 : b < 13.8 ? 2 : b < 14.1 ? 2 + (b - 13.8) / 0.3 : 3, i = Math.min(2, Math.floor(w)), k = w - i, dim = 1 - E.in2(clamp((b - 15.5) / 0.5)) * 0.9;
    F.paint(x => {
      if (b < 10.06) planes(x, b);
      if (b > 9.55 && b < 10.12) { const { path } = curtain(x, b); x.fillStyle = '#dfeaf6', path(-190, 210), x.fill(), x.fillStyle = '#a9c4e0', path(-70, 190), x.fill(), x.save(), path(60, 200), x.clip(), rain(x, b), x.restore(); }
      else if (b >= 10.12 && b < 12.4) rain(x, b);
      if (b >= 11.93 && b < 12.4) ringWipe(x, 960, 700, 1500 * E.out2(clamp((b - 11.93) / 0.4)), () => goal(x, b)); else if (b >= 12.4 && b < 14.2) goal(x, b);
      if (b > 12.02 && b < 13.7) confetti(x, b, 13, 130, 500, false);
      if (b >= 13.66) { const q = ballAt(b); ringWipe(x, q.x, q.y, lerp(0, 1900, E.in2(clamp((b - 13.66) / 0.44))), () => song(x, b), '#ffd9a0'); }
      if (b > 13.02 && b < 14.12) { const q = ballAt(b), u = clamp((b - 13.62) / 0.4); football(x, q.x, q.y, q.r, q.turn, 0.5, 0xffffff, 1 - u), u > 0 && disc(x, q.x, q.y, q.r + 0.5, css(0xffe7b0, u)); }
    });
    F.bar({ scene: 'inside', pose: p, light: { uSkyT: blend(TINT[i][0], TINT[i + 1][0], k).map(v => v * dim), uSkyB: blend(TINT[i][0], TINT[i + 1][0], k).map(v => v * 1.1 * dim), uGnd: blend(TINT[i][1], TINT[i + 1][1], k).map(v => v * dim), uStudio: 0.6 * dim }, mirror: 0.3 });
    F.paint(x => {
      if (b < 10.3) hero(x, b);
      if (b > 9.95 && b < 12) {                 // drops burst on its top
        const top = [-4.6, 4.6].map(q => F.stage.project([q, 1.74, -0.7])), on = b > 10.15 && b < 11.55;
        if (on) for (let i = 0; i < 13; i++) { const T0 = 0.2 + 0.1 * rnd(i), t = ((b - 10.15) * B + rnd(i + 60)) % T0, n = Math.floor(((b - 10.15) * B + rnd(i + 60)) / T0), q = rnd(i * 13 + n * 7); splash(x, lerp(top[0][0], top[1][0], q), lerp(top[0][1], top[1][1], q), t, i + n, 0.95, 1.1); }
        x.globalAlpha = clamp((b - 9.95) * 6) * (1 - clamp((b - 11.7) * 5)), shower(x, b, 26, 900, -80, 1200, 8, 0.42), (x.globalAlpha = 1);
      }
      if (b > 12.02 && b < 13.02) { const q = ballAt(b); x.save(), (x.shadowColor = 'rgb(40 0 20 / .5)'), (x.shadowBlur = 40), (x.shadowOffsetY = 26), disc(x, q.x, q.y, q.r * 0.98, '#fff'), x.restore(), football(x, q.x, q.y, q.r, q.turn, 0.5); }
      confetti(x, b, 13, 130, 500, true);
      const off = E.in5(clamp((b - 15.6) / 0.4)); if (off > 0) fill(x, css(0x05060c, off));
    });
    if (b < 8.3) F.past({ zoom: 1 + 5 * ((b - 8) / 0.3) ** 1.4, alpha: 1 - E.out2(clamp((b - 8) / 0.24)) });
  },
  post(b) {
    const s = (at, amp, die = 9, hz = 60) => { const t = (b - at) * B; return t < 0 ? 0 : amp * Math.exp(-t * die) * Math.cos(t * hz); }, q = [8, 10, 12, 14].reduce((v, at) => v + s(at, 9), 0) + s(11, 14) + s(11.5, 10) + s(13, 30, 7);
    return { dy: q, dx: 0.7 * s(13, 26, 7, 47) + 0.8 * s(11, 14, 9, 44), zoom: 1 + 0.03 * hitAt(b, 13, 7) + 0.012 * hitAt(b, Math.floor(b + 1e-9), 9), roll: s(13, 0.012, 7, 38), split: 0.005 * (1 - E.out2(clamp((b - 8) / 0.3))) + 0.008 * hitAt(b, 13, 9) };
  },
};

// == 16 to 20: a lamp in a dark room =================================================================
const LAMP = { busy: [1, 0.62, 0.26], needs: [1, 0.2, 0.14], done: [0.24, 0.9, 0.5] };
function lampAt(b) {
  if (b < 16.02) return [0, 0, 0];
  const flick = b < 16.07 ? 0.7 : b < 16.13 ? 0.12 : b < 16.18 ? 0.8 : b < 16.23 ? 0.35 : 1, blink = b > 17.5 && b < 19 ? 0.42 + 0.58 * Math.max(hitAt(b, Math.floor(b * 2 + 1e-9) / 2, 5), 0) : 1, k = b < 17.5 ? LAMP.busy : b < 19 ? LAMP.needs : LAMP.done;
  return k.map(v => v * flick * blink * (1 + 0.22 * hitAt(b, 19, 7)));
}
// one word goes up, the next comes from below: list of [when, words, colour]
function slot(x, b, list, { at, size, quick = 0.3, align = 0, ...o }) {
  list.forEach(([when, text, c], i) => {
    const next = list[i + 1]?.[0] ?? 1e9;
    if (b < when - 0.02 || b > next + quick) return;
    type(x, text, { at, size, align, fill: c, ...o, each: (k, n) => { const u = clamp((b - when - k * 0.016) / quick), v = clamp((b - next + 0.05 - k * 0.01) / (quick * 0.8)), e = 1 - E.back(u), f = E.in2(v); return { y: size * (0.85 * e - 0.8 * f), sy: 1 - 0.5 * Math.abs(e) - 0.5 * f, a: clamp(u * 4) * (1 - clamp(v * 1.4 - 0.4)) }; } });
  });
}
const KINDS = [[16.02, 'P', 'w'], [17.5, 'A'], [19, 'D']];
const shotC = {
  from: 16, to: 20, pan: true,
  pose: b => ({ at: { x: 960, y: 742 + 14 * hitAt(b, 16, 16), w: go(b, 16, 19.6, 1150, 1270) }, yaw: go(b, 16, 20, 11, -15, E.lin) + 2.2 * ring((b - 17.5) * B, 9, 6), high: 10, roll: b > 17.5 && b < 19 ? 0.9 * Math.sin((b - 17.5) * TAU * 2) * hitAt(b, Math.floor(b * 2 + 1e-9) / 2, 6) : 0 }),
  enter() { T.c.bare(0), T.demo(DAY0 + 1290 * 60, 0).set({ pet: 0, coat: 0, scene: 0 }), T.c.rules(0), T.c.claude_reset(), T.go('claude').run(1.5, DAY0 + 1290 * 60), (this.did = 0); },
  frame(b, dt) {
    const U = DAY0 + 1290 * 60, say = k => T.claude(k, { five: 68, week: 83, project: 'website' });
    if (this.did === 0 && b >= 16.02) this.did++, say('P'), T.run(1.2, U), say('w'), T.run(0.6, U);
    if (this.did === 1 && b >= 17.5) this.did++, say('A'), T.c.bare(4);
    if (this.did === 2 && b >= 19) this.did++, T.run(0.02, U), say('D');
    T.step(dt * 1.6, U), F.screen(T);
  },
  draw(b) {
    const p = this.pose(b), lamp = lampAt(b), s = { scene: 'desk', time: b * B, lamp, lampK: 1.5, studio: 0.3, glow: 1.25, mirror: 0.5, pose: p }, on = clamp((b - 16.02) * 12), bright = lamp.map(v => clamp(0.16 + v * 0.95) * on);
    F.scene(s);
    F.paint(x => {
      const lines = [[16.02, 'is busy'], [17.5, 'needs you'], [19, 'is done']], size = 208, first = wideOf('Claude ', size), wide = lines.map(l => wideOf('Claude ' + l[1], size)), base = 306, at = b < 17.5 ? wide[0] : b < 19 ? lerp(wide[0], wide[1], E.out5(clamp((b - 17.5) / 0.4))) : lerp(wide[1], wide[2], E.out5(clamp((b - 19) / 0.4))), left = 960 - at / 2, jolt = b > 17.5 && b < 19 ? 9 * hitAt(b, Math.floor(b * 2 + 1e-9) / 2, 10) : 0;
      for (const blur of [90, 0]) {
        x.save(), (x.shadowColor = css(lamp, 0.95)), (x.shadowBlur = blur), blur && (x.globalAlpha = 0.75);
        type(x, 'Claude', { at: [left, base - jolt], size, fill: css(mixc(0xffffff, 0xffffff, 0).map((v, i) => lerp(bright[i], on, 0.55))), each: (k, n) => ({ a: b < 16.02 ? 0 : 1 }) });
        slot(x, b, lines.map(([w, t]) => [w, t, css(bright)]), { at: [left + first, base - jolt], size, quick: 0.26 }), x.restore();
      }
    });
    F.bar(s);
    F.paint(x => {
      if (b >= 17.5) {                         // when it needs you, it comes out and waves
        F.stage.camera(p);
        const w = p.at.w * 0.29, a = spot(152, 150), z = F.stage.project([-2.6, 1.74, -0.7]), u = clamp((b - 17.5) / 0.42), beat = (b - 17.92) * 2, hop = b < 17.92 ? 0 : b < 19 ? Math.abs(Math.sin(beat * Math.PI)) * 42 : Math.abs(Math.sin((b - 19) * Math.PI * 2)) * 50;
        const act = u < 1 ? 3 : b < 19 ? 9 : 10, land_ = b < 17.92 ? 0 : 0.13 * Math.exp(-(((b < 19 ? beat : (b - 19) * 2) % 1) * B / 2) * 40) * (hop < 30 ? 1 : 0), px = lerp(a[0], z[0], u), py = lerp(a[1], z[1], u) - 60 * 4 * u * (1 - u) - hop;
        const cv = pet('crit' + act, { critter: true, act, t: b * B * 1.5, size: 4 });
        stand(x, cv, px, py + w * 0.05, lerp(w * 0.49, w, E.io(u)), { sx: 1 + land_, sy: 1 - land_, turn: u < 1 ? (1 - u) * 0.5 : 0.07 * Math.sin(beat * Math.PI) });
        if (b < 19.05) {                       // !
          const k = E.bigback(clamp((b - 17.86) / 0.3)) * (1 - clamp((b - 18.95) * 10)), q = 1 + 0.14 * hitAt(b, Math.floor(b * 2 + 1e-9) / 2, 9);
          if (k > 0) x.save(), x.translate(z[0] + 142, z[1] - 128), x.rotate(0.13), x.scale(0.78 * k * q, 0.78 * k * q), pill(x, -62, -74, 124, 128, 40, '#fff'), x.beginPath(), (x.fillStyle = '#fff'), x.moveTo(-44, 30), x.lineTo(-78, 84), x.lineTo(2, 48), x.fill(), pill(x, -11, -50, 22, 56, 11, '#e8412f'), disc(x, 0, 26, 13, '#e8412f'), x.restore();
        }
      }
      confetti(x, b, 19, 150, 900, true), confetti(x, b, 19, 150, 900, false);
      if (b < 16.02) fill(x, '#05060c');
    });
  },
  post(b) {
    const t = (b - 17.5) * B, k = t < 0 ? 0 : Math.exp(-t * 8), g = (b - 19) * B, w = E.in3(clamp((b - 19.6) / 0.4));
    return { dx: -W * 0.98 * w + 16 * k * Math.sin(t * 58), dy: 8 * k * Math.cos(t * 71), zoom: 1 + 0.02 * hitAt(b, 16.02, 9) + 0.02 * hitAt(b, 17.5, 8) + 0.02 * hitAt(b, 19, 8), flash: g > 0 ? 0.08 * Math.exp(-g * 16) : 0, flashc: [0.7, 1, 0.8] };
  },
  fast: b => b > 19.55,
};

// == 20 to 24: who moves in? =======================================================================
const HOMES = [
  { say: 'a cat?', pet: 0, scene: 0, min: 640, sky: 'clear', fore: 0x1f4c3d, dy: 0 }, { say: 'a dog?', pet: 1, scene: 1, min: 1300, sky: 'clear', fore: 0x0a0d24 },
  { say: 'a fox?', pet: 2, scene: 2, min: 1196, sky: 'partly', fore: 0xa9854f }, { say: 'a rabbit?', pet: 3, scene: 3, min: 560, sky: 'snow', fore: 0xffffff }];
const CARDS = [[108, 318], [288, 318], [108, 536], [288, 536]];
const PH = { h: 1016, x: 1560, y: 566 };
const phoneAt = b => { const u = E.bigback(clamp((b - 20.12) / 0.55)), out = E.in3(clamp((b - 23.62) / 0.36)); return { x: PH.x + 40 * (1 - u), y: PH.y + 1250 * (1 - u) + 1400 * out + 6 * Math.sin(b * 1.3), turn: 0.085 - 0.3 * (1 - u) + 0.012 * Math.sin(b * 1.1) + [21, 22, 23].reduce((s, t) => s + 0.02 * ring((b - t) * B, 6, 10), 0), press: [21, 22, 23].reduce((s, t) => s + hitAt(b, t, 14), 0) }; };
const onPhone = (p, cx, cy) => { const k = PH.h / 884, dx = (cx - 195) * k, dy = (cy - 422) * k; return [p.x + dx * Math.cos(p.turn) - dy * Math.sin(p.turn), p.y + dx * Math.sin(p.turn) + dy * Math.cos(p.turn)]; };
const fingerAt = b => { const go_ = [[20.4, 230, 760], [20.74, 262, 420], [21, ...CARDS[1]], [21.35, ...CARDS[1]], [21.7, 150, 470], [22, ...CARDS[2]], [22.35, ...CARDS[2]], [22.7, 210, 580], [23, ...CARDS[3]], [23.4, ...CARDS[3]], [24, 330, 900]]; return at2(go_, b); };
function drawPhone(x, b) {
  const p = phoneAt(b), k = PH.h / 884, w = 390 * k, h = 844 * k, r = 54 * k, i = b < 21.03 ? 0 : b < 22.03 ? 1 : b < 23.03 ? 2 : 3;
  if (p.y > 1700) return;
  x.save(), x.translate(p.x, p.y), x.rotate(p.turn), x.scale(1 - 0.018 * p.press, 1 - 0.018 * p.press);
  x.save(), (x.shadowColor = 'rgb(0 0 0 / .5)'), (x.shadowBlur = 90), (x.shadowOffsetX = -26), (x.shadowOffsetY = 46), pill(x, -w / 2 - 15, -h / 2 - 15, w + 30, h + 30, r + 15, '#0a0c12'), x.restore();
  pill(x, -w / 2 - 15, -h / 2 - 15, w + 30, h + 30, r + 15, '#3a4256'), pill(x, -w / 2 - 11, -h / 2 - 11, w + 22, h + 22, r + 11, '#0a0c12');
  x.save(), x.beginPath(), x.roundRect(-w / 2, -h / 2, w, h, r), x.clip(), x.drawImage(PHONES[i], -w / 2, -h / 2, w, h), x.restore(), x.restore();
  if (b > 20.4 && b < 23.7) {                  // a finger
    const f = fingerAt(b), q = onPhone(p, f[0], f[1]), a = clamp((b - 20.4) * 5) * (1 - clamp((b - 23.45) * 5)), down = Math.max(...[21, 22, 23].map(t => (b < t ? E.in3(clamp((b - t + 0.16) / 0.16)) : 1 - E.out2(clamp((b - t - 0.04) / 0.25)))));
    x.save(), (x.globalAlpha = a), (x.shadowColor = 'rgb(0 0 0 / .45)'), (x.shadowBlur = 26), (x.shadowOffsetY = 14 * (1 - down)), disc(x, q[0], q[1] - 10 * (1 - down), 40 - 10 * down, `rgb(255 255 255 / ${0.62 + 0.3 * down})`), x.restore();
    for (const t of [21, 22, 23]) { const v = (b - t) / 0.5; if (v > 0 && v < 1) hoop(x, q[0], q[1], 30 + 130 * E.out3(v), 9 * (1 - v), css(0x3ed1a0, 1 - v)); }
  }
}
const LANDS = [];
function landscape(x, k, b) {                 // the bar's own Home page, seen from a running pet's side
  const s = H / 1032 * 1.02, off = 150 + (b - 20 - k) * 1480, c = LANDS[k];
  x.drawImage(c, -off, H - 1032 * s, 3840 * s, 1032 * s);
  const h = HOMES[k], stride = (b - 20) * B * 1.32;
  type(x, h.say, { at: [104, 372], size: 292, each: (i, n) => { const u = clamp((b - 20 - k - 0.03 - i * 0.028) / 0.36), e = 1 - E.back(u); return { x: 620 * (1 - E.out5(u)) - 1900 * E.in3(clamp((b - 23.62 - i * 0.012) / 0.32)), y: 60 * e, turn: 0.5 * e, a: u <= 0 ? 0 : clamp(u * 3) }; } });
  const land_ = clamp((b - 20 - k) / 0.24), pop = E.back(land_);
  const last = E.io(clamp((b - 23.45) / 0.55));
  stand(x, pet('home' + k, { pet: h.pet, coat: 0, act: ACT.run, t: stride, size: 0.92 }), lerp(640 + 46 * Math.sin(b * 1.7), 642, last), lerp(1004, 990, last), 1010 * lerp(1, 0.904, last) * (k ? lerp(0.72, 1, pop) : 1), { sy: k ? lerp(1.12, 1, pop) : 1 });
  if (k === 0 || k === 2) for (let i = 0; i < 26; i++) {          // grass right in front of you
    const v = 2.15, px = ((rnd(i + k * 50) * 5200 - (off * v)) % 5200 + 5200) % 5200 - 300, g = 90 + 120 * rnd(i + 8);
    x.fillStyle = css(h.fore), x.beginPath();
    for (let j = 0; j < 5; j++) { const q = px + (j - 2) * 24, l = (j - 2) * 30 + 26; x.moveTo(q - 13, H + 10), x.quadraticCurveTo(q + l * 0.3, H - g * 0.5, q + l, H - g * (0.7 + 0.3 * rnd(i + j))), x.quadraticCurveTo(q + l * 0.5, H - g * 0.4, q + 13, H + 10); }
    x.fill();
  }
  if (k === 1) for (let i = 0; i < 4; i++) { const px = ((i * 1300 - off * 1.9) % 5200 + 5200) % 5200 - 200; x.fillStyle = css(h.fore), x.fillRect(px - 13, 120, 26, 1000), pill(x, px - 13, 100, 190, 22, 11, css(h.fore)), pill(x, px + 96, 112, 78, 34, 12, css(h.fore)), glowAt(x, px + 136, 150, 330, 0xffc861, 0.5), disc(x, px + 136, 148, 17, '#fff0c4'); }
  if (k === 3) for (let i = 0; i < 40; i++) { const v = 1.4 + 1.6 * rnd(i), r = 9 + 17 * rnd(i + 3), px = ((rnd(i + 20) * 2600 - off * v) % 2600 + 2600) % 2600 - 200, py = ((rnd(i + 40) * 1300 + (b - 23) * 620 * (0.6 + rnd(i))) % 1300) - 80; disc(x, px, py, r, 'rgb(255 255 255 / .9)'); }
}
const shotD = {
  from: 20, to: 24, pan: true, fast: b => b < 20.3 || b % 1 < 0.35,
  enter() { this.k = -1; },
  frame(b) {
    const k = Math.min(3, Math.floor(b - 20 + 1e-6)), h = HOMES[k];
    if (this.k !== k) (this.k = k), L.c.bare(3), L.demo(DAY0 + h.min * 60, 0).set({ pet: h.pet, coat: 0, scene: h.scene, dots: 0 }), L.weather(h.sky, '', 12), L.c.rules(0), L.go('home').run(0.6 + k, DAY0 + h.min * 60), (LANDS[k] ||= new OffscreenCanvas(3840, 1032));
    L.step(1 / FPS, DAY0 + h.min * 60), LANDS[k].getContext('2d').putImageData(new ImageData(L.bytes(), L.w, L.h), 0, 0);
  },
  draw(b) {
    F.paint(x => {
      const k = Math.min(3, Math.floor(b - 20 + 1e-6)), u = b - 20 - k;
      if (k && u < 0.36) {
        const p = phoneAt(20 + k), q = onPhone(p, ...CARDS[k]), c = E.io(clamp(u / 0.34));
        landscape(x, k - 1, b), ringWipe(x, q[0], q[1], 1900 * c, () => landscape(x, k, b));
      } else landscape(x, k, b);
      drawPhone(x, b);
    });
  },
  post(b) { const w = 1 - E.out3(clamp((b - 20) / 0.36)), u = b % 1, k = Math.floor(b); return { dx: W * 0.98 * w ** 1.6, zoom: 1 + 0.016 * hitAt(b, k, 9), split: 0.003 * hitAt(b, k, 10) * (k > 20 ? 1 : 0) }; },
};

// == 24 to 32: what's inside, and good night =========================================================
const poseE = b => {
  const come = E.out3(clamp((b - 24) / 0.62)), hop = E.io(clamp((b - 27.5) / 0.26)), fall = E.in2(clamp((b - 27.74) / 0.26)), t = (b - 28) * B, kick = t < 0 ? 0 : t < 0.2 ? 0.8 * 4 * (t / 0.2) * (1 - t / 0.2) : t < 0.32 ? 0.2 * 4 * ((t - 0.2) / 0.12) * (1 - (t - 0.2) / 0.12) : 0;
  const away = E.in3(clamp((b - 31.3) / 0.62)), wide = Math.exp(lerp(Math.log(4692), Math.log(930), come));
  return {
    at: { x: lerp(370.6, 960, (4692 - wide) / 3762), y: lerp(lerp(lerp(529, 716, (4692 - wide) / 3762) - 22 * ring((b - 27.5) * B, 5, 9), 560, hop), 764, fall) + 900 * away, w: lerp(lerp(wide, 900, hop), 1000, fall) + go(b, 28.4, 31.4, 0, 26) },
    yaw: lerp(go(b, 24, 24.9, 0, -30) + go(b, 24.9, 27.5, 0, -15, E.lin), -11, fall) + go(b, 28.1, 31.6, 0, 19), high: lerp(go(b, 24, 24.8, 0, 17), 7, fall), pitch: 360 * whirl(b, 27.42, 28, 0.6), lift: kick, roll: ring(t, 5, 9) * 2.2, floor: b >= 27.98,
  };
};
const openAt = b => (b < 27 ? E.back(clamp((b - 24.5) / 0.62)) : lerp(1.0, 1.13, E.io(clamp((b - 27) / 0.26))) * (1 - E.in3(clamp((b - 27.26) / 0.24))));
const MOONX = (MOONAT[0] - 960) / W, MOONY = MOONAT[1] / H, TITLE = [450, 398];
const shotE = {
  from: 24, to: 32, fast: b => b < 24.4 || (b > 27.2 && b < 28.4),
  enter() { T.c.bare(1), T.c.claude_reset(), T.demo(DAY0 + 560 * 60, 0).set({ pet: 3, coat: 0, scene: 3, dots: 0 }), T.c.rules(0), T.weather('snow', 'Snow', -2), T.go('home').run(1.4, DAY0 + 560 * 60), (this.did = 0);
    for (let i = 0; i < 6000; i++) { if (T.c.pet_act() !== ACT.run) T.pet('run'); const x = T.c.pet_x(); T.step(0.02, DAY0 + 560 * 60); if (x < 355 && T.c.pet_x() >= 355 && T.c.pet_act() === ACT.run) break; }
  },
  frame(b, dt) {
    let U = DAY0 + 560 * 60;
    if (b >= 24.5 && this.did === 0) this.did++, T.c.bare(0), T.c.song(1), T.c.player(-1, 0), T.set({ dots: 1 }), T.go('music').run(0.4, U);
    if (b >= 27.6) U = DAY0 + 1381 * 60 + (b - 27.6) * B;
    if (b >= 27.6 && this.did === 1) {
      this.did++, T.c.player(-3, 0), T.demo(DAY0 + 43200, 0).set({ pet: 0, coat: 0, scene: 0, dots: 1 }), T.weather('clear', 'Clear', 11), T.go('home').run(1, DAY0 + 43200);
      for (let i = 0; i < 400 && !(T.c.pet_x() > 330 && T.c.pet_x() < 430 && T.c.pet_act() === ACT.sit); i++) T.run(0.4, DAY0 + 43200);
      T.run(0.2, U);
      this.px = T.c.pet_x();
    }
    if (b >= 28.72) T.c.bare(2);
    T.step(dt, U), F.screen(T);
  },
  draw(b) {
    const p = poseE(b), ex = openAt(b), dark = b >= 27.5, away = E.in3(clamp((b - 31.3) / 0.62)), t = (b - 28) * B;
    const world = { scene: 'world', time: 60 + b * B, sky: Stage.sky(1381, { grey: 0 }), pose: { ...p, floor: true, lift: b < 28 ? 9 : p.lift }, land: 954 + 420 * (1 - E.out3(clamp((b - 27.5) / 0.5))) + 900 * away, arc: { x0: MOONX, x1: MOONX, y0: MOONY, y1: MOONY }, disc: 0, clouds: [-0.4, 0.05], drift: [b * 0.05, 0], trees: 0.7 };
    if (dark) F.scene(world);
    if (b < 28) F.paint(x => {
      const g = x.createRadialGradient(960, 560, 100, 960, 560, 1200);
      g.addColorStop(0, '#f6f9ff'), g.addColorStop(1, '#bcd0ee'), (x.fillStyle = g), x.fillRect(-400, -400, W + 800, H + 800);
      for (const at of [24.5, 25.25, 26, 26.75]) { const v = (b - at) / 0.9; if (v > 0 && v < 1) hoop(x, 960, 690, 260 + 1100 * E.out3(v), 34 * (1 - v), 'rgb(255 255 255 / .8)'); }
      const ink = css(INK), left = 454;
      if (b < 26.98) type(x, 'No', { at: [left, HEAD], size: 224, fill: ink, each: k => { const u = clamp((b - 24.5 - k * 0.03) / 0.3), o = E.in2(clamp((b - 26.72 - k * 0.012) / 0.22)); return { y: 200 * (1 - E.back(u)) - 180 * o, sy: 1 - 0.5 * o, a: clamp(u * 4) * (1 - o) }; } });
      slot(x, b, [[24.5, 'app', ink], [25.25, 'account', ink], [26, 'laptop', ink], [26.74, '', ink]], { at: [left + wideOf('No ', 224), HEAD], size: 224, quick: 0.26 });
      if (b > 26.7) type(x, 'just this', { at: [960, HEAD], size: 262, align: 0.5, fill: css(BLUE), each: (k, n) => { const u = clamp((b - 26.75 - k * 0.018) / 0.32), o = E.in3(clamp((b - 27.44) / 0.14)); return { y: 220 * (1 - E.back(u)) - 60 * o, sy: 1 - 0.6 * o, a: clamp(u * 4) * (1 - o) }; } });
      if (dark) (x.globalCompositeOperation = 'destination-out'), disc(x, 960, p.at.y, 1750 * E.out2(clamp((b - 27.5) / 0.44)), '#000'), (x.globalCompositeOperation = 'source-over'), hoop(x, 960, p.at.y, 1750 * E.out2(clamp((b - 27.5) / 0.44)), 60, '#fff');
    });
    if (dark) F.paint(x => {
      if (away > 0) night(x, 0, E.io(clamp((b - 31.35) / 0.45)));
      if (b > 27.62) x.save(), (x.globalAlpha = clamp((b - 27.62) * 6)), glowAt(x, MOONAT[0], MOONAT[1], 330, 0xc6d0ff, 0.26 * (1 - away)), drawBall(x, 0), x.restore();
      if (b > 28) type(x, 'Deskbar', { at: TITLE, size: 246, each: (k, n, cx) => {
        const u = clamp((b - 28 - Math.abs(k - 3) * 0.045) / 0.66), in_ = 1 - E.out3(clamp(u * 1.25)), o = E.in3(clamp((b - 31.12 - k * 0.03) / 0.5));
        return { x: (960 - cx) * 0.62 * in_, y: (1 - E.bigback(u)) * 380 + 960 * o, sx: 1 - 0.45 * in_, sy: 1 - 0.45 * in_, turn: in_ * (k - 3) * 0.12, a: u <= 0 ? 0 : 1 };
      } });
      if (b > 29) type(x, 'Good company, day and night', { at: [TITLE[0] + 10, TITLE[1] + 86], size: 53, font: 'medium', track: -0.01, fill: '#cdd6f6', each: (k, n) => { const u = E.out3(clamp((b - 29.1 - k * 0.012) / 0.5)), o = E.in2(clamp((b - 31.02) / 0.3)); return { y: 34 * (1 - u) + 90 * o, a: u * (1 - o) }; } });
    });
    const lum = { uSkyT: [0.42, 0.46, 0.54], uSkyB: [0.52, 0.56, 0.64], uGnd: [0.24, 0.27, 0.34], uStudio: 0.62 };
    if (!dark || b < 28) F.bar({ scene: 'inside', pose: p, explode: ex, mirror: lerp(0.4, 1, clamp(ex * 3)), light: { ...lum, ...(dark ? Object.fromEntries(Object.entries(lum).map(([k, v]) => [k, Array.isArray(v) ? v.map((q, i) => lerp(q, [0.03, 0.035, 0.08][i], E.io((b - 27.5) / 0.5))) : lerp(v, 0.12, E.io((b - 27.5) / 0.5))])) : {}) } });
    else F.bar(world);
    F.paint(x => {
      if (dark && t > 0 && t < 0.7) {
        const y = land(p) + 4;
        for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1, r = rnd(i), u = E.out3(clamp(t / (0.35 + 0.3 * r))); disc(x, 960 + side * (400 + 60 * r + (180 + 420 * r) * u), y - 70 * u * rnd(i + 3) - 8, (16 + 34 * rnd(i + 8)) * Math.sin(Math.min(1, t * 9) * 1.57) * (1 - u * 0.96), css(mixc(0x46558c, 0x25305e, r), 0.9)); }
      }
      if (b >= 28.72 && b < 32) {              // the cat comes out for the night
        F.stage.camera(b >= 28 ? world.pose : p);
        const q = F.stage.project([3.15, 1.74, -0.75]), w = p.at.w;
        if (b < 29.16) leap(x, 'last', b, 28.72, 29.16, spot(this.px, 158), q, w * 0.159, w * 0.215, 92);
        else {
          const act = b < 29.55 ? ACT.stretch : b < 29.9 ? ACT.sit : ACT.sleep, t2 = b < 29.55 ? 0.4 + (b - 29.16) * 1.6 : b < 29.9 ? 1 : (b - 29.9) * B + 1.2, squash = 0.16 * Math.exp(-(b - 29.16) * B * 14) * Math.cos((b - 29.16) * B * 40) + (b > 29.9 ? 0.12 * Math.exp(-(b - 29.9) * B * 12) * Math.cos((b - 29.9) * B * 34) + 0.02 * Math.sin((b - 29.9) * 2.4) : 0);
          stand(x, pet('bed' + act, { act, t: t2 }), q[0], q[1] + 3, w * 0.215, { sy: 1 - squash, sx: 1 + squash * 0.6 });
          for (let i = 0; i < 3; i++) { const u = (b - 30.15 - i * 0.42) / 1.05; if (u > 0 && u < 1) x.save(), (x.globalAlpha = Math.sin(u * Math.PI)), x.translate(q[0] + 76 + 40 * u + 12 * Math.sin(u * 7 + i), q[1] - 84 - 130 * u), x.rotate(0.2 * Math.sin(u * 5)), (x.font = `700 ${26 + 26 * u}px Bar`), (x.fillStyle = '#cdd6f6'), x.fillText('z', 0, 0), x.restore(); }
        }
      }
    });
  },
  post(b) {
    const t = (b - 28) * B, k = t < 0 ? 0 : Math.exp(-t * 10), s = (b - 27.5) * B, j = s < 0 ? 0 : Math.exp(-s * 16);
    return { dy: 24 * k * Math.cos(t * 62) + 10 * j * Math.cos(s * 70), dx: 7 * k * Math.sin(t * 47), zoom: 1 + 0.02 * k + 0.03 * j, flash: s < 0 ? 0 : 0.3 * Math.exp(-s * 45), flashc: [1, 1, 1] };
  },
};
window.MORE = [shotB, shotC, shotD, shotE];
