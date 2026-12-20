// Attract-mode and screenshot autopilot: steers toward the next ring using the same keyboard
// control values a person gives, and optionally runs the afterburner on long aligned legs.

import { AIRCRAFT } from './config.js';
import { clamp } from './math.js';
import { nextRingOf } from './flight.js';

function angleWrap(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function autopilotControls(flight, options = {}) {
  const ring = nextRingOf(flight);
  if (!ring) return { roll: 0, pitch: 0, boost: false, brake: false };
  const a = flight.aircraft;
  const dx = ring.x - a.x;
  const dz = Math.max(12, ring.z - a.z);
  const desiredYaw = Math.atan2(dx, dz);
  const headingError = angleWrap(desiredYaw - a.yaw);
  const roll = clamp(headingError * 2.7 - a.roll * 0.18, -1, 1);

  const desiredPitch = clamp(Math.atan2(ring.y - a.y, Math.max(16, dz)) * 2.6 - a.pitch * 0.35, -AIRCRAFT.maxPitch, AIRCRAFT.maxPitch);
  const pitch = clamp(desiredPitch / AIRCRAFT.maxPitch, -1, 1);

  const aligned = Math.abs(headingError) < 0.24 && Math.abs(ring.y - a.y) < 12;
  const wantBoost = options.boost !== false && aligned && dz > 65 && a.boostEnergy > (options.minBoost ?? 0.28);
  return {
    roll,
    pitch,
    boost: wantBoost,
    brake: dz < 34 && Math.abs(headingError) > 0.5,
  };
}
