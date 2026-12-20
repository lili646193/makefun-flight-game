// Keyboard and mouse flight controls. Holds keys for bank and pitch, Shift for airbrake,
// Space for afterburner, and pointer movement as an analogue yoke once the mouse is used.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const LEFT = new Set(['KeyA', 'ArrowLeft']);
const RIGHT = new Set(['KeyD', 'ArrowRight']);
const PITCH_UP = new Set(['KeyW', 'ArrowUp']);
const PITCH_DOWN = new Set(['KeyS', 'ArrowDown']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  const keys = new Set();
  let actions = 0;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let mouseStamp = -1e9;
  let pointerDown = false;

  window.addEventListener('keydown', (event) => {
    if (
      LEFT.has(event.code) ||
      RIGHT.has(event.code) ||
      PITCH_UP.has(event.code) ||
      PITCH_DOWN.has(event.code) ||
      CONFIRM.has(event.code) ||
      PAUSE.has(event.code) ||
      event.code === 'KeyR' ||
      event.code === 'ShiftLeft' ||
      event.code === 'ShiftRight'
    ) {
      keys.add(event.code);
      if (event.code === 'Enter' && !event.repeat) actions |= ACTION_CONFIRM;
      if (event.code === 'Space' && !event.repeat) actions |= ACTION_CONFIRM;
      if (event.code === 'KeyP' && !event.repeat) actions |= ACTION_PAUSE;
      if (event.code === 'Escape' && !event.repeat) actions |= ACTION_PAUSE;
      if (event.code === 'KeyR' && !event.repeat) actions |= ACTION_RESTART;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    pointerDown = false;
  });

  target.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    actions |= ACTION_CONFIRM;
    if (event.button === 2) actions |= ACTION_PAUSE;
    target.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    pointerDown = false;
  });
  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) / Math.max(1, rect.width);
    mouseY = (event.clientY - rect.top) / Math.max(1, rect.height);
    mouseStamp = performance.now();
    event.preventDefault();
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  function keyboardRoll() {
    return (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  }

  function keyboardPitch() {
    return (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  }

  return {
    controls() {
      const kr = keyboardRoll();
      const kp = keyboardPitch();
      const pointerActive = performance.now() - mouseStamp < 2400;
      let roll = kr;
      let pitch = kp;
      if (kr === 0 && kp === 0 && pointerActive) {
        roll = Math.max(-1, Math.min(1, (mouseX - 0.5) * 3.4));
        pitch = Math.max(-1, Math.min(1, (0.5 - mouseY) * 3.2));
      }
      return {
        roll,
        pitch,
        boost: keys.has('Space') || pointerDown,
        brake: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
