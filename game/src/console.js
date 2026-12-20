// Centre console (afterburner, thrust, engine glow, status lamps) and the course radar strip.

import { FONT, MONO } from './config.js';
import { clamp } from './math.js';
import { nextRingOf } from './flight.js';

function roundedRect(ctx, x, y, w, h, r) {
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

export function drawAfterburnerConsole(ctx, flight, time) {
  const x = 456;
  const y = 620;
  const w = 314;
  const h = 86;
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(5, 15, 24, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const aircraft = flight.aircraft;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `700 9px ${FONT}`;
  ctx.fillStyle = 'rgba(151, 228, 255, 0.8)';
  ctx.fillText('AFTERBURNER', x + 14, y + 10);
  ctx.fillStyle = 'rgba(232, 249, 255, 0.96)';
  ctx.font = `700 13px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(aircraft.boostEnergy * 100)}%`, x + w - 14, y + 8);

  const segs = 26;
  const barW = w - 28;
  const segW = barW / segs - 2;
  for (let i = 0; i < segs; i += 1) {
    const lit = i / segs < aircraft.boostEnergy;
    const pulse = lit ? 0.8 + 0.2 * Math.sin(time * 7 - i * 0.4) : 0;
    if (lit) {
      if (i > segs * 0.72) ctx.fillStyle = `rgba(255, 152, 92, ${0.92 * pulse})`;
      else if (i > segs * 0.45) ctx.fillStyle = `rgba(255, 206, 96, ${0.94 * pulse})`;
      else ctx.fillStyle = `rgba(100, 238, 255, ${0.9 * pulse})`;
    } else {
      ctx.fillStyle = 'rgba(50, 78, 98, 0.55)';
    }
    ctx.fillRect(x + 14 + i * (segW + 2), y + 30, segW, 9);
  }

  ctx.font = `700 9px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(151, 228, 255, 0.8)';
  ctx.fillText('THRUST', x + 14, y + 48);
  ctx.fillStyle = 'rgba(232, 249, 255, 0.94)';
  ctx.font = `700 11px ${MONO}`;
  ctx.fillText(`${Math.round((aircraft.speed / 96) * 100)}%`, x + 70, y + 46);
  ctx.fillStyle = 'rgba(151, 228, 255, 0.8)';
  ctx.font = `700 9px ${FONT}`;
  ctx.fillText('ENGINE', x + 132, y + 48);
  ctx.fillStyle = 'rgba(255, 200, 96, 0.95)';
  ctx.fillRect(x + 184, y + 48, 76 * clamp(aircraft.engineGlow, 0.08, 1), 6);

  const lamps = [
    ['NAV', true],
    ['LAND', flight.elapsed > 0],
    ['BOOST', aircraft.engineGlow > 0.8],
    ['GEAR', true],
  ];
  for (let i = 0; i < lamps.length; i += 1) {
    const lx = x + 14 + i * 73;
    const on = lamps[i][1];
    ctx.fillStyle = on ? 'rgba(104, 240, 172, 0.92)' : 'rgba(79, 98, 112, 0.55)';
    ctx.beginPath();
    ctx.arc(lx + 4, y + 68, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = on ? 'rgba(190, 255, 224, 0.92)' : 'rgba(120, 142, 158, 0.65)';
    ctx.font = `700 8px ${FONT}`;
    ctx.fillText(lamps[i][0], lx + 12, y + 64);
  }
}

function courseX(z) {
  return 6 + 17 * Math.sin(z * 0.0043 + 0.7) + 6 * Math.sin(z * 0.011 + 2.2);
}

export function drawCourseRadar(ctx, flight, time) {
  const x = 900;
  const y = 620;
  const w = 350;
  const h = 86;
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(5, 15, 24, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(151, 228, 255, 0.82)';
  ctx.font = `700 9px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('GOLDEN CIRCUIT · 16 GATES', x + 12, y + 8);
  const next = nextRingOf(flight);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 214, 120, 0.95)';
  ctx.font = `700 10px ${MONO}`;
  const dist = next ? Math.max(0, next.z - flight.aircraft.z) : 0;
  ctx.fillText(next ? `NEXT ${String(Math.round(dist)).padStart(3, '0')} m` : 'FINAL', x + w - 12, y + 8);

  const mapX = x + 18;
  const mapY = y + 28;
  const mapW = w - 36;
  const mapH = 44;
  ctx.strokeStyle = 'rgba(80, 144, 172, 0.32)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = 'rgba(126, 170, 196, 0.25)';
  ctx.beginPath();
  ctx.moveTo(mapX, mapY + mapH / 2);
  ctx.lineTo(mapX + mapW, mapY + mapH / 2);
  ctx.stroke();

  const totalZ = 2600;
  const pxFor = (wx) => mapX + ((wx + 30) / 65) * mapW;
  const pyFor = (z) => mapY + 4 + (1 - clamp(z / totalZ, 0, 1)) * (mapH - 8);

  ctx.strokeStyle = 'rgba(103, 232, 255, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let z = 40; z <= totalZ; z += 60) {
    const px = pxFor(courseX(z));
    const py = pyFor(z);
    if (z === 40) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  for (const ring of flight.rings) {
    const rx = pxFor(ring.x);
    const ry = pyFor(ring.z);
    if (ring.passed) {
      ctx.fillStyle = 'rgba(114, 244, 182, 0.85)';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (ring === next) {
      const pulse = 3.2 + Math.sin(time * 5.2) * 1.1;
      ctx.fillStyle = '#ffd36e';
      ctx.beginPath();
      ctx.arc(rx, ry, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 207, 96, 0.4)';
      ctx.beginPath();
      ctx.arc(rx, ry, pulse + 3, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(170, 205, 224, 0.55)';
      ctx.beginPath();
      ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const ax = pxFor(flight.aircraft.x);
  const ay = pyFor(flight.aircraft.z);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(-flight.aircraft.yaw);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3.4, 4);
  ctx.lineTo(0, 2.4);
  ctx.lineTo(-3.4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
