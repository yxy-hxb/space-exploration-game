// Keyboard and mouse controls, mapped into the same flight commands used by the autopilot.
import { MAP, VIEW } from './config.js';

export function bindControls(canvas) {
  const held = new Set();
  const actions = [];
  const pointer = { x: 0, y: 0, left: false, right: false, active: false };
  const accepted = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown',
    'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyX', 'KeyE', 'KeyT', 'Enter',
    'KeyP', 'Escape', 'KeyR', 'Tab', 'KeyM', 'Equal', 'Minus']);
  const logicalPoint = event => {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(box.width / VIEW.width, box.height / VIEW.height);
    pointer.x = (event.clientX - box.left - (box.width - VIEW.width * scale) / 2) / scale;
    pointer.y = (event.clientY - box.top - (box.height - VIEW.height * scale) / 2) / scale;
    pointer.active = true;
  };
  window.addEventListener('keydown', event => {
    if (!accepted.has(event.code)) return;
    event.preventDefault();
    held.add(event.code);
    if (!event.repeat) actions.push({ type: 'key', code: event.code });
  });
  window.addEventListener('keyup', event => { held.delete(event.code); });
  window.addEventListener('blur', () => {
    held.clear(); pointer.left = false; pointer.right = false;
    actions.push({ type: 'blur' });
  });
  canvas.addEventListener('pointermove', logicalPoint);
  canvas.addEventListener('pointerdown', event => {
    logicalPoint(event);
    if (event.button === 0) pointer.left = true;
    if (event.button === 2) pointer.right = true;
    actions.push({ type: 'click', x: pointer.x, y: pointer.y, button: event.button });
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', event => {
    if (event.button === 0) pointer.left = false;
    if (event.button === 2) pointer.right = false;
  });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('wheel', event => {
    event.preventDefault(); actions.push({ type: 'zoom', amount: -Math.sign(event.deltaY) });
  }, { passive: false });
  const down = (...keys) => keys.some(key => held.has(key));
  return {
    pointer,
    takeActions() { return actions.splice(0); },
    sample(ship, camera) {
      let x = Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft'));
      let y = Number(down('KeyS', 'ArrowDown')) - Number(down('KeyW', 'ArrowUp'));
      if (pointer.right) {
        const wx = (pointer.x - MAP.x - MAP.w / 2) / camera.zoom + camera.x;
        const wy = (pointer.y - MAP.y - MAP.h / 2) / camera.zoom + camera.y;
        const distance = Math.hypot(wx - ship.x, wy - ship.y);
        if (distance > 10) { x = (wx - ship.x) / distance; y = (wy - ship.y) / distance; }
      }
      return { x, y, scan: down('Space') || pointer.left,
        brake: down('KeyX', 'ShiftLeft', 'ShiftRight'), harvest: down('KeyE'), tow: down('KeyT') };
    },
  };
}
