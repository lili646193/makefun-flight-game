// The procedural Auric Coast: a snow-capped mountain wall to the west, a green valley and
// airfield in the middle, and a turquoise sea with islands to the east. Heights are sampled
// on demand and cached per level grid; terrain is drawn as a camera-centred clipmap with
// three fine near layers, coarse far layers, continuous height-gradient shading and fog
// that melts the outer rim into a painted horizon backdrop.

import { valueNoise2, smoothstep, clamp, mixRgb, rgb, normalize3 } from './math.js';
import { VIEW } from './config.js';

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

// Soft four-tone elevation ramp. Every transition is a wide smoothstep driven by the
// continuous height and a very low-frequency snowline tone, so slopes fade smoothly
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

const PALETTE_STEP = 4;
const PALETTE_MAX = 280 * PALETTE_STEP;

function buildPalette(sceneDef) {
  const count = PALETTE_MAX + 1;
  const r = new Uint8Array(count);
  const g = new Uint8Array(count);
  const b = new Uint8Array(count);
  const fog = sceneDef.fog;
  const sun = sceneDef.sun;
  for (let i = 0; i < count; i += 1) {
    const h = i / PALETTE_STEP;
    const base = heightBandColor(Math.max(h, 0.4), 0.55, sceneDef.terrain);
    const lift = 0.9 + 0.12 * smoothstep(0, 55, h);
    let cr = clamp(Math.round(base[0] * lift), 0, 255);
    let cg = clamp(Math.round(base[1] * lift), 0, 255);
    let cb = clamp(Math.round(base[2] * lift), 0, 255);
    if (h > 30) {
      const warm = smoothstep(30, 58, h) * 0.06;
      cr = Math.round(cr + (sun[0] - cr) * warm);
      cg = Math.round(cg + (sun[1] - cg) * warm);
      cb = Math.round(cb + (sun[2] - cb) * warm);
    }
    r[i] = cr;
    g[i] = cg;
    b[i] = cb;
  }
  const ridgeColor = mixRgb(fog, sceneDef.terrain.rock, 0.2);
  return {
    r,
    g,
    b,
    fog,
    fogCss: rgb(fog),
    ridge: ridgeColor,
    ridgeCss: rgb(ridgeColor),
  };
}

function shadeChannel(base, fog, amt) {
  return Math.round(base + (fog - base) * amt);
}

function paletteIndex(h) {
  const idx = Math.round(h * PALETTE_STEP);
  return idx < 0 ? 0 : idx > PALETTE_MAX ? PALETTE_MAX : idx;
}

function colorCss(h, fogAmt, pal) {
  if (fogAmt >= 0.998) return pal.fogCss;
  const i = paletteIndex(h);
  const fr = pal.fog[0];
  const fg = pal.fog[1];
  const fb = pal.fog[2];
  return `rgb(${shadeChannel(pal.r[i], fr, fogAmt)},${shadeChannel(pal.g[i], fg, fogAmt)},${shadeChannel(pal.b[i], fb, fogAmt)})`;
}

// Camera-centred geometry clipmap: base cell 1.5 units, doubling each ring. The inner
// three levels are finer than the old 5x6 grid, while the outer rings stay coarse so the
// mesh reaches past the horizon at a lower polygon count than a single uniform grid.
const M = 20;
const N = 2 * M + 1;
const LEVEL_COUNT = 10;
const BASE_STEP = 1.5;
const LEVEL_RATIO = 1.5;
const CENTER_AHEAD = 6;
const LEVELS = [];

for (let j = 0; j < LEVEL_COUNT; j += 1) {
  const step = BASE_STEP * LEVEL_RATIO ** j;
  const hole = j === 0 ? -1 : Math.floor(M / LEVEL_RATIO) - 1;
  const cells = [];
  for (let iz = -M; iz < M; iz += 1) {
    for (let ix = -M; ix < M; ix += 1) {
      const cxm = ix + 0.5;
      const czm = iz + 0.5;
      const shell = Math.max(Math.abs(cxm), Math.abs(czm));
      if (hole >= 0 && shell <= hole) continue;
      cells.push({ ix, iz, shell });
    }
  }
  cells.sort((a, b) => b.shell - a.shell);
  LEVELS.push({
    step,
    cells,
    heights: new Map(),
    heightsArr: new Float32Array(N * N),
    vx: new Float32Array(N * N),
    vy: new Float32Array(N * N),
    valid: new Uint8Array(N * N),
  });
}

function horizonYOf(camera, H) {
  const len = Math.hypot(camera.forward[0], camera.forward[2]) || 1;
  const p = camera.project(
    camera.pos[0] + (camera.forward[0] / len) * 6000,
    camera.pos[1],
    camera.pos[2] + (camera.forward[2] / len) * 6000,
  );
  return p ? p.y : H * 0.44;
}

export function createTerrainRenderer() {
  const palettes = new Map();
  const shoreCache = new Map();

  function paletteFor(sceneDef) {
    let pal = palettes.get(sceneDef);
    if (!pal) {
      pal = buildPalette(sceneDef);
      palettes.set(sceneDef, pal);
    }
    return pal;
  }

  function drawBackdrop(ctx, camera, sceneDef, pal) {
    const W = VIEW.w;
    const H = VIEW.h;
    const horizonY = horizonYOf(camera, H);
    const focal = camera.focal;
    const ridgeH = mixRgb(pal.fog, pal.ridge, 0.85);
    const ridge = rgb(ridgeH);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-camera.roll * 0.6);
    ctx.translate(-W / 2, -H / 2);

    const stepX = 14;
    const left = -320;
    const right = W + 320;
    ctx.beginPath();
    let first = true;
    for (let x = left; x <= right; x += stepX) {
      const phi = camera.yaw + Math.atan((x - W / 2) / focal);
      const west = Math.max(0, -Math.sin(phi));
      const swells =
        0.62 +
        0.24 * Math.sin(phi * 5.1 + 0.6) +
        0.14 * Math.sin(phi * 11.3 + 2.1) +
        0.07 * Math.sin(phi * 23.7 + 0.9);
      const eastRoll =
        0.35 +
        0.25 * Math.sin(phi * 7.3 + 1.7) +
        0.12 * Math.sin(phi * 17.1 + 0.2);
      const heightM = west > 0.02 ? 34 + west * 118 * clamp(swells, 0.2, 1.25) : 12 + clamp(eastRoll, 0, 1) * 16;
      const y = horizonY - (heightM * focal) / 1150;
      if (first) {
        ctx.moveTo(x, y);
        first = false;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.lineTo(right, horizonY + 190);
    ctx.lineTo(left, horizonY + 190);
    ctx.closePath();

    const topY = horizonY - 120;
    const grad = ctx.createLinearGradient(0, topY, 0, horizonY + 190);
    grad.addColorStop(0, ridge);
    grad.addColorStop(0.42, pal.fogCss);
    grad.addColorStop(0.68, rgb(pal.fog, 0.98));
    grad.addColorStop(1, rgb(pal.fog, 0));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  function drawSeaPlane(ctx, camera, sceneDef, time, pal) {
    const W = VIEW.w;
    const H = VIEW.h;
    const horizonY = horizonYOf(camera, H);
    const t = sceneDef.terrain;
    const bottom = H + 420;

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-camera.roll * 0.6);
    ctx.translate(-W / 2, -H / 2);

    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, bottom);
    seaGrad.addColorStop(0, rgb(sceneDef.fog));
    seaGrad.addColorStop(0.035, rgb(mixRgb(t.shallow, sceneDef.fog, 0.62)));
    seaGrad.addColorStop(0.15, rgb(mixRgb(t.shallow, t.deep, 0.45)));
    seaGrad.addColorStop(0.52, rgb(t.deep));
    seaGrad.addColorStop(1, rgb(mixRgb(t.deep, [4, 20, 44], 0.25)));
    ctx.fillStyle = seaGrad;
    ctx.fillRect(-420, horizonY - 2, W + 840, bottom - horizonY + 2);

    const spark = clamp(sceneDef.waterSparkle / 0.85, 0.25, 1.15);
    const sunScreenX = W * sceneDef.sunX - camera.yaw * 120;

    ctx.save();
    ctx.beginPath();
    ctx.rect(-420, horizonY - 2, W + 840, bottom - horizonY + 2);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';

    // Sun reflection column stretching down the water from the horizon.
    ctx.save();
    ctx.translate(sunScreenX, horizonY + 14);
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
    const seaSpan = Math.max(260, (H - horizonY) * 0.82);
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i += 1) {
      const along = (i * 0.149 + time * 0.012) % 1;
      const y = horizonY + 10 + along * along * seaSpan;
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

    for (let i = 0; i < 18; i += 1) {
      const along = (i * 0.173 + time * 0.006) % 1;
      const y = horizonY + 12 + along * along * seaSpan;
      const x = W * 0.09 + ((i * 197.3) % (W * 0.72)) + Math.sin(time * 0.6 + i) * 14;
      const w = 16 + (i % 5) * 12;
      ctx.strokeStyle = `rgba(255, 248, 224, ${(0.02 + 0.07 * (1 - along)).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.stroke();
    }
    ctx.restore();

    // Surf lines along shorelines where terrain crosses sea level.
    ctx.save();
    const startRow = Math.floor((camera.pos[2] + 28) / TERRAIN.zStep);
    for (let k = 0; k < 24; k += 1) {
      const z = (startRow + k) * TERRAIN.zStep;
      const row = startRow + k;
      let edge = shoreCache.get(row);
      if (edge === undefined) {
        edge = -1;
        for (let c = 60; c >= 0; c -= 1) {
          const x = TERRAIN.xMin + c * TERRAIN.xStep;
          if (terrainHeight(x, z) >= 0.25 && terrainHeight(x + TERRAIN.xStep, z) < 0.25) {
            edge = c;
            break;
          }
        }
        shoreCache.set(row, edge);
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
    ctx.restore();
  }

  function drawLevel(ctx, camera, sceneDef, time, level, pal) {
    const s = level.step;
    const W = VIEW.w;
    const H = VIEW.h;
    const fx = Math.sin(camera.yaw);
    const fz = Math.cos(camera.yaw);
    const centerX = camera.pos[0] + fx * CENTER_AHEAD;
    const centerZ = camera.pos[2] + fz * CENTER_AHEAD;
    const gx0 = Math.round(centerX / s);
    const gz0 = Math.round(centerZ / s);
    const heights = level.heightsArr;
    const vx = level.vx;
    const vy = level.vy;
    const valid = level.valid;
    const cache = level.heights;
    const fog = sceneDef.fog;
    const density = sceneDef.fogDensity;

    for (let iz = -M; iz <= M; iz += 1) {
      const wz = gz0 + iz;
      const worldZ = wz * s;
      const rowBase = (iz + M) * N;
      for (let ix = -M; ix <= M; ix += 1) {
        const wi = gx0 + ix;
        const k = rowBase + ix + M;
        const key = (wi + 100000) * 1000000 + (wz + 100000);
        let raw = cache.get(key);
        if (raw === undefined) {
          raw = terrainHeight(wi * s, worldZ);
          cache.set(key, raw);
        }
        heights[k] = raw;
        const p = camera.project(wi * s, raw > 0 ? raw : 0, worldZ);
        if (p) {
          vx[k] = p.x;
          vy[k] = p.y;
          valid[k] = 1;
        } else {
          valid[k] = 0;
        }
      }
    }

    const list = level.cells;
    for (let ci = 0; ci < list.length; ci += 1) {
      const cell = list[ci];
      const ix = cell.ix;
      const iz = cell.iz;
      const v0 = (iz + M) * N + (ix + M);
      const v1 = v0 + 1;
      const v3 = v0 + N;
      const v2 = v3 + 1;
      if (!(valid[v0] && valid[v1] && valid[v2] && valid[v3])) continue;

      const ax = vx[v0];
      const ay = vy[v0];
      const bx = vx[v1];
      const by = vy[v1];
      const dx = vx[v3];
      const dy = vy[v3];
      const ex = vx[v2];
      const ey = vy[v2];
      const minX = Math.min(ax, bx, ex, dx);
      const maxX = Math.max(ax, bx, ex, dx);
      if (maxX < -32 || minX > W + 32) continue;
      const minY = Math.min(ay, by, ey, dy);
      const maxY = Math.max(ay, by, ey, dy);
      if (maxY < -32 || minY > H + 32) continue;

      const ha = heights[v0];
      const hb = heights[v1];
      const hc = heights[v3];
      const hd = heights[v2];
      const maxH = Math.max(ha, hb, hc, hd);
      if (maxH < 0.55) continue;

      const xMid = (gx0 + ix + 0.5) * s;
      const zMid = (gz0 + iz + 0.5) * s;
      const dist = Math.hypot(xMid - camera.pos[0], zMid - camera.pos[2]);
      const baseFog = 1 - Math.exp(-dist * density);
      const farFade = smoothstep(590, 1040, dist);
      const fogAmt = baseFog > farFade ? baseFog : farFade;
      const clampedFog = fogAmt > 1 ? 1 : fogAmt;

      const gx = (ax + bx + ex + dx) * 0.25;
      const gy = (ay + by + ey + dy) * 0.25;
      ctx.beginPath();
      let ox = ax - gx;
      let oy = ay - gy;
      let ol = Math.hypot(ox, oy) || 1;
      ctx.moveTo(ax + (ox / ol) * 0.9, ay + (oy / ol) * 0.9);
      ox = bx - gx;
      oy = by - gy;
      ol = Math.hypot(ox, oy) || 1;
      ctx.lineTo(bx + (ox / ol) * 0.9, by + (oy / ol) * 0.9);
      ox = ex - gx;
      oy = ey - gy;
      ol = Math.hypot(ox, oy) || 1;
      ctx.lineTo(ex + (ox / ol) * 0.9, ey + (oy / ol) * 0.9);
      ox = dx - gx;
      oy = dy - gy;
      ol = Math.hypot(ox, oy) || 1;
      ctx.lineTo(dx + (ox / ol) * 0.9, dy + (oy / ol) * 0.9);
      ctx.closePath();

      if (clampedFog >= 0.998) {
        ctx.fillStyle = pal.fogCss;
        ctx.fill();
        continue;
      }

      // Fit an affine height plane over the quad on screen, then interpolate the
      // height-driven palette along that screen-space gradient. Both axes stay continuous.
      const hc0 = (ha + hb + hc + hd) * 0.25;
      const ax0 = ax - gx;
      const ay0 = ay - gy;
      const bx0 = bx - gx;
      const by0 = by - gy;
      const dx0 = dx - gx;
      const dy0 = dy - gy;
      const ex0 = ex - gx;
      const ey0 = ey - gy;
      const dah = ha - hc0;
      const dbh = hb - hc0;
      const dch = hc - hc0;
      const ddh = hd - hc0;
      let sxx = ax0 * ax0 + bx0 * bx0 + dx0 * dx0 + ex0 * ex0;
      let sxy = ax0 * ay0 + bx0 * by0 + dx0 * dy0 + ex0 * ey0;
      let syy = ay0 * ay0 + by0 * by0 + dy0 * dy0 + ey0 * ey0;
      const sxh = ax0 * dah + bx0 * dbh + dx0 * dch + ex0 * ddh;
      const syh = ay0 * dah + by0 * dbh + dy0 * dch + ey0 * ddh;
      const det = sxx * syy - sxy * sxy;
      let gradH = 0;
      let ux = 0;
      let uy = 0;
      let tMin = 0;
      let tMax = 0;
      if (Math.abs(det) > 1e-4) {
        const ga = (sxh * syy - syh * sxy) / det;
        const gb = (syh * sxx - sxh * sxy) / det;
        gradH = Math.hypot(ga, gb);
        if (gradH > 1e-5) {
          ux = ga / gradH;
          uy = gb / gradH;
          let p0 = ax0 * ux + ay0 * uy;
          let p1 = bx0 * ux + by0 * uy;
          let p2 = dx0 * ux + dy0 * uy;
          let p3 = ex0 * ux + ey0 * uy;
          tMin = Math.min(p0, p1, p2, p3);
          tMax = Math.max(p0, p1, p2, p3);
        }
      }

      if (gradH > 1e-5 && (tMax - tMin) * gradH > 0.08) {
        const hLo = hc0 + gradH * tMin;
        const hHi = hc0 + gradH * tMax;
        const il = paletteIndex(hLo);
        const ih = paletteIndex(hHi);
        const fr = fog[0];
        const fg = fog[1];
        const fb = fog[2];
        const rLo = shadeChannel(pal.r[il], fr, clampedFog);
        const gLo = shadeChannel(pal.g[il], fg, clampedFog);
        const bLo = shadeChannel(pal.b[il], fb, clampedFog);
        const rHi = shadeChannel(pal.r[ih], fr, clampedFog);
        const gHi = shadeChannel(pal.g[ih], fg, clampedFog);
        const bHi = shadeChannel(pal.b[ih], fb, clampedFog);
        const cd = Math.abs(rLo - rHi) + Math.abs(gLo - gHi) + Math.abs(bLo - bHi);
        if (cd > 2) {
          const grad = ctx.createLinearGradient(gx + ux * tMin, gy + uy * tMin, gx + ux * tMax, gy + uy * tMax);
          grad.addColorStop(0, `rgb(${rLo},${gLo},${bLo})`);
          grad.addColorStop(1, `rgb(${rHi},${gHi},${bHi})`);
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = `rgb(${Math.round((rLo + rHi) * 0.5)},${Math.round((gLo + gHi) * 0.5)},${Math.round((bLo + bHi) * 0.5)})`;
        }
      } else {
        ctx.fillStyle = colorCss(hc0, clampedFog, pal);
      }
      ctx.fill();
    }
  }

  function draw(ctx, camera, sceneDef, time) {
    const pal = paletteFor(sceneDef);
    drawSeaPlane(ctx, camera, sceneDef, time, pal);
    drawBackdrop(ctx, camera, sceneDef, pal);
    for (let j = LEVELS.length - 1; j >= 0; j -= 1) {
      drawLevel(ctx, camera, sceneDef, time, LEVELS[j], pal);
    }
  }

  return { draw, terrainHeight };
}
