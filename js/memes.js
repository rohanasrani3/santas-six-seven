/* Memes. Recreated meme formats and references, drawn with emoji and CSS (no borrowed images):
   Italian-brainrot cameos flying through the sky, meme death screens, fake error pop-ups,
   a subscribe button that clicks itself, giant emoji zooms and a breaking-news ticker. */
(function (S) {
  'use strict';

  const settings = S.settings;
  const on = () => settings.brainrot !== 'off';
  const max = () => settings.brainrot === 'max';
  const H = 600;
  const rand = (a, b) => a + Math.random() * (b - a);
  const choice = (a) => a[Math.floor(Math.random() * a.length)];

  const layer = document.getElementById('memes');
  const deathEl = document.getElementById('death-meme');
  const tickerEl = document.getElementById('ticker');
  const canvas = document.getElementById('game');

  // ---------- cameos (drawn on the game canvas, harmless) ----------
  // parts: [emoji, dx, dy, size, rotation]
  const CAMEOS = {
    bombardiro: { label: 'BOMBARDIRO CROCODILO', parts: [['✈️', 0, 0, 74, 0], ['🐊', -6, -24, 46, 0]], path: 'fly', speed: 240, y: [70, 170], drops: true },
    tralalero: { label: 'TRALALERO TRALALA', parts: [['👟', -16, 28, 28, 0], ['👟', 16, 28, 28, 0], ['🦈', 0, 0, 64, 0]], path: 'hop', speed: 170, y: [H - 190, H - 150] },
    tungtung: { label: 'TUNG TUNG TUNG SAHUR', parts: [['🪵', 0, 0, 62, -1.57], ['🏏', 26, -6, 38, 0.6]], path: 'hop', speed: 150, y: [H - 190, H - 160], sfx: 'tung' },
    ballerina: { label: 'BALLERINA CAPPUCCINA', parts: [['🩰', 0, 30, 30, 0], ['☕', 0, 0, 52, 0]], path: 'spin', speed: 190, y: [140, 260] },
    lirili: { label: 'LIRILÌ LARILÀ', parts: [['🩴', -10, 32, 22, 0], ['🐘', 0, 0, 62, 0], ['🌵', 4, -34, 34, 0]], path: 'walk', speed: 110, y: [H - 175, H - 160] },
    chimpanzini: { label: 'CHIMPANZINI BANANINI', parts: [['🍌', 0, 0, 64, 0.35], ['🐒', 2, -8, 38, 0]], path: 'hop', speed: 185, y: [H - 200, H - 160] },
  };
  let cameos = [], bombs = [];
  let nextCameo = 12, frenzyAcc = 0, clock = 0;

  function spawnCameo(key) {
    const g = S.gfx;
    if (!g) return;
    key = key || choice(Object.keys(CAMEOS));
    const c = CAMEOS[key];
    cameos.push({ key, c, x: g.W + 90, y0: rand(c.y[0], c.y[1]), t: rand(0, 3), dropT: 0.6 });
    if (c.sfx) for (let i = 0; i < 3; i++) setTimeout(() => S.audio.sfx(c.sfx), 120 + i * 260);
    if (Math.random() < 0.35 && S.elf.L.cameo[key]) {
      S.elf.say(S.elf.L.cameo[key], { low: true });
      S.elf.react('cameo');
    }
  }

  function update(dt, state, frenzy) {
    clock += dt;
    const playing = state === 'playing';
    if (on() && (playing || state === 'home')) {
      nextCameo -= dt;
      if (frenzy) {
        frenzyAcc += dt;
        if (frenzyAcc > 1.3) { frenzyAcc = 0; spawnCameo(); }
      }
      if (nextCameo <= 0) {
        spawnCameo();
        nextCameo = state === 'home' ? rand(14, 22) : max() ? rand(7, 12) : rand(15, 24);
      }
    }
    for (const m of cameos) {
      m.t += dt;
      m.x -= m.c.speed * dt;
      if (m.c.drops) {
        m.dropT -= dt;
        if (m.dropT <= 0 && m.x > 60) { m.dropT = rand(0.7, 1.2); bombs.push({ x: m.x, y: cameoY(m) + 20, vy: 40 }); if (on()) S.audio.sfx('bomb'); }
      }
    }
    cameos = cameos.filter((m) => m.x > -160);
    for (const b of bombs) {
      b.vy += 500 * dt;
      b.y += b.vy * dt;
      b.x -= 60 * dt;
      if (b.y > H - 60 && !b.done) {
        b.done = true;
        if (S.gfx) S.gfx.burst(b.x, H - 60, ['💥', '✨', '🎄'], 7, 220);
      }
    }
    bombs = bombs.filter((b) => !b.done);
    if (playing) tickPlaying(dt, frenzy);
  }

  function cameoY(m) {
    const p = m.c.path;
    if (p === 'fly') return m.y0 + Math.sin(m.t * 2) * 12;
    if (p === 'hop') return m.y0 - Math.abs(Math.sin(m.t * 4.5)) * 46;
    if (p === 'walk') return m.y0 - Math.abs(Math.sin(m.t * 6)) * 5;
    return m.y0 + Math.sin(m.t * 3) * 20;
  }

  function draw(ctx) {
    const g = S.gfx;
    if (!g || (!cameos.length && !bombs.length)) return;
    ctx.save();
    for (const m of cameos) {
      const y = cameoY(m);
      const spin = m.c.path === 'spin' ? m.t * 6 : 0;
      const tilt = m.c.path === 'hop' ? Math.sin(m.t * 9) * 0.15 : 0;
      ctx.save();
      ctx.translate(m.x, y);
      if (spin) ctx.rotate(Math.sin(spin) * 0.5);
      if (tilt) ctx.rotate(tilt);
      for (const [e, dx, dy, size, r] of m.c.parts) g.drawEmoji(e, dx, dy, size, r);
      ctx.restore();
      ctx.font = '18px Anton, Impact, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = '#000';
      ctx.strokeText(m.c.label, m.x, y - 58);
      ctx.fillStyle = '#fff';
      ctx.fillText(m.c.label, m.x, y - 58);
    }
    for (const b of bombs) g.drawEmoji('💣', b.x, b.y, 26, b.vy * 0.002);
    ctx.restore();
  }

  // ---------- DOM memes ----------
  const POPUPS = [
    ['six_seven.exe', 'six_seven.exe has stopped responding.'],
    ['Aura Monitor', 'Low aura warning: 12% remaining.'],
    ['Notifications', 'Your brain has 67 unread notifications.'],
    ['Error 67', 'The number 6 was followed by 7. This is not a drill.'],
    ['ohio.dll', 'ohio.dll could not be found. Searching Ohio…'],
    ['skibidi.sys', 'skibidi.sys failed to load. Continuing anyway.'],
    ['Rizz Manager', 'Rizz buffer overflow. Please close 3 tabs of rizz.'],
    ['Attention', 'Attention span not found. Retry? (it will not help)'],
    ['North Pole IT', 'Have you tried turning Santa off and on again?'],
    ['Jeff.exe', 'Jeff is not responding. Jeff has never responded.'],
  ];
  function popup() {
    if (!max()) return;
    const [title, msg] = choice(POPUPS);
    const el = document.createElement('div');
    el.className = 'meme-win';
    el.style.left = rand(8, 58) + '%';
    el.style.top = rand(14, 56) + '%';
    el.innerHTML = '<div class="mw-bar"><span></span><i>✕</i></div><div class="mw-body"><b>⚠️</b><p></p></div><div class="mw-btns"><span>OK</span><span>Also OK</span></div>';
    el.querySelector('.mw-bar span').textContent = title;
    el.querySelector('p').textContent = msg;
    layer.appendChild(el);
    S.audio.sfx('error');
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3000);
  }

  function subscribe() {
    if (!on()) return;
    const el = document.createElement('div');
    el.className = 'meme-sub';
    el.innerHTML = '<div class="ms-btn">SUBSCRIBE 🔔</div><div class="ms-cursor">👆</div>';
    el.style.left = rand(30, 55) + '%';
    layer.appendChild(el);
    setTimeout(() => { el.classList.add('clicked'); el.querySelector('.ms-btn').textContent = 'SUBSCRIBED ✓'; S.audio.sfx('ding'); }, 1100);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3100);
    if (Math.random() < 0.4) S.elf.say(S.elf.L.subscribe, { low: true });
  }

  const BIG = ['🤨', '🗿', '💀', '😭', '🥶', '😳', '🔥', '🤯'];
  function bigEmoji(e) {
    if (!on()) return;
    const el = document.createElement('div');
    el.className = 'meme-big';
    el.textContent = e || choice(BIG);
    el.style.left = choice([rand(4, 22), rand(64, 80)]) + '%';
    el.style.top = rand(18, 48) + '%';
    layer.appendChild(el);
    S.audio.sfx('boom');
    S.rot.punch(0.05);
    setTimeout(() => el.remove(), 1300);
  }

  // ---------- death screens ----------
  const DEATHS = ['wasted', 'tbc', 'mission', 'died', 'ohio'];
  function deathScreen() {
    clearDeath();
    if (!on()) return;
    const kind = choice(DEATHS);
    deathEl.className = 'death-meme dm-' + kind;
    deathEl.innerHTML = {
      wasted: '<div class="dm-text">WASTED</div>',
      tbc: '<div class="dm-arrow">TO BE CONTINUED</div>',
      mission: '<div class="dm-text">MISSION FAILED</div><div class="dm-sub">we\'ll get em next time</div>',
      died: '<div class="dm-band"><span>YOU DIED</span></div>',
      ohio: '<div class="dm-text">ONLY IN OHIO 🌽</div>',
    }[kind];
    canvas.classList.add(kind === 'tbc' || kind === 'ohio' ? 'sepia' : 'gray');
    if (kind === 'tbc') S.audio.sfx('scratch');
  }
  function clearDeath() {
    deathEl.className = 'death-meme hidden';
    deathEl.innerHTML = '';
    canvas.classList.remove('sepia', 'gray');
  }

  // ---------- breaking news ticker (home) ----------
  const NEWS = [
    'BREAKING: local elf demands raise, receives sticker',
    '67 STOCK 📈 UP 6.7% AFTER STRONG Q4',
    'scientists confirm 6 still comes before 7',
    'santa\'s sleigh fails its MOT for the 67th year running',
    'reindeer union strikes over "six seven" chants',
    'ohio declares 67 a public holiday',
    'tung tung tung sahur spotted near the north pole',
    'global aura levels at all-time low',
    'ege still has not explained the wishlist',
    'crocodile airline BOMBARDIRO announces christmas routes',
    'chimney accidents up 670% this season',
    'experts: "just don\'t touch the gold ones"',
    'jeff\'s mug confirmed to say WHY',
  ];
  function ticker(show) {
    if (!show || !on()) { tickerEl.classList.add('hidden'); return; }
    if (!tickerEl.dataset.built) {
      const items = NEWS.concat(NEWS).map((n) => `<span>${n}</span>`).join('<b>◆</b>');
      tickerEl.innerHTML = `<em>BREAKING</em><div class="tk-track">${items}</div>`;
      tickerEl.dataset.built = '1';
    }
    tickerEl.classList.remove('hidden');
  }

  // ---------- scheduling during play ----------
  let popT = 12, subT = 25, bigT = 9, frenzyBig = 0, frenzyPop = 0;
  function tickPlaying(dt, frenzy) {
    if (!on()) return;
    if (frenzy) {
      frenzyBig -= dt; frenzyPop -= dt;
      if (frenzyBig <= 0) { frenzyBig = 1.4; bigEmoji(); }
      if (max() && frenzyPop <= 0) { frenzyPop = 1.8; popup(); }
      return;
    }
    if (max()) {
      popT -= dt;
      if (popT <= 0) { popT = rand(10, 16); popup(); }
      bigT -= dt;
      if (bigT <= 0) { bigT = rand(8, 14); bigEmoji(); }
    }
    subT -= dt;
    if (subT <= 0) { subT = max() ? rand(25, 35) : rand(45, 70); subscribe(); }
  }
  function resetRun() {
    cameos = []; bombs = []; nextCameo = rand(6, 10);
    popT = rand(8, 12); subT = rand(18, 28); bigT = rand(6, 10);
    layer.innerHTML = '';
    clearDeath();
  }

  S.onSettings((s, patch) => { if ('brainrot' in patch) { ticker(S.game && S.game.state === 'home'); if (!on()) { cameos = []; layer.innerHTML = ''; } } });

  S.memes = { update, draw, spawnCameo, popup, subscribe, bigEmoji, deathScreen, clearDeath, ticker, resetRun, CAMEOS };
})(window.S67);
