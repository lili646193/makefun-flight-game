// Frame composition and canvas sizing: sky, terrain, runway, rings, aircraft, effects,
// HUD and screen overlays in back-to-front painter order.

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

  function drawCine(ctx, sceneKey, sceneDef, W, H, strength) {
    const key = `${sceneKey}:${W.toFixed(1)}x${H.toFixed(1)}:${strength}`;
    let layer = cineCache.get(key);
    if (!layer) {
      layer = document.createElement('canvas');
      layer.width = Math.max(160, Math.round(canvas.width * 0.5));
      layer.height = Math.max(90, Math.round(canvas.height * 0.5));
      const c = layer.getContext('2d');
      c.setTransform(layer.width / W, 0, 0, layer.height / H, 0, 0);
      drawCinematic(c, sceneDef, 0, W, H, strength);
      cineCache.set(key, layer);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(layer, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(VIEW.scale, 0, 0, VIEW.scale, 0, 0);
  }
  const sky = createSkyRenderer();
  const terrain = createTerrainRenderer();
  let view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(320, Math.round(window.innerWidth * ratio));
    const height = Math.max(240, Math.round(window.innerHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      cineCache.clear();
    }
    const sceneW = Math.max(320, Math.round(width * SCENE_RES));
    const sceneH = Math.max(180, Math.round(height * SCENE_RES));
    if (sceneCanvas.width !== sceneW || sceneCanvas.height !== sceneH) {
      sceneCanvas.width = sceneW;
      sceneCanvas.height = sceneH;
    }
    // Cover the whole viewport: keep the short side at the 1280x720 design size and
    // let the other logical axis grow with the real aspect ratio, so no bars appear.
    const scale = Math.max(width / FIELD.width, height / FIELD.height);
    view = { scale, x: 0, y: 0 };
    VIEW.scale = scale;
    VIEW.w = width / scale;
    VIEW.h = height / scale;
    VIEW.cx = VIEW.w / 2;
    VIEW.cy = VIEW.h / 2;
  }

  function draw(flight, sceneKey, time, best) {
    resize();
    const sceneDef = SCENES[sceneKey] || SCENES.dawn;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#040b13';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    const aircraft = flight.aircraft;
    const camera = createCamera(aircraft, aircraft.yaw, aircraft.roll, { w: VIEW.w, h: VIEW.h });
    const titleMode = flight.mode === 'title';

    // Distant world (sky, terrain, sea, runway) is rendered into a slightly smaller
    // offscreen layer and upscaled; the foreground aircraft, rings and HUD stay pixel-crisp.
    const sScale = VIEW.scale * SCENE_RES;
    sceneCtx.setTransform(1, 0, 0, 1, 0, 0);
    sceneCtx.fillStyle = '#040b13';
    sceneCtx.fillRect(0, 0, sceneCanvas.width, sceneCanvas.height);
    sceneCtx.setTransform(sScale, 0, 0, sScale, 0, 0);
    sky.draw(sceneCtx, camera, sceneKey, sceneDef, time, VIEW.w, VIEW.h);
    terrain.draw(sceneCtx, camera, sceneDef, time);
    if (aircraft.z > 1560) drawRunway(sceneCtx, camera, sceneDef, time);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(sceneCanvas, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(VIEW.scale, 0, 0, VIEW.scale, 0, 0);
    drawRings(ctx, camera, flight.rings, titleMode ? -1 : flight.nextRing, sceneDef, time, false);
    drawRingBurst(ctx, camera, flight, sceneDef, time, titleMode);
    drawSpeedStreaks(ctx, aircraft, time);
    drawAirMotes(ctx, camera, sceneDef, time);
    drawAircraft(ctx, aircraft, time, 0, titleMode ? 150 : 52);

    if (titleMode) {
      drawCine(ctx, sceneKey, sceneDef, VIEW.w, VIEW.h, 0.55);
      drawTitle(ctx, flight, best, time);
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
  }

  return { draw };
}
