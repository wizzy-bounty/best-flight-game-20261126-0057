// Ember Sky Courier — keyboard and mouse controls.
export function createControls() {
  return {
    pitch: 0, roll: 0, yaw: 0,
    throttleUp: false, throttleDown: false, throttleSet: null,
    dropPressed: false, cameraPressed: false, restartPressed: false,
    mousePitch: 0, mouseRoll: 0, mouseActive: false,
  };
}

export function attachInput(canvas, controls) {
  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code === 'KeyX') controls.dropPressed = true;
    if (e.code === 'KeyC') controls.cameraPressed = true;
    if (e.code === 'KeyR') controls.restartPressed = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    controls.mouseRoll = Math.max(-1, Math.min(1, nx * 1.4));
    controls.mousePitch = Math.max(-1, Math.min(1, -ny * 1.4));
    controls.mouseActive = true;
  });
  canvas.addEventListener('mouseleave', () => { controls.mouseActive = false; });

  return function pollControls() {
    controls.throttleUp = keys.has('KeyW') || keys.has('ShiftLeft');
    controls.throttleDown = keys.has('KeyS') || keys.has('ControlLeft');
    controls.throttleSet = null;
    if (keys.has('Digit1')) controls.throttleSet = 0.25;
    if (keys.has('Digit2')) controls.throttleSet = 0.55;
    if (keys.has('Digit3')) controls.throttleSet = 0.85;
    if (keys.has('Digit4')) controls.throttleSet = 1;

    let pitch = 0, roll = 0;
    if (keys.has('ArrowDown')) pitch += 1;
    if (keys.has('ArrowUp')) pitch -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
    if (controls.mouseActive && pitch === 0 && roll === 0) {
      pitch = controls.mousePitch;
      roll = controls.mouseRoll;
    }
    controls.pitch = pitch;
    controls.roll = roll;
    controls.yaw = (keys.has('KeyQ') ? -1 : 0) + (keys.has('KeyE') ? 1 : 0);
  };
}

export function consumePresses(controls) {
  const out = {
    drop: controls.dropPressed,
    camera: controls.cameraPressed,
    restart: controls.restartPressed,
  };
  controls.dropPressed = false;
  controls.cameraPressed = false;
  controls.restartPressed = false;
  return out;
}
