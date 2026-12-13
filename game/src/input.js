// Keyboard and mouse input: one key press is one temple step, so movement
// answers at once and never slides. Clicking a neighbouring cell steps
// there; clicking anywhere else asks the world for one step toward it.
export function createInput(canvas, onStep, onWait, onConfirm) {
  const keys = new Set();
  const STEP_KEYS = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  };
  function onKeyDown(event) {
    if (event.repeat) return;
    if (STEP_KEYS[event.code]) {
      event.preventDefault();
      const [dx, dy] = STEP_KEYS[event.code];
      onStep(dx, dy);
    } else if (event.code === 'Space') {
      event.preventDefault();
      onWait();
    } else if (event.code === 'Enter') {
      onConfirm();
    }
    keys.add(event.code);
  }
  function onKeyUp(event) { keys.delete(event.code); }
  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    onStep('click', Math.floor(((event.clientX - rect.left) / rect.width) * 1000), Math.floor(((event.clientY - rect.top) / rect.height) * 1000));
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);
  return {
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('click', onClick);
    },
  };
}
