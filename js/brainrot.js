/* The brainrot layer. Captions, zoom punches, a fake comment feed, a bouncing 67 and an
   attention-span meter, all engineered to hook an attention span that asked for "six seven".
   Levels: 'off' (touch grass), 'on' (brainrot), 'max' (lobotomy). */
(function (S) {
  'use strict';

  const settings = S.settings;
  const level = () => settings.brainrot;
  const on = () => level() !== 'off';
  const max = () => level() === 'max';

  const capEl = document.getElementById('captions');
  const feedEl = document.getElementById('feed');
  const stickersEl = document.getElementById('stickers');
  const canvas = document.getElementById('game');
  const pipEl = document.getElementById('pip');
  const attnEl = document.getElementById('attn');
  const attnFill = document.getElementById('attn-fill');

  // ---------- captions ----------
  const CAP = {
    golden: ['SIX 🖐️ SEVEN 🤚', '6️⃣7️⃣', '+67 AURA', 'LOCKED IN 🔒', 'GOLDEN 67 💰', 'NAH THEY GRABBED IT 💀'],
    near: ['CLOSE ONE 😳', 'AURA +100', 'NO WAY 💀', 'INSANE DODGE', 'CLIP THAT 📸', 'WAIT WHAT'],
    hit: ['OUCH 💀', '-67 AURA', 'EMOTIONAL DAMAGE', 'BONK', 'NOT THE CHIMNEY 😭'],
    death: ['COOKED 💀', 'IT\'S OVER 😭', 'FOLLOW FOR PART 2', 'SKILL ISSUE', 'BRO 💀', 'WE\'LL GET EM NEXT TIME'],
    win: ['SIX SEVEN!!!!!', '6️⃣7️⃣ ACHIEVED', 'THEY ACTUALLY DID IT'],
    attention: ['WAIT FOR IT…', 'DON\'T SCROLL', 'STAY TUNED 📺', 'PART 1 OF 67'],
    motion: ['THEY\'RE DOING THE MOTION 💀', '🖐️ SIX SEVEN 🤚', 'AURA +670', 'CAUGHT IN 4K'],
  };
  let capTimer = 0;

  function caption(text, opts) {
    if (!on()) return;
    opts = opts || {};
    if (Array.isArray(text)) text = text[Math.floor(Math.random() * text.length)];
    clearTimeout(capTimer);
    capEl.innerHTML = '';
    const line = document.createElement('div');
    line.className = 'cap' + (opts.gold ? ' gold' : '') + (opts.red ? ' red' : '') + (opts.small ? ' small' : '');
    if (max() && !S.reduceMotion) line.style.setProperty('--tilt', (Math.random() * 10 - 5).toFixed(1) + 'deg');
    text.split(' ').forEach((w, i) => {
      const s = document.createElement('span');
      s.textContent = w;
      s.style.animationDelay = (i * (max() ? 60 : 90)) + 'ms';
      if (/\d|AURA|67|💀|😭/.test(w)) s.classList.add('hl');
      line.appendChild(s);
      line.appendChild(document.createTextNode(' '));
    });
    capEl.appendChild(line);
    capTimer = setTimeout(() => line.classList.add('out'), opts.ms || 1300);
    setTimeout(() => { if (line.parentNode) line.remove(); }, (opts.ms || 1300) + 400);
  }

  // ---------- zoom punch ----------
  function punch(strength) {
    if (!on() || S.reduceMotion) return;
    const cls = settings.flashing ? 'punch chroma' : 'punch';
    canvas.classList.remove('punch', 'chroma');
    void canvas.offsetWidth;
    canvas.style.setProperty('--punch', 1 + (strength || 0.06) * (max() ? 1.6 : 1));
    cls.split(' ').forEach((c) => canvas.classList.add(c));
  }

  function boom(text) {
    if (!on()) return;
    punch(0.09);
    S.audio.sfx('boom');
    if (text) caption(text, { gold: true });
  }

  // ---------- stickers ----------
  function sticker(text) {
    if (!max()) return;
    const el = document.createElement('div');
    el.className = 'sticker';
    el.textContent = text;
    el.style.left = (15 + Math.random() * 65) + '%';
    el.style.top = (20 + Math.random() * 50) + '%';
    el.style.setProperty('--rot', (Math.random() * 30 - 15).toFixed(0) + 'deg');
    stickersEl.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }

  // ---------- comment feed ----------
  const USERS = ['northpole_intern', 'reindeer_rights', 'jeffs_lawyer', 'sixseven_hater', 'chimney_union', 'gingerbread_dad', 'tired_elf_fan', 'snowman_67', 'not_ege', 'csa_lurker', 'mrs_claus_irl', 'rudolph_burner', 'hku_sleepdeprived', 'aura_accountant'];
  const COMMENTS = [
    'ege really wished for this 😭', 'the elf needs a union', '6️⃣7️⃣🔥🔥🔥', 'who\'s watching in 2026', 'first', 'bro skipped the tutorial 💀',
    'chat is this real', 'the moon is lowkey 67', 'why is santa steering with numbers', 'this game cured my attention span (it did not)',
    'jeff deserves a raise', 'POV: you asked for 67', 'not the chimney 😭', 'i heard the six seven from my room',
    'ok but the music kinda slaps', 'rate this 6/7 ⭐', 'santa\'s insurance is NOT covering this', 'aura farming rn',
    'the gold ones are a trap', 'my mum walked in during the six seven', 'let bro cook', 'who let santa have numbers',
    'this is peak computer science', 'HKU CSA we need to talk', 'part 2 when', 'the birds are unionised too',
    'i would simply not hit the chimney', 'certified 67 moment', 'jeff\'s mug says WHY and i felt that', 'brainrot but festive',
  ];
  let feedTimer = 0;
  let feedOn = false;

  function comment(text) {
    if (!on()) return;
    const el = document.createElement('div');
    el.className = 'cmt';
    const u = USERS[Math.floor(Math.random() * USERS.length)];
    const c = text || COMMENTS[Math.floor(Math.random() * COMMENTS.length)];
    el.innerHTML = `<b>@${u}</b> <span></span> <i>♥ ${Math.floor(Math.random() * 6700) + 67}</i>`;
    el.querySelector('span').textContent = c;
    feedEl.appendChild(el);
    while (feedEl.children.length > (max() ? 5 : 3)) feedEl.firstChild.remove();
    setTimeout(() => el.classList.add('out'), max() ? 4200 : 5500);
    setTimeout(() => el.remove(), max() ? 4700 : 6000);
  }

  function scheduleFeed() {
    clearTimeout(feedTimer);
    if (!feedOn || !on()) return;
    const wait = max() ? 900 + Math.random() * 1400 : 3200 + Math.random() * 3500;
    feedTimer = setTimeout(() => { comment(); scheduleFeed(); }, wait);
  }

  // ---------- bouncing 67 (lobotomy only) ----------
  const pipCanvas = pipEl.querySelector('canvas');
  const pctx = pipCanvas.getContext('2d');
  const dvd = { x: 20, y: 20, vx: 62, vy: 44, hue: 0 };
  let pipRaf = 0, pipLast = 0;
  function pipFrame(now) {
    const dt = Math.min(0.05, (now - pipLast) / 1000 || 0);
    pipLast = now;
    const W = pipCanvas.width, H = pipCanvas.height, w = 56, h = 30;
    dvd.x += dvd.vx * dt; dvd.y += dvd.vy * dt;
    let hits = 0;
    if (dvd.x < 0) { dvd.x = 0; dvd.vx *= -1; hits++; }
    if (dvd.x + w > W) { dvd.x = W - w; dvd.vx *= -1; hits++; }
    if (dvd.y < 0) { dvd.y = 0; dvd.vy *= -1; hits++; }
    if (dvd.y + h > H) { dvd.y = H - h; dvd.vy *= -1; hits++; }
    if (hits) dvd.hue = (dvd.hue + 67) % 360;
    if (hits === 2) { caption('IT HIT THE CORNER 😱', { gold: true }); S.audio.sfx('airhorn'); }
    pctx.fillStyle = '#05050c';
    pctx.fillRect(0, 0, W, H);
    pctx.font = '900 26px system-ui, sans-serif';
    pctx.textBaseline = 'top';
    pctx.fillStyle = `hsl(${dvd.hue} 90% 60%)`;
    pctx.fillText('67', dvd.x + 6, dvd.y + 2);
    pctx.strokeStyle = `hsl(${dvd.hue} 90% 60%)`;
    pctx.lineWidth = 2;
    pctx.strokeRect(dvd.x, dvd.y, w, h);
    pipRaf = requestAnimationFrame(pipFrame);
  }

  // ---------- attention span (lobotomy only) ----------
  let attention = 100;
  function tickAttention(dt) {
    if (!max() || !feedOn) return;
    attention -= dt * 5.5;
    if (attention <= 0) {
      attention = 65;
      S.elf.say(S.elf.L.attention, { low: true });
      boom(CAP.attention[Math.floor(Math.random() * CAP.attention.length)]);
      for (let i = 0; i < 3; i++) setTimeout(comment, i * 250);
    }
    attnFill.style.width = Math.max(0, attention) + '%';
    attnFill.classList.toggle('low', attention < 25);
  }
  function feedAttention(n) { attention = Math.min(100, attention + n); }

  // ---------- run lifecycle ----------
  function startRun() {
    feedOn = true;
    attention = 100;
    feedEl.innerHTML = '';
    scheduleFeed();
    applyLevel();
  }
  function endRun() {
    feedOn = false;
    clearTimeout(feedTimer);
    applyLevel();
  }
  function applyLevel() {
    const showMax = max() && feedOn;
    pipEl.classList.toggle('hidden', !showMax);
    attnEl.classList.toggle('hidden', !showMax);
    if (showMax && !pipRaf) { pipLast = performance.now(); pipRaf = requestAnimationFrame(pipFrame); }
    if (!showMax && pipRaf) { cancelAnimationFrame(pipRaf); pipRaf = 0; }
    document.body.dataset.brainrot = level();
    if (feedOn) scheduleFeed();
  }
  S.onSettings(applyLevel);
  applyLevel();

  S.rot = { CAP, caption, punch, boom, sticker, comment, startRun, endRun, tickAttention, feedAttention, on, max };
})(window.S67);
