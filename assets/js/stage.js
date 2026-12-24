// The bar in 3D and the places it stands in: hills under today's sky, a desk at night, or
// taken apart. WebGL2, no libraries. Sizes are the real ones (1 = 10 mm).
//   const st = new Stage(canvas); st.size(w, h, dpr); st.screen(pixels, 1280, 344); st.render({...})
window.Stage = (() => {
  'use strict';

  // -- small helpers ------------------------------------------------------------------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
  const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], clamp(k)));
  const lin = c => c.map(v => Math.pow(v, 2.2));
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function look(eye, at) {
    const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  // f: how many pixels one unit is at distance one; cx, cy: where in the picture the camera points
  function lens(f, cx, cy, w, h, n = 1, z = 400) {
    return new Float32Array([2 * f / w, 0, 0, 0, 0, 2 * f / h, 0, 0, 1 - 2 * cx / w, 2 * cy / h - 1, -(z + n) / (z - n), -1, 0, 0, -2 * z * n / (z - n), 0]);
  }
  const apply = (m, p) => { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [0, 1, 2].map(i => (m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]) / w); };

  // -- the sky: the same colours at the same hour as on the bar's Home page ---------------
  function sky(now, { up = 400, dn = 1220, grey = 0 } = {}) {
    const day = clamp(Math.min(now - up + 25, dn + 25 - now) / 50), gold = Math.max(clamp(1 - Math.abs(now - up) / 70), clamp(1 - Math.abs(now - dn) / 70)), gk = grey * .24;
    let top = mix(rgb(0x070a20), rgb(0x1d62b5), day), bot = mix(rgb(0x232f63), rgb(0x82bfea), day);
    top = mix(top, rgb(0x3b3170), gold * .75), bot = mix(bot, rgb(0xf08b62), gold * .85);
    top = mix(top, mix(rgb(0x0d1220), rgb(0x4c617c), day), gk), bot = mix(bot, mix(rgb(0x252c40), rgb(0x8b9db2), day), gk);
    const hill = k => {
      const HD = [0x7fb3b8, 0x5f9d8f, 0x417f6c, 0x2f6a55], HN = [0x222f5c, 0x1c2a52, 0x162244, 0x101a36];
      const c = mix(mix(rgb(HN[k]), rgb(HD[k]), day), rgb(0x8a5a6a), gold * (.42 - k * .09));
      return mix(c, mix(rgb(0x141a2a), rgb(0x5a6c78), day), gk * .55);
    };
    let p = day > 0 ? (now - up) / (dn - up) : now > dn ? (now - dn) / (1440 - dn + up) : (now + 1440 - dn) / (1440 - dn + up);
    p = clamp(p);
    return { now, day, gold, grey, top, bot, hills: [0, 1, 2, 3].map(hill), sun: p, foot: mix(hill(3), [0, 0, 0], .34) };
  }

  // -- shapes ---------------------------------------------------------------------------
  const N = 9;                                 // steps round a corner
  function ring(hw, hh, r) {                   // a rectangle with round corners, anticlockwise
    const o = [];
    r = Math.max(1e-4, Math.min(r, hw, hh));
    for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]])
      for (let i = 0; i <= N; i++) {
        const a = (a0 + i / N) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
        o.push([sx * (hw - r) + c * r, sy * (hh - r) + s * r, c, s]);
      }
    return o;
  }
  class Shape {
    constructor() { this.v = [], this.i = []; }
    vert(x, y, z, nx, ny, nz) { return this.v.push(x, y, z, nx, ny, nz) / 6 - 1; }
    // walls along an outline: every step of the profile is [out, z, normal out, normal z, extra taper x, y]
    loft(hw, hh, r, profile) {
      let last = null;
      for (const [out, z, no, nz, tx = 0, ty = 0] of profile) {
        const at = ring(hw + out - tx, hh + out - ty, r + out).map(([x, y, nx, ny]) => this.vert(x, y, z, nx * no, ny * no, nz));
        if (last) at.forEach((a, k) => { const b = (k + 1) % at.length; this.i.push(last[k], a, last[b], last[b], a, at[b]); });
        last = at;
      }
      return this;
    }
    cap(hw, hh, r, z, nz) {
      const m = this.vert(0, 0, z, 0, 0, nz), at = ring(hw, hh, r).map(([x, y]) => this.vert(x, y, z, 0, 0, nz));
      at.forEach((a, k) => this.i.push(m, a, at[(k + 1) % at.length]));
      return this;
    }
    box(w, h, d, x = 0, y = 0, z = 0, r = .03, b = .02) {  // its front at z
      const from = this.v.length, hw = w / 2, hh = h / 2;
      this.cap(hw - b, hh - b, r, z, 1).loft(hw - b, hh - b, r, [...bevel(0, b, 4), [b, z - d, 1, 0]].map(([o, zz, n, m], i, all) => (i < all.length - 1 ? [o, zz + z, n, m] : [o, zz, n, m]))).cap(hw, hh, r, z - d, -1);
      for (let k = from; k < this.v.length; k += 6) this.v[k] += x, this.v[k + 1] += y;
      return this;
    }
    rod(r, len, x = 0, y = 0, z = 0, profile) {             // lying along x
      const steps = 48, p = profile || [[0, -len / 2, 0, -1], [r - .06, -len / 2, 0, -1], [r, -len / 2 + .06, 1, 0], [r, len / 2 - .06, 1, 0], [r - .06, len / 2, 0, 1], [0, len / 2, 0, 1]];
      let last = null;
      for (const [q, t, nr, nt] of p) {
        const at = [];
        for (let k = 0; k < steps; k++) { const a = k / steps * 2 * Math.PI; at.push(this.vert(x + t, y + q * Math.sin(a), z + q * Math.cos(a), nt, nr * Math.sin(a), nr * Math.cos(a))); }
        if (last) at.forEach((a, k) => { const b = (k + 1) % steps; this.i.push(last[k], last[b], a, last[b], at[b], a); });
        last = at;
      }
      return this;
    }
  }
  // a rounded edge from the front (facing you) to the side; out goes from 0 to b
  const bevel = (z, b, n = 6, out = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [out + b * Math.sin(a), z - b + b * Math.cos(a), Math.sin(a), Math.cos(a)]; });

  // The parts, from the maker's drawing: 98.5 x 34.8 x 17.3 mm, with a 82.1 mm wide battery bay
  // behind it that makes it 31.8 deep. The lit part of the glass sits a little to one side.
  const HW = 4.925, HH = 1.74, R = .36, SEAM = -.86, BACK = -1.73, DEEP = -3.18, B = .13;
  function parts() {
    const P = {};
    P.front = new Shape().loft(HW - B, HH - B, R - B, [
      [B - .2905, -.07, -1, 0], [B - .2905, -.02, -1, 0], [B - .28, 0, -.5, .86], [B - .27, 0, 0, 1], [0, 0, 0, 1], ...bevel(0, B, 8), [B, SEAM + .02, 1, 0], [B - .02, SEAM, .7, -.7],
      [B - .02, SEAM, 0, -1], [-.05, SEAM, 0, -1], [-.05, SEAM, -1, 0], [-.05, -.2, -1, 0]]);
    P.back = new Shape().loft(HW - B, HH - B, R - B, [
      [-.07, BACK + .15, -1, 0], [-.07, SEAM, -1, 0], [-.07, SEAM, 0, 1], [B - .02, SEAM, 0, 1], [B - .02, SEAM, .7, .7], [B, SEAM - .02, 1, 0], [B, BACK + B, 1, 0],
      ...bevel(0, B, 6).map(([o, z, a, b]) => [o, BACK - z, a, -b]).reverse(), [-.55, BACK, 0, -1]]).cap(HW - B - .07, HH - B - .07, R - B, BACK + .15, 1);
    P.back.loft(4.1055 - .2, 1.42 - .2, .4, [[.2, BACK + .01, 1, .04], [.2, BACK - .5, 1, -.04, .06, .05], [.2, DEEP + .2, 1, -.08, .135, .11], ...bevel(0, .2, 6).map(([o, z, a, b]) => [o, DEEP - z, a, -b, .135, .11]).reverse()]).cap(4.1055 - .335, 1.42 - .31, .3, DEEP, -1);
    P.glass = new Shape().cap(4.6345, 1.4495, .07, -.015, 1);
    P.lcd = new Shape().box(8.95, 2.72, .24, 0, 0, 0, .05, .02);
    P.pcb = new Shape().box(9.2, 2.84, .13, 0, 0, 0, .2, .015);
    P.chips = new Shape().box(.95, .95, .1, -1.7, .28, .1, .03).box(.62, .5, .1, -.55, .5, .1, .02).box(.42, .42, .08, .5, .5, .08, .02).box(.3, .36, .07, 1.25, -.45, .07, .02).box(.36, .36, .08, 2.05, .4, .08, .02).box(.26, .3, .07, .35, -.6, .07, .02).box(.5, .32, .08, -2.9, -.75, .08, .02).box(1.7, .3, .12, 2.9, -.95, .12, .02);
    P.gold = new Shape().box(.3, .22, .08, -4.1, 1.12, .08, .03).box(.3, .22, .08, -3.6, 1.12, .08, .03).box(.9, .74, .26, -4.2, -.35, .22, .08).box(.52, .36, .2, 1.57, 1.18, .2, .03).box(.52, .36, .2, 2.59, 1.18, .2, .03).box(.52, .36, .2, 3.6, 1.18, .2, .03);
    P.cell = new Shape().rod(.92, 6.5, .1, 0, 0, [[0, -3.25, 0, -1], [.82, -3.25, 0, -1], [.92, -3.17, .7, -.7], [.92, -3.1, 1, 0], [.92, 2.98, 1, 0], [.86, 3.04, .8, .6], [.86, 3.12, 1, 0], [.92, 3.18, .7, .7], [.8, 3.25, 0, 1], [.36, 3.25, 0, 1], [.36, 3.25, 1, 0], [.36, 3.4, 1, 0], [.3, 3.44, 0, 1], [0, 3.44, 0, 1]]);
    return P;
  }

  // -- what every surface knows: the light, the screen, and what a mirror would see --------
  const LIGHT = `#version 300 es
precision highp float;
uniform sampler2D uScreen;
uniform vec3 uEye, uSkyT, uSkyB, uGnd, uSunD, uSunC;
uniform float uStudio, uGlow, uFloor;
uniform mat4 uTurn;            // the world as the bar sees it
const vec2 LIT = vec2(8.4, 2.258);
const float SIDE = .1;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 back(vec3 c){ c = max(c, 0.); c = mix(c, .72 + .28 * (1. - exp(-(c - .72) / .28)), step(.72, c)); return pow(c, vec3(1. / 2.2)); }
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 screenUv(vec2 p){ return vec2((p.x - SIDE) / LIT.x + .5, .5 - p.y / LIT.y); }
vec3 screenAt(vec2 uv, float lod){ return lin(textureLod(uScreen, uv, lod).rgb); }
float rbox(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
vec3 around(vec3 d, float rough){                    // the room or the sky, as seen in a surface
  float s = .04 + rough * .7;
  vec3 c = mix(uGnd, uSkyB, smoothstep(-s, s, d.y));
  c = mix(c, uSkyT, smoothstep(.05, .95, d.y));
  if (uStudio > 0.) {                                // three soft lamps: a big one high on the left, a strip on the right, one above
    vec2 q = vec2(atan(d.x, d.z), asin(clamp(d.y, -1., 1.)));
    float e = .015 + rough * .55;
    c += uStudio * vec3(1., .985, .96) * 3.2 * smoothstep(e, -e, rbox(q - vec2(-.78, .52), vec2(.36, .2), .05)) / (1. + rough * 5.);
    c += uStudio * vec3(.75, .86, 1.) * 2.2 * smoothstep(e, -e, rbox(q - vec2(1.02, .24), vec2(.07, .42), .04)) / (1. + rough * 3.);
    c += uStudio * vec3(1.) * 1.6 * smoothstep(e, -e, rbox(q - vec2(.15, 1.18), vec2(.9, .16), .06)) / (1. + rough * 2.);
  }
  return c;
}
vec3 spill(vec3 p, vec3 n){                          // light from the bar's own screen; p and n as the bar sees them
  if (p.z <= .001) return vec3(0.);
  vec3 sum = vec3(0.);
  for (int i = 0; i < 8; i++) for (int j = 0; j < 2; j++) {
    vec2 uv = vec2((float(i) + .5) / 8., (float(j) + .5) / 2.);
    vec3 l = vec3((uv.x - .5) * LIT.x + SIDE, (.5 - uv.y) * LIT.y, 0.) - p;
    float d2 = dot(l, l) + .04; l /= sqrt(d2);
    sum += screenAt(uv, 6.) * max(dot(l, n), 0.) * max(-l.z, 0.) / d2;
  }
  return sum * uGlow * 1.185 / 3.1416;
}
float erf1(float x){ float s = sign(x), a = abs(x); x = 1. + (.278393 + (.230389 + .078108 * a * a) * a) * a; x *= x; return s - s / (x * x); }
float soft(vec2 lo, vec2 hi, vec2 p, float s){ vec4 q = vec4(p - lo, p - hi) * (.7071 / s); return (erf1(q.x) - erf1(q.z)) * (erf1(q.y) - erf1(q.w)) * .25; }
float shade(vec3 w, float lift){                     // how dark the bar makes the floor there
  vec2 p = (uTurn * vec4(w, 1.)).xz, lo = vec2(-4.85, -2.9), hi = vec2(4.85, -.02);
  float a = .62 * soft(lo, hi, p, .1 + lift * .5) / (1. + lift * 2.4) + .34 * soft(lo - .2, hi + .3, p, .62 + lift * .7) / (1. + lift * .5);
  vec3 s = (mat3(uTurn) * uSunD); vec2 t = -s.xz / max(s.y, .22);
  float sun = 0.;
  for (int i = 0; i < 6; i++) { float h = (float(i) + .5) / 6. * 3.48 + lift; sun = max(sun, soft(lo, hi, p - t * h, .07 + h * .07)); }
  return clamp(1. - (1. - a) * (1. - .5 * sun * min(1., dot(uSunC, vec3(.4)))), 0., 1.);
}
`;

  const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uCam, uM; uniform vec3 uShift;
out vec3 vP, vW, vN;
void main(){ vP = aP; vec4 w = uM * vec4(aP + uShift, 1.); vW = w.xyz; vN = mat3(uM) * aN; gl_Position = uCam * w; }`;

  // uKind: 0 blue plastic, 1 the glass, 2 the panel behind it, 3 painted, 4 metal
  const FS = LIGHT + `
in vec3 vP, vW, vN; out vec4 o;
uniform int uKind; uniform vec3 uBase; uniform float uRough, uClear, uAlone, uBuzz;
void main(){
  vec3 n = normalize(vN), v = normalize(uEye - vW), base = uBase;
  if (dot(n, v) < 0.) n = -n;
  float rough = uRough, spec = .045, dark = 1.;
  if (uKind == 0) {                                  // the edge with the buttons, the slots and the two microphones
    float e = fwidth(vP.x) + fwidth(vP.z) + .003;
    vec3 on = normalize(vN);
    vec3 own = normalize(cross(dFdx(vP), dFdy(vP)));
    if (abs(own.y) > .8 && vP.y > 1.5) {
      vec2 p = vec2(vP.x, -vP.z);
      float hole = min(length(p - vec2(-4.24, 1.23)) - .075, length(p - vec2(-3.8, 1.23)) - .075);
      hole = min(hole, length(p - vec2(.22, .99)) - .05);
      for (int i = 0; i < 6; i++) hole = min(hole, rbox(p - vec2(-.29 + float(i) * .19, 1.24), vec2(.045, .27), .045));
      dark *= 1. - .82 * smoothstep(e, -e, hole);
      for (int i = 0; i < 3; i++) {                  // the buttons hang in a gap
        vec2 q = p - vec2(1.57 + float(i) * 1.015, 1.14);
        float b = min(rbox(q - vec2(0., .0), vec2(.33, .26), .08), rbox(q - vec2(0., .36), vec2(.17, .16), .05));
        dark *= 1. - .78 * smoothstep(e, -e, abs(b - .02) - .028);
        float mark = i == 0 ? abs(length(q) - .12) - .022 : i == 1 ? max(abs(length(q) - .12) - .022, -q.y - .02) : abs(length(q) - .1) - .03;
        dark *= 1. - .3 * smoothstep(e, -e, mark);
      }
    }
    if (abs(own.x) > .8 && vP.x < -4.7) {            // USB-C on the short end
      float u = rbox(vec2(vP.y + .1, vP.z + .98), vec2(.45, .16), .16);
      dark *= 1. - .85 * smoothstep(e, -e, u);
    }
    if (vP.z < -1.74) dark *= .96;
  }
  vec3 r = reflect(-v, n);
  float f = pow(1. - max(dot(n, v), 0.), 5.);
  vec3 bn = mat3(uTurn) * n, bp = (uTurn * vec4(vW, 1.)).xyz;
  float low = uFloor > -90. ? mix(.42, 1., smoothstep(uFloor - .1, uFloor + 1.5, vW.y)) : 1.;   // darker close to the floor
  vec3 amb = mix(uGnd, mix(uSkyB, uSkyT, .45), n.y * .5 + .5) * low;
  if (uStudio > 0.) amb += uStudio * (.55 * max(dot(n, normalize(vec3(-.6, .55, .62))), 0.) + .22 * max(dot(n, normalize(vec3(.85, .25, .3))), 0.) + .22 * max(n.y, 0.));
  vec3 lit = amb + uSunC * max((dot(n, uSunD) + .18) / 1.18, 0.) * low;
  if (uKind == 1) {                                  // glass: the picture below, the room on top
    vec2 uv = screenUv(vP.xy); float e = fwidth(uv.x) * .75, g = fwidth(uv.y) * .75;
    float in_ = smoothstep(-e, e, uv.x) * smoothstep(-e, e, 1. - uv.x) * smoothstep(-g, g, uv.y) * smoothstep(-g, g, 1. - uv.y);
    vec3 pic = lin(texture(uScreen, clamp(uv, 0., 1.)).rgb) * in_;
    vec3 ref = around(r, .02) * (.032 + .9 * f);
    float edge = smoothstep(.0, .05, -rbox(vP.xy, vec2(4.6345, 1.4495), .07));
    vec3 c = vec3(.0035, .004, .0055) * (1. - in_) + pic + ref * mix(.6, 1., edge);
    float a = mix(1., .16 + f, uClear);
    c = mix(c, vec3(.004) + ref * 1.6, uClear);
    o = vec4(pow(min(c, 1.), vec3(1. / 2.2)), 1.) * a;
    return;
  }
  if (uKind == 2) {                                  // the panel on its own
    if (normalize(vN).z > 0. && vP.z > -.001) {
      vec2 uv = screenUv(vP.xy);
      float in_ = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
      vec3 c = mix(vec3(.012, .013, .017) * lit + around(r, .25) * .03, lin(texture(uScreen, clamp(uv, 0., 1.)).rgb), in_);
      o = vec4(pow(min(c, 1.), vec3(1. / 2.2)), 1.); return;
    }
    base = vec3(.32, .34, .38); rough = .35; spec = .3;
  }
  vec3 c = base * dark * lit;
  if (uGlow > 0. && uAlone < .5) c += base * dark * spill(bp + vec3(0., 0., .02), bn) * 1.4;
  if (uKind == 4) c = base * around(r, rough) * dark * 1.1 + base * lit * .12;
  else c += around(r, rough) * (spec + .55 * f * (1. - rough)) * dark * low;
  o = vec4(back(c), 1.);
}`;

  const QUAD = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP, 0., 1.); }`;

  // -- hills under the sky -----------------------------------------------------------------
  const WORLD = LIGHT + `
out vec4 o;
uniform vec2 uRes, uDrift; uniform vec2 uCloud, uFly; uniform float uHill, uPx, uT, uLand, uDay, uGold, uGrey, uRain, uSnow, uPlane, uSunDisc, uTrees;
uniform vec3 uTop, uBot, uH0, uH1, uH2, uH3, uFoot; uniform vec2 uSunP; uniform vec3 uGroundP; uniform float uLift, uBar;
uniform mat4 uUn; // from the picture to the floor
float hillY(float x, int k){
  return k == 0 ? -.262 - .055 * sin(x * 2.1 + .5) - .028 * sin(x * 4.7 + 2.) - .010 * sin(x * 11.) :
         k == 1 ? -.172 - .036 * sin(x * 1.7 + 2.6) - .014 * sin(x * 4.1) :
         k == 2 ? -.098 - .024 * sin(x * 1.45 + .9) - .007 * sin(x * 5.2 + 1.) : -.034 - .012 * sin(x * 1.1 + .3);
}
float tri(vec2 p, float w, float h){ return max((abs(p.x) * h - (p.y + h) * w) / length(vec2(w, h)), p.y); }   // it stands on p.y = 0
float pines(vec2 q, int k, float step_, float size, float seed){   // little firs along a hill
  float i = floor(q.x / step_), d = 9.;
  for (float j = -1.; j <= 1.; j++) {
    float c = i + j, a = hash(vec2(c, seed)), b = hash(vec2(c, seed + 7.));
    if (a > uTrees) continue;
    float x = (c + .5 + (b - .5) * .7) * step_, s = size * (.65 + .75 * hash(vec2(c, seed + 3.)));
    vec2 p = q - vec2(x, hillY(x, k) + s * .05);
    d = min(d, min(max(abs(p.x) - s * .045, abs(p.y + s * .1) - s * .12), min(tri(p + vec2(0., s * .16), s * .31, s * .46), min(tri(p + vec2(0., s * .40), s * .25, s * .42), tri(p + vec2(0., s * .64), s * .18, s * .38)))));
  }
  return d;
}
float cloud(vec2 p, float s){
  p /= s;
  float d = min(length(p - vec2(-.1, -.4)) - 1.1, min(length(p - vec2(-1.1, .2)) - .76, length(p - vec2(1.1, .1)) - .86));
  d = min(d, max(abs(p.x) - 1.1, max(-p.y, p.y - .96)));
  return d * s;
}
void main(){
  vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), q = vec2((f.x - .5 * uRes.x) / uRes.y, f.y / uRes.y);
  float px = 1. / uRes.y, asp = uRes.x / uRes.y, y = q.y - uLand;
  float up = clamp(q.y / max(uLand - .06, .2), 0., 1.);
  vec3 c = mix(uTop, uBot, smoothstep(0., 1., up * up * .35 + up * .65));
  // sun or moon
  vec2 sp = uSunP; float sd = length(q - sp);
  vec3 glow = mix(vec3(.79, .84, 1.), mix(vec3(1., .95, .76), vec3(1., .74, .48), uGold), uDay);
  c += glow * (exp(-sd * mix(7., 3.4, uDay)) * mix(.24, .42, uDay) + exp(-sd * 1.3) * .12 * uGold) * (1. - uGrey * .28);
  float R = mix(.034, .046, uDay) * (.35 + .65 * uHill);
  vec3 disc = mix(vec3(.95, .93, .85), mix(vec3(1., .95, .74), vec3(1., .82, .58), uGold), uDay);
  if (uDay < .5) disc -= .1 * (smoothstep(px, -px, length(q - sp + vec2(.011, .008)) - .008) + smoothstep(px, -px, length(q - sp - vec2(.010, .011)) - .010));
  c = mix(c, disc, smoothstep(px, -px, sd - R) * uSunDisc * (1. - uGrey * .3));
  // stars
  if (uDay < .6) {
    vec2 g = q * 26. + uDrift * .2, id = floor(g); float h = hash(id);
    vec2 at = vec2(hash(id + 3.1), hash(id + 7.7)) * .8 + .1;
    float s = (h > .72 ? 1. : 0.) * (.45 + .4 * sin(uT * (1. + h * 2.) + h * 40.));
    c += s * (1. - uDay * 1.6) * (1. - uGrey * .3) * smoothstep(.055 + h * .035, .0, length(fract(g) - at)) * smoothstep(.95, .35, up);
  }
  // a plane crosses, with its trail
  if (uPlane > 0. && uPlane < 1.) {
    vec2 a = vec2(mix(-.75, .78, uPlane) * asp, mix(uFly.x, uFly.y, uPlane)), dir = normalize(vec2(1.53 * asp, uFly.y - uFly.x)), d = q - a;
    float along = dot(d, dir), off = dot(d, vec2(-dir.y, dir.x));
    if (along < 0.) c = mix(c, vec3(1.), .5 * exp(along * 2.6) * smoothstep(px * 1.5, 0., abs(off) - .0016 + along * .004) * smoothstep(0., .04, -along));
    vec2 p = vec2(along, off);
    float w = min(rbox(p, vec2(.021, .0026), .0026), min(max(abs(p.x + abs(p.y) * .55) - .0045, abs(p.y) - .017), max(abs(p.x + .017 + abs(p.y) * .6) - .0028, abs(p.y) - .007)));
    c = mix(c, vec3(1.), smoothstep(px, -px, w));
  }
  // clouds, more of them the greyer it is
  vec3 cc = mix(vec3(.35, .40, .52), mix(vec3(1.), vec3(1., .86, .78), uGold * .8), uDay * mix(1., .8, uGrey / 3.));
  float many = 3. + uGrey * 1.7;
  for (float i = 0.; i < 8.; i++) {
    if (i > many) break;
    float s = (.026 + .021 * hash(vec2(i, 2.))) * uHill, depth = .4 + .6 * hash(vec2(i, 4.)), w = asp + .5;
    vec2 at = vec2(mod(fract(i * .618 + .07) * w + uT * .0045 * depth + uDrift.x * .10 * depth, w) - w * .5, uCloud.x + uCloud.y * hash(vec2(i, 5.)) + uDrift.y * .05 * depth);
    float d = cloud(q - at, s), low = smoothstep(-.9, 1.05, (q.y - at.y) / s);
    c = mix(c, mix(cc, mix(uBot, cc, .55), low), smoothstep(px * 1.5, -px * 1.5, d) * mix(.42, .78, uDay) * mix(.62, 1., depth));
  }
  // four hills, mist between them, firs on the middle two
  float k = 1. / uHill, hx = q.x * k, hy = y * k, hp = px * k;      // in a narrow window the land is drawn smaller
  float mist = .16 + .12 * uGold + .05 * uGrey;
  vec3 far = mix(uBot, vec3(1.), .05);
  float x0 = hx + uDrift.x * .05 + 3., x1 = hx + uDrift.x * .12 + 1.4, x2 = hx + uDrift.x * .24 + 5., x3 = hx + uDrift.x * .5;
  float toSun = exp(-abs(q.x - sp.x) * 1.6);
  float h = hy - hillY(x0, 0); if (h > -hp) c = mix(c, mix(uH0 + .07 * toSun * smoothstep(.05, 0., h) * uDay, far, mist * 1.5 * smoothstep(.0, .16, h) + .22), smoothstep(-hp, hp, h));
  h = hy - hillY(x1, 1); if (h > -hp) c = mix(c, mix(uH1 + .06 * toSun * smoothstep(.04, 0., h), far, mist * smoothstep(.0, .13, h) + .06), smoothstep(-hp, hp, h));
  float t = pines(vec2(x1, hy), 1, .034, .030, 11.); c = mix(c, mix(uH1 * .82, far, .05), smoothstep(hp, -hp, t));
  h = hy - hillY(x2, 2); if (h > -hp) c = mix(c, mix(uH2 + .05 * toSun * smoothstep(.035, 0., h), far, mist * .45 * smoothstep(.0, .1, h)), smoothstep(-hp, hp, h));
  t = pines(vec2(x2, hy), 2, .062, .062, 23.); c = mix(c, uH2 * .74, smoothstep(hp, -hp, t));
  h = hy - hillY(x3, 3);
  if (h > -hp) {                                     // the hill it stands on
    vec3 g = mix(uH3 + .055 * smoothstep(.03, 0., h) * mix(.5, 1., toSun), uFoot, smoothstep(.0, max(1. - uLand, .05) * k, h));
    g += (hash(floor(f / max(uPx, 1.))) - .5) * .012;
    if (uBar > 0.) {
      vec4 w = uUn * vec4(gl_FragCoord.x / uRes.x * 2. - 1., gl_FragCoord.y / uRes.y * 2. - 1., 1., 1.); vec3 rd = normalize(w.xyz / w.w - uEye);
      if (rd.y < -.002) {
        vec3 p = uEye + rd * ((uFloor - uEye.y) / rd.y);
        if (abs(p.x) < 26. && p.z > -26.) {
          float s = shade(p, uLift) * uBar;
          vec3 l = lin(g) * (1. - .72 * s) + uBar * spill((uTurn * vec4(p, 1.)).xyz, normalize(mat3(uTurn) * vec3(0., 1., 0.))) * mix(vec3(.5), lin(g) * 6., .6) * mix(1.5, .35, uDay);
          g = pow(max(l, 0.), vec3(1. / 2.2));
        }
      }
    }
    c = mix(c, g, smoothstep(-hp, hp, h));
  }
  // what's falling
  if (uRain > 0.) for (float i = 0.; i < 3.; i++) {
    float z = 1. + i * .55; vec2 g = vec2(q.x * 46. * z + q.y * 6. * z, q.y * 5.5 * z - uT * (9. + i * 1.5)); g.y += hash(vec2(floor(g.x), i)) * 17.;
    vec2 id = floor(g), u = fract(g);
    float on = step(hash(id + i * 31.), .34 * uRain);
    c = mix(c, vec3(.84, .92, 1.), on * .34 / z * smoothstep(.10, .02, abs(u.x - .5)) * smoothstep(0., .15, u.y) * smoothstep(.62, .3, u.y));
  }
  if (uSnow > 0.) for (float i = 0.; i < 3.; i++) {
    float z = 1. + i * .6; vec2 g = q * 11. * z - vec2(sin(uT * .5 + i) * .3 + uDrift.x * .4, uT * (.55 + .12 * i)); vec2 id = floor(g);
    float h1 = hash(id + i * 17.); vec2 at = vec2(.2 + .6 * hash(id + 5.), .2 + .6 * hash(id + 9.)) + .12 * vec2(sin(uT + h1 * 9.), 0.);
    c = mix(c, vec3(1.), step(h1, .55 * uSnow) * .85 * smoothstep(.075, .03, length(fract(g) - at)));
  }
  o = vec4(c + (hash(gl_FragCoord.xy + fract(uT) * 61.) - .5) / 255., 1.);
}`;

  // -- a desk in a dark room: the wall and the wood take the colour of the screen --------------
  const DESK = LIGHT + `
out vec4 o;
uniform vec2 uRes; uniform float uT, uLift, uBar, uGloss, uPic; uniform vec3 uLamp, uWall, uWood; uniform mat4 uUn;
void main(){
  vec4 w = uUn * vec4(gl_FragCoord.xy / uRes * 2. - 1., 1., 1.); vec3 rd = normalize(w.xyz / w.w - uEye), c;
  float t = rd.y < 0. ? (uFloor - uEye.y) / rd.y : 1e5, zw = (-13. - uEye.z) / rd.z;
  float wall = zw > 0. && zw < t ? 1. : 0.;
  if (wall > 0. || rd.y >= 0.) {
    vec3 p = uEye + rd * zw; vec2 d = (p.xy - vec2(0., .6)) / vec2(1.7, 1.);
    c = lin(uWall) * (.55 + .45 * exp(-dot(d, d) * .004));
    c += uLamp * (exp(-length(d) * .23) * .42 + exp(-dot(d, d) * .06) * .16);
    c *= mix(.62, 1., smoothstep(uFloor - .2, uFloor + 3.4, p.y));
  } else {
    vec3 p = uEye + rd * t; vec3 bp = (uTurn * vec4(p, 1.)).xyz, n = vec3(0., 1., 0.);
    float grain = hash(floor(vec2(p.x * 3., p.z * 60.))) * .5 + hash(floor(vec2(p.x * 9., p.z * 140.))) * .5;
    float dist = length(p.xz - vec2(0., 1.)), s = shade(p, uLift) * uBar;
    vec3 wood = lin(uWood) * (.93 + .14 * grain);
    c = wood * ((uSkyB * .8 + uLamp * .55 * exp(-dist * .10)) * (1. - .9 * s) + spill(bp, normalize(mat3(uTurn) * n)) * 3.2 * uBar);
    // what the varnish mirrors
    vec3 r = reflect(rd, n), br = mat3(uTurn) * r; float f = .055 + .75 * pow(1. - max(-rd.y, 0.), 5.);
    vec3 ref = around(r, .3) * .5 + uLamp * .35 * exp(-dist * .06);
    if (br.z < 0. && uBar > 0.) {
      float k = -bp.z / br.z; vec2 h = bp.xy + br.xy * k;
      if (bp.z > 0.) {
        float sf = .03 + k * .075; vec2 uv = screenUv(h);
        float body = smoothstep(sf, -sf, rbox(h, vec2(4.925, 1.74), .36)), pic = smoothstep(sf, -sf, rbox(h - vec2(SIDE, 0.), LIT * .5, .02)), pane = smoothstep(sf, -sf, rbox(h, vec2(4.63, 1.45), .07));
        vec3 b = mix(uPic * vec3(.05, .16, .62) * (uSkyB * 3. + uLamp * .4 + .05), vec3(.002), pane);
        vec3 m = vec3(0.); float lod = clamp(log2(1. + k * 7.), 0., 5.5);
        for (int i = 0; i < 5; i++) m += screenAt(clamp(uv + vec2(float(i - 2) * .004 * k, float(i - 2) * .008 * k), 0., 1.), lod);
        b += m / 5. * pic * 1.15;
        ref = mix(ref, b, body * uBar);
      }
    }
    c = c + ref * f * uGloss * (1. - .5 * s);
    c = mix(c, lin(uWall) * .55 + uLamp * .2 * exp(-abs(p.x) * .10), smoothstep(9., 40., -p.z + 6.) * .8);
  }
  vec2 v = gl_FragCoord.xy / uRes - .5; c *= 1. - dot(v, v) * .55;
  o = vec4(back(c) + (hash(gl_FragCoord.xy + fract(uT) * 61.) - .5) / 255., 1.);
}`;

  const PLAIN = `#version 300 es
precision highp float; out vec4 o; uniform vec3 uA, uB; uniform vec2 uRes, uAt; uniform float uT;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){ vec2 q = (gl_FragCoord.xy - vec2(uAt.x, uRes.y - uAt.y)) / uRes.y; o = vec4(mix(uB, uA, exp(-dot(q, q) * 2.2)) + (hash(gl_FragCoord.xy) - .5) / 255., 1.); }`;

  class Stage {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!options.keep });
      if (!this.gl) throw new Error('no WebGL2');
      canvas.addEventListener('webglcontextlost', e => (e.preventDefault(), (this.lost = true)));
      canvas.addEventListener('webglcontextrestored', () => (this.setup(), (this.lost = false)));
      this.setup();
    }
    setup() {
      const g = this.gl;
      this.programs = { part: this.program(VS, FS), world: this.program(QUAD, WORLD), desk: this.program(QUAD, DESK), plain: this.program(QUAD, PLAIN) };
      this.quad = g.createBuffer(), g.bindBuffer(g.ARRAY_BUFFER, this.quad), g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      this.part = {};
      for (const [name, s] of Object.entries(parts())) {
        const vao = g.createVertexArray(); g.bindVertexArray(vao);
        g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()), g.bufferData(g.ARRAY_BUFFER, new Float32Array(s.v), g.STATIC_DRAW);
        g.enableVertexAttribArray(0), g.vertexAttribPointer(0, 3, g.FLOAT, false, 24, 0), g.enableVertexAttribArray(1), g.vertexAttribPointer(1, 3, g.FLOAT, false, 24, 12);
        g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()), g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(s.i), g.STATIC_DRAW);
        this.part[name] = { vao, n: s.i.length };
      }
      g.bindVertexArray(null);
      this.tex = g.createTexture(), this.tw = 0;
      g.bindTexture(g.TEXTURE_2D, this.tex), g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([4, 5, 8, 255]));
      const an = g.getExtension('EXT_texture_filter_anisotropic');
      if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE), g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR), g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    }
    program(vs, fs) {
      const g = this.gl, p = g.createProgram(), made = [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].map(([t, src]) => { const s = g.createShader(t); g.shaderSource(s, src), g.compileShader(s), g.attachShader(p, s); return s; });
      g.bindAttribLocation(p, 0, 'aP'), g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(made.map(s => g.getShaderInfoLog(s)).join('\n') || g.getProgramInfoLog(p) || 'the drawing program would not start');
      const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = [g.getUniformLocation(p, a.name), a.type]; }
      return { p, u };
    }
    use(pr, values) {
      const g = this.gl;
      g.useProgram(pr.p);
      for (const [k, v] of Object.entries(values)) {
        const u = pr.u[k];
        if (!u) continue;
        const [at, t] = u;
        t === g.FLOAT ? g.uniform1f(at, v) : t === g.FLOAT_VEC2 ? g.uniform2fv(at, v) : t === g.FLOAT_VEC3 ? g.uniform3fv(at, v) : t === g.FLOAT_MAT4 ? g.uniformMatrix4fv(at, false, v) : g.uniform1i(at, v);
      }
    }
    size(w, h, dpr = 1) {                      // in CSS pixels
      this.w = w, this.h = h, this.dpr = dpr;
      const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      if (this.canvas.width !== W || this.canvas.height !== H) this.canvas.width = W, this.canvas.height = H;
    }
    screen(px, w, h) {                         // the bar's picture, red green blue alpha
      const g = this.gl;
      g.activeTexture(g.TEXTURE0), g.bindTexture(g.TEXTURE_2D, this.tex);
      if (this.tw === w) g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
      else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, px), (this.tw = w);
      g.generateMipmap(g.TEXTURE_2D);
    }

    // at: where the middle of the bar goes and how wide it is there {x, y, w}; yaw, pitch, roll and
    // tilt of the camera in degrees; lift: off the floor; far: how far away you stand
    camera({ at, yaw = 0, pitch = 0, roll = 0, lift = 0, slide = 0, depth = 0, high = 7, side = 0, far = 36, floor = true }) {
      const k = this.canvas.width / this.w, D = Math.PI / 180, f = at.w * k * far / (HW * 2), e = high * D, a = side * D;
      const eye = [far * Math.sin(a) * Math.cos(e), far * Math.sin(e), far * Math.cos(a) * Math.cos(e)];
      const cam = mul(lens(f, at.x * k, at.y * k, this.canvas.width, this.canvas.height), look(eye, [0, 0, 0]));
      const mid = .86, model = mul(move(slide, lift, depth), mul(rotY(yaw * D), mul(rotX(pitch * D), mul(rotZ(roll * D), move(0, 0, mid)))));
      const turn = mul(move(0, 0, -mid), mul(rotZ(-roll * D), mul(rotX(-pitch * D), mul(rotY(-yaw * D), move(-slide, -lift, -depth)))));
      this.view = { cam, model, eye, turn, un: inverse(cam), floor: floor ? -HH : -99, lift: Math.max(0, lift) };
      return this.view;
    }
    project(p, z = 0) {                        // a place on the bar -> CSS pixels
      const w = apply(this.view.model, [p[0], p[1], p[2] + z]), c = apply(this.view.cam, w);
      return [(c[0] + 1) / 2 * this.w, (1 - c[1]) / 2 * this.h];
    }
    hit(x, y) {                                // CSS pixels -> the bar's own 640 x 172, or null beside it
      const { un, turn, eye } = this.view, far = apply(un, [x / this.w * 2 - 1, 1 - y / this.h * 2, 1]);
      const a = apply(turn, eye), b = apply(turn, far), t = a[2] / (a[2] - b[2]);
      if (!(t > 0)) return null;
      const px = ((a[0] + (b[0] - a[0]) * t - .1) / 8.4 + .5) * 640, py = (.5 - (a[1] + (b[1] - a[1]) * t) / 2.258) * 172;
      return { x: px, y: py, on: px > -20 && px < 660 && py > -16 && py < 188 };
    }

    render(s) {
      if (this.lost) return;
      const g = this.gl, W = this.canvas.width, H = this.canvas.height, k = W / this.w, V = this.camera(s.pose), bar = s.bar ?? 1;
      const p = s.sky || sky(720), scene = s.scene || 'world', world = scene === 'world', desk = scene === 'desk';
      const low = .07 + .2 * p.gold, az = (p.sun - .5) * 2.3, el = Math.max(.25, Math.sin(p.sun * Math.PI) * 1.1);
      const sunD = world ? norm([Math.sin(az) * Math.cos(el), Math.sin(el), .55 + .3 * Math.cos(az)]) : [-.4, .8, .45];
      const lamp = lin(s.lamp || [.1, .1, .14]).map(v => v * (s.lampK ?? 1));
      const light = {
        uScreen: 0, uEye: V.eye, uTurn: V.turn, uFloor: V.floor, uGlow: s.glow ?? 1,
        uSkyT: world ? lin(p.top).map(v => v * 1.15 + .012) : desk ? [.012, .014, .02] : [.42, .46, .52], uSkyB: world ? lin(p.bot).map(v => v * .95 + .012) : desk ? lamp.map(v => v * .22 + .012) : [.5, .54, .6],
        uGnd: world ? lin(p.hills[3]).map(v => v * .7 + .004) : desk ? lamp.map(v => v * .1 + .004) : [.2, .22, .26],
        uSunD: sunD, uSunC: world ? mix(lin([.62, .72, 1]).map(v => v * .10), mix([1.15, 1.08, .98], [1.25, .68, .36], p.gold), p.day).map(v => v * (1 - p.grey * .27)) : [0, 0, 0],
        uStudio: s.studio ?? (world ? .10 + .16 * p.day : desk ? .13 : .62), ...s.light,
      };
      g.viewport(0, 0, W, H), g.disable(g.DEPTH_TEST), g.disable(g.BLEND), g.disable(g.CULL_FACE);
      g.activeTexture(g.TEXTURE0), g.bindTexture(g.TEXTURE_2D, this.tex);
      const pr = this.programs[world ? 'world' : desk ? 'desk' : 'plain'];
      const d = s.drift || [0, 0], land = (s.land ?? s.pose.at.y + s.pose.at.w * .19) / this.h;
      const arc = s.arc || { x0: -.42, x1: .42, y0: land - .14, y1: .16 }, asp = this.w / this.h;
      if (s.only !== 'bar') this.use(pr, world ? {
        ...light, uRes: [W, H], uPx: k, uT: s.time || 0, uLand: land, uDay: p.day, uGold: p.gold, uGrey: p.grey, uRain: s.rain || 0, uSnow: s.snow || 0, uPlane: s.plane || 0, uHill: s.hill || 1, uFly: s.fly || [.32, .16], uCloud: s.clouds || [.08, .34 * land / .8], uTrees: s.trees ?? .62,
        uTop: p.top, uBot: p.bot, uH0: p.hills[0], uH1: p.hills[1], uH2: p.hills[2], uH3: p.hills[3], uFoot: s.foot || p.foot, uDrift: d, uLift: V.lift, uBar: bar, uUn: V.un,
        uSunP: [lerp(arc.x0, arc.x1, p.sun) * asp, lerp(arc.y0, arc.y1, Math.sin(p.sun * Math.PI))], uSunDisc: s.disc ?? 1,
      } : desk ? {
        ...light, uRes: [W, H], uT: s.time || 0, uLift: V.lift, uBar: bar, uUn: V.un, uLamp: lamp, uWall: s.wall || rgb(0x10131f), uWood: s.wood || rgb(0x2a2f3f), uGloss: s.gloss ?? 1, uPic: 1,
      } : { uA: s.a || [.1, .12, .18], uB: s.b || [.05, .06, .1], uRes: [W, H], uAt: [s.pose.at.x * k, s.pose.at.y * k], uT: 0 });
      if (s.only !== 'bar') g.bindVertexArray(null), g.bindBuffer(g.ARRAY_BUFFER, this.quad), g.enableVertexAttribArray(0), g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0), g.drawArrays(g.TRIANGLES, 0, 3);
      if (!bar || s.only === 'scene') return;      // the film puts words between the two

      // the bar itself; ex takes it apart, front to back
      const ex = s.explode || 0, gap = z => [0, 0, z * ex], blue = lin(rgb(s.colour ?? 0x4a8cf6));
      const draw = (name, kind, base, rough, shift = [0, 0, 0], more = {}) => {
        this.use(this.programs.part, { uKind: kind, uBase: base, uRough: rough, uShift: shift, uClear: 0, uAlone: ex > .02 ? 1 : 0, ...more });
        const q = this.part[name]; g.bindVertexArray(q.vao), g.drawElements(g.TRIANGLES, q.n, g.UNSIGNED_SHORT, 0);
      };
      this.use(this.programs.part, { ...light, uCam: V.cam, uM: V.model });
      g.clear(g.DEPTH_BUFFER_BIT), g.enable(g.DEPTH_TEST), g.depthFunc(g.LEQUAL);
      draw('front', 0, blue, .52, gap(1.2)), draw('back', 0, blue.map(v => v * .94), .56, gap(-4.4));
      const add = (z, d) => [0, 0, d + z * ex];
      if (ex > .02) {
        draw('lcd', 2, [.1, .1, .1], .4, add(3.1, -.1)), draw('pcb', 3, lin(rgb(0x17213d)), .5, add(-.7, -.62));
        draw('chips', 3, lin(rgb(0x14161c)), .35, add(-.7, -.62)), draw('gold', 4, lin(rgb(0xc9ced8)), .28, add(-.7, -.62)), draw('cell', 3, lin(rgb(0x2fb58c)), .34, add(-2.5, -2.05));
      }
      if (ex > .02) g.enable(g.BLEND), g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      const dim = s.mirror ?? 1, less = k => light[k].map(v => v * dim);
      draw('glass', 1, [0, 0, 0], .02, gap(4.9), { uClear: clamp((ex - .02) * 9), uSkyT: less('uSkyT'), uSkyB: less('uSkyB'), uGnd: less('uGnd'), uStudio: light.uStudio * dim });
      g.disable(g.BLEND), g.disable(g.DEPTH_TEST), g.bindVertexArray(null);
    }
  }
  function inverse(m) {
    const b = new Float32Array(16), a = m;
    const s0 = a[0] * a[5] - a[1] * a[4], s1 = a[0] * a[6] - a[2] * a[4], s2 = a[0] * a[7] - a[3] * a[4], s3 = a[1] * a[6] - a[2] * a[5], s4 = a[1] * a[7] - a[3] * a[5], s5 = a[2] * a[7] - a[3] * a[6];
    const c0 = a[8] * a[13] - a[9] * a[12], c1 = a[8] * a[14] - a[10] * a[12], c2 = a[8] * a[15] - a[11] * a[12], c3 = a[9] * a[14] - a[10] * a[13], c4 = a[9] * a[15] - a[11] * a[13], c5 = a[10] * a[15] - a[11] * a[14];
    const d = 1 / (s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0);
    b[0] = (a[5] * c5 - a[6] * c4 + a[7] * c3) * d, b[1] = (a[2] * c4 - a[1] * c5 - a[3] * c3) * d, b[2] = (a[13] * s5 - a[14] * s4 + a[15] * s3) * d, b[3] = (a[10] * s4 - a[9] * s5 - a[11] * s3) * d;
    b[4] = (a[6] * c2 - a[4] * c5 - a[7] * c1) * d, b[5] = (a[0] * c5 - a[2] * c2 + a[3] * c1) * d, b[6] = (a[14] * s2 - a[12] * s5 - a[15] * s1) * d, b[7] = (a[8] * s5 - a[10] * s2 + a[11] * s1) * d;
    b[8] = (a[4] * c4 - a[5] * c2 + a[7] * c0) * d, b[9] = (a[1] * c2 - a[0] * c4 - a[3] * c0) * d, b[10] = (a[12] * s4 - a[13] * s2 + a[15] * s0) * d, b[11] = (a[9] * s2 - a[8] * s4 - a[11] * s0) * d;
    b[12] = (a[5] * c1 - a[4] * c3 - a[6] * c0) * d, b[13] = (a[0] * c3 - a[1] * c1 + a[2] * c0) * d, b[14] = (a[13] * s1 - a[12] * s3 - a[14] * s0) * d, b[15] = (a[8] * s3 - a[9] * s1 + a[10] * s0) * d;
    return b;
  }
  Object.assign(Stage, { sky, rgb, mix, lin, clamp, lerp, css: c => `rgb(${c.map(v => Math.round(clamp(v) * 255)).join(' ')})` });
  return Stage;
})();
