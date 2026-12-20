// Title overlay: warm vignette over the attract flight, wordmark, brief and start prompt.

import { FIELD, FONT, MONO, VIEW } from './config.js';
import { roundedRect } from './topcard.js';
import { drawTitleCards } from './titlecards.js';

export function drawTitle(ctx, flight, best, time) {
  const W = VIEW.w;
  const H = VIEW.h;
  const cx = VIEW.cx;
  const tall = H > 720;
  const ty = tall ? Math.max(0, H * 0.4 - 224) : 0;
  const chipsY = H - 36;

  const topShade = ctx.createLinearGradient(0, Math.max(0, ty - 120), 0, ty + 320);
  topShade.addColorStop(0, 'rgba(3, 10, 20, 0.68)');
  topShade.addColorStop(1, 'rgba(3, 10, 20, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, Math.max(0, ty - 120), W, 440);

  const bottomStart = tall ? H - 560 : 350;
  const bottomShade = ctx.createLinearGradient(0, bottomStart, 0, H);
  bottomShade.addColorStop(0, 'rgba(3, 10, 18, 0)');
  bottomShade.addColorStop(0.55, 'rgba(3, 10, 18, 0.55)');
  bottomShade.addColorStop(1, 'rgba(2, 8, 14, 0.94)');
  ctx.fillStyle = bottomShade;
  ctx.fillRect(0, bottomStart, W, H - bottomStart);

  const glowY = 196 + ty;
  const glow = ctx.createRadialGradient(cx, glowY, 20, cx, glowY, 520);
  glow.addColorStop(0, 'rgba(255, 180, 96, 0.2)');
  glow.addColorStop(1, 'rgba(255, 144, 78, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 580, ty + 30, 1160, 420);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 11px ${MONO}`;
  const badgeText = 'MAKEFUN AERIAL TRIAL  ·  AURIC COAST  ·  $100 CIRCUIT';
  const badgeW = ctx.measureText(badgeText).width + 48;
  roundedRect(ctx, cx - badgeW / 2, ty + 38, badgeW, 30, 15);
  ctx.fillStyle = 'rgba(8, 16, 26, 0.42)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 130, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 218, 140, 0.96)';
  ctx.fillText(badgeText, cx, ty + 54);

  const titleGrad = ctx.createLinearGradient(0, ty + 108, 0, ty + 214);
  titleGrad.addColorStop(0, '#fffaf0');
  titleGrad.addColorStop(0.48, '#ffe3a4');
  titleGrad.addColorStop(1, '#ffae62');
  ctx.save();
  ctx.font = `900 108px ${FONT}`;
  ctx.letterSpacing = '8px';
  ctx.fillStyle = 'rgba(0, 6, 14, 0.42)';
  ctx.fillText('RIDGEWING', cx + 4, ty + 169);
  ctx.fillStyle = 'rgba(0, 6, 14, 0.26)';
  ctx.fillText('RIDGEWING', cx + 4, ty + 174);
  ctx.fillStyle = titleGrad;
  ctx.fillText('RIDGEWING', cx + 4, ty + 162);
  ctx.restore();

  ctx.font = `700 30px ${MONO}`;
  ctx.letterSpacing = '6px';
  ctx.fillStyle = '#ffd47a';
  ctx.fillText('GOLDEN CIRCUIT', cx + 4, ty + 242);
  ctx.letterSpacing = '0px';

  // Ornamental rules flanking the wordmark and framing the subtitle.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const x0 = cx + side * 396;
    const x1 = cx + side * 594;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(255, 224, 160, 0.55)');
    g.addColorStop(1, 'rgba(255, 224, 160, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, ty + 152);
    ctx.lineTo(x1, ty + 152);
    ctx.stroke();
    const cx0 = x0 + 12 * side;
    ctx.fillStyle = 'rgba(255, 230, 176, 0.88)';
    ctx.beginPath();
    ctx.moveTo(cx0, ty + 146);
    ctx.lineTo(cx0 + 6, ty + 152);
    ctx.lineTo(cx0, ty + 158);
    ctx.lineTo(cx0 - 6, ty + 152);
    ctx.closePath();
    ctx.fill();
  }
  const rule = ctx.createLinearGradient(cx - 260, 0, cx + 260, 0);
  rule.addColorStop(0, 'rgba(255, 214, 132, 0)');
  rule.addColorStop(0.5, 'rgba(255, 224, 160, 0.7)');
  rule.addColorStop(1, 'rgba(255, 214, 132, 0)');
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 220, ty + 262);
  ctx.lineTo(cx + 220, ty + 262);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 232, 180, 0.95)';
  ctx.beginPath();
  ctx.moveTo(cx, ty + 257);
  ctx.lineTo(cx + 6, ty + 262);
  ctx.lineTo(cx, ty + 267);
  ctx.lineTo(cx - 6, ty + 262);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.font = `500 17px ${FONT}`;
  ctx.fillStyle = 'rgba(232, 244, 252, 0.9)';
  ctx.fillText('Thread sixteen glowing rings over the snowline and sea, then land on the coast strip.', cx, ty + 281);
  ctx.fillStyle = 'rgba(173, 197, 216, 0.92)';
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText('Chase camera · glass cockpit · afterburner · radio tower · offline single-file build', cx, ty + 304);

  const pulse = 0.86 + 0.14 * Math.sin(time * 3.4);
  const buttonX = cx - 218;
  const buttonY = ty + 354;
  roundedRect(ctx, buttonX, buttonY, 436, 56, 28);
  const button = ctx.createLinearGradient(0, buttonY, 0, buttonY + 56);
  button.addColorStop(0, `rgba(255, 214, 120, ${0.95 * pulse})`);
  button.addColorStop(1, `rgba(255, 160, 78, ${0.95 * pulse})`);
  ctx.fillStyle = button;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.save();
  roundedRect(ctx, buttonX, buttonY, 436, 56, 28);
  ctx.clip();
  const sweepX = buttonX + ((time * 0.22) % 1) * 560 - 90;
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
  ctx.fillText('PRESS SPACE OR CLICK TO FLY', cx, buttonY + 29);

  // Control chips sit flush with the bottom edge, mirrored around the centre.
  const chips = ['A/D · BANK', 'W/S · PITCH', 'SPACE · BURN', 'SHIFT · BRAKE', 'P · PAUSE', 'R · RESTART'];
  ctx.font = `700 10px ${MONO}`;
  for (let i = 0; i < chips.length; i += 1) {
    const x = cx - 303 + i * 102;
    roundedRect(ctx, x, chipsY, 96, 26, 13);
    ctx.fillStyle = 'rgba(5, 14, 24, 0.74)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(126, 210, 244, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 248, 255, 0.92)';
    ctx.fillText(chips[i], x + 48, chipsY + 14);
  }
  drawTitleCards(ctx, flight, best);
}
