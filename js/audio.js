/* Audio: a tiny chiptune sequencer, synthesized sound effects and text-to-speech.
   Every sound is generated in the browser. No audio files, no samples. */
(function (S) {
  'use strict';

  const settings = S.settings;
  let ctx = null, master, musicBus, sfxBus, duckGain, noiseBuf, distCurve;

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master = ctx.createGain();
    master.connect(comp);
    comp.connect(ctx.destination);
    duckGain = ctx.createGain();
    duckGain.connect(master);
    musicBus = ctx.createGain();
    musicBus.connect(duckGain);
    sfxBus = ctx.createGain();
    sfxBus.connect(master);
    applyVolumes();

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    distCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; distCurve[i] = Math.tanh(x * 4); }
    return ctx;
  }

  function applyVolumes() {
    if (!ctx) return;
    const m = settings.muted ? 0 : 1;
    musicBus.gain.setTargetAtTime(settings.music * 0.32 * m, ctx.currentTime, 0.05);
    sfxBus.gain.setTargetAtTime(settings.sfx * 0.55 * m, ctx.currentTime, 0.05);
    if (settings.muted) hush();
  }
  S.onSettings(applyVolumes);

  function unlock() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  // ---------- building blocks ----------
  function tone(o) {
    if (!ctx) return;
    const now = ctx.currentTime + (o.t || 0);
    const dur = o.dur || 0.1;
    const vol = o.vol == null ? 0.3 : o.vol;
    const attack = o.attack || 0.005;
    const release = Math.min(o.release || 0.05, dur);
    const osc = ctx.createOscillator();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, now);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, now + dur);
    if (o.detune) osc.detune.value = o.detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + attack);
    g.gain.setValueAtTime(vol, now + Math.max(attack, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    let node = osc;
    if (o.vibrato) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = o.vibrato;
      lg.gain.value = o.vibDepth || 12;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(now); lfo.stop(now + dur + 0.05);
    }
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.lp;
      node.connect(f); node = f;
    }
    if (o.dist) {
      const ws = ctx.createWaveShaper();
      ws.curve = distCurve;
      node.connect(ws); node = ws;
    }
    node.connect(g);
    g.connect(o.bus || sfxBus);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  function noise(o) {
    if (!ctx) return;
    const now = ctx.currentTime + (o.t || 0);
    const dur = o.dur || 0.2;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.f || 1000, now);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, now + dur);
    f.Q.value = o.q || 1;
    const g = ctx.createGain();
    const vol = o.vol == null ? 0.3 : o.vol;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(now, Math.random());
    src.stop(now + dur + 0.05);
  }

  // ---------- sound effects ----------
  const SFX = {
    pickup(n) {
      const f = 660 * Math.pow(2, Math.min(n || 0, 14) / 12);
      tone({ type: 'square', f, dur: 0.07, vol: 0.14 });
      tone({ type: 'square', f: f * 1.5, t: 0.05, dur: 0.09, vol: 0.12 });
    },
    golden() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ type: 'triangle', f, t: i * 0.055, dur: 0.16, vol: 0.22 }));
      noise({ filter: 'highpass', f: 6000, dur: 0.5, vol: 0.12, t: 0.1 });
    },
    power() {
      tone({ type: 'sawtooth', f: 300, f2: 1200, dur: 0.35, vol: 0.12, lp: 3000 });
      tone({ type: 'square', f: 600, f2: 2400, t: 0.06, dur: 0.3, vol: 0.08 });
    },
    heal() { [523, 784, 1047].forEach((f, i) => tone({ type: 'sine', f, t: i * 0.08, dur: 0.25, vol: 0.25 })); },
    shield() {
      tone({ type: 'triangle', f: 400, f2: 800, dur: 0.25, vol: 0.25 });
      tone({ type: 'triangle', f: 800, f2: 1600, t: 0.12, dur: 0.25, vol: 0.18 });
    },
    shieldPop() { noise({ filter: 'bandpass', f: 2500, f2: 600, dur: 0.25, vol: 0.4, q: 3 }); tone({ type: 'sine', f: 900, f2: 200, dur: 0.2, vol: 0.2 }); },
    hit() {
      noise({ filter: 'lowpass', f: 900, dur: 0.25, vol: 0.5 });
      tone({ type: 'sine', f: 180, f2: 45, dur: 0.28, vol: 0.7 });
      tone({ type: 'triangle', f: 320, f2: 140, dur: 0.12, vol: 0.3 });
    },
    death() {
      // sad trombone, but it's a sawtooth that has given up
      const notes = [392, 370, 349, 330];
      notes.forEach((f, i) => tone({
        type: 'sawtooth', f, t: i * 0.32, dur: i === 3 ? 0.9 : 0.3, vol: 0.18, lp: 1400,
        vibrato: i === 3 ? 6 : 0, vibDepth: 10, release: 0.1,
      }));
    },
    boom() {
      tone({ type: 'sine', f: 110, f2: 36, dur: 1.1, vol: 0.9, dist: true, release: 0.8 });
      noise({ filter: 'lowpass', f: 300, dur: 0.35, vol: 0.4 });
    },
    whoosh() { noise({ filter: 'bandpass', f: 400, f2: 3500, dur: 0.3, vol: 0.3, q: 2 }); },
    click() { tone({ type: 'square', f: 880, dur: 0.035, vol: 0.1 }); },
    hover() { tone({ type: 'square', f: 1320, dur: 0.02, vol: 0.04 }); },
    achieve() {
      [784, 1047, 1319, 1568].forEach((f, i) => tone({ type: 'triangle', f, t: i * 0.07, dur: 0.22, vol: 0.2 }));
      noise({ filter: 'highpass', f: 7000, dur: 0.6, vol: 0.1, t: 0.15 });
    },
    airhorn() {
      [[0, 0.11], [0.15, 0.11], [0.3, 0.5]].forEach(([t, dur]) => {
        [466, 470, 233].forEach((f) => tone({ type: 'sawtooth', f, t, dur, vol: 0.09, lp: 2800, release: 0.04 }));
      });
    },
    scratch() {
      noise({ filter: 'bandpass', f: 1800, f2: 300, dur: 0.18, vol: 0.45, q: 4 });
      noise({ filter: 'bandpass', f: 300, f2: 2000, dur: 0.18, vol: 0.4, q: 4, t: 0.17 });
    },
    blip(pitch) { tone({ type: 'square', f: pitch || 520, dur: 0.045, vol: 0.06, release: 0.03 }); },
    countdown() { tone({ type: 'square', f: 988, dur: 0.08, vol: 0.12 }); },
    near() { noise({ filter: 'bandpass', f: 800, f2: 4000, dur: 0.22, vol: 0.25, q: 3 }); tone({ type: 'square', f: 1568, t: 0.05, dur: 0.06, vol: 0.08 }); },
    moon() { tone({ type: 'sine', f: 220, f2: 440, dur: 0.3, vol: 0.2, vibrato: 8 }); },
    bell() { noise({ filter: 'highpass', f: 7000, dur: 0.12, vol: 0.12 }); tone({ type: 'sine', f: 2637, dur: 0.25, vol: 0.05 }); },
    tung() {
      // a wooden knock: a short pitched thump plus a click
      tone({ type: 'triangle', f: 420, f2: 260, dur: 0.12, vol: 0.45 });
      noise({ filter: 'bandpass', f: 1400, dur: 0.05, vol: 0.35, q: 6 });
    },
    bomb() { tone({ type: 'sine', f: 1500, f2: 380, dur: 0.55, vol: 0.06 }); },
    error() {
      tone({ type: 'square', f: 523, dur: 0.11, vol: 0.09 });
      tone({ type: 'square', f: 392, t: 0.12, dur: 0.18, vol: 0.09 });
    },
    ding() {
      tone({ type: 'sine', f: 1319, dur: 0.6, vol: 0.18, release: 0.5 });
      tone({ type: 'sine', f: 1760, t: 0.08, dur: 0.6, vol: 0.12, release: 0.5 });
    },
    fart() {
      // a deeply unserious noise
      const f0 = 70 + Math.random() * 30;
      tone({ type: 'sawtooth', f: f0, f2: f0 * 0.6, dur: 0.55, vol: 0.32, lp: 420, vibrato: 22 + Math.random() * 10, vibDepth: 18, release: 0.2 });
      noise({ filter: 'lowpass', f: 300, dur: 0.5, vol: 0.18 });
    },
    shades() {
      [392, 523, 659].forEach((f, i) => tone({ type: 'square', f, t: i * 0.07, dur: 0.1, vol: 0.08 }));
      tone({ type: 'sawtooth', f: 98, t: 0.22, dur: 0.35, vol: 0.18, lp: 600 });
    },
  };

  function sfx(name, arg) {
    if (!ctx || settings.sfx <= 0 || settings.muted || !SFX[name]) return;
    try { SFX[name](arg); } catch (e) { /* never let a sound crash the game */ }
  }

  // ---------- music ----------
  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function freq(n) {
    const m = /^([A-G]#?)(\d)$/.exec(n);
    const midi = (Number(m[2]) + 1) * 12 + NOTE[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  function seq(str) { // "E5:2 E5:2 R:4" -> [[note,len]]
    return str.trim().split(/\s+/).map((t) => { const [n, l] = t.split(':'); return [n, Number(l)]; });
  }
  function bassFromRoots(roots, barLen, pattern) {
    const out = [];
    for (const r of roots) {
      for (const [semi, len] of pattern) {
        const base = freq(r + '2') * Math.pow(2, semi / 12);
        out.push([base, len]);
      }
    }
    return out;
    // pattern lengths must add to barLen
  }

  // Jingle Bells (James Lord Pierpont, 1857, public domain). Unit = eighth note.
  const JINGLE_MEL = seq(`
    E5:2 E5:2 E5:4  E5:2 E5:2 E5:4  E5:2 G5:2 C5:3 D5:1  E5:8
    F5:2 F5:2 F5:3 F5:1  F5:2 E5:2 E5:2 E5:1 E5:1  E5:2 D5:2 D5:2 E5:2  D5:4 G5:4
    E5:2 E5:2 E5:4  E5:2 E5:2 E5:4  E5:2 G5:2 C5:3 D5:1  E5:8
    F5:2 F5:2 F5:3 F5:1  F5:2 E5:2 E5:2 E5:1 E5:1  G5:2 G5:2 F5:2 D5:2  C5:8`);
  const JINGLE_BASS = bassFromRoots(
    ['C', 'C', 'C', 'C', 'F', 'C', 'D', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'], 8,
    [[0, 2], [7, 2], [12, 2], [7, 2]]);

  // Silent Night (Franz Xaver Gruber, 1818, public domain). 3/4, unit = eighth note.
  const SILENT_MEL = seq(`
    G4:3 A4:1 G4:2 E4:6  G4:3 A4:1 G4:2 E4:6  D5:4 D5:2 B4:6  C5:4 C5:2 G4:6
    A4:4 A4:2 C5:3 B4:1 A4:2  G4:3 A4:1 G4:2 E4:6  A4:4 A4:2 C5:3 B4:1 A4:2  G4:3 A4:1 G4:2 E4:6
    D5:4 D5:2 F5:3 D5:1 B4:2  C5:6 E5:6  C5:2 G4:2 E4:2 G4:3 F4:1 D4:2  C4:12`);
  const SILENT_BASS = bassFromRoots(
    ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G', 'C', 'C', 'C', 'G', 'C', 'C'], 6,
    [[12, 2], [19, 2], [24, 2]]);

  const SONGS = {
    jingle: { unit: 60 / 150 / 2, mel: JINGLE_MEL, bass: JINGLE_BASS, drums: true, melType: 'square', melVol: 0.13 },
    silent: { unit: 60 / 92 / 2, mel: SILENT_MEL, bass: SILENT_BASS, drums: false, melType: 'triangle', melVol: 0.2, bassType: 'sine', bassVol: 0.12 },
  };

  let song = null, songName = null, rate = 1, timer = 0;
  const tracks = {};

  function play(name) {
    if (!init()) return;
    if (songName === name && timer) return;
    stop(true);
    song = SONGS[name];
    songName = name;
    const start = ctx.currentTime + 0.08;
    tracks.mel = { i: 0, next: start, data: song.mel };
    tracks.bass = { i: 0, next: start, data: song.bass };
    tracks.drum = { i: 0, next: start };
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    applyVolumes();
    timer = setInterval(schedule, 25);
    schedule();
  }

  function stop(immediate) {
    clearInterval(timer);
    timer = 0;
    songName = null;
    if (!ctx) return;
    if (!immediate) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      setTimeout(applyVolumes, 900);
    }
  }

  // "tape stop": the music dies with you
  function tapeStop() {
    if (!ctx || !timer) return;
    clearInterval(timer);
    timer = 0;
    songName = null;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
    musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
    tone({ type: 'sawtooth', f: 520, f2: 60, dur: 0.6, vol: 0.12, lp: 1200, bus: sfxBus });
    setTimeout(applyVolumes, 1200);
  }

  function setRate(r) { rate = r; }

  function schedule() {
    if (!song) return;
    const horizon = ctx.currentTime + 0.15;
    const u = song.unit / rate;
    const m = tracks.mel;
    while (m.next < horizon) {
      const [n, len] = m.data[m.i];
      if (n !== 'R') {
        tone({ type: song.melType, f: freq(n), t: m.next - ctx.currentTime, dur: len * u * 0.92, vol: song.melVol, bus: musicBus, release: Math.min(0.12, len * u * 0.5) });
        if (song.drums && rate > 1.2) tone({ type: 'square', f: freq(n) * 2, t: m.next - ctx.currentTime, dur: len * u * 0.5, vol: 0.04, bus: musicBus });
      }
      m.next += len * u;
      m.i = (m.i + 1) % m.data.length;
    }
    const b = tracks.bass;
    while (b.next < horizon) {
      const [f, len] = b.data[b.i];
      tone({ type: song.bassType || 'triangle', f, t: b.next - ctx.currentTime, dur: len * u * 0.85, vol: song.bassVol || 0.28, bus: musicBus, release: 0.05 });
      b.next += len * u;
      b.i = (b.i + 1) % b.data.length;
    }
    if (song.drums) {
      const d = tracks.drum;
      while (d.next < horizon) {
        const t = d.next - ctx.currentTime;
        if (d.i % 4 === 0) tone({ type: 'sine', f: 150, f2: 45, t, dur: 0.12, vol: 0.5, bus: musicBus });
        if (d.i % 8 === 4) noise({ filter: 'bandpass', f: 1800, t, dur: 0.1, vol: 0.18, bus: musicBus });
        if (d.i % 2 === 1) noise({ filter: 'highpass', f: 8000, t, dur: 0.05, vol: 0.07, bus: musicBus }); // sleigh bells
        if (rate > 1.2 && d.i % 2 === 0) noise({ filter: 'highpass', f: 6000, t, dur: 0.04, vol: 0.06, bus: musicBus });
        d.next += u;
        d.i++;
      }
    }
  }

  function duck(amount, seconds) {
    if (!ctx) return;
    const now = ctx.currentTime;
    duckGain.gain.cancelScheduledValues(now);
    duckGain.gain.setTargetAtTime(amount, now, 0.05);
    if (seconds) duckGain.gain.setTargetAtTime(1, now + seconds, 0.2);
  }

  // ---------- text-to-speech ----------
  const hasTTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let voice = null;
  function pickVoice() {
    if (!hasTTS) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => /^en[-_](US|GB)/i.test(v.lang) && /Google|Samantha|Daniel|Aria|Jenny|Guy|Natural/i.test(v.name))
      || vs.find((v) => /^en/i.test(v.lang)) || null;
  }
  if (hasTTS) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

  function speak(text, o) {
    o = o || {};
    if (!settings.tts || settings.muted || !hasTTS) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : 'en-US';
      u.rate = o.rate != null ? o.rate : 0.9 + Math.random() * 0.2;
      u.pitch = o.pitch != null ? o.pitch : 0.9 + Math.random() * 0.3;
      u.volume = o.volume != null ? o.volume : 1;
      speechSynthesis.speak(u);
      duck(0.45, 1.2);
    } catch (e) { /* no voice, no problem */ }
  }
  function hush() { if (hasTTS) speechSynthesis.cancel(); }

  S.audio = { unlock, sfx, play, stop, tapeStop, setRate, duck, speak, hush, get playing() { return songName; } };
})(window.S67);
