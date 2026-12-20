// Tuning and palettes for Ridgewing: Golden Circuit.

export const FIELD = { width: 1280, height: 720 };
// One logical 16:9 viewport for every draw call. pw/ph are the canvas pixel size and
// x/y the pixel offset of the letterboxed viewport inside it (bars stay #040b13).
export const VIEW = { w: 1280, h: 720, cx: 640, cy: 360, scale: 1, x: 0, y: 0, pw: 1280, ph: 720 };
export const STEP = 1 / 60;

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

export const CAMERA = {
  focal: 640,
  back: 15.5,
  up: 4.4,
  lookAhead: 34,
  lookUp: 2.2,
  rollShare: 0.38,
};

export const AIRCRAFT = {
  cruise: 58,
  boostSpeed: 96,
  brakeSpeed: 40,
  rollRate: 1.65,
  yawRate: 0.92,
  pitchRate: 0.82,
  maxPitch: 0.42,
  maxRoll: 0.72,
  ceiling: 95,
  clearance: 2.2,
  boostDrain: 0.24,
  boostRefill: 0.085,
  radiusXZ: 1.6,
};

export const COURSE = {
  startZ: 230,
  gap: 148,
  count: 16,
  ringRadius: 8.4,
  finalRadius: 11,
  finishZ: 2510,
  runwayX: 6,
  runwayStart: 2330,
  runwayEnd: 2760,
  runwayWidth: 28,
  runwayY: 11.2,
};

export const TIMER = { start: 78, ringBonus: 4.2, finishBonus: 8 };

export const COLORS = {
  ink: '#eef6ff',
  muted: '#9fb4c8',
  accent: '#67e8ff',
  amber: '#ffc857',
  coral: '#ff7a66',
  panel: 'rgba(6, 14, 24, 0.72)',
  panelEdge: 'rgba(120, 205, 255, 0.32)',
};

export const SCENES = {
  dawn: {
    skyTop: [8, 24, 54],
    skyMid: [62, 101, 148],
    skyHorizon: [255, 162, 98],
    sun: [255, 234, 190],
    sunGlow: [255, 132, 72],
    sunX: 0.72,
    sunY: 0.27,
    sunSize: 46,
    cloud: [255, 196, 156],
    cloudShade: [92, 86, 116],
    stars: 0.05,
    fog: [236, 158, 120],
    fogDensity: 0.00175,
    light: [-0.52, 0.66, 0.54],
    terrain: {
      sand: [222, 187, 128],
      grass: [92, 142, 90],
      forest: [38, 94, 68],
      rock: [96, 86, 88],
      snow: [247, 246, 250],
      deep: [13, 56, 92],
      shallow: [43, 142, 158],
    },
    ring: [255, 214, 112],
    ringGlow: [255, 148, 40],
    waterSparkle: 0.5,
  },
  day: {
    skyTop: [16, 68, 140],
    skyMid: [96, 164, 218],
    skyHorizon: [218, 238, 246],
    sun: [255, 252, 236],
    sunGlow: [255, 224, 172],
    sunX: 0.80,
    sunY: 0.16,
    sunSize: 34,
    cloud: [255, 255, 255],
    cloudShade: [136, 166, 198],
    stars: 0.0,
    fog: [190, 220, 232],
    fogDensity: 0.00125,
    light: [0.42, 0.76, 0.48],
    terrain: {
      sand: [232, 208, 154],
      grass: [104, 156, 92],
      forest: [44, 106, 74],
      rock: [112, 108, 110],
      snow: [252, 253, 255],
      deep: [10, 88, 138],
      shallow: [54, 184, 194],
    },
    ring: [255, 211, 84],
    ringGlow: [255, 132, 24],
    waterSparkle: 0.85,
  },
  dusk: {
    skyTop: [14, 16, 52],
    skyMid: [82, 40, 92],
    skyHorizon: [255, 118, 92],
    sun: [255, 208, 152],
    sunGlow: [255, 92, 64],
    sunX: 0.26,
    sunY: 0.31,
    sunSize: 52,
    cloud: [240, 138, 146],
    cloudShade: [66, 52, 98],
    stars: 0.18,
    fog: [188, 106, 106],
    fogDensity: 0.00195,
    light: [0.58, 0.54, 0.5],
    terrain: {
      sand: [204, 164, 128],
      grass: [76, 112, 82],
      forest: [30, 76, 60],
      rock: [76, 64, 78],
      snow: [236, 224, 238],
      deep: [18, 38, 78],
      shallow: [68, 118, 148],
    },
    ring: [255, 224, 128],
    ringGlow: [255, 112, 44],
    waterSparkle: 0.7,
  },
  night: {
    skyTop: [2, 6, 22],
    skyMid: [10, 22, 56],
    skyHorizon: [34, 48, 92],
    sun: [226, 238, 255],
    sunGlow: [120, 168, 255],
    sunX: 0.77,
    sunY: 0.19,
    sunSize: 30,
    cloud: [126, 146, 196],
    cloudShade: [20, 28, 62],
    stars: 0.85,
    fog: [24, 38, 76],
    fogDensity: 0.0021,
    light: [-0.3, 0.7, 0.42],
    terrain: {
      sand: [92, 94, 108],
      grass: [34, 62, 72],
      forest: [18, 42, 52],
      rock: [48, 52, 70],
      snow: [186, 202, 232],
      deep: [6, 18, 44],
      shallow: [18, 66, 96],
    },
    ring: [255, 228, 146],
    ringGlow: [255, 158, 62],
    waterSparkle: 0.35,
  },
};

export const SHADOW = 'rgba(0, 8, 18, 0.55)';
