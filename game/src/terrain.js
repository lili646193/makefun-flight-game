// The procedural Auric Coast: a snow-capped mountain wall to the west, a green valley and
// airfield in the middle, and a turquoise sea with islands to the east. Heights are sampled
// on demand and cached per Z row; render quads far to near with lighting and distance fog.

import { valueNoise2, smoothstep, clamp, mixRgb, rgb, normalize3, dot3 } from './math.js';

const FIELD_HEIGHT = 720;

export const TERRAIN = {
  xMin: -170,
  xMax: 170,
  xStep: 5,
  zStep: 6,
  farAhead: 390,
  nearBehind: 36,
};

export function terrainHeight(x, z) {
  const broad = valueNoise2(x * 0.006 + 13.1, z * 0.004 + 18.2) * 0.66 + valueNoise2(x * 0.014 + 3.0, z * 0.011 + 4.0) * 0.34;
  const mid = valueNoise2(x * 0.016 + 11.0, z * 0.012 + 7.0) * 0.7 + valueNoise2(x * 0.035 + 2.0, z * 0.028 + 5.0) * 0.3;

  const westBlend = smoothstep(-16, -92, x);
  const foothill = smoothstep(-18, -54, x);

  let h = 1.4 + 4.2 * broad + 4.4 * mid;
  h += foothill * (7 + 14 * mid);

  const ridgeLine =
    64 +
    24 * Math.sin(z * 0.0062 + 0.4) +
    13 * Math.sin(z * 0.015 + 1.9) +
    7 * Math.sin(z * 0.031 + 0.8) +
    16 * (broad - 0.5);
  h += westBlend * ridgeLine * (0.78 + 0.22 * mid);
  h += westBlend * 5.5 * Math.sin(x * 0.055 + z * 0.018 + broad * 4);

  const coast = 33 + 13 * Math.sin(z * 0.006 + 0.4) + 9 * (broad - 0.5);
  if (x > coast - 16) {
    const seaBlend = smoothstep(coast - 16, coast + 18, x);
    const islandField = valueNoise2(x * 0.016 + 17.0, z * 0.011 + 3.0) * 0.72 + valueNoise2(x * 0.038 + 4.0, z * 0.026 + 9.0) * 0.28;
    const island = Math.max(0, islandField - 0.56) * 115;
    const sea = -6.4 + island * smoothstep(coast + 6, coast + 36, x) + 1.2 * (mid - 0.5);
    h = h * (1 - seaBlend) + Math.min(sea, 22) * seaBlend;
  }

  if (z > 2260 && z < 2820) {
    const zf = smoothstep(2260, 2320, z) * (1 - smoothstep(2760, 2820, z));
    const xf = 1 - smoothstep(22, 42, Math.abs(x - 6));
    const f = zf * xf;
    h = h * (1 - f) + 9.0 * f;
  }
  return h;
}

function normalAt(x, z) {
  const h = terrainHeight(x, z);
  const hx = terrainHeight(x + 4, z) - h;
  const hz = terrainHeight(x, z + 4) - h;
  return normalize3([-hx / 4, 1, -hz / 4]);
}

function heightBandColor(avg, detail, terrainColors) {
  const t = terrainColors;
  const snowLine = 36 + detail * 5;
  let c = mixRgb(t.sand, t.grass, smoothstep(-1.2, 2.4, avg));
  c = mixRgb(c, t.forest, smoothstep(9, 22, avg));
  c = mixRgb(c, t.rock, smoothstep(20, 33, avg) * (1 - smoothstep(snowLine - 6, snowLine + 4, avg)));
  c = mixRgb(c, t.snow, smoothstep(snowLine - 7, snowLine + 9, avg));
  return c;
}

export function createTerrainRenderer() {
  const rows = new Map();
  const cols = Math.floor((TERRAIN.xMax - TERRAIN.xMin) / TERRAIN.xStep) + 1;

  function rowAt(index) {
    if (!rows.has(index)) {
      const z = index * TERRAIN.zStep;
      const heights = new Array(cols);
      for (let c = 0; c < cols; c += 1) {
        heights[c] = terrainHeight(TERRAIN.xMin + c * TERRAIN.xStep, z);
      }
      rows.set(index, heights);
    }
    return rows.get(index);
  }

  function drawSeaPlane(ctx, camera, sceneDef, time) {
    const pFarLeft = camera.project(camera.pos[0] - 420, 0, camera.pos[2] + 760);
    const pFarRight = camera.project(camera.pos[0] + 420, 0, camera.pos[2] + 760);
    const pNearRight = camera.project(camera.pos[0] + 420, 0, camera.pos[2] + 0.7);
    const pNearLeft = camera.project(camera.pos[0] - 420, 0, camera.pos[2] + 0.7);
    if (!pFarLeft || !pFarRight || !pNearRight || !pNearLeft) return;
    const topY = clamp(Math.min(pFarLeft.y, pFarRight.y), 40, FIELD_HEIGHT);
    const t = sceneDef.terrain;
    const seaGrad = ctx.createLinearGradient(0, topY, 0, FIELD_HEIGHT);
    seaGrad.addColorStop(0, rgb(mixRgb(t.shallow, sceneDef.fog, 0.62)));
    seaGrad.addColorStop(0.22, rgb(mixRgb(t.shallow, t.deep, 0.45)));
    seaGrad.addColorStop(0.7, rgb(t.deep));
    seaGrad.addColorStop(1, rgb(mixRgb(t.deep, [4, 20, 44], 0.25)));
    ctx.fillStyle = seaGrad;
    ctx.beginPath();
    ctx.moveTo(pFarLeft.x, pFarLeft.y);
    ctx.lineTo(pFarRight.x, pFarRight.y);
    ctx.lineTo(pNearRight.x, pNearRight.y);
    ctx.lineTo(pNearLeft.x, pNearLeft.y);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i += 1) {
      const along = ((i * 0.173 + time * 0.006) % 1);
      const y = topY + 12 + along * along * (FIELD_HEIGHT - topY);
      const x = 200 + ((i * 197.3) % 880) + Math.sin(time * 0.6 + i) * 14;
      const w = 16 + (i % 5) * 12;
      ctx.strokeStyle = `rgba(255, 248, 224, ${0.02 + 0.09 * (1 - along)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWater(cell, ctx, scene, time) {
    const { avgH, zMid, xMid, depthMid, fogT, sceneDef } = cell;
    const t = sceneDef.terrain;
    const deepT = clamp((-avgH - 0.4) / 5.5, 0, 1);
    let base = mixRgb(t.shallow, t.deep, deepT);
    const wave = Math.sin(xMid * 0.11 + zMid * 0.09 + time * 1.6) * 0.5 + 0.5;
    const glint = Math.pow(clamp(wave, 0, 1), 4) * sceneDef.waterSparkle * 0.16;
    base = mixRgb(base, sceneDef.sun, glint);
    const fogged = mixRgb(base, sceneDef.fog, fogT);
    ctx.fillStyle = rgb(fogged);
    ctx.fill();
  }

  function draw(ctx, camera, sceneDef, time) {
    const camZ = camera.pos[2];
    const nearRow = Math.floor((camZ - TERRAIN.nearBehind) / TERRAIN.zStep);
    const farRow = Math.ceil((camZ + TERRAIN.farAhead) / TERRAIN.zStep);
    const light = normalize3(sceneDef.light);

    drawSeaPlane(ctx, camera, sceneDef, time);

    for (let r = farRow; r >= nearRow; r -= 1) {
      const z0 = r * TERRAIN.zStep;
      const z1 = z0 + TERRAIN.zStep;
      const h0 = rowAt(r);
      const h1 = rowAt(r + 1);
      const p00 = [];
      const p10 = [];
      const p01 = [];
      const p11 = [];
      for (let c = 0; c < cols; c += 1) {
        const x = TERRAIN.xMin + c * TERRAIN.xStep;
        p00[c] = camera.project(x, Math.max(0, h0[c]), z0);
        p01[c] = camera.project(x, Math.max(0, h1[c]), z1);
      }
      for (let c = 0; c < cols - 1; c += 1) {
        const x = TERRAIN.xMin + c * TERRAIN.xStep;
        p10[c] = camera.project(x + TERRAIN.xStep, Math.max(0, h0[c + 1]), z0);
        p11[c] = camera.project(x + TERRAIN.xStep, Math.max(0, h1[c + 1]), z1);
      }
      for (let c = 0; c < cols - 1; c += 1) {
        const a = p00[c];
        const b = p10[c];
        const d = p01[c];
        const e = p11[c];
        if (!a || !b || !d || !e) continue;
        if (a.x > 1400 && b.x > 1400 && d.x > 1400 && e.x > 1400) continue;
        if (a.x < -120 && b.x < -120 && d.x < -120 && e.x < -120) continue;
        if (a.y > 760 && b.y > 760 && d.y > 760 && e.y > 760) continue;

        const x0 = TERRAIN.xMin + c * TERRAIN.xStep;
        const xMid = x0 + TERRAIN.xStep * 0.5;
        const zMid = z0 + TERRAIN.zStep * 0.5;
        const ha = h0[c];
        const hb = h0[c + 1];
        const hc = h1[c];
        const hd = h1[c + 1];
        const avgH = (ha + hb + hc + hd) * 0.25;
        const maxH = Math.max(ha, hb, hc, hd);
        const dist = Math.hypot(xMid - camera.pos[0], zMid - camera.pos[2]);
        const fogT = 1 - Math.exp(-dist * sceneDef.fogDensity);
        const depthMid = Math.min(a.depth, b.depth, d.depth, e.depth);

        ctx.beginPath();
        const gx = (a.x + b.x + d.x + e.x) * 0.25;
        const gy = (a.y + b.y + d.y + e.y) * 0.25;
        let ox = a.x - gx;
        let oy = a.y - gy;
        let ol = Math.hypot(ox, oy) || 1;
        ctx.moveTo(a.x + (ox / ol) * 0.9, a.y + (oy / ol) * 0.9);
        ox = b.x - gx;
        oy = b.y - gy;
        ol = Math.hypot(ox, oy) || 1;
        ctx.lineTo(b.x + (ox / ol) * 0.9, b.y + (oy / ol) * 0.9);
        ox = e.x - gx;
        oy = e.y - gy;
        ol = Math.hypot(ox, oy) || 1;
        ctx.lineTo(e.x + (ox / ol) * 0.9, e.y + (oy / ol) * 0.9);
        ox = d.x - gx;
        oy = d.y - gy;
        ol = Math.hypot(ox, oy) || 1;
        ctx.lineTo(d.x + (ox / ol) * 0.9, d.y + (oy / ol) * 0.9);
        ctx.closePath();

        if (maxH < 0.55) continue;

        const slope = (hb - ha) / TERRAIN.xStep;
        const slopeZ = (hc - ha) / TERRAIN.zStep;
        const n = normalize3([-slope, 1, -slopeZ]);
        const detail = valueNoise2(xMid * 0.03 + 4, zMid * 0.03 + 9);
        const base = heightBandColor(Math.max(avgH, 0.4), detail, sceneDef.terrain);
        let shade = 0.5 + 0.68 * Math.max(0, dot3(n, light));
        const patch = valueNoise2(xMid * 0.035 + 31, zMid * 0.035 + 47);
        shade *= 0.88 + patch * 0.15;
        if (avgH > 30 && maxH > 33) shade += 0.04;
        const lit = [
          clamp(Math.round(base[0] * shade), 0, 255),
          clamp(Math.round(base[1] * shade), 0, 255),
          clamp(Math.round(base[2] * shade), 0, 255),
        ];
        const fogged = mixRgb(lit, sceneDef.fog, clamp(fogT, 0, 0.96));
        ctx.fillStyle = `rgb(${fogged[0]},${fogged[1]},${fogged[2]})`;
        ctx.fill();
      }
    }
  }

  return { draw, terrainHeight };
}
