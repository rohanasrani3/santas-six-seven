/* Optional hand control. Hold both palms up like the six-seven motion:
   left hand higher = up, right hand higher = down. One hand also works (raise it to go up).
   MediaPipe Hand Landmarker is only downloaded when the player turns this on. */
(function (S) {
  'use strict';

  const VISION_VER = '0.10.14';
  const VISION_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VER}/vision_bundle.mjs`;
  const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VER}/wasm`;
  const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

  const box = document.getElementById('cam');
  const video = document.getElementById('cam-video');
  const overlay = document.getElementById('cam-overlay');
  const statusEl = document.getElementById('cam-status');
  const meter = document.getElementById('cam-meter-fill');
  const octx = overlay.getContext('2d');

  let stream = null, landmarker = null, raf = 0, lastVideoTime = -1;
  let smooth = 0;
  let lastSign = 0, flips = [], motionCooldown = 0;
  const listeners = { motion: [], status: [] };

  const cam = {
    active: false,     // camera is on and the model is running
    loading: false,
    control: null,     // -1..1 (positive = up), or null when no hands are visible
    hands: 0,
    status: 'off',
    on(evt, f) { listeners[evt].push(f); },
    enable, disable,
  };

  function setStatus(s, text) {
    cam.status = s;
    statusEl.textContent = text || '';
    box.dataset.status = s;
    listeners.status.forEach((f) => f(s));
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
      setStatus(e && e.name === 'NotAllowedError' ? 'denied' : 'error', e && e.name === 'NotAllowedError' ? 'camera blocked' : 'no camera found');
      return;
    }
    video.srcObject = stream;
    try { await video.play(); } catch (e) { /* autoplay quirks; frames still arrive */ }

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
    cam.control = null;
    cam.hands = 0;
    box.classList.add('hidden');
    setStatus('off', '');
  }

  function handPoint(lm) {
    // average of wrist and middle-finger knuckle: steadier than a fingertip
    const a = lm[0], b = lm[9];
    return { x: 1 - (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; // x mirrored to match the preview
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    if (!landmarker || video.readyState < 2 || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;
    let res;
    try { res = landmarker.detectForVideo(video, performance.now()); } catch (e) { return; }
    const hands = (res && res.landmarks) || [];
    cam.hands = hands.length;
    draw(hands);

    let raw = null;
    if (hands.length >= 2) {
      const pts = hands.slice(0, 2).map(handPoint).sort((p, q) => p.x - q.x); // [player's left, player's right]
      const diff = pts[1].y - pts[0].y; // > 0 when the left hand is higher
      raw = diff / 0.2;
      detectMotion(diff);
    } else if (hands.length === 1) {
      const p = handPoint(hands[0]);
      raw = (0.5 - p.y) / 0.22;
    }

    if (raw == null) {
      cam.control = null;
      smooth = 0;
      setStatus('ready', 'show both palms 🤲');
    } else {
      raw = Math.max(-1, Math.min(1, raw));
      if (Math.abs(raw) < 0.15) raw = 0; // dead zone so steady hands hover
      smooth += (raw - smooth) * 0.45;
      cam.control = smooth;
      setStatus('tracking', hands.length >= 2 ? (smooth > 0.1 ? '6 ⬆' : smooth < -0.1 ? '7 ⬇' : 'hovering') : 'one hand');
    }
    const c = cam.control || 0;
    meter.style.height = Math.abs(c) * 50 + '%';
    meter.style.bottom = c >= 0 ? '50%' : (50 - Math.abs(c) * 50) + '%';
    meter.classList.toggle('down', c < 0);
  }

  // The six-seven motion: the hands swap places rapidly, several times.
  function detectMotion(diff) {
    const now = performance.now();
    const sign = diff > 0.06 ? 1 : diff < -0.06 ? -1 : 0;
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
    });
  }

  document.getElementById('cam-close').addEventListener('click', () => {
    disable();
    if (S.ui) S.ui.refreshCam();
  });

  S.cam = cam;
})(window.S67);
