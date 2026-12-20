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

// Soft four-tone elevation ramp. Every transition is a wide smoothstep driven by the
// continuous cell height and a very low-frequency snowline tone, so slopes fade smoothly
// instead of showing hard bands or a jagged snowline.
function heightBandColor(h, tone, terrainColors) {
  const t = terrainColors;
  const snowLine = 44 + tone * 8;
  let c = mixRgb(t.sand, t.grass, smoothstep(0.4, 6.0, h));
  c = mixRgb(c, t.forest, smoothstep(7, 23, h) * 0.78);
  c = mixRgb(c, t.rock, smoothstep(22, 46, h));
  c = mixRgb(c, t.snow, smoothstep(snowLine - 10, snowLine + 14, h));
  return c;
}

function terrainColorAt(h, fogAmt, sceneDef) {
  const base = heightBandColor(Math.max(h, 0.4), 0.55, sceneDef.terrain);
  const lift = 0.9 + 0.12 * smoothstep(0, 55, h);
  let lit = [
    clamp(Math.round(base[0] * lift), 0, 255),
    clamp(Math.round(base[1] * lift), 0, 255),
    clamp(Math.round(base[2] * lift), 0, 255),
  ];
  if (h > 30) {
    lit = mixRgb(lit, sceneDef.sun, smoothstep(30, 58, h) * 0.06);
  }
  return mixRgb(lit, sceneDef.fog, fogAmt);
}

function fogAmount(x, z, camPos, density) {
  const d = Math.hypot(x - camPos[0], z - camPos[2]);
  return clamp(1 - Math.exp(-d * density), 0, 0.96);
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
    function traceSea() {
      ctx.beginPath();
      ctx.moveTo(pFarLeft.x, pFarLeft.y);
      ctx.lineTo(pFarRight.x, pFarRight.y);
      ctx.lineTo(pNearRight.x, pNearRight.y);
      ctx.lineTo(pNearLeft.x, pNearLeft.y);
      ctx.closePath();
    }

    ctx.fillStyle = seaGrad;
    traceSea();
    ctx.fill();

    const spark = clamp(sceneDef.waterSparkle / 0.85, 0.25, 1.15);
    const sunScreenX = 1280 * sceneDef.sunX - camera.yaw * 120;

    ctx.save();
    traceSea();
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';

    // Sun reflection column stretching down the water from the horizon.
    ctx.save();
    ctx.translate(sunScreenX, topY + 14);
    ctx.scale(1, 2.9);
    const wash = ctx.createRadialGradient(0, 4, 6, 0, 4, 220);
    wash.addColorStop(0, rgb(sceneDef.sunGlow, 0.16 * spark));
    wash.addColorStop(0.28, rgb(sceneDef.sun, 0.085 * spark));
    wash.addColorStop(0.68, rgb(sceneDef.sunGlow, 0.045 * spark));
    wash.addColorStop(1, rgb(sceneDef.sunGlow, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(-240, -60, 480, 560);
    ctx.restore();

    // Shimmering wave dashes, denser inside the sun column.
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i += 1) {
      const along = (i * 0.149 + time * 0.012) % 1;
      const y = topY + 10 + along * along * (FIELD_HEIGHT - topY);
      const spread = 26 + along * 230;
      const jitter = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
      const x = sunScreenX + ((jitter - Math.floor(jitter)) * 2 - 1) * spread;
      const tw = 0.5 + 0.5 * Math.sin(time * 2.1 + i * 1.7);
      const w = 10 + (i % 5) * 11 + along * 22;
      ctx.strokeStyle = `rgba(255, 246, 220, ${(0.05 + 0.2 * (1 - along) * tw).toFixed(3)})`;
      ctx.lineWidth = 1.1 + along * 0.9;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5, y);
      ctx.lineTo(x + w * 0.5, y);
      ctx.stroke();
    }
    ctx.restore();

    // Surf lines along shorelines where terrain crosses sea level.
    ctx.save();
    const startRow = Math.floor((camera.pos[2] + 28) / TERRAIN.zStep);
    for (let k = 0; k < 24; k += 1) {
      const row = startRow + k;
      const z = row * TERRAIN.zStep;
      const hs = rowAt(row);
      let edge = -1;
      for (let c = cols - 2; c >= 0; c -= 1) {
        if (hs[c] >= 0.25 && hs[c + 1] < 0.25) {
          edge = c;
          break;
        }
      }
      if (edge < 0) continue;
      const coastX = TERRAIN.xMin + edge * TERRAIN.xStep;
      const wob = Math.sin(z * 0.21 + time * 1.6) * 1.6;
      const a = camera.project(coastX + wob, 0.35, z);
      const b = camera.project(coastX + wob + 26, 0.35, z);
      if (!a || !b) continue;
      const dist = Math.hypot(coastX - camera.pos[0], z - camera.pos[2]);
      const fade = clamp(0.46 - dist * 0.0011, 0.04, 0.4);
      const surf = 0.5 + 0.5 * Math.sin(z * 0.42 + time * 1.9);
      ctx.strokeStyle = `rgba(236, 252, 255, ${(fade * (0.45 + 0.55 * surf)).toFixed(3)})`;
      ctx.lineWidth = clamp((640 / Math.max(12, dist)) * 0.24, 0.8, 3.2);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i += 1) {
      const along = (i * 0.173 + time * 0.006) % 1;
      const y = topY + 12 + along * along * (FIELD_HEIGHT - topY);
      const x = 120 + ((i * 197.3) % 900) + Math.sin(time * 0.6 + i) * 14;
      const w = 16 + (i % 5) * 12;
      ctx.strokeStyle = `rgba(255, 248, 224, ${(0.02 + 0.07 * (1 - along)).toFixed(3)})`;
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
      const hPrev = rowAt(r - 1);
      const hNext = rowAt(r + 2);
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

        // Fit an affine height plane over the quad on screen, then interpolate the
        // height-driven palette along that screen-space gradient. Both axes stay continuous.
        const hc0 = (ha + hb + hc + hd) * 0.25;
        let sxx = 0;
        let sxy = 0;
        let syy = 0;
        let sxh = 0;
        let syh = 0;
        const corners = [
          [a.x - gx, a.y - gy, ha - hc0],
          [b.x - gx, b.y - gy, hb - hc0],
          [d.x - gx, d.y - gy, hc - hc0],
          [e.x - gx, e.y - gy, hd - hc0],
        ];
        let tMin = 0;
        let tMax = 0;
        let ux = 0;
        let uy = 0;
        let gradH = 0;
        for (const [dx0, dy0, dh0] of corners) {
          sxx += dx0 * dx0;
          sxy += dx0 * dy0;
          syy += dy0 * dy0;
          sxh += dx0 * dh0;
          syh += dy0 * dh0;
        }
        const det = sxx * syy - sxy * sxy;
        if (Math.abs(det) > 1e-4) {
          const ga = (sxh * syy - syh * sxy) / det;
          const gb = (syh * sxx - sxh * sxy) / det;
          gradH = Math.hypot(ga, gb);
          if (gradH > 1e-5) {
            ux = ga / gradH;
            uy = gb / gradH;
            tMin = 1e9;
            tMax = -1e9;
            for (const [dx0, dy0] of corners) {
              const proj = dx0 * ux + dy0 * uy;
              if (proj < tMin) tMin = proj;
              if (proj > tMax) tMax = proj;
            }
          }
        }
        const fogAmt = clamp(fogT, 0, 0.96);
        if (gradH > 1e-5 && (tMax - tMin) * gradH > 0.08) {
          const hLo = hc0 + gradH * tMin;
          const hHi = hc0 + gradH * tMax;
          const cLo = terrainColorAt(hLo, fogAmt, sceneDef);
          const cHi = terrainColorAt(hHi, fogAmt, sceneDef);
          const cd = Math.abs(cLo[0] - cHi[0]) + Math.abs(cLo[1] - cHi[1]) + Math.abs(cLo[2] - cHi[2]);
          if (cd > 2) {
            const grad = ctx.createLinearGradient(gx + ux * tMin, gy + uy * tMin, gx + ux * tMax, gy + uy * tMax);
            grad.addColorStop(0, `rgb(${cLo[0]},${cLo[1]},${cLo[2]})`);
            grad.addColorStop(1, `rgb(${cHi[0]},${cHi[1]},${cHi[2]})`);
            ctx.fillStyle = grad;
          } else {
            const mr = Math.round((cLo[0] + cHi[0]) * 0.5);
            const mg = Math.round((cLo[1] + cHi[1]) * 0.5);
            const mb = Math.round((cLo[2] + cHi[2]) * 0.5);
            ctx.fillStyle = `rgb(${mr},${mg},${mb})`;
          }
        } else {
          const c = terrainColorAt(hc0, fogAmt, sceneDef);
          ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        }
        ctx.fill();
      }
    }
  }

  return { draw, terrainHeight };
}
