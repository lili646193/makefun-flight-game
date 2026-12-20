// Frame composition and canvas sizing: sky, terrain, runway, rings, aircraft, effects,
// HUD and screen overlays in back-to-front painter order. Every draw call works in the
// fixed 1280x720 VIEW space; non-16:9 canvases get clean #040b13 letterbox bars.

import { FIELD, SCENES, VIEW } from './config.js';
import { createCamera } from './math.js';
import { createSkyRenderer } from './sky.js';
import { createTerrainRenderer } from './terrain.js';
import { drawRunway } from './runway.js';
import { drawRings } from './rings.js';
import { drawAircraft } from './aircraft.js';
import { drawSpeedStreaks } from './effects.js';
import { drawAirMotes, drawRingBurst, drawCinematic } from './atmosphere.js';
import { drawHud, drawReticle } from './hud.js';
import { drawTitle } from './title.js';
import { drawPause, drawEnd } from './endpanel.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const sceneCanvas = document.createElement('canvas');
  const sceneCtx = sceneCanvas.getContext('2d', { alpha: false });
  const SCENE_RES = 0.46;
  const cineCache = new Map();
  let sceneW = 589;
  let sceneH = 331;

  function drawCine(ctx, sceneKey, sceneDef, W, H, strength) {
    const key = `${sceneKey}:${W}x${H}:${strength}:${VIEW.scale.toFixed(4)}`;
    let layer = cineCache.get(key);
    if (!layer) {
      layer = document.createElement('canvas');
      layer.width = Math.max(160, Math.round(W * VIEW.scale * 0.5));
      layer.height = Math.max(90, Math.round(H * VIEW.scale * 0.5));
      const c = layer.getContext('2d');
      c.setTransform(layer.width / W, 0, 0, layer.height / H, 0, 0);
      drawCinematic(c, sceneDef, 0, W, H, strength);
      cineCache.set(key, layer);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(layer, VIEW.x, VIEW.y, W * VIEW.scale, H * VIEW.scale);
    ctx.setTransform(VIEW.scale, 0, 0, VIEW.scale, VIEW.x, VIEW.y);
  }

  const sky = createSkyRenderer();
  const terrain = createTerrainRenderer();

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(320, Math.round(window.innerWidth * ratio));
    const height = Math.max(240, Math.round(window.innerHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      cineCache.clear();
    }

    // Contain a fixed 16:9 logical viewport inside the canvas; the bars outside stay #040b13.
    VIEW.pw = width;
    VIEW.ph = height;
    VIEW.w = FIELD.width;
    VIEW.h = FIELD.height;
    VIEW.cx = FIELD.width * 0.5;
    VIEW.cy = FIELD.height * 0.5;
    VIEW.scale = Math.min(width / FIELD.width, height / FIELD.height);
    VIEW.x = (width - FIELD.width * VIEW.scale) * 0.5;
    VIEW.y = (height - FIELD.height * VIEW.scale) * 0.5;

    // Offscreen scene layer is sized from VIEW, never from the canvas directly.
    sceneW = Math.max(2, Math.round(VIEW.w * VIEW.scale * SCENE_RES));
    sceneH = Math.max(2, Math.round(VIEW.h * VIEW.scale * SCENE_RES));
    if (sceneCanvas.width !== sceneW || sceneCanvas.height !== sceneH) {
      sceneCanvas.width = sceneW;
      sceneCanvas.height = sceneH;
    }
  }

  function draw(flight, sceneKey, time, best) {
    resize();
    const sceneDef = SCENES[sceneKey] || SCENES.dawn;
    const aircraft = flight.aircraft;
    const camera = createCamera(aircraft, aircraft.yaw, aircraft.roll);
    const titleMode = flight.mode === 'title';

    // Fill the whole canvas with the letterbox colour, then clip all drawing to the 16:9 view.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#040b13';
    ctx.fillRect(0, 0, VIEW.pw, VIEW.ph);
    ctx.setTransform(VIEW.scale, 0, 0, VIEW.scale, VIEW.x, VIEW.y);
    // Letterboxed viewports get an explicit clip; the 16:9 path stays bit-identical to before.
    const bars = Math.abs(VIEW.x) > 0.01 || Math.abs(VIEW.y) > 0.01;
    if (bars) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW.w, VIEW.h);
      ctx.clip();
    }

    // Distant world (sky, terrain, sea, runway) is rendered into a slightly smaller
    // offscreen layer and upscaled; the foreground aircraft, rings and HUD stay pixel-crisp.
    const sScale = VIEW.scale * SCENE_RES;
    sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
    sceneCtx.fillStyle = '#040b13';
    sceneCtx.fillRect(0, 0, sceneW, sceneH);
    sceneCtx.setTransform(sScale, 0, 0, sScale, 0, 0);
    sky.draw(sceneCtx, camera, sceneKey, sceneDef, time, VIEW.w, VIEW.h);
    terrain.draw(sceneCtx, camera, sceneDef, time);
    if (aircraft.z > 1560) drawRunway(sceneCtx, camera, sceneDef, time);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(sceneCanvas, 0, 0, VIEW.w, VIEW.h);
    ctx.setTransform(VIEW.scale, 0, 0, VIEW.scale, VIEW.x, VIEW.y);
    drawRings(ctx, camera, flight.rings, titleMode ? -1 : flight.nextRing, sceneDef, time, false);
    drawRingBurst(ctx, camera, flight, sceneDef, time, titleMode);
    drawSpeedStreaks(ctx, aircraft, time);
    drawAirMotes(ctx, camera, sceneDef, time);
    drawAircraft(ctx, aircraft, time, 0, titleMode ? 150 : 52);

    if (titleMode) {
      drawCine(ctx, sceneKey, sceneDef, VIEW.w, VIEW.h, 0.55);
      drawTitle(ctx, flight, best, time);
      if (bars) ctx.restore();
      return;
    }

    drawCinematic(ctx, sceneDef, time, VIEW.w, VIEW.h, 0.9);
    drawReticle(ctx);
    if (flight.mode === 'paused') {
      drawHud(ctx, flight, sceneDef, time);
      drawPause(ctx);
    } else if (flight.mode === 'over') {
      drawEnd(ctx, flight, best);
    } else {
      drawHud(ctx, flight, sceneDef, time);
    }
    if (bars) ctx.restore();
  }

  return { draw };
}
