/* Santa's Six-Seven. Steer with 6 and 7. That's it. That's the game. */
(function () {
  'use strict';

  // ---------- constants ----------
  const H = 600;              // logical height; width varies with the screen
  const MIN_W = 480;          // narrowest logical width (portrait phones)
  const GROUND = 46;          // snow strip height
  const PLAYER_X = 110;
  const GRAVITY = 520;
  const THRUST = 2400;
  const DRAG = 4;
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

  // ---------- dom ----------
  const $ = (s) => document.querySelector(s);
  const stage = $('#stage');
  const canvas = $('#game');
  const ctx = canvas.getContext('2d');
  const ui = {
    score: $('#score-num'), best: $('#best-num'),
    title: $('#title'), titleBest: $('#title-best'), waveBadge: $('#wave-badge'),
    over: $('#gameover'), goScore: $('#go-score'), goBest: $('#go-best'),
    paused: $('#paused'), card: $('#card-wrap'), keepGoing: $('#keep-going'),
    mute: $('#mute'), btn6: $('#btn6'), btn7: $('#btn7'),
  };
  const N = window.Narrator;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (isTouch) document.body.classList.add('is-touch');

  // ---------- storage ----------
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem('s67.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) { try { localStorage.setItem('s67.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  // ---------- helpers ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // ---------- layout ----------
  let W = 800, scale = 1, dpr = 1, skyGrad = null;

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
    if (isTouch && vh - cssH > 150) top = Math.max(0, (vh - cssH - 130) / 2); // room for buttons below
    stage.style.top = top + 'px';
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, '#060c22');
    skyGrad.addColorStop(0.55, '#14214d');
    skyGrad.addColorStop(1, '#2b3c78');
    buildStars();
  }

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
  function drawEmoji(e, x, y, s, rot) {
    const img = sprite(e);
    if (rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.drawImage(img, -s / 2, -s / 2, s, s);
      ctx.restore();
    } else {
      ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
    }
  }

  // ---------- audio (text-to-speech) ----------
  const hasTTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let muted = store.get('muted', false);
  let voice = null;
  let audioUnlocked = false;

  function pickVoice() {
    if (!hasTTS) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => /^en[-_](US|GB)/i.test(v.lang) && /Google|Samantha|Daniel|Aria|Jenny|Guy|Natural/i.test(v.name))
      || vs.find((v) => /^en/i.test(v.lang)) || null;
  }
  if (hasTTS) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }

  function speak(text, o) {
    o = o || {};
    if (muted || !hasTTS) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : 'en-US';
      u.rate = o.rate != null ? o.rate : rand(0.9, 1.1);
      u.pitch = o.pitch != null ? o.pitch : rand(0.9, 1.2);
      u.volume = o.volume != null ? o.volume : 1;
      speechSynthesis.speak(u);
    } catch (e) { /* no voice, no problem */ }
  }

  // Browsers (iOS especially) only allow speech that starts inside a user gesture.
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    pickVoice();
    speak('ho ho ho', { volume: 0.6, pitch: 0.7, rate: 0.95 });
  }

  function setMuted(m) {
    muted = m;
    store.set('muted', m);
    ui.mute.textContent = m ? '🔇' : '🔊';
    ui.mute.setAttribute('aria-pressed', String(m));
    if (m && hasTTS) speechSynthesis.cancel();
  }

  // ---------- scenery ----------
  let stars = [];
  function buildStars() {
    stars = [];
    const n = Math.round(W / 9);
    for (let i = 0; i < n; i++) {
      stars.push({ x: rand(0, W), y: rand(0, H * 0.55), r: rand(0.6, 1.8), tw: rand(0, 6) });
    }
  }

  const snow = [];
  for (let i = 0; i < (reduceMotion ? 35 : 110); i++) {
    snow.push({ x: rand(0, 1600), y: rand(0, H), r: rand(1, 3.2), vy: rand(18, 55), sway: rand(0, 6) });
  }

  let scrollX = 0;

  function hillY(x, base, a1, f1, a2, f2) {
    return base + Math.sin(x * f1) * a1 + Math.sin(x * f2 + 1.7) * a2;
  }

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
    const first = Math.floor(off / spacing) - 1;
    const last = Math.ceil((off + W) / spacing) + 1;
    for (let i = first; i <= last; i++) {
      if (hash(i) < 0.35) continue;
      const wx = i * spacing + hash(i + 7) * 90;
      const x = wx - off;
      const y = hillY(wx, base, a1, f1, a2, f2) + 6;
      const w = 34 + hash(i + 3) * 22, h = 24 + hash(i + 5) * 14;
      ctx.fillStyle = '#18224a';
      ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 5, y - h);
      ctx.lineTo(x, y - h - 18);
      ctx.lineTo(x + w / 2 + 5, y - h);
      ctx.closePath();
      ctx.fill();
      // snow on roof
      ctx.fillStyle = 'rgba(238,243,255,.85)';
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 6, y - h + 1);
      ctx.lineTo(x, y - h - 19);
      ctx.lineTo(x + w / 2 + 6, y - h + 1);
      ctx.lineTo(x + w / 2 - 2, y - h - 2);
      ctx.lineTo(x, y - h - 14);
      ctx.lineTo(x - w / 2 + 2, y - h - 2);
      ctx.closePath();
      ctx.fill();
      // lit window
      ctx.fillStyle = hash(i + 11) > 0.3 ? '#ffd66b' : '#2a3566';
      ctx.fillRect(x - 5, y - h + 7, 10, 9);
    }
  }

  function drawBackground(now) {
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-W, -H, W * 3, H * 3);

    // stars
    for (const s of stars) {
      ctx.globalAlpha = reduceMotion ? 0.8 : 0.45 + 0.45 * Math.sin(now * 0.002 + s.tw);
      ctx.fillStyle = '#fff';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    // moon
    const mx = W - 150, my = 105;
    const glow = ctx.createRadialGradient(mx, my, 20, mx, my, 110);
    glow.addColorStop(0, 'rgba(255,245,210,.35)');
    glow.addColorStop(1, 'rgba(255,245,210,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 110, my - 110, 220, 220);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(mx, my, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,190,160,.35)';
    ctx.beginPath(); ctx.arc(mx - 10, my - 8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 12, my + 10, 5, 0, Math.PI * 2); ctx.fill();

    // hills
    const farOff = scrollX * 0.12, midOff = scrollX * 0.3;
    drawHills(farOff, H - 175, 26, 0.0035, 14, 0.009, '#1a2758');
    drawHills(midOff, H - 115, 18, 0.005, 10, 0.013, '#24336b');
    drawHouses(midOff, H - 115, 18, 0.005, 10, 0.013);
  }

  function drawGround() {
    const top = H - GROUND;
    ctx.fillStyle = '#dfe8fb';
    ctx.beginPath();
    ctx.moveTo(-20, H);
    for (let x = -20; x <= W + 20; x += 12) ctx.lineTo(x, top + Math.sin((x + scrollX) * 0.03) * 3);
    ctx.lineTo(W + 20, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b9c8ec';
    ctx.fillRect(-20, H - 12, W + 40, 12);
  }

  function updateSnow(dt, worldSpeed) {
    for (const f of snow) {
      f.y += f.vy * dt;
      f.x -= (worldSpeed * 0.25 + 12) * dt;
      f.sway += dt;
      if (f.y > H) { f.y = -5; f.x = rand(0, W + 200); }
      if (f.x < -10) { f.x = W + rand(0, 200); }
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

  // ---------- game state ----------
  let state = 'title'; // title | playing | dying | over | card | paused
  const player = { x: PLAYER_X, y: H * 0.45, vy: 0, rot: 0 };
  let obstacles = [], pickups = [], particles = [];
  let score = 0, t = 0, distSinceSpawn = 0, nextGap = 300, lastGoldenT = 0;
  let wonThisRun = false, nextMilestone = 134, speedBonus = 0;
  let shake = 0, invuln = 0, dyingT = 0, trailT = 0;
  let wave = false;
  let stateAt = 0;
  let best = store.get('best', 0), bestWave = store.get('bestWave', 0);
  let deaths = store.get('deaths', 0), revealed = store.get('revealed', false);

  const keys = { up: false, down: false };
  const held = { 6: false, 7: false };

  function setState(s) {
    state = s;
    stateAt = performance.now();
    stage.classList.toggle('playing-hidden', s === 'title');
  }

  function currentSpeed() {
    return Math.min(500, 240 + t * 7) + speedBonus;
  }

  function computeGap() {
    const f = Math.max(0.64, 1 - t / 70);
    return rand(380 * f, 540 * f);
  }

  function startRun() {
    clearTimeout(titleTimer);
    titleBuf = '';
    setState('playing');
    player.y = H * 0.42; player.vy = 0; player.rot = 0;
    obstacles = []; pickups = [];
    particles = particles.filter((p) => p.kind === 'confetti');
    score = 0; t = 0; distSinceSpawn = 0; nextGap = 320; lastGoldenT = 0;
    wonThisRun = false; nextMilestone = 134; speedBonus = 0; invuln = 0;
    spawnPresents(W * 0.62);
    hideOverlays();
    updateHud();
    N.start();
  }

  function hideOverlays() {
    ui.title.classList.add('hidden');
    ui.over.classList.add('hidden');
    ui.paused.classList.add('hidden');
    ui.card.classList.add('hidden');
  }

  function updateHud() {
    ui.score.textContent = score;
    ui.best.textContent = wave ? bestWave + ' 🤲' : best;
  }

  function showTitle() {
    setState('title');
    hideOverlays();
    ui.title.classList.remove('hidden');
    const b = wave ? bestWave : best;
    ui.titleBest.textContent = b > 0 ? `best: ${b}` : '';
    ui.waveBadge.classList.toggle('hidden', !wave);
  }

  // ---------- spawning ----------
  function spawn() {
    const x = W + 60;
    const groundTop = H - GROUND;
    const airChance = Math.min(0.5, 0.25 + t / 120);

    if (Math.random() < airChance) {
      const y = rand(70, groundTop - 110);
      if (Math.random() < 0.72) {
        obstacles.push({ kind: 'bird', x, y, baseY: y, phase: rand(0, 6), extra: rand(30, 70) });
      } else {
        obstacles.push({ kind: 'storm', x, y, baseY: y, phase: 0, extra: 0 });
      }
    } else {
      const maxH = groundTop - 210;
      const h = rand(90, Math.min(maxH, 170 + t * 6));
      const ch = { kind: 'chimney', x, w: 62, h, top: groundTop - h };
      obstacles.push(ch);
      // later on, a bird sometimes guards the sky above a chimney
      if (t > 15 && Math.random() < Math.min(0.45, (t - 15) / 40)) {
        const yMax = ch.top - 175;
        if (yMax > 70) {
          const y = rand(70, yMax);
          obstacles.push({ kind: 'bird', x: x + 10, y, baseY: y, phase: 0, extra: 0 });
        }
      }
    }

    nextGap = computeGap();
    spawnPresents(x + nextGap * rand(0.42, 0.58));
  }

  function spawnPresents(x) {
    const groundTop = H - GROUND;
    if (t - lastGoldenT > 7 && Math.random() < 0.3) {
      lastGoldenT = t;
      pickups.push({ kind: 'golden', x, y: rand(90, groundTop - 90), bob: rand(0, 6) });
      return;
    }
    const n = Math.random() < 0.4 ? 1 : (Math.random() < 0.55 ? 2 : 3);
    const y = rand(85, groundTop - 85);
    const dy = rand(-35, 35);
    for (let i = 0; i < n; i++) {
      const off = i - (n - 1) / 2;
      pickups.push({
        kind: 'present',
        x: x + off * 52,
        y: clamp(y + off * dy, 70, groundTop - 60),
        bob: rand(0, 6),
      });
    }
  }

  // ---------- hitboxes ----------
  function playerBox() {
    return { x: player.x - 22, y: player.y - 20, w: 44, h: 44 };
  }
  function obstacleBox(o) {
    if (o.kind === 'chimney') return { x: o.x - o.w / 2 + 3, y: o.top - 10, w: o.w - 6, h: H };
    if (o.kind === 'bird') return { x: o.x - 17, y: o.y - 14, w: 34, h: 28 };
    return { x: o.x - 26, y: o.y - 18, w: 52, h: 38 }; // storm
  }
  function pickupBox(p) {
    if (p.kind === 'golden') return { x: p.x - 24, y: p.y - 20, w: 48, h: 40 };
    return { x: p.x - 17, y: p.y - 17, w: 34, h: 34 };
  }

  // ---------- particles ----------
  function popText(x, y, text, color, size) {
    particles.push({ kind: 'text', x, y, vx: 0, vy: -70, g: 0, life: 0.9, max: 0.9, text, color, size: size || 22 });
  }
  function burst(x, y, emojis, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(speed * 0.4, speed);
      particles.push({
        kind: 'emoji', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 420,
        life: rand(0.6, 1.1), max: 1.1, e: emojis[i % emojis.length], size: rand(14, 24), rot: rand(0, 6), vr: rand(-6, 6),
      });
    }
  }
  function confetti() {
    const emojis = ['❄️', '🎄', '🎁', '⭐', '🎉', '🔔'];
    for (let i = 0; i < (reduceMotion ? 25 : 90); i++) {
      particles.push({
        kind: 'confetti', x: rand(0, W), y: rand(-H * 0.8, -10), vx: rand(-40, 40), vy: rand(80, 200), g: 40,
        life: 6, max: 6, e: emojis[i % emojis.length], size: rand(18, 32), rot: rand(0, 6), vr: rand(-3, 3),
      });
    }
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.rot != null) p.rot += p.vr * dt;
    }
    particles = particles.filter((p) => p.life > 0 && p.y < H + 60);
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / (p.kind === 'confetti' ? 1.5 : p.max), 0, 1);
      if (p.kind === 'text') {
        ctx.font = `900 ${p.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,.45)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.kind === 'dot') {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      } else {
        drawEmoji(p.e, p.x, p.y, p.size, p.rot);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- gameplay ----------
  function collect(p) {
    p.taken = true;
    if (p.kind === 'present') {
      score += 1;
      popText(p.x, p.y - 10, '+1', '#ffffff', 20);
      burst(p.x, p.y, ['✨'], 3, 120);
      if (wave) speak('six seven', { rate: 1.6, pitch: rand(1, 1.5) });
    } else {
      const add = Math.random() < 0.5 ? 6 : 7;
      score += add;
      popText(p.x, p.y - 14, '+' + add, '#ffcf3f', 30);
      burst(p.x, p.y, ['✨', '⭐'], 10, 220);
      shake = 10;
      N.addFatigue();
      speak('six... seven', wave ? { rate: 1.6 } : undefined);
      if (wonThisRun || score < 67) N.golden();
    }
    updateHud();
    checkMilestones();
  }

  function checkMilestones() {
    if (!wonThisRun && score >= 67) {
      wonThisRun = true;
      N.addFatigue();
      fakeWin();
      return;
    }
    if (wonThisRun && score >= nextMilestone) {
      N.milestone(nextMilestone);
      speak('six seven', { pitch: 1.35 });
      speedBonus += 40;
      nextMilestone += 67;
    }
  }

  function fakeWin() {
    setState('card');
    hideOverlays();
    ui.card.classList.remove('hidden');
    N.hide();
    confetti();
    speak('six seven!', { pitch: 1.5, rate: 1 });
    setTimeout(() => { if (state === 'card') ui.keepGoing.focus({ preventScroll: true }); }, 700);
  }

  function closeCard() {
    if (state !== 'card' || performance.now() - stateAt < 800) return;
    ui.card.classList.add('hidden');
    ui.keepGoing.blur();
    setState('playing');
    speedBonus += 70;
    invuln = 1.6;
    player.vy = 0;
    N.keepGoing();
  }

  let deathCause = 'chimney';
  function crash(cause) {
    deathCause = cause || 'chimney';
    setState('dying');
    dyingT = 0;
    shake = 14;
    player.vy = -260;
    burst(player.x + 10, player.y, ['💥', '🎁', '❄️'], 9, 260);
    if (hasTTS && !wave) speechSynthesis.cancel();
  }

  function gameOver() {
    setState('over');
    deaths += 1;
    store.set('deaths', deaths);

    let isBest = false;
    if (wave) {
      if (score > bestWave) { bestWave = score; store.set('bestWave', score); isBest = score > 0; }
    } else if (score > best) { best = score; store.set('best', score); isBest = score > 0; }

    ui.goScore.textContent = score;
    const b = wave ? bestWave : best;
    ui.goBest.textContent = isBest ? '🎉 new best!' : `best: ${b}`;
    hideOverlays();
    ui.over.classList.remove('hidden');
    updateHud();

    if (N.onStrike) {
      N.endStrike();
    } else if (!revealed && deaths >= 7) {
      revealed = true;
      store.set('revealed', true);
      N.reveal();
    } else if (deaths === 6) {
      N.death6();
    } else {
      N.death(score, deathCause);
    }
  }

  function pause() {
    if (state !== 'playing') return;
    setState('paused');
    ui.paused.classList.remove('hidden');
  }

  function resume() {
    ui.paused.classList.add('hidden');
    setState('playing');
    invuln = Math.max(invuln, 1);
  }

  function toggleWave() {
    wave = !wave;
    N.wave(wave);
    speak(wave ? 'six seven six seven six seven' : 'okay', { rate: wave ? 1.6 : 1 });
    if (state === 'title') showTitle();
    updateHud();
  }

  // ---------- update ----------
  function update(dt) {
    let worldSpeed = 0;

    if (state === 'title') {
      worldSpeed = 70;
    } else if (state === 'playing') {
      t += dt;
      worldSpeed = currentSpeed();
      if (invuln > 0) invuln -= dt;

      let ay = GRAVITY;
      if (keys.up && !keys.down) ay = -THRUST;
      else if (keys.down && !keys.up) ay = THRUST;
      player.vy += ay * dt;
      player.vy -= player.vy * DRAG * dt;
      player.y += player.vy * dt;
      if (player.y < 34) { player.y = 34; if (player.vy < 0) player.vy = 0; }
      player.rot = clamp(player.vy / 1400, -0.3, 0.3);

      const dx = worldSpeed * dt;
      for (const o of obstacles) {
        o.x -= dx + o.extra * dt;
        if (o.kind === 'bird' || o.kind === 'storm') {
          o.phase += dt * (o.kind === 'bird' ? 4 : 1.5);
          o.y = o.baseY + Math.sin(o.phase) * (o.kind === 'bird' ? 14 : 6);
        }
      }
      for (const p of pickups) { p.x -= dx; p.bob += dt * 3; }

      distSinceSpawn += dx;
      if (distSinceSpawn >= nextGap) { distSinceSpawn -= nextGap; spawn(); }

      obstacles = obstacles.filter((o) => o.x > -100);
      pickups = pickups.filter((p) => !p.taken && p.x > -60);

      // sparkle trail
      trailT -= dt;
      if (trailT <= 0 && !reduceMotion) {
        trailT = 0.04;
        particles.push({ kind: 'dot', x: player.x - 30, y: player.y + rand(4, 16), vx: -worldSpeed * 0.6, vy: rand(-10, 10), g: 0, life: 0.5, max: 0.5, color: Math.random() < 0.5 ? '#ffcf3f' : '#ffffff' });
      }

      // collisions
      const pb = playerBox();
      if (player.y + 22 > H - GROUND && invuln <= 0) { crash('ground'); return finishUpdate(dt, worldSpeed); }
      if (player.y + 22 > H - GROUND) { player.y = H - GROUND - 22; player.vy = Math.min(player.vy, 0); }
      if (invuln <= 0) {
        for (const o of obstacles) {
          if (overlap(pb, obstacleBox(o))) { crash(o.kind); return finishUpdate(dt, worldSpeed); }
        }
      }
      const grab = { x: pb.x - 6, y: pb.y - 6, w: pb.w + 12, h: pb.h + 12 };
      for (const p of pickups) {
        if (!p.taken && overlap(grab, pickupBox(p))) {
          collect(p);
          if (state !== 'playing') break;
        }
      }
    } else if (state === 'dying') {
      dyingT += dt;
      worldSpeed = Math.max(0, currentSpeed() * (1 - dyingT * 1.6));
      player.vy += 1100 * dt;
      player.y = Math.min(H - GROUND - 12, player.y + player.vy * dt);
      player.rot += 7 * dt;
      if (dyingT > 0.9) gameOver();
    }

    finishUpdate(dt, worldSpeed);
  }

  function finishUpdate(dt, worldSpeed) {
    scrollX += worldSpeed * dt;
    updateSnow(dt, worldSpeed);
    updateParticles(dt);
    if (shake > 0) shake = Math.max(0, shake - 40 * dt);
  }

  // ---------- render ----------
  function drawChimney(o) {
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
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.fillRect(x + o.w - 12, y, 12, h);
    ctx.fillStyle = '#5e1f19';
    ctx.fillRect(x - 6, y - 4, o.w + 12, 14);
    ctx.fillStyle = '#f3f7ff';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 8, y - 13, o.w + 16, 12, 6);
    else ctx.rect(x - 8, y - 13, o.w + 16, 12);
    ctx.fill();
  }

  function drawGolden(p, now) {
    const y = p.y + Math.sin(p.bob) * 5;
    const pulse = 1 + Math.sin(now * 0.008) * 0.08;
    ctx.save();
    ctx.translate(p.x, y);
    ctx.scale(pulse, pulse);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
    g.addColorStop(0, 'rgba(255,214,90,.55)');
    g.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-40, -40, 80, 80);
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#8a4b07';
    ctx.strokeText('67', 0, 2);
    const tg = ctx.createLinearGradient(0, -16, 0, 16);
    tg.addColorStop(0, '#fff3b0');
    tg.addColorStop(0.5, '#ffcf3f');
    tg.addColorStop(1, '#e08a10');
    ctx.fillStyle = tg;
    ctx.fillText('67', 0, 2);
    ctx.restore();
  }

  function drawPlayer(now) {
    if (state === 'title') {
      player.y = H * 0.42 + Math.sin(now * 0.002) * 18;
      player.rot = Math.cos(now * 0.002) * 0.06;
    }
    if ((state === 'over') || (invuln > 0 && Math.floor(now / 90) % 2 === 0)) {
      if (state === 'over') return;
      ctx.globalAlpha = 0.35;
    }
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.rot);
    drawEmoji('🛷', 0, 12, 62);
    drawEmoji('🎅', 4, -12, 40);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function render(now) {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.save();

    if (wave && !reduceMotion) {
      // the hand-wave: sway side to side like weighing two numbers
      const a = Math.sin(now * 0.009) * 0.052;
      ctx.translate(W / 2, H / 2);
      ctx.rotate(a);
      ctx.scale(1.12, 1.12);
      ctx.translate(-W / 2, -H / 2);
    }
    if (shake > 0 && !reduceMotion) ctx.translate(rand(-shake, shake), rand(-shake, shake));

    drawBackground(now);

    for (const o of obstacles) {
      if (o.kind === 'chimney') drawChimney(o);
      else if (o.kind === 'bird') drawEmoji('🐦', o.x, o.y, 46, Math.sin(o.phase * 2) * 0.12);
      else drawEmoji('🌩️', o.x, o.y, 66);
    }
    for (const p of pickups) {
      if (p.kind === 'golden') drawGolden(p, now);
      else drawEmoji(wave ? '🤲' : '🎁', p.x, p.y + Math.sin(p.bob) * 4, 38);
    }

    drawGround();
    drawPlayer(now);
    drawSnow();
    drawParticles();

    ctx.restore();
  }

  // ---------- main loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state !== 'paused') update(dt);
    render(now);
    requestAnimationFrame(frame);
  }

  // ---------- input ----------
  let titleBuf = '', titleTimer = 0, arrowWarned = false;

  function updateKeys() {
    keys.up = held[6];
    keys.down = held[7];
  }

  function press(num) {
    unlockAudio();
    held[num] = true;
    updateKeys();
    const since = performance.now() - stateAt;
    switch (state) {
      case 'title':
        // a short window so 6-7-6-7 can be typed without starting the game
        titleBuf = (titleBuf + num).slice(-4);
        clearTimeout(titleTimer);
        if (titleBuf === '6767') { titleBuf = ''; toggleWave(); return; }
        titleTimer = setTimeout(() => { titleBuf = ''; if (state === 'title') startRun(); }, 380);
        break;
      case 'over':
        if (since > 450) startRun();
        break;
      case 'paused':
        resume();
        break;
      case 'card':
        closeCard();
        break;
    }
  }

  function release(num) {
    held[num] = false;
    updateKeys();
  }

  function keyNum(e) {
    if (e.code === 'Digit6' || e.code === 'Numpad6' || e.key === '6') return 6;
    if (e.code === 'Digit7' || e.code === 'Numpad7' || e.key === '7') return 7;
    return 0;
  }

  window.addEventListener('keydown', (e) => {
    const num = keyNum(e);
    if (num) {
      e.preventDefault();
      if (!e.repeat) press(num);
      return;
    }
    if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'Space'].includes(e.code)) {
      if (e.code !== 'Space' || state === 'playing') e.preventDefault();
      if (!arrowWarned && (state === 'playing' || state === 'title') && e.code !== 'Space') {
        arrowWarned = true;
        N.arrows();
      }
      return;
    }
    if (e.code === 'KeyM') setMuted(!muted);
  });

  window.addEventListener('keyup', (e) => {
    const num = keyNum(e);
    if (num) release(num);
  });

  window.addEventListener('blur', () => { release(6); release(7); });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { release(6); release(7); pause(); }
  });

  // Tap or click anywhere on the stage to start, retry or resume.
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.target.closest('#elf')) return;
    unlockAudio();
    if (state === 'title') { clearTimeout(titleTimer); titleBuf = ''; startRun(); }
    else if (state === 'over' && performance.now() - stateAt > 450) startRun();
    else if (state === 'paused') resume();
  });

  function bindTouchButton(btn, num) {
    const up = (e) => {
      if (e) e.preventDefault();
      btn.classList.remove('down');
      release(num);
    };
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
  bindTouchButton(ui.btn6, 6);
  bindTouchButton(ui.btn7, 7);

  ui.mute.addEventListener('click', () => { setMuted(!muted); if (!muted) { audioUnlocked = true; speak('six seven', { volume: 0.8 }); } });
  ui.keepGoing.addEventListener('click', closeCard);

  window.addEventListener('resize', resize);

  // ---------- console easter egg ----------
  (function consoleEgg() {
    const six = ['666666', '66    ', '666666', '66  66', '666666'];
    const seven = ['7777777', '     77', '    77 ', '   77  ', '  77   '];
    let fmt = '';
    const styles = [];
    for (let i = 0; i < six.length; i++) {
      fmt += '%c  ' + six[i] + '  %c' + seven[i] + '\n';
      styles.push('color:#e0353b;font:bold 14px monospace', 'color:#2e9e5b;font:bold 14px monospace');
    }
    console.log('\n' + fmt, ...styles);
    console.log('%cYes, we know the meme is dead. We\'re giving it a Christmas funeral. 🎄', 'color:#ffcf3f;font-size:13px');
    console.log('%cpsst: try typing 6767 on the title screen.', 'color:#a9b4d8;font-size:11px');
  })();

  // ---------- boot ----------
  resize();
  setMuted(muted);
  showTitle();
  updateHud();
  setTimeout(() => { if (state === 'title') N.title(); }, 900);
  requestAnimationFrame(frame);
})();
