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
  const badgeText = 'MAKEFUN AERIAL TRIAL  ·  AURIC COAST  ·  $100 CIRCUIT';
  const badgeW = ctx.measureText(badgeText).width + 48;
  roundedRect(ctx, 640 - badgeW / 2, 38, badgeW, 30, 15);
  ctx.fillStyle = 'rgba(8, 16, 26, 0.42)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 130, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 218, 140, 0.96)';
  ctx.fillText(badgeText, 640, 54);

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

  // Ornamental rules flanking the wordmark and framing the subtitle.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const x0 = 640 + side * 396;
    const x1 = 640 + side * 594;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(255, 224, 160, 0.55)');
    g.addColorStop(1, 'rgba(255, 224, 160, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, 152);
    ctx.lineTo(x1, 152);
    ctx.stroke();
    const cx = x0 + 12 * side;
    ctx.fillStyle = 'rgba(255, 230, 176, 0.88)';
    ctx.beginPath();
    ctx.moveTo(cx, 146);
    ctx.lineTo(cx + 6, 152);
    ctx.lineTo(cx, 158);
    ctx.lineTo(cx - 6, 152);
    ctx.closePath();
    ctx.fill();
  }
  const rule = ctx.createLinearGradient(380, 0, 900, 0);
  rule.addColorStop(0, 'rgba(255, 214, 132, 0)');
  rule.addColorStop(0.5, 'rgba(255, 224, 160, 0.7)');
  rule.addColorStop(1, 'rgba(255, 214, 132, 0)');
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(420, 262);
  ctx.lineTo(860, 262);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 232, 180, 0.95)';
  ctx.beginPath();
  ctx.moveTo(640, 257);
  ctx.lineTo(646, 262);
  ctx.lineTo(640, 267);
  ctx.lineTo(634, 262);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.font = `500 17px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 244, 252, 0.9)';
  ctx.fillText('Thread sixteen glowing rings over the snowline and sea, then land on the coast strip.', 640, 281);
  ctx.fillStyle = 'rgba(173, 197, 216, 0.92)';
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText('Chase camera · glass cockpit · afterburner · radio tower · offline single-file build', 640, 304);

  const pulse = 0.86 + 0.14 * Math.sin(time * 3.4);
  const buttonY = 354;
  roundedRect(ctx, 422, buttonY, 436, 56, 28);
  const button = ctx.createLinearGradient(0, buttonY, 0, buttonY + 56);
  button.addColorStop(0, `rgba(255, 214, 120, ${0.95 * pulse})`);
  button.addColorStop(1, `rgba(255, 160, 78, ${0.95 * pulse})`);
  ctx.fillStyle = button;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.save();
  roundedRect(ctx, 422, buttonY, 436, 56, 28);
  ctx.clip();
  const sweepX = 422 + ((time * 0.22) % 1) * 560 - 90;
  const sweep = ctx.createLinearGradient(sweepX, 0, sweepX + 112, 0);
  sweep.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sweep.addColorStop(0.5, 'rgba(255, 255, 255, 0.38)');
  sweep.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sweep;
  ctx.beginPath();
  ctx.moveTo(sweepX + 34, buttonY);
  ctx.lineTo(sweepX + 146, buttonY);
  ctx.lineTo(sweepX + 102, buttonY + 56);
  ctx.lineTo(sweepX - 10, buttonY + 56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#20150a';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillText('PRESS SPACE OR CLICK TO FLY', 640, buttonY + 29);

  // Control chips sit flush with the bottom edge, narrowed to clear the corner cards.
  const chips = [
    ['A/D · BANK', 337, 96],
    ['W/S · PITCH', 439, 96],
    ['SPACE · BURN', 541, 96],
    ['SHIFT · BRAKE', 643, 96],
    ['P · PAUSE', 745, 96],
    ['R · RESTART', 847, 96],
  ];
  ctx.font = `700 10px ${MONO}`;
  for (const [text, x, w] of chips) {
    roundedRect(ctx, x, 684, w, 26, 13);
    ctx.fillStyle = 'rgba(5, 14, 24, 0.74)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(126, 210, 244, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 248, 255, 0.92)';
    ctx.fillText(text, x + w / 2, 698);
  }
  drawTitleCards(ctx, flight, best);
}
