// Title overlay: warm vignette over the attract flight, wordmark, brief and start prompt.

import { FIELD, FONT, MONO } from './config.js';
import { roundedRect } from './topcard.js';
import { drawTitleCards } from './titlecards.js';

const W = FIELD.width;
const H = FIELD.height;

export function drawTitle(ctx, flight, best, time) {
  const topShade = ctx.createLinearGradient(0, 0, 0, 300);
  topShade.addColorStop(0, 'rgba(3, 10, 20, 0.68)');
  topShade.addColorStop(1, 'rgba(3, 10, 20, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, W, 300);

  const bottomShade = ctx.createLinearGradient(0, 350, 0, H);
  bottomShade.addColorStop(0, 'rgba(3, 10, 18, 0)');
  bottomShade.addColorStop(0.55, 'rgba(3, 10, 18, 0.55)');
  bottomShade.addColorStop(1, 'rgba(2, 8, 14, 0.94)');
  ctx.fillStyle = bottomShade;
  ctx.fillRect(0, 350, W, H - 350);

  const glow = ctx.createRadialGradient(640, 196, 20, 640, 196, 520);
  glow.addColorStop(0, 'rgba(255, 180, 96, 0.2)');
  glow.addColorStop(1, 'rgba(255, 144, 78, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(60, 30, 1160, 420);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 11px ${MONO}`;
  ctx.fillStyle = 'rgba(255, 214, 132, 0.92)';
  ctx.fillText('MAKEFUN AERIAL TRIAL  ·  AURIC COAST  ·  $100 CIRCUIT', 640, 54);

  const titleGrad = ctx.createLinearGradient(0, 108, 0, 214);
  titleGrad.addColorStop(0, '#fffaf0');
  titleGrad.addColorStop(0.48, '#ffe3a4');
  titleGrad.addColorStop(1, '#ffae62');
  ctx.save();
  ctx.shadowColor = 'rgba(0, 6, 14, 0.85)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = titleGrad;
  ctx.font = `900 108px ${FONT}`;
  ctx.letterSpacing = '8px';
  ctx.fillText('RIDGEWING', 644, 162);
  ctx.restore();

  ctx.font = `700 30px ${MONO}`;
  ctx.letterSpacing = '6px';
  ctx.fillStyle = '#ffd47a';
  ctx.fillText('GOLDEN CIRCUIT', 644, 242);
  ctx.letterSpacing = '0px';

  ctx.font = `500 17px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 244, 252, 0.9)';
  ctx.fillText('Thread sixteen glowing rings over the snowline and sea, then land on the coast strip.', 640, 286);
  ctx.fillStyle = 'rgba(173, 197, 216, 0.92)';
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText('Chase camera · glass cockpit · afterburner · radio tower · offline single-file build', 640, 311);

  const pulse = 0.86 + 0.14 * Math.sin(time * 3.4);
  roundedRect(ctx, 422, 342, 436, 56, 28);
  const button = ctx.createLinearGradient(0, 342, 0, 398);
  button.addColorStop(0, `rgba(255, 214, 120, ${0.95 * pulse})`);
  button.addColorStop(1, `rgba(255, 160, 78, ${0.95 * pulse})`);
  ctx.fillStyle = button;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#20150a';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillText('PRESS SPACE OR CLICK TO FLY', 640, 371);

  const chips = [
    ['A / D · BANK', 286, 112],
    ['W / S · PITCH', 408, 112],
    ['SPACE · BURN', 530, 112],
    ['SHIFT · BRAKE', 652, 112],
    ['P · PAUSE', 774, 112],
    ['R · RESTART', 896, 112],
  ];
  ctx.font = `700 11px ${MONO}`;
  for (const [text, x, w] of chips) {
    roundedRect(ctx, x, 432, w, 30, 15);
    ctx.fillStyle = 'rgba(5, 14, 24, 0.68)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(126, 210, 244, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 248, 255, 0.92)';
    ctx.fillText(text, x + w / 2, 448);
  }
  drawTitleCards(ctx, flight, best);
}
