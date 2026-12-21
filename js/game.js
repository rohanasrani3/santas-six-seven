/* Santa's Six-Seven: the game itself. Steer with 6 and 7 (or your hands). */
(function (S) {
  'use strict';

  // ---------- constants ----------
  const H = 600;
  const MIN_W = 480;
  const GROUND = 46;
  const PLAYER_X = 120;
  const GRAVITY = 430;
  const THRUST = 2300;
  const DRAG = 4.2;
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

  const DIFF = {
    chill: { base: 200, ramp: 3.6, cap: 370, gapLo: 440, gapHi: 600, gapMin: 0.72, hearts: 4, airBase: 0.24, airRamp: 170, shrink: 5 },
    normal: { base: 225, ramp: 5, cap: 430, gapLo: 405, gapHi: 560, gapMin: 0.68, hearts: 3, airBase: 0.27, airRamp: 135, shrink: 2 },
    sweaty: { base: 260, ramp: 7.5, cap: 520, gapLo: 360, gapHi: 515, gapMin: 0.62, hearts: 1, airBase: 0.3, airRamp: 110, shrink: 0 },
  };
  const POWERS = {
    magnet: { icon: '🧲', dur: 7, color: '#ff6b6b' },
    shield: { icon: '🛡️', dur: 0, color: '#6be0ff' },
    heart: { icon: '❤️', dur: 0, color: '#ff4d6d' },
    frenzy: { icon: '🌀', dur: 6.7, color: '#c77dff' },
  };
  const EVENTS = {
    storm: { name: '🎁 PRESENT STORM', dur: 8 },
    silent: { name: '🌙 SILENT NIGHT', dur: 11 },
    birds: { name: '🐦 BIRD MIGRATION', dur: 7 },
  };

  // ---------- dom ----------
  const $ = (s) => document.querySelector(s);
  const stage = $('#stage');
  const canvas = $('#game');
  const ctx = canvas.getContext('2d');
  const hud = {
    root: $('#hud'), score: $('#hud-score'), mult: $('#hud-mult'), hearts: $('#hud-hearts'),
    aura: $('#hud-aura'), powers: $('#hud-powers'), event: $('#hud-event'), eventName: $('#hud-event-name'), eventFill: $('#hud-event-fill'),
    combo: $('#hud-combo'), camHint: $('#cam-hint'),
  };
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (isTouch) document.body.classList.add('is-touch');
  const reduceMotion = S.reduceMotion;
  const settings = S.settings;
  const store = S.store;
  const audio = S.audio, elf = S.elf, rot = S.rot, ach = S.ach;

  // ---------- helpers ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const grow = (b, n) => ({ x: b.x - n, y: b.y - n, w: b.w + n * 2, h: b.h + n * 2 });
  const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  // ---------- layout ----------
  let W = 800, scale = 1, dpr = 1, skyGrad = null, stageLeft = 0, stageTop = 0;

  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    let s = vh / H;
    let w = vw / s;
    if (w < MIN_W) { s = vw / MIN_W; w = MIN_W; }
    W = Math.round(w);
    scale = s;
    const cssW = W * s, cssH = H * s;
    stage.style.width = cssW + 'px';
    stage.style.height = cssH + 'px';
    stage.style.left = (vw - cssW) / 2 + 'px';
    let top = (vh - cssH) / 2;
    if (isTouch && vh - cssH > 150) top = Math.max(0, (vh - cssH - 140) / 2);
    stage.style.top = top + 'px';
    stageLeft = (vw - cssW) / 2; stageTop = top;
    document.body.classList.toggle('small-stage', cssW < 760 || cssH < 480);
    document.body.classList.toggle('tiny-stage', cssW < 560);
    document.body.classList.toggle('mid-stage', cssW < 1100);
    dpr = settings.retro ? 0.3 : Math.min(window.devicePixelRatio || 1, 2);
    canvas.classList.toggle('retro', !!settings.retro);
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));
    skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, '#050a1f');
    skyGrad.addColorStop(0.5, '#121e4a');
    skyGrad.addColorStop(1, '#2d3f7e');
    buildStars();
  }
  S.onSettings((s, patch) => { if ('retro' in patch) resize(); });

  // ---------- emoji sprites ----------
  const spriteCache = new Map();
  function sprite(e) {
    let c = spriteCache.get(e);
    if (c) return c;
    const size = 128;
    c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.font = `${size * 0.8}px ${EMOJI_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(e, size / 2, size / 2 + size * 0.05);
    spriteCache.set(e, c);
    return c;
  }
  function drawEmoji(e, x, y, s, r) {
    const img = sprite(e);
    if (r) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(r);
      ctx.drawImage(img, -s / 2, -s / 2, s, s);
      ctx.restore();
    } else ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
  }

  // ---------- scenery ----------
  let stars = [];
  function buildStars() {
    stars = [];
    for (let i = 0; i < Math.round(W / 8); i++) stars.push({ x: rand(0, W), y: rand(0, H * 0.55), r: rand(0.6, 1.9), tw: rand(0, 6) });
  }
  const snow = [];
  for (let i = 0; i < (reduceMotion ? 35 : 120); i++) snow.push({ x: rand(0, 1800), y: rand(0, H), r: rand(1, 3.2), vy: rand(18, 55), sway: rand(0, 6) });

  let scrollX = 0;
  let moonClicks = 0, moon67 = store.get('moon67', false);
  const MOON = () => (W < 700 ? { x: W - 70, y: 120, r: 30 } : { x: W - 160, y: 108, r: 38 });

  const hillY = (x, base, a1, f1, a2, f2) => base + Math.sin(x * f1) * a1 + Math.sin(x * f2 + 1.7) * a2;
  function drawHills(off, base, a1, f1, a2, f2, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-20, H);
    for (let x = -20; x <= W + 20; x += 10) ctx.lineTo(x, hillY(x + off, base, a1, f1, a2, f2));
    ctx.lineTo(W + 20, H);
    ctx.closePath();
    ctx.fill();
  }
  function drawHouses(off, base, a1, f1, a2, f2) {
    const spacing = 230;
    for (let i = Math.floor(off / spacing) - 1; i <= Math.ceil((off + W) / spacing) + 1; i++) {
      if (hash(i) < 0.35) continue;
      const wx = i * spacing + hash(i + 7) * 90, x = wx - off, y = hillY(wx, base, a1, f1, a2, f2) + 6;
      const w = 34 + hash(i + 3) * 22, h = 24 + hash(i + 5) * 14;
      ctx.fillStyle = '#17214a';
      ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.beginPath(); ctx.moveTo(x - w / 2 - 5, y - h); ctx.lineTo(x, y - h - 18); ctx.lineTo(x + w / 2 + 5, y - h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(238,243,255,.85)';
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 6, y - h + 1); ctx.lineTo(x, y - h - 19); ctx.lineTo(x + w / 2 + 6, y - h + 1);
      ctx.lineTo(x + w / 2 - 2, y - h - 2); ctx.lineTo(x, y - h - 14); ctx.lineTo(x - w / 2 + 2, y - h - 2);
      ctx.closePath(); ctx.fill();
      const lit = hash(i + 11) > 0.3;
      ctx.fillStyle = lit ? '#ffd66b' : '#2a3566';
      ctx.fillRect(x - 5, y - h + 7, 10, 9);
      if (lit) { ctx.fillStyle = 'rgba(255,214,107,.18)'; ctx.fillRect(x - 10, y - h + 2, 20, 19); }
    }
  }
  function drawTrees(off, base) {
    const spacing = 70;
    ctx.fillStyle = '#121a3d';
    for (let i = Math.floor(off / spacing) - 1; i <= Math.ceil((off + W) / spacing) + 1; i++) {
      if (hash(i * 3.1) < 0.45) continue;
      const x = i * spacing + hash(i + 2) * 40 - off, h = 34 + hash(i + 9) * 40, y = base + hash(i + 4) * 8;
      ctx.beginPath();
      ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.32, y); ctx.lineTo(x - h * 0.32, y); ctx.closePath();
      ctx.fill();
    }
  }
  function drawAurora(now) {
    if (reduceMotion) return;
    for (let b = 0; b < 3; b++) {
      const g = ctx.createLinearGradient(0, 60, 0, 260);
      const hue = b === 1 ? '120,255,200' : b === 2 ? '160,140,255' : '90,240,170';
      g.addColorStop(0, `rgba(${hue},0)`);
      g.addColorStop(0.5, `rgba(${hue},0.08)`);
      g.addColorStop(1, `rgba(${hue},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      const ph = now * 0.00025 + b * 2.1;
      ctx.moveTo(-20, 260);
      for (let x = -20; x <= W + 20; x += 30) ctx.lineTo(x, 130 + b * 28 + Math.sin(x * 0.004 + ph) * 34 + Math.sin(x * 0.011 - ph * 1.7) * 12);
      ctx.lineTo(W + 20, 260);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBackground(now) {
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-W, -H, W * 3, H * 3);
    for (const s of stars) {
      ctx.globalAlpha = reduceMotion ? 0.8 : 0.45 + 0.45 * Math.sin(now * 0.002 + s.tw);
      ctx.fillStyle = '#fff';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
    drawAurora(now);

    const m = MOON();
    const glow = ctx.createRadialGradient(m.x, m.y, 20, m.x, m.y, 120);
    glow.addColorStop(0, 'rgba(255,245,210,.35)');
    glow.addColorStop(1, 'rgba(255,245,210,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(m.x - 120, m.y - 120, 240, 240);
    ctx.fillStyle = moon67 ? '#ffe38a' : '#fff6d8';
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    if (moon67) {
      ctx.fillStyle = '#c98a10';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('67', m.x, m.y + 2);
    } else {
      ctx.fillStyle = 'rgba(200,190,160,.35)';
      ctx.beginPath(); ctx.arc(m.x - 11, m.y - 9, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(m.x + 13, m.y + 11, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(m.x + 8, m.y - 16, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    const farOff = scrollX * 0.12, midOff = scrollX * 0.3;
    drawHills(farOff, H - 180, 26, 0.0035, 14, 0.009, '#18245a');
    drawHills(midOff, H - 118, 18, 0.005, 10, 0.013, '#22316b');
    drawHouses(midOff, H - 118, 18, 0.005, 10, 0.013);
    drawTrees(scrollX * 0.55, H - GROUND + 4);
  }

  function drawGround() {
    const top = H - GROUND;
    ctx.fillStyle = '#e4ecfd';
    ctx.beginPath();
    ctx.moveTo(-20, H);
    for (let x = -20; x <= W + 20; x += 12) ctx.lineTo(x, top + Math.sin((x + scrollX) * 0.03) * 3);
    ctx.lineTo(W + 20, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#bccbee';
    ctx.fillRect(-20, H - 12, W + 40, 12);
  }

  function updateSnow(dt, speed, heavy) {
    for (const f of snow) {
      f.y += f.vy * dt * (heavy ? 1.6 : 1);
      f.x -= (speed * 0.25 + 12) * dt;
      f.sway += dt;
      if (f.y > H) { f.y = -5; f.x = rand(0, W + 200); }
      if (f.x < -10) f.x = W + rand(0, 200);
    }
  }
  function drawSnow() {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of snow) {
      if (f.x > W + 10) continue;
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(f.sway) * 6, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- state ----------
  let state = 'home'; // home | playing | dying | over | card | paused
  let stateAt = 0;
  const player = { x: PLAYER_X, y: H * 0.42, vy: 0, rot: 0 };
  let obstacles = [], pickups = [], particles = [];
  let D = DIFF.chill;
  let score, t, distSinceSpawn, nextGap, lastGoldenT, wonThisRun, nextMilestone, speedBonus;
  let hearts, maxHearts, invuln, shield, magnetT, frenzyT, combo, comboT, maxCombo, aura, nearCount;
  let ev = null, nextEventAt = 30, nextPowerAt = 12, usedCam = false, camAchDone = false;
  let shake = 0, dyingT = 0, trailT = 0, deathCause = 'chimney';
  let shades = 0, shadesDrop = 0, hurtT = 0, frenzyCapT = 0, camTargetY = null;
  let wave = false;
  let best = store.get('best', 0), bestWave = store.get('bestWave', 0);
  let deaths = store.get('deaths', 0), revealed = store.get('revealed', false);
  const keys = { up: false, down: false };
  const held = { 6: false, 7: false };

  function setState(s) {
    state = s;
    stateAt = performance.now();
    document.body.dataset.state = s;
  }

  function resetRun() {
    D = DIFF[settings.difficulty] || DIFF.chill;
    player.y = H * 0.42; player.vy = 0; player.rot = 0;
    obstacles = []; pickups = [];
    particles = particles.filter((p) => p.kind === 'confetti');
    score = 0; t = 0; distSinceSpawn = 0; nextGap = 340; lastGoldenT = 0;
    wonThisRun = false; nextMilestone = 134; speedBonus = 0;
    hearts = maxHearts = D.hearts; invuln = 0; shield = 0; magnetT = 0; frenzyT = 0;
    combo = 0; comboT = 0; maxCombo = 0; aura = 0; nearCount = 0;
    ev = null; nextEventAt = rand(26, 32); nextPowerAt = rand(9, 13); usedCam = false; camAchDone = false;
    shades = 0; shadesDrop = 0; hurtT = 0; frenzyCapT = 0; camTargetY = null;
    if (S.memes) S.memes.resetRun();
  }

  function start() {
    audio.unlock();
    clearTimeout(homeTimer); homeBuf = '';
    resetRun();
    setState('playing');
    S.ui.showPlaying();
    elf.setMode('dock');
    elf.hide();
    setTimeout(() => { if (state === 'playing') { elf.line('start'); elf.react('start'); } }, 400);
    S.memes.ticker(false);
    rot.startRun();
    audio.setRate(1);
    audio.play('jingle');
    spawnPresents(W * 0.62);
    ach.unlock('first');
    if (settings.brainrot === 'max') ach.unlock('lobotomy');
    updateHud();
    canvas.classList.remove('frenzy', 'silent');
  }

  function goHome() {
    setState('home');
    obstacles = []; pickups = [];
    rot.endRun();
    audio.setRate(1);
    audio.play('silent');
    canvas.classList.remove('frenzy', 'silent');
    elf.setMode('big');
    S.ui.showHome();
    S.memes.clearDeath();
    S.memes.ticker(true);
    setTimeout(() => elf.react('hello'), 300);
  }

  // ---------- HUD ----------
  let lastHud = '';
  function updateHud() {
    const mult = comboMult();
    const heartsHtml = '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(Math.max(0, maxHearts - hearts)) + (shield ? '🛡️' : '');
    const powers = (magnetT > 0 ? `<span>🧲 ${Math.ceil(magnetT)}</span>` : '') + (frenzyT > 0 ? `<span>🌀 ${frenzyT.toFixed(1)}</span>` : '');
    const key = [score, mult, heartsHtml, Math.round(aura), powers, combo].join('|');
    if (key === lastHud) return;
    lastHud = key;
    hud.score.textContent = score;
    hud.mult.textContent = mult > 1 ? `x${mult}` : '';
    hud.mult.classList.toggle('hidden', mult <= 1);
    hud.hearts.textContent = heartsHtml;
    hud.aura.textContent = fmt(aura);
    hud.powers.innerHTML = powers;
    hud.combo.textContent = combo >= 3 ? `combo ${combo}` : '';
  }

  function comboMult() { return combo >= 20 ? 3 : combo >= 7 ? 2 : 1; }

  // ---------- spawning ----------
  function currentSpeed() {
    let s = Math.min(D.cap, D.base + t * D.ramp) + speedBonus;
    if (ev && ev.kind === 'silent') s *= 0.85;
    return s;
  }
  function computeGap() {
    const f = Math.max(D.gapMin, 1 - t / 80);
    let g = rand(D.gapLo * f, D.gapHi * f);
    if (ev && ev.kind === 'birds') g *= 0.8;
    return g;
  }

  function spawnBird(x, y, extra) {
    obstacles.push({ kind: 'bird', x, y, baseY: y, phase: rand(0, 6), extra: extra == null ? rand(25, 60) : extra });
  }

  function spawn() {
    const x = W + 60;
    const groundTop = H - GROUND;
    const kind = ev && ev.kind;

    if (frenzyT > 0) {
      // frenzy: no obstacles, only gold
    } else if (kind === 'storm' && Math.random() < 0.6) {
      // storm: mostly presents
    } else if (kind === 'birds') {
      const y = rand(90, groundTop - 150);
      const extra = rand(20, 45);
      spawnBird(x, y, extra);
      if (Math.random() < 0.7) { spawnBird(x + 46, y - 38, extra); spawnBird(x + 46, y + 38, extra); }
    } else {
      const airChance = kind === 'silent' ? 0 : Math.min(0.48, D.airBase + t / D.airRamp);
      if (Math.random() < airChance) {
        const y = rand(70, groundTop - 110);
        if (Math.random() < 0.72) spawnBird(x, y);
        else obstacles.push({ kind: 'storm', x, y, baseY: y, phase: 0, extra: 0 });
      } else {
        const maxH = groundTop - 220;
        const h = rand(80, Math.min(maxH, 150 + t * 4.5));
        const ch = { kind: 'chimney', x, w: 62, h, top: groundTop - h, smoke: rand(0, 6) };
        obstacles.push(ch);
        if (t > 20 && kind !== 'silent' && Math.random() < Math.min(0.35, (t - 20) / 60)) {
          const yMax = ch.top - 185;
          if (yMax > 70) spawnBird(x + 10, rand(70, yMax), 0);
        }
      }
    }

    nextGap = computeGap();
    spawnPresents(x + nextGap * rand(0.42, 0.58));
    if (kind === 'storm') spawnPresents(x + nextGap * rand(0.15, 0.25));
  }

  function spawnPresents(x) {
    const groundTop = H - GROUND;
    if (t >= nextPowerAt && frenzyT <= 0) {
      nextPowerAt = t + rand(12, 17);
      const pool = ['magnet', 'magnet', 'shield', 'shield', 'frenzy', 'frenzy'];
      if (hearts < maxHearts) pool.push('heart', 'heart', 'heart');
      pickups.push({ kind: 'power', power: choice(pool), x, y: rand(100, groundTop - 100), bob: rand(0, 6) });
      return;
    }
    if (frenzyT > 0 || (t - lastGoldenT > 7 && Math.random() < 0.28)) {
      if (frenzyT <= 0) lastGoldenT = t;
      pickups.push({ kind: 'golden', x, y: rand(90, groundTop - 90), bob: rand(0, 6) });
      return;
    }
    const storm = ev && ev.kind === 'storm';
    const n = storm ? 3 : Math.random() < 0.3 ? 1 : (Math.random() < 0.5 ? 2 : 3);
    const y = rand(85, groundTop - 85), dy = rand(-35, 35);
    for (let i = 0; i < n; i++) {
      const off = i - (n - 1) / 2;
      pickups.push({ kind: 'present', x: x + off * 50, y: clamp(y + off * dy, 70, groundTop - 60), bob: rand(0, 6) });
    }
  }

  // ---------- hitboxes ----------
  function playerBox() { const s = D.shrink; return { x: player.x - 22 + s, y: player.y - 20 + s, w: 44 - s * 2, h: 44 - s * 2 }; }
  function obstacleBox(o) {
    if (o.kind === 'chimney') return { x: o.x - o.w / 2 + 3, y: o.top - 10, w: o.w - 6, h: H };
    if (o.kind === 'bird') return { x: o.x - 16, y: o.y - 13, w: 32, h: 26 };
    return { x: o.x - 25, y: o.y - 17, w: 50, h: 36 };
  }
  function pickupBox(p) {
    if (p.kind === 'golden') return { x: p.x - 24, y: p.y - 20, w: 48, h: 40 };
    if (p.kind === 'power') return { x: p.x - 24, y: p.y - 24, w: 48, h: 48 };
    return { x: p.x - 17, y: p.y - 17, w: 34, h: 34 };
  }

  // ---------- particles ----------
  function popText(x, y, text, color, size) {
    particles.push({ kind: 'text', x, y, vx: 0, vy: -70, g: 0, life: 0.9, max: 0.9, text, color, size: size || 22 });
  }
  function burst(x, y, emojis, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(speed * 0.4, speed);
      particles.push({ kind: 'emoji', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 420, life: rand(0.6, 1.1), max: 1.1, e: emojis[i % emojis.length], size: rand(14, 26), rot: rand(0, 6), vr: rand(-6, 6) });
    }
  }
  function emojiRain(emojis, n) {
    for (let i = 0; i < (reduceMotion ? Math.ceil(n / 3) : n); i++) {
      particles.push({ kind: 'confetti', x: rand(0, W), y: rand(-H * 0.6, -10), vx: rand(-40, 40), vy: rand(120, 260), g: 60, life: 4, max: 4, e: choice(emojis), size: rand(20, 36), rot: rand(0, 6), vr: rand(-3, 3) });
    }
  }
  function updateParticles(dt) {
    for (const p of particles) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.rot != null) p.rot += p.vr * dt;
    }
    particles = particles.filter((p) => p.life > 0 && p.y < H + 60);
  }
  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / (p.kind === 'confetti' ? 1.2 : p.max), 0, 1);
      if (p.kind === 'text') {
        ctx.font = `900 ${p.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.5)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.kind === 'dot') {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      } else drawEmoji(p.e, p.x, p.y, p.size, p.rot);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- gameplay ----------
  function collect(p) {
    p.taken = true;
    rot.feedAttention(8);
    if (p.kind === 'present') {
      combo++; comboT = 2.4; maxCombo = Math.max(maxCombo, combo);
      const pts = comboMult() * (ev && ev.kind === 'silent' ? 2 : 1);
      score += pts;
      popText(p.x, p.y - 10, '+' + pts, pts > 1 ? '#ffcf3f' : '#ffffff', 18 + pts * 3);
      burst(p.x, p.y, ['✨'], 3, 120);
      audio.sfx('pickup', combo);
      if (wave) audio.speak('six seven', { rate: 1.6, pitch: rand(1, 1.5) });
      comboMilestone();
    } else if (p.kind === 'golden') {
      const add = Math.random() < 0.5 ? 6 : 7;
      score += add;
      aura += 67;
      popText(p.x, p.y - 14, '+' + add, '#ffcf3f', 30);
      burst(p.x, p.y, ['✨', '⭐', '🪙'], 10, 220);
      shake = Math.max(shake, 8);
      elf.addFatigue();
      audio.sfx('golden');
      audio.speak('six... seven', wave || frenzyT > 0 ? { rate: 1.6 } : undefined);
      rot.punch(0.05);
      if (frenzyT <= 0) {
        rot.caption(rot.CAP.golden, { gold: true });
        if (wonThisRun || score < 67) elf.line('golden', null, { low: true });
      }
      rot.sticker('+67 AURA');
      if (frenzyT <= 0) elf.react('golden');
      ach.unlock('golden');
    } else if (p.kind === 'power') {
      power(p);
    }
    checkMilestones();
    updateHud();
  }

  function comboMilestone() {
    const marks = { 7: 'COMBO x7… 6️⃣7️⃣?', 13: 'COMBO x13 🔥', 20: 'COMBO x20 🔥🔥 TRIPLE POINTS', 30: 'COMBO x30 😳', 50: 'COMBO x50 💀', 67: 'COMBO x67 🤯🤯🤯' };
    if (!marks[combo]) return;
    rot.caption(marks[combo], { gold: combo >= 20 });
    aura += combo * 10;
    if (combo >= 20) { audio.sfx('airhorn'); rot.punch(0.07); }
    if (combo === 20) { ach.unlock('combo'); giveShades(); }
    if (combo === 13 || combo === 30) { elf.line('combo', null, { low: true }); elf.react('combo'); }
  }

  function power(p) {
    const k = p.power;
    burst(p.x, p.y, [POWERS[k].icon, '✨'], 10, 240);
    rot.caption({ magnet: '🧲 RIZZ MAGNET', shield: '🛡️ ELF UNION PROTECTION', heart: '❤️ +1 LIFE', frenzy: '🌀 BRAINROT FRENZY 🌀' }[k], { gold: true });
    elf.say(elf.L.power[k], { low: k !== 'frenzy' });
    if (k === 'magnet') { magnetT = POWERS.magnet.dur; audio.sfx('power'); }
    if (k === 'shield') { shield = 1; audio.sfx('shield'); }
    if (k === 'heart') { hearts = Math.min(maxHearts, hearts + 1); audio.sfx('heal'); }
    if (k === 'frenzy') startFrenzy();
  }

  function startFrenzy() {
    frenzyT = POWERS.frenzy.dur;
    aura += 300;
    audio.sfx('airhorn');
    audio.setRate(1.45);
    audio.speak('six seven six seven six seven', { rate: 1.7 });
    rot.boom();
    canvas.classList.add('frenzy');
    stage.classList.add('frenzy-border');
    emojiRain(['🪙', '💀', '🔥', '6️⃣', '7️⃣', '😭', '🗿'], 40);
    elf.react('frenzy', 4000);
    giveShades();
    S.memes.spawnCameo(); setTimeout(() => S.memes.spawnCameo(), 500);
    obstacles = obstacles.filter((o) => o.x < player.x); // clear the road ahead
    ach.unlock('frenzy');
  }
  function endFrenzy() {
    frenzyT = 0;
    audio.setRate(1);
    canvas.classList.remove('frenzy');
    stage.classList.remove('frenzy-border');
  }

  function startEvent(kind) {
    ev = { kind, left: EVENTS[kind].dur, dur: EVENTS[kind].dur };
    rot.caption(EVENTS[kind].name, { gold: true, ms: 1800 });
    audio.sfx('whoosh');
    elf.say(elf.L.event[kind], { mood: kind === 'silent' ? 'smug' : undefined });
    elf.react('event');
    hud.event.classList.remove('hidden');
    hud.eventName.textContent = EVENTS[kind].name;
    if (kind === 'silent') { audio.play('silent'); canvas.classList.add('silent'); }
  }
  function endEvent() {
    const kind = ev.kind;
    ev = null;
    nextEventAt = t + rand(26, 34);
    hud.event.classList.add('hidden');
    if (kind === 'silent') { audio.play('jingle'); canvas.classList.remove('silent'); }
    elf.line('eventEnd', null, { low: true });
  }

  function checkMilestones() {
    if (!wonThisRun && score >= 67) {
      wonThisRun = true;
      elf.addFatigue();
      ach.unlock('win');
      fakeWin();
      return;
    }
    if (wonThisRun && score >= nextMilestone) {
      elf.say(elf.L.milestone[nextMilestone] || `${nextMilestone}. Another 67. Lovely.`);
      if (nextMilestone === 134) ach.unlock('overtime');
      audio.speak('six seven', { pitch: 1.35 });
      rot.boom('+67 AGAIN 💀');
      speedBonus += 25;
      nextMilestone += 67;
    }
  }

  function fakeWin() {
    setState('card');
    S.ui.showCard();
    elf.hide();
    emojiRain(['❄️', '🎄', '🎁', '⭐', '🎉', '🔔', '6️⃣', '7️⃣'], 90);
    audio.speak('six seven!', { pitch: 1.5, rate: 1 });
    audio.sfx('airhorn');
    audio.duck(0.4);
    rot.caption(rot.CAP.win, { gold: true, ms: 2000 });
    elf.react('win');
    shades = 1; shadesDrop = 1;
  }
  function closeCard() {
    if (state !== 'card' || performance.now() - stateAt < 2200) return;
    setState('playing');
    S.ui.hideCard();
    audio.duck(1);
    speedBonus += 50;
    invuln = 1.6;
    player.vy = 0;
    elf.say(elf.L.keepGoing);
  }

  function giveShades() {
    if (shades) return;
    shades = 1; shadesDrop = 0;
    audio.sfx('shades');
    rot.caption(rot.CAP.shades, { gold: true });
    if (Math.random() < 0.4) elf.say(elf.L.shades, { low: true });
    elf.react('shades');
  }

  function nearMiss() {
    nearCount++;
    aura += 100;
    audio.sfx('near');
    rot.caption(rot.CAP.near, { small: true });
    rot.sticker('AURA +100');
    rot.punch(0.03);
    rot.feedAttention(10);
    if (nearCount === 5) ach.unlock('near');
    if (nearCount % 4 === 2) elf.line('near', null, { low: true });
    if (Math.random() < 0.4) elf.react('near');
    if (Math.random() < 0.3) S.memes.bigEmoji(choice(['🤨', '😳', '🥶', '🗿']));
  }

  function hurt(cause, o) {
    if (invuln > 0) return;
    if (shield) {
      shield = 0;
      invuln = 1;
      audio.sfx('shieldPop');
      rot.caption('SHIELD POPPED 🛡️', { small: true });
      if (o && o.kind !== 'chimney') o.dead = true;
      burst(player.x, player.y, ['💥', '🛡️'], 6, 200);
      updateHud();
      return;
    }
    hearts--;
    combo = 0;
    aura -= 67;
    shake = 12;
    hurtT = 0.9;
    shades = 0;
    audio.sfx('hit');
    elf.react('hit');
    let taxed = false;
    if (rot.on() && score > 0 && Math.random() < 0.45) { score -= 1; taxed = true; popText(player.x, player.y - 40, 'FANUM TAX -1', '#ff4d57', 20); }
    else if (rot.on() && Math.random() < 0.35) { setTimeout(() => audio.sfx('fart'), 120); burst(player.x - 30, player.y + 10, ['💨'], 4, 120); }
    if (o && o.kind !== 'chimney') o.dead = true;
    burst(player.x + 10, player.y, ['💥', '⭐', '❄️'], 8, 230);
    if (cause === 'ground') player.vy = -560;
    if (hearts <= 0) { crash(cause); return; }
    invuln = 1.7;
    rot.punch(0.06);
    rot.caption(taxed ? 'FANUM TAX -1 🎁' : rot.CAP.hit, { red: true });
    if (hearts === 1) elf.line('lastHeart', null, { mood: 'shock' });
    else elf.line('hit', null, { low: true });
    updateHud();
  }

  function crash(cause) {
    deathCause = cause || 'chimney';
    setState('dying');
    dyingT = 0;
    shake = 16;
    player.vy = -260;
    burst(player.x + 10, player.y, ['💥', '🎁', '❄️', '💀'], 12, 280);
    audio.tapeStop();
    audio.hush();
    audio.sfx('scratch');
    setTimeout(() => audio.sfx('death'), 250);
    rot.boom();
    rot.caption(rot.CAP.death, { red: true, ms: 1800 });
    if (frenzyT > 0) endFrenzy();
    hurtT = 3;
    S.memes.deathScreen();
    if (rot.on() && Math.random() < 0.3) setTimeout(() => audio.sfx('fart'), 400);
    updateHud();
  }

  function gameOver() {
    setState('over');
    rot.endRun();
    deaths += 1;
    store.set('deaths', deaths);
    let isBest = false;
    if (wave) { if (score > bestWave) { bestWave = score; store.set('bestWave', score); isBest = score > 0; } }
    else if (score > best) { best = score; store.set('best', score); isBest = score > 0; }
    if (usedCam && t > 10) ach.unlock('camera');
    elf.setMode('big');
    elf.react('death');
    S.ui.showOver({ score, best: wave ? bestWave : best, isBest, aura, maxCombo, nearCount, time: t, deaths });
    canvas.classList.remove('silent');
    if (elf.onStrike) elf.endStrike();
    else if (!revealed && deaths >= 7) {
      revealed = true;
      store.set('revealed', true);
      elf.say(elf.L.reveal, { force: true, mood: 'strike', ms: 12000, onDone: () => {} });
      elf.strike();
      ach.unlock('deaths');
    } else if (deaths === 6) elf.say(elf.L.death6, { mood: 'smug' });
    else {
      let key = 'death';
      if (score < 5 && Math.random() < 0.5) key = 'deathLow';
      else if (elf.L.deathBy[deathCause] && Math.random() < 0.6) key = 'deathBy.' + deathCause;
      elf.line(key, { score });
    }
  }

  function pause() {
    if (state !== 'playing') return;
    setState('paused');
    held[6] = held[7] = false; updateKeys();
    audio.duck(0.3);
    audio.hush();
    S.ui.showPause();
    elf.line('pause');
  }
  function resume() {
    if (state !== 'paused') return;
    setState('playing');
    audio.duck(1);
    S.ui.hidePause();
    invuln = Math.max(invuln, 1);
  }

  function toggleWave() {
    wave = !wave;
    elf.say(wave ? elf.L.wave : elf.L.waveOff, { force: true, mood: wave ? 'shock' : 'fresh' });
    audio.speak(wave ? 'six seven six seven six seven' : 'okay', { rate: wave ? 1.6 : 1 });
    if (wave) { ach.unlock('wave'); rot.boom('🤲 HAND-WAVE MODE 🤲'); }
    S.ui.refreshHome();
  }

  // ---------- update ----------
  function update(dt, now) {
    let speed = 0;
    if (state === 'home') speed = 70;
    else if (state === 'playing') {
      t += dt;
      speed = currentSpeed();
      if (invuln > 0) invuln -= dt;
      if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);
      if (frenzyT > 0) { frenzyT -= dt; if (frenzyT <= 0) endFrenzy(); }
      if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
      if (ev) { ev.left -= dt; hud.eventFill.style.width = Math.max(0, ev.left / ev.dur * 100) + '%'; if (ev.left <= 0) endEvent(); }
      else if (t >= nextEventAt && frenzyT <= 0) startEvent(choice(Object.keys(EVENTS)));
      if (t >= 67 && !ach.has('survive')) ach.unlock('survive');
      rot.tickAttention(dt);

      // steering: keys win, then the camera, then gravity
      // steering: keys win; otherwise the hands set a target height and the sleigh glides there
      let thrust = 0;
      camTargetY = null;
      if (keys.up && !keys.down) thrust = 1;
      else if (keys.down && !keys.up) thrust = -1;
      else if (S.cam.active && S.cam.target != null) { camTargetY = camY(S.cam.target); usedCam = true; }
      if (camTargetY != null) {
        // critically damped spring: no overshoot, no wobble
        player.vy += clamp(48 * (camTargetY - player.y) - 13.5 * player.vy, -THRUST, THRUST) * dt;
      } else {
        player.vy += (thrust ? -thrust * THRUST : GRAVITY) * dt;
        player.vy -= player.vy * DRAG * dt;
      }
      player.y += player.vy * dt;
      if (shadesDrop < 1) shadesDrop = Math.min(1, shadesDrop + dt * 2.5);
      if (hurtT > 0) hurtT -= dt;
      elf.lookAt(stageLeft + player.x * scale, stageTop + player.y * scale);
      if (frenzyT > 0) {
        frenzyCapT -= dt;
        if (frenzyCapT <= 0) {
          frenzyCapT = 0.9;
          rot.caption(rot.CAP.frenzy, { gold: true, ms: 800 });
          emojiRain(['💀', '🗿', '🔥', '😭', '🪙', '🦈', '🐊', '🪵'], 6);
          if (Math.random() < 0.5) rot.punch(0.05);
        }
      }
      if (player.y < 34) { player.y = 34; if (player.vy < 0) player.vy = 0; }
      player.rot = clamp(player.vy / 1400, -0.3, 0.3);
      hud.camHint.classList.toggle('hidden', !(S.cam.active && S.cam.control == null));

      const dx = speed * dt;
      for (const o of obstacles) {
        o.x -= dx + o.extra * dt;
        if (o.kind !== 'chimney') {
          o.phase += dt * (o.kind === 'bird' ? 4 : 1.5);
          o.y = o.baseY + Math.sin(o.phase) * (o.kind === 'bird' ? 14 : 6);
        }
      }
      for (const p of pickups) {
        p.x -= dx; p.bob += dt * 3;
        if (magnetT > 0 && p.kind !== 'power') {
          const ddx = player.x - p.x, ddy = player.y - p.y, d = Math.hypot(ddx, ddy);
          if (d < 280) { const k = Math.min(1, 9 * dt); p.x += ddx * k; p.y += ddy * k; }
        }
      }
      distSinceSpawn += dx;
      if (distSinceSpawn >= nextGap) { distSinceSpawn -= nextGap; spawn(); }

      trailT -= dt;
      if (trailT <= 0 && !reduceMotion) {
        trailT = 0.04;
        particles.push({ kind: 'dot', x: player.x - 32, y: player.y + rand(4, 16), vx: -speed * 0.6, vy: rand(-10, 10), g: 0, life: 0.5, max: 0.5, color: frenzyT > 0 ? `hsl(${rand(0, 360)} 90% 65%)` : Math.random() < 0.5 ? '#ffcf3f' : '#ffffff' });
      }

      // collisions
      const pb = playerBox();
      if (player.y + 22 > H - GROUND) {
        if (invuln > 0) { player.y = H - GROUND - 22; player.vy = Math.min(player.vy, -200); }
        else { hurt('ground'); if (state !== 'playing') return finish(dt, speed); }
      }
      const near = grow(pb, 18);
      for (const o of obstacles) {
        if (o.dead) continue;
        const ob = obstacleBox(o);
        if (overlap(pb, ob)) {
          if (invuln <= 0) { hurt(o.kind, o); if (state !== 'playing') return finish(dt, speed); }
          o.touched = true;
        } else if (!o.near && overlap(near, ob)) o.near = true;
        if (!o.passed && ob.x + ob.w < pb.x) {
          o.passed = true;
          if (o.near && !o.touched && invuln <= 0) nearMiss();
        }
      }
      obstacles = obstacles.filter((o) => o.x > -100 && !o.dead);
      const grab = grow(pb, 8);
      for (const p of pickups) {
        if (!p.taken && overlap(grab, pickupBox(p))) { collect(p); if (state !== 'playing') break; }
      }
      pickups = pickups.filter((p) => !p.taken && p.x > -60);
      updateHud();
    } else if (state === 'dying') {
      dyingT += dt;
      speed = Math.max(0, currentSpeed() * (1 - dyingT * 1.4));
      player.vy += 1100 * dt;
      player.y = Math.min(H - GROUND - 12, player.y + player.vy * dt);
      player.rot += 7 * dt;
      if (dyingT > (rot.on() ? 1.8 : 1.1)) gameOver();
    }
    finish(dt, speed);
  }
  function camY(n) {
    const low = H - GROUND - 42, high = 70;
    return low + (high - low) * (n + 1) / 2;
  }

  function finish(dt, speed) {
    scrollX += speed * dt;
    S.memes.update(dt, state, frenzyT > 0);
    updateSnow(dt, speed, ev && ev.kind === 'silent');
    updateParticles(dt);
    if (shake > 0) shake = Math.max(0, shake - 40 * dt);
  }

  // ---------- render ----------
  function drawChimney(o, now) {
    const x = o.x - o.w / 2, y = o.top, h = H - y;
    ctx.fillStyle = '#9a3428';
    ctx.fillRect(x, y, o.w, h);
    ctx.strokeStyle = 'rgba(45,10,8,.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let row = 0, yy = y + 14; yy < H; row++, yy += 14) {
      ctx.moveTo(x, yy); ctx.lineTo(x + o.w, yy);
      for (let bx = x + (row % 2 ? 0 : 15); bx < x + o.w; bx += 30) {
        if (bx <= x) continue;
        ctx.moveTo(bx, yy - 14); ctx.lineTo(bx, yy);
      }
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.fillRect(x + o.w - 12, y, 12, h);
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    ctx.fillRect(x, y, 6, h);
    ctx.fillStyle = '#5e1f19';
    ctx.fillRect(x - 6, y - 4, o.w + 12, 14);
    ctx.fillStyle = '#f3f7ff';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 8, y - 13, o.w + 16, 12, 6); else ctx.rect(x - 8, y - 13, o.w + 16, 12);
    ctx.fill();
    if (!reduceMotion) {
      for (let i = 0; i < 3; i++) {
        const ph = (now * 0.0006 + o.smoke + i / 3) % 1;
        ctx.globalAlpha = (1 - ph) * 0.22;
        ctx.fillStyle = '#c9d3ee';
        ctx.beginPath();
        ctx.arc(o.x + Math.sin(ph * 5 + o.smoke) * 8 - ph * 20, y - 18 - ph * 60, 8 + ph * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawGolden(p, now) {
    const y = p.y + Math.sin(p.bob) * 5;
    const pulse = 1 + Math.sin(now * 0.008) * 0.08;
    ctx.save();
    ctx.translate(p.x, y);
    ctx.scale(pulse, pulse);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 40);
    g.addColorStop(0, 'rgba(255,214,90,.55)');
    g.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-42, -42, 84, 84);
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = '#8a4b07';
    ctx.strokeText('67', 0, 2);
    const tg = ctx.createLinearGradient(0, -16, 0, 16);
    tg.addColorStop(0, '#fff3b0'); tg.addColorStop(0.5, '#ffcf3f'); tg.addColorStop(1, '#e08a10');
    ctx.fillStyle = tg;
    ctx.fillText('67', 0, 2);
    ctx.restore();
  }

  function drawPower(p, now) {
    const y = p.y + Math.sin(p.bob) * 6;
    const def = POWERS[p.power];
    const pulse = 1 + Math.sin(now * 0.01) * 0.1;
    ctx.save();
    ctx.translate(p.x, y);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(0, 0, 25 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(0, 0, 25 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
    drawEmoji(def.icon, p.x, y, 34);
  }

  // ---------- Santa, the sleigh and a reindeer (all drawn in code) ----------
  function ell(x, y, rx, ry, r) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, r || 0, 0, Math.PI * 2); ctx.fill(); }
  function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  function drawReindeer(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const gal = Math.sin(t * 14);
    ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, 5); ctx.lineTo(-9 - gal * 7, 17);
    ctx.moveTo(-4, 5); ctx.lineTo(-4 + gal * 6, 17);
    ctx.moveTo(7, 5); ctx.lineTo(7 + gal * 7, 17);
    ctx.moveTo(11, 5); ctx.lineTo(11 - gal * 6, 17);
    ctx.stroke();
    ctx.fillStyle = '#8b5a2b'; ell(0, 1, 16, 8.5);
    ctx.fillStyle = '#c99a62'; ell(1, 4, 10, 4);
    ctx.fillStyle = '#fff'; circ(-15, -2, 2.6);
    ctx.fillStyle = '#e0353b'; ctx.fillRect(-3, -7, 5, 15);
    ctx.fillStyle = '#ffcf3f'; circ(-0.5, 2, 2.2);
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(15, -11); ctx.stroke();
    ctx.fillStyle = '#8b5a2b'; ell(19, -14, 7.5, 5.2, -0.25);
    ctx.fillStyle = '#6b4220'; ell(13, -19, 3, 1.6, -0.6);
    ctx.strokeStyle = '#d8c3a5'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(15, -18); ctx.lineTo(11, -28); ctx.moveTo(13, -23); ctx.lineTo(8, -25); ctx.moveTo(12, -26); ctx.lineTo(14, -31);
    ctx.moveTo(18, -19); ctx.lineTo(19, -29); ctx.moveTo(18.5, -25); ctx.lineTo(23, -27);
    ctx.stroke();
    ctx.fillStyle = '#1a1a1a'; circ(20, -15.5, 1.2);
    const glow = 0.5 + Math.sin(t * 6) * 0.25;
    const g = ctx.createRadialGradient(26, -12, 1, 26, -12, 9);
    g.addColorStop(0, `rgba(255,70,70,${glow})`); g.addColorStop(1, 'rgba(255,70,70,0)');
    ctx.fillStyle = g; circ(26, -12, 9);
    ctx.fillStyle = '#ff3b3b'; circ(26, -12, 2.8);
    ctx.restore();
  }

  function drawSanta(x, y, t, hurt) {
    ctx.save();
    ctx.translate(x, y);
    // coat
    ctx.fillStyle = '#d62828'; ell(0, 6, 13, 15);
    ctx.fillStyle = '#fff'; ctx.fillRect(-1.5, -6, 3, 20);
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(-13, 9, 26, 5);
    ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 1.5; ctx.strokeRect(-3, 8.5, 6, 6);
    // arm holding the reins
    ctx.strokeStyle = '#c21f1f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(7, 0); ctx.quadraticCurveTo(16, 6, 24, 4); ctx.stroke();
    ctx.fillStyle = '#fff'; circ(23, 4, 3.6);
    ctx.fillStyle = '#1a1a1a'; circ(26, 4, 3.2);
    // head
    ctx.fillStyle = '#f6cfae'; circ(4, -14, 9);
    // beard + moustache
    ctx.fillStyle = '#f4f6ff';
    circ(-1, -8, 6.5); circ(5, -5, 7); circ(10, -9, 5.5); circ(2, -2, 5);
    ell(9, -11.5, 5, 2.4, 0.15);
    // face
    ctx.fillStyle = '#f39a9a'; circ(10, -14, 2.4);
    ctx.fillStyle = '#e88a7a'; circ(13, -13.5, 2.3);
    if (hurt) {
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(7, -19.5); ctx.lineTo(10, -16.5); ctx.moveTo(10, -19.5); ctx.lineTo(7, -16.5); ctx.stroke();
    } else {
      ctx.fillStyle = '#1a1a1a'; circ(8.5, -17.5, 1.4);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(6, -21); ctx.lineTo(11, -21.5); ctx.stroke();
    }
    // hat with a swinging pom-pom
    const swing = Math.sin(t * 5) * 0.18 + clamp(player.vy / 900, -0.3, 0.3);
    const tipX = -12 + Math.sin(swing) * 6, tipY = -34 + Math.cos(swing) * 2 + swing * 6;
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.moveTo(-5, -20); ctx.quadraticCurveTo(0, -34, tipX, tipY); ctx.quadraticCurveTo(6, -30, 14, -21); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f6ff'; ell(4.5, -21, 11, 3.6, -0.05);
    circ(tipX, tipY, 3.6);
    // "deal with it" shades
    if (shades) {
      const dy = (1 - shadesDrop) * -40;
      ctx.fillStyle = '#000';
      const px = 1.6;
      const sx = 2, sy = -20 + dy;
      ctx.fillRect(sx, sy, px * 9, px);
      ctx.fillRect(sx + px, sy + px, px * 3, px * 2);
      ctx.fillRect(sx + px * 5, sy + px, px * 3, px * 2);
      ctx.fillRect(sx - px * 2, sy, px * 2, px);
      ctx.fillStyle = '#fff';
      ctx.fillRect(sx + px, sy + px, px, px);
      ctx.fillRect(sx + px * 5, sy + px, px, px);
    }
    ctx.restore();
  }

  function drawSleighArt(now) {
    const t = now / 1000;
    const bob = Math.sin(t * 6) * 1.2;
    const hurt = hurtT > 0 || state === 'dying' || state === 'over';
    ctx.save();
    ctx.scale(0.86, 0.86);
    // reins + reindeer
    const ry = -4 + Math.sin(t * 9) * 3;
    ctx.strokeStyle = '#6b4220'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(26, -7 + bob); ctx.quadraticCurveTo(44, 6 + bob, 60, ry - 2); ctx.stroke();
    drawReindeer(70, ry, t);
    // sack of presents
    ctx.save();
    ctx.translate(-27, -10 + bob * 0.5);
    ctx.fillStyle = '#e0353b'; ctx.fillRect(-9, -26, 11, 10);
    ctx.fillStyle = '#ffcf3f'; ctx.fillRect(-4.5, -26, 2, 10);
    ctx.fillStyle = '#2e9e5b'; ctx.fillRect(1, -23, 10, 9);
    ctx.fillStyle = '#fff'; ctx.fillRect(5, -23, 2, 9);
    ctx.fillStyle = '#9a6a3a'; ell(0, -2, 15, 16);
    ctx.fillStyle = '#7a4e26'; ell(-4, 0, 6, 11, 0.3);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(-7, -17, 14, 3.5);
    ctx.restore();
    // Santa sits in the sleigh
    drawSanta(4, -13 + bob, t, hurt);
    // sleigh body
    const g = ctx.createLinearGradient(0, -10, 0, 22);
    if (frenzyT > 0) { const h = (now / 4) % 360; g.addColorStop(0, `hsl(${h} 90% 60%)`); g.addColorStop(1, `hsl(${(h + 60) % 360} 90% 35%)`); }
    else { g.addColorStop(0, '#ef3b45'); g.addColorStop(1, '#8d0b12'); }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-36, -20);
    ctx.quadraticCurveTo(-48, -22, -45, -8);
    ctx.lineTo(-41, 14);
    ctx.quadraticCurveTo(-39, 21, -30, 21);
    ctx.lineTo(28, 21);
    ctx.quadraticCurveTo(44, 19, 43, 4);
    ctx.quadraticCurveTo(42, -7, 33, -4);
    ctx.quadraticCurveTo(29, 1, 20, 0);
    ctx.lineTo(-27, 0);
    ctx.quadraticCurveTo(-34, -3, -33, -12);
    ctx.quadraticCurveTo(-33, -19, -36, -20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.fillRect(-40, 3, 78, 3);
    ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, -20); ctx.quadraticCurveTo(-33, -19, -33, -12); ctx.quadraticCurveTo(-34, -3, -27, 0);
    ctx.lineTo(20, 0); ctx.quadraticCurveTo(29, 1, 33, -4);
    ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(-8, 11, 5, Math.PI * 0.2, Math.PI * 1.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(8, 11, 5, Math.PI * 1.2, Math.PI * 0.8); ctx.stroke();
    ctx.fillStyle = '#ffcf3f'; circ(0, 11, 2);
    // runners
    ctx.strokeStyle = '#d9a520'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-24, 21); ctx.lineTo(-24, 29); ctx.moveTo(16, 21); ctx.lineTo(16, 29);
    ctx.moveTo(-46, 26); ctx.quadraticCurveTo(-46, 29, -40, 29);
    ctx.lineTo(38, 29); ctx.quadraticCurveTo(52, 29, 52, 18); ctx.quadraticCurveTo(52, 11, 46, 13);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlayer(now) {
    if (state === 'home') {
      // on the home screen Santa does slow laps across the sky, past the moon
      const lap = W + 240;
      player.x = ((now * 0.07) % lap) - 120;
      player.y = H * 0.24 + Math.sin(now * 0.0015) * 22;
      player.rot = Math.cos(now * 0.0015) * 0.05;
    } else player.x = PLAYER_X;
    if (state === 'over') return;
    if (invuln > 0 && state === 'playing' && Math.floor(now / 90) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.rot);
    if (frenzyT > 0) {
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 60);
      g.addColorStop(0, `hsla(${(now / 4) % 360},90%,65%,.5)`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-60, -60, 120, 120);
    }
    drawSleighArt(now);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (shield && state === 'playing') {
      ctx.strokeStyle = 'rgba(107,224,255,.8)';
      ctx.fillStyle = 'rgba(107,224,255,.12)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(player.x + 6, player.y - 2, 50 + Math.sin(now * 0.008) * 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (camTargetY != null && state === 'playing') {
      // where the hands are asking the sleigh to go
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#7fffb0';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(player.x + 46, player.y); ctx.lineTo(player.x + 88, camTargetY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(player.x + 96, camTargetY, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#7fffb0';
      ctx.beginPath(); ctx.arc(player.x + 96, camTargetY, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (magnetT > 0 && state === 'playing') drawEmoji('🧲', player.x + 6, player.y - 44, 22, Math.sin(now * 0.01) * 0.3);
  }

  function render(now) {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.save();
    if (wave && !reduceMotion) {
      const a = Math.sin(now * 0.009) * 0.052;
      ctx.translate(W / 2, H / 2); ctx.rotate(a); ctx.scale(1.12, 1.12); ctx.translate(-W / 2, -H / 2);
    }
    if (shake > 0 && !reduceMotion) ctx.translate(rand(-shake, shake), rand(-shake, shake));

    drawBackground(now);
    if (ev && ev.kind === 'silent') { ctx.fillStyle = 'rgba(2,4,18,.35)'; ctx.fillRect(-W, -H, W * 3, H * 3); }
    S.memes.draw(ctx);

    for (const o of obstacles) {
      if (o.kind === 'chimney') drawChimney(o, now);
      else if (o.kind === 'bird') drawEmoji('🐦', o.x, o.y, 46, Math.sin(o.phase * 2) * 0.12);
      else drawEmoji('🌩️', o.x, o.y, 66);
    }
    for (const p of pickups) {
      if (p.kind === 'golden') drawGolden(p, now);
      else if (p.kind === 'power') drawPower(p, now);
      else {
        if (ev && ev.kind === 'silent') {
          ctx.fillStyle = 'rgba(255,220,120,.18)';
          ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
        }
        drawEmoji(wave ? '🤲' : '🎁', p.x, p.y + Math.sin(p.bob) * 4, 38);
      }
    }
    drawGround();
    drawPlayer(now);
    drawSnow();
    drawParticles();
    ctx.restore();

    // vignette
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,10,.35)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state !== 'paused') update(dt, now);
    render(now);
    requestAnimationFrame(frame);
  }

  // ---------- input ----------
  let homeBuf = '', homeTimer = 0, arrowWarned = false;
  function updateKeys() { keys.up = held[6]; keys.down = held[7]; }

  function press(num) {
    audio.unlock();
    held[num] = true;
    updateKeys();
    const since = performance.now() - stateAt;
    switch (state) {
      case 'home':
        if (S.ui.modalOpen()) return;
        S.ui.firstGesture();
        homeBuf = (homeBuf + num).slice(-4);
        clearTimeout(homeTimer);
        if (homeBuf === '6767') { homeBuf = ''; toggleWave(); return; }
        homeTimer = setTimeout(() => { homeBuf = ''; if (state === 'home' && !S.ui.modalOpen()) start(); }, 380);
        break;
      case 'over': if (since > 600) start(); break;
      case 'paused': if (!S.ui.modalOpen()) resume(); break;
      case 'card': closeCard(); break;
    }
  }
  function release(num) { held[num] = false; updateKeys(); }

  function keyNum(e) {
    if (e.code === 'Digit6' || e.code === 'Numpad6' || e.key === '6') return 6;
    if (e.code === 'Digit7' || e.code === 'Numpad7' || e.key === '7') return 7;
    return 0;
  }
  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
    const num = keyNum(e);
    if (num) { e.preventDefault(); if (!e.repeat) press(num); return; }
    if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code) && state === 'playing') {
      e.preventDefault();
      if (!arrowWarned) { arrowWarned = true; elf.say(elf.L.arrows, { force: true, mood: 'smug' }); ach.unlock('arrows'); }
      return;
    }
    if (e.code === 'KeyM' && !e.repeat) S.ui.toggleMute();
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      if (state === 'playing') pause();
      else if (state === 'paused' && !S.ui.modalOpen()) resume();
    }
    if ((e.code === 'Enter' || e.code === 'Space') && state === 'card') { e.preventDefault(); closeCard(); }
  });
  window.addEventListener('keyup', (e) => { const n = keyNum(e); if (n) release(n); });
  window.addEventListener('blur', () => { release(6); release(7); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { release(6); release(7); pause(); } });

  function bindTouchButton(btn, num) {
    const up = (e) => { if (e) e.preventDefault(); btn.classList.remove('down'); release(num); };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      btn.classList.add('down');
      press(num);
    });
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', () => up());
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  bindTouchButton($('#btn6'), 6);
  bindTouchButton($('#btn7'), 7);

  // moon easter egg (home screen)
  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'home') return;
    const r = canvas.getBoundingClientRect();
    const lx = (e.clientX - r.left) / scale, ly = (e.clientY - r.top) / scale;
    const m = MOON();
    if (Math.hypot(lx - m.x, ly - m.y) > m.r + 10) return;
    audio.unlock();
    S.ui.firstGesture();
    audio.sfx('moon');
    const line = elf.L.moon[Math.min(moonClicks, elf.L.moon.length - 1)];
    moonClicks++;
    elf.say(line, { force: true, mood: moonClicks >= 6 ? 'strike' : 'shock' });
    elf.react('moon');
    if (moonClicks === 7) {
      moon67 = !moon67;
      store.set('moon67', moon67);
      audio.speak('six seven');
      rot.boom('🌝 67 MOON');
      ach.unlock('moon');
    }
  });

  // camera motion bonus
  S.cam.on('motion', () => {
    ach.unlock('motion');
    elf.react('motion');
    if (state === 'playing') {
      aura += 670;
      audio.speak('six seven', { rate: 1.3 });
      rot.boom(choice(rot.CAP.motion));
      emojiRain(['🖐️', '🤚', '6️⃣', '7️⃣'], 25);
      elf.line('motion', null, { low: true });
    } else {
      elf.line('motion', null, { force: true });
      audio.speak('six seven');
    }
  });

  window.addEventListener('resize', resize);

  // ---------- console easter egg ----------
  (function consoleEgg() {
    const six = ['666666', '66    ', '666666', '66  66', '666666'];
    const seven = ['7777777', '     77', '    77 ', '   77  ', '  77   '];
    let f = '';
    const styles = [];
    for (let i = 0; i < six.length; i++) {
      f += '%c  ' + six[i] + '  %c' + seven[i] + '\n';
      styles.push('color:#e0353b;font:bold 14px monospace', 'color:#2e9e5b;font:bold 14px monospace');
    }
    console.log('\n' + f, ...styles);
    console.log('%cYes, we know the meme is dead. We\'re giving it a Christmas funeral. 🎄', 'color:#ffcf3f;font-size:13px');
    console.log('%cpsst: try typing 6767 on the home screen. or click the moon. a lot.', 'color:#a9b4d8;font-size:11px');
  })();

  S.gfx = { drawEmoji, burst, get W() { return W; } };

  // ---------- public API ----------
  S.game = {
    start, goHome, pause, resume, closeCard, toggleWave,
    get state() { return state; },
    get best() { return wave ? bestWave : best; },
    get deaths() { return deaths; },
    get wave() { return wave; },
    resetStats() { best = 0; bestWave = 0; deaths = 0; revealed = false; moon67 = false; },
  };

  // ---------- boot ----------
  resetRun();
  resize();
  setState('home');
  requestAnimationFrame(frame);
})(window.S67);
