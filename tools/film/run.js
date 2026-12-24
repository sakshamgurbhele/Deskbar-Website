'use strict';
const SHOTS_ = [shotA, ...(window.MORE || [])], SHUTTER = 0.56;
let now = null, last = -1;
const shotAt = b => SHOTS_.find(s => b >= s.from - 1e-9 && b < s.to - 1e-9) || SHOTS_[SHOTS_.length - 1];
function prepare(n) {                        // the bars live through everything before this picture
  const b = n / FPS / B, s = shotAt(b);
  let from = last + 1;
  if (s !== now || n <= last) {
    if (s.past && b < s.from + s.past) {     // it begins with the end of the one before
      const p = SHOTS_[SHOTS_.indexOf(s) - 1];
      if (now !== p || last !== Math.ceil(s.from * B * FPS - 1e-6) - 1) picture(Math.ceil(s.from * B * FPS - 1e-6) - 1, 1);
      F.keep();
    }
    (now = s), s.enter?.(), (from = Math.ceil(s.from * B * FPS - 1e-6));
  }
  for (let i = from; i <= n; i++) (FR = i), s.frame?.(i / FPS / B, 1 / FPS);
  last = n;
  return s;
}
function picture(n, sub) {
  const s = prepare(n);
  if (s.fast?.(n / FPS / B)) sub = Math.round(sub * 1.6);
  F.open();
  for (let i = 0; i < sub; i++) {
    const b = Math.min((n + SHUTTER * (i + 0.5) / sub) / FPS / B, s.to - 1e-6), p = s.post?.(b) || {}, db = SHUTTER / sub / FPS / B, far = s.pan ? (s.post(b + db).dx || 0) - (p.dx || 0) : 0;
    F.begin(), s.draw(b);
    const jx = (((i * 0.618) % 1) - 0.5) * 0.9, jy = (((i * 0.382 + 0.3) % 1) - 0.5) * 0.9;   // a hair's breadth aside each time: smoother edges
    F.end({ ...p, smear: Math.abs(far) > 9 ? far : 0, dx: (p.dx || 0) + jx, dy: (p.dy || 0) + jy });
  }
  F.close();
  const e = F.g.getError();
  if (e) console.log('GL error', e, 'in picture', n);
}
window.look = async (beats, sub) => {
  for (const b of [...beats].sort((a, z) => a - z)) {
    picture(Math.round(b * B * FPS), sub);
    const blob = await new Promise(ok => F.stage.canvas.toBlob(ok, 'image/png'));
    await fetch('/?name=' + b.toFixed(3).padStart(6, '0') + '.png', { method: 'POST', body: blob });
  }
};
const send = (px, n) => Promise.all(Array.from({ length: 6 }, (_, k) => fetch(`/?n=${n}&k=${k}`, { method: 'POST', body: new Blob([px.subarray(k * px.length / 6, (k + 1) * px.length / 6)]) })));   // six at a time is quicker
window.shoot = async (sub, from, to) => {
  const px = [0, 1].map(() => new Uint8Array(W * H * 4)), t = performance.now();
  let sent = Promise.resolve(), draw = 0, wait = 0;
  for (let n = from; n < to; n++) {          // one picture is on its way while the next is drawn
    const a = performance.now();
    picture(n, sub), F.read(px[n & 1]);
    const b = performance.now();
    await sent, (draw += b - a), (wait += performance.now() - b), (sent = send(px[n & 1], n));
    if (n % 90 === 89 || n === to - 1) console.log(`${n + 1} pictures, ${((performance.now() - t) / 1000).toFixed(0)} s (${(draw / 1000).toFixed(0)} drawing, ${(wait / 1000).toFixed(0)} waiting)`);
  }
  await sent;
};
(async () => {
  const fonts = { medium: '/assets/medium.ttf', bold: '/assets/bold.ttf' };
  const [k4, k6] = await Promise.all([load({ ...fonts, wasm: '/bar/sim4.wasm' }), load({ ...fonts, wasm: '/bar/sim6.wasm' }), document.fonts.load('700 100px Bar'), document.fonts.load('500 100px Bar')]);
  F = new Film(document.getElementById('c')), (T = new Twin(k4, { seed: 7 })), (L = new Twin(k6, { seed: 7 }));
  PHONES = await Promise.all([0, 1, 2, 3].map(async i => createImageBitmap(await (await fetch(`phone-${i}.png`)).blob())));
  L.demo(DAY0, 0), (window.ready = true);
})();
