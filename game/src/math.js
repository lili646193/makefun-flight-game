// Small deterministic maths, colour mixing and the 3D camera projection used by terrain,
// rings, the runway and the aircraft. Nothing here touches the DOM.

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function fract(value) {
  return value - Math.floor(value);
}

export function mixRgb(a, b, t) {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

export function rgb(rgbValue, alpha) {
  if (alpha === undefined) return `rgb(${rgbValue[0]},${rgbValue[1]},${rgbValue[2]})`;
  return `rgba(${rgbValue[0]},${rgbValue[1]},${rgbValue[2]},${alpha})`;
}

export function rgba(rgbValue, alpha) {
  return `rgba(${rgbValue[0]},${rgbValue[1]},${rgbValue[2]},${alpha})`;
}

export function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2(x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0);
  const b = hash2(x0 + 1, y0);
  const c = hash2(x0, y0 + 1);
  const d = hash2(x0 + 1, y0 + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

export function fbm2(x, y) {
  let sum = 0;
  let amp = 0.5;
  let nx = x;
  let ny = y;
  for (let i = 0; i < 4; i += 1) {
    sum += valueNoise2(nx, ny) * amp;
    nx = nx * 2.03 + 17.1;
    ny = ny * 2.01 - 9.7;
    amp *= 0.5;
  }
  return sum;
}

export function ridged2(x, y) {
  let sum = 0;
  let amp = 0.55;
  let nx = x;
  let ny = y;
  for (let i = 0; i < 4; i += 1) {
    const n = 1 - Math.abs(valueNoise2(nx, ny) * 2 - 1);
    sum += n * n * amp;
    nx = nx * 2.07 + 5.3;
    ny = ny * 2.03 + 11.9;
    amp *= 0.48;
  }
  return sum;
}

export function normalize3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

export function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// A chase camera behind a point with the aircraft's yaw and roll. The basis vectors are
// returned with a project() that maps world [x, y, z] onto the 1280x720 logical canvas.
export function createCamera(plane, yaw, roll, view) {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const camX = plane.x - fx * 15.5;
  const camY = plane.y + 4.4;
  const camZ = plane.z - fz * 15.5;
  const tx = plane.x + fx * 34;
  const ty = plane.y + 2.2;
  const tz = plane.z + fz * 34;

  let forward = normalize3([tx - camX, ty - camY, tz - camZ]);
  const worldUp = [0, 1, 0];
  let right = normalize3(cross3(worldUp, forward));
  let up = normalize3(cross3(forward, right));

  const rollAngle = roll * 0.38;
  const cr = Math.cos(rollAngle);
  const sr = Math.sin(rollAngle);
  const r2 = [
    right[0] * cr + up[0] * sr,
    right[1] * cr + up[1] * sr,
    right[2] * cr + up[2] * sr,
  ];
  const u2 = [
    up[0] * cr - right[0] * sr,
    up[1] * cr - right[1] * sr,
    up[2] * cr - right[2] * sr,
  ];
  right = r2;
  up = u2;

  const pos = [camX, camY, camZ];
  const vw = view && view.w ? view.w : 1280;
  const vh = view && view.h ? view.h : 720;
  const aspect = vw / vh;
  const narrow = (16 / 9) / aspect;
  const focal = 640 * Math.sqrt(narrow > 1 ? narrow : 1);
  const halfW = vw * 0.5;
  const halfH = vh * 0.5;

  function project(x, y, z) {
    const dx = x - pos[0];
    const dy = y - pos[1];
    const dz = z - pos[2];
    const cz = dx * forward[0] + dy * forward[1] + dz * forward[2];
    if (cz < 0.4) return null;
    const cx = dx * right[0] + dy * right[1] + dz * right[2];
    const cy = dx * up[0] + dy * up[1] + dz * up[2];
    return {
      x: halfW + (cx * focal) / cz,
      y: halfH - (cy * focal) / cz,
      depth: cz,
      scale: focal / cz,
    };
  }

  return {
    pos,
    forward,
    right,
    up,
    yaw,
    roll: rollAngle,
    focal,
    halfW,
    halfH,
    project,
  };
}
