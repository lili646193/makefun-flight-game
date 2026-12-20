// HUD composition: mission/status cards, heading tape, radio line, ring flash and the
// glass flight-deck panel holding the lit analogue instruments and course radar.

import { FONT, MONO, VIEW } from './config.js';
import { clamp } from './math.js';
import { headingOf, drawAttitude, drawCompassRose } from './attitude.js';
import { drawAirspeed, drawAltimeter, drawVsi } from './gauges.js';
import { drawAfterburnerConsole, drawCourseRadar } from './console.js';
import { drawMissionCard, drawStatusCards, drawRadio, roundedRect } from './topcard.js';
import { drawHeadingTape, drawNextCue } from './tape.js';

export function drawHud(ctx, flight, sceneDef, time) {
  const W = VIEW.w;
  const H = VIEW.h;
  const panelY = H - 120;
  const aircraft = flight.aircraft;
  const heading = headingOf(aircraft);
  const alt = Math.round(aircraft.y * 10);
  const ias = Math.round(aircraft.speed * 3.6);

  drawMissionCard(ctx, flight);
  drawHeadingTape(ctx, heading);
  drawStatusCards(ctx, heading, ias, alt);
  drawNextCue(ctx, flight);
  drawRadio(ctx, flight);

  // Bottom instrument panel.
  const panel = ctx.createLinearGradient(0, panelY, 0, H);
  panel.addColorStop(0, 'rgba(8, 20, 32, 0.26)');
  panel.addColorStop(0.16, 'rgba(5, 15, 25, 0.9)');
  panel.addColorStop(1, 'rgba(2, 8, 15, 0.97)');
  ctx.fillStyle = panel;
  ctx.fillRect(0, panelY, W, H - panelY);
  ctx.strokeStyle = 'rgba(118, 212, 255, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, panelY + 1);
  ctx.lineTo(W, panelY + 1);
  ctx.stroke();
  ctx.fillStyle = 'rgba(190, 240, 255, 0.22)';
  const dotCount = Math.max(30, Math.ceil((W - 30) / 43));
  for (let i = 0; i < dotCount; i += 1) {
    ctx.beginPath();
    ctx.arc(22 + i * 43, panelY + 11, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(158, 222, 255, 0.42)';
  ctx.font = `700 8px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('RIDGEWING FLIGHT DECK · RW-07 · GLASS COCKPIT', VIEW.cx, panelY + 6);

  drawAirspeed(ctx, aircraft);
  drawAttitude(ctx, aircraft);
  drawAltimeter(ctx, aircraft);
  drawVsi(ctx, aircraft);
  drawAfterburnerConsole(ctx, flight, time);
  drawCompassRose(ctx, aircraft);
  drawCourseRadar(ctx, flight, time);

  if (flight.ringFlash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(flight.ringFlash, 0, 1) * 0.08;
    ctx.fillStyle = '#9df0ff';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (flight.shake > 0) {
    ctx.fillStyle = `rgba(255, 70, 50, ${clamp(flight.shake * 0.35, 0, 0.35)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

export function drawReticle(ctx) {
  const cx = VIEW.cx;
  const cy = VIEW.cy - 20;
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 248, 255, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.moveTo(cx - 22, cy);
  ctx.lineTo(cx - 12, cy);
  ctx.moveTo(cx + 12, cy);
  ctx.lineTo(cx + 22, cy);
  ctx.moveTo(cx, cy - 22);
  ctx.lineTo(cx, cy - 12);
  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx, cy + 22);
  ctx.stroke();
  ctx.restore();
}
