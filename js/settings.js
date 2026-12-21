/* Shared namespace, storage, settings and achievements. Loaded first. */
window.S67 = window.S67 || {};
(function (S) {
  'use strict';

  const store = {
    get(k, d) {
      try { const v = localStorage.getItem('s67.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) { try { localStorage.setItem('s67.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  S.store = store;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  S.reduceMotion = reduceMotion;

  // ---------- settings ----------
  const DEFAULTS = {
    music: 0.55,          // 0..1
    sfx: 0.8,             // 0..1
    tts: true,            // the "six seven" voice
    blips: true,          // the elf's talking beeps
    brainrot: 'on',       // 'off' (touch grass) | 'on' (brainrot) | 'max' (lobotomy)
    difficulty: 'chill',  // 'chill' | 'normal' | 'sweaty'
    flashing: !reduceMotion,
    retro: false,
    muted: false,
    camMode: 'tilt',      // 'tilt' (six-seven scale) | 'height' (raise both hands)
    camSens: 1,           // 0.5 .. 2
  };
  const saved = store.get('settings', null);
  const settings = Object.assign({}, DEFAULTS, saved || {});
  if (!saved && reduceMotion) settings.brainrot = 'off';
  const listeners = [];

  S.settings = settings;
  S.saveSettings = function (patch) {
    Object.assign(settings, patch);
    store.set('settings', settings);
    listeners.forEach((f) => f(settings, patch));
  };
  S.onSettings = (f) => listeners.push(f);

  // ---------- achievements ----------
  const ACH = [
    { id: 'first', icon: '🛷', name: 'Wishlist Granted', desc: 'Start your first run.' },
    { id: 'golden', icon: '🪙', name: 'Lucky Numbers', desc: 'Grab a golden 67.' },
    { id: 'win', icon: '🏆', name: 'Sixty-Sevened', desc: 'Reach 67 presents.' },
    { id: 'overtime', icon: '⏱️', name: 'Unpaid Overtime', desc: 'Reach 134.' },
    { id: 'combo', icon: '🔥', name: 'Combo Brain', desc: 'Get a x20 combo.' },
    { id: 'near', icon: '😳', name: 'Close Shave', desc: '5 near misses in one run.' },
    { id: 'survive', icon: '⌛', name: '67 Seconds', desc: 'Survive for 67 seconds.' },
    { id: 'frenzy', icon: '🌀', name: 'Frenzied', desc: 'Trigger a brainrot frenzy.' },
    { id: 'deaths', icon: '💀', name: 'Six, Then Seven', desc: 'Fall 7 times. Jeff has something to say.' },
    { id: 'camera', icon: '📷', name: 'Hands Where I Can See Them', desc: 'Play a run with hand control.' },
    { id: 'motion', icon: '🤲', name: 'The Motion', desc: 'Do the six-seven motion on camera.', secret: true },
    { id: 'wave', icon: '👋', name: 'Hand-Wave Enjoyer', desc: 'Type 6767 on the home screen.', secret: true },
    { id: 'konami', icon: '🕹️', name: 'Wrong Meme', desc: 'Enter a different, older code.', secret: true },
    { id: 'moon', icon: '🌝', name: 'Moon Unit', desc: 'Click the moon 7 times.', secret: true },
    { id: 'poke', icon: '👉', name: 'Workplace Harassment', desc: 'Poke Jeff 7 times.', secret: true },
    { id: 'arrows', icon: '⬆️', name: 'Arrow Key Andy', desc: 'Try the arrow keys.', secret: true },
    { id: 'lobotomy', icon: '🧠', name: 'Lobotomy Speedrun', desc: 'Play a run on lobotomy mode.' },
    { id: 'patch', icon: '📜', name: 'Read the Patch Notes', desc: 'Nobody reads the patch notes.', secret: true },
  ];
  const unlocked = new Set(store.get('ach', []));

  function toast(html) {
    const wrap = document.getElementById('toasts');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = html;
    wrap.appendChild(el);
    setTimeout(() => el.classList.add('out'), 3400);
    setTimeout(() => el.remove(), 4000);
  }
  S.toast = toast;

  S.ach = {
    list: ACH,
    has: (id) => unlocked.has(id),
    count: () => unlocked.size,
    total: ACH.length,
    unlock(id) {
      if (unlocked.has(id)) return false;
      const a = ACH.find((x) => x.id === id);
      if (!a) return false;
      unlocked.add(id);
      store.set('ach', [...unlocked]);
      toast(`<span class="t-icon">${a.icon}</span><span><small>achievement unlocked</small><b>${a.name}</b></span>`);
      if (S.audio) S.audio.sfx('achieve');
      if (S.ui && S.ui.refreshAch) S.ui.refreshAch();
      return true;
    },
    reset() { unlocked.clear(); store.set('ach', []); },
  };

  S.resetProgress = function () {
    ['best', 'bestWave', 'deaths', 'revealed', 'ach', 'visits', 'moon67'].forEach((k) => {
      try { localStorage.removeItem('s67.' + k); } catch (e) { /* ignore */ }
    });
    unlocked.clear();
  };
})(window.S67);
