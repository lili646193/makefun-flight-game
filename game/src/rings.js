// Ring course layout plus the glowing 3D gate renderer. Rings float over the valley and coast,
// followed by the landing gate above the island runway.

import { COURSE, FONT, MONO, VIEW } from './config.js';
import { clamp, smoothstep, rgb, rgba } from './math.js';
import { terrainHeight } from './terrain.js';

export function createCourse(seed) {
  const rings = [];
  for (let i = 0; i < COURSE.count; i += 1) {
    const z = COURSE.startZ + i * COURSE.gap;
    const pathT = i / (COURSE.count - 1);
    const approach = smoothstep(0.7, 1, pathT);
    let x = 6 + 17 * Math.sin(z * 0.0043 + 0.7) + 6 * Math.sin(z * 0.011 + 2.2);
    let y = 26 + 7 * Math.sin(z * 0.0056 + 1.4) + 2.5 * Math.sin(z * 0.017 + 0.3);
    x = x * (1 - approach) + COURSE.runwayX * approach;
    y = y * (1 - approach) + 17.5 * approach;
    const radius = i === COURSE.count - 1 ? COURSE.finalRadius : COURSE.ringRadius;
    const floor = terrainHeight(x, z) + 7.5;
    if (y < floor) y = floor;
    rings.push({
      index: i,
      x,
      y,
      z,
      radius,
      passed: false,
      missed: false,
      flash: 0,
      final: i === COURSE.count - 1,
      phase: (i * 1.618 + (seed % 7) * 0.37) % 6.283,
    });
  }
  return rings;
}

function ringScale(camera, ring) {
  const center = camera.project(ring.x, ring.y, ring.z);
  if (!center) return 0;
  return (ring.radius * (camera.focal || 640)) / center.depth;
}

function traceRing(ctx, camera, ring, segments = 22) {
  const pts = [];
  for (let s = 0; s <= segments; s += 1) {
    const angle = (s / segments) * Math.PI * 2;
    const p = camera.project(
      ring.x + Math.cos(angle) * ring.radius,
      ring.y + Math.sin(angle) * ring.radius,
      ring.z,
    );
    if (!p) return null;
    pts.push(p);
  }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  return pts;
}

export function drawRings(ctx, camera, rings, nextIndex, sceneDef, time, finishMode) {
  const ringColor = sceneDef.ring;
  const glowColor = sceneDef.ringGlow;
  const visible = rings
    .filter((r) => !r.passed && r.z > camera.pos[2] - 12)
    .sort((a, b) => b.z - a.z);

  for (const ring of visible) {
    const center = camera.project(ring.x, ring.y, ring.z);
    if (!center) continue;
    const screenR = (ring.radius * (camera.focal || 640)) / center.depth;
    if (screenR < 2 || center.x < -screenR - 60 || center.x > VIEW.w + screenR + 60) continue;
    const isNext = ring.index === nextIndex;
    const distance = ring.z - camera.pos[2];
    const proximity = clamp(1 - (distance - 30) / 520, 0, 1);
    const depthAlpha = clamp(1.15 - distance / 2400, 0.12, 1);
    const pulse = 0.82 + 0.18 * Math.sin(time * 4.2 + ring.phase);
    const alpha = (isNext ? 1 : 0.46) * depthAlpha;
    const baseWidth = clamp(screenR * 0.11, 1.2, 8.5);

    const pts = traceRing(ctx, camera, ring);
    if (!pts) continue;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.cap = 'round';

    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(glowColor, 0.19 * alpha * pulse);
    ctx.lineWidth = baseWidth * 3.6;
    ctx.stroke();
    ctx.strokeStyle = rgba(ringColor, 0.35 * alpha * pulse);
    ctx.lineWidth = baseWidth * 1.8;
    ctx.stroke();

    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = rgba(ringColor, 0.95 * alpha);
    ctx.lineWidth = baseWidth;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,245,${0.78 * alpha})`;
    ctx.lineWidth = Math.max(1, baseWidth * 0.34);
    ctx.stroke();

    if (isNext) {
      const halo = ctx.createRadialGradient(center.x, center.y, screenR * 0.2, center.x, center.y, screenR * 1.25);
      halo.addColorStop(0, rgba(glowColor, 0));
      halo.addColorStop(0.62, rgba(glowColor, 0.08));
      halo.addColorStop(1, rgba(glowColor, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(center.x, center.y, screenR * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = rgba(glowColor, 0.75 * pulse);
      ctx.lineWidth = Math.max(1, baseWidth * 0.28);
      ctx.setLineDash([Math.max(2, screenR * 0.14), Math.max(3, screenR * 0.16)]);
      ctx.lineDashOffset = -time * 26;
      ctx.beginPath();
      ctx.arc(center.x, center.y, screenR * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const bracket = screenR * 1.2 + 8;
      const arm = Math.max(8, screenR * 0.28);
      const bracketVisible =
        screenR < 190 &&
        center.x - bracket > 18 &&
        center.x + bracket < VIEW.w - 18 &&
        center.y - bracket > 158 &&
        center.y + bracket < VIEW.h - 18;
      if (bracketVisible) {
        ctx.strokeStyle = rgba(sceneDef.sun, 0.8 * proximity + 0.2);
        ctx.lineWidth = 2.2;
        const corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ];
        for (const [sx, sy] of corners) {
          const bx = center.x + sx * bracket;
          const by = center.y + sy * bracket;
          ctx.beginPath();
          ctx.moveTo(bx - sx * arm, by);
          ctx.lineTo(bx, by);
          ctx.lineTo(bx, by - sy * arm);
          ctx.stroke();
        }
      }

      const label = ring.final ? 'LANDING GATE' : `RING ${String(ring.index + 1).padStart(2, '0')}`;
      const labelOk = center.x > 60 && center.x < VIEW.w - 60 && center.y - screenR - 8 > 130;
      if (labelOk) {
      ctx.font = `700 ${clamp(screenR * 0.27, 11, 21)}px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(4, 12, 22, 0.62)';
      const textW = ctx.measureText(label).width;
      ctx.fillRect(center.x - textW / 2 - 7, center.y - screenR - 31, textW + 14, 22);
      ctx.fillStyle = rgba(sceneDef.sun, 0.98);
      ctx.fillText(label, center.x, center.y - screenR - 11);
      }
    }

    const studCount = 8;
    for (let s = 0; s < studCount; s += 1) {
      const p = pts[Math.floor((s / studCount) * (pts.length - 1))];
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgba(ringColor, 0.9 * alpha * (isNext ? 1 : 0.6));
      ctx.beginPath();
      ctx.arc(p.x, p.y, clamp(baseWidth * 0.75, 1.3, 4.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (finishMode) {
    ctx.save();
    ctx.font = `700 18px ${FONT}`;
    ctx.fillStyle = rgb(sceneDef.ring);
    ctx.textAlign = 'center';
    ctx.fillText('FOLLOW THE RINGS TO THE COAST STRIP', VIEW.cx, 126);
    ctx.restore();
  }
}
