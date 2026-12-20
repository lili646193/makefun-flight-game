// Boot and loop for Ridgewing: Golden Circuit. Handles title attract flight, play, pause,
// results, keyboard/mouse input, synthesised audio, fixed-step simulation and staged shots.

import { STEP } from './config.js';
import { createFlight, resetFlight, stepFlight } from './flight.js';
import { autopilotControls } from './autopilot.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART } from './input.js';
import { createRenderer } from './renderer.js';
import { createAudioEngine } from './audio.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'ridgewing.golden-circuit.best';
const MAX_FRAME = 0.08;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261220;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudioEngine();
const flight = createFlight(seed);

let best = readBest();
let sceneKey = 'day';
let clock = 0;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private windows keep the best score for this visit only.
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function sceneForFlight(f) {
  if (f.mode === 'title') return 'dawn';
  return f.aircraft.z > 2225 ? 'dusk' : 'day';
}

function beginFlight() {
  resetFlight(flight, 'play');
  announce('Flight started. Thread the glowing rings and land on the coast strip.');
  audio.click();
}

function handleActions(actions) {
  if (actions === 0) return;
  audio.start();
  if (actions & ACTION_RESTART) {
    beginFlight();
    return;
  }
  if (actions & ACTION_PAUSE) {
    if (flight.mode === 'play') {
      flight.mode = 'paused';
      announce('Paused.');
      audio.click();
      return;
    }
    if (flight.mode === 'paused') {
      flight.mode = 'play';
      announce('Playing.');
      audio.click();
      return;
    }
  }
  if (actions & ACTION_CONFIRM) {
    if (flight.mode === 'title' || flight.mode === 'over') beginFlight();
    else if (flight.mode === 'paused') {
      flight.mode = 'play';
      announce('Playing.');
      audio.click();
    }
  }
}

function updateStep(controls) {
  const beforeMode = flight.mode;
  const beforePassed = flight.ringsPassed;
  const beforeNext = flight.nextRing;
  stepFlight(flight, controls, STEP);

  if (flight.ringsPassed > beforePassed) audio.ringChime(flight.combo);
  else if (flight.nextRing > beforeNext && flight.mode !== 'title') audio.warning();

  if (beforeMode !== 'over' && flight.mode === 'over') {
    if (flight.outcome === 'finish') audio.touchdown();
    else if (flight.outcome === 'crash') audio.crash();
    else audio.warning();
    if (flight.score > best) {
      best = flight.score;
      saveBest(best);
    }
    if (flight.outcome === 'finish') announce(`Circuit complete. Score ${flight.score}.`);
    else if (flight.outcome === 'crash') announce(`Terrain impact. Score ${flight.score}.`);
    else announce(`Out of time. Score ${flight.score}.`);
  }
}

function runShots() {
  const staged = stageShot(shot, flight);
  flight.ringFlash = 0;
  sceneKey = staged.scene;
  let painted = 0;
  function paint() {
    renderer.draw(flight, sceneKey, staged.time, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  resetFlight(flight, 'title');
  sceneKey = 'dawn';
  announce('Ridgewing: Golden Circuit. Press Space or click to start.');
  window.addEventListener('pointerdown', () => audio.start());
  window.addEventListener('keydown', () => audio.start());
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += dt;

    handleActions(input.takeActions());
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      accumulator -= STEP;
      guard += 1;
      if (flight.mode === 'title') {
        const controls = autopilotControls(flight, { boost: true, minBoost: 0.2 });
        updateStep(controls);
      } else if (flight.mode === 'play') {
        updateStep(input.controls());
      }
    }
    if (flight.mode === 'play') sceneKey = sceneForFlight(flight);
    else if (flight.mode === 'over') sceneKey = flight.outcome === 'finish' ? 'dusk' : sceneForFlight(flight);
    else if (flight.mode === 'title') sceneKey = 'dawn';

    audio.update(flight.aircraft, flight.mode === 'play');
    renderer.draw(flight, sceneKey, clock, best);
  }
  requestAnimationFrame(frame);
}

if (shot) runShots();
else runGame();
