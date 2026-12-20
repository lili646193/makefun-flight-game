// Screen-space flight effects: afterburner streaks and wing-bank speed lines.

import { VIEW } from './config.js';

function rnd(i, k) {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSpeedStreaks(ctx, aircraft, time) {
  const boost = Math.max(0, Math.min(1, (aircraft.speed - 62) / 34));
  const roll = Math.abs(aircraft.roll) * 0.3;
  const strength = Math.min(1, boost + roll);
  if (strength < 0.08) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i += 1) {
    const angle = rnd(i, 1) * Math.PI * 2;
    const radius = 140 + rnd(i, 2) * 420;
    const cycle = (rnd(i, 3) + time * (1.2 + rnd(i, 4) * 1.6)) % 1;
    const r = radius * (0.55 + cycle * 0.75);
    const len = 16 + rnd(i, 5) * 40 + boost * 40;
    const x1 = VIEW.cx + Math.cos(angle) * r;
    const y1 = VIEW.cy + Math.sin(angle) * r * 0.58;
    const x2 = VIEW.cx + Math.cos(angle) * (r + len);
    const y2 = VIEW.cy + Math.sin(angle) * (r + len) * 0.58;
    ctx.strokeStyle = `rgba(205, 240, 255, ${0.05 + 0.3 * strength * (1 - cycle)})`;
    ctx.lineWidth = 1.1 + rnd(i, 6) * 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}
