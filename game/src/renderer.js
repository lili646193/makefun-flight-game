// Frame composition and canvas sizing: sky, terrain, runway, rings, aircraft, effects,
// HUD and screen overlays in back-to-front painter order.

import { FIELD, SCENES } from './config.js';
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
    }
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    view = { scale, x: (width - FIELD.width * scale) / 2, y: (height - FIELD.height * scale) / 2 };
  }

  function draw(flight, sceneKey, time, best) {
    resize();
    const sceneDef = SCENES[sceneKey] || SCENES.dawn;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#040b13';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    const aircraft = flight.aircraft;
    const camera = createCamera(aircraft, aircraft.yaw, aircraft.roll);
    const titleMode = flight.mode === 'title';

    sky.draw(ctx, camera, sceneKey, sceneDef, time, FIELD.width, FIELD.height);
    terrain.draw(ctx, camera, sceneDef, time);
    if (aircraft.z > 1560) drawRunway(ctx, camera, sceneDef, time);
    drawRings(ctx, camera, flight.rings, titleMode ? -1 : flight.nextRing, sceneDef, time, false);
    drawRingBurst(ctx, camera, flight, sceneDef, time, titleMode);
    drawSpeedStreaks(ctx, aircraft, time);
    drawAirMotes(ctx, camera, sceneDef, time);
    drawAircraft(ctx, aircraft, time, 0, titleMode ? 150 : 52);

    if (titleMode) {
      drawCinematic(ctx, sceneDef, time, FIELD.width, FIELD.height, 0.55);
      drawTitle(ctx, flight, best, time);
      return;
    }

    drawCinematic(ctx, sceneDef, time, FIELD.width, FIELD.height, 0.9);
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
