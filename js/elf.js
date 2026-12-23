/* Jeff. Senior elf. Unpaid. The narrator of this game, against his will.
   He breathes, blinks, follows you with his eyes, sips coffee, checks his watch, covers his ears when
   the game says "six seven", facepalms when you crash, and falls asleep if you leave him alone. */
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
      'Someone called me a sigma yesterday. I looked it up. I\'m not. I\'m an elf.',
      'I tried mewing. My jaw hurts and my face is still like this.',
      'I\'ve been told to say "no cap" to connect with the youth. No cap. Please pay me.',
      'My aura has been negative since 1987. That\'s not a meme. That\'s a medical record.',
      'Tung tung tung. That\'s the sound of my soul knocking. Nobody answers.',
      'Someone keeps typing GYATT in the comments. I don\'t know what it means and I refuse to find out.',
      'If you hear a weird noise when Santa crashes, that\'s not the sleigh. I\'m not saying what it is.',
    ],
    start: {
      fresh: ['Off you go. Presents good, chimneys bad.', 'Fly safe. Or don\'t. I\'m not your mum.', 'Remember: 6 is up. 7 is down. I didn\'t design this.', 'Lock in. That\'s what you people say, right? Lock in.'],
      tired: ['Here we go again.', 'Another lap. Wonderful.', 'I was a toy-making elf once. I had dreams.'],
      broken: ['...', 'Fly. Just fly.', 'I have seen things. Numbers, mostly. Two of them.'],
    },
    golden: {
      fresh: ['Oh. You found a 67. Wonderful.', 'That one was gold. I asked you not to.', 'Please don\'t make a habit of that.'],
      tired: ['Again.', 'Every time you touch gold, a reindeer sighs.', 'You could just... not.', 'I can hear it in my sleep now.'],
      broken: ['six. seven. are you happy.', 'I\'ve stopped counting. The game hasn\'t.', 'My therapist says I need to set boundaries with integers.', 'The numbers are inside the walls.'],
    },
    hit: ['Ow. Not me. You.', 'That\'s coming out of your hearts, not my wages.', 'Careful. I\'m not paid enough to watch that.', 'The chimney is fine, by the way. Thanks for asking.', 'Bird: 1. Santa: 0.', 'That\'s an L. I\'ve been told to say that.'],
    lastHeart: ['One heart left. No pressure. Some pressure.', 'Last heart. I\'d say be careful, but here we are.'],
    death: [
      'You fell at {score}. Not 67. Something to aim for.',
      'Santa will be filing a complaint.',
      'The presents will be delivered by email this year.',
      'A brief flight. A full report has been sent to the North Pole.',
      'Follow for part two. Please don\'t.',
      'Mission failed. We\'ll get them next time. "We." I\'m not getting anything.',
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
    camOn: 'Camera on. Hold both palms up, like you\'re weighing two things. Left hand higher, the sleigh flies higher. Level hands, it cruises. Hold still and it stays put. Yes, it\'s the motion. Yes, I hate it.',
    camLoading: 'Loading the hand model. It\'s a few megabytes of pure science. Hold on.',
    camDenied: 'No camera access. Honestly? Respect.',
    camFail: 'The camera didn\'t work. The keyboard is right there. 6 and 7. Same as always.',
    motion: ['You did the motion. On camera. In 2026.', 'I saw that. Everybody saw that.', 'The motion detected. Aura recalculating.'],
    moon: ['That\'s the moon. Please stop clicking it.', 'The moon is not a button.', 'The moon has asked you to stop.', 'It is a very tired moon.', 'Stop.', 'Last warning.', 'Fine. Now it\'s a 67 moon. Look what you\'ve done.'],
    konami: 'Wrong meme. That one\'s from 1986. Here, have retro mode. Go wild.',
    settings: {
      lobotomy: 'Lobotomy mode. You chose this. I want that on record.',
      grass: 'Touch grass mode. Very calm. Suspiciously calm.',
      chill: 'Chill difficulty. Five hearts. No shame. Some shame.',
      sweaty: 'Sweaty mode. One heart. You must really like chimneys.',
    },
    trailer: 'Oh good. A trailer. For the game you are already playing. I\'m in it. I wasn\'t paid for that either.',
    patch: 'You read the patch notes. Nobody reads the patch notes. I don\'t know how to feel.',
    attention: 'Your attention span hit zero. I\'ve been told to do something about it. Here. Booms.',
    pause: ['Paused. I\'ll just stand here, then.', 'Take your time. I\'ve got nowhere to be. Ever.'],
    wake: ['I\'m awake. I was resting my eyes.', 'I wasn\'t asleep. I was buffering.', 'Huh? Six? Seven? I\'m up. I\'m up.'],
    cameo: {
      bombardiro: 'Was that a crocodile flying a plane? Don\'t answer. I don\'t want to know.',
      tralalero: 'A shark. In trainers. On the North Pole. Sure.',
      tungtung: 'Something is knocking. Three times. It\'s always three times.',
      ballerina: 'A dancing coffee. I\'m too tired to question it.',
      lirili: 'An elephant in a cactus. That\'s the most normal thing that happened today.',
      chimpanzini: 'A monkey in a banana. The banana is in charge, I think.',
    },
    shades: 'Oh, you\'re cool now. Sunglasses. At night. Very sensible.',
    subscribe: 'I don\'t have a channel. I don\'t know why that button is there. Don\'t click it.',
  };

  // ---------- SVG portrait ----------
  const SKIN = '#f6cfae';
  const svg = `
<svg viewBox="0 0 200 236" class="elf-svg" aria-hidden="true">
  <defs>
    <clipPath id="eyeClipL"><ellipse cx="78" cy="122" rx="12" ry="13"/></clipPath>
    <clipPath id="eyeClipR"><ellipse cx="122" cy="122" rx="12" ry="13"/></clipPath>
    <radialGradient id="faceShade" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#fbdcc0"/><stop offset="1" stop-color="#efbd98"/></radialGradient>
    <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34b06a"/><stop offset="1" stop-color="#227a47"/></linearGradient>
  </defs>
  <g class="elf-root">
    <g class="torso">
      <path d="M30 236 Q36 186 100 180 Q164 186 170 236Z" fill="url(#coat)"/>
      <path d="M58 190 L100 210 L142 190 L136 182 L100 197 L64 182Z" fill="#e0353b"/>
      <circle cx="100" cy="216" r="4" fill="#ffcf3f"/>
      <circle cx="100" cy="230" r="4" fill="#ffcf3f"/>
      <rect x="112" y="210" width="38" height="16" rx="3" fill="#fff" stroke="#c9c9c9"/>
      <text x="131" y="222" font-size="10" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" fill="#1a2040">JEFF</text>
    </g>
    <g class="sign">
      <rect x="16" y="150" width="6" height="90" fill="#8b5a2b"/>
      <g transform="rotate(-8 28 170)">
        <rect x="-6" y="146" width="68" height="42" rx="3" fill="#fffaf0" stroke="#8b5a2b" stroke-width="3"/>
        <text x="28" y="164" font-size="12" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" fill="#e0353b">ON</text>
        <text x="28" y="180" font-size="12" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" fill="#e0353b">STRIKE</text>
      </g>
    </g>
    <g class="head">
      <g class="ear earL"><path d="M50 116 L6 84 L56 146Z" fill="#efbd98"/><path d="M44 112 L16 92 L48 132Z" fill="#f39a9a" opacity=".35"/></g>
      <g class="ear earR"><path d="M150 116 L194 84 L144 146Z" fill="#efbd98"/><path d="M156 112 L184 92 L152 132Z" fill="#f39a9a" opacity=".35"/></g>
      <ellipse cx="100" cy="128" rx="54" ry="57" fill="url(#faceShade)"/>
      <circle class="cheek" cx="66" cy="150" r="10" fill="#f39a9a" opacity=".45"/>
      <circle class="cheek" cx="134" cy="150" r="10" fill="#f39a9a" opacity=".45"/>
      <g class="bags">
        <path d="M66 138 Q78 145 90 138" stroke="#8a6aa8" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M110 138 Q122 145 134 138" stroke="#8a6aa8" stroke-width="3" fill="none" stroke-linecap="round"/>
      </g>
      <g class="eyes-normal">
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
      </g>
      <g class="eyes-happy" stroke="#2a1d12" stroke-width="3.5" fill="none" stroke-linecap="round">
        <path d="M67 126 Q78 112 89 126"/><path d="M111 126 Q122 112 133 126"/>
      </g>
      <g class="eyes-wince" stroke="#2a1d12" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M68 115 L86 122 L68 129"/><path d="M132 115 L114 122 L132 129"/>
      </g>
      <g class="eyes-closed" stroke="#2a1d12" stroke-width="3" fill="none" stroke-linecap="round">
        <path d="M67 124 Q78 130 89 124"/><path d="M111 124 Q122 130 133 124"/>
      </g>
      <path class="brow browL" d="M66 102 L90 102" stroke="#7a4a22" stroke-width="5" stroke-linecap="round"/>
      <path class="brow browR" d="M110 102 L134 102" stroke="#7a4a22" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="100" cy="140" rx="8" ry="7" fill="#eea084"/>
      <path class="mouth closed" d="M88 162 Q100 166 112 162" stroke="#6b2a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <ellipse class="mouth open" cx="100" cy="163" rx="8" ry="6" fill="#6b2a1a"/>
      <ellipse class="mouth yawn" cx="100" cy="164" rx="10" ry="13" fill="#6b2a1a"/>
      <path class="sweat" d="M146 84 Q152 96 146 100 Q140 96 146 84Z" fill="#7ec8ff" stroke="#3a8fd0" stroke-width="1.5"/>
      <path class="tear" d="M72 138 Q76 150 72 154 Q68 150 72 138Z" fill="#7ec8ff"/>
      <g class="hat">
        <path d="M44 96 C52 40 112 8 176 42 C150 38 138 56 156 96 Z" fill="#2e9e5b"/>
        <path d="M96 30 C120 20 150 24 176 42 C160 40 148 46 146 56 Z" fill="#26824b"/>
        <path d="M40 98 Q100 70 160 98 L160 84 Q100 56 40 84Z" fill="#fff"/>
        <circle class="bell" cx="178" cy="46" r="9" fill="#ffcf3f" stroke="#c98a10" stroke-width="2"/>
      </g>
    </g>
    <g class="arm armL">
      <path class="sleeve" d="M64 194 Q50 212 50 230" stroke="#2e9e5b" stroke-width="15" fill="none" stroke-linecap="round"/>
      <circle class="cuff" cx="50" cy="232" r="9" fill="none" stroke="#fff" stroke-width="3"/>
      <circle class="hand" cx="50" cy="232" r="8" fill="${SKIN}" stroke="#e2a982" stroke-width="1.5"/>
      <g class="watch"><circle cx="0" cy="0" r="5" fill="#ffcf3f" stroke="#8a5a10" stroke-width="1.5"/><path d="M0 0 L0 -3 M0 0 L2 1" stroke="#1a2040" stroke-width="1"/></g>
    </g>
    <g class="arm armR">
      <path class="sleeve" d="M136 194 Q150 212 150 230" stroke="#2e9e5b" stroke-width="15" fill="none" stroke-linecap="round"/>
      <g class="mug">
        <rect x="-4" y="-22" width="28" height="32" rx="4" fill="#fff" stroke="#c9c9c9" stroke-width="2"/>
        <path d="M24 -14 Q35 -12 35 -5 Q35 3 24 3" stroke="#c9c9c9" stroke-width="4" fill="none"/>
        <text x="10" y="-2" font-size="10" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" fill="#e0353b">WHY</text>
        <path class="steam" d="M4 -26 q4 -8 0 -14 M14 -26 q4 -8 0 -14" stroke="#ffffff" stroke-width="2" fill="none" opacity=".7"/>
      </g>
      <circle class="cuff" cx="150" cy="232" r="9" fill="none" stroke="#fff" stroke-width="3"/>
      <circle class="hand" cx="150" cy="232" r="8" fill="${SKIN}" stroke="#e2a982" stroke-width="1.5"/>
    </g>
    <g class="zzz" font-family="system-ui,sans-serif" font-weight="900" fill="#cfe0ff">
      <text x="150" y="70" font-size="16">z</text><text x="162" y="52" font-size="20">z</text><text x="176" y="30" font-size="26">Z</text>
    </g>
  </g>
</svg>`;

  // faces
  const MOODS = {
    fresh: { lid: 9, bags: 0, browL: 'M66 100 L90 98', browR: 'M110 98 L134 100', mouth: 'M88 160 Q100 168 112 160', pupil: 6 },
    tired: { lid: 15, bags: 0.6, browL: 'M66 100 L90 104', browR: 'M110 104 L134 100', mouth: 'M88 163 Q100 163 112 163', pupil: 5.5 },
    broken: { lid: 18, bags: 1, browL: 'M66 98 L90 106', browR: 'M110 106 L134 98', mouth: 'M86 164 Q93 158 100 164 Q107 170 114 164', pupil: 3.5, tear: true },
    strike: { lid: 11, bags: 0.6, browL: 'M66 96 L90 106', browR: 'M110 106 L134 96', mouth: 'M88 167 Q100 158 112 167', pupil: 5 },
    shock: { lid: 0, bags: 0.3, browL: 'M66 92 L90 90', browR: 'M110 90 L134 92', mouth: 'M92 163 Q100 163 108 163', pupil: 4, open: true },
    smug: { lid: 14, bags: 0.2, browL: 'M66 98 L90 100', browR: 'M110 96 L134 92', mouth: 'M88 163 Q104 166 114 157', pupil: 5.5 },
    happy: { lid: 0, bags: 0, browL: 'M66 96 L90 94', browR: 'M110 94 L134 96', mouth: 'M84 158 Q100 176 116 158', pupil: 6, eyes: 'happy' },
    wince: { lid: 0, bags: 0.3, browL: 'M66 104 L90 98', browR: 'M110 98 L134 104', mouth: 'M88 164 L94 160 L100 164 L106 160 L112 164', pupil: 6, eyes: 'wince' },
    panic: { lid: 0, bags: 0.5, browL: 'M66 94 L90 98', browR: 'M110 98 L134 94', mouth: 'M90 164 Q100 156 110 164', pupil: 2.5, open: true, sweat: true },
    sleep: { lid: 0, bags: 0.6, browL: 'M66 102 L90 104', browR: 'M110 104 L134 102', mouth: 'M95 164 Q100 168 105 164', pupil: 5, eyes: 'closed' },
    yawn: { lid: 0, bags: 0.6, browL: 'M66 98 L90 102', browR: 'M110 102 L134 98', mouth: 'M95 164 Q100 168 105 164', pupil: 5, eyes: 'closed', yawn: true },
  };

  // arms: shoulder → hand. L = viewer's left.
  const REST_L = { d: 'M64 194 Q50 212 50 230', h: [50, 232] };
  const REST_R = { d: 'M136 194 Q150 212 150 230', h: [150, 232] };
  const POSES = {
    rest: { L: REST_L, R: REST_R },
    mug: { L: REST_L, R: { d: 'M136 194 Q156 206 160 214', h: [160, 214] }, mug: true },
    sip: { L: REST_L, R: { d: 'M136 194 Q160 184 126 170', h: [124, 170] }, mug: true },
    facepalm: { L: REST_L, R: { d: 'M136 194 Q172 160 124 128', h: [122, 126] }, big: true },
    ears: { L: { d: 'M64 194 Q26 166 44 124', h: [44, 122] }, R: { d: 'M136 194 Q174 166 156 124', h: [156, 122] }, big: true },
    cheer: { L: { d: 'M64 194 Q42 160 30 118', h: [30, 114] }, R: { d: 'M136 194 Q158 160 170 118', h: [170, 114] } },
    pointL: { L: { d: 'M64 194 Q40 188 14 178', h: [12, 177] }, R: REST_R },
    pointR: { L: REST_L, R: { d: 'M136 194 Q162 196 188 206', h: [190, 207] } },
    pointUp: { L: REST_L, R: { d: 'M136 194 Q154 160 152 118', h: [152, 114] } },
    clap: { L: { d: 'M64 194 Q76 214 94 212', h: [95, 212] }, R: { d: 'M136 194 Q124 214 106 212', h: [105, 212] } },
    shrug: { L: { d: 'M64 194 Q42 198 36 178', h: [36, 176] }, R: { d: 'M136 194 Q158 198 164 178', h: [164, 176] } },
    watch: { L: { d: 'M64 194 Q88 214 110 200', h: [112, 199] }, R: REST_R, watch: true },
    wave: { L: REST_L, R: { d: 'M136 194 Q162 172 166 140', h: [166, 136] } },
    think: { L: REST_L, R: { d: 'M136 194 Q154 188 118 168', h: [116, 168] } },
    sign: { L: { d: 'M64 194 Q42 196 24 184', h: [22, 184] }, R: REST_R },
  };

  // ---------- DOM ----------
  const wrap = document.getElementById('elf-wrap');
  const portrait = document.getElementById('elf-portrait');
  const bubble = document.getElementById('elf-bubble');
  const textEl = document.getElementById('elf-text');
  const moreEl = document.getElementById('elf-more');
  portrait.innerHTML = svg;
  const q = (sel) => portrait.querySelector(sel);
  const qa = (sel) => portrait.querySelectorAll(sel);
  const svgEl = q('svg');
  const arms = {
    L: { sleeve: q('.armL .sleeve'), hand: q('.armL .hand'), cuff: q('.armL .cuff') },
    R: { sleeve: q('.armR .sleeve'), hand: q('.armR .hand'), cuff: q('.armR .cuff') },
  };
  const mugEl = q('.mug'), watchEl = q('.watch');
  const pupils = qa('.pupil'), glints = qa('.glint'), lids = qa('.lid');

  let fatigue = 0;
  let forcedMood = null;
  let onStrike = false;
  let typing = null;
  let hideTimer = 0, queueTimer = 0, reactTimer = 0;
  let queue = [];
  let lastSaid = 0;
  let reaction = null;      // { face, pose, cls }
  let mode = 'big';
  let curMood = 'fresh';
  const lastPick = {};

  function tier() {
    if (fatigue >= 7) return 'broken';
    if (fatigue >= 3) return 'tired';
    return 'fresh';
  }

  // ---------- rendering the face + arms ----------
  function applyFace(m) {
    curMood = m;
    const d = MOODS[m] || MOODS.fresh;
    lids.forEach((el) => el.setAttribute('height', d.lid));
    q('.bags').setAttribute('opacity', d.bags);
    q('.browL').setAttribute('d', d.browL);
    q('.browR').setAttribute('d', d.browR);
    q('.mouth.closed').setAttribute('d', d.mouth);
    pupils.forEach((el) => el.setAttribute('r', d.pupil));
    svgEl.dataset.eyes = d.eyes || 'normal';
    svgEl.classList.toggle('sweaty', !!d.sweat);
    svgEl.classList.toggle('teary', !!d.tear);
    svgEl.classList.toggle('yawning', !!d.yawn);
    portrait.classList.toggle('shock-open', !!d.open);
    wrap.dataset.mood = m;
  }

  function applyPose(name) {
    const p = POSES[name] || POSES.rest;
    ['L', 'R'].forEach((side) => {
      const a = p[side], el = arms[side];
      el.sleeve.setAttribute('d', a.d);
      el.hand.setAttribute('cx', a.h[0]); el.hand.setAttribute('cy', a.h[1]);
      el.cuff.setAttribute('cx', a.h[0]); el.cuff.setAttribute('cy', a.h[1]);
      el.hand.setAttribute('r', p.big ? 11 : 8);
    });
    mugEl.style.display = p.mug ? 'inline' : 'none';
    if (p.mug) mugEl.setAttribute('transform', `translate(${p.R.h[0] - 2} ${p.R.h[1] + 2})`);
    watchEl.style.display = p.watch ? 'inline' : 'none';
    if (p.watch) watchEl.setAttribute('transform', `translate(${p.L.h[0] - 9} ${p.L.h[1] + 2})`);
    svgEl.dataset.pose = name;
  }

  function basePose() {
    if (onStrike) return 'sign';
    const t = tier();
    return t === 'fresh' ? 'rest' : 'mug';
  }
  function baseFace() { return onStrike ? 'strike' : forcedMood || tier(); }

  function refresh() {
    if (sleeping) { applyFace('sleep'); applyPose('rest'); return; }
    applyFace(reaction && reaction.face ? reaction.face : baseFace());
    applyPose(reaction && reaction.pose ? reaction.pose : basePose());
  }
  const refreshMood = refresh;

  // ---------- reactions ----------
  const REACT = {
    golden: { pose: 'ears', face: 'wince', ms: 1300, cls: 'r-shake' },
    hit: { pose: 'shrug', face: 'shock', ms: 1000, cls: 'r-jolt' },
    death: { pose: 'facepalm', face: 'tired', ms: 3200, cls: 'r-droop' },
    combo: { pose: 'clap', face: 'smug', ms: 2200, cls: 'r-clap' },
    frenzy: { pose: 'cheer', face: 'panic', ms: 3000, cls: 'r-panic' },
    win: { pose: 'cheer', face: 'happy', ms: 3200, cls: 'r-bounce' },
    near: { pose: 'shrug', face: 'shock', ms: 900, cls: 'r-jolt' },
    event: { pose: 'pointR', face: 'smug', ms: 2000 },
    start: { pose: 'wave', face: 'fresh', ms: 1500, cls: 'r-wave' },
    hello: { pose: 'wave', face: 'happy', ms: 1800, cls: 'r-wave' },
    think: { pose: 'think', face: 'tired', ms: 2500 },
    poke: { pose: 'shrug', face: 'wince', ms: 900, cls: 'r-jolt' },
    moon: { pose: 'pointUp', face: 'shock', ms: 1500 },
    motion: { pose: 'facepalm', face: 'tired', ms: 2200, cls: 'r-droop' },
    cameo: { pose: 'pointUp', face: 'shock', ms: 1800, cls: 'r-jolt' },
    shades: { pose: 'clap', face: 'smug', ms: 1600, cls: 'r-clap' },
    sip: { pose: 'sip', face: 'sleep', ms: 1800 },
    watch: { pose: 'watch', face: 'tired', ms: 1800 },
    yawn: { pose: 'cheer', face: 'yawn', ms: 1900, cls: 'r-stretch' },
    shrug: { pose: 'shrug', face: 'smug', ms: 1400 },
    tired: { pose: 'facepalm', face: 'tired', ms: 1800, cls: 'r-droop' },
  };
  const ANIM_CLASSES = ['r-shake', 'r-jolt', 'r-droop', 'r-clap', 'r-panic', 'r-bounce', 'r-wave', 'r-stretch'];

  function react(name, ms) {
    const r = REACT[name];
    if (!r || sleeping) return;
    clearTimeout(reactTimer);
    reaction = r;
    ANIM_CLASSES.forEach((c) => portrait.classList.remove(c));
    void portrait.offsetWidth;
    if (r.cls && !S.reduceMotion) portrait.classList.add(r.cls);
    refresh();
    reactTimer = setTimeout(() => {
      reaction = null;
      if (r.cls) portrait.classList.remove(r.cls);
      refresh();
    }, ms || r.ms);
  }

  // ---------- life: blinking, breathing, eyes that follow you, idle fidgets, sleep ----------
  let look = null;          // { x, y, t } in client coords
  let lastInput = performance.now();
  let sleeping = false;

  function setPupils(dx, dy) {
    pupils.forEach((el, i) => { el.setAttribute('cx', (i ? 122 : 78) + dx); el.setAttribute('cy', 124 + dy); });
    glints.forEach((el, i) => { el.setAttribute('cx', (i ? 124 : 80) + dx); el.setAttribute('cy', 121 + dy); });
  }

  let saccade = { x: 0, y: 0, next: 0 };
  function eyeTick(now) {
    let dx, dy;
    if (look && now - look.t < 2500) {
      const r = portrait.getBoundingClientRect();
      const ex = r.left + r.width * 0.5, ey = r.top + r.height * 0.52;
      const vx = look.x - ex, vy = look.y - ey;
      const len = Math.hypot(vx, vy) || 1;
      const k = Math.min(1, len / 220);
      dx = (vx / len) * 4.5 * k;
      dy = (vy / len) * 3.5 * k;
    } else {
      if (now > saccade.next) {
        saccade = { x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.3) * 4, next: now + 900 + Math.random() * 1800 };
      }
      dx = saccade.x; dy = saccade.y;
    }
    setPupils(dx, dy);
  }

  function blink() {
    if (S.reduceMotion || sleeping) return;
    const base = (MOODS[curMood] || MOODS.fresh).lid;
    lids.forEach((el) => el.setAttribute('height', 30));
    setTimeout(() => lids.forEach((el) => el.setAttribute('height', (MOODS[curMood] || MOODS.fresh).lid || base)), 110);
  }
  (function blinkLoop() {
    blink();
    if (Math.random() < 0.2) setTimeout(blink, 220); // double blink
    setTimeout(blinkLoop, 2600 + Math.random() * 3200);
  })();

  const IDLE_BIG = ['sip', 'watch', 'yawn', 'shrug', 'think', 'ears', 'bell', 'look', 'sip'];
  const IDLE_DOCK = ['sip', 'bell', 'ears', 'look', 'watch'];
  function idleTick() {
    const now = performance.now();
    if (typing || reaction || sleeping || onStrike || document.hidden) return;
    const pool = mode === 'big' ? IDLE_BIG : IDLE_DOCK;
    const pickIdle = pool[Math.floor(Math.random() * pool.length)];
    if (pickIdle === 'bell') {
      portrait.classList.remove('r-bell'); void portrait.offsetWidth; portrait.classList.add('r-bell');
      S.audio.sfx('bell');
    } else if (pickIdle === 'ears') {
      portrait.classList.remove('r-ears'); void portrait.offsetWidth; portrait.classList.add('r-ears');
    } else if (pickIdle === 'look') {
      saccade = { x: -4, y: 0, next: now + 700 };
      setTimeout(() => { saccade = { x: 4, y: 0, next: performance.now() + 700 }; }, 700);
    } else if (pickIdle === 'sip' && tier() === 'fresh' && Math.random() < 0.5) {
      react('watch');
    } else react(pickIdle);
  }
  (function idleLoop() {
    idleTick();
    setTimeout(idleLoop, (mode === 'big' ? 5500 : 9000) + Math.random() * 4000);
  })();

  function sleepTick() {
    const now = performance.now();
    const canSleep = mode === 'big' && S.game && S.game.state === 'home' && !typing && !onStrike;
    if (!sleeping && canSleep && now - lastInput > 35000) {
      sleeping = true;
      hide();
      portrait.classList.add('asleep');
      refresh();
    }
  }
  setInterval(sleepTick, 1000);

  function wake() {
    lastInput = performance.now();
    if (!sleeping) return;
    sleeping = false;
    portrait.classList.remove('asleep');
    refresh();
    say(pick(L.wake, 'wake'), { force: true, mood: 'shock' });
  }

  let lookRaf = 0;
  window.addEventListener('pointermove', (e) => {
    if (mode === 'big') look = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (performance.now() - lastInput > 1000) wake();
  });
  window.addEventListener('pointerdown', wake, true);
  window.addEventListener('keydown', wake, true);
  (function eyeLoop(now) {
    eyeTick(now || performance.now());
    lookRaf = requestAnimationFrame(eyeLoop);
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
    const base = { fresh: 560, tired: 470, broken: 400, strike: 330, shock: 700, smug: 520, happy: 640, panic: 760, wince: 600 }[curMood] || 520;
    return base * (0.9 + Math.random() * 0.25);
  }

  function say(text, opts) {
    opts = opts || {};
    if (onStrike && !opts.force) return false;
    const now = performance.now();
    if (opts.low && now - lastSaid < 3500) return false;
    lastSaid = now;
    if (sleeping) { sleeping = false; portrait.classList.remove('asleep'); }
    if (!opts.fromQueue) { queue = []; clearTimeout(queueTimer); }
    if (opts.mood) forcedMood = opts.mood;
    if (opts.react) react(opts.react);
    refresh();

    clearTimeout(hideTimer);
    if (typing) cancelAnimationFrame(typing.raf);
    bubble.classList.remove('off');
    bubble.classList.toggle('long', text.length > 110);
    moreEl.classList.toggle('hidden', !opts.more);
    wrap.classList.add('speaking');
    portrait.classList.remove('pop'); void portrait.offsetWidth; portrait.classList.add('pop');
    textEl.textContent = '';
    const speed = S.reduceMotion ? 0 : (opts.speed || 28);
    const start = performance.now();
    let shown = 0;
    const done = () => {
      textEl.textContent = text;
      typing = null;
      portrait.classList.remove('talking', 'mouth-open');
      wrap.classList.remove('speaking');
      if (!opts.sticky) {
        const ms = opts.ms || Math.max(2800, Math.min(10000, text.length * 65));
        hideTimer = setTimeout(() => { hide(); if (opts.onDone) opts.onDone(); }, ms);
      } else if (opts.onDone) opts.onDone();
      if (!opts.keepMood) { forcedMood = null; refresh(); }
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
      if (n >= text.length) { done(); return; }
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
    S.audio.sfx('blip', 300);
    const line = L.poke[Math.min(pokes, L.poke.length - 1)];
    pokes++;
    react('poke');
    say(line, { force: true, mood: pokes > 3 ? 'strike' : 'wince' });
    if (pokes === 7) S.ach.unlock('poke');
  });

  applyFace('fresh');
  applyPose('rest');

  // ---------- public API ----------
  S.elf = {
    L, say, hide, sayQueue, advance, pick, fill, tier, react,
    get fatigue() { return fatigue; },
    addFatigue(n) { fatigue += (n || 1); refresh(); },
    setMode(m) {
      mode = m;
      wrap.className = 'elf-' + m;
      refresh();
      if (m === 'dock') look = null;
    },
    setMood(m) { forcedMood = m; refresh(); },
    clearMood() { forcedMood = null; refresh(); },
    lookAt(x, y) { look = { x, y, t: performance.now() }; },
    line(key, vars, opts) {
      let pool = key.split('.').reduce((o, k) => (o ? o[k] : null), L);
      if (pool && !Array.isArray(pool) && typeof pool === 'object') pool = pool[tier()];
      if (!pool) return false;
      return say(fill(pick(pool, key), vars), opts);
    },
    get onStrike() { return onStrike; },
    strike() { onStrike = true; reaction = null; refresh(); },
    endStrike() {
      if (!onStrike) return;
      onStrike = false;
      refresh();
      say(L.strikeOver, { ms: 4000, mood: 'smug' });
    },
  };
})(window.S67);
