// Bottom cards on the title screen: saved best score and the mission parameters.

import { FONT, MONO } from './config.js';
import { roundedRect } from './topcard.js';

export function drawTitleCards(ctx, flight, best) {
  // Best run card.
  roundedRect(ctx, 44, 622, 286, 66, 12);
  ctx.fillStyle = 'rgba(5, 14, 24, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 208, 120, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(255, 208, 120, 0.88)';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText('BEST RUN · THIS BROWSER', 58, 634);
  ctx.fillStyle = '#f2f9ff';
  ctx.font = `700 20px ${MONO}`;
  ctx.fillText(best > 0 ? String(best).padStart(4, '0') : '----', 58, 650);
  ctx.fillStyle = 'rgba(159, 180, 200, 0.9)';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('POINTS', 140, 657);

  // Mission card.
  roundedRect(ctx, 950, 622, 286, 66, 12);
  ctx.fillStyle = 'rgba(5, 14, 24, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(103, 232, 255, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(151, 228, 255, 0.88)';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText('CIRCUIT', 964, 634);
  ctx.fillStyle = '#f2f9ff';
  ctx.font = `700 13px ${MONO}`;
  ctx.fillText(`${flight.rings.length} GATES · 78 s`, 964, 652);
  ctx.fillStyle = 'rgba(159, 180, 200, 0.88)';
  ctx.font = `600 10px ${FONT}`;
  ctx.fillText('+4.2 s PER RING · LAND TO BANK', 964, 670);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(173, 197, 216, 0.62)';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('MADE ORIGINALLY FOR MAKE.FUN · PLAYS OFFLINE IN DESKTOP CHROME', 640, 704);
}
