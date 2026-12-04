// Application lifecycle: title, fixed-step flight, pause, results, persistence, and screenshot playback.
import { BEST_KEY, STEP } from './config.js';
import { createWorld } from './world.js';
import { bindControls } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sounds.js';

const parameters = new URLSearchParams(location.search);
const seed = Number.parseInt(parameters.get('seed') || '7', 10) || 7;
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas, seed);
const sound = createSound();
const ui = { screen: 'title', best: 0, muted: false };
try { ui.best = Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0); } catch { /* Storage is optional. */ }

function announce(message) { status.textContent = message; }
function startExpedition() {
  world.reset(); ui.screen = 'play'; renderer.camera.overview = false;
  renderer.updateCamera(world.state, STEP, true);
  announce('Expedition started. Hold Space to survey nearby Pelagos. WASD thrust. Shift brakes.');
  sound.play('start');
}
function endExpedition() {
  ui.screen = 'results';
  if (world.state.score > ui.best) {
    ui.best = world.state.score;
    try { localStorage.setItem(BEST_KEY, String(ui.best)); } catch { /* Continue without saving. */ }
  }
  announce(`${world.state.status === 'won' ? 'Expedition complete' : 'Expedition ended'}. ${world.state.charted} sites charted. Merit ${world.state.score}. Press R to restart.`);
}

// A small transparent inspection surface supports automated play tests; no alternate game rules.
window.__survey = { world, ui, renderer };
const shot = parameters.get('shot');
if (shot) {
  const scene = stageShot(shot, world);
  ui.screen = scene.screen;
  renderer.camera.overview = scene.overview;
  if (scene.zoom) renderer.camera.wantedZoom = scene.zoom;
  renderer.updateCamera(world.state, STEP, true);
  renderer.draw(world.state, ui);
  requestAnimationFrame(() => { renderer.draw(world.state, ui); window.__shotReady = true; });
} else {
  const input = bindControls(canvas);
  let last = performance.now(), accumulator = 0, lastDiscovery = '';
  renderer.camera.overview = true; renderer.updateCamera(world.state, STEP, true);
  announce('Starlight Survey. Press Enter, Space, or click to begin.');
  function handleActions() {
    for (const action of input.takeActions()) {
      if (action.type !== 'blur') sound.enable();
      if (action.type === 'blur') {
        if (ui.screen === 'play') { ui.screen = 'paused'; announce('Expedition paused.'); }
        continue;
      }
      if (action.type === 'zoom') { renderer.zoom(action.amount); continue; }
      const key = action.type === 'key' ? action.code : '';
      if (key === 'KeyM' || action.type === 'click' && action.x > 1190 && action.y < 34) {
        ui.muted = !ui.muted; sound.setMuted(ui.muted); continue;
      }
      if (key === 'KeyR') { startExpedition(); accumulator = 0; continue; }
      if ((ui.screen === 'title' || ui.screen === 'results') &&
        (key === 'Enter' || key === 'Space' || action.type === 'click')) {
        startExpedition(); accumulator = 0; continue;
      }
      const pause = key === 'KeyP' || key === 'Escape' ||
        action.type === 'click' && action.x > 1190 && action.y >= 34 && action.y < 80;
      if (pause || ui.screen === 'paused' && (key === 'Space' || key === 'Enter' || action.type === 'click')) {
        if (ui.screen === 'play') { ui.screen = 'paused'; announce('Expedition paused.'); }
        else if (ui.screen === 'paused') { ui.screen = 'play'; announce('Expedition resumed.'); }
        accumulator = 0; continue;
      }
      if (key === 'Tab') renderer.camera.overview = !renderer.camera.overview;
      if (key === 'Equal') renderer.zoom(1);
      if (key === 'Minus') renderer.zoom(-1);
      if (ui.screen === 'play' && action.type === 'click' && action.button === 0) {
        const id = renderer.hitSite(action.x, action.y, world.state);
        if (id) { world.select(id); sound.play('select'); }
      }
    }
  }
  function frame(now) {
    const delta = Math.min((now - last) / 1000, 0.12); last = now;
    handleActions();
    if (ui.screen === 'play') {
      accumulator += delta;
      while (accumulator >= STEP && ui.screen === 'play') {
        const controls = input.sample(world.state.ship, renderer.camera);
        if (input.pointer.left && input.pointer.x > 998 && input.pointer.x < 1238 && input.pointer.y > 344 && input.pointer.y < 379) {
          const target = world.state.sites.find(site => site.id === world.state.targetId);
          if (target?.scanned || target?.kind === 'station') controls.harvest = true;
        }
        world.step(STEP, controls);
        for (const event of world.state.events) sound.play(event);
        if (world.state.notice && world.state.notice.title !== lastDiscovery) {
          lastDiscovery = world.state.notice.title;
          announce(`${world.state.notice.title}. ${world.state.notice.detail}`);
        }
        if (world.state.status !== 'flight') endExpedition();
        accumulator -= STEP;
      }
      renderer.updateCamera(world.state, delta);
    } else accumulator = 0;
    renderer.draw(world.state, ui);
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ui.screen === 'play') { ui.screen = 'paused'; announce('Expedition paused while away.'); }
  });
  requestAnimationFrame(frame);
}
