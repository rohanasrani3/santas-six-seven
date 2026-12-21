# 🛷 Santa's Six-Seven

**▶ Play: https://rohanasrani3.github.io/santas-six-seven/**

A Christmas game about two numbers. Made for Ege, HKU CSA Coding Secret Santa 2026.

## Trailer

[![Watch the trailer (2:02)](media/trailer-poster.jpg)](https://rohanasrani3.github.io/santas-six-seven/media/trailer.mp4)

**🎬 [Watch the trailer](https://rohanasrani3.github.io/santas-six-seven/media/trailer.mp4)** (2:02, sound on). Or open [`media/trailer.mp4`](media/trailer.mp4) in the repo.

It's all real gameplay, an unpaid elf, and a narrator who takes this far more seriously than it deserves.

## Controls

| Input | Does |
|---|---|
| `6` | up |
| `7` | down |
| `P` / `Esc` | pause |
| `M` | mute |
| 📷 hand control | palms up: left hand higher = up, right hand higher = down |

On a phone, hold the big **6** and **7** buttons.

Collect 🎁 for combos, grab the golden **67**, pick up power-ups (🧲 🛡️ ❤️ 🌀), dodge chimneys and birds. Reach 67 for a surprise. Jeff the elf will be commenting the whole time. Jeff is tired.

**Settings** has music and sound volume, the "six seven" voice, difficulty (chill / normal / sweaty) and a brainrot level (touch grass / brainrot / lobotomy), plus a switch for flashing and zoom effects.

## Hand control

Optional. Uses [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker), loaded from a CDN only when you switch it on. The video is processed in your browser and never leaves your device. Needs https (GitHub Pages is fine) or localhost.

## Run locally

No build step, no dependencies. Serve the folder:

```sh
python -m http.server 8000
# then open http://localhost:8000
```

All music and sound effects are synthesized in the browser (the two melodies are Jingle Bells and Silent Night, both public domain).

---

<sub>there is also `node 67.js`. you don't have to. but you could.</sub>
