// Scrolling heading tape at top centre and the next-ring distance cue beneath it.

import { FONT, MONO, VIEW } from './config.js';
import { roundedRect } from './topcard.js';
import { nextRingOf } from './flight.js';

export function drawHeadingTape(ctx, heading) {
  ctx.save();
  const cx = VIEW.cx;
  roundedRect(ctx, cx - 214, 16, 428, 64, 12);
  ctx.fillStyle = 'rgba(6, 14, 24, 0.66)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.26)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(cx - 206, 20, 412, 42);
  ctx.clip();

  const compass = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  const base = Math.floor(heading / 5) * 5;
  for (let d = -55; d <= 55; d += 5) {
    const deg = base + d;
    const delta = deg - heading;
    const px = cx + delta * 2.7;
    const norm = ((deg % 360) + 360) % 360;
    const major = norm % 15 === 0;
    ctx.strokeStyle = major ? 'rgba(222, 245, 255, 0.9)' : 'rgba(141, 186, 211, 0.5)';
    ctx.lineWidth = major ? 1.7 : 1;
    ctx.beginPath();
    ctx.moveTo(px, 22);
    ctx.lineTo(px, major ? 35 : 29);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = norm === 0 ? '#ffc857' : 'rgba(222, 245, 255, 0.86)';
      ctx.font = `700 11px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(compass[norm] || String(norm).padStart(3, '0'), px, 35);
    }
  }
  ctx.restore();

  ctx.fillStyle = '#ffc857';
  ctx.beginPath();
  ctx.moveTo(cx, 58);
  ctx.lineTo(cx - 5, 67);
  ctx.lineTo(cx + 5, 67);
  ctx.closePath();
  ctx.fill();

  roundedRect(ctx, cx - 34, 67, 68, 23, 8);
  ctx.fillStyle = '#091927';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 200, 87, 0.78)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffe6a8';
  ctx.font = `700 14px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${String(Math.round(heading)).padStart(3, '0')}`, cx, 79);
}

export function drawNextCue(ctx, flight) {
  const next = nextRingOf(flight);
  if (!next) return;
  const dist = Math.max(0, Math.round(next.z - flight.aircraft.z));
  const label = next.final
    ? `LANDING GATE · ${dist} m`
    : `NEXT RING ${String(next.index + 1).padStart(2, '0')} · ${dist} m`;
  ctx.font = `700 11px ${FONT}`;
  const width = ctx.measureText(label).width + 30;
  roundedRect(ctx, VIEW.cx - width / 2, 88, width, 24, 10);
  ctx.fillStyle = 'rgba(7, 16, 26, 0.62)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(232, 248, 255, 0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, VIEW.cx, 101);
}
