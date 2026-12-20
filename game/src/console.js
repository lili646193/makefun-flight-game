// Centre console (afterburner, thrust, engine glow, status lamps) and the course radar strip.

import { FONT, MONO, VIEW } from './config.js';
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
  const radarX = VIEW.w - 380;
  const leftClusterRight = 428;
  const compassLeft = radarX - 64 - 41;
  const x = Math.round((leftClusterRight + compassLeft) / 2 - 157);
  const y = VIEW.h - 100;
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
  const x = VIEW.w - 380;
  const y = VIEW.h - 100;
  const w = 350;
  const h = 86;
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(5, 15, 24, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 210, 244, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(151, 228, 255, 0.8)';
  ctx.font = `700 9px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('GOLDEN CIRCUIT', x + 14, y + 9);
  const next = nextRingOf(flight);
  const gateNo = next ? next.index + 1 : flight.rings.length;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(151, 228, 255, 0.8)';
  ctx.fillText(`GATE ${String(gateNo).padStart(2, '0')} / ${flight.rings.length}`, x + w - 14, y + 9);

  // Large, readable next-gate readout on the left.
  const dist = next ? Math.max(0, next.z - flight.aircraft.z) : 0;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(151, 228, 255, 0.72)';
  ctx.font = `700 8px ${FONT}`;
  ctx.fillText('NEXT GATE', x + 14, y + 30);
  ctx.fillStyle = 'rgba(255, 214, 120, 0.97)';
  ctx.font = `700 25px ${MONO}`;
  ctx.fillText(next ? `${String(Math.round(dist)).padStart(3, '0')} m` : 'LAND', x + 14, y + 42);

  // Sixteen gate pips, two rows of eight: passed teal, next pulsing gold, missed coral, ahead slate.
  const pipW = 20;
  const pipH = 12;
  const pipGap = 5;
  const pipX = x + 128;
  const rowY = [y + 33, y + 55];
  const beat = 0.62 + 0.38 * Math.sin(time * 5.2);
  for (let i = 0; i < flight.rings.length; i += 1) {
    const ring = flight.rings[i];
    const col = i % 8;
    const row = Math.floor(i / 8);
    const bx = pipX + col * (pipW + pipGap);
    const by = rowY[row];
    const isNext = i === flight.nextRing;
    roundedRect(ctx, bx, by, pipW, pipH, 3);
    if (ring.passed) {
      ctx.fillStyle = 'rgba(96, 236, 186, 0.92)';
      ctx.fill();
    } else if (ring.missed) {
      ctx.fillStyle = 'rgba(255, 122, 102, 0.8)';
      ctx.fill();
    } else if (isNext) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 200, 96, ${(0.26 + 0.22 * beat).toFixed(3)})`;
      roundedRect(ctx, bx - 2, by - 2, pipW + 4, pipH + 4, 4);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = `rgba(255, 216, 122, ${(0.82 + 0.18 * beat).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 246, 214, 0.95)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(62, 98, 122, 0.42)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(118, 190, 222, 0.34)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}
