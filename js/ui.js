/* Menus, modals, easter eggs and the glue between them. Loaded last. */
(function (S) {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const settings = S.settings, audio = S.audio, elf = S.elf, rot = S.rot, ach = S.ach, store = S.store;
  const el = {
    splash: $('#splash'), home: $('#home'), over: $('#gameover'), paused: $('#paused'), card: $('#card-wrap'), modal: $('#modal'),
    homeBest: $('#home-best'), waveBadge: $('#wave-badge'), achCount: $('#ach-count'),
    btnCam: $('#btn-cam'), btnPauseCam: $('#btn-pause-cam'), mute: $('#btn-mute'), keepGoing: $('#keep-going'),
  };

  let entered = false;
  let currentModal = null;

  const show = (x) => x.classList.remove('hidden');
  const hide = (x) => x.classList.add('hidden');
  function hideScreens() { [el.home, el.over, el.paused, el.card].forEach(hide); }

  // every button clicks
  document.addEventListener('pointerdown', () => audio.unlock(), true);
  $$('.btn, .round, .seg button, .toggle').forEach((b) => {
    b.addEventListener('click', () => audio.sfx('click'));
    b.addEventListener('pointerenter', () => audio.sfx('hover'));
  });

  // ---------- splash ----------
  function enter() {
    if (entered) return;
    entered = true;
    audio.unlock();
    hide(el.splash);
    S.game.goHome();
    const visits = store.get('visits', 0) + 1;
    store.set('visits', visits);
    setTimeout(() => {
      if (visits === 1) elf.sayQueue(elf.L.homeFirst, { mood: 'tired' });
      else {
        const vars = { deaths: S.game.deaths, best: S.game.best };
        const lines = elf.L.homeBack.filter((l) => (!l.includes('{deaths}') || vars.deaths > 0) && (!l.includes('{best}') || vars.best > 0));
        elf.sayQueue([elf.fill(elf.pick(lines, 'homeBack'), vars)]);
      }
    }, 450);
  }
  el.splash.addEventListener('pointerdown', (e) => { e.preventDefault(); enter(); });
  window.addEventListener('keydown', (e) => {
    if (!entered && !e.repeat && !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { e.stopImmediatePropagation(); enter(); }
  }, true);
  ['#btn6', '#btn7'].forEach((id) => $(id).addEventListener('pointerdown', (e) => {
    if (!entered) { e.stopImmediatePropagation(); enter(); }
  }, true));

  // ---------- screens ----------
  function showHome() {
    hideScreens();
    closeModal();
    show(el.home);
    refreshHome();
  }
  function refreshHome() {
    const b = S.game.best;
    el.homeBest.textContent = b > 0 ? `best: ${b}${S.game.wave ? ' 🤲' : ''} · difficulty: ${settings.difficulty}` : `difficulty: ${settings.difficulty}`;
    el.waveBadge.classList.toggle('hidden', !S.game.wave);
    refreshAch();
    refreshCam();
  }
  function showPlaying() { hideScreens(); closeModal(); }
  const cardEl = $('#card');
  cardEl.querySelector('.card-cover').addEventListener('pointerdown', (e) => { e.stopPropagation(); cardEl.classList.add('opened'); audio.sfx('whoosh'); });
  function showCard() {
    cardEl.classList.remove('opened');
    setTimeout(() => { if (S.game.state === 'card') audio.sfx('whoosh'); }, 1300);
    show(el.card);
    setTimeout(() => { if (S.game.state === 'card') el.keepGoing.focus({ preventScroll: true }); }, 2300);
  }
  function hideCard() { hide(el.card); el.keepGoing.blur(); }
  function showPause() { show(el.paused); refreshCam(); }
  function hidePause() { hide(el.paused); closeModal(); }

  function showOver(st) {
    hideScreens();
    $('#go-score').textContent = st.score;
    $('#go-best').textContent = st.isBest ? '🎉 new best!' : `best: ${st.best}`;
    $('#go-aura').textContent = Math.round(st.aura).toLocaleString('en-US');
    $('#go-combo').textContent = st.maxCombo;
    $('#go-near').textContent = st.nearCount;
    $('#go-time').textContent = Math.round(st.time) + 's';
    show(el.over);
  }

  $('#btn-play').addEventListener('click', () => S.game.start());
  $('#btn-retry').addEventListener('click', () => S.game.start());
  $('#btn-home').addEventListener('click', () => S.game.goHome());
  $('#btn-resume').addEventListener('click', () => S.game.resume());
  $('#btn-pause-home').addEventListener('click', () => { S.game.resume(); S.game.goHome(); });
  $('#btn-pause').addEventListener('click', () => { if (S.game.state === 'playing') S.game.pause(); else if (S.game.state === 'paused') S.game.resume(); });
  el.keepGoing.addEventListener('click', () => S.game.closeCard());

  // ---------- mute ----------
  function toggleMute() {
    S.saveSettings({ muted: !settings.muted });
    refreshMute();
    if (!settings.muted) audio.sfx('click');
  }
  function refreshMute() {
    el.mute.textContent = settings.muted ? '🔇' : '🔊';
    el.mute.setAttribute('aria-pressed', String(!!settings.muted));
  }
  el.mute.addEventListener('click', toggleMute);
  refreshMute();

  // ---------- camera ----------
  function refreshCam() {
    const st = S.cam.status;
    const label = S.cam.active ? 'ON' : S.cam.loading ? 'loading…' : st === 'denied' ? 'blocked' : st === 'error' ? 'failed' : 'OFF';
    [el.btnCam, el.btnPauseCam].forEach((b) => {
      b.querySelector('b').textContent = label;
      b.classList.toggle('on', S.cam.active);
    });
  }
  function toggleCam() {
    if (S.cam.active || S.cam.loading) { S.cam.disable(); refreshCam(); return; }
    elf.say(elf.L.camLoading, { force: true, mood: 'tired' });
    S.cam.enable();
    refreshCam();
  }
  el.btnCam.addEventListener('click', toggleCam);
  el.btnPauseCam.addEventListener('click', toggleCam);
  S.cam.on('status', (st) => {
    refreshCam();
    if (st === 'ready' && !S.cam._announced) { S.cam._announced = true; elf.say(elf.L.camOn, { force: true, mood: 'smug' }); }
    if (st === 'denied') elf.say(elf.L.camDenied, { force: true, mood: 'smug' });
    if (st === 'error') elf.say(elf.L.camFail, { force: true, mood: 'tired' });
  });

  // ---------- modals ----------
  function openModal(page) {
    currentModal = page;
    $$('.modal-page').forEach((p) => p.classList.toggle('hidden', p.dataset.page !== page));
    show(el.modal);
    if (page === 'settings') syncSettings();
    if (page === 'ach') buildAch();
    if (page === 'patch') { ach.unlock('patch'); elf.say(elf.L.patch, { force: true, mood: 'shock' }); }
    $('.modal-panel').classList.toggle('wide', page === 'trailer');
    if (page === 'trailer') {
      const v = $('#trailer-video');
      v.muted = !!S.settings.muted;
      audio.duck(0);
      elf.say(elf.L.trailer, { force: true, mood: 'tired' });
      const p = v.play(); if (p && p.catch) p.catch(() => { /* the controls are right there */ });
    }
  }
  function closeModal() {
    if (currentModal === 'trailer') { $('#trailer-video').pause(); audio.duck(1); }
    currentModal = null; hide(el.modal);
  }
  $('#modal-close').addEventListener('click', closeModal);
  el.modal.addEventListener('pointerdown', (e) => { if (e.target === el.modal) closeModal(); });
  window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && currentModal) { e.stopImmediatePropagation(); closeModal(); } }, true);
  $('#btn-settings').addEventListener('click', () => openModal('settings'));
  $('#btn-pause-settings').addEventListener('click', () => openModal('settings'));
  $('#btn-how').addEventListener('click', () => openModal('how'));
  $('#btn-trailer').addEventListener('click', () => openModal('trailer'));
  $('#btn-ach').addEventListener('click', () => openModal('ach'));
  $('#version').addEventListener('click', () => openModal('patch'));

  // settings controls
  const music = $('#set-music'), sfx = $('#set-sfx');
  music.addEventListener('input', () => S.saveSettings({ music: Number(music.value) }));
  sfx.addEventListener('input', () => S.saveSettings({ sfx: Number(sfx.value) }));
  sfx.addEventListener('change', () => audio.sfx('pickup', 4));
  const camSens = $('#set-camsens');
  camSens.addEventListener('input', () => S.saveSettings({ camSens: Number(camSens.value) }));
  $$('.toggle').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.key;
    S.saveSettings({ [k]: !settings[k] });
    if (k === 'tts' && settings.tts) audio.speak('six seven');
    syncSettings();
  }));
  $$('.seg').forEach((seg) => seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const k = seg.dataset.key, v = b.dataset.val;
    if (settings[k] === v) return;
    S.saveSettings({ [k]: v });
    if (k === 'brainrot') {
      if (v === 'max') { elf.say(elf.L.settings.lobotomy, { force: true, mood: 'shock' }); rot.boom('🧠 LOBOTOMY MODE 🧠'); }
      if (v === 'off') elf.say(elf.L.settings.grass, { force: true, mood: 'smug' });
      if (v === 'on') rot.caption('BRAINROT: ON 🧠');
    }
    if (k === 'difficulty' && elf.L.settings[v]) elf.say(elf.L.settings[v], { force: true });
    syncSettings();
    refreshHome();
  }));
  let resetArmed = 0;
  $('#btn-reset').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (Date.now() - resetArmed > 3000) {
      resetArmed = Date.now();
      b.textContent = 'Sure? Click again';
      setTimeout(() => { b.textContent = 'Reset everything'; }, 3000);
      return;
    }
    S.resetProgress();
    S.game.resetStats();
    b.textContent = 'Done. Fresh start.';
    elf.say('Everything is gone. Your best, your achievements. Like it never happened. I remember, though.', { force: true, mood: 'tired' });
    refreshHome();
  });

  function syncSettings() {
    music.value = settings.music;
    sfx.value = settings.sfx;
    camSens.value = settings.camSens;
    $$('.toggle').forEach((b) => {
      const on = !!settings[b.dataset.key];
      b.classList.toggle('on', on);
      b.textContent = on ? 'ON' : 'OFF';
      b.setAttribute('aria-pressed', String(on));
    });
    $$('.seg').forEach((seg) => seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', settings[seg.dataset.key] === b.dataset.val)));
    $('#retro-row').classList.toggle('hidden', !ach.has('konami') && !settings.retro);
  }

  // ---------- achievements ----------
  function refreshAch() { el.achCount.textContent = `${ach.count()}/${ach.total}`; if (currentModal === 'ach') buildAch(); }
  function buildAch() {
    const grid = $('#ach-grid');
    grid.innerHTML = '';
    ach.list.forEach((a) => {
      const got = ach.has(a.id);
      const d = document.createElement('div');
      d.className = 'ach' + (got ? ' got' : '');
      d.innerHTML = `<span class="ach-icon">${got || !a.secret ? a.icon : '❓'}</span><div><b></b><small></small></div>`;
      d.querySelector('b').textContent = got || !a.secret ? a.name : 'Secret';
      d.querySelector('small').textContent = got || !a.secret ? a.desc : 'Find it yourself.';
      grid.appendChild(d);
    });
  }

  // ---------- home easter eggs ----------
  // Konami code: wrong meme, but you get retro mode
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
  let kIdx = 0;
  window.addEventListener('keydown', (e) => {
    if (S.game.state !== 'home' && S.game.state !== 'over') return;
    kIdx = e.code === KONAMI[kIdx] ? kIdx + 1 : (e.code === KONAMI[0] ? 1 : 0);
    if (kIdx === KONAMI.length) {
      kIdx = 0;
      ach.unlock('konami');
      S.saveSettings({ retro: !settings.retro });
      elf.say(elf.L.konami, { force: true, mood: 'smug' });
      rot.boom(settings.retro ? '🕹️ RETRO MODE' : 'RETRO OFF');
    }
  });

  // the title is a button now. it shouldn't be.
  let titleClicks = 0;
  $('#home-title').addEventListener('click', (e) => {
    const t = e.currentTarget;
    t.classList.remove('wobble'); void t.offsetWidth; t.classList.add('wobble');
    titleClicks++;
    audio.sfx('boom');
    if (titleClicks % 3 === 0) audio.speak('six seven');
    if (titleClicks === 6) elf.say('Six clicks on the title. You know what the seventh one does. Everyone knows.', { force: true, mood: 'tired' });
    if (titleClicks === 7) { rot.boom('6️⃣7️⃣'); elf.say('Yes. It does nothing. It was always nothing.', { force: true, mood: 'smug' }); }
  });

  function firstGesture() { /* audio is already unlocked by the splash; kept for API compatibility */ }

  S.ui = {
    showHome, refreshHome, showPlaying, showCard, hideCard, showPause, hidePause, showOver,
    modalOpen: () => !!currentModal,
    firstGesture, toggleMute, refreshAch, refreshCam,
  };

  refreshAch();
  syncSettings();
})(window.S67);
