// Sky, sun/moon, stars and layered cloud sprites in screen space, tilted with the camera's
// bank so the horizon and weather feel attached to the flight.

import { FONT, VIEW } from './config.js';
import { clamp, fract, rgb } from './math.js';
import { drawSunShafts, drawSkyWisps } from './atmosphere.js';

const STAR_COUNT = 96;
const STARS = [];
for (let i = 0; i < STAR_COUNT; i += 1) {
  const a = fract(Math.sin(i * 127.1 + 11.7) * 43758.5453);
  const b = fract(Math.sin(i * 269.5 + 7.3) * 24634.6345);
  STARS.push({ x: a, y: b * 0.62, size: 0.6 + fract(a * 9.7) * 1.5, phase: b * 8 });
}

const CLOUD_LAYOUT = [
  { x: 0.08, y: 0.14, w: 0.38, h: 0.12, alpha: 0.72, variant: 0, drift: 2.4 },
  { x: 0.46, y: 0.07, w: 0.44, h: 0.14, alpha: 0.56, variant: 1, drift: 1.7 },
  { x: 0.78, y: 0.20, w: 0.46, h: 0.13, alpha: 0.66, variant: 2, drift: 3.1 },
  { x: 0.22, y: 0.29, w: 0.34, h: 0.09, alpha: 0.52, variant: 3, drift: 2.0 },
  { x: 0.62, y: 0.35, w: 0.30, h: 0.08, alpha: 0.38, variant: 1, drift: 1.3 },
  { x: 0.94, y: 0.40, w: 0.27, h: 0.08, alpha: 0.45, variant: 0, drift: 1.9 },
  { x: 0.34, y: 0.02, w: 0.42, h: 0.10, alpha: 0.32, variant: 2, drift: 1.1 },
];

function makeCloudSprite(variant, sceneDef) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((VIEW.w * 21) / 64);
  canvas.height = Math.round(VIEW.h / 4);
  const c = canvas.getContext('2d');
  const blobs = [
    [70, 112, 64, 38],
    [136, 86, 78, 48],
    [214, 78, 88, 54],
    [294, 98, 74, 42],
    [350, 118, 52, 30],
    [112, 126, 72, 30],
    [256, 122, 82, 34],
  ];
  const warm = sceneDef.sun;
  for (let i = 0; i < blobs.length; i += 1) {
    const [x, y, rx, ry] = blobs[i];
    const g = c.createRadialGradient(x, y - ry * 0.2, 2, x, y, rx);
    g.addColorStop(0, rgb(warm, 0.34));
    g.addColorStop(0.45, rgb(sceneDef.cloud, 0.5));
    g.addColorStop(1, rgb(sceneDef.cloud, 0));
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 5; i += 1) {
    const [x, y, rx, ry] = blobs[i];
    const g = c.createRadialGradient(x, y + ry * 0.5, 1, x, y + ry * 0.5, rx * 0.8);
    g.addColorStop(0, rgb(sceneDef.cloudShade, 0.3));
    g.addColorStop(1, rgb(sceneDef.cloudShade, 0));
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y + ry * 0.5, rx * 0.8, ry * 0.55, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (variant === 2) {
    c.globalAlpha = 0.4;
    c.fillStyle = rgb(sceneDef.cloud, 0.45);
    c.beginPath();
    c.ellipse(170, 62, 130, 22, -0.04, 0, Math.PI * 2);
    c.fill();
  }
  return canvas;
}

export function createSkyRenderer() {
  const spriteCache = new Map();

  function spritesFor(sceneKey, sceneDef) {
    if (!spriteCache.has(sceneKey)) {
      const list = [];
      for (let i = 0; i < 4; i += 1) list.push(makeCloudSprite(i, sceneDef));
      spriteCache.set(sceneKey, list);
    }
    return spriteCache.get(sceneKey);
  }

  function draw(ctx, camera, sceneKey, sceneDef, time, W, H) {
    const horizonPoint = camera.project(
      camera.pos[0] + (camera.forward[0] / (Math.hypot(camera.forward[0], camera.forward[2]) || 1)) * 6000,
      camera.pos[1],
      camera.pos[2] + (camera.forward[2] / (Math.hypot(camera.forward[0], camera.forward[2]) || 1)) * 6000,
    );
    const horizonY = horizonPoint ? horizonPoint.y : H * 0.44;
    const rollTilt = -camera.roll * 0.6;

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(rollTilt);
    ctx.translate(-W / 2, -H / 2);

    const back = 260;
    const sky = ctx.createLinearGradient(0, -back, 0, horizonY + 70);
    sky.addColorStop(0, rgb(sceneDef.skyTop));
    sky.addColorStop(0.56, rgb(sceneDef.skyMid));
    sky.addColorStop(0.88, rgb(sceneDef.skyHorizon));
    sky.addColorStop(1, rgb(sceneDef.fog));
    ctx.fillStyle = sky;
    ctx.fillRect(-260, -back, W + 520, H + back + 360);

    if (sceneDef.stars > 0.01) {
      for (let i = 0; i < STARS.length; i += 1) {
        const s = STARS[i];
        const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + s.phase);
        ctx.globalAlpha = sceneDef.stars * (0.35 + 0.65 * twinkle);
        ctx.fillStyle = '#f2f7ff';
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * horizonY * 0.95, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    const skyH = Math.min(H, W * 0.5625);
    const sunX = W * sceneDef.sunX - camera.yaw * 120;
    const sunY = horizonY - (0.5 - sceneDef.sunY) * skyH;
    const sunSize = sceneDef.sunSize;

    drawSunShafts(ctx, sunX, sunY, sceneDef, time, horizonY, W);
    drawSkyWisps(ctx, horizonY, sceneDef, time, W);

    const halo = ctx.createRadialGradient(sunX, sunY, sunSize * 0.4, sunX, sunY, sunSize * 8.5);
    halo.addColorStop(0, rgb(sceneDef.sunGlow, 0.55));
    halo.addColorStop(0.22, rgb(sceneDef.sunGlow, 0.25));
    halo.addColorStop(0.6, rgb(sceneDef.sunGlow, 0.07));
    halo.addColorStop(1, rgb(sceneDef.sunGlow, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - sunSize * 9, sunY - sunSize * 9, sunSize * 18, sunSize * 18);

    const disc = ctx.createRadialGradient(sunX - sunSize * 0.2, sunY - sunSize * 0.25, 1, sunX, sunY, sunSize);
    disc.addColorStop(0, rgb(sceneDef.sun, 1));
    disc.addColorStop(0.62, rgb(sceneDef.sun, 0.95));
    disc.addColorStop(1, rgb(sceneDef.sunGlow, 0.16));
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunSize, 0, Math.PI * 2);
    ctx.fill();

    // Thin corona rings so the disc reads as a luminous sun/moon rather than a flat dot.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgb(sceneDef.sunGlow, 0.15);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunSize * 1.32 + Math.sin(time * 0.8) * 1.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = rgb(sceneDef.sun, 0.075);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunSize * 1.68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.globalAlpha = 0.16;
    ctx.fillStyle = rgb(sceneDef.sunGlow);
    ctx.fillRect(sunX - sunSize * 10, sunY - 2.2, sunSize * 20, 4.4);
    ctx.fillRect(sunX - 1.4, sunY - sunSize * 4.2, 2.8, sunSize * 8.4);
    ctx.globalAlpha = 1;

    const sprites = spritesFor(sceneKey, sceneDef);
    for (const layer of CLOUD_LAYOUT) {
      const sprite = sprites[layer.variant % sprites.length];
      const span = W + 620;
      let x = layer.x * W - 310 - camera.yaw * 340 - time * layer.drift * 2.2;
      x = ((x % span) + span) % span - 310;
      const y = horizonY + skyH * (layer.y * 0.44 - 0.42);
      const w = W * layer.w;
      const h = skyH * layer.h * 1.5;
      const wobble = Math.sin(time * 0.08 + layer.x * 12) * 5;
      ctx.globalAlpha = clamp(layer.alpha * (sceneKey === 'night' ? 0.68 : 1), 0, 1);
      ctx.drawImage(sprite, x, y + wobble, w, h);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Horizon haze band so the terrain edge melts into the sky.
    const hazeTop = horizonPoint ? horizonPoint.y - 26 : H * 0.44;
    const haze = ctx.createLinearGradient(0, hazeTop, 0, hazeTop + 130);
    haze.addColorStop(0, rgb(sceneDef.fog, 0));
    haze.addColorStop(0.52, rgb(sceneDef.fog, 0.46));
    haze.addColorStop(1, rgb(sceneDef.fog, 0));
    ctx.fillStyle = haze;
    ctx.fillRect(0, hazeTop, W, 130);

    ctx.globalAlpha = 0.06;
    ctx.fillStyle = rgb(sceneDef.sunGlow);
    ctx.beginPath();
    ctx.ellipse(sunX * 0.55 + W * 0.22, sunY + 100, 210, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  return { draw };
}

export function skyLabel(ctx, text, x, y, size, color = '#fff', align = 'left') {
  ctx.font = `600 ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}
