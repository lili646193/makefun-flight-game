// Primary flight display elements: artificial horizon ball and rotating compass rose.

import { FONT, MONO, VIEW } from './config.js';

export function headingOf(state) {
  return (((72 + (state.yaw * 180) / Math.PI) % 360) + 360) % 360;
}

export function drawAttitude(ctx, aircraft) {
  const cx = 190;
  const cy = VIEW.h - 58;
  const r = 43;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const roll = aircraft.roll * 1.1;
  const pitchOffset = aircraft.pitch * 150;
  ctx.translate(cx, cy);
  ctx.rotate(roll);
  ctx.fillStyle = 'rgb(26, 82, 130)';
  ctx.fillRect(-120, -160, 240, 160 + pitchOffset);
  ctx.fillStyle = 'rgb(96, 72, 48)';
  ctx.fillRect(-120, pitchOffset, 240, 200);
  ctx.strokeStyle = 'rgba(241, 250, 255, 0.95)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-120, pitchOffset);
  ctx.lineTo(120, pitchOffset);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230, 246, 255, 0.55)';
  ctx.lineWidth = 1;
  for (const mark of [-40, -20, 20, 40]) {
    const y = pitchOffset + mark * 1.3;
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.lineTo(20, y);
    ctx.stroke();
  }
  ctx.rotate(-roll);
  ctx.strokeStyle = '#ffc857';
  ctx.shadowColor = '#ffb13b';
  ctx.shadowBlur = 6;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-4, 4);
  ctx.lineTo(0, 0);
  ctx.lineTo(4, 4);
  ctx.lineTo(8, 0);
  ctx.lineTo(24, 0);
  ctx.stroke();
  ctx.fillStyle = '#ffc857';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(126, 210, 244, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(151, 228, 255, 0.86)';
  ctx.font = `700 8px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('ATTITUDE', cx, cy + 26);
}

export function drawCompassRose(ctx, aircraft) {
  const cx = VIEW.w - 444;
  const cy = VIEW.h - 58;
  const r = 41;
  const face = ctx.createRadialGradient(cx - 12, cy - 14, 1, cx, cy, r * 1.1);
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

  const heading = headingOf(aircraft);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-heading * Math.PI) / 180);
  const labels = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  for (let d = 0; d < 360; d += 30) {
    const a = (d * Math.PI) / 180;
    const major = d % 90 === 0;
    ctx.strokeStyle = major ? 'rgba(235, 248, 255, 0.95)' : 'rgba(150, 190, 215, 0.55)';
    ctx.lineWidth = major ? 1.7 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * (r - 4), -Math.cos(a) * (r - 4));
    ctx.lineTo(Math.sin(a) * (r - (major ? 13 : 8)), -Math.cos(a) * (r - (major ? 13 : 8)));
    ctx.stroke();
    if (major) {
      ctx.save();
      ctx.rotate((d * Math.PI) / 180);
      ctx.fillStyle = d === 0 ? '#ffc857' : 'rgba(219, 240, 255, 0.9)';
      ctx.font = `700 10px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[d], 0, -(r - 21));
      ctx.restore();
    }
  }
  ctx.restore();

  ctx.fillStyle = '#ffc857';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 4);
  ctx.lineTo(cx - 4, cy - r + 12);
  ctx.lineTo(cx + 4, cy - r + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(151, 228, 255, 0.86)';
  ctx.font = `700 8px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('HEADING', cx, cy + 24);
  ctx.fillStyle = '#e8f8ff';
  ctx.font = `700 12px ${MONO}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(`${String(Math.round(heading)).padStart(3, '0')}°`, cx, cy + 8);
}
