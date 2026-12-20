// HUD composition: mission/status cards, heading tape, radio line, ring flash and the
// glass flight-deck panel holding the lit analogue instruments and course radar.

import { FIELD, FONT, MONO } from './config.js';
import { clamp } from './math.js';
import { headingOf, drawAttitude, drawCompassRose } from './attitude.js';
import { drawAirspeed, drawAltimeter, drawVsi } from './gauges.js';
import { drawAfterburnerConsole, drawCourseRadar } from './console.js';
import { drawMissionCard, drawStatusCards, drawRadio, roundedRect } from './topcard.js';
import { drawHeadingTape, drawNextCue } from './tape.js';

const W = FIELD.width;
const H = FIELD.height;

export function drawHud(ctx, flight, sceneDef, time) {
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
  const panel = ctx.createLinearGradient(0, 600, 0, H);
  panel.addColorStop(0, 'rgba(8, 20, 32, 0.26)');
  panel.addColorStop(0.16, 'rgba(5, 15, 25, 0.9)');
  panel.addColorStop(1, 'rgba(2, 8, 15, 0.97)');
  ctx.fillStyle = panel;
  ctx.fillRect(0, 600, W, H - 600);
  ctx.strokeStyle = 'rgba(118, 212, 255, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 601);
  ctx.lineTo(W, 601);
  ctx.stroke();
  ctx.fillStyle = 'rgba(190, 240, 255, 0.22)';
  for (let i = 0; i < 30; i += 1) {
    ctx.beginPath();
    ctx.arc(22 + i * 43, 611, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(158, 222, 255, 0.42)';
  ctx.font = `700 8px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('RIDGEWING FLIGHT DECK · RW-07 · GLASS COCKPIT', 640, 606);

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
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 248, 255, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(640, 340, 10, 0, Math.PI * 2);
  ctx.moveTo(640 - 22, 340);
  ctx.lineTo(640 - 12, 340);
  ctx.moveTo(640 + 12, 340);
  ctx.lineTo(640 + 22, 340);
  ctx.moveTo(640, 340 - 22);
  ctx.lineTo(640, 340 - 12);
  ctx.moveTo(640, 340 + 12);
  ctx.lineTo(640, 340 + 22);
  ctx.stroke();
  ctx.restore();
}
