// Flight model and the chase-view aircraft renderer for the Ridgewing solar seaplane.
// Controls are bank, pitch, afterburner and airbrake; the renderer draws the lit aircraft,
// canopy, twin nozzles, wingtip lights and navigation strobes in screen space.

import { AIRCRAFT, VIEW } from './config.js';
import { clamp, lerp, rgba } from './math.js';

export function resetAircraft(state, x = 6, y = 30, z = 170) {
  state.x = x;
  state.y = y;
  state.z = z;
  state.yaw = 0;
  state.roll = 0;
  state.pitch = 0;
  state.speed = AIRCRAFT.cruise;
  state.boostEnergy = 0.72;
  state.engineGlow = 0.45;
  state.stall = 0;
}

export function createAircraft() {
  const state = {
    x: 6,
    y: 30,
    z: 170,
    yaw: 0,
    roll: 0,
    pitch: 0,
    speed: AIRCRAFT.cruise,
    boostEnergy: 0.72,
    engineGlow: 0.45,
    stall: 0,
  };
  resetAircraft(state);
  return state;
}

export function stepAircraft(state, controls, dt) {
  const rollCmd = clamp(controls.roll || 0, -1, 1);
  const pitchCmd = clamp(controls.pitch || 0, -1, 1);
  const boost = !!controls.boost && state.boostEnergy > 0.01;
  const brake = !!controls.brake && !boost;

  const rollTarget = rollCmd * AIRCRAFT.maxRoll;
  state.roll += clamp(rollTarget - state.roll, -AIRCRAFT.rollRate * dt, AIRCRAFT.rollRate * dt);

  const pitchTarget = pitchCmd * AIRCRAFT.maxPitch;
  state.pitch += clamp(pitchTarget - state.pitch, -AIRCRAFT.pitchRate * dt, AIRCRAFT.pitchRate * dt);

  state.yaw += state.roll * AIRCRAFT.yawRate * dt;
  state.yaw = clamp(state.yaw, -1.35, 1.35);

  let targetSpeed = AIRCRAFT.cruise + (boost ? AIRCRAFT.boostSpeed - AIRCRAFT.cruise : 0);
  if (brake) targetSpeed = AIRCRAFT.brakeSpeed;
  if (state.pitch < -0.05) targetSpeed += (-state.pitch) * 26;
  state.speed = lerp(state.speed, targetSpeed, clamp(dt * 1.45, 0, 1));

  if (boost) state.boostEnergy = Math.max(0, state.boostEnergy - AIRCRAFT.boostDrain * dt);
  else state.boostEnergy = Math.min(1, state.boostEnergy + AIRCRAFT.boostRefill * dt);

  state.engineGlow = lerp(state.engineGlow, boost ? 1 : brake ? 0.24 : 0.62, clamp(dt * 4, 0, 1));

  const forwardX = Math.sin(state.yaw);
  const forwardZ = Math.cos(state.yaw);
  state.x += forwardX * state.speed * dt;
  state.z += forwardZ * state.speed * dt;
  state.y += Math.sin(state.pitch) * state.speed * dt * 0.68;

  if (state.y > AIRCRAFT.ceiling) {
    state.y = AIRCRAFT.ceiling;
    state.stall = Math.min(1, state.stall + dt * 3);
    state.pitch = Math.min(state.pitch, 0.05);
  } else {
    state.stall = Math.max(0, state.stall - dt * 2);
  }
}

function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.35, rgba(color, alpha * 0.45));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function path(ctx, points, fillStyle, strokeStyle, lineWidth = 1.2) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawAircraft(ctx, state, time, offsetX = 0, offsetY = 0) {
  const cx = VIEW.cx + offsetX + state.roll * 62;
  const cy = VIEW.cy + 24 + offsetY + Math.sin(time * 2.1) * 2.2 - state.pitch * 42;
  const bank = state.roll * 0.94;
  const pulse = 0.55 + 0.45 * Math.sin(time * 6.5);
  const strobe = Math.sin(time * 5.6) > 0.86 ? 1 : 0;
  const boost = clamp((state.speed - AIRCRAFT.cruise) / (AIRCRAFT.boostSpeed - AIRCRAFT.cruise), 0, 1);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank);
  ctx.scale(0.84 + boost * 0.025, 0.84 + boost * 0.025);
  ctx.lineJoin = 'round';

  // Wingtip vapour trails while pulling or boosting.
  if (boost > 0.08 || Math.abs(state.roll) > 0.3) {
    const alpha = clamp(0.18 + boost * 0.32, 0, 0.55);
    for (const side of [-1, 1]) {
      const tx = side * 153;
      const ty = 15;
      const g = ctx.createLinearGradient(tx, ty, tx + side * 24, ty + 95);
      g.addColorStop(0, rgba([230, 248, 255], alpha));
      g.addColorStop(1, rgba([230, 248, 255], 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + side * 18, ty + 30, tx + side * 26, ty + 95);
      ctx.stroke();
    }
  }

  // Main wings.
  for (const side of [-1, 1]) {
    const wing = [
      [side * 12, -2],
      [side * 150, 4],
      [side * 158, 16],
      [side * 128, 24],
      [side * 12, 27],
    ];
    const grad = ctx.createLinearGradient(0, -4, 0, 30);
    grad.addColorStop(0, '#f4f1e4');
    grad.addColorStop(0.45, '#d7dde0');
    grad.addColorStop(1, '#8c99a8');
    path(ctx, wing, grad, 'rgba(12,24,36,0.88)', 2.2);
    path(
      ctx,
      [
        [side * 108, 1.6],
        [side * 126, 2.6],
        [side * 129, 23],
        [side * 109, 23.5],
      ],
      side < 0 ? 'rgba(38,160,170,0.9)' : 'rgba(38,160,170,0.9)',
      null,
    );
    path(
      ctx,
      [
        [side * 56, 2],
        [side * 147, 5.6],
        [side * 149, 8.4],
        [side * 56, 6.5],
      ],
      'rgba(255,255,255,0.38)',
      null,
    );
    // Wing tip navigation light and landing lamp.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const navColor = side < 0 ? [255, 84, 72] : [92, 255, 152];
    glow(ctx, side * 153, 16, 34, navColor, 0.85);
    glow(ctx, side * 153, 16, 10, [255, 255, 255], 0.9);
    ctx.restore();
  }

  // Fuselage shell.
  const fuselage = [
    [-3, -80],
    [-12, -60],
    [-17, -22],
    [-15, 12],
    [-11, 42],
    [-5, 53],
    [5, 53],
    [11, 42],
    [15, 12],
    [17, -22],
    [12, -60],
    [3, -80],
  ];
  const bodyGrad = ctx.createLinearGradient(-18, 0, 20, 0);
  bodyGrad.addColorStop(0, '#f8f4e6');
  bodyGrad.addColorStop(0.35, '#e9e7da');
  bodyGrad.addColorStop(0.72, '#b8c4cc');
  bodyGrad.addColorStop(1, '#667688');
  path(ctx, fuselage, bodyGrad, 'rgba(12,24,36,0.88)', 2.2);
  path(
    ctx,
    [
      [-15, -6],
      [-14, 14],
      [14, 14],
      [15, -6],
    ],
    'rgba(30,150,166,0.86)',
    null,
  );
  path(ctx, [[0, -78], [2, -46], [3, 42], [0, 52]], 'rgba(255,255,255,0.22)', null);
  ctx.strokeStyle = 'rgba(50,66,80,0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-11, -24);
  ctx.lineTo(11, -24);
  ctx.moveTo(-12, 20);
  ctx.lineTo(12, 20);
  ctx.moveTo(-8, 36);
  ctx.lineTo(8, 36);
  ctx.stroke();

  // Cockpit canopy with lit instrument glow.
  const canopyGrad = ctx.createLinearGradient(0, -60, 0, -22);
  canopyGrad.addColorStop(0, '#b6f2ff');
  canopyGrad.addColorStop(0.28, '#25627d');
  canopyGrad.addColorStop(1, '#071826');
  path(
    ctx,
    [
      [-8, -61],
      [-12, -50],
      [-11, -32],
      [-5, -23],
      [6, -23],
      [12, -32],
      [12, -50],
      [7, -61],
    ],
    canopyGrad,
    'rgba(132,226,250,0.92)',
    1.9,
  );
  path(
    ctx,
    [
      [-6, -57],
      [1, -58],
      [3, -45],
      [-4, -45],
    ],
    'rgba(220,250,255,0.68)',
    null,
  );
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,190,92,0.85)';
  ctx.fillRect(-5, -36, 4, 2.6);
  ctx.fillStyle = 'rgba(110,236,255,0.9)';
  ctx.fillRect(0, -36, 6, 2.2);
  ctx.fillRect(1, -31, 4, 1.8);
  glow(ctx, 0, -34, 16, [110, 230, 255], 0.35);
  ctx.restore();

  // Twin engine pods under the wings.
  for (const side of [-1, 1]) {
    const ex = side * 42;
    const podGrad = ctx.createLinearGradient(ex - 12, 0, ex + 12, 0);
    podGrad.addColorStop(0, '#f2eddd');
    podGrad.addColorStop(0.55, '#aebbc4');
    podGrad.addColorStop(1, '#536273');
    path(
      ctx,
      [
        [ex - 10, 4],
        [ex - 12, 30],
        [ex - 8, 42],
        [ex + 8, 42],
        [ex + 12, 30],
        [ex + 10, 4],
      ],
      podGrad,
      'rgba(12,24,36,0.88)',
      1.9,
    );
    const nozzleY = 43;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const hot = boost > 0.3 ? [255, 170, 86] : [255, 210, 150];
    glow(ctx, ex, nozzleY + 2, 15 + boost * 7, hot, 0.65 + state.engineGlow * 0.35);
    glow(ctx, ex, nozzleY + 1, 7, [255, 245, 225], 0.95);
    if (boost > 0.15) {
      ctx.fillStyle = rgba([120, 226, 255], 0.35 + boost * 0.4);
      ctx.beginPath();
      ctx.moveTo(ex - 5, nozzleY + 4);
      ctx.lineTo(ex + 5, nozzleY + 4);
      ctx.lineTo(ex, nozzleY + 14 + boost * 22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Tailplane.
  const tailGrad = ctx.createLinearGradient(0, 44, 0, 58);
  tailGrad.addColorStop(0, '#f0ecdd');
  tailGrad.addColorStop(1, '#8d9aa7');
  path(
    ctx,
    [
      [-74, 52],
      [-65, 43],
      [65, 43],
      [74, 52],
      [59, 58],
      [-59, 58],
    ],
    tailGrad,
    'rgba(12,24,36,0.88)',
    1.9,
  );
  path(ctx, [[-72, 51.5], [-64, 49], [-62, 53], [-69, 55]], 'rgba(38,160,170,0.88)', null);
  path(ctx, [[72, 51.5], [64, 49], [62, 53], [69, 55]], 'rgba(38,160,170,0.88)', null);

  // Vertical fin with registration and beacon.
  const finGrad = ctx.createLinearGradient(-8, 0, 8, 0);
  finGrad.addColorStop(0, '#f7f3e5');
  finGrad.addColorStop(0.55, '#c7d0d6');
  finGrad.addColorStop(1, '#67788a');
  path(ctx, [[-8, 50], [8, 50], [4, -6], [-3, -6]], finGrad, 'rgba(12,24,36,0.88)', 1.9);
  path(ctx, [[-5.4, 4], [5, 4], [6.4, 15], [-6.2, 15]], 'rgba(30,150,166,0.9)', null);
  ctx.save();
  ctx.fillStyle = 'rgba(28,42,54,0.78)';
  ctx.font = '700 8px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RW-07', 0, 30);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 0, -7, 14 + strobe * 10, [255, 92, 76], 0.75 + strobe * 0.25);
  glow(ctx, 0, -7, 5, [255, 245, 235], 0.95);
  glow(ctx, 0, 57, 6 + strobe * 4, [255, 250, 238], 0.65 + strobe * 0.35);
  ctx.restore();

  // Sun glint along the canopy and wing roots.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,255,255,${0.12 + pulse * 0.04})`;
  ctx.beginPath();
  ctx.ellipse(-66, 6, 42, 3.2, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Afterburner ember sparks trailing from both nozzles.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const embers = boost > 0.15 ? 14 : 6;
  for (let i = 0; i < embers; i += 1) {
    const side = i % 2 === 0 ? -42 : 42;
    const cycle = (time * (2.6 + (i % 3) * 0.75) + i * 0.37) % 1;
    const ex = side + ((i % 3) - 1) * 5 + Math.sin(time * 9 + i * 1.9) * 2.6;
    const ey = 46 + cycle * (34 + boost * 40);
    const rad = clamp((1 - cycle) * (1.5 + boost * 2.3), 0.4, 4);
    const col = boost > 0.3 ? [255, 186, 104] : [255, 214, 156];
    glow(ctx, ex, ey, rad * 3.6, col, (1 - cycle) * (0.4 + boost * 0.45));
    ctx.fillStyle = rgba([255, 246, 226], (1 - cycle) * 0.75);
    ctx.beginPath();
    ctx.arc(ex, ey, rad * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}
