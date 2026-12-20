// Three analogue gauges on the flight deck: airspeed, altimeter and vertical speed.

import { FONT, MONO, VIEW } from './config.js';
import { clamp } from './math.js';

function dialFace(ctx, cx, cy, r, label) {
  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, 1, cx, cy, r * 1.1);
  face.addColorStop(0, 'rgba(26, 48, 66, 0.96)');
  face.addColorStop(0.72, 'rgba(8, 20, 32, 0.97)');
  face.addColorStop(1, 'rgba(3, 10, 18, 0.98)');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.38)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(151, 228, 255, 0.86)';
  ctx.font = `700 ${Math.max(8, Math.round(r * 0.2))}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(label, cx, cy + r * 0.56);
}

function dialTicks(ctx, cx, cy, r, count, majorEvery) {
  const start = Math.PI * 0.75;
  const sweep = Math.PI * 1.5;
  for (let i = 0; i <= count; i += 1) {
    const a = start + (i / count) * sweep;
    const major = i % majorEvery === 0;
    ctx.strokeStyle = major ? 'rgba(228, 246, 255, 0.92)' : 'rgba(150, 190, 215, 0.58)';
    ctx.lineWidth = major ? 1.7 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - (major ? 10 : 6)), cy + Math.sin(a) * (r - (major ? 10 : 6)));
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
}

function needle(ctx, cx, cy, r, angle, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * (r - 9), cy + Math.sin(angle) * (r - 9));
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#0a1926';
  ctx.beginPath();
  ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
  ctx.fill();
}

function digital(ctx, text, x, y) {
  ctx.fillStyle = 'rgba(232, 249, 255, 0.96)';
  ctx.font = `700 13px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function drawAirspeed(ctx, aircraft) {
  const cx = 76;
  const cy = VIEW.h - 58;
  const r = 42;
  dialFace(ctx, cx, cy, r, 'AIRSPEED km/h');
  dialTicks(ctx, cx, cy, r, 12, 3);
  const value = clamp(aircraft.speed * 3.6, 0, 360);
  needle(ctx, cx, cy, r, Math.PI * 0.75 + (value / 360) * Math.PI * 1.5, '#ffc857');
  digital(ctx, String(Math.round(value)).padStart(3, '0'), cx, cy + 20);
}

export function drawAltimeter(ctx, aircraft) {
  const cx = 306;
  const cy = VIEW.h - 58;
  const r = 42;
  dialFace(ctx, cx, cy, r, 'ALT m');
  dialTicks(ctx, cx, cy, r, 10, 5);
  const alt = clamp(aircraft.y * 10, 0, 1000);
  needle(ctx, cx, cy, r, Math.PI * 0.75 + (alt / 1000) * Math.PI * 1.5, '#67e8ff');
  digital(ctx, String(Math.round(alt)).padStart(4, '0'), cx, cy + 20);
}

export function drawVsi(ctx, aircraft) {
  const cx = 396;
  const cy = VIEW.h - 58;
  const r = 32;
  dialFace(ctx, cx, cy, r, 'V/S');
  dialTicks(ctx, cx, cy, r, 4, 2);
  const vs = clamp(Math.sin(aircraft.pitch) * aircraft.speed * 0.68 * 0.7, -15, 15);
  needle(ctx, cx, cy, r, Math.PI * 0.75 + ((vs + 15) / 30) * Math.PI * 1.5, '#ffc857');
  digital(ctx, `${vs >= 0 ? '+' : '-'}${Math.abs(vs).toFixed(0)}`, cx, cy + 12);
}
