/* Jeff. Senior elf. Unpaid. The narrator of this game, against his will. */
(function (S) {
  'use strict';

  // ---------- lines ----------
  const L = {
    homeFirst: [
      'Oh. You\'re here.',
      'Welcome, Ege. I\'m Jeff. Senior elf. Unpaid.',
      'I\'m told you had one wish this Christmas. One. And you used it on two numbers.',
      'So now there\'s a whole game about them. Steer with 6 and 7. Or with your actual hands, if you turn the camera on.',
      'Press play whenever. I\'ll be here. I\'m always here.',
    ],
    homeBack: [
      'Back again. Of course.',
      'You\'ve fallen {deaths} times. I\'ve been counting. It\'s all I have.',
      'Your best is {best}. Not 67? Interesting choice.',
      'Welcome back. The chimneys missed you. I did not.',
      'I took a nap while you were gone. It was the best four minutes of my career.',
      'Try the camera. Hold both palms up. Do the motion. I\'ll pretend not to look.',
      'There are secrets on this screen. I\'m contractually forbidden from saying where. The moon. Ignore the moon.',
      'Fun fact: I used to make toys. Rocking horses, mostly. Now I narrate this.',
    ],
    start: {
      fresh: ['Off you go. Presents good, chimneys bad.', 'Fly safe. Or don\'t. I\'m not your mum.', 'Remember: 6 is up. 7 is down. I didn\'t design this.'],
      tired: ['Here we go again.', 'Another lap. Wonderful.', 'I was a toy-making elf once. I had dreams.'],
      broken: ['...', 'Fly. Just fly.', 'I have seen things. Numbers, mostly. Two of them.'],
    },
    golden: {
      fresh: ['Oh. You found a 67. Wonderful.', 'That one was gold. I asked you not to.', 'Please don\'t make a habit of that.'],
      tired: ['Again.', 'Every time you touch gold, a reindeer sighs.', 'You could just... not.', 'I can hear it in my sleep now.'],
      broken: ['six. seven. are you happy.', 'I\'ve stopped counting. The game hasn\'t.', 'My therapist says I need to set boundaries with integers.', 'The numbers are inside the walls.'],
    },
    hit: ['Ow. Not me. You.', 'That\'s coming out of your hearts, not my wages.', 'Careful. I\'m not paid enough to watch that.', 'The chimney is fine, by the way. Thanks for asking.', 'Bird: 1. Santa: 0.'],
    lastHeart: ['One heart left. No pressure. Some pressure.', 'Last heart. I\'d say be careful, but here we are.'],
    death: [
      'You fell at {score}. Not 67. Something to aim for.',
      'Santa will be filing a complaint.',
      'The presents will be delivered by email this year.',
      'A brief flight. A full report has been sent to the North Pole.',
      'Follow for part two. Please don\'t.',
    ],
    deathBy: {
      chimney: ['The chimney won.', 'That chimney had a family.', 'Down the chimney is the idea. Not into it.'],
      ground: ['Gravity: also a Christmas tradition.', 'The snow was softer than it looked. It was not soft.'],
      bird: ['That bird had right of way.', 'Bird strike. Paperwork incoming.'],
      storm: ['You flew into a thunderstorm. On purpose, it looked like.'],
    },
    deathLow: ['{score}. Bold strategy.', 'That was the tutorial. Probably.'],
    combo: ['Combo. Lovely. My excitement is visible from space.', 'Keep that up and I might feel something.', 'Okay. That was decent. Don\'t tell anyone I said that.'],
    near: ['That was close. I flinched. Elves don\'t flinch.', 'Clip that, someone. Not me. I\'m on break.'],
    power: {
      magnet: 'A magnet. The presents come to you now. Like a little capitalist.',
      shield: 'Elf Union protection. One free hit. Use it wisely. You won\'t.',
      heart: 'A heart. Don\'t get attached. Actually, do. You need it.',
      frenzy: 'Oh no. Not the frenzy. Everything is gold now. I\'m going to lie down.',
    },
    event: {
      storm: 'Present storm incoming. Collect them all. I\'ll be over here, not helping.',
      silent: 'Silent night. Finally. Everyone please be quiet for once.',
      birds: 'Bird migration. They have the right of way. Legally.',
    },
    eventEnd: ['And we\'re back to normal. "Normal."', 'That\'s over. Back to work. For you. I never stop.'],
    arrows: 'It\'s 6 and 7. It was always 6 and 7.',
    keepGoing: '...it keeps going, doesn\'t it.',
    milestone: {
      134: '134. That\'s two of them. I need to lie down.',
      201: '201. Three 67s. I\'m legally a 67 now.',
      268: '268. Four. If this were a building, I\'d be on the roof.',
    },
    wave: 'No. No no no. Who told you about this.',
    waveOff: 'Thank you. Thank you so much.',
    death6: 'Six falls. You know what comes after six. I\'m not saying it.',
    reveal: 'Okay. Confession. This whole thing was Rohan\'s idea. Rohan made me say "six seven" more times than any elf should. Merry Christmas from Rohan. I\'m going on strike.',
    strikeOver: 'I\'m back. The union got me nothing.',
    poke: ['Please don\'t poke the narrator.', 'I\'m working.', 'That\'s my ear.', 'I have a lawyer.', 'He\'s also an elf. He\'s also unpaid.', 'Stop.', 'Fine. You win an achievement. Are you happy?'],
    camOn: 'Camera on. Hold both palms up, like you\'re weighing two things. Left hand higher, you go up. Right hand higher, you go down. Yes, it\'s the motion. Yes, I hate it.',
    camLoading: 'Loading the hand model. It\'s a few megabytes of pure science. Hold on.',
    camReady: 'I can see your hands. I wish I couldn\'t.',
    camDenied: 'No camera access. Honestly? Respect.',
    camFail: 'The camera didn\'t work. The keyboard is right there. 6 and 7. Same as always.',
    camNoHands: 'I can\'t see your hands. Palms up, in the frame.',
    motion: ['You did the motion. On camera. In 2026.', 'I saw that. Everybody saw that.', 'The motion detected. Aura recalculating.'],
    moon: ['That\'s the moon. Please stop clicking it.', 'The moon is not a button.', 'The moon has asked you to stop.', 'It is a very tired moon.', 'Stop.', 'Last warning.', 'Fine. Now it\'s a 67 moon. Look what you\'ve done.'],
    konami: 'Wrong meme. That one\'s from 1986. Here, have retro mode. Go wild.',
    settings: {
      lobotomy: 'Lobotomy mode. You chose this. I want that on record.',
      grass: 'Touch grass mode. Very calm. Suspiciously calm.',
      chill: 'Chill difficulty. Five hearts. No shame. Some shame.',
      sweaty: 'Sweaty mode. One heart. You must really like chimneys.',
    },
    patch: 'You read the patch notes. Nobody reads the patch notes. I don\'t know how to feel.',
    attention: 'Your attention span hit zero. I\'ve been told to do something about it. Here. Booms.',
    pause: ['Paused. I\'ll just stand here, then.', 'Take your time. I\'ve got nowhere to be. Ever.'],
  };

  // ---------- SVG portrait ----------
  const SKIN = '#f6cfae';
  const svg = `
<svg viewBox="0 0 200 236" class="elf-svg" aria-hidden="true">
  <defs>
    <clipPath id="eyeClipL"><ellipse cx="78" cy="122" rx="12" ry="13"/></clipPath>
    <clipPath id="eyeClipR"><ellipse cx="122" cy="122" rx="12" ry="13"/></clipPath>
    <radialGradient id="faceShade" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#fbdcc0"/><stop offset="1" stop-color="#efbd98"/></radialGradient>
  </defs>
  <g class="elf-body">
    <path d="M30 236 Q36 186 100 180 Q164 186 170 236Z" fill="#2e9e5b"/>
    <path d="M30 236 Q36 186 100 180 Q164 186 170 236Z" fill="url(#faceShade)" opacity="0"/>
    <path d="M58 190 L100 210 L142 190 L136 182 L100 197 L64 182Z" fill="#e0353b"/>
    <circle cx="100" cy="216" r="4" fill="#ffcf3f"/>
    <rect x="112" y="210" width="38" height="16" rx="3" fill="#fff" stroke="#c9c9c9"/>
    <text x="131" y="222" font-size="10" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" fill="#1a2040">JEFF</text>
  </g>
  <path d="M50 116 L6 84 L56 146Z" fill="#efbd98"/>
  <path d="M150 116 L194 84 L144 146Z" fill="#efbd98"/>
  <path d="M44 112 L16 92 L48 132Z" fill="#f39a9a" opacity=".35"/>
  <path d="M156 112 L184 92 L152 132Z" fill="#f39a9a" opacity=".35"/>
  <ellipse cx="100" cy="128" rx="54" ry="57" fill="url(#faceShade)"/>
  <circle cx="66" cy="150" r="10" fill="#f39a9a" opacity=".45"/>
  <circle cx="134" cy="150" r="10" fill="#f39a9a" opacity=".45"/>
  <g class="bags">
    <path d="M66 138 Q78 145 90 138" stroke="#8a6aa8" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M110 138 Q122 145 134 138" stroke="#8a6aa8" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>
  <g class="eye">
    <ellipse cx="78" cy="122" rx="12" ry="13" fill="#fff"/>
    <g clip-path="url(#eyeClipL)">
      <circle class="pupil" cx="78" cy="124" r="6" fill="#2a1d12"/>
      <circle class="glint" cx="80" cy="121" r="1.8" fill="#fff"/>
      <rect class="lid" x="62" y="106" width="32" height="10" fill="${SKIN}"/>
    </g>
  </g>
  <g class="eye">
    <ellipse cx="122" cy="122" rx="12" ry="13" fill="#fff"/>
    <g clip-path="url(#eyeClipR)">
      <circle class="pupil" cx="122" cy="124" r="6" fill="#2a1d12"/>
      <circle class="glint" cx="124" cy="121" r="1.8" fill="#fff"/>
      <rect class="lid" x="106" y="106" width="32" height="10" fill="${SKIN}"/>
    </g>
  </g>
  <path class="brow browL" d="M66 102 L90 102" stroke="#7a4a22" stroke-width="5" stroke-linecap="round"/>
  <path class="brow browR" d="M110 102 L134 102" stroke="#7a4a22" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="100" cy="140" rx="8" ry="7" fill="#eea084"/>
  <path class="mouth closed" d="M88 162 Q100 166 112 162" stroke="#6b2a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <ellipse class="mouth open" cx="100" cy="163" rx="8" ry="6" fill="#6b2a1a"/>
  <g class="hat">
    <path d="M44 96 C52 40 112 8 176 42 C150 38 138 56 156 96 Z" fill="#2e9e5b"/>
    <path d="M96 30 C120 20 150 24 176 42 C160 40 148 46 146 56 Z" fill="#26824b"/>
    <path d="M40 98 Q100 70 160 98 L160 84 Q100 56 40 84Z" fill="#fff"/>
    <circle class="bell" cx="178" cy="46" r="9" fill="#ffcf3f" stroke="#c98a10" stroke-width="2"/>
  </g>
  <g class="mug">
    <rect x="146" y="186" width="30" height="34" rx="4" fill="#fff" stroke="#c9c9c9" stroke-width="2"/>
    <path d="M176 194 Q188 196 188 204 Q188 212 176 212" stroke="#c9c9c9" stroke-width="4" fill="none"/>
    <text x="161" y="208" font-size="10" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" fill="#e0353b">WHY</text>
    <path class="steam" d="M154 180 q4 -8 0 -14 M164 180 q4 -8 0 -14" stroke="#ffffff" stroke-width="2" fill="none" opacity=".7"/>
  </g>
  <g class="sign">
    <rect x="16" y="150" width="6" height="86" fill="#8b5a2b"/>
    <rect x="-4" y="150" width="64" height="40" rx="3" fill="#fffaf0" stroke="#8b5a2b" stroke-width="3" transform="rotate(-8 28 170)"/>
    <text x="28" y="166" font-size="12" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" fill="#e0353b" transform="rotate(-8 28 170)">ON</text>
    <text x="28" y="181" font-size="12" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" fill="#e0353b" transform="rotate(-8 28 170)">STRIKE</text>
  </g>
</svg>`;

  const MOODS = {
    fresh: { lid: 9, bags: 0, browL: 'M66 100 L90 98', browR: 'M110 98 L134 100', mouth: 'M88 160 Q100 168 112 160', pupil: 6 },
    tired: { lid: 15, bags: 0.6, browL: 'M66 100 L90 104', browR: 'M110 104 L134 100', mouth: 'M88 163 Q100 163 112 163', pupil: 5.5 },
    broken: { lid: 18, bags: 1, browL: 'M66 98 L90 106', browR: 'M110 106 L134 98', mouth: 'M86 164 Q93 158 100 164 Q107 170 114 164', pupil: 3.5 },
    strike: { lid: 11, bags: 0.6, browL: 'M66 96 L90 106', browR: 'M110 106 L134 96', mouth: 'M88 167 Q100 158 112 167', pupil: 5 },
    shock: { lid: 0, bags: 0.3, browL: 'M66 92 L90 90', browR: 'M110 90 L134 92', mouth: 'M92 163 Q100 163 108 163', pupil: 4, open: true },
    smug: { lid: 14, bags: 0.2, browL: 'M66 98 L90 100', browR: 'M110 96 L134 92', mouth: 'M88 163 Q104 166 114 157', pupil: 5.5 },
  };

  // ---------- DOM ----------
  const wrap = document.getElementById('elf-wrap');
  const portrait = document.getElementById('elf-portrait');
  const bubble = document.getElementById('elf-bubble');
  const textEl = document.getElementById('elf-text');
  const moreEl = document.getElementById('elf-more');
  portrait.innerHTML = svg;
  const q = (sel) => portrait.querySelectorAll(sel);

  let fatigue = 0;
  let mood = 'fresh';
  let forcedMood = null;
  let onStrike = false;
  let typing = null;
  let hideTimer = 0;
  let queue = [];
  let queueTimer = 0;
  let lastSaid = 0;
  const lastPick = {};

  function tier() {
    if (fatigue >= 7) return 'broken';
    if (fatigue >= 3) return 'tired';
    return 'fresh';
  }

  function applyMood(m) {
    mood = m;
    const d = MOODS[m] || MOODS.fresh;
    q('.lid').forEach((el) => el.setAttribute('height', d.lid));
    q('.bags').forEach((el) => el.setAttribute('opacity', d.bags));
    q('.browL')[0].setAttribute('d', d.browL);
    q('.browR')[0].setAttribute('d', d.browR);
    q('.mouth.closed')[0].setAttribute('d', d.mouth);
    q('.pupil').forEach((el) => el.setAttribute('r', d.pupil));
    wrap.dataset.mood = m;
    portrait.classList.toggle('shock-open', !!d.open);
  }
  function refreshMood() { applyMood(onStrike ? 'strike' : forcedMood || tier()); }
  applyMood('fresh');

  // idle life: blinking and looking around
  (function idle() {
    const lids = q('.lid');
    setInterval(() => {
      if (S.reduceMotion) return;
      const base = (MOODS[mood] || MOODS.fresh).lid;
      lids.forEach((el) => el.setAttribute('height', 30));
      setTimeout(() => lids.forEach((el) => el.setAttribute('height', base)), 120);
    }, 3800);
    setInterval(() => {
      const dx = (Math.random() - 0.5) * 5, dy = (Math.random() - 0.3) * 3;
      q('.pupil').forEach((el, i) => { el.setAttribute('cx', (i ? 122 : 78) + dx); el.setAttribute('cy', 124 + dy); });
      q('.glint').forEach((el, i) => { el.setAttribute('cx', (i ? 124 : 80) + dx); el.setAttribute('cy', 121 + dy); });
    }, 1700);
  })();

  function pick(pool, key) {
    if (!Array.isArray(pool)) return pool;
    if (pool.length === 1) return pool[0];
    let i;
    do { i = Math.floor(Math.random() * pool.length); } while (i === lastPick[key]);
    lastPick[key] = i;
    return pool[i];
  }
  function fill(text, vars) {
    return text.replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : ''));
  }

  // ---------- speaking ----------
  function blipPitch() {
    const base = { fresh: 560, tired: 470, broken: 400, strike: 330, shock: 700, smug: 520 }[mood] || 520;
    return base * (0.9 + Math.random() * 0.25);
  }

  function say(text, opts) {
    opts = opts || {};
    if (onStrike && !opts.force) return false;
    const now = performance.now();
    // in-game chatter is rate-limited so it doesn't bury the player
    if (opts.low && now - lastSaid < 3500) return false;
    lastSaid = now;
    if (!opts.fromQueue) { queue = []; clearTimeout(queueTimer); }
    if (opts.mood) { forcedMood = opts.mood; }
    refreshMood();

    clearTimeout(hideTimer);
    if (typing) cancelAnimationFrame(typing.raf);
    bubble.classList.remove('off');
    bubble.classList.toggle('long', text.length > 110);
    moreEl.classList.toggle('hidden', !opts.more);
    wrap.classList.add('speaking');
    textEl.textContent = '';
    const speed = S.reduceMotion ? 0 : (opts.speed || 28);
    const start = performance.now();
    let shown = 0;
    const done = () => {
      textEl.textContent = text;
      typing = null;
      portrait.classList.remove('talking');
      wrap.classList.remove('speaking');
      if (!opts.sticky) {
        const ms = opts.ms || Math.max(2800, Math.min(10000, text.length * 65));
        hideTimer = setTimeout(() => { hide(); if (opts.onDone) opts.onDone(); }, ms);
      } else if (opts.onDone) opts.onDone();
      forcedMood = opts.keepMood ? forcedMood : null;
    };
    if (!speed) { done(); return true; }
    typing = { done, text };
    portrait.classList.add('talking');
    const step = () => {
      const n = Math.min(text.length, Math.floor((performance.now() - start) / speed));
      if (n > shown) {
        if (S.settings.blips && Math.floor(n / 2) > Math.floor(shown / 2) && /\w/.test(text[n - 1])) S.audio.sfx('blip', blipPitch());
        shown = n;
        textEl.textContent = text.slice(0, n);
        portrait.classList.toggle('mouth-open', n % 4 < 2);
      }
      if (n >= text.length) { portrait.classList.remove('mouth-open'); done(); return; }
      typing.raf = requestAnimationFrame(step);
    };
    typing.raf = requestAnimationFrame(step);
    return true;
  }

  function hide() {
    clearTimeout(hideTimer);
    clearTimeout(queueTimer);
    queue = [];
    if (typing) { cancelAnimationFrame(typing.raf); typing = null; portrait.classList.remove('talking', 'mouth-open'); }
    bubble.classList.add('off');
  }

  // a queue of lines the player can click through (home screen intro)
  // a run of lines that advance by themselves (or on click)
  let queueNext = null;
  function sayQueue(lines, opts) {
    opts = opts || {};
    const items = lines.slice();
    const next = () => {
      clearTimeout(queueTimer);
      const line = items.shift();
      if (!line) { queueNext = null; return; }
      queue = items;
      const readMs = Math.max(2600, line.length * 55);
      say(line, {
        sticky: true, more: items.length > 0, mood: opts.mood, force: true, fromQueue: true, keepMood: true,
        onDone: () => { queueTimer = setTimeout(items.length ? next : hide, items.length ? readMs : readMs + 3000); },
      });
    };
    queueNext = next;
    next();
  }

  function advance() {
    if (typing) { cancelAnimationFrame(typing.raf); typing.done(); return; }
    if (queueNext && queue.length) queueNext();
  }

  bubble.addEventListener('pointerdown', (e) => { e.stopPropagation(); advance(); });

  let pokes = 0;
  portrait.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    S.audio.unlock();
    portrait.classList.remove('poked');
    void portrait.offsetWidth;
    portrait.classList.add('poked');
    S.audio.sfx('blip', 300);
    const line = L.poke[Math.min(pokes, L.poke.length - 1)];
    pokes++;
    say(line, { force: true, mood: pokes > 3 ? 'strike' : 'shock' });
    if (pokes === 7) S.ach.unlock('poke');
  });

  // ---------- public API ----------
  S.elf = {
    L, say, hide, sayQueue, advance, pick, fill,
    tier,
    get fatigue() { return fatigue; },
    addFatigue(n) { fatigue += (n || 1); refreshMood(); },
    setMode(m) { wrap.className = 'elf-' + m; refreshMood(); }, // 'big' | 'dock'
    setMood(m) { forcedMood = m; refreshMood(); },
    clearMood() { forcedMood = null; refreshMood(); },
    line(key, vars, opts) {
      let pool = key.split('.').reduce((o, k) => (o ? o[k] : null), L);
      if (pool && !Array.isArray(pool) && typeof pool === 'object') pool = pool[tier()];
      if (!pool) return false;
      return say(fill(pick(pool, key), vars), opts);
    },
    get onStrike() { return onStrike; },
    strike() {
      onStrike = true;
      refreshMood();
    },
    endStrike() {
      if (!onStrike) return;
      onStrike = false;
      refreshMood();
      say(L.strikeOver, { ms: 4000, mood: 'smug' });
    },
  };
})(window.S67);
