// Atmosphere layer: volumetric sun shafts, lens flare ghosts, drifting motes, ring-pass
// shockwaves and a soft cinematic vignette. Everything is additive and screen-space cheap.

import { clamp, smoothstep, rgba, rgb, fract } from './math.js';
import { VIEW } from './config.js';

const TAU = Math.PI * 2;

export function drawSunShafts(ctx, sunX, sunY, sceneDef, time, horizonY, W) {
  const glow = sceneDef.sunGlow;
  const warmth = clamp((glow[0] - glow[2]) / 150, 0.15, 1);
  const strength = 0.34 + warmth * 0.62;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-20, -40, W + 40, horizonY + 54);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  const rays = 8;
  for (let i = 0; i < rays; i += 1) {
    const angle = (i / rays) * TAU + Math.sin(time * 0.05 + i * 1.73) * 0.045 + 0.31;
    const flicker = 0.62 + 0.38 * Math.sin(time * 0.55 + i * 2.17);
    const spread = 0.022 + 0.026 * fract(Math.sin(i * 13.7) * 437.1);
    const length = 1250;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const nx = -dy;
    const ny = dx;
    const r0 = sceneDef.sunSize * 1.05;
    const r1 = length;
    const w1 = r1 * Math.tan(spread);
    const ax = sunX + dx * r0;
    const ay = sunY + dy * r0;
    const bx = sunX + dx * r1;
    const by = sunY + dy * r1;
    const grad = ctx.createLinearGradient(ax, ay, bx, by);
    const peak = 0.052 * strength * flicker;
    grad.addColorStop(0, rgb(glow, peak));
    grad.addColorStop(0.32, rgb(glow, peak * 0.45));
    grad.addColorStop(1, rgb(glow, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ax + nx * 2, ay + ny * 2);
    ctx.lineTo(bx + nx * w1, by + ny * w1);
    ctx.lineTo(bx - nx * w1, by - ny * w1);
    ctx.lineTo(ax - nx * 2, ay - ny * 2);
    ctx.closePath();
    ctx.fill();
  }

  // Lens flare ghosts strung from the sun toward the frame centre.
  const cx = W * 0.5;
  const cy = VIEW.cy;
  const vx = cx - sunX;
  const vy = cy - sunY;
  const ghosts = [
    [0.36, 10, 0.07],
    [0.62, 20, 0.045],
    [0.9, 7, 0.075],
    [1.34, 30, 0.035],
  ];
  for (let i = 0; i < ghosts.length; i += 1) {
    const [t, r, a] = ghosts[i];
    const gx = sunX + vx * t;
    const gy = sunY + vy * t;
    const col = i % 2 === 0 ? glow : sceneDef.sun;
    const g = ctx.createRadialGradient(gx, gy, r * 0.15, gx, gy, r);
    g.addColorStop(0, rgb(col, a * strength));
    g.addColorStop(0.72, rgb(col, a * strength * 0.55));
    g.addColorStop(1, rgb(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, TAU);
    ctx.fill();
    if (i === 2) {
      ctx.strokeStyle = rgb(col, 0.06 * strength);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, gy, r * 1.5, 0, TAU);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawSkyWisps(ctx, horizonY, sceneDef, time, W) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i += 1) {
    const w = 300 + i * 46;
    const span = W + w + 240;
    const x = (((i * 311.7 - time * (6 + i * 1.6) + 400) % span) + span) % span - w - 120;
    const y = horizonY - 34 - i * 19 + Math.sin(time * 0.16 + i) * 3;
    const h = 4 + (i % 3) * 2.4;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    const col = i % 2 === 0 ? sceneDef.sunGlow : sceneDef.cloud;
    g.addColorStop(0, rgb(col, 0));
    g.addColorStop(0.35, rgb(col, 0.13));
    g.addColorStop(0.62, rgb(col, 0.09));
    g.addColorStop(1, rgb(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

export function drawAirMotes(ctx, camera, sceneDef, time) {
  const count = 38;
  const span = 330;
  const camX = camera.pos[0];
  const camZ = camera.pos[2];
  const night = sceneDef.stars > 0.45;
  const warm = night ? [176, 226, 255] : [255, 228, 172];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i += 1) {
    const fx = fract(Math.sin(i * 91.7 + 3.1) * 43758.5453);
    const fy = fract(Math.sin(i * 37.3 + 9.4) * 24634.6345);
    const fz = fract(Math.sin(i * 57.1 + 1.7) * 19583.3241);
    const base = fz * span;
    const wz = camZ + ((((base - camZ) % span) + span) % span);
    const x = camX + (fx * 2 - 1) * 112 + Math.sin(time * 0.32 + i * 1.9) * 2.4;
    const y = 3.5 + fy * 48 + Math.sin(time * 0.71 + i * 1.31) * 2.2;
    const p = camera.project(x, y, wz);
    if (!p || p.depth < 3 || p.depth > span) continue;
    const near = 1 - p.depth / span;
    const size = clamp(p.scale * 0.042, 0.55, 2.6);
    const alpha = clamp((0.14 + 0.46 * near) * (0.62 + 0.38 * Math.sin(time * 1.3 + i)), 0, 0.7);
    const col = i % 5 === 0 ? sceneDef.ring : warm;
    if (i % 10 === 0) {
      const r = size * 6;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, rgba(col, alpha * 0.5));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = rgba(col, alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawRingBurst(ctx, camera, flight, sceneDef, time, titleMode) {
  if (titleMode || flight.ringFlash <= 0.01 || flight.ringsPassed <= 0) return;
  const ring = flight.rings[Math.min(flight.rings.length - 1, flight.ringsPassed - 1)];
  if (!ring) return;
  const t = 1 - flight.ringFlash;
  const alpha = clamp(flight.ringFlash * 1.15, 0, 1);
  const glow = sceneDef.ringGlow;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // World-space expanding shock ring and radial sparks at the gate plane.
  const segments = 28;
  const radius = ring.radius * (0.72 + t * 1.35);
  const points = [];
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * TAU;
    points.push(camera.project(ring.x + Math.cos(a) * radius, ring.y + Math.sin(a) * radius, ring.z));
  }
  let runStart = null;
  ctx.strokeStyle = rgba(sceneDef.ring, 0.55 * alpha);
  ctx.lineWidth = 2.4 - t * 1.4;
  ctx.beginPath();
  for (let i = 0; i <= segments; i += 1) {
    const p = points[i % segments];
    if (!p || p.depth < 12) {
      runStart = null;
      continue;
    }
    if (runStart === null) {
      ctx.moveTo(p.x, p.y);
      runStart = p;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();

  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * TAU + 0.19;
    const r0 = ring.radius * 0.35;
    const r1 = ring.radius * 0.95;
    const p0 = camera.project(ring.x + Math.cos(a) * r0, ring.y + Math.sin(a) * r0, ring.z);
    const p1 = camera.project(ring.x + Math.cos(a) * r1, ring.y + Math.sin(a) * r1, ring.z);
    if (!p0 || !p1 || p0.depth < 12 || p1.depth < 12) continue;
    ctx.strokeStyle = rgba(i % 2 === 0 ? sceneDef.ring : glow, alpha * 0.42);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }

  // Screen-space flash halo hugging the aircraft so the reward reads even after the gate passes.
  const pulse = alpha * alpha;
  const haloR = 112 + t * 150;
  const halo = ctx.createRadialGradient(VIEW.cx, VIEW.cy + 60, haloR * 0.2, VIEW.cx, VIEW.cy + 60, haloR);
  halo.addColorStop(0, rgb(sceneDef.ring, 0));
  halo.addColorStop(0.66, rgb(sceneDef.ring, 0.075 * pulse));
  halo.addColorStop(0.82, rgb(sceneDef.ring, 0.17 * pulse));
  halo.addColorStop(1, rgb(glow, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(VIEW.cx, VIEW.cy + 60, haloR, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawCinematic(ctx, sceneDef, time, W, H, strength = 1) {
  ctx.save();
  const vignette = ctx.createRadialGradient(W * 0.5, H * 0.46, H * 0.32, W * 0.5, H * 0.5, H * 0.98);
  vignette.addColorStop(0, 'rgba(2, 8, 16, 0)');
  vignette.addColorStop(0.72, `rgba(2, 8, 16, ${0.12 * strength})`);
  vignette.addColorStop(1, `rgba(1, 5, 11, ${0.46 * strength})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  const top = ctx.createLinearGradient(0, 0, 0, 86);
  top.addColorStop(0, `rgba(1, 5, 10, ${0.34 * strength})`);
  top.addColorStop(1, 'rgba(1, 5, 10, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, 86);
  const bottom = ctx.createLinearGradient(0, H - 96, 0, H);
  bottom.addColorStop(0, 'rgba(1, 5, 10, 0)');
  bottom.addColorStop(1, `rgba(1, 5, 10, ${0.4 * strength})`);
  ctx.fillStyle = bottom;
  ctx.fillRect(0, H - 96, W, 96);

  // Warm rim wash from the sun side so the frame feels graded.
  ctx.globalCompositeOperation = 'lighter';
  const sunX = W * sceneDef.sunX;
  const wash = ctx.createRadialGradient(sunX, 90, 30, sunX, 90, 560);
  const flicker = 0.5 + 0.5 * Math.sin(time * 0.4);
  wash.addColorStop(0, rgb(sceneDef.sunGlow, 0.055 + 0.015 * flicker));
  wash.addColorStop(0.55, rgb(sceneDef.sunGlow, 0.018));
  wash.addColorStop(1, rgb(sceneDef.sunGlow, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(sunX - 580, 0, 1160, H);
  ctx.restore();
}
