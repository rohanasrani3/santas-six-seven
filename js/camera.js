/* Optional hand control.
   The hands set a TARGET HEIGHT for the sleigh (not a speed), so holding a pose holds the sleigh still.
   Modes:
     tilt   (default) palms up like the six-seven motion: left hand higher = fly higher, right hand higher = lower.
     height raise or lower both hands: the sleigh follows them.
   Jitter is removed with a One Euro filter; "level" is calibrated per player; a dead zone keeps the middle calm.
   MediaPipe Hand Landmarker is only downloaded when the player turns this on. */
(function (S) {
  'use strict';

  const VISION_VER = '0.10.14';
  const VISION_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VER}/vision_bundle.mjs`;
  const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VER}/wasm`;
  const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

  const settings = S.settings;
  const box = document.getElementById('cam');
  const video = document.getElementById('cam-video');
  const overlay = document.getElementById('cam-overlay');
  const statusEl = document.getElementById('cam-status');
  const meter = document.getElementById('cam-meter-fill');
  const marker = document.getElementById('cam-meter-mark');
  const octx = overlay.getContext('2d');

  let stream = null, landmarker = null, raf = 0, lastVideoTime = -1;
  let lastSign = 0, flips = [], motionCooldown = 0;
  let neutral = 0, calib = [], calibrated = false, lastRaw = 0, lastSeen = 0;
  const listeners = { motion: [], status: [] };

  // One Euro filter: smooth when still, responsive when moving. (Casiez et al., 2012)
  function oneEuro(minCutoff, beta, dCutoff) {
    let x = null, dx = 0, t = 0;
    const alpha = (cutoff, dt) => { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); };
    const f = (value, now) => {
      if (x === null) { x = value; t = now; return value; }
      const dt = Math.max(0.001, (now - t) / 1000);
      t = now;
      const ad = alpha(dCutoff, dt);
      dx += ad * ((value - x) / dt - dx);
      const a = alpha(minCutoff + beta * Math.abs(dx), dt);
      x += a * (value - x);
      return x;
    };
    f.reset = () => { x = null; dx = 0; };
    return f;
  }
  const filter = oneEuro(0.8, 2.5, 1);

  const cam = {
    active: false,
    loading: false,
    target: null,   // -1 (bottom) .. 1 (top), or null when no hands are visible
    get control() { return this.target; },
    hands: 0,
    status: 'off',
    on(evt, f) { listeners[evt].push(f); },
    enable, disable, recenter,
  };

  function setStatus(s, text) {
    const changed = s !== cam.status;
    cam.status = s;
    statusEl.textContent = text || '';
    box.dataset.status = s;
    if (changed) listeners.status.forEach((f) => f(s));
  }

  async function enable() {
    if (cam.active || cam.loading) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.isSecureContext) {
      setStatus('error', 'camera needs https');
      return;
    }
    cam.loading = true;
    box.classList.remove('hidden');
    setStatus('loading', 'asking for camera…');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' }, audio: false });
    } catch (e) {
      cam.loading = false;
      const denied = e && e.name === 'NotAllowedError';
      setStatus(denied ? 'denied' : 'error', denied ? 'camera blocked' : 'no camera found');
      return;
    }
    video.srcObject = stream;
    try { await video.play(); } catch (e) { /* frames still arrive */ }

    setStatus('loading', 'loading hand model…');
    try {
      if (!landmarker) {
        const vision = await import(VISION_URL);
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
        const make = (delegate) => vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        try { landmarker = await make('GPU'); } catch (e) { landmarker = await make('CPU'); }
      }
    } catch (e) {
      cam.loading = false;
      stopStream();
      setStatus('error', 'model failed to load');
      return;
    }
    cam.loading = false;
    cam.active = true;
    calibrated = false; calib = []; neutral = 0;
    filter.reset();
    setStatus('ready', 'show both palms 🤲');
    raf = requestAnimationFrame(loop);
  }

  function stopStream() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  }

  function disable() {
    cancelAnimationFrame(raf);
    stopStream();
    cam.active = false;
    cam.loading = false;
    cam.target = null;
    cam.hands = 0;
    box.classList.add('hidden');
    setStatus('off', '');
  }

  // "this is level": whatever the hands are doing right now becomes the middle
  function recenter() {
    if (settings.camMode === 'tilt') neutral += lastRaw;
    else neutral -= lastRaw;
    calibrated = true;
    filter.reset();
    box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash');
  }

  function handPoint(lm) {
    // wrist + middle knuckle: much steadier than a fingertip
    const a = lm[0], b = lm[9];
    return { x: 1 - (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; // x mirrored to match the preview
  }

  const median = (arr) => { const s = arr.slice().sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };

  function loop() {
    raf = requestAnimationFrame(loop);
    if (!landmarker || video.readyState < 2 || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;
    const now = performance.now();
    let res;
    try { res = landmarker.detectForVideo(video, now); } catch (e) { return; }
    const hands = (res && res.landmarks) || [];
    cam.hands = hands.length;
    draw(hands);

    const tilt = settings.camMode !== 'height';
    let raw = null;
    if (hands.length >= 2) {
      const pts = hands.slice(0, 2).map(handPoint).sort((p, q) => p.x - q.x); // [player's left, player's right]
      const diff = pts[1].y - pts[0].y; // > 0 when the left hand is higher
      detectMotion(diff);
      if (tilt) {
        if (!calibrated) {
          calib.push(diff);
          if (calib.length >= 20) { const m = median(calib); neutral = Math.abs(m) < 0.12 ? m : 0; calibrated = true; }
        }
        lastRaw = diff - neutral;
      } else lastRaw = 0.5 - (pts[0].y + pts[1].y) / 2 + neutral;
      raw = lastRaw;
    } else if (hands.length === 1) {
      const p = handPoint(hands[0]);
      lastRaw = (0.5 - p.y) * (tilt ? 0.8 : 1) + (tilt ? 0 : neutral);
      raw = lastRaw;
    }

    if (raw != null) {
      lastSeen = now;
      const f = filter(raw, now);
      const range = (tilt ? 0.3 : 0.32) / (settings.camSens || 1);
      let n = Math.max(-1, Math.min(1, f / range));
      const dz = 0.12;
      n = Math.abs(n) < dz ? 0 : (n - Math.sign(n) * dz) / (1 - dz);
      cam.target = n;
      setStatus('tracking', hands.length >= 2 ? (n > 0.15 ? '6 ⬆ higher' : n < -0.15 ? '7 ⬇ lower' : 'level · cruising') : 'one hand');
    } else if (now - lastSeen > 700) {
      // brief dropouts keep the last target; long ones let go
      cam.target = null;
      filter.reset();
      setStatus('ready', 'show both palms 🤲');
    }
    const c = cam.target || 0;
    meter.style.height = Math.abs(c) * 50 + '%';
    meter.style.bottom = c >= 0 ? '50%' : (50 - Math.abs(c) * 50) + '%';
    meter.classList.toggle('down', c < 0);
    marker.style.bottom = (50 + c * 50) + '%';
    marker.classList.toggle('hidden', cam.target == null);
  }

  // The six-seven motion: the hands swap places rapidly, several times.
  function detectMotion(diff) {
    const now = performance.now();
    const sign = diff > 0.07 ? 1 : diff < -0.07 ? -1 : 0;
    if (sign && sign !== lastSign) {
      if (lastSign) flips.push(now);
      lastSign = sign;
    }
    flips = flips.filter((t) => now - t < 2200);
    if (flips.length >= 4 && now > motionCooldown) {
      motionCooldown = now + 5000;
      flips = [];
      listeners.motion.forEach((f) => f());
    }
  }

  function draw(hands) {
    const W = overlay.width, H = overlay.height;
    octx.clearRect(0, 0, W, H);
    hands.forEach((lm, i) => {
      octx.fillStyle = i ? '#ffcf3f' : '#7fffb0';
      for (const p of lm) {
        octx.beginPath();
        octx.arc((1 - p.x) * W, p.y * H, 2.2, 0, Math.PI * 2);
        octx.fill();
      }
      const hp = handPoint(lm);
      octx.strokeStyle = '#fff';
      octx.lineWidth = 2;
      octx.beginPath(); octx.arc(hp.x * W, hp.y * H, 7, 0, Math.PI * 2); octx.stroke();
    });
    if (hands.length >= 2) {
      const pts = hands.slice(0, 2).map(handPoint);
      octx.strokeStyle = 'rgba(255,255,255,.6)';
      octx.setLineDash([4, 4]);
      octx.beginPath(); octx.moveTo(pts[0].x * W, pts[0].y * H); octx.lineTo(pts[1].x * W, pts[1].y * H); octx.stroke();
      octx.setLineDash([]);
    }
  }

  document.getElementById('cam-close').addEventListener('click', () => { disable(); if (S.ui) S.ui.refreshCam(); });
  document.getElementById('cam-recenter').addEventListener('click', recenter);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyC' && cam.active && !e.repeat) recenter(); });
  S.onSettings((s, patch) => { if ('camMode' in patch) { neutral = 0; calibrated = false; calib = []; filter.reset(); } });

  S.cam = cam;
})(window.S67);
