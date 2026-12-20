// Bottom cards on the title screen: saved best score and the mission parameters.

import { FONT, MONO, VIEW } from './config.js';
import { roundedRect } from './topcard.js';

export function drawTitleCards(ctx, flight, best) {
  // Best run card.
  const leftX = 44;
  const rightX = VIEW.w - 44 - 286;
  const top = VIEW.h - 98;
  roundedRect(ctx, leftX, top, 286, 66, 12);
  ctx.fillStyle = 'rgba(5, 14, 24, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 208, 120, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(255, 208, 120, 0.88)';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText('BEST RUN · THIS BROWSER', leftX + 14, top + 12);
  ctx.fillStyle = '#f2f9ff';
  ctx.font = `700 20px ${MONO}`;
  ctx.fillText(best > 0 ? String(best).padStart(4, '0') : '----', leftX + 14, top + 28);
  ctx.fillStyle = 'rgba(159, 180, 200, 0.9)';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('POINTS', leftX + 96, top + 35);

  // Mission card.
  roundedRect(ctx, rightX, top, 286, 66, 12);
  ctx.fillStyle = 'rgba(5, 14, 24, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(103, 232, 255, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(151, 228, 255, 0.88)';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText('CIRCUIT', rightX + 14, top + 12);
  ctx.fillStyle = '#f2f9ff';
  ctx.font = `700 13px ${MONO}`;
  ctx.fillText(`${flight.rings.length} GATES · 78 s`, rightX + 14, top + 30);
  ctx.fillStyle = 'rgba(159, 180, 200, 0.88)';
  ctx.font = `600 10px ${FONT}`;
  ctx.fillText('+4.2 s PER RING · LAND TO BANK', rightX + 14, top + 48);
}
