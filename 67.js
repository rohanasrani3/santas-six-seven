#!/usr/bin/env node
// node 67.js
// No dependencies. No reason. Merry Christmas.

'use strict';

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const green = (s) => c('32', s);
const gold = (s) => c('1;33', s);
const brown = (s) => c('33', s);
const dim = (s) => c('2', s);
const ORNAMENTS = [['o', '31'], ['@', '35'], ['o', '36'], ['o', '33'], ['@', '34']];

const HEIGHT = 10;

// Fixed ornament slots so the tree looks the same every frame; only colours twinkle.
const slots = new Set();
for (let row = 1; row < HEIGHT; row++) {
  for (let i = 0; i < row * 2 + 1; i++) {
    if (((row * 7 + i * 6) % 11) === 0) slots.add(`${row}:${i}`);
  }
}

function frame(tick) {
  const out = [];
  const pad = (n) => ' '.repeat(n);
  out.push(pad(HEIGHT) + gold(tick % 2 ? '*' : '+'));
  for (let row = 1; row < HEIGHT; row++) {
    let line = pad(HEIGHT - row);
    for (let i = 0; i < row * 2 + 1; i++) {
      if (slots.has(`${row}:${i}`)) {
        const [ch, code] = ORNAMENTS[(row + i + tick) % ORNAMENTS.length];
        line += c(code, ch);
      } else {
        const last = row * 2;
        line += green(i === 0 ? '/' : i === last ? '\\' : '*');
      }
    }
    out.push(line);
  }
  // the trunk. look closely.
  out.push(pad(HEIGHT - 1) + brown('|6|'));
  out.push(pad(HEIGHT - 1) + brown('|7|'));
  out.push('');
  const center = (s) => pad(Math.max(0, HEIGHT - Math.floor(s.length / 2)));
  out.push(center('merry six-sevenmas') + gold('merry six-sevenmas'));
  out.push(center('(leave it in 2026. please.)') + dim('(leave it in 2026. please.)'));
  return out;
}

const FRAMES = color ? 12 : 1;
let tick = 0;
let printed = 0;

function draw() {
  const lines = frame(tick);
  if (printed) process.stdout.write(`\x1b[${printed}A`);
  process.stdout.write(lines.map((l) => l + '\x1b[K').join('\n') + '\n');
  printed = lines.length;
  tick++;
  if (tick < FRAMES) setTimeout(draw, 250);
}

if (color) draw();
else console.log(frame(0).join('\n'));
