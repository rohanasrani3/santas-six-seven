/* The narrator. An elf who used to make toys and now has to watch this. */
(function () {
  'use strict';

  const LINES = {
    title: [
      'Welcome. Collect presents. Avoid chimneys. Please don\'t collect the gold ones.',
      'Steer with 6 and 7. I didn\'t design this. I just work here.',
      'Oh. It\'s you. The one who asked for this.',
    ],
    start: {
      fresh: ['Off you go.', 'Fly safe. Or don\'t. I\'m not your mum.', 'Presents good. Chimneys bad.'],
      tired: ['Here we go again.', 'Another lap. Wonderful.', 'I was a toy-making elf once. I had dreams.'],
      broken: ['...', 'Fly. Just fly.', 'I have seen things. Numbers, mostly. Two of them.'],
    },
    golden: {
      fresh: ['Oh. You found a 67. Wonderful.', 'That one was gold. I asked you not to.', 'Please don\'t make a habit of that.'],
      tired: ['Again.', 'Every time you touch gold, a reindeer sighs.', 'You could just... not.', 'I can hear it in my sleep now.'],
      broken: ['six. seven. are you happy.', 'I\'ve stopped counting. The game hasn\'t.', 'My therapist says I need to set boundaries with integers.', 'The numbers are inside the walls.'],
    },
    death: [
      'You died at {score}. Not 67. Something to aim for.',
      'Santa will be filing a complaint.',
      'The presents will be delivered by email this year.',
      'A brief flight. A full report has been sent to the North Pole.',
    ],
    deathBy: {
      chimney: ['The chimney won.', 'That chimney had a family.', 'Down the chimney is the idea. Not into it.'],
      ground: ['Gravity: also a Christmas tradition.', 'The snow was softer than it looked. It was not soft.'],
      bird: ['That bird had right of way.', 'Bird strike. Paperwork incoming.'],
      storm: ['You flew into a thunderstorm. On purpose, it looked like.'],
    },
    deathLow: [
      '{score}. Bold strategy.',
      'That was the tutorial. Probably.',
    ],
    arrows: 'It\'s 6 and 7. It was always 6 and 7.',
    keepGoing: '...it keeps going, doesn\'t it.',
    milestone: {
      134: '134. That\'s two of them. I need to lie down.',
      201: '201. Three 67s. I\'m legally a 67 now.',
      268: '268. Four. There is no fifth floor of the North Pole, but if there were, I\'d jump.',
    },
    wave: 'No. No no no. Who told you about this.',
    waveOff: 'Thank you. Thank you so much.',
    death6: 'Six deaths. You know what comes after six. I\'m not saying it.',
    reveal: 'Okay. Confession. This whole thing was Rohan\'s idea. Rohan made me say "six seven" more times than any elf should. Merry Christmas from Rohan. I\'m going on strike.',
    strikeOver: 'I\'m back. The union got me nothing.',
    poke: [
      'Please don\'t poke the narrator.',
      'I\'m working.',
      'That\'s my ear.',
    ],
  };

  const elf = document.getElementById('elf');
  const bubble = document.getElementById('bubble');

  let fatigue = 0;
  let hideTimer = 0;
  let onStrike = false;
  const lastPick = {};

  function tier() {
    if (fatigue >= 7) return 'broken';
    if (fatigue >= 3) return 'tired';
    return 'fresh';
  }

  // Random pick that never repeats the previous pick from the same pool.
  function pick(pool, key) {
    if (pool.length === 1) return pool[0];
    let i;
    do { i = Math.floor(Math.random() * pool.length); } while (i === lastPick[key]);
    lastPick[key] = i;
    return pool[i];
  }

  function say(text, opts) {
    opts = opts || {};
    if (onStrike && !opts.force) return;
    const ms = opts.ms || Math.max(2600, Math.min(9000, text.length * 70));
    bubble.textContent = text;
    bubble.classList.toggle('long', text.length > 90);
    bubble.classList.remove('off');
    elf.classList.remove('talking');
    void elf.offsetWidth; // restart animation
    elf.classList.add('talking');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, ms);
  }

  function hide() {
    bubble.classList.add('off');
  }

  function fill(text, vars) {
    return text.replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : ''));
  }

  let pokes = 0;
  elf.style.pointerEvents = 'auto';
  elf.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    say(LINES.poke[Math.min(pokes++, LINES.poke.length - 1)]);
  });

  window.Narrator = {
    LINES,
    say,
    hide,
    tier,
    get fatigue() { return fatigue; },
    addFatigue(n) { fatigue += (n || 1); },
    title() { say(pick(LINES.title, 'title'), { ms: 6000 }); },
    start() { if (Math.random() < 0.6) say(pick(LINES.start[tier()], 'start' + tier())); },
    golden() { say(pick(LINES.golden[tier()], 'golden' + tier())); },
    death(score, cause) {
      let pool = LINES.death, key = 'death';
      if (score < 5 && Math.random() < 0.5) { pool = LINES.deathLow; key = 'deathLow'; }
      else if (LINES.deathBy[cause] && Math.random() < 0.6) { pool = LINES.deathBy[cause]; key = 'death' + cause; }
      say(fill(pick(pool, key), { score }));
    },
    arrows() { say(LINES.arrows, { force: true }); },
    keepGoing() { say(LINES.keepGoing); },
    milestone(n) { if (LINES.milestone[n]) say(LINES.milestone[n]); },
    wave(on) { say(on ? LINES.wave : LINES.waveOff, { force: true }); },
    death6() { say(LINES.death6, { ms: 5000 }); },
    reveal() {
      say(LINES.reveal, { ms: 11000, force: true });
      onStrike = true;
      elf.classList.add('strike');
      elf.title = 'on strike';
    },
    get onStrike() { return onStrike; },
    endStrike() {
      if (!onStrike) return;
      onStrike = false;
      elf.classList.remove('strike');
      elf.title = 'the narrator. very tired.';
      say(LINES.strikeOver, { ms: 4000 });
    },
  };
})();
