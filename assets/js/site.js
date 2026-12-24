// Everything that lives on the page. The bar's screens come from its own program (twin.js,
// sim.wasm), the 3D pictures from stage.js; this file puts them to work section by section.
(async () => {
  'use strict';
  const { load, Twin, PETS, ACT } = window.DESKBAR, Stage = window.Stage, { clamp, lerp } = Stage;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), finger = matchMedia('(pointer: coarse)'), narrow = matchMedia('(max-width: 900px)'), flat = matchMedia('(max-height: 520px) and (min-width: 560px)');
  const wait = ms => new Promise(ok => setTimeout(ok, ms)), ease = t => 1 - Math.pow(1 - clamp(t), 3), glide = t => ((t = clamp(t)), t * t * (3 - 2 * t));
  const near = (v, to, dt, k) => v + (to - v) * (1 - Math.exp(-dt * k));
  function el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k in e && typeof v !== 'string' ? (e[k] = v) : e.setAttribute(k, v);
    e.append(...kids.filter(k => k != null));
    return e;
  }
  const svg = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'), s.setAttribute('aria-hidden', 'true'), p.setAttribute('d', d), s.append(p); return s; };

  // -- the page itself: words that rise, the strip at the top ------------------------------
  const reveal = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'), reveal.unobserve(e.target); }), { rootMargin: '0px 0px -12% 0px' });
  $$('main h2:not(.vh), .end h2').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.replaceChildren(...words.flatMap((w, i) => { const s = el('span', {}, w), o = el('span', { class: 'w' }, s); s.style.setProperty('--i', i); return i ? [' ', o] : [o]; }));
    h.classList.add('come');
  });
  $$('.build .lead, .how li, .qa').forEach(e => e.classList.add('come'));
  $$('.panel').forEach(p => $$('.words > :not(h2), .thing', p).forEach((e, i) => (e.classList.add('come'), e.style.setProperty('--late', 90 + i * 70))));
  $$('.come').forEach(e => reveal.observe(e));

  const nav = $('#nav'), burger = $('.burger'), links = $$('#menu a[href^="#"]');
  let was = scrollY;
  function strip() {
    const y = scrollY;
    const r = $('.tabs').getBoundingClientRect(), tabs = r.top < 84 && r.bottom > 0;   // the strip never lies on the tabs
    nav.classList.toggle('small', y > innerHeight * 0.5), nav.classList.toggle('off', tabs);
    if (Math.abs(y - was) > 6) nav.classList.toggle('away', y > was && y > innerHeight * 0.5 && !nav.classList.contains('open')), (was = y);
  }
  addEventListener('scroll', strip, { passive: true }), strip();
  const open = on => { nav.classList.toggle('open', on), burger.setAttribute('aria-expanded', on), (document.documentElement.style.overflow = on ? 'hidden' : ''); };
  burger.onclick = () => open(!nav.classList.contains('open'));
  $('#menu').addEventListener('click', e => e.target.closest('a') && open(false));
  addEventListener('keydown', e => e.key === 'Escape' && open(false));
  let here = null;
  const mark = () => { const at = here === 'more' ? '#' + panel.id : '#' + here; links.forEach(a => (a.hash === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); };
  const spy = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) (here = e.target.id), mark(); }), { rootMargin: '-45% 0px -50% 0px' });
  function arrows(group) {                   // radio buttons listen to the arrow keys
    group.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], all = $$('[role=radio]', group), i = all.indexOf(document.activeElement);
      if (d && i >= 0) e.preventDefault(), all[(i + d + all.length) % all.length].focus(), document.activeElement.click();
    });
  }
  const choose = (group, b) => $$('[role=radio]', group).forEach(x => (x.setAttribute('aria-checked', x === b), (x.tabIndex = x === b ? 0 : -1)));
  $$('[role=radiogroup]').forEach(arrows);

  // -- six panels in one place: the tabs bring one to the front --------------------------------
  const TABS = $$('[role=tab]'), PANELS = TABS.map(b => $('#' + b.getAttribute('aria-controls'))), more = $('.more'), rail = $('.tabs-at'), left = [];
  let panel = PANELS[0], tidy = 0;
  function pill() {                          // the dark spot behind the chosen tab
    const b = TABS[PANELS.indexOf(panel)], box = b.parentNode;
    box.style.setProperty('--x', b.offsetLeft + 'px'), box.style.setProperty('--w', b.offsetWidth + 'px');
    rail.scrollTo({ left: b.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  function turn(i) {
    const next = PANELS[(i + PANELS.length) % PANELS.length], was = panel;
    if (next === was) return;
    const back = PANELS.indexOf(next) < PANELS.indexOf(was);
    panel = next, clearTimeout(tidy), PANELS.forEach(p => p.classList.remove('going', 'enter', 'back'));
    TABS.forEach((b, n) => (b.setAttribute('aria-selected', PANELS[n] === next), (b.tabIndex = PANELS[n] === next ? 0 : -1)));
    was.classList.remove('on'), was.classList.add('going'), next.classList.add('on', 'enter'), next.classList.toggle('back', back), more.classList.toggle('dark', next.classList.contains('dark'));
    const come = $$('.come', next);          // its words come in again
    come.forEach(e => e.classList.remove('in')), void next.offsetWidth, come.forEach(e => e.classList.add('in'));
    tidy = setTimeout(() => (was.classList.remove('going'), next.classList.remove('enter')), 900);
    pill(), mark(), left.forEach(f => f(was));
  }
  TABS.forEach((b, i) => (b.onclick = () => { turn(i); try { history.replaceState(null, '', '#' + panel.id); } catch { /* opened from the disk */ } }));
  $('.tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) e.preventDefault(), turn(PANELS.indexOf(panel) + d), TABS[PANELS.indexOf(panel)].focus({ preventScroll: true }); };
  const toPanel = hash => { const i = PANELS.findIndex(p => '#' + p.id === hash); if (i >= 0) turn(i); };
  addEventListener('hashchange', () => toPanel(location.hash)), document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (a) toPanel(a.hash); });
  new ResizeObserver(pill).observe(more), toPanel(location.hash), $$('main > section[id]').forEach(s => spy.observe(s));
  let swipe = null;                          // on a phone a swipe turns the panels too
  $('.panels').addEventListener('touchstart', e => { swipe = e.touches.length === 1 && !e.target.closest('.bar, .slot, input, iframe') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  $('.panels').addEventListener('touchend', e => { if (!swipe) return; const q = e.changedTouches[0], x = q.clientX - swipe[0], y = q.clientY - swipe[1]; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) { const i = PANELS.indexOf(panel) - Math.sign(x); if (PANELS[i]) turn(i); } }, { passive: true });

  // -- the film ------------------------------------------------------------------------------
  const movie = $('#movie'), screen = movie.closest('.screen'), sound = $('#movie-sound'), line = $('.film-line i');
  let stopped = calm.matches || navigator.connection?.saveData, watched = false;
  const show = () => { screen.classList.toggle('playing', !movie.paused), $('#movie-play').setAttribute('aria-label', movie.paused ? 'Play the film' : 'Pause the film'), sound.setAttribute('aria-pressed', !movie.muted), (sound.textContent = movie.muted ? 'Sound on' : 'Sound off'); };
  const play = () => movie.play().catch(e => { if (e.name === 'NotAllowedError') return (movie.muted = true), movie.play().catch(() => {}); });   // not with sound? then without
  ['play', 'pause', 'volumechange'].forEach(e => movie.addEventListener(e, show));
  $('#movie-play').onclick = () => (movie.paused ? ((stopped = false), play()) : ((stopped = true), movie.pause()));
  movie.onclick = $('#movie-play').onclick;
  sound.onclick = () => { if (movie.muted) (movie.currentTime = 0), (movie.muted = false), (stopped = false), play(); else movie.muted = true; };
  $('#movie-full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : screen.requestFullscreen ? screen.requestFullscreen() : movie.webkitEnterFullscreen?.());
  $('[data-play-film]').onclick = () => { (movie.muted = false), (movie.currentTime = 0), (stopped = false), play(); };
  new IntersectionObserver(([e]) => {         // plays while you look at it
    if (e.intersectionRatio > 0.4) { watched = true; if (!stopped && movie.paused) play(); }
    else if (watched && e.intersectionRatio < 0.1) (watched = false), movie.pause();
  }, { threshold: [0, 0.1, 0.4, 0.6] }).observe(screen);
  show();

  // -- pictures: the wall and the large view ---------------------------------------------------
  const SHOTS = window.SHOTS || [], rows = $('.rows'), big = $('.big');
  let shown = 0;
  function large(i) {
    shown = (i + SHOTS.length) % SHOTS.length;
    const s = SHOTS[shown], img = $('img', big);
    img.src = `assets/shots/${s.file}`, img.alt = `${s.name}: ${s.text}`, ($('figcaption b', big).textContent = s.name), ($('figcaption span', big).textContent = s.text);
    if (!big.open) big.showModal();
  }
  $$('[data-go]', big).forEach(b => (b.onclick = () => (+b.dataset.go ? large(shown + +b.dataset.go) : big.close())));
  big.onclick = e => e.target === big && big.close();
  big.onkeydown = e => { if (e.key === 'ArrowRight') large(shown + 1); if (e.key === 'ArrowLeft') large(shown - 1); };
  const ROWS = 2, order = SHOTS.map((s, i) => i);
  $('#see-all').onclick = () => large(0);
  for (let r = 0; r < ROWS; r++) {
    const row = el('div', { class: 'row' });
    order.filter(i => i % ROWS === r).forEach(i => {
      const b = el('button', { type: 'button', class: 'shot', 'aria-label': `${SHOTS[i].name}. ${SHOTS[i].text}` }, el('img', { src: `assets/shots/${SHOTS[i].file}`, alt: '', width: '1280', height: '344', loading: 'lazy', decoding: 'async' }), el('span', {}, SHOTS[i].name));
      b.onclick = () => large(i), row.append(b);
    });
    rows.append(row);
  }
  let trail = 0, rest = false;               // the rows wander to and fro, and wait while you look
  rows.onpointerenter = () => (rest = true), rows.onpointerleave = () => (rest = false), rows.addEventListener('focusin', () => (rest = true)), rows.addEventListener('focusout', () => (rest = false));
  function wall(dt = 0) {
    if (!rest) trail += dt;
    [...rows.children].forEach((row, i) => { const room = Math.max(0, row.scrollWidth - innerWidth), k = 0.5 - 0.5 * Math.cos((trail * 30 / Math.max(600, room) + (i % 2 ? 0.62 : 0.08)) * Math.PI); row.style.transform = `translateX(${-room * k}px)`; });
  }

  // -- copy the commands -------------------------------------------------------------------------
  $$('.copy').forEach(b => (b.onclick = async () => {
    const code = $('code', b.parentNode).textContent;
    try { await navigator.clipboard.writeText(code), (b.textContent = 'Copied'); } catch { getSelection().selectAllChildren($('code', b.parentNode)), (b.textContent = 'Selected'); }
    setTimeout(() => (b.textContent = 'Copy'), 1800);
  }));

  // == the bar's own program ===========================================================================
  // Opened straight from the disk a page may not fetch files: then they come as a script.
  const local = location.protocol === 'file:';
  if (local) $$('a[href="demo/"]').forEach(a => (a.href = 'demo/index.html'));
  let files = { wasm: 'assets/sim.wasm', medium: 'assets/medium.ttf', bold: 'assets/bold.ttf' };
  if (local) {
    await new Promise((ok, no) => document.head.append(el('script', { src: 'assets/js/local.js', onload: ok, onerror: no })));
    files = Object.fromEntries(Object.entries(window.DESKBAR_FILES).map(([k, v]) => [k, Uint8Array.from(atob(v), c => c.charCodeAt(0))]));
  }
  const crisp = !local && !finger.matches && devicePixelRatio * innerWidth > 2200;   // large sharp windows get the picture three times as fine
  const [kit, fine] = await Promise.all([load(files), crisp ? load({ ...files, wasm: 'assets/sim3.wasm' }) : null]).catch(e => (console.error(e), []));
  if (!kit) return void document.documentElement.classList.replace('js', 'no-js');      // it couldn't be fetched: the page with pictures instead

  // Who lives here, kept for the next visit
  let who = { pet: 0, coat: 0, scene: 0 };
  try { who = { ...who, ...JSON.parse(localStorage.getItem('deskbar-site')) }; } catch { /* first visit, or a private window */ }
  const homes = new Set();                   // the bars that follow the choice
  const move = () => { homes.forEach(t => t.set(who)); try { localStorage.setItem('deskbar-site', JSON.stringify(who)); } catch { /* then not */ } };
  let studio;                                // draws single pets
  const pets = () => (studio ||= new Twin(kit, { seed: 3 }).demo());

  const DAY0 = Date.UTC(2026, 4, 14) / 1000; // the made-up day everything after the first picture happens on
  const sway = (s, i) => 0.16 + 0.62 * Math.pow(Math.abs(Math.sin(s * (1.7 + i * 0.23) + i * 1.9) * Math.sin(s * 3.35 + i * 0.5)), 1.4) * (1.15 - i * 0.045);
  const beat = (t, s) => { const b = new Float32Array(t.c.memory.buffer, t.c.band(), 14); for (let i = 0; i < 14; i++) b[i] = sway(s, i); t.c.mic(1); };

  const bars = {};                           // for the tests
  class Bar {                                // the front of the bar with a live screen
    constructor(host, shot, more = {}) {
      this.canvas = el('canvas', { hidden: true }), this.el = el('div', { class: 'bar' }, el('div', { class: 'pane' }, shot && el('img', { src: `assets/shots/${shot}.webp`, alt: '', width: '1280', height: '344' }), this.canvas));
      host.append(this.el), (this.twin = new Twin(kit, { seed: more.seed ?? 7, ...more })), (this.canvas.width = this.twin.w), (this.canvas.height = this.twin.h), (this.ctx = this.canvas.getContext('2d', { alpha: false }));
      this.late = 0, this.utc = DAY0 + 37440, this.twin.demo(this.utc, 0), (bars[host.id] = this);
    }
    step(dt, utc = (this.utc += dt)) {       // thirty pictures a second are plenty
      this.late += dt;
      if (this.late < 1 / 31) return false;
      this.twin.step(this.late, utc).draw(this.ctx), (this.late = 0), (this.canvas.hidden = false);
      return true;
    }
    place(e) { const r = this.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 640, y: (e.clientY - r.top) / r.height * 172 }; }
    touchable() {
      const c = this.canvas, t = this.twin;
      c.style.cursor = 'pointer';
      c.onpointerdown = e => { c.setPointerCapture(e.pointerId), t.finger(this.place(e)), this.used?.(); };
      c.onpointermove = e => t.held && t.finger(this.place(e));
      (c.onpointerup = () => t.finger(null)), (c.onpointercancel = () => t.cancel());
      return this;
    }
  }

  // -- a pet on its own, walking along a line ----------------------------------------------------------
  class Walker {
    constructor(canvas) { (this.canvas = canvas), (canvas.width = 320), (canvas.height = 344), (this.ctx = canvas.getContext('2d')), (this.x = 0.72), (this.to = 0.72), (this.act = ACT.sit), (this.t = 0), (this.for = 4), (this.late = 1), (this.left = false); }
    want(act, secs) { (this.act = act), (this.for = secs), (this.t = 0); }
    step(dt, dark) {
      (this.t += dt), (this.for -= dt), (this.late += dt);
      const go = this.act === ACT.walk ? 0.062 : this.act === ACT.run ? 0.2 : 0;
      if (go) { this.x += Math.sign(this.to - this.x) * go * dt; if (Math.abs(this.to - this.x) < 0.006) this.for = 0; }
      if (this.for <= 0) {
        const r = Math.random();
        if (dark && r < 0.6) this.want(ACT.sleep, 14 + 10 * r);
        else if (r < 0.46) (this.to = 0.06 + 0.88 * Math.random()), (this.left = this.to < this.x), this.want(Math.abs(this.to - this.x) > 0.45 && r < 0.2 ? ACT.run : ACT.walk, 60);
        else if (r < 0.62) this.want(ACT.wash, 4.5); else if (r < 0.72) this.want(ACT.stretch, 2.2); else this.want(ACT.sit, 3 + 4 * r);
      }
      if (this.late < 1 / 26) return;
      this.late = 0, this.ctx.putImageData(pets().sprite({ pet: who.pet, coat: who.coat, act: this.act, t: this.t, size: 1, left: this.left }), 0, 0);
    }
  }

  // Further down the pet turns up again, walking on top of the questions
  function perch(on, from = 0.06, to = 0.94) {
    const host = on.closest('section'), pet = new Walker(el('canvas', { class: 'perch', 'aria-hidden': 'true' }));
    host.append(pet.canvas), (pet.x = pet.to = 0.8);
    on.addEventListener('pointerenter', () => pet.act === ACT.sleep && pet.want(ACT.stretch, 2));
    return dt => {
      const o = host.getBoundingClientRect(), r = on.getBoundingClientRect(), w = pet.canvas.clientWidth;
      pet.step(calm.matches ? 0 : dt, false);
      pet.canvas.style.transform = `translate(${r.left - o.left + r.width * lerp(from, to, pet.x) - w / 2}px, ${r.top - o.top - w * 1.075 * 158 / 172 + 1}px)`;
    };
  }

  // == the 3D stage: one canvas that goes where it's needed ================================================
  let stage = null;
  const scenes = {};                         // name: {host, twin, draw(dt, secs), pointer handlers}
  try { stage = new Stage(el('canvas')); } catch (e) { console.info('No 3D here:', e.message), document.documentElement.classList.add('flat-only'); }
  let live = null, res = 1, slow = 0, wide = 0;
  const pixels = () => (finger.matches ? 1.5e6 : 3.6e6);
  function fit(s) {
    const w = s.host.clientWidth, h = s.host.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(pixels() / (w * h))) * res;
    if (stage.w !== w || stage.h !== h || Math.abs(stage.dpr - dpr) > 0.01) stage.size(w, h, dpr);
  }
  const slotOf = s => { const o = s.host.getBoundingClientRect(), r = s.slot.getBoundingClientRect(); return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, w: r.width }; };
  function feed(t, lit = 1) {                 // the bar's picture goes onto the glass. lit: how bright, while it comes on
    let px = new Uint8Array(t.c.memory.buffer, t.c.pixels(), t.w * t.h * 4);
    if (lit < 1) { const k = Math.round(lit * 256); px = px.map(v => v * k >> 8); }
    stage.screen(px, t.w, t.h);
  }
  function keep(s, secs) {
    s.draw(0, secs);
    const c = stage.canvas, p = el('canvas', { class: 'kept', width: c.width, height: c.height });
    p.getContext('2d').drawImage(c, 0, 0), $('.kept', s.host)?.remove(), s.host.append(p);
  }
  function perform(dt, secs) {
    let best = null, most = 0.04;
    for (const s of Object.values(scenes)) {
      if (s.panel && s.panel !== panel) continue;
      const r = s.host.getBoundingClientRect(), seen = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / innerHeight;
      if (seen > most) (most = seen), (best = s);
    }
    if (!best) return;
    if (best !== live) {
      if (live?.panel?.classList.contains('going')) keep(live, secs);
      (live = best), $('.kept', live.host)?.remove(), live.host.append(stage.canvas), live.enter?.(), (stage.canvas.style.cursor = '');
    }
    fit(live), live.draw(dt, secs), live.host.classList.add('live');
    slow = near(slow, dt, 0.016, 2.4);       // too slow for this computer: fewer pixels
    if (slow > 0.027 && (wide += dt) > 1.6 && res > 0.5) (res *= 0.8), (wide = 0), (slow = 0.016);
    else if (slow < 0.02) wide = 0;
  }
  if (stage) {
    const c = stage.canvas, at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e]; };
    c.addEventListener('pointerdown', e => live?.down?.(...at(e)) && c.setPointerCapture(e.pointerId));
    c.addEventListener('pointermove', e => live?.move?.(...at(e)));
    ['pointerup', 'pointercancel'].forEach(k => c.addEventListener(k, e => live?.up?.(...at(e))));
  }
  const hill = () => clamp(stage.w / stage.h / 1.2, 0.5, 1), clouds = gap => (flat.matches ? [-0.3, 0.05] : narrow.matches ? [gap + 0.005, 0.055] : [gap + 0.09, 0.08]);   // where clouds may go, seen from the top
  const across = () => (flat.matches ? { x0: 0.03, x1: 0.46 } : { x0: -0.43, x1: 0.43 });      // from where to where the sun goes
  let mouse = [0, 0];                        // -1..1 both ways, for looking round the bar a little
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });

  // -- the show: the bar stands there with your own time on it, and a finger swipes through its pages ----------------------
  const steps = $$('.steps li'), N = steps.length, hold = $('.hold');
  const PAGE = steps.map(li => li.dataset.page), LONG = steps.map(li => +li.dataset.for);
  const stops = steps.map(li => { const b = el('button', { type: 'button' }, li.dataset.name); $('.stops').append(b); return b; });
  function showSection() {
    const hero = $('.hero'), slot = $('.hero .slot');
    if (!stage) slot.replaceChildren();
    const plain = stage ? null : new Bar(slot, null, { seed: 21 }), t = plain ? plain.touchable().twin : new Twin(fine || kit, { seed: 21 });
    const tz = -new Date().getTimezoneOffset() * 60, real = () => Date.now() / 1000, own = () => ((real() + tz) % 86400) / 60, wrap = v => ((v % 1440) + 1440) % 1440;
    const BED = 1391;                         // 23:11, when it's asleep
    let now = 0, since = 0, gone = 0, long = LONG[0], todo = [], touched = 99, going = !calm.matches, late = 1, hand = null;
    let pick = null, m = own(), from = m, to = m, part = 1;        // pick: another minute than your own; m: the minute the sky has got to
    let rain = 0, grey = 1, plane = 0, face = 0, yaw = 0, pitch = 0, size = 1, age = calm.matches ? 9 : 0, grab = false, foot = '';
    const after = (secs, f) => todo.push([secs, f]), utc = () => real() + ((pick ?? own()) - own()) * 60;
    t.demo(real(), tz).set(who), t.c.rules(0), homes.add(t), t.weather('partly', 'Partly cloudy', 14).run(0.3, utc());

    // The light goes over to another minute of the day: on: forwards, as time does
    const dark = v => Stage.sky(wrap(v)).day < 0.05;
    function light(minute, on) {
      const goal = minute ?? own();
      (pick = minute), (from = m), (to = on && goal < m && !(dark(goal) && dark(m)) ? goal + 1440 : goal), (part = 0);
    }

    const party = $('.party'), pc = party.getContext('2d'), bits = [];
    function confetti() {
      if (calm.matches) return;
      const w = (party.width = party.clientWidth), h = (party.height = party.clientHeight), C = ['#ffd23f', '#3bceac', '#ff8fb0', '#4f9dff', '#ff9f45', '#ffffff'], o = slot.getBoundingClientRect(), x0 = o.left + o.width / 2, y0 = o.top + o.height / 2 - party.getBoundingClientRect().top;
      for (let i = 0; i < 170; i++) { const a = -Math.PI * (0.12 + 0.76 * Math.random()), v = h * (0.55 + 1.05 * Math.random()); bits.push({ x: x0 + (Math.random() - 0.5) * o.width * 0.8, y: y0, vx: Math.cos(a) * v * 0.8, vy: Math.sin(a) * v, r: Math.random() * 6, s: (Math.random() - 0.5) * 12, z: 4 + Math.random() * 6, c: C[i % 6] }); }
    }
    function fly(dt) {
      if (!bits.length) return;
      pc.clearRect(0, 0, party.width, party.height);
      for (let i = bits.length; i--;) {
        const b = bits[i];
        (b.vy += party.height * 1.5 * dt), (b.vx *= 1 - 1.3 * dt), (b.vy *= 1 - 0.9 * dt), (b.x += b.vx * dt), (b.y += b.vy * dt), (b.r += b.s * dt);
        if (b.y > party.height + 20) { bits.splice(i, 1); continue; }
        pc.save(), pc.translate(b.x, b.y), pc.rotate(b.r), pc.scale(1, Math.cos(b.r * 1.7)), (pc.fillStyle = b.c), pc.fillRect(-b.z, -b.z * 0.42, b.z * 2, b.z * 0.84), pc.restore();
      }
    }

    // What a page needs before it slides in, and what happens once it's there
    const POSE = { home: [0, 1], calendar: [-10, 0.98], weather: [9, 0.98], claude: [12, 1], focus: [-7, 0.97], football: [0, 1.05], planes: [-14, 0.98], music: [11, 1], night: [-6, 1] };
    const limits = { five: 68, week: 83 };
    const READY = {
      home() { if (t.c.asleep()) t.demo(real(), tz), t.weather('partly', 'Partly cloudy', 14); },      // a new morning, a new next event
      calendar() { t.c.event(); },
      weather() { t.weather('rain', 'Rain', 11); },
      focus() { t.c.focus_stop(), t.c.focus_minutes(25); },
      football() { t.c.match(1); },
      music() { t.c.song(0), t.c.player(-1, 0); },
    };
    const THEN = {
      claude() { [['P', 0.5], ['r', 1.9], ['w', 3.2], ['b', 4.4], ['A', 5.6], ['D', 7.4]].forEach(([k, at]) => after(at, () => t.claude(k, limits))); },
      focus() { calm.matches || after(1.5, () => (face = 0.001)), after(2.4, () => t.c.focus_toggle()), after(4.3, () => t.c.focus_toggle()), after(5.6, () => t.c.focus_toggle()); },
      football() { after(1.8, () => (t.c.match(2), t.banner('goal', 'GOAL! Bayside', 'Bayside 1 - 0 Northgate'), confetti(), cat?.want(ACT.love, 3))); },
      planes() { plane = 0.001; },
      night() { t.c.sleep(1), light(own() >= 1380 || own() < 360 ? null : BED, true); },
    };
    function step(i, by) {                    // by: 'hand' (ours) or 'bar' (yours): that page is there already. 'stop': the line below. 'sun': the sun in your hand
      const page = PAGE[i], was = PAGE[now], there = by === 'hand' || by === 'bar';
      now = i, since = gone = 0, todo = [], face = 0, hand = null, long = LONG[i] * (by === 'hand' || !by ? 1 : 1.8);
      steps.forEach((li, k) => (li.classList.toggle('on', k === i), li.classList.toggle('gone', k < i))), stops.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      if (by !== 'hand') READY[page]?.();
      if (was === 'night' && page !== 'night') t.c.sleep(0), by === 'sun' || pick == null || light(null, true);
      if (!there && page !== 'night') t.show(page);
      t.banner('', '', ''), page === 'weather' || page === 'calendar' || t.weather('partly', 'Partly cloudy', 14);
      page === 'music' || (t.c.player(-2, 0), t.c.mic(0)), after(0.7, () => (page === 'claude' || t.c.claude_reset(), page === 'focus' || t.c.focus_stop()));
      THEN[page]?.();
    }
    stops[0].setAttribute('aria-current', 'true'), stops.forEach((b, i) => (b.onclick = () => (drop(), step(i, 'stop'))));
    const label = () => (hold.classList.toggle('playing', going), hold.setAttribute('aria-label', going ? 'Pause' : 'Go on'));
    hold.onclick = () => ((going = !going), (touched = 99), label()), label();

    // Our finger: it comes, swipes from right to left, and goes. In the night it only taps, that wakes the bar
    const dot = el('i', { class: 'hand', 'aria-hidden': 'true' });
    hero.append(dot);
    const spot = (x, y) => {                  // a place on the bar's screen -> on the page
      if (!plain) return stage.project([(x / 640 - 0.5) * 8.4 + 0.1, (0.5 - y / 172) * 2.258, 0]);
      const o = hero.getBoundingClientRect(), r = plain.canvas.getBoundingClientRect();
      return [r.left - o.left + r.width * x / 640, r.top - o.top + r.height * y / 172];
    };
    const drop = () => { if (hand?.on && !hand.off) t.cancel(); (hand = null), (dot.style.opacity = 0); };
    function reach() {
      const next = (now + 1) % N;
      if (PAGE[next] === 'night') return step(next);      // it falls asleep by itself
      const night = PAGE[now] === 'night';
      READY[PAGE[next]]?.(), (hand = { t: night && pick != null ? -1.9 : 0, next, tap: night });
      if (night && pick != null) light(null, true);      // first the morning comes, then someone touches the bar
    }
    function swipe(dt) {
      const h = hand, last = h.tap ? 0.16 : 0.5, p = (h.t += dt) - 0.34, k = glide(p / 0.5), x = h.tap ? 330 : lerp(500, 150, k), y = h.tap ? 92 : 100 - 10 * Math.sin(k * Math.PI);
      if (p >= 0 && !h.off) p < last ? ((h.on = true), t.finger({ x, y })) : (t.finger(null), (h.off = true));
      const [px, py] = spot(x, y), see = clamp((p + 0.34) / 0.2) * clamp((last + 0.26 - p) / 0.22);
      dot.style.opacity = see, (dot.style.transform = `translate(${px}px, ${py}px) scale(${p < 0 ? lerp(1, 1.5, clamp(-p / 0.3)) : p > last ? lerp(1, 1.4, clamp((p - last) / 0.26)) : 1})`);
      if (p > last + 0.1 && !h.told) { h.told = true; const next = h.next; if (t.page !== PAGE[next]) t.show(PAGE[next]); step(next, 'hand'), (hand = h); }
      if (p > last + 0.3) (hand = null), (dot.style.opacity = 0);
    }

    function live(dt, secs) {
      since += dt, touched += dt;
      if (hand) swipe(dt);
      if (part < 1) (part = calm.matches ? 1 : Math.min(1, part + dt / 2.4)), (m = part < 1 ? lerp(from, to, glide(part)) : pick ?? own());
      else m = pick ?? own();
      if (going && !hand && !grab && touched > 9) { gone += dt; if (gone > long) reach(); }
      if (pick != null && PAGE[now] !== 'night' && !grab && touched > 7) light(null);          // the sun was let go: back to your own time
      todo = todo.filter(([at, f]) => since < at || (f(), false));
      if (touched < 4 && since > 1 && !hand && !t.held && !t.c.busy()) { const i = PAGE.indexOf(t.c.asleep() ? 'night' : t.page); if (i !== now) step(i, 'bar'); }   // you swiped
      stops.forEach((b, k) => b.style.setProperty('--on', k < now ? 1 : k === now ? clamp(gone / long) : 0));
      if (PAGE[now] === 'music') beat(t, secs);
      fly(dt);
    }
    let cat = null;
    if (plain) return (plain.used = () => ((touched = 0), hand && ((hand = null), (dot.style.opacity = 0)))), (scenes.hero = { twin: t, at: () => PAGE[now] }), dt => (live(dt, performance.now() / 1000), plain.step(dt, utc()));

    const s = (scenes.hero = { host: $('.hero .view'), slot, twin: t, at: () => PAGE[now], minute: () => wrap(m) });
    cat = new Walker(el('canvas', { class: 'walker', 'aria-hidden': 'true' })), hero.append(cat.canvas);
    const land = () => { const a = slotOf(s); return (a.y + a.w * 0.19) / stage.h; };
    const arc = () => { const a = slotOf(s); return { ...across(), y0: land() - 0.12, y1: (a.y - a.w * 0.2) / stage.h - 0.055 }; };
    const sunAt = () => { const k = Stage.sky(wrap(m)).sun, a = arc(), asp = stage.w / stage.h; return [(lerp(a.x0, a.x1, k) * asp + 0.5 * asp) * stage.h, lerp(a.y0, a.y1, Math.sin(k * Math.PI)) * stage.h]; };
    s.enter = () => { if (age > 2) hero.classList.remove('first'); };
    s.draw = (dt, secs) => {
      age += dt, live(dt, secs);
      if ((late += dt) > 1 / 31) t.step(Math.min(late, 0.1), utc()), feed(t, calm.matches ? 1 : glide((age - 0.5) / 0.45)), (late = 0);      // the screen comes on once the picture is there
      const page = PAGE[now], [turned, big] = POSE[page], a = slotOf(s), still = calm.matches, y1 = arc().y1, sky = Stage.sky(wrap(m), { grey });
      (rain = near(rain, page === 'weather' ? 1 : 0, dt, 1.6)), (grey = near(grey, page === 'weather' ? 3 : page === 'night' ? 0 : 1, dt, 1.6));
      if (plane) (plane += dt / 9), plane > 1 && (plane = 0);
      const calmly = clamp((age - 1) / 1.5);
      (yaw = near(yaw, still ? 0 : (turned + mouse[0] * 5 + 1.4 * Math.sin(secs * 0.5)) * calmly, dt, 3.2)), (pitch = near(pitch, still ? 0 : mouse[1] * 2.2 * calmly, dt, 4)), (size = near(size, big, dt, 3));
      if (face) face += dt / 3.1;             // on its face, and up again
      const f = face && face < 1 ? glide(face / 0.26) - glide((face - 0.68) / 0.28) : 0, q = f * Math.PI / 2, half = 0.86;
      stage.render({ scene: 'world', time: secs, sky, rain, plane, land: land() * stage.h, arc: arc(), hill: hill(), clouds: clouds(y1), fly: [y1 + 0.03, y1 - 0.075], drift: [secs * 0.004 + mouse[0] * 0.05, scrollY / innerHeight * 1.2], pose: { at: { ...a, w: a.w * size }, yaw: yaw * (1 - f), pitch: f * 90 - pitch * 0.4, lift: Math.cos(q) * 1.74 + Math.sin(q) * half - 1.74, high: 7 + 5 * f } });
      const g = Stage.css(sky.foot);
      if (g !== foot) document.documentElement.style.setProperty('--foot', (foot = g));
      cat.step(dt, sky.day < 0.3);
      const edge = stage.project([lerp(-4.1, 4.2, cat.x), 1.74, -0.7]), cw = cat.canvas.clientWidth, ch = cat.canvas.clientHeight;
      cat.canvas.style.transform = `translate(${edge[0] - cw / 2}px, ${edge[1] - ch * 158 / 172}px)`, (cat.canvas.style.opacity = age > 0.5 && f === 0 ? 1 : 0), (cat.spot = [edge[0], edge[1] - ch * 0.35, cw * 0.36]);
    };
    const onCat = (x, y) => cat.spot && Math.hypot(x - cat.spot[0], y - cat.spot[1]) < cat.spot[2];
    s.down = (x, y) => {
      const h = stage.hit(x, y);
      if (onCat(x, y)) return cat.want(ACT.love, 3), false;
      if (h?.on) return drop(), (touched = 0), t.finger(h), true;
      const [sx, sy] = sunAt();
      if (Math.hypot(x - sx, y - sy) > 74) return false;
      drop(), (grab = true), (stage.canvas.style.cursor = 'grabbing'), PAGE[now] === 'home' || step(0, 'sun');
      return true;
    };
    s.move = (x, y) => {
      if (t.held && !hand) return (touched = 0), void t.finger(stage.hit(x, y) || t.down);
      if (grab) {                             // the sun in your hand: the day goes where it goes, on the bar too
        const a = arc(), asp = stage.w / stage.h, p = (clamp((x / stage.h - 0.5 * asp) / asp, a.x0, a.x1) - a.x0) / (a.x1 - a.x0);
        return (pick = wrap(!dark(m) ? lerp(376, 1244, p) : lerp(1246, 1440 + 374, p))), (part = 1), void (touched = 0);
      }
      const [sx, sy] = sunAt();
      stage.canvas.style.cursor = onCat(x, y) || stage.hit(x, y)?.on ? 'pointer' : Math.hypot(x - sx, y - sy) < 74 ? 'grab' : '';
    };
    s.up = (x, y, e) => { if (!hand) e.type === 'pointercancel' ? t.cancel() : t.finger(null); (grab = false), (stage.canvas.style.cursor = ''); };
  }

  // -- who moves in -----------------------------------------------------------------------------------------------------
  function petSection() {
    const NAMES = ['Cat', 'Dog', 'Fox', 'Rabbit'], COAT = [['Ginger', 'Grey tabby', 'Black', 'Snow', 'Siamese', 'Calico'], ['Golden', 'Chocolate', 'Patches', 'Black and tan', 'Husky', 'Spots'], ['Red', 'Arctic', 'Silver', 'Fennec'], ['Hazel', 'Snow', 'Grey', 'Tuxedo']], PLACE = ['Hills', 'City', 'Seaside', 'Mountains'];
    const meadow = $('.four'), coats = $('.coats'), places = $('.places'), last = [0, 0, 0, 0], art = pets();
    last[who.pet] = who.coat;
    const four = PETS.map((p, i) => {
      const c = el('canvas', { width: 320, height: 344, 'aria-hidden': 'true' }), b = el('button', { type: 'button', role: 'radio', 'aria-label': NAMES[i] }, c, el('span', {}, NAMES[i]));
      (b.onclick = () => { (who.pet = i), (who.coat = last[i]), four[i].want(ACT.love, 3), paint(), move(); }), meadow.append(b);
      const f = { b, ctx: c.getContext('2d'), t: i * 1.7, act: ACT.sit, left: i > 1, for: 2 + i, want(a, s) { (f.act = a), (f.for = s), (f.t = 0); } };
      return f;
    });
    const bar = new Bar($('#tilt-bar'), 'home', { seed: 33 });
    bar.twin.set(who), bar.twin.c.rules(0), homes.add(bar.twin);
    PLACE.forEach((n, i) => {
      const c = el('canvas', { width: 320, height: 132, 'aria-hidden': 'true' }), b = el('button', { type: 'button', role: 'radio' }, c, n);
      art.c.bare(1), art.set({ scene: i, dots: 0, pet: 0, coat: 0 }), art.demo(DAY0 + 43200, 0).go('home').run(0.4, DAY0 + 43200);
      c.getContext('2d').putImageData(art.half(), -240, -40), (b.onclick = () => { (who.scene = i), paint(), move(); }), places.append(b);
    });
    function paint() {
      four.forEach((f, i) => (f.b.setAttribute('aria-checked', i === who.pet), (f.b.tabIndex = i === who.pet ? 0 : -1)));
      if (+coats.dataset.pet !== who.pet) {
        coats.dataset.pet = who.pet;
        coats.replaceChildren(...COAT[who.pet].map((n, i) => {
          const c = el('canvas', { width: 320, height: 240, 'aria-hidden': 'true' }), b = el('button', { type: 'button', role: 'radio' }, c, n);
          c.getContext('2d').putImageData(art.sprite({ pet: who.pet, coat: i, act: ACT.sit, t: 1.2, size: 1.05 }), 0, -100);
          b.onclick = () => { (who.coat = last[who.pet] = i), four[who.pet].want(ACT.love, 2.5), paint(), move(); };
          return b;
        }));
      }
      choose(coats, coats.children[who.coat]), choose(places, places.children[who.scene]);
    }
    paint();

    let angle = 0, aim = 0, until = 0, phone = null, grab = null, shake = 0, thump = 0, clockT = 0;
    const spin = bar.el, saw = $('.seesaw'), mid = () => { const r = $('#tilt-bar').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const tip = e => { const [x, y] = mid(), dx = e.clientX - x, dy = e.clientY - y, side = Math.abs(dx) < 30 ? 0 : Math.sign(dx); return side ? Math.atan2(dy * side, Math.abs(dx)) * 180 / Math.PI : 0; };
    spin.onpointerdown = e => { spin.setPointerCapture(e.pointerId), (grab = { from: tip(e), was: angle, x: e.clientX, y: e.clientY, moved: false }); };
    spin.onpointermove = e => { if (!grab) return; if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 7) grab.moved = true; if (grab.moved) (aim = clamp(grab.was + tip(e) - grab.from, -24, 24)), (until = Infinity); };
    spin.onpointerup = spin.onpointercancel = e => {
      if (grab && !grab.moved) bar.twin.finger(bar.place(e)).finger(null);
      grab = null, (until = clockT + 0.7);
    };
    const DOES = { '-1': () => ((aim = -11), (until = clockT + 2.6)), 1: () => ((aim = 11), (until = clockT + 2.6)), shake: () => (bar.twin.c.shake(), (shake = 0.6)), knock() { const nap = bar.twin.c.pet_act() === ACT.sleep; if (!nap) bar.twin.pet('nap'); setTimeout(() => ((thump = 1), bar.twin.c.knock()), nap ? 0 : 1900); } };
    $$('[data-tilt]').forEach(b => { if (DOES[b.dataset.tilt]) b.onclick = DOES[b.dataset.tilt]; });
    const own = $('[data-tilt=phone]');
    if (finger.matches && 'DeviceOrientationEvent' in window) {
      own.hidden = false;
      own.onclick = async () => {
        try { if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch { return; }
        addEventListener('deviceorientation', e => { if (e.gamma != null) phone = clamp(e.gamma, -24, 24); }), (own.textContent = 'Now tilt it');
      };
    }
    let tickT = 0;
    return dt => {
      clockT += dt;
      if (phone != null) aim = phone; else if (clockT > until && !grab) aim = 0;
      angle = near(angle, aim, dt, grab ? 22 : 7), (shake = Math.max(0, shake - dt)), (thump = Math.max(0, thump - dt * 3.4));
      saw.style.transform = `rotate(${angle + (calm.matches ? 0 : Math.sin(clockT * 46) * shake * 9)}deg) translateY(${-Math.abs(Math.sin(thump * Math.PI)) * 9}px)`, saw.style.setProperty('--lean', `${-angle * 0.72}deg`);
      bar.twin.c.slope(Math.sin(angle * Math.PI / 180), Math.abs(angle) > 3 || grab ? 1 : 0), bar.step(dt);
      if ((tickT += dt) < 1 / 24) return;
      four.forEach((f, i) => {
        (f.t += tickT), (f.for -= tickT);
        if (f.for <= 0) { const r = Math.random(); f.want(r < 0.34 ? ACT.wash : r < 0.48 ? ACT.stretch : r < 0.62 ? ACT.hunt : ACT.sit, r < 0.34 ? 4 : r < 0.62 ? 2.2 : 3 + 3 * r); }
        if (calm.matches && f.drawn === who.coat) return;
        f.ctx.putImageData(art.sprite({ pet: i, coat: i === who.pet ? who.coat : last[i], act: f.act, t: f.t, size: 1, left: f.left }), 0, 0), (f.drawn = who.coat);
      });
      tickT = 0;
    };
  }

  // -- Claude's lamp -----------------------------------------------------------------------------------------------------------
  function claudeSection() {
    const root = $('.claude'), LAMP = {
      work: [[1, 0.62, 0.26], 'Amber. It says what Claude is doing and for how long. In the corner: how much is left of your five-hour limit, and of this week.'],
      ask: [[1, 0.27, 0.2], 'Red and blinking: it has a question or wants a permission. If you’re on another page, it pops up there too.'],
      done: [[0.27, 0.86, 0.52], 'Green, and how long it took.'],
      limit: [[1, 0.3, 0.26], 'Out of messages for now. The bar says when Claude is back.'],
      idle: [[0.46, 0.5, 0.86], 'Between jobs the creature looks around, naps, dances to your music and chases sparks. Touch it and it hops.'],
    };
    const slot = $('.claude .slot'), plain = stage ? null : new Bar(slot, 'working', { seed: 9 }), t = plain ? plain.touchable().twin : new Twin(fine || kit, { seed: 9 }), s = (scenes.claude = { host: $('.claude .view'), slot, panel: root }), text = $('.lamp-text'), group = $('.lamps');
    let utc = DAY0 + 52800, at = 'work', since = 0, late = 0, mine = false, lamp = LAMP.work[0].slice(), yaw = -8, tool = 0;
    t.demo(utc, 0), t.c.rules(0), t.go('claude'), t.run(0.5, utc), (s.twin = t);
    const say = (k, more) => t.claude(k, { five: 68, week: 83, project: 'website', ...more });
    function put(k) {
      (at = k), (since = 0), (tool = 0);
      const b = $(`[data-lamp=${k}]`, group), c = LAMP[k][0];
      choose(group, b), (text.textContent = LAMP[k][1]), root.style.setProperty('--lamp', Stage.css(c.map(v => 0.25 + v * 0.75)));
      if (k === 'idle') t.c.claude_reset(); else { if (k !== 'ask') t.c.claude_reset(), say('P'); if (k === 'done') t.run(133, utc, 0.5), say('D'); if (k === 'ask') say('A'); if (k === 'limit') say('F', { five: 0 }); }
    }
    $$('[data-lamp]', group).forEach(b => (b.onclick = () => { (mine = true), put(b.dataset.lamp); }));
    put('work');
    const NEXT = { work: ['ask', 7.5], ask: ['done', 5], done: ['idle', 5.5], idle: ['work', 6] };
    const go = dt => {
      (since += dt), (utc += dt);
      if (!mine && !calm.matches && NEXT[at] && since > NEXT[at][1]) put(NEXT[at][0]);
      if (at === 'work' && since > 2.2 * (tool + 1)) say('rwbs'[tool % 4]), tool++;
    };
    if (plain) return (scenes.claude = { twin: t }), dt => (go(dt), plain.step(dt, utc));
    s.draw = (dt, secs) => {
      go(dt);
      if ((late += dt) > 1 / 31) t.step(late, utc), feed(t), (late = 0);
      const blink = at === 'ask' ? 0.55 + 0.45 * Math.cos(since * 6.2) : at === 'work' ? 0.86 + 0.14 * Math.sin(since * 1.9) : at === 'limit' ? 0.45 : at === 'idle' ? 0.34 : 1;
      lamp = lamp.map((v, i) => near(v, LAMP[at][0][i] * (calm.matches ? 0.8 : blink), dt, 9)), (yaw = near(yaw, calm.matches ? -6 : -7 + mouse[0] * 9 + 2 * Math.sin(secs * 0.4), dt, 3));
      stage.render({ scene: 'desk', time: secs, lamp, studio: 0.3, pose: { at: slotOf(s), yaw, high: 8.5 } });
    };
    s.down = (x, y) => { const h = stage.hit(x, y); return h?.on ? (t.finger(h), (mine = true)) : false; };
    s.move = (x, y) => { const h = stage.hit(x, y); if (t.held) t.finger(h || t.down); stage.canvas.style.cursor = h?.on ? 'pointer' : ''; };
    s.up = (x, y, e) => (e.type === 'pointercancel' ? t.cancel() : t.finger(null));
  }

  // -- it hears the music -----------------------------------------------------------------------------------------------------------
  function musicSection() {
    const root = $('.music'), button = $('#tune'), TINT = ['#e0713f', '#2f8f9d', '#6b4fd0', '#d0527c'], LOOP = [11.428562, 11.428562, 18.461542, 16.271187], canvas = $('.bands'), ctx = canvas.getContext('2d'), level = new Float32Array(14), high = new Float32Array(14);
    let ac, hear, vol, node, tag, song = 0, on = false, loud = 0.42, played = 0;
    const tunes = [];
    const bar = new Bar($('#music-bar'), 'music', { seed: 5, onMusic(cmd, v) {
      if (cmd === 'toggle') return void toggle();
      if (cmd === 'next' || cmd === 'prev') return void skip(cmd === 'next' ? 1 : -1);
      if (cmd === 'volume') volume((loud = v));
      if (cmd === 'mute') volume(v ? 0 : loud);
      bar.twin.c.player(['toggle', 'next', 'prev', 'volume', 'mute', 'seek'].indexOf(cmd), v);
    } }).touchable(), t = bar.twin;
    t.c.rules(0), t.go('music');
    const tint = () => root.style.setProperty('--tint', TINT[song]);
    tint();
    const volume = v => { if (tag) tag.volume = Math.min(1, v * 1.6); vol?.gain.setTargetAtTime(v * 1.6, ac.currentTime, 0.02); };
    async function start() {
      if (local) {                             // opened from the disk: the tune plays, but no page may listen in there
        return stop(), (tag = new Audio(`assets/audio/tune-${song}.m4a`)), (tag.loop = true), volume(loud), tag.play().catch(() => {});
      }
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(), (hear = ac.createAnalyser()), (hear.fftSize = 2048), (hear.smoothingTimeConstant = 0.55), (vol = ac.createGain()), (vol.gain.value = loud * 1.6), vol.connect(ac.destination);
      }
      await ac.resume();
      const n = song;
      tunes[n] ||= fetch(`assets/audio/tune-${n}.m4a`).then(r => { if (!r.ok) throw new Error('no tune'); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b));
      const buffer = await tunes[n].catch(() => ((tunes[n] = null), null));
      if (n !== song || !on || !buffer) return;
      stop(), (node = ac.createBufferSource()), (node.buffer = buffer), (node.loop = true), (node.loopStart = 0.1), (node.loopEnd = 0.1 + LOOP[n]), node.connect(hear), node.connect(vol), node.start(0, 0.1);
    }
    const stop = () => { try { node?.stop(); } catch { /* it wasn't playing */ } tag?.pause(), (node = tag = null); };
    function toggle(want = !on) {
      if (want === on) return;
      (on = want), t.c.player(on ? -1 : -2, 0), button.classList.toggle('playing', on), ($('span', button).textContent = on ? 'Pause' : 'Play the tune');
      on ? start() : stop();
    }
    function skip(d) { (song = (song + d + 4) % 4), t.c.song(song), t.c.player(on ? -1 : -2, 0), tint(), on && start(); }
    button.onclick = () => toggle();
    const seg = $('.music .seg');
    $$('[data-visual]', seg).forEach(b => (b.onclick = () => { choose(seg, b), t.set({ visual: +b.dataset.visual }); }));
    const bins = new Uint8Array(1024);
    const measure = dt => {                     // what the bar's own ears do: fourteen bands from low to high
      if (on && node) {
        hear.getByteFrequencyData(bins);
        for (let i = 0; i < 14; i++) {
          const lo = 55 * Math.pow(1.42, i), hz = ac.sampleRate / 2048, a = Math.max(1, Math.floor(lo / hz)), b = Math.max(a + 1, Math.ceil(lo * 1.42 / hz));
          let m = 0;
          for (let k = a; k < b && k < 1024; k++) m = Math.max(m, bins[k]);
          level[i] = clamp((m / 255 - 0.36 + i * 0.012) * 1.75);
        }
      } else for (let i = 0; i < 14; i++) level[i] = on && tag ? sway((played += dt / 14), i) : 0.02;
      new Float32Array(t.c.memory.buffer, t.c.band(), 14).set(level), t.c.mic(1);
      const lull = i => (on ? 0.03 : 0.1 + 0.07 * Math.sin((calm.matches ? 0 : performance.now() / 1300) - i * 0.62));      // nothing plays: they breathe
      for (let i = 0; i < 14; i++) high[i] = near(high[i], Math.max(on ? level[i] : 0, lull(i)), dt, level[i] > high[i] ? 26 : 7);
    };
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) toggle(false); }).observe(root), left.push(() => toggle(false));   // out of sight, out of ear
    return dt => {
      measure(dt), bar.step(dt);
      const w = canvas.clientWidth, h = canvas.clientHeight, n = Math.max(18, Math.round(w / 34)), g = w / n;
      if (canvas.width !== w || canvas.height !== h) (canvas.width = w), (canvas.height = h);
      ctx.clearRect(0, 0, w, h), (ctx.fillStyle = TINT[song]), ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = Math.abs(i / (n - 1) * 2 - 1) * 13, a = Math.floor(x), v = lerp(high[a], high[Math.min(13, a + 1)], x - a), y = Math.max(g * 0.6, v * h * 0.96);
        ctx.roundRect(i * g + g * 0.16, h - y, g * 0.68, y + g, g * 0.34);
      }
      ctx.fill();
    };
  }

  // -- the rules, run by the bar's own program ------------------------------------------------------------------------------------------
  function rulesSection() {
    const list = $('.events'), says = $('.says'), bar = new Bar($('#rules-bar'), 'weather', { seed: 14 }).touchable(), t = bar.twin, NS = 'http://www.w3.org/2000/svg';
    let utc = DAY0 + 52800, rate = 1, todo = [], since = 0, ring = null, count = 0;
    const after = (s, f) => todo.push([since + s, f]);
    const base = (page, at = 52800) => { (utc = DAY0 + at), (rate = 1), (todo = []), (since = 0), (ring = null), t.c.rules(0), t.c.sleep(0), t.c.claude_reset(), t.c.focus_stop(), t.banner('', '', ''), t.demo(utc, 0), t.c.player(-2, 0), t.set(who), t.go(page), t.run(0.4, utc), t.run(31, utc, 1), t.c.rules(1), t.run(0.2, utc); };
    const tell = s => ($('span', says).textContent = s), circle = secs => (ring = [since, secs]);
    const EVENTS = [
      ['A meeting is about to start', () => { base('weather'), tell('You’re looking at the weather…'), after(1.3, () => (t.c.event(), tell('Ten minutes before, Calendar comes up for ten seconds.'), circle(10))), after(11.6, () => tell('Then the bar goes back to Home.')); }],
      ['Your team kicks off', () => { base('home'), tell('It’s Saturday afternoon…'), after(1.3, () => (t.c.match(4), tell('Football opens at kick-off and stays there.'))); }],
      ['The next song starts', () => { base('home'), tell('You press play on your phone…'), after(1.3, () => (t.c.song(++count % 4), t.c.player(-1, 0), tell('Music opens. If you put the bar on Home yourself, songs leave it alone.'))); }],
      ['You send Claude a message', () => { base('planes'), tell('You type something into Claude Code…'), after(1.3, () => (t.claude('P', { five: 68, week: 83 }), tell('Claude’s page opens, every time.'))), after(4, () => t.claude('w', { five: 68, week: 83 })); }],
      ['A song starts while Claude works', () => { base('claude'), t.claude('P', { five: 68, week: 83 }), t.run(1, utc), tell('Claude is busy…'), after(1.6, () => (t.c.song(++count % 4), t.c.player(-1, 0), tell('Music for ten seconds…'), circle(10))), after(12, () => tell('…then back to Claude.')); }],
      ['Nothing for twenty minutes', () => { base('football'), tell('No touch, no music, no Claude. The clock runs fast here…'), (rate = 420), circle(20 * 60 / 420), after(20 * 60 / 420 + 0.3, () => ((rate = 1), tell('After twenty quiet minutes it’s back on Home.'))); }],
      ['It gets late', () => { base('home', 82740 - 60), tell('Almost eleven at night. The clock runs fast here…'), (rate = 26), after(8.2, () => ((rate = 1), tell('Bedtime. If music plays, a match is on or you’re still busy, it waits.'))); }],
      ['You touch it at night', () => { base('home', 6 * 3600 - 9000), t.c.sleep(1), t.run(4, utc), tell('Half past three…'), after(1.8, () => t.finger({ x: 300, y: 80 })), after(1.95, () => (t.finger(null), tell('It wakes up on Home, and goes back to sleep a minute after you leave.'))); }],
    ];
    EVENTS.forEach(([name, go]) => { const b = el('button', { type: 'button', 'aria-pressed': 'false' }, name, svg('M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z')); b.onclick = () => { $$('button', list).forEach(x => x.setAttribute('aria-pressed', x === b)), go(); const r = bar.el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) scrollBy({ top: r.top - 100, behavior: calm.matches ? 'auto' : 'smooth' }); }; list.append(b); });      // on a phone the bar may be out of sight
    const s = document.createElementNS(NS, 'svg'), text = says.textContent;
    s.setAttribute('viewBox', '0 0 40 40'), s.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 2; i++) { const c = document.createElementNS(NS, 'circle'); Object.entries({ cx: 20, cy: 20, r: 16, pathLength: 100 }).forEach(([k, v]) => c.setAttribute(k, v)), s.append(c); }
    says.replaceChildren(s, el('span', {}, text));
    bar.used = () => { if (ring || todo.length) return; tell('That’s you: a page you swipe to stays until something from the list happens.'); };
    base('weather');
    return dt => {
      (since += dt), (utc += dt * rate), (todo = todo.filter(([at, f]) => since < at || (f(), false)));
      if (rate > 1) { t.step(dt * rate, utc), bar.step(dt, utc); } else bar.step(dt, utc);
      const left = ring ? clamp((since - ring[0]) / ring[1]) : 0;
      if (left >= 1) ring = null;
      s.style.setProperty('--left', 100 - left * 100);
    };
  }

  // -- the control centre runs in the phone ------------------------------------------------------------------------------------------------
  function controlSection() {
    const phone = $('.phone');
    if (narrow.matches || finger.matches) return;
    const f = el('iframe', { src: local ? 'demo/index.html' : 'demo/', title: 'The control centre, with a pretend bar', loading: 'lazy', tabindex: '0' });
    const size = () => (f.style.transform = `scale(${phone.clientWidth / 390})`);
    f.style.opacity = 0, (f.onload = () => setTimeout(() => (f.style.opacity = 1), 700)), phone.append(f), size(), new ResizeObserver(size).observe(phone);
  }

  // -- taken apart --------------------------------------------------------------------------------------------------------------------------
  function insideSection() {
    const root = $('.inside'), s = (scenes.inside = { host: $('.inside .view'), slot: $('.inside .slot'), panel: root }), button = $('#apart');
    const PART = { glass: ['down flip', [3.9, -1.449, 0], 4.9, 0.05], panel: ['up flip', [3.4, 1.3, -0.1], 3.1, 0.09], case: ['down', [-4.55, -1.74, 0], 1.2, 0.05], board: ['down flip', [-4.2, -1.2, -0.62], -0.7, 0.13], cell: ['up', [-3.2, 0.9, -2.05], -2.5, 0.17] };   // where the line starts, how far that part comes out, how long the line is
    const labels = $$('.labels li').map(li => (li.classList.add(...PART[li.dataset.part][0].split(' ')), { li, p: PART[li.dataset.part] }));
    let late = 0, t, k = 0, yaw = 0, apart = true, rest = 0.7;
    button.onclick = () => ((apart = !apart), (rest = 0), (button.textContent = apart ? 'Put it together' : 'Take it apart'));
    left.push(was => was === root && ((k = 0), (rest = 0.7), apart || button.click()));
    s.enter = () => { if (!t) (t = new Twin(fine || kit, { seed: 40 })), t.demo(DAY0 + 37440, 0).set(who), t.c.rules(0), homes.add(t), t.run(2, DAY0 + 37440), (s.twin = t); };
    s.draw = (dt, secs) => {
      const low = narrow.matches || flat.matches;
      if ((rest -= dt) < 0) k = calm.matches ? +apart : clamp(k + (apart ? dt : -dt) / 2.4);
      const e = glide((k - 0.12) / 0.6), a = glide(k / 0.5), out = glide((k - 0.68) / 0.32);
      yaw = near(yaw, calm.matches ? 0 : mouse[0] * 5 + 1.6 * Math.sin(secs * 0.4), dt, 3);
      if ((late += dt) > 1 / 31) t.step(late, DAY0 + 37440 + secs), feed(t), (late = 0);
      const at = slotOf(s);
      stage.render({ scene: 'inside', a: [0.93, 0.965, 0.99], b: [0.835, 0.9, 0.955], glow: 0, explode: e * (low ? 0.8 : 1), pose: { at: { ...at, w: at.w * lerp(1, 0.82, a) }, side: lerp(0, -36, a) + yaw, high: lerp(3, 17, a), floor: false, far: 40 } });
      root.style.setProperty('--in', out);
      if (!low) for (const { li, p: [how, q, z, far] } of labels) {
        const [x, y] = stage.project(q, z * e), stem = Math.round(stage.h * far);
        li.style.setProperty('--stem', stem + 'px'), li.style.transform = `translate(${Math.round(how.endsWith('flip') ? x - li.offsetWidth : x)}px, ${Math.round(how.startsWith('down') ? y + stem + 12 : y - stem - 12 - li.offsetHeight)}px)`;
      }
    };
  }

  // -- good night ------------------------------------------------------------------------------------------------------------------------------
  function endSection() {
    const bar = new Bar($('#end-bar'), 'night', { seed: 8 }).touchable(), t = bar.twin;
    bar.utc = DAY0 + 85500, t.demo(bar.utc, 0).set(who), homes.add(t), t.c.rules(0), t.c.sleep(1), t.run(9, bar.utc);
    return dt => bar.step(dt);
  }

  // == when what: a section wakes up shortly before you reach it =====================================================================================
  const MODS = [[$('.hero'), showSection], [$('.pets'), petSection], [$('.claude'), claudeSection], [$('.music'), musicSection], [$('.rules'), rulesSection], [$('.control'), controlSection], [$('.inside'), stage ? insideSection : null], [$('.end'), endSection], [$('.rows'), () => dt => calm.matches || wall(dt)], [$('.qa'), () => perch($('.qa'), 0.3)]]
    .filter(([, f]) => f).map(([host, make]) => ({ host, make, panel: PANELS.includes(host) ? host : null, tick: null, near: false, made: false }));
  const soon = new IntersectionObserver(list => list.forEach(e => {
    MODS.find(m => m.host === e.target).near = e.isIntersecting;
  }), { rootMargin: '35% 0px 35% 0px' });
  MODS.forEach(m => soon.observe(m.host)), (MODS[0].near = scrollY < innerHeight), wall();
  const site = (window.deskbarSite = { stage, scenes, bars, turn, ready: false });

  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const gone = (now - last) / 1000;
    if (gone < 0.0118) return;                // sixty times a second is enough, also on faster screens
    last = now;
    const dt = Math.min(0.1, gone);
    for (const m of MODS) {
      if (!m.near || (m.panel && m.panel !== panel)) continue;
      if (!m.made) { m.made = true; try { m.tick = m.make() || null; } catch (err) { console.error(err); } }
      m.tick?.(dt, now / 1000);
    }
    if (stage) perform(dt, now / 1000);
    site.ready = true;
    if (!movie.paused && movie.duration) line.style.transform = `scaleX(${movie.currentTime / movie.duration})`;
    if (!calm.matches) { const r = screen.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && !document.fullscreenElement) screen.style.setProperty('--grow', lerp(0.9, 1, glide((innerHeight - r.top) / Math.min(innerHeight, r.height * 0.9)))); }
  });
})();
