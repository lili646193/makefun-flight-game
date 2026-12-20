// Pause and result overlays: landing-cleared, terrain-impact and clock-expired cards with
// score, ring tally, best combo, flight time and replay prompt.

import { FIELD, FONT, MONO, VIEW } from './config.js';
import { roundedRect } from './topcard.js';

export function drawPause(ctx) {
  const W = VIEW.w;
  const H = VIEW.h;
  ctx.fillStyle = 'rgba(2, 8, 15, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(VIEW.cx - 640, (H - 720) * 0.5);
  roundedRect(ctx, 400, 214, 480, 264, 18);
  ctx.fillStyle = 'rgba(6, 16, 27, 0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffc857';
  ctx.font = `700 12px ${MONO}`;
  ctx.fillText('FLIGHT SUSPENDED', 640, 258);
  ctx.fillStyle = '#f2f9ff';
  ctx.font = `800 48px ${FONT}`;
  ctx.fillText('PAUSED', 640, 314);
  ctx.fillStyle = 'rgba(190, 214, 232, 0.9)';
  ctx.font = `500 15px ${FONT}`;
  ctx.fillText('The ridge waits. P or Escape resumes the run.', 640, 368);
  ctx.fillStyle = '#ffd47a';
  ctx.font = `700 14px ${MONO}`;
  ctx.fillText('R  RESTART THE CIRCUIT', 640, 418);
  ctx.fillStyle = 'rgba(151, 228, 255, 0.88)';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('Space or click to resume', 640, 446);
  ctx.restore();
}

function stat(ctx, label, value, x, color) {
  roundedRect(ctx, x, 446, 168, 76, 12);
  ctx.fillStyle = 'rgba(8, 20, 32, 0.7)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(151, 210, 238, 0.75)';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText(label, x + 84, 463);
  ctx.fillStyle = color;
  ctx.font = `700 26px ${MONO}`;
  ctx.fillText(value, x + 84, 494);
}

function confetti(ctx, phase) {
  const colors = ['#ffd47a', '#ffb05c', '#7ee8ff', '#fff4e0', '#ff8f7a'];
  ctx.save();
  for (let i = 0; i < 46; i += 1) {
    const a = Math.sin(i * 91.7 + 3.1) * 43758.5453;
    const b = Math.sin(i * 37.3 + 9.4) * 24634.6345;
    const fx = a - Math.floor(a);
    const fy = b - Math.floor(b);
    let x = fx * W;
    const y = (fy * 760 + phase * 46) % 760 - 20;
    const inCenter = x > 286 && x < 994 && y > 118 && y < 626;
    if (inCenter) {
      x = x < W / 2 ? 60 + fx * 220 : 1000 + fx * 220;
    }
    const sway = Math.sin(phase * 2 + i * 1.7) * 12;
    const size = 3 + (i % 4) * 1.8;
    ctx.save();
    ctx.translate(x + sway, y);
    ctx.rotate(phase * (1 + (i % 5) * 0.4) + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.55 + 0.35 * ((i % 3) / 2);
    ctx.fillRect(-size, -size * 0.45, size * 2, size * 0.9);
    ctx.restore();
  }
  ctx.restore();
}

function finishFlair(ctx, phase) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const cx = 640;
  const cy = 338;
  for (let i = 0; i < 22; i += 1) {
    const a = (i / 22) * Math.PI * 2 + Math.sin(phase * 0.6) * 0.06;
    const r0 = 96 + (i % 3) * 6;
    const r1 = r0 + 26 + (i % 4) * 9;
    ctx.strokeStyle = `rgba(255, 214, 132, ${0.11 + (i % 2) * 0.05})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 214, 132, 0.26)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 214, 132, 0.12)';
  ctx.beginPath();
  ctx.arc(cx, cy, 104, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // CLEARED stamp.
  ctx.save();
  ctx.translate(898, 178);
  ctx.rotate(-0.14);
  ctx.strokeStyle = 'rgba(255, 216, 138, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 226, 164, 0.92)';
  ctx.font = `800 9px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CLEARED', 0, 0);
  ctx.restore();
  confetti(ctx, phase);
}

function crashFlair(ctx, phase) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [ox, oy, dir] of [[312, 146, 1], [968, 598, -1]]) {
    for (let i = 0; i < 7; i += 1) {
      const a = (dir > 0 ? 0.35 : Math.PI + 0.35) + (i - 3) * 0.24 + Math.sin(phase + i) * 0.04;
      const len = 26 + (i % 3) * 16;
      ctx.strokeStyle = `rgba(255, 128, 104, ${0.32 + (i % 2) * 0.14})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(a) * len, oy + Math.sin(a) * len);
      ctx.stroke();
    }
  }
  const flash = ctx.createLinearGradient(0, 132, 0, 612);
  flash.addColorStop(0, 'rgba(255, 96, 72, 0.13)');
  flash.addColorStop(0.5, 'rgba(255, 96, 72, 0)');
  flash.addColorStop(1, 'rgba(255, 96, 72, 0.1)');
  ctx.fillStyle = flash;
  ctx.fillRect(300, 132, 680, 480);
  ctx.restore();
}

export function drawEnd(ctx, flight, best) {
  const W = VIEW.w;
  const H = VIEW.h;
  const finish = flight.outcome === 'finish';
  const crash = flight.outcome === 'crash';
  const accent = finish ? '#ffd47a' : '#ff9278';
  const phase = flight.finishTime || 0;
  if (finish) {
    const warm = ctx.createLinearGradient(0, 0, 0, H);
    warm.addColorStop(0, 'rgba(32, 22, 10, 0.55)');
    warm.addColorStop(1, 'rgba(6, 12, 20, 0.72)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = crash ? 'rgba(16, 5, 7, 0.68)' : 'rgba(3, 10, 18, 0.62)';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.save();
  ctx.translate(VIEW.cx - 640, (H - 720) * 0.5);

  roundedRect(ctx, 300, 132, 680, 480, 20);
  ctx.fillStyle = 'rgba(5, 14, 24, 0.95)';
  ctx.fill();
  ctx.strokeStyle = finish ? 'rgba(255, 208, 120, 0.55)' : 'rgba(255, 130, 110, 0.5)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (finish) finishFlair(ctx, phase);
  else if (crash) crashFlair(ctx, phase);

  ctx.fillStyle = accent;
  ctx.font = `700 12px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(finish ? 'TOUCHDOWN ON RUNWAY 09' : crash ? 'TERRAIN IMPACT' : 'CLOCK EXPIRED', 640, 174);

  ctx.fillStyle = '#f4fbff';
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(finish ? 'CIRCUIT COMPLETE' : crash ? 'RIDGE TOO CLOSE' : 'OUT OF TIME', 640, 224);

  ctx.fillStyle = 'rgba(190, 214, 232, 0.85)';
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText(
    finish
      ? 'You threaded the Golden Circuit and put Ridgewing 07 down on the island strip.'
      : crash
        ? 'The mountain wall reached up and clipped the wing. Keep a little more height into the snowline.'
        : 'The tower clock beat you to the runway. Thread rings cleanly for extra seconds.',
    640,
    260,
  );

  ctx.fillStyle = accent;
  ctx.font = `700 64px ${MONO}`;
  ctx.fillText(String(flight.score).padStart(4, '0'), 640, 338);
  ctx.fillStyle = 'rgba(159, 180, 200, 0.9)';
  ctx.font = `700 11px ${FONT}`;
  ctx.fillText('FINAL SCORE', 640, 384);

  stat(ctx, 'RINGS', `${flight.ringsPassed}/${flight.rings.length}`, 344, '#67e8ff');
  stat(ctx, 'BEST COMBO', `x${flight.bestCombo}`, 556, '#ffc857');
  stat(ctx, 'FLIGHT TIME', `${flight.finishTime.toFixed(1)}s`, 768, '#f2f9ff');

  ctx.fillStyle = 'rgba(159, 180, 200, 0.92)';
  ctx.font = `600 13px ${MONO}`;
  const newBest = flight.score >= best && flight.score > 0 ? '  ·  NEW BEST' : '';
  ctx.fillText(`BEST RUN ${String(Math.max(best, flight.score)).padStart(4, '0')}${newBest}`, 640, 548);

  roundedRect(ctx, 414, 568, 452, 44, 22);
  ctx.fillStyle = 'rgba(255, 208, 120, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 208, 120, 0.7)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffe2a8';
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', 640, 590);
  ctx.restore();
}
