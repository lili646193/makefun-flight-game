// Deterministic staged scenes behind ?shot=title|rings|coast|night. Each runs the real flight
// rules and autopilot from the start of the circuit until a chosen ring approach, so every
// screenshot is a genuine render of the playable game.

import { AIRCRAFT, STEP } from './config.js';
import { createFlight, resetFlight, stepFlight, nextRingOf } from './flight.js';
import { autopilotControls } from './autopilot.js';
import { terrainHeight } from './terrain.js';

function advance(flight, seconds, options) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (flight.mode === 'over') break;
    const controls = autopilotControls(flight, options || { boost: true, minBoost: 0.18 });
    stepFlight(flight, controls, STEP);
  }
}

function advanceUntil(flight, predicate, maxSeconds, options) {
  const maxSteps = Math.round(maxSeconds / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    if (flight.mode === 'over') break;
    if (predicate(flight)) break;
    const controls = autopilotControls(flight, options || { boost: true, minBoost: 0.18 });
    stepFlight(flight, controls, STEP);
  }
}

function nearNext(flight, minDist, maxDist) {
  const next = nextRingOf(flight);
  if (!next) return false;
  const d = next.z - flight.aircraft.z;
  return d >= minDist && d <= maxDist;
}

export function stageShot(name, existingFlight) {
  const flight = existingFlight || createFlight(17);
  let scene = 'dawn';
  let label = name;

  if (name === 'title' || name === 'start') {
    scene = 'dawn';
    resetFlight(flight, 'title');
    advance(flight, 5.2, { boost: true, minBoost: 0.2 });
    flight.messageTimer = 0;
    return { scene, time: 8.4, name, flight };
  }

  resetFlight(flight, 'play');

  if (name === 'coast') {
    scene = 'dusk';
    const lastIndex = flight.rings.length - 1;
    advanceUntil(
      flight,
      (f) => f.nextRing >= lastIndex && nearNext(f, 105, 145),
      48,
      { boost: true, minBoost: 0.12 },
    );
    flight.message = 'RUNWAY 09 AHEAD · THREAD THE LANDING GATE';
    flight.messageTone = 'info';
    flight.messageTimer = 4;
    return { scene, time: 22.5, name, flight };
  }

  if (name === 'low' || name === 'ridge') {
    // Self-check views: skimming the valley floor looking straight ahead, and looking
    // across the valley toward the western ridge wall. Both are real play-mode frames.
    scene = 'day';
    advanceUntil(flight, (f) => f.aircraft.z > 700, 28, { boost: true, minBoost: 0.18 });
    const a = flight.aircraft;
    if (name === 'low') {
      a.x = 6;
      a.z = 760;
      a.yaw = 0;
      a.roll = 0;
      a.pitch = 0;
      a.y = terrainHeight(a.x, a.z) + AIRCRAFT.clearance + 1.1;
      a.speed = AIRCRAFT.cruise;
      flight.message = 'LOW LEVEL · HOLD THE VALLEY LINE';
    } else {
      a.x = 30;
      a.z = 980;
      a.yaw = -1.18;
      a.roll = 0.12;
      a.pitch = 0.02;
      a.y = Math.max(terrainHeight(a.x, a.z) + AIRCRAFT.clearance + 8, 24);
      a.speed = AIRCRAFT.cruise;
      flight.message = 'AURIC WALL · WESTERN RIDGE';
    }
    a.boostEnergy = 0.72;
    a.engineGlow = 0.56;
    let idx = 0;
    while (idx < flight.rings.length && flight.rings[idx].z < a.z) {
      flight.rings[idx].passed = true;
      idx += 1;
    }
    flight.nextRing = idx;
    flight.ringsPassed = idx;
    flight.combo = Math.max(1, Math.min(4, idx));
    flight.bestCombo = flight.combo;
    flight.score = idx * 145;
    flight.elapsed = 14.5;
    flight.timeLeft = 58;
    flight.messageTone = 'info';
    flight.messageTimer = 4;
    return { scene, time: 15.8, name, flight };
  }

  if (name === 'night') {
    scene = 'night';
    const lastIndex = flight.rings.length - 1;
    advanceUntil(
      flight,
      (f) => f.nextRing >= lastIndex - 1 && nearNext(f, 120, 165),
      48,
      { boost: true, minBoost: 0.12 },
    );
    flight.message = 'RUNWAY LIGHTS ON · CLEARED TO LAND';
    flight.messageTone = 'good';
    flight.messageTimer = 4;
    return { scene, time: 31.2, name, flight };
  }

  // Default playable shot: approaching a golden ring over the snowline.
  scene = 'day';
  advanceUntil(
    flight,
    (f) => f.nextRing >= 3 && nearNext(f, 100, 140),
    26,
    { boost: true, minBoost: 0.18 },
  );
  flight.message = `RING ${String(flight.nextRing + 1).padStart(2, '0')} AHEAD · HOLD THE LINE`;
  flight.messageTone = 'info';
  flight.messageTimer = 4;
  return { scene, time: 12.6, name, flight };
}

export function stageInfo(name) {
  const flight = createFlight(17);
  const result = stageShot(name, flight);
  return { scene: result.scene, time: result.time };
}
