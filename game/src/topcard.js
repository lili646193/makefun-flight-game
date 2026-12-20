// Mission card, speed/altitude cards and the radio call pill at the top of the HUD.

import { FONT, MONO, VIEW } from './config.js';
import { clamp } from './math.js';

export function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function drawMissionCard(ctx, flight) {
  roundedRect(ctx, 24, 20, 252, 112, 12);
  ctx.fillStyle = 'rgba(6, 14, 24, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#67e8ff';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText('RIDGEWING 07 · GOLDEN CIRCUIT', 38, 31);

  ctx.fillStyle = '#f2f9ff';
  ctx.font = `700 31px ${MONO}`;
  ctx.fillText(String(flight.score).padStart(4, '0'), 38, 46);
  ctx.fillStyle = 'rgba(159, 180, 200, 0.95)';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('SCORE', 188, 54);

  ctx.fillStyle = 'rgba(232, 248, 255, 0.94)';
  ctx.font = `700 11px ${MONO}`;
  ctx.fillText(
    `RINGS ${String(flight.ringsPassed).padStart(2, '0')}/${String(flight.rings.length).padStart(2, '0')}`,
    38,
    86,
  );
  ctx.fillStyle = '#ffc857';
  ctx.fillText(`COMBO x${flight.combo}`, 154, 86);

  ctx.fillStyle = 'rgba(159, 180, 200, 0.95)';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('CLOCK', 38, 106);
  const clock = Math.max(0, flight.timeLeft);
  const mins = Math.floor(clock / 60);
  const secs = clock - mins * 60;
  ctx.fillStyle = clock < 12 ? '#ff8a76' : '#e9f8ff';
  ctx.font = `700 14px ${MONO}`;
  ctx.fillText(`${String(mins).padStart(2, '0')}:${secs.toFixed(1).padStart(4, '0')}`, 94, 103);
}

export function drawStatusCards(ctx, heading, ias, alt) {
  const x = VIEW.w - 272;
  roundedRect(ctx, x, 20, 248, 102, 12);
  ctx.fillStyle = 'rgba(6, 14, 24, 0.7)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const rows = [
    ['AIRSPEED', `${String(ias).padStart(3, '0')} km/h`, '#67e8ff'],
    ['ALTITUDE', `${String(alt).padStart(4, '0')} m`, '#f2f9ff'],
    ['HEADING', `${String(Math.round(heading)).padStart(3, '0')} deg`, '#ffc857'],
  ];
  for (let i = 0; i < rows.length; i += 1) {
    const yy = 28 + i * 29;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 10px ${FONT}`;
    ctx.fillStyle = 'rgba(159, 180, 200, 0.88)';
    ctx.fillText(rows[i][0], x + 14, yy + 5);
    ctx.textAlign = 'right';
    ctx.fillStyle = rows[i][2];
    ctx.font = `700 15px ${MONO}`;
    ctx.fillText(rows[i][1], x + 234, yy);
  }
}

export function drawRadio(ctx, flight) {
  if (flight.messageTimer <= 0 || !flight.message) return;
  const alpha = clamp(flight.messageTimer / 0.4, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  let color = 'rgba(225, 245, 255, 0.95)';
  if (flight.messageTone === 'good') color = 'rgba(122, 244, 188, 0.95)';
  if (flight.messageTone === 'warning' || flight.messageTone === 'danger') color = 'rgba(255, 160, 126, 0.96)';
  ctx.font = `700 13px ${FONT}`;
  const text = `TOWER · ${flight.message}`;
  const width = ctx.measureText(text).width + 34;
  roundedRect(ctx, VIEW.cx - width / 2, 124, width, 30, 15);
  ctx.fillStyle = 'rgba(5, 14, 23, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.cx, 139.5);
  ctx.restore();
}
