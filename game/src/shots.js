// Reproducible screenshots are real expeditions flown with ordinary flight and scan inputs.
import { STEP, FLIGHT, distance } from './config.js';
import { idleControls } from './world.js';

export function navigationInput(ship, point) {
  const dx = point.x - ship.x, dy = point.y - ship.y;
  const d = Math.hypot(dx, dy);
  const desiredSpeed = Math.min(175, Math.sqrt(Math.max(0, d - 5) * 150));
  const vx = d > 1 ? dx / d * desiredSpeed : 0;
  const vy = d > 1 ? dy / d * desiredSpeed : 0;
  const x = (vx - ship.vx) * 2.5 / FLIGHT.acceleration;
  const y = (vy - ship.vy) * 2.5 / FLIGHT.acceleration;
  return { ...idleControls(), x, y, brake: d < 16 };
}

function simulate(world, seconds, controls) {
  const frames = Math.round(seconds / STEP);
  for (let i = 0; i < frames && world.state.status === 'flight'; i++) {
    world.step(STEP, typeof controls === 'function' ? controls() : controls);
  }
}

export function flyTo(world, point, maxSeconds = 35) {
  for (let i = 0; i < maxSeconds / STEP; i++) {
    world.step(STEP, navigationInput(world.state.ship, point));
    if (distance(world.state.ship, point) < 16 && Math.hypot(world.state.ship.vx, world.state.ship.vy) < 14) return;
    if (world.state.status !== 'flight') throw new Error('Autopilot expedition ended before arrival.');
  }
  throw new Error(`Autopilot could not reach ${point.x}, ${point.y}.`);
}

export function visitSite(world, id, { partial = false, harvest = false } = {}) {
  const site = world.state.sites.find(site => site.id === id);
  world.select(id);
  flyTo(world, { x: site.x - site.r - 84, y: site.y + 18 });
  const scan = { ...idleControls(), scan: true, brake: true };
  simulate(world, partial ? FLIGHT.scanSeconds * 0.68 : FLIGHT.scanSeconds + 0.3, scan);
  if (harvest) simulate(world, 2.8, { ...idleControls(), harvest: true, brake: true });
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'title') return { screen: 'title', overview: true };
  visitSite(world, 'pelagos', { harvest: true });
  flyTo(world, { x: 690, y: 940 });
  visitSite(world, 'wreck');
  visitSite(world, 'vesper', { partial: name === 'scan' });
  if (name === 'scan') return { screen: 'play', overview: false, zoom: 0.76 };
  if (name === 'survey') {
    simulate(world, 0.45, { ...idleControls(), x: 0.7, y: -0.7 });
    return { screen: 'play', overview: true };
  }
  // The upper route stays clear of the ion tide. Its shield makes the lower shortcut viable too.
  flyTo(world, { x: 1030, y: 285 });
  visitSite(world, 'glass', { harvest: true });
  flyTo(world, { x: 1280, y: 80 });
  flyTo(world, { x: 1690, y: 80 });
  flyTo(world, { x: 1720, y: 760 });
  visitSite(world, 'hush', { partial: name === 'frontier' });
  if (name === 'frontier') return { screen: 'play', overview: false, zoom: 0.62 };
  flyTo(world, { x: 1725, y: 760 });
  flyTo(world, { x: 1700, y: 550 });
  world.select('lantern');
  simulate(world, 3.4, { ...idleControls(), scan: true, brake: true });
  if (world.state.status !== 'won') throw new Error('Screenshot expedition did not complete its uplink.');
  return { screen: 'results', overview: true };
}
