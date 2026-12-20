// Coastal airfield at the end of the course: asphalt strip, threshold bars, centreline,
// approach and PAPI lights, plus a small glass-cab control tower and hangar.

import { COURSE } from './config.js';
import { clamp, rgb, rgba } from './math.js';

function projectedQuad(ctx, camera, points) {
  const projected = points.map(([x, y, z]) => camera.project(x, y, z));
  if (projected.some((p) => !p)) return null;
  ctx.beginPath();
  ctx.moveTo(projected[0].x, projected[0].y);
  for (let i = 1; i < projected.length; i += 1) ctx.lineTo(projected[i].x, projected[i].y);
  ctx.closePath();
  return projected;
}

function fillQuad(ctx, camera, points, color) {
  if (!projectedQuad(ctx, camera, points)) return false;
  ctx.fillStyle = color;
  ctx.fill();
  return true;
}

function strokeQuad(ctx, camera, points, color, width) {
  if (!projectedQuad(ctx, camera, points)) return false;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  return true;
}

function drawBox(ctx, camera, cx, cz, yBase, width, height, depth, wall, top, sceneDef) {
  const x0 = cx - width / 2;
  const x1 = cx + width / 2;
  const zA = cz - depth / 2;
  const zB = cz + depth / 2;
  const y1 = yBase + height;
  fillQuad(ctx, camera, [[x0, yBase, zA], [x0, y1, zA], [x1, y1, zA], [x1, yBase, zA]], wall);
  fillQuad(ctx, camera, [[x1, yBase, zA], [x1, y1, zA], [x1, y1, zB], [x1, yBase, zB]], rgb(wall));
  fillQuad(ctx, camera, [[x0, yBase, zB], [x0, y1, zB], [x1, y1, zB], [x1, yBase, zB]], rgb(wall));
  fillQuad(ctx, camera, [[x0, y1, zA], [x0, y1, zB], [x1, y1, zB], [x1, y1, zA]], top);
}

export function drawRunway(ctx, camera, sceneDef, time) {
  const y = COURSE.runwayY;
  const cx = COURSE.runwayX;
  const z0 = COURSE.runwayStart;
  const z1 = COURSE.runwayEnd;
  const halfW = COURSE.runwayWidth / 2;

  // Airfield buildings sit just east of the strip.
  drawBox(ctx, camera, cx + 25, 2450, 10.2, 14, 8, 22, [56, 62, 72], [86, 96, 108], sceneDef);
  drawBox(ctx, camera, cx + 25, 2580, 10.2, 12, 6, 16, [48, 54, 64], [74, 84, 96], sceneDef);
  drawBox(ctx, camera, cx + 23, 2360, 10.2, 4.2, 19, 4.2, [72, 80, 92], [110, 122, 136], sceneDef);
  fillQuad(ctx, camera, [[cx + 20.8, 27.5, 2358], [cx + 20.8, 30.2, 2358], [cx + 25.2, 30.2, 2362.5], [cx + 25.2, 27.5, 2362.5]], 'rgba(120,235,255,0.55)');
  fillQuad(ctx, camera, [[cx + 20.8, 29.5, 2357.8], [cx + 20.8, 31.2, 2357.8], [cx + 25.2, 31.2, 2362.5], [cx + 25.2, 29.5, 2362.5]], rgba(sceneDef.accent || [120, 235, 255], 0.4));

  // Asphalt, shoulders, centre line and threshold bars.
  fillQuad(ctx, camera, [[cx - halfW, y, z0], [cx - halfW, y, z1], [cx + halfW, y, z1], [cx + halfW, y, z0]], 'rgb(36,41,48)');
  fillQuad(ctx, camera, [[cx - halfW - 2.4, y - 0.08, z0], [cx - halfW - 2.4, y - 0.08, z1], [cx - halfW, y, z1], [cx - halfW, y, z0]], 'rgb(86,92,96)');
  fillQuad(ctx, camera, [[cx + halfW, y, z0], [cx + halfW, y, z1], [cx + halfW + 2.4, y - 0.08, z1], [cx + halfW + 2.4, y - 0.08, z0]], 'rgb(86,92,96)');

  const dashLen = 17;
  const gapLen = 17;
  for (let z = z0 + 28; z < z1 - 12; z += dashLen + gapLen) {
    fillQuad(ctx, camera, [[cx - 0.55, y + 0.06, z], [cx - 0.55, y + 0.06, z + dashLen], [cx + 0.55, y + 0.06, z + dashLen], [cx + 0.55, y + 0.06, z]], 'rgba(236,240,244,0.88)');
  }

  for (let i = 0; i < 8; i += 1) {
    const bx = cx - halfW + 2 + i * ((COURSE.runwayWidth - 4) / 8) + 0.8;
    fillQuad(ctx, camera, [[bx, y + 0.06, z0 + 5], [bx, y + 0.06, z0 + 13], [bx + 1.5, y + 0.06, z0 + 13], [bx + 1.5, y + 0.06, z0 + 5]], 'rgba(238,242,246,0.9)');
    fillQuad(ctx, camera, [[bx, y + 0.06, z1 - 13], [bx, y + 0.06, z1 - 5], [bx + 1.5, y + 0.06, z1 - 5], [bx + 1.5, y + 0.06, z1 - 13]], 'rgba(238,242,246,0.9)');
  }

  ctx.save();
  strokeQuad(ctx, camera, [[cx - halfW, y + 0.06, z0], [cx - halfW, y + 0.06, z1], [cx + halfW, y + 0.06, z1], [cx + halfW, y + 0.06, z0]], 'rgba(230,236,242,0.7)', 1.4);

  const night = sceneDef.stars > 0.45;
  const lightAlpha = night ? 1 : 0.72;
  ctx.globalCompositeOperation = 'lighter';

  // Runway edge lights and approach lead-in lights.
  for (let z = z0 + 4; z <= z1; z += 38) {
    for (const side of [-1, 1]) {
      const col = side < 0 ? [255, 190, 92] : [130, 224, 255];
      const pool = camera.project(cx + side * (halfW + 1.1), y + 0.04, z);
      if (pool && night) {
        const pr = clamp(pool.scale * 4.6, 10, 64);
        ctx.save();
        ctx.translate(pool.x, pool.y);
        ctx.scale(1, 0.34);
        const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, pr);
        pg.addColorStop(0, rgba(col, 0.3));
        pg.addColorStop(0.5, rgba(col, 0.11));
        pg.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(0, 0, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const p = camera.project(cx + side * (halfW + 1.1), y + 0.8, z);
      if (!p) continue;
      const r = clamp(p.scale * 0.9, 1.2, 4.2);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5.5);
      g.addColorStop(0, rgba(col, 0.95 * lightAlpha));
      g.addColorStop(0.35, rgba(col, 0.42 * lightAlpha));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba([255, 255, 245], 0.9 * lightAlpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, r * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < 7; i += 1) {
    const z = z0 - 12 - i * 22;
    const p = camera.project(cx, y + 1.4 + i * 0.2, z);
    if (!p) continue;
    const r = clamp(p.scale * 0.75, 0.9, 3.6);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4.5);
    g.addColorStop(0, rgba([180, 255, 196], 0.9 * lightAlpha));
    g.addColorStop(1, rgba([120, 255, 170], 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // PAPI glideslope lights on the west shoulder.
  const papi = [0.55, 0.4, -0.15, -0.3];
  for (let i = 0; i < 4; i += 1) {
    const p = camera.project(cx - halfW - 6, y + 1.2, z0 + 34 + i * 5);
    if (!p) continue;
    const col = papi[i] > 0 ? [255, 196, 96] : [255, 86, 74];
    const r = clamp(p.scale * 0.9, 1.5, 5);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
    g.addColorStop(0, rgba(col, 0.95 * lightAlpha));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rotating aerodrome beacon sweep at dusk and night.
  if (night) {
    const p = camera.project(cx + 23, 33.5, 2360);
    if (p) {
      const sweep = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 48 + 20 * Math.sin(time * 2.2));
      sweep.addColorStop(0, 'rgba(170,255,220,0.7)');
      sweep.addColorStop(1, 'rgba(120,255,200,0)');
      ctx.fillStyle = sweep;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 70, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
