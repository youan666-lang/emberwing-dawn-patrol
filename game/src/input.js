// Keyboard and mouse controls. Arrows / WASD fly, mouse steers when held,
// Shift/Ctrl or R/F work the throttle, C swaps camera, P pauses.

export function makeInput(canvas) {
  const keys = new Set();
  const mouse = { down: false, x: 0, y: 0 };
  const pressed = new Set();

  addEventListener('keydown', (e) => {
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', (e) => {
    mouse.down = true;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  addEventListener('pointerup', () => (mouse.down = false));
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  return {
    /** Current control axes, each -1..1. */
    axes() {
      let pitch = 0;
      let roll = 0;
      let throttle = 0;
      if (keys.has('ArrowUp') || keys.has('KeyW')) pitch += 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) pitch -= 1;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
      if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyR')) throttle += 1;
      if (keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyF')) throttle -= 1;
      if (mouse.down) {
        const cx = innerWidth / 2;
        const cy = innerHeight / 2;
        roll = clamp((mouse.x - cx) / (innerWidth * 0.32), -1, 1);
        pitch = clamp((cy - mouse.y) / (innerHeight * 0.32), -1, 1);
      }
      return { pitch, roll, throttle };
    },
    /** True once per physical press of the given code. */
    justPressed(code) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
    clearPressed() {
      pressed.clear();
    },
  };
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
