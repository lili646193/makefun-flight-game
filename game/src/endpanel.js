// Pause and result overlays: landing-cleared, terrain-impact and clock-expired cards with
// score, ring tally, best combo, flight time and replay prompt.

import { FIELD, FONT, MONO } from './config.js';
import { roundedRect } from './topcard.js';

const W = FIELD.width;
const H = FIELD.height;

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(2, 8, 15, 0.62)';
  ctx.fillRect(0, 0, W, H);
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

export function drawEnd(ctx, flight, best) {
  const finish = flight.outcome === 'finish';
  const crash = flight.outcome === 'crash';
  const accent = finish ? '#ffd47a' : '#ff9278';
  ctx.fillStyle = finish ? 'rgba(3, 10, 18, 0.58)' : 'rgba(16, 5, 7, 0.68)';
  ctx.fillRect(0, 0, W, H);

  roundedRect(ctx, 300, 132, 680, 480, 20);
  ctx.fillStyle = 'rgba(5, 14, 24, 0.95)';
  ctx.fill();
  ctx.strokeStyle = finish ? 'rgba(255, 208, 120, 0.55)' : 'rgba(255, 130, 110, 0.5)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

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
}
