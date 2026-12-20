// Game rules for Ridgewing: Golden Circuit. Keeps score, combo, ring passes, crash and timer,
// and advances the aircraft through the ring course to the coast runway.

import { AIRCRAFT, COURSE, TIMER } from './config.js';
import { clamp, smoothstep } from './math.js';
import { createAircraft, resetAircraft, stepAircraft } from './aircraft.js';
import { createCourse } from './rings.js';
import { terrainHeight } from './terrain.js';

export function createFlight(seed) {
  const flight = {
    seed,
    aircraft: createAircraft(),
    rings: createCourse(seed),
    nextRing: 0,
    mode: 'title',
    outcome: null,
    score: 0,
    ringsPassed: 0,
    combo: 1,
    bestCombo: 1,
    timeLeft: TIMER.start,
    elapsed: 0,
    finishTime: 0,
    message: '',
    messageTimer: 0,
    messageTone: 'info',
    ringFlash: 0,
    shake: 0,
    stats: { ringSplits: [] },
  };
  resetFlight(flight, 'title');
  return flight;
}

export function resetFlight(flight, mode = 'play') {
  flight.mode = mode;
  flight.outcome = null;
  flight.score = 0;
  flight.ringsPassed = 0;
  flight.combo = 1;
  flight.bestCombo = 1;
  flight.timeLeft = TIMER.start;
  flight.elapsed = 0;
  flight.finishTime = 0;
  flight.message = '';
  flight.messageTimer = 0;
  flight.ringFlash = 0;
  flight.shake = 0;
  flight.nextRing = 0;
  flight.stats.ringSplits.length = 0;
  for (const ring of flight.rings) {
    ring.passed = false;
    ring.missed = false;
    ring.flash = 0;
  }
  const startZ = mode === 'title' ? COURSE.startZ - 190 : COURSE.startZ - 130;
  resetAircraft(flight.aircraft, COURSE.runwayX, 29, startZ);
  flight.aircraft.boostEnergy = 0.78;
}

function say(flight, text, tone = 'info', seconds = 2.6) {
  flight.message = text;
  flight.messageTone = tone;
  flight.messageTimer = seconds;
}

export function nextRingOf(flight) {
  return flight.nextRing < flight.rings.length ? flight.rings[flight.nextRing] : null;
}

export function stepFlight(flight, controls, dt) {
  const attract = flight.mode === 'title';
  if (flight.mode === 'over' || flight.mode === 'paused') return;

  const aircraft = flight.aircraft;
  const prevX = aircraft.x;
  const prevY = aircraft.y;
  const prevZ = aircraft.z;

  stepAircraft(aircraft, controls, dt);
  flight.elapsed += dt;
  if (!attract) flight.timeLeft -= dt;

  // Terrain and sea contact.
  const ground = terrainHeight(aircraft.x, aircraft.z) + AIRCRAFT.clearance;
  if (aircraft.y < ground) {
    if (attract) {
      aircraft.y = ground + 1.5;
      aircraft.pitch = Math.max(aircraft.pitch, 0.12);
      aircraft.roll *= 0.85;
    } else {
      flight.outcome = 'crash';
      flight.mode = 'over';
      flight.finishTime = flight.elapsed;
      flight.shake = 1;
      say(flight, 'TERRAIN IMPACT · ridge line too close', 'danger', 5);
      return;
    }
  }

  if (aircraft.y > AIRCRAFT.ceiling) {
    aircraft.y = AIRCRAFT.ceiling;
  }

  // Ring crossings at the exact Z plane.
  while (flight.nextRing < flight.rings.length) {
    const ring = flight.rings[flight.nextRing];
    if (!(prevZ < ring.z && aircraft.z >= ring.z)) break;
    const t = (ring.z - prevZ) / Math.max(0.0001, aircraft.z - prevZ);
    const px = prevX + (aircraft.x - prevX) * t;
    const py = prevY + (aircraft.y - prevY) * t;
    const dist = Math.hypot(px - ring.x, py - ring.y);
    if (dist <= ring.radius + 1.15) {
      ring.passed = true;
      ring.flash = 1;
      flight.ringsPassed += 1;
      flight.combo = Math.min(6, flight.combo + 1);
      flight.bestCombo = Math.max(flight.bestCombo, flight.combo);
      const gain = Math.round(100 + flight.combo * 25 + clamp((1 - dist / ring.radius) * 40, 0, 40));
      flight.score += gain;
      flight.ringFlash = 1;
      flight.stats.ringSplits.push({
        ring: ring.index + 1,
        gain,
        time: Math.round(flight.elapsed * 10) / 10,
      });
      if (!attract) flight.timeLeft = Math.min(TIMER.start + 20, flight.timeLeft + TIMER.ringBonus);
      if (ring.final) {
        if (!attract) {
          flight.score += TIMER.finishBonus + Math.max(0, Math.round(flight.timeLeft * 10));
          flight.outcome = 'finish';
          flight.mode = 'over';
          flight.finishTime = flight.elapsed;
          say(flight, 'TOUCHDOWN · Golden Circuit complete', 'good', 6);
          return;
        }
        flight.nextRing = flight.rings.length;
        break;
      }
      say(
        flight,
        ring.final ? 'LANDING GATE CLEARED' : `RING ${String(ring.index + 1).padStart(2, '0')} CLEARED · +${gain}`,
        'good',
        2.1,
      );
    } else if (!attract) {
      ring.missed = true;
      flight.combo = 1;
      say(flight, `RING ${String(ring.index + 1).padStart(2, '0')} MISSED · combo reset`, 'warning', 2.0);
    }
    flight.nextRing += 1;
  }

  if (attract && flight.nextRing >= flight.rings.length) {
    resetFlight(flight, 'title');
    return;
  }

  // A tiny lateral soft boundary keeps the player in the painted coast area.
  if (Math.abs(aircraft.x) > 168) {
    aircraft.x = clamp(aircraft.x, -168, 168);
    aircraft.yaw *= 0.6;
  }

  if (!attract && flight.timeLeft <= 0) {
    flight.timeLeft = 0;
    flight.outcome = 'timeout';
    flight.mode = 'over';
    flight.finishTime = flight.elapsed;
    say(flight, 'RACE CLOCK EXPIRED', 'warning', 5);
  }

  flight.messageTimer = Math.max(0, flight.messageTimer - dt);
  flight.ringFlash = Math.max(0, flight.ringFlash - dt * 2.8);
  flight.shake = Math.max(0, flight.shake - dt * 2.4);
  for (const ring of flight.rings) {
    if (ring.flash > 0) ring.flash = Math.max(0, ring.flash - dt * 2.5);
  }
}

export function accuracyFromFlight(flight) {
  return flight.ringsPassed / Math.max(1, flight.nextRing);
}
