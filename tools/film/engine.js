// The film's drawing machine: every picture is a pile of layers (a 3D scene, words, the bar, more
// words), drawn a dozen times across the moment the shutter is open and added up in bright-light
// numbers. That gives real motion blur and smooth edges.
'use strict';
const W = 1920, H = 1080, FPS = 60, BPM = 128, B = 60 / BPM, FRAMES = 900;
const { clamp, lerp } = Stage, TAU = Math.PI * 2;

// -- movement ---------------------------------------------------------------------------------
const E = {
  lin: t => t, in2: t => t * t, in3: t => t ** 3, in5: t => t ** 5, out2: t => 1 - (1 - t) ** 2, out3: t => 1 - (1 - t) ** 3, out5: t => 1 - (1 - t) ** 5,
  io: t => t * t * (3 - 2 * t), io5: t => (t < 0.5 ? 16 * t ** 5 : 1 - (2 - 2 * t) ** 5 / 2), expo: t => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)), inexpo: t => (t <= 0 ? 0 : 2 ** (10 * t - 10)),
  back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, bigback: t => 1 + 3.6 * (t - 1) ** 3 + 2.6 * (t - 1) ** 2,
};
const span = (b, from, to, e = E.io) => e(clamp((b - from) / (to - from)));       // 0 to 1 between two beats
const go = (b, from, to, a, z, e) => lerp(a, z, span(b, from, to, e));
const ring = (t, hz, die) => (t < 0 ? 0 : Math.sin(TAU * hz * t) * Math.exp(-die * t));   // something struck, swinging out (t in seconds)
const hitAt = (b, at, die = 9) => (b < at ? 0 : Math.exp(-die * (b - at) * B));            // 1 on the beat, then fading
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255);
const css = (h, a = 1) => { const c = typeof h === 'number' ? hex(h) : h; return `rgb(${c.map(v => Math.round(clamp(v) * 255)).join(' ')} / ${a})`; };
const mixc = (a, b, t) => hex(a).map((v, i) => lerp(v, hex(b)[i], t));

class Film {
  constructor(canvas) {
    const stage = (this.stage = new Stage(canvas, { keep: true })), g = (this.g = stage.gl);
    stage.size(W, H, 1);
    if (!g.getExtension('EXT_color_buffer_float')) throw new Error('no bright-light numbers here');
    const tex = (inner, fmt, type) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE3), g.bindTexture(g.TEXTURE_2D, t), g.texImage2D(g.TEXTURE_2D, 0, inner, W, H, 0, fmt, type, null); [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach(k => g.texParameteri(g.TEXTURE_2D, k, g.LINEAR)); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(k => g.texParameteri(g.TEXTURE_2D, k, g.MIRRORED_REPEAT)); return t; };
    const fbo = t => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f), g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return f; };
    this.ms = g.createFramebuffer(), g.bindFramebuffer(g.FRAMEBUFFER, this.ms);
    for (const [at, kind] of [[g.COLOR_ATTACHMENT0, g.RGBA8], [g.DEPTH_ATTACHMENT, g.DEPTH_COMPONENT24]]) { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r), g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, kind, W, H), g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, r); }
    this.flat = tex(g.RGBA8, g.RGBA, g.UNSIGNED_BYTE), this.flatF = fbo(this.flat);
    this.sum = tex(g.RGBA16F, g.RGBA, g.HALF_FLOAT), this.sumF = fbo(this.sum);
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw new Error('no place to add up');
    const QUAD = `#version 300 es
in vec2 aP; out vec2 v; void main(){ v = aP * .5 + .5; gl_Position = vec4(aP, 0., 1.); }`, HEAD = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uTex; `;
    this.lay = stage.program(QUAD, HEAD + 'uniform float uA; void main(){ o = texture(uTex, vec2(v.x, 1. - v.y)) * uA; }');
    this.again = stage.program(QUAD, HEAD + `uniform vec2 uShift; uniform float uZoom, uRoll, uA;
void main(){ vec2 p = (v - .5) * vec2(1.77778, 1.); float c = cos(uRoll), s = sin(uRoll); p = mat2(c, -s, s, c) * p / uZoom; p = p / vec2(1.77778, 1.) + .5 - uShift; o = vec4(texture(uTex, p).rgb, 1.) * uA; }`);
    // shake, zoom and turn happen here, so they blur too
    this.add = stage.program(QUAD, HEAD + `uniform vec2 uShift, uSmear; uniform float uZoom, uRoll, uW, uFlash, uSplit; uniform vec3 uFlashC;
vec3 at(vec2 p){ return pow(texture(uTex, p).rgb, vec3(2.2)); }
void main(){ vec2 p = (v - .5) * vec2(1.77778, 1.); float c = cos(uRoll), s = sin(uRoll); p = mat2(c, -s, s, c) * p / uZoom; p = p / vec2(1.77778, 1.) + .5 - uShift;
  vec3 x = at(p); if (uSplit > 0.) { vec2 d = (p - .5) * uSplit; x.r = at(p + d).r; x.b = at(p - d).b; }
  if (dot(uSmear, uSmear) > 1e-6) { x = vec3(0.); for (float i = 0.; i < 12.; i++) x += at(p - uSmear * (i + .5) / 12.); x /= 12.; }
  o = vec4(mix(x, pow(uFlashC, vec3(2.2)), uFlash) * uW, uW); }`);
    this.out = stage.program(QUAD, HEAD + `float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){ vec4 c = texture(uTex, v); o = vec4(pow(c.rgb / c.a, vec3(1. / 2.2)) + (hash(gl_FragCoord.xy) - .5) / 255., 1.); }`);
    this.old = tex(g.RGBA8, g.RGBA, g.UNSIGNED_BYTE), this.oldF = fbo(this.old);
    this.pool = [], this.n = 0;
  }
  quad(pr, tex, values) {
    const g = this.g;
    this.stage.use(pr, { ...values, uTex: 3 }), g.activeTexture(g.TEXTURE3), g.bindTexture(g.TEXTURE_2D, tex);
    g.bindVertexArray(null), g.bindBuffer(g.ARRAY_BUFFER, this.stage.quad), g.enableVertexAttribArray(0), g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0), g.drawArrays(g.TRIANGLES, 0, 3);
    g.activeTexture(g.TEXTURE0);
  }
  begin() { const g = this.g; this.n = 0, g.bindFramebuffer(g.FRAMEBUFFER, this.ms), g.viewport(0, 0, W, H), g.clearColor(0, 0, 0, 1), g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); }
  paint(draw, alpha = 1) {                   // a sheet of flat drawing over what's there
    const g = this.g;
    let s = this.pool[this.n++];
    if (!s) {
      const c = new OffscreenCanvas(W, H), t = g.createTexture();
      g.activeTexture(g.TEXTURE3), g.bindTexture(g.TEXTURE_2D, t), g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR), g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE), g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      this.pool.push((s = { x: c.getContext('2d'), t }));
    }
    const x = s.x;
    x.reset(), (x.imageSmoothingQuality = 'high'), (x.lineCap = x.lineJoin = 'round'), draw(x);
    g.activeTexture(g.TEXTURE3), g.bindTexture(g.TEXTURE_2D, s.t), g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, x.canvas), g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.disable(g.DEPTH_TEST), g.enable(g.BLEND), g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA), this.quad(this.lay, s.t, { uA: alpha }), g.disable(g.BLEND);
  }
  keep() { const g = this.g; g.bindFramebuffer(g.READ_FRAMEBUFFER, this.flatF), g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.oldF), g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST); }
  past({ zoom = 1, alpha = 1, dx = 0, dy = 0, roll = 0 } = {}) {      // that last picture again, on top
    const g = this.g;
    g.disable(g.DEPTH_TEST), g.enable(g.BLEND), g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    this.quad(this.again, this.old, { uShift: [dx / W, -dy / H], uZoom: zoom, uRoll: roll, uA: alpha }), g.disable(g.BLEND);
  }
  scene(p) { this.stage.render({ ...p, only: 'scene' }); }
  bar(p) { this.stage.render({ ...p, only: 'bar' }); }
  screen(twin) { this.stage.screen(new Uint8Array(twin.c.memory.buffer, twin.c.pixels(), twin.w * twin.h * 4), twin.w, twin.h); }
  open() { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, this.sumF), g.clearColor(0, 0, 0, 0), g.clear(g.COLOR_BUFFER_BIT); }
  end({ dx = 0, dy = 0, zoom = 1, roll = 0, flash = 0, flashc = [1, 1, 1], split = 0, smear = 0 } = {}, weight = 1) {
    const g = this.g;
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms), g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.flatF), g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER, this.sumF), g.disable(g.DEPTH_TEST), g.enable(g.BLEND), g.blendFunc(g.ONE, g.ONE);
    this.quad(this.add, this.flat, { uShift: [dx / W, -dy / H], uZoom: zoom, uRoll: roll, uW: weight, uFlash: flash, uFlashC: flashc, uSplit: split, uSmear: [smear / W, 0] }), g.disable(g.BLEND);
  }
  close() { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, null), g.viewport(0, 0, W, H), this.quad(this.out, this.sum, {}); }
  read(to) { const g = this.g; g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, to); return to; }
}

// -- flat drawing ---------------------------------------------------------------------------------
const disc = (x, cx, cy, r, c) => { x.fillStyle = c, x.beginPath(), x.ellipse(cx, cy, Math.max(0, r), Math.max(0, r), 0, 0, TAU), x.fill(); };
const pill = (x, l, t, w, h, r, c) => { x.fillStyle = c, x.beginPath(), x.roundRect(l, t, w, h, r), x.fill(); };
const fill = (x, c) => { x.fillStyle = c, x.fillRect(-400, -400, W + 800, H + 800); };
function hoop(x, cx, cy, r, w, c) { if (r <= 0 || w <= 0) return; x.strokeStyle = c, x.lineWidth = w, x.beginPath(), x.arc(cx, cy, r, 0, TAU), x.stroke(); }
// Words, letter by letter. each(i, count, x of the letter) says where a letter is {x, y, sx, sy, turn, a}
function type(x, text, { at: [px, py], size, align = 0, font = 'bold', track = -0.045, fill: colour = '#fff', stroke, each } = {}) {
  x.font = `${font === 'bold' ? 700 : 500} ${size}px Bar`, x.letterSpacing = `${track * size}px`, x.fontKerning = 'normal';
  const wide = x.measureText(text).width - track * size, left = px - wide * align, chars = [...text];
  x.fillStyle = colour;
  if (stroke) x.strokeStyle = colour, x.lineWidth = stroke;
  let head = '';
  chars.forEach((c, i) => {
    const w = x.measureText(c).width - track * size, lx = left + x.measureText(head + c).width - track * size - w, m = each ? each(i, chars.length, lx + w / 2) : {};
    head += c;
    if (c === ' ' || m === null || m?.a === 0) return;
    x.save(), x.translate(lx + w / 2 + (m.x || 0), py + (m.y || 0)), m.turn && x.rotate(m.turn), x.scale(m.sx ?? 1, m.sy ?? 1), (x.globalAlpha *= m.a ?? 1);
    stroke ? x.strokeText(c, -w / 2, 0) : x.fillText(c, -w / 2, 0), x.restore();
  });
  return { left, wide };
}
const wideOf = (text, size, font = 'bold', track = -0.045) => { const x = (wideOf.x ||= new OffscreenCanvas(8, 8).getContext('2d')); return (x.font = `${font === 'bold' ? 700 : 500} ${size}px Bar`), (x.letterSpacing = `${track * size}px`), x.measureText(text).width - track * size; };
// numbers that turn like a counter
function roll(x, value, places, o) {
  const s = o.size, w = s * (o.cell || 0.66), n = places, h = s * 0.98;
  x.font = `700 ${s}px Bar`, x.letterSpacing = '0px', x.textAlign = 'center', x.fillStyle = o.fill || '#fff';
  for (let i = 0; i < n; i++) {
    const p = 10 ** (n - 1 - i), v = value / p, d = Math.floor(v), f = i === n - 1 ? v - d : clamp((value % p) / p * p - (p - 1)), cx = o.at[0] + (i + 0.5) * w;
    x.save(), (x.globalAlpha = clamp(1.25 - 1.5 * f)), x.fillText(((d % 10) + 10) % 10, cx, o.at[1] - f * h * 0.72), (x.globalAlpha = clamp(1.5 * f - 0.25)), x.fillText((((d + 1) % 10) + 10) % 10, cx, o.at[1] + (1 - f) * h * 0.72), x.restore();
  }
  x.textAlign = 'left';
}
