/* A New Year's Dream — 2027 · vanilla JS, no dependencies, no network calls */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth < 820;
function safeHash(a, b, u){ try { history.replaceState(a, b, u); } catch {} }
const store = {
  get(k){ try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v){ try { sessionStorage.setItem(k, v); } catch {} }
};
let toastT;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }

/* ======================= FX: stars, snow, golden dust, fireworks ======================= */
const FX = (() => {
  const cv = $('#fx'), ctx = cv.getContext('2d');
  let W, H, dpr, stars = [], flakes = [], dust = [], rockets = [], parts = [], last = 0, running = true, ambient = true, nextShow = 2.5;
  const COLORS = { gold: '255,206,100', pink: '255,110,180', blue: '110,165,255', violet: '190,130,255', white: '255,255,255', red: '255,95,110', green: '110,255,170', orange: '255,150,70' };
  const spr = {};
  for (const [k, c] of Object.entries(COLORS)){
    const s = document.createElement('canvas'); s.width = s.height = 32; const g = s.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.22, `rgba(${c},.95)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); spr[k] = s;
  }
  const PAL = [['gold', 'white'], ['pink', 'violet'], ['blue', 'white'], ['gold', 'pink'], ['violet', 'blue'], ['gold', 'gold'], ['green', 'blue'], ['orange', 'red'], ['pink', 'white']];
  function resize(){
    dpr = Math.min(devicePixelRatio || 1, small() ? 1.5 : 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const nS = small() ? 40 : 90, nF = reduce ? 18 : small() ? 40 : 80, nD = reduce ? 0 : small() ? 14 : 30;
    stars = Array.from({ length: nS }, () => ({ x: rand(0, W), y: rand(0, H * .75), r: rand(.6, 1.8), p: rand(0, 6.3), s: rand(.6, 2.2) }));
    flakes = Array.from({ length: nF }, () => mkFlake(true));
    dust = Array.from({ length: nD }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(2, 5), vy: -rand(8, 22), ph: rand(0, 6.3) }));
  }
  function mkFlake(init){ const z = rand(.3, 1); return { x: rand(0, W), y: init ? rand(0, H) : -10, z, r: 1 + z * 2.6, vy: 14 + z * 42, ph: rand(0, 6.3), sw: rand(.4, 1.2) }; }

  function launch(x, y, big){
    const tx = x ?? rand(W * .12, W * .88), ty = y ?? rand(H * .12, H * .42);
    rockets.push({ x: rand(W * .2, W * .8), y: H + 10, tx, ty, t: 0, dur: rand(.7, 1.1), sx: 0, sy: 0, big, pal: pick(PAL) });
    const r = rockets[rockets.length - 1]; r.sx = r.x; r.sy = r.y;
  }
  function explode(x, y, pal, big){
    const n = reduce ? 24 : small() ? (big ? 60 : 44) : (big ? 110 : 80), ring = Math.random() < .35, sp = rand(110, big ? 260 : 210);
    for (let i = 0; i < n; i++){
      const a = (i / n) * 6.283 + rand(-.05, .05), v = ring ? sp : sp * rand(.25, 1);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rand(1.1, 2.1), s: rand(7, 13), k: pick(pal), g: 70 });
    }
    // little twinkling sparkle crackle
    for (let i = 0; i < (reduce ? 0 : 10); i++) parts.push({ x, y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0, max: rand(1.4, 2.4), s: rand(4, 7), k: 'white', g: 40, tw: true });
  }
  function burst(x, y, n = 36, kind = 'gold'){
    if (reduce) n = Math.min(n, 12);
    for (let i = 0; i < n; i++){ const a = rand(0, 6.283), v = rand(50, 300); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0, max: rand(.8, 1.7), s: rand(7, 16), k: Math.random() < .25 ? 'white' : kind, g: 130 }); }
  }
  function show(n = 6, big = true){ for (let i = 0; i < n; i++) setTimeout(() => launch(null, null, big), i * rand(250, 520)); }
  function rise(n = 50){ if (reduce) n = 12; for (let i = 0; i < n; i++) parts.push({ x: rand(0, W), y: H + rand(0, 40), vx: rand(-20, 20), vy: -rand(120, 320), life: 0, max: rand(1.8, 3), s: rand(6, 14), k: pick(['gold', 'pink', 'white']), g: 0 }); }

  function frame(t){
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
    ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
    for (const s of stars){ ctx.globalAlpha = (.3 + .7 * Math.abs(Math.sin(t / 1000 * s.s + s.p))) * .85; ctx.drawImage(spr.white, s.x - s.r * 3, s.y - s.r * 3, s.r * 6, s.r * 6); }
    for (const f of flakes){
      f.y += f.vy * dt; f.x += Math.sin(t / 1000 * f.sw + f.ph) * 14 * dt * f.z;
      if (f.y > H + 10) Object.assign(f, mkFlake(false));
      ctx.globalAlpha = .3 + f.z * .5; ctx.drawImage(spr.white, f.x - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4);
    }
    for (const d of dust){
      d.y += d.vy * dt; d.x += Math.sin(t / 1400 + d.ph) * 10 * dt; if (d.y < -10){ d.y = H + 10; d.x = rand(0, W); }
      ctx.globalAlpha = .25 + .35 * Math.abs(Math.sin(t / 900 + d.ph)); ctx.drawImage(spr.gold, d.x - d.r * 2, d.y - d.r * 2, d.r * 4, d.r * 4);
    }
    if (ambient && !reduce && !document.hidden){ nextShow -= dt; if (nextShow <= 0){ launch(null, null, false); nextShow = rand(2.2, 4.2); } }
    for (let i = rockets.length - 1; i >= 0; i--){
      const r = rockets[i]; r.t += dt; const k = Math.min(r.t / r.dur, 1), e = 1 - (1 - k) * (1 - k);
      r.x = r.sx + (r.tx - r.sx) * e; r.y = r.sy + (r.ty - r.sy) * e;
      ctx.globalAlpha = .9; ctx.drawImage(spr.gold, r.x - 6, r.y - 6, 12, 12);
      if (Math.random() < .6) parts.push({ x: r.x, y: r.y, vx: rand(-10, 10), vy: rand(10, 40), life: 0, max: .45, s: 6, k: 'gold', g: 0 });
      if (k >= 1){ explode(r.x, r.y, r.pal, r.big); rockets.splice(i, 1); }
    }
    if (parts.length > 900) parts.splice(0, parts.length - 900);
    for (let i = parts.length - 1; i >= 0; i--){
      const p = parts[i]; p.life += dt;
      if (p.life > p.max){ parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx *= .985; p.vy *= .992; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.life / p.max; ctx.globalAlpha = p.tw ? k * (.4 + .6 * Math.abs(Math.sin(p.life * 22))) : k;
      const s = p.s * (.5 + .5 * k); ctx.drawImage(spr[p.k], p.x - s, p.y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  addEventListener('resize', (() => { let t; return () => { clearTimeout(t); t = setTimeout(resize, 200); }; })());
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running){ last = performance.now(); requestAnimationFrame(frame); } });
  resize(); requestAnimationFrame(frame);
  return { show, burst, rise, launch, setAmbient: v => { ambient = v; } };
})();

/* ======================= optional artwork scenes (drop-in) =======================
   If assets/scenes/<name>.jpg exists the section uses it as a full background. */
$$('[data-scene]').forEach(sec => {
  const name = { hero: 'hero', star: 'wishing-star', envelopes: 'envelopes', village: 'village-fireworks' }[sec.dataset.scene];
  if (!name) return;
  const url = `assets/scenes/${name}.jpg`, im = new Image();
  im.onload = () => { sec.style.setProperty('--scene', `url(${url})`); sec.classList.add('has-scene'); };
  im.src = url;
});

/* ======================= countdown to 1 Jan 2027 00:00 Asia/Kolkata ======================= */
(() => {
  const TARGET = Date.UTC(2026, 11, 31, 18, 30, 0);          // = 2027-01-01 00:00 IST (UTC+05:30)
  const override = new URLSearchParams(location.search).get('now');   // only for testing: ?now=2026-12-31T18:29:50Z
  const t0 = override && !isNaN(Date.parse(override)) ? Date.parse(override) - Date.now() : 0;
  const q = k => $$(`[data-cd=${k}]`), el = { d: q('d'), h: q('h'), m: q('m'), s: q('s') }, grids = $$('[data-cdgrid]'), dones = $$('[data-cddone]');
  let celebrated = false;
  const pad = n => String(n).padStart(2, '0');
  function tick(){
    const diff = TARGET - (Date.now() + t0);
    if (diff <= 0){
      grids.forEach(g => g.hidden = true); dones.forEach(d => d.hidden = false);
      if (!celebrated){ celebrated = true; FX.show(7, true); }
      return;
    }
    grids.forEach(g => g.hidden = false); dones.forEach(d => d.hidden = true);
    const s = Math.floor(diff / 1000);
    const set = (a, v) => a.forEach(n => n.textContent = v);
    set(el.d, pad(Math.floor(s / 86400))); set(el.h, pad(Math.floor(s % 86400 / 3600))); set(el.m, pad(Math.floor(s % 3600 / 60))); set(el.s, pad(s % 60));
  }
  tick(); setInterval(tick, 250);
})();

/* ======================= music ======================= */
const Music = (() => {
  const CUSTOM = 'assets/music/newyear-instrumental.mp3';
  const btn = $('#music-btn'), mute = $('#mute-btn'), icon = $('#music-icon'), label = $('#music-label'), status = $('#music-status');
  let state = 'off', muted = false, mode = null, audio = null, ac, master, delay, timer, step = 0, nextT = 0;
  const N = n => 261.63 * Math.pow(2, n / 12);
  const CH = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];                         // C  G  Am  F
  const MEL = [[12, 16, 19, 24, 19, 16, 19, 16], [14, 19, 23, 26, 23, 19, 23, 19], [12, 16, 21, 24, 21, 16, 21, 16], [12, 17, 21, 24, 29, 24, 21, 17]];
  function ui(){
    const on = state === 'playing';
    btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
    label.textContent = on ? 'Pause Music' : 'Play Music'; icon.textContent = on ? '❚❚' : '▶';
    mute.textContent = muted ? '🔇' : '🔊'; mute.setAttribute('aria-pressed', muted); mute.setAttribute('aria-label', muted ? 'Unmute music' : 'Mute music');
    status.textContent = state === 'off' ? 'Music is off — tap Play Music 🎵' : muted ? 'Music muted 🔇' : on ? 'Now playing: New Year celebration 🎶' : 'Music paused ⏸';
  }
  function bell(f, t, v, len){
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.99; g2.gain.value = .2; o2.connect(g2); g2.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(master); g.connect(delay); o.start(t); o2.start(t); o.stop(t + len + .1); o2.stop(t + len + .1);
  }
  function pad(f, t, len){
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .5); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len + .1);
  }
  function schedule(){
    const beat = .3;
    while (nextT < ac.currentTime + .6){
      const bar = Math.floor(step / 8) % 4, i = step % 8;
      bell(N(MEL[bar][i]), nextT, .15, 1.5);
      if (i === 0) CH[bar].forEach(n => pad(N(n - 12), nextT, beat * 8));
      if (i % 4 === 0) bell(N(CH[bar][0] - 24), nextT, .14, 1.6);
      nextT += beat; step++;
    }
  }
  function startSynth(){
    if (!ac){
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      delay = ac.createDelay(); delay.delayTime.value = .3; const fb = ac.createGain(); fb.gain.value = .33; const wet = ac.createGain(); wet.gain.value = .45;
      delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
    }
    ac.resume(); nextT = ac.currentTime + .1; master.gain.cancelScheduledValues(ac.currentTime); master.gain.linearRampToValueAtTime(muted ? 0 : .5, ac.currentTime + 1);
    clearInterval(timer); timer = setInterval(schedule, 120); schedule();
  }
  function stopSynth(){ if (!ac) return; master.gain.cancelScheduledValues(ac.currentTime); master.gain.linearRampToValueAtTime(0, ac.currentTime + .4); clearInterval(timer); setTimeout(() => { if (state !== 'playing' && ac) ac.suspend(); }, 600); }
  async function play(){
    if (mode === null){
      try {
        const a = new Audio(); a.loop = true; a.preload = 'auto'; a.src = CUSTOM;
        await new Promise((res, rej) => { a.addEventListener('canplay', res, { once: true }); a.addEventListener('error', rej, { once: true }); a.load(); setTimeout(rej, 2500); });
        audio = a; mode = 'file';
      } catch { mode = 'synth'; }
    }
    state = 'playing';
    if (mode === 'file'){ audio.muted = muted; try { await audio.play(); } catch { mode = 'synth'; startSynth(); } } else startSynth();
    ui();
  }
  function pause(){ state = 'paused'; if (mode === 'file') audio.pause(); else stopSynth(); ui(); }
  btn.addEventListener('click', () => state === 'playing' ? pause() : play());
  mute.addEventListener('click', () => {
    muted = !muted;
    if (mode === 'file') audio.muted = muted;
    else if (ac){ master.gain.cancelScheduledValues(ac.currentTime); master.gain.linearRampToValueAtTime(muted ? 0 : (state === 'playing' ? .5 : 0), ac.currentTime + .3); }
    ui();
  });
  ui();
})();

/* ======================= navigation ======================= */
const nav = $('#nav'), burger = $('#burger'), links = $$('.nav-link');
function closeMenu(){ nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
burger.addEventListener('click', e => { e.stopPropagation(); const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
document.addEventListener('click', e => { if (!nav.contains(e.target)) closeMenu(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
function scrollToId(id){
  const el = document.getElementById(id); if (!el) return;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href').slice(1); const el = document.getElementById(id);
  if (!el || el.hidden) return; e.preventDefault(); closeMenu(); scrollToId(id); safeHash(null, '', '#' + id);
}));
// highlight nav for the section in view
(() => {
  const map = { home: 'home', magic: 'home', star: 'home', gift: 'gift', fortune: 'fortune', promises: 'fortune', memories: 'memories', letter: 'letter', zone: 'zone', mystery: 'zone', scrapbook: 'zone', snowman: 'zone', wish: 'zone', surprise: 'zone', quiz: 'zone', love: 'love' };
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; const key = map[en.target.id];
    links.forEach(l => l.classList.toggle('on', l.dataset.sec === key || (key === 'home' && l.dataset.sec === 'home')));
  }), { threshold: .45 });
  ['home', 'magic', 'star', 'gift', 'fortune', 'promises', 'memories', 'letter', 'zone', 'mystery', 'scrapbook', 'snowman', 'wish', 'surprise', 'quiz', 'love'].forEach(id => io.observe(document.getElementById(id)));
})();

/* reveal on scroll */
const rio = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); rio.unobserve(en.target); } }), { threshold: .15 });
function watchReveals(root = document){ $$('.reveal:not(.in)', root).forEach((el, i) => { el.style.transitionDelay = (i % 4) * .12 + 's'; rio.observe(el); }); }
watchReveals();

/* ambient fireworks only while hero or finale is near the viewport */
(() => {
  const vis = new Set();
  const io = new IntersectionObserver(es => { es.forEach(en => en.isIntersecting ? vis.add(en.target.id) : vis.delete(en.target.id)); FX.setAmbient(vis.has('home') || vis.has('love')); }, { threshold: .2 });
  io.observe($('#home')); io.observe($('#love'));
})();

/* ======================= name ======================= */
let userName = store.get('ny-name') || '';
const nameIn = $('#name-input'), hint = $('#form-hint');
function niceName(s){ return s.trim().replace(/\s+/g, ' ').split(' ').map(w => w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase()).join(' '); }
function validName(s){
  const v = s.trim();
  if (!v) return 'Please tell us your name first 💫';
  if (v.length < 2) return 'Your name looks a little short — try again ✨';
  if (!/^[\p{L}][\p{L}\p{M}\s'.\-]*$/u.test(v)) return 'Please use only letters in your name 🌟';
  return '';
}
function shake(input){ const f = input.closest('.field'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); input.focus(); }
function renderPersonal(){ $$('[data-name]').forEach(e => e.textContent = userName || 'friend'); }
function unlockMagic(){ const m = $('#magic'); if (m.hidden){ m.hidden = false; watchReveals(m); } }
$('#wish-form').addEventListener('submit', e => {
  e.preventDefault();
  const eN = validName(nameIn.value); if (eN){ hint.textContent = eN; shake(nameIn); return; }
  hint.textContent = '';
  userName = niceName(nameIn.value); store.set('ny-name', userName);   // session only, never sent anywhere
  renderPersonal(); unlockMagic(); FX.show(7, true);
  setTimeout(() => { scrollToId('magic'); safeHash(null, '', '#magic'); }, 900);
  setTimeout(() => { const s = $('#wish-star-1'), r = s.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 80, 'gold'); s.classList.add('lit'); setTimeout(() => s.classList.remove('lit'), 1500); }, 1900);
});
nameIn.addEventListener('input', () => { hint.textContent = ''; });
if (userName){ nameIn.value = userName; renderPersonal(); unlockMagic(); }

/* ======================= magic star ======================= */
(() => {
  const star = $('#wish-star-2'), msg = $('#star-msg');
  const MSGS = [
    'A shooting star just carried good luck into the new year ✨',
    'The stars are smiling — good things are already on their way 🌟',
    'Your 2027 is wrapped in gold and ready to open 💫',
    'Somewhere, a new dream just began to glow ⭐',
    'Believe a little more — the sky is on your side 🌌',
    'Brave hearts get beautiful beginnings. Yours is next 🎆',
    'The night sparkles a little brighter because of you ✨',
    'Magic loading… 100% 💛'
  ];
  let i = Math.floor(Math.random() * MSGS.length);
  star.addEventListener('click', () => {
    star.classList.remove('lit'); void star.offsetWidth; star.classList.add('lit');
    const r = star.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 90, 'gold'); FX.show(3, true);
    i = (i + 1 + Math.floor(Math.random() * (MSGS.length - 1))) % MSGS.length; msg.textContent = MSGS[i];
  });
})();

/* ======================= gift ======================= */
(() => {
  const btn = $('#gift-btn'), stage = $('#gift-stage'), card = $('#gift-card'), hintEl = $('#gift-hint'), title = $('#gift-card-title'), text = $('#gift-card-text');
  const GIFTS = [
    ['A Year of Smiles', 'A coupon for 365 reasons to smile — valid every single day of 2027, no expiry, no conditions.'],
    ['A Pocket of Luck', 'A little golden luck for every tricky day. Keep it close — it works best when you believe in it.'],
    ['One Big Hug', 'A warm, never-ending hug for the days that feel heavy. Redeem anytime, as many times as you like.'],
    ['A Brave Heart', 'Courage to begin the thing you keep postponing. The first step is always the hardest, and you can do it.'],
    ['Little Miracles', 'Expect at least one lovely surprise every month of 2027. Keep your eyes open, they are sneaky.'],
    ['Endless Sparkle', 'A tiny sparkle for your dreams, your plans and your mornings. May it never fade.']
  ];
  let opened = false, busy = false, last = -1;
  function open(){
    if (opened || busy) return; busy = true; hintEl.textContent = '✨ Opening… ✨'; btn.classList.add('shake');
    let k; do { k = Math.floor(Math.random() * GIFTS.length); } while (k === last); last = k;
    setTimeout(() => {
      btn.classList.remove('shake'); btn.classList.add('open'); opened = true;
      const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .35;
      FX.burst(x, y, 90, 'gold'); setTimeout(() => FX.burst(x, y, 60, 'pink'), 250); setTimeout(() => FX.rise(60), 400);
      setTimeout(() => { title.textContent = GIFTS[k][0]; text.textContent = GIFTS[k][1]; stage.classList.add('opened'); card.setAttribute('aria-hidden', 'false'); busy = false; }, 1000);
    }, 650);
  }
  function reset(){ opened = false; busy = false; btn.classList.remove('open', 'shake'); stage.classList.remove('opened'); card.setAttribute('aria-hidden', 'true'); hintEl.textContent = 'Tap the gift to open it 🎁'; }
  btn.addEventListener('click', open);
  $('#gift-again').addEventListener('click', reset);
})();

/* ======================= fortune cards ======================= */
(() => {
  const cards = $$('.fcard');
  const WORDS = ['Courage', 'Joy', 'Growth', 'Peace', 'Adventure', 'Kindness', 'Wonder', 'Gratitude', 'Magic', 'Fearless'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const COLOURS = ['Golden Yellow', 'Rose Pink', 'Sky Blue', 'Royal Purple', 'Ruby Red', 'Snow White', 'Emerald Green', 'Midnight Blue'];
  const set = (k, arr) => { const el = $(`[data-f=${k}]`); el.textContent = pick(arr); };
  function deal(){ set('word', WORDS); set('month', MONTHS); set('colour', COLOURS); }
  cards.forEach(c => c.addEventListener('click', () => {
    const on = !c.classList.contains('flipped'); c.classList.toggle('flipped', on);
    if (on){ const r = c.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 50, 'gold'); }
  }));
  $('#redraw').addEventListener('click', () => { cards.forEach(c => c.classList.remove('flipped')); setTimeout(deal, 500); });
  deal();
})();

/* ======================= promises ======================= */
(() => {
  const LIST = ['Smile more 😊', 'Travel somewhere new ✈️', 'Learn something new 📚', 'Be kinder to myself 💛', 'Stay healthy 🌿', 'Chase my dreams 🌠', 'Spend time with loved ones 🏡', 'Save a little every month 🪙'];
  const box = $('#chips'), out = $('#promise-out'); let sealed = false;
  const saved = (store.get('ny-promises') || '').split('|').filter(Boolean);
  LIST.forEach(t => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t; b.setAttribute('aria-pressed', saved.includes(t));
    if (saved.includes(t)) b.classList.add('on');
    b.addEventListener('click', () => {
      const on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on); const r = b.getBoundingClientRect(); if (on) FX.burst(r.left + r.width / 2, r.top + r.height / 2, 24, 'gold'); update(true);
    });
    box.appendChild(b);
  });
  function update(fx){
    const picked = $$('.chip.on', box).map(c => c.textContent); store.set('ny-promises', picked.join('|'));
    if (picked.length === 0){ out.textContent = 'Pick your promises ✨'; sealed = false; }
    else if (picked.length < 3){ out.textContent = `${picked.length} promise${picked.length > 1 ? 's' : ''} made — pick ${3 - picked.length} more ✨`; sealed = false; }
    else { out.textContent = `Promise sealed${userName ? ', ' + userName : ''}! 2027 is going to be beautiful 🎆`; if (!sealed && fx){ FX.show(5, true); } sealed = true; }
  }
  update(false);
})();

/* ======================= memories + lightbox ======================= */
const lb = $('#lightbox');
function openLightbox(fig){ const im = $('img', fig), li = $('img', lb); li.src = im.src; li.alt = im.alt; $('p', lb).textContent = $('figcaption', fig).textContent; lb.hidden = false; $('.lb-close', lb).focus(); }
function closeLightbox(){ lb.hidden = true; }
$$('.shot').forEach(f => { f.addEventListener('click', () => openLightbox(f)); f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openLightbox(f); } }); });
lb.addEventListener('click', e => { if (e.target !== $('img', lb)) closeLightbox(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

/* ======================= magic letter ======================= */
(() => {
  const env = $('#envelope'), stage = $('#letter-stage'), paper = $('#paper'), typed = $('#typed'), sign = $('#sign'), skip = $('#skip-type'), next = $('#to-love'), hintEl = $('#letter-hint');
  let timer = null, full = '', opened = false;
  const text = n => `Dear ${n},

As the last night of the year turns into a brand new morning, I just want you to know how much light you bring into the lives around you.

This year had its storms and its sunrises, and you walked through all of it with a courage you may not even notice. I hope 2027 meets you with softer days, bigger laughter and more reasons to feel proud.

May your dreams stop waiting at the door and finally walk in. May your home be warm, your heart be light, and your nights be full of stars.

Happy New Year, ${n}. ✨`;
  function finish(){ clearInterval(timer); timer = null; typed.textContent = full; typed.classList.remove('writing'); sign.classList.add('show'); skip.hidden = true; next.hidden = false; typed.parentElement.scrollTop = 0; }
  function write(){
    full = text(userName || 'friend'); let k = 0; typed.textContent = ''; typed.classList.add('writing'); const step = reduce ? 6 : 2;
    timer = setInterval(() => { k += step; typed.textContent = full.slice(0, k); typed.parentElement.scrollTop = typed.parentElement.scrollHeight; if (k >= full.length) finish(); }, 38);
  }
  function open(){
    if (opened) return; opened = true; env.classList.add('open'); hintEl.textContent = '✨';
    const r = env.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height * .5, 70, 'gold'); setTimeout(() => FX.burst(r.left + r.width / 2, r.top, 50, 'pink'), 300);
    setTimeout(() => { stage.classList.add('opened'); paper.setAttribute('aria-hidden', 'false'); write(); }, 1300);
  }
  env.addEventListener('click', open); skip.addEventListener('click', finish);
})();

/* ======================= envelopes ======================= */
$$('.env').forEach(env => env.addEventListener('click', () => {
  const open = !env.classList.contains('open'); env.classList.toggle('open', open); env.setAttribute('aria-expanded', open);
  if (open){ const r = env.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height * .3, 55, 'gold'); }
}));

/* ======================= finale ======================= */
$('#again-show').addEventListener('click', () => {
  const m = $('#celebrate-msg'); m.hidden = false;
  m.textContent = `Happy New Year, ${userName || 'friend'}! 🎉 May 2027 be full of light, laughter and little miracles.`;
  FX.show(12, true); FX.rise(80); setTimeout(() => FX.show(6, true), 2200);
});
$('#to-top').addEventListener('click', () => { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); safeHash(null, '', location.pathname + location.search); });
async function copyText(t){
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok;
}
$('#share').addEventListener('click', async () => {
  const data = { title: "A New Year's Dream — 2027 ✨", text: 'New dreams, new adventures, and a brighter tomorrow! Make your wish for 2027 ✨', url: location.href.split('#')[0].split('?')[0] };
  if (navigator.share){ try { await navigator.share(data); toast('Shared with love ❤️'); return; } catch (e){ if (e && e.name === 'AbortError') return; } }
  toast((await copyText(data.url)) ? 'Link copied — share the magic ✨' : 'Copy this link: ' + data.url);
});

/* ======================= ACTIVITY 1 · mystery gift game ======================= */
(() => {
  const row = $('#mg-row'), gifts = $$('.mg-gift', row), card = $('#mg-card'), lead = $('#mg-lead');
  const SURPRISES = [
    ['🌟', 'A Lucky Star', 'A star has chosen to follow you through 2027. Whenever you feel lost, look up — it will be there.'],
    ['😊', '365 Smiles', 'You have been gifted a smile for every day of the year. Spend them generously.'],
    ['🚀', 'A Big Opportunity', 'Something exciting is waiting around the corner this year. Say yes when it knocks.'],
    ['💛', 'Unlimited Warmth', 'Hugs, tea, laughter and kind people — your 2027 is wrapped in warmth.'],
    ['🎨', 'A Splash of Colour', 'This year, even the ordinary days will have a little extra colour. Look closely.'],
    ['🍀', 'Pocket Full of Luck', 'Good luck is travelling with you in your pocket. Keep your hand close to your heart.'],
    ['🌈', 'A Brighter Tomorrow', 'Every storm ahead comes with a rainbow attached. You will see it sooner than you think.'],
    ['🦋', 'A Beautiful Change', 'A change you are nervous about is going to turn out better than you ever imagined.'],
    ['🎶', 'Your Song', 'Somewhere this year, a song will play and you will feel completely, wonderfully alive.'],
    ['🏡', 'A Cozy Year', 'Peace at home, warm evenings and the sound of people you love laughing nearby.']
  ];
  let last = -1, busy = false;
  gifts.forEach(g => g.addEventListener('click', () => {
    if (busy) return; busy = true; row.classList.add('picked'); g.classList.add('chosen'); lead.textContent = '✨ Opening your gift… ✨';
    let k; do { k = Math.floor(Math.random() * SURPRISES.length); } while (k === last); last = k;
    const r = g.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    setTimeout(() => { FX.burst(x, y, 100, 'gold'); FX.burst(x, y, 50, 'pink'); }, 800);
    setTimeout(() => { FX.rise(50); }, 1000);
    setTimeout(() => {
      $('#mg-emoji').textContent = SURPRISES[k][0]; $('#mg-title').textContent = SURPRISES[k][1]; $('#mg-text').textContent = SURPRISES[k][2];
      card.hidden = false; lead.textContent = 'Your surprise has arrived!'; busy = false;
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }, 1300);
  }));
  $('#mg-again').addEventListener('click', () => {
    card.hidden = true; row.classList.remove('picked'); gifts.forEach(g => g.classList.remove('chosen')); lead.textContent = 'Three glowing gifts. Pick another one!';
    row.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  });
})();

/* ======================= ACTIVITY 2 · scrapbook ======================= */
(() => {
  const PAGES = [
    ['assets/art/polaroid-1.jpg', 'The Happiest Laugh', 'Some smiles light up an entire year. Keep laughing like nobody is watching.', '♡'],
    ['assets/art/polaroid-2.jpg', 'Best Friends Forever', 'The little ones who sit beside us in silence are the greatest gifts of all.', '🐾'],
    ['assets/art/polaroid-3.jpg', 'Peace and Sparkle', 'Be proud of how far you have come, and gentle with how far you still wish to go.', '✌'],
    ['assets/art/polaroid-4.jpg', 'Look Up', 'Dreams are not far away. They are just waiting for you to lift your eyes.', '★'],
    ['assets/art/act-cozy.jpg', 'Home Is Where the Lights Are', 'A warm room, a glowing tree and a quiet heart. That is more than enough.', '🕯'],
    ['assets/art/act-balcony.jpg', 'Quiet, Brave Beginnings', 'Every new year begins like this: still, hopeful and full of possibility.', '✦']
  ];
  const leaf = $('#leaf'), img = $('#sb-img'), dots = $('#sb-dots'); let i = 0, turning = false;
  PAGES.forEach((_, k) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Page ' + (k + 1)); b.addEventListener('click', () => go(k)); dots.appendChild(b); });
  function fill(){
    const p = PAGES[i]; img.src = p[0]; img.alt = p[1]; $('#sb-title').textContent = p[1]; $('#sb-msg').textContent = p[2]; $('#sb-doodle').textContent = p[3];
    $('#sb-no').textContent = `Page ${i + 1} of ${PAGES.length}`; $$('button', dots).forEach((b, k) => b.classList.toggle('on', k === i));
    $('#sb-prev').disabled = i === 0; $('#sb-next').disabled = i === PAGES.length - 1; $('#sb-prev').style.opacity = i === 0 ? .4 : 1; $('#sb-next').style.opacity = i === PAGES.length - 1 ? .4 : 1;
  }
  function go(n){
    if (turning || n === i || n < 0 || n >= PAGES.length) return; turning = true; const back = n < i;
    leaf.classList.remove('in'); leaf.classList.toggle('back', back); leaf.classList.add('out');
    setTimeout(() => { i = n; fill(); leaf.classList.remove('out'); void leaf.offsetWidth; leaf.classList.add('in'); setTimeout(() => { turning = false; }, 500); const r = leaf.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 14, 'gold'); }, reduce ? 0 : 380);
  }
  $('#sb-prev').addEventListener('click', () => go(i - 1)); $('#sb-next').addEventListener('click', () => go(i + 1));
  $('#book').addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); });
  let sx = null; $('#book').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  $('#book').addEventListener('touchend', e => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 40) go(i + (d < 0 ? 1 : -1)); sx = null; });
  fill();
})();

/* ======================= ACTIVITY 3 · build your snowman ======================= */
(() => {
  const svg = $('#sm-svg'), panel = $('#sm-panel'), nameEl = $('#sm-name'), fin = $('#sm-final');
  const OPT = {
    hat: ['None', 'Top Hat', 'Santa Hat', 'Beanie', 'Golden Crown'],
    scarf: ['None', 'Red', 'Blue', 'Golden', 'Pink'],
    eyes: ['Coal', 'Happy', 'Sparkle', 'Sleepy'],
    extra: ['None', 'Lantern', 'Gift', 'Candy Cane', 'Star Wand', 'Broom']
  };
  const TITLES = { hat: 'Hat', scarf: 'Scarf', eyes: 'Eyes', extra: 'Accessory' };
  const DEF = { hat: 'Top Hat', scarf: 'Red', eyes: 'Sparkle', extra: 'Lantern' };
  let st = { ...DEF };
  const SC = { Red: ['#e0314f', '#9a1530'], Blue: ['#4f8cff', '#2850b8'], Golden: ['#ffd36b', '#d9902a'], Pink: ['#ff8fc0', '#d9468a'] };
  const hat = {
    'Top Hat': `<ellipse cx="150" cy="58" rx="54" ry="10" fill="#15122b"/><rect x="113" y="6" width="74" height="54" rx="6" fill="#1d1a38"/><rect x="113" y="40" width="74" height="12" fill="#e0314f"/><ellipse cx="150" cy="8" rx="37" ry="7" fill="#2a2650"/><circle cx="178" cy="42" r="6" fill="#2e9c5a"/><circle cx="172" cy="38" r="3.5" fill="#e0314f"/>`,
    'Santa Hat': `<path d="M102 62 Q104 14 162 8 Q206 6 214 44 Q196 24 168 30 Q196 54 198 62 Z" fill="#e0314f"/><path d="M100 64 Q150 44 200 64 Q202 78 150 76 Q98 78 100 64Z" fill="#fff"/><circle cx="214" cy="46" r="11" fill="#fff"/>`,
    'Beanie': `<path d="M104 62 Q104 4 150 4 Q196 4 196 62 Z" fill="#4fc3d9"/><path d="M110 40 H190 M106 52 H194" stroke="#fff" stroke-width="5" opacity=".7"/><rect x="100" y="56" width="100" height="14" rx="7" fill="#2a8fa8"/><circle cx="150" cy="0" r="11" fill="#fff"/>`,
    'Golden Crown': `<path d="M108 62 L112 20 L132 40 L150 12 L168 40 L188 20 L192 62 Z" fill="#ffd36b" stroke="#d9902a" stroke-width="3"/><circle cx="150" cy="30" r="5" fill="#e0314f"/><circle cx="122" cy="42" r="3.5" fill="#4f8cff"/><circle cx="178" cy="42" r="3.5" fill="#4f8cff"/>`
  };
  const eyes = {
    Coal: `<circle cx="131" cy="88" r="5.5" fill="#1a1a2e"/><circle cx="169" cy="88" r="5.5" fill="#1a1a2e"/><circle cx="129" cy="86" r="1.8" fill="#fff"/><circle cx="167" cy="86" r="1.8" fill="#fff"/>`,
    Happy: `<path d="M123 92 Q131 80 139 92" stroke="#1a1a2e" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M161 92 Q169 80 177 92" stroke="#1a1a2e" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    Sparkle: `<ellipse cx="131" cy="89" rx="9" ry="11" fill="#2b1a40"/><ellipse cx="169" cy="89" rx="9" ry="11" fill="#2b1a40"/><circle cx="128" cy="84" r="4" fill="#fff"/><circle cx="166" cy="84" r="4" fill="#fff"/><circle cx="134" cy="94" r="2" fill="#ffd36b"/><circle cx="172" cy="94" r="2" fill="#ffd36b"/>`,
    Sleepy: `<path d="M123 88 Q131 98 139 88" stroke="#1a1a2e" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M161 88 Q169 98 177 88" stroke="#1a1a2e" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
  };
  const scarf = c => c ? `<path d="M104 140 Q150 168 196 140 L200 158 Q150 188 100 158 Z" fill="${SC[c][0]}"/><path d="M118 150 L124 166 M140 156 L145 173 M162 156 L158 173 M182 150 L176 166" stroke="${SC[c][1]}" stroke-width="3" opacity=".6"/><path d="M168 160 L186 222 L208 214 L192 156 Z" fill="${SC[c][0]}"/><path d="M176 190 L198 182 M180 205 L202 197" stroke="${SC[c][1]}" stroke-width="3" opacity=".6"/><path d="M186 222 L208 214 M190 228 L210 220" stroke="${SC[c][1]}" stroke-width="3"/>` : '';
  const extra = {
    Lantern: `<path d="M252 136 V160" stroke="#8a5a2b" stroke-width="3"/><rect x="241" y="160" width="22" height="30" rx="5" fill="#ffd36b" stroke="#6a4a22" stroke-width="3"/><rect x="238" y="156" width="28" height="7" rx="3" fill="#6a4a22"/><circle cx="252" cy="176" r="32" fill="url(#glow)"/>`,
    Gift: `<rect x="212" y="316" width="52" height="42" rx="4" fill="#e0314f"/><rect x="233" y="316" width="10" height="42" fill="#ffd36b"/><rect x="212" y="333" width="52" height="9" fill="#ffd36b"/><path d="M238 316 Q222 296 228 308 M238 316 Q254 296 248 308" stroke="#ffd36b" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    'Candy Cane': `<path d="M258 150 V108 Q258 90 242 94" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M258 150 V108 Q258 90 242 94" stroke="#e0314f" stroke-width="9" fill="none" stroke-dasharray="7 9" stroke-linecap="round"/>`,
    'Star Wand': `<path d="M258 156 L276 70" stroke="#c98c2c" stroke-width="4" stroke-linecap="round"/><polygon points="277,38 283,56 302,56 287,67 293,85 277,74 261,85 267,67 252,56 271,56" fill="#ffd36b" stroke="#fff3c4" stroke-width="2"/><circle cx="277" cy="62" r="26" fill="url(#glow)"/>`,
    Broom: `<path d="M262 330 L248 160" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/><path d="M236 330 L272 330 L282 366 L226 366 Z" fill="#d9a441"/><path d="M240 340 L238 364 M252 340 V364 M264 340 L266 364" stroke="#a87820" stroke-width="2"/>`
  };
  function draw(){
    const e = st.extra, armR = e === 'Candy Cane' || e === 'Star Wand' || e === 'Broom' || e === 'Lantern';
    svg.innerHTML = `<defs>
      <radialGradient id="sb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#e6eeff"/><stop offset="1" stop-color="#b9c8f0"/></radialGradient>
      <radialGradient id="glow"><stop offset="0" stop-color="#ffe49a" stop-opacity=".85"/><stop offset="1" stop-color="#ffe49a" stop-opacity="0"/></radialGradient>
      <linearGradient id="nose" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a3c"/><stop offset="1" stop-color="#e5651a"/></linearGradient></defs>
      <ellipse cx="150" cy="358" rx="120" ry="14" fill="#c9d6ff" opacity=".35"/>
      <path d="M96 196 L38 154 M62 168 L46 140 M62 168 L40 176" stroke="#7a4a22" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M204 196 L262 154 M238 168 L254 140 M238 168 L260 176" stroke="#7a4a22" stroke-width="6" stroke-linecap="round" fill="none"/>
      <circle cx="150" cy="282" r="84" fill="url(#sb)"/><circle cx="150" cy="188" r="64" fill="url(#sb)"/><circle cx="150" cy="100" r="50" fill="url(#sb)"/>
      <circle cx="150" cy="176" r="6" fill="#1a1a2e"/><circle cx="150" cy="200" r="6" fill="#1a1a2e"/><circle cx="150" cy="224" r="6" fill="#1a1a2e"/>
      <circle cx="116" cy="110" r="9" fill="#ff8fa8" opacity=".55"/><circle cx="184" cy="110" r="9" fill="#ff8fa8" opacity=".55"/>
      ${eyes[st.eyes]}
      <path d="M150 99 L190 108 L150 117 Z" fill="url(#nose)"/>
      <path d="M128 124 Q150 140 172 124" stroke="#1a1a2e" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${scarf(st.scarf === 'None' ? null : st.scarf)}
      ${hat[st.hat] || ''}
      ${extra[e] || ''}`;
    const bits = [st.hat !== 'None' && st.hat, st.scarf !== 'None' && st.scarf + ' scarf', st.eyes + ' eyes', st.extra !== 'None' && st.extra].filter(Boolean);
    nameEl.textContent = bits.join(' · ');
  }
  function buildPanel(){
    panel.innerHTML = '';
    Object.keys(OPT).forEach(key => {
      const g = document.createElement('div'); g.className = 'sm-group'; g.innerHTML = `<h4>${TITLES[key]}</h4>`;
      const o = document.createElement('div'); o.className = 'sm-opts';
      OPT[key].forEach(v => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'sm-opt' + (st[key] === v ? ' on' : ''); b.textContent = v; b.setAttribute('aria-pressed', st[key] === v);
        b.addEventListener('click', () => { st[key] = v; fin.hidden = true; $$('.sm-opt', o).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); draw(); const r = svg.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height * .3, 12, 'white'); });
        o.appendChild(b);
      });
      g.appendChild(o); panel.appendChild(g);
    });
  }
  $('#sm-done').addEventListener('click', () => {
    const who = userName ? `${userName}'s` : 'Your';
    fin.hidden = false; fin.textContent = `${who} snowman is ready! ⛄ ${nameEl.textContent}.`;
    const s = $('.sm-stage'); s.classList.remove('done'); void s.offsetWidth; s.classList.add('done');
    const r = svg.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 90, 'gold'); FX.show(3, false);
  });
  $('#sm-random').addEventListener('click', () => { Object.keys(OPT).forEach(k => st[k] = pick(OPT[k])); fin.hidden = true; buildPanel(); draw(); });
  $('#sm-reset').addEventListener('click', () => { st = { ...DEF }; fin.hidden = true; buildPanel(); draw(); toast('Snowman reset ↺'); });
  buildPanel(); draw();
})();

/* ======================= ACTIVITY 4 · make a wish ======================= */
(() => {
  const form = $('#wish-form2'), input = $('#wish-input2'), hintEl = $('#wish-hint'), wstar = $('#wstar'), star = $('#wish-star-3'), rev = $('#wish-reveal'), out = $('#wish-out');
  let wish = store.get('ny-wish2') || '';
  function showStar(){ wstar.hidden = false; rev.hidden = true; $('#wstar-tip').textContent = 'Tap the golden star to send your wish ✨'; }
  function reveal(){
    star.classList.remove('lit'); void star.offsetWidth; star.classList.add('lit');
    const r = star.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    FX.burst(x, y, 130, 'gold'); FX.burst(x, y, 60, 'pink'); FX.show(6, true); FX.rise(40);
    setTimeout(() => { out.textContent = '“' + wish + '”'; rev.hidden = false; rev.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); }, 900);
  }
  form.addEventListener('submit', e => {
    e.preventDefault(); const v = input.value.trim().replace(/\s+/g, ' ');
    if (!v){ hintEl.textContent = 'Whisper your wish for 2027 to the star ⭐'; return; }
    if (v.length < 3){ hintEl.textContent = 'Your wish is a little short — tell the star more ✨'; return; }
    hintEl.textContent = ''; wish = v; store.set('ny-wish2', wish); showStar();
    const r = star.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 60, 'gold');
  });
  input.addEventListener('input', () => { hintEl.textContent = ''; });
  star.addEventListener('click', () => { if (!wish) return; reveal(); });
  $('#wish-again').addEventListener('click', () => { wish = ''; store.set('ny-wish2', ''); input.value = ''; wstar.hidden = true; rev.hidden = true; input.focus(); });
  if (wish){ input.value = wish; showStar(); }
})();

/* ======================= ACTIVITY 6 · mini quiz ======================= */
(() => {
  const Q = [
    ['It is midnight on 31 December. Where would you love to be?', [['Watching fireworks from a rooftop', 'E'], ['Cozy at home with hot chocolate and people I love', 'S'], ['Writing my dreams in a notebook under the stars', 'D']], 'What a lovely picture! ✨'],
    ['What would make the first morning of 2027 perfect?', [['A sunrise walk somewhere new', 'E'], ['A slow breakfast and my favourite song', 'S'], ['A big, bold plan for the year', 'D']], 'Beautiful choice — mornings like that stay with us 🌅'],
    ['Which one feels most like happiness to you?', [['Laughing until my cheeks hurt', 'S'], ['Reaching a goal I worked hard for', 'D'], ['Discovering something I have never seen', 'E']], 'Happiness looks good on you 💛'],
    ['A new beginning starts with…', [['One brave first step', 'E'], ['Believing it is possible', 'D'], ['Letting go of what is heavy', 'S']], 'Wise words. Remember them in March! 🌸'],
    ['Pick your New Year sparkle:', [['A shooting star', 'D'], ['A golden firework', 'E'], ['A candle in the window', 'S']], 'Sparkly! Your year is already glowing ⭐']
  ];
  const R = {
    D: ['A Dreamer Star ✨', 'You see possibilities where others see empty sky. 2027 is the year your biggest dreams stop waiting and start walking. Keep your head in the stars and your feet moving!'],
    S: ['A Sunshine Heart ☀️', 'You turn every room warm and every day brighter. 2027 will be full of cozy moments, loyal people and laughter that you share generously.'],
    E: ['A Brave Explorer 🧭', 'You were born for new roads and new beginnings. 2027 has adventures waiting — say yes to the unknown and the world will say yes back.']
  };
  const text = $('#q-text'), opts = $('#q-opts'), fb = $('#q-fb'), next = $('#q-next'), cnt = $('#q-count'), prog = $('#q-prog'), main = $('#q-main'), res = $('#q-result');
  let n = 0, score = { D: 0, S: 0, E: 0 };
  function show(){
    const q = Q[n]; cnt.textContent = `Question ${n + 1} of ${Q.length}`; prog.style.width = (n / Q.length * 100) + '%';
    text.textContent = q[0]; fb.textContent = ''; next.hidden = true; opts.innerHTML = '';
    q[1].forEach(([label, key]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'q-opt'; b.textContent = label;
      b.addEventListener('click', () => {
        $$('.q-opt', opts).forEach(x => { x.disabled = true; if (x !== b) x.classList.add('faded'); }); b.classList.add('picked'); score[key]++;
        fb.textContent = q[2]; next.hidden = false; next.textContent = n === Q.length - 1 ? 'See my result ✨' : 'Next ▶';
        const r = b.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 30, 'gold');
      });
      opts.appendChild(b);
    });
  }
  next.addEventListener('click', () => {
    if (n < Q.length - 1){ n++; show(); return; }
    prog.style.width = '100%'; main.hidden = true; res.hidden = false; cnt.textContent = 'All done! 🎉';
    const best = Object.keys(score).sort((a, b) => score[b] - score[a])[0]; $('#r-title').textContent = R[best][0]; $('#r-text').textContent = (userName ? userName + ', ' : '') + R[best][1].charAt(0).toLowerCase() + R[best][1].slice(1);
    if (!userName) $('#r-text').textContent = R[best][1];
    FX.show(5, true);
  });
  $('#q-again').addEventListener('click', () => { n = 0; score = { D: 0, S: 0, E: 0 }; res.hidden = true; main.hidden = false; show(); });
  show();
})();

/* press sparkle on buttons */
document.addEventListener('pointerdown', e => { const b = e.target.closest('.cta, .ghost'); if (b) FX.burst(e.clientX, e.clientY, 16); });

/* ======================= gentle parallax ======================= */
(() => {
  if (reduce) return;
  const hero = $('#home'), g = $('.art-girl'), t = $('.art-tree'), v = $('.art-village'); let tx = 0, ty = 0, cx = 0, cy = 0, inView = true;
  new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) requestAnimationFrame(loop); }).observe(hero);
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  function loop(){
    if (!inView) return; requestAnimationFrame(loop);
    cx += (tx - cx) * .06; cy += (ty - cy) * .06; const tm = performance.now() / 1000, sy = Math.min(scrollY, 600) * .06;
    g.style.transform = `translate3d(${(cx * -14 + Math.sin(tm * .4) * 3).toFixed(1)}px,${(cy * -8 + sy).toFixed(1)}px,0)`;
    t.style.transform = `translate3d(${(cx * 20).toFixed(1)}px,${(cy * 10 + sy * 1.4).toFixed(1)}px,0)`;
    v.style.transform = `translate3d(${(cx * -6).toFixed(1)}px,${(cy * -3 + sy * .5).toFixed(1)}px,0)`;
  }
})();
})();
