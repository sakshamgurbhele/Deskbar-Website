// The film itself: 32 beats at 128 a minute, fifteen seconds. Everything on the bar's screen is
// drawn by the bar's own program; times are in beats, positions in pixels of 1920 x 1080.
'use strict';
const INK = 0x0b1436, NIGHT = 0x0d1335, BLUE = 0x2f6fe8, ORANGE = 0xf6a24a, SUN = 0xfff0b4, MOON = 0xf2eed8, CAT = 0xf29a45, CASE = 0x4a8cf6;
const MOONAT = [1530, 232], MOONR = 37, DAY0 = Date.UTC(2026, 4, 14) / 1000;
let F, T, L, FR = 0, PHONES;                  // the drawing machine, the bar four times as sharp, six times as sharp, the picture's number

const cans = new Map();
function pet(key, o) {                       // a pet on its own, once for every picture
  let c = cans.get(key);
  if (!c) cans.set(key, (c = { cv: new OffscreenCanvas(960, 1032), f: -1 }));
  if (c.f !== FR) (c.f = FR), c.cv.getContext('2d').putImageData(L.sprite({ size: 1.1, ...o }), 0, 0);
  return c.cv;
}
function stand(x, cv, px, py, w, { sx = 1, sy = 1, turn = 0, a = 1 } = {}) {   // its feet on the spot
  const h = w * 1032 / 960;
  x.save(), x.translate(px, py), x.rotate(turn), x.scale(sx, sy), (x.globalAlpha *= a), x.drawImage(cv, -w / 2, -h * 158 / 172, w, h), x.restore();
}
const land = p => (p.at.y + p.at.w * 0.19);   // where the bar stands
const spot = (px, py) => F.stage.project([(px / 640 - 0.5) * 8.4 + 0.1, (0.5 - py / 172) * 2.258, 0]);     // a place on its screen, after camera()
function leap(x, key, b, from, to, a, z, w0, w1, up, o = {}) {                                            // from one place to another through the air
  const u = clamp((b - from) / (to - from)), k = E.io(u), turn = lerp(-0.42, 0.34, u);
  stand(x, pet(key, { act: ACT.pounce, t: 0.12 + 0.34 * u, ...o }), lerp(a[0], z[0], u), lerp(a[1], z[1], u) - up * 4 * u * (1 - u), lerp(w0, w1, k), { turn });
}
function night(x, u = 0, a = 1) {             // the sky it all starts and ends in
  x.save(), (x.globalAlpha = a), fill(x, css(NIGHT));
  for (let i = 0; i < 90; i++) { const d = 0.3 + 0.7 * rnd(i), y = rnd(i + 200) * 1150 - u * 760 * d; disc(x, rnd(i + 77) * W, ((y % 1150) + 1150) % 1150 - 30, 1.2 + 2.2 * d * rnd(i + 5), css(0xffffff, 0.35 + 0.5 * d)); }
  x.restore();
}

// == 0 to 3: the moon drops and hops along the words ==============================================
const WORDS = [['A small', 440, 0xffffff], ['screen', 480, 0xffffff], ['with a life', 330, INK]], LINE = 860, HOP = 62;
const topOf = i => LINE - 0.553 * WORDS[i][1], SUNAT = [1392, 236];
function ball(b) {
  const i = Math.min(3, Math.floor(b)), u0 = b - i, u = clamp((u0 - 0.06) / 0.94);
  if (i === 0) { const u = clamp((b - 0.1) / 0.9); return { x: lerp(MOONAT[0], 960, u), y: lerp(MOONAT[1], topOf(0) - HOP, u * u), r: lerp(MOONR, HOP, E.out2(u)), v: u, since: 9 }; }
  if (i < 3) return { x: 960, y: lerp(topOf(i - 1), topOf(i), u) - HOP - 455 * 4 * u * (1 - u), r: HOP, v: Math.abs(1 - 2 * u), since: u0 * B };
  const k = E.out3(clamp(u / 0.9));
  return { x: lerp(960, SUNAT[0], E.io(clamp(u / 0.95))), y: lerp(topOf(2) - HOP, SUNAT[1], k) + 26 * Math.sin(clamp(u) * Math.PI) * u, r: lerp(HOP, 50, k), v: 1 - k, since: u0 * B };
}
function drawBall(x, b) {
  const o = ball(b), hit = o.since < 0.4 ? Math.exp(-o.since * 24) * Math.cos(o.since * 34) : 0, tall = (1 + 0.24 * o.v * (1 - Math.abs(hit))) * (1 - 0.4 * hit), wide = 1 / Math.sqrt(tall) * (1 + 0.12 * hit);
  x.save(), x.translate(o.x, o.y + o.r * (1 - tall)), x.scale(wide, tall);
  disc(x, 0, 0, o.r, css(mixc(MOON, SUN, span(b, 0.1, 0.8))));
  const crater = 1 - span(b, 0, 0.35);
  if (crater > 0) disc(x, -o.r * 0.3, -o.r * 0.2, o.r * 0.24, css(0xd9d4bb, crater)), disc(x, o.r * 0.27, o.r * 0.3, o.r * 0.29, css(0xd9d4bb, crater)), disc(x, o.r * 0.2, -o.r * 0.5, o.r * 0.13, css(0xd9d4bb, crater));
  x.restore();
}
function words(x, b, drop = 0) {
  WORDS.forEach(([text, size, c], i) => {
    const pan = 2050 * (i - (b < 1 ? 0 : b < 2 ? E.io5(clamp((b - 1.02) / 0.9)) : 1 + E.io5(clamp((b - 2.02) / 0.9))));
    if (Math.abs(pan) > 2040) return;
    const t = (b - i - 1) * B;
    type(x, text, { at: [960 + pan, LINE + drop], size, align: 0.5, fill: css(c), each: (k, n, cx) => {
      const near = Math.exp(-(((cx - 960 - pan) / 330) ** 2)), sink = ring(t, 4.2, 9) * near, up = i ? 1 : E.back(clamp((b - 0.12 - k * 0.055) / 0.5));
      return { y: 108 * sink + (1 - up) * 760, sy: 1 - 0.34 * sink, sx: 1 + 0.12 * sink, a: up <= 0 ? 0 : 1 };
    } });
  });
}
function burst(x, cx, cy, t, c, n = 14, far = 420) {   // what a hit throws up
  if (t < 0 || t > 0.55) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.04 + 0.92 * (i + rnd(i)) / n), v = far * (1.6 + 1.5 * rnd(i + 40)), r = (6 + 11 * rnd(i + 9)) * (1 - t / 0.55);
    disc(x, cx + Math.cos(a) * v * t * 1.25, cy + Math.sin(a) * v * t + 1500 * t * t, r, c);
  }
}
const wave = (b, at, secs = 0.36) => 2350 * E.out3(clamp((b - at) * B / secs)) ** 1.15;

// == 3 to 8: a day in the hills ====================================================================
const minuteB = b => lerp(618, 1392, E.io(clamp((b - 4.55) / 2.75)));
function poseB(b) {
  const t = (b - 4) * B, dive = E.in3(clamp((b - 7.12) / 0.88)), w = lerp(lerp(960, 1190, span(b, 4, 7.2)), 5300, dive);
  const y = lerp(lerp(700, 716, span(b, 4, 7)), 540, E.io(dive ** 0.6)), fall = b < 4 ? 10.5 * (1 - E.in2(clamp((b - 3.42) / 0.58))) : 0;
  const hop = t < 0 ? 0 : t < 0.2 ? 0.75 * 4 * (t / 0.2) * (1 - t / 0.2) : t < 0.32 ? 0.2 * 4 * ((t - 0.2) / 0.12) * (1 - (t - 0.2) / 0.12) : 0;
  return { at: { x: 960 - 330 * E.io(clamp((b - 7.2) / 0.8)) ** 2, y: y - 330 * E.io(clamp((b - 7.2) / 0.8)) ** 3, w }, yaw: lerp(lerp(-27, 15, span(b, 4, 7.3)), 0, E.io(clamp((b - 7.12) / 0.6))), high: lerp(lerp(4.5, 9, span(b, 4, 7)), 0, dive), lift: fall + hop, roll: b < 4 ? go(b, 3.42, 4, -9, 0) : ring(t, 5.2, 9) * 2.6 };
}
const worldB = b => {
  const p = poseB(b), k = 1 - E.back(clamp((b - 3.06) / 0.86)), m = minuteB(b), s = Stage.sky(m, { grey: 1 }), dive = clamp((b - 7.12) / 0.88);
  // the sun starts where the ball ended up
  const night = s.day < 0.5, from = [(SUNAT[0] - 960) / W, SUNAT[1] / H], arc = night ? { x0: 0.18, x1: 0.62, y0: 0.72, y1: 0.12 } : { x0: from[0] - 0.1, x1: from[0] + 0.24, y0: 0.72, y1: 0 };
  const base = Math.sin(Stage.sky(618).sun * Math.PI);
  if (!night) arc.y1 = 0.72 + (from[1] - 0.72) / base, (arc.x0 = from[0] - 0.36 * Stage.sky(618).sun), (arc.x1 = arc.x0 + 0.36);
  return { scene: 'world', time: 40 + b * B, sky: s, pose: p, land: land(p) + 640 * k, arc, disc: b < 3.94 ? 0 : 1, drift: [b * 0.16 + E.io(clamp((b - 4.4) / 3)) * 2.2, 0], clouds: [0.05, 0.4 - 0.2 * dive], trees: 0.7 };
};
const shotA = {
  from: 0, to: 8, fast: b => b > 5.5 || b % 1 < 0.3,
  enter() { T.c.bare(0), T.demo(DAY0 + 618 * 60, 0).set({ pet: 0, coat: 0, scene: 0, dots: 1 }), T.c.rules(0), T.weather('partly', 'Partly cloudy', 18), T.go('home').run(1.2, DAY0 + 618 * 60), (this.cal = false);
    for (let i = 0; i < 400 && !(T.c.pet_x() > 60 && T.c.pet_x() < 150 && T.c.pet_act() === ACT.sit); i++) T.run(0.4, DAY0 + 618 * 60);
    this.px = T.c.pet_x();
  },
  frame(b, dt) {
    if (b >= 7.35 && !this.cal) (this.cal = true), T.show('calendar');
    T.c.bare(b < 4.56 ? 0 : 2);
    if (b >= 3) T.step(dt, DAY0 + minuteB(b) * 60), F.screen(T);
  },
  draw(b) {
    if (b < 3) return F.paint(x => {
      night(x, E.in2(clamp((b - 0.1) / 0.9)));
      for (const [i, c] of [[1, BLUE], [2, ORANGE]]) if (b >= i) {
        const t = (b - i) * B, y = topOf(i - 1);
        disc(x, 960, y, wave(b, i), css(c)), hoop(x, 960, y, 1500 * E.out3(clamp(t / 0.42)), 90 * (1 - clamp(t / 0.42)), css(0xffffff, 0.5));
      }
      words(x, b);
      for (const i of [1, 2]) burst(x, 960, topOf(i - 1), (b - i) * B, '#fff');
      drawBall(x, b);
    });
    const p = worldB(b), t = (b - 4) * B;
    F.scene(p);
    if (b < 4.02) F.paint(x => {             // the orange opens on a morning
      if (b < 3.8) {
        fill(x, css(ORANGE)), (x.globalCompositeOperation = 'destination-out'), disc(x, 960, topOf(2), wave(b, 3, 0.42), '#000'), (x.globalCompositeOperation = 'source-over');
        hoop(x, 960, topOf(2), wave(b, 3, 0.42) + 26, 60 * (1 - span(b, 3, 3.7)), css(0xffffff, 0.85)), words(x, b, 1500 * E.in2(clamp((b - 3.05) / 0.8))), burst(x, 960, topOf(2), (b - 3) * B, '#fff');
      }
      if (b < 3.96) drawBall(x, b);
    });
    if (b > 3.98 && b < 7.3) F.paint(x => {
      const out = E.in3(clamp((b - 5.55) / 0.42));
      if (b < 6) type(x, 'of its own', { at: [960, 372], size: 340, align: 0.5, each: (k, n, cx) => {   // the landing kicks the words into the sky
        const u = clamp((b - 4 - Math.abs(k - 4.5) * 0.04) / 0.66), o = E.in3(clamp((b - 5.4 - k * 0.03) / 0.4)), in_ = 1 - E.out3(clamp(u * 1.25));
        return { x: (960 - cx) * 0.62 * in_, y: (1 - E.bigback(u)) * 420 - o * 640, sx: 1 - 0.45 * in_, sy: 1 - 0.45 * in_, turn: in_ * (k - 4.5) * 0.1, a: u <= 0 ? 0 : 1 };
      } });
      if (b > 5.7) {                          // and the day races by
        const m = minuteB(b), u = E.back(clamp((b - 5.75) / 0.45)), y = 392 + (1 - u) * 520 - 900 * E.in3(clamp((b - 6.98) / 0.3)), h = Math.floor(m / 60);
        x.save(), x.beginPath(), x.rect(0, -900, W, 1700), x.clip();
        roll(x, m / 60, 2, { at: [392, y], size: 430, cell: 0.665 }), type(x, ':', { at: [960, y - 14], size: 430, align: 0.5 }), roll(x, m % 60, 2, { at: [960 + 74, y], size: 430, cell: 0.665 }), x.restore();
      }
    });
    if (b > 3.42) F.bar(p);
    F.paint(x => {
      if (t > 0 && t < 0.7) {                 // dust
        const y = land(p.pose) + 6;
        for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1, r = rnd(i), u = E.out3(clamp(t / (0.35 + 0.3 * r))); disc(x, 960 + side * (380 + 60 * r + (180 + 420 * r) * u), y - 70 * u * rnd(i + 3) - 8, (16 + 34 * rnd(i + 8)) * Math.sin(Math.min(1, t * 9) * 1.57) * (1 - u * 0.96), css(mixc(0xe8f3ee, 0x7fb3a4, r), 0.9)); }
      }
      if (b >= 4.56 && b < 7.4) {              // the cat climbs out of the screen and has a day too
        F.stage.camera(p.pose);
        const top = q => F.stage.project([q, 1.74, -0.8]), w = p.pose.at.w;
        if (b < 5.02) leap(x, 'out', b, 4.56, 5.02, spot(this.px, 158), top(-3.5), w * 0.159, w * 0.21, 62);
        else if (b < 6.98) { const q = top(lerp(-3.5, 4.4, (b - 5.02) / 1.96)); stand(x, pet('run', { act: ACT.run, t: b * B * 1.25 }), q[0], q[1] + 2, w * 0.21); }
        else { const q = top(4.4); leap(x, 'off', b, 6.98, 7.4, q, [q[0] + 760, 1330], w * 0.21, w * 0.3, 330); }
      }
    });
  },
  post(b) {
    const t = (b - 4) * B, k = t < 0 ? 0 : Math.exp(-t * 11), h = [1, 2, 3].reduce((s, i) => s + ring((b - i) * B, 7, 14), 0);
    return { dy: 26 * k * Math.cos(t * 62) + 9 * h, dx: 7 * k * Math.sin(t * 47), zoom: 1 + 0.022 * k, split: 0.006 * E.in3(clamp((b - 7.2) / 0.8)), flash: 0 };
  },
};
