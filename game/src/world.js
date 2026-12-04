// Pure expedition simulation: flight, surveying, resources, weather, and the ending.
import { SITES, SECTOR, FLIGHT, HAZARD, clamp, distance, seeded } from './config.js';

export const idleControls = () => ({ x: 0, y: 0, brake: false, scan: false, harvest: false, tow: false });

export function createWorld(seed = 1) {
  const random = seeded(seed);
  const state = {
    ship: {}, sites: [], elapsed: 0, deadline: FLIGHT.missionSeconds,
    fuel: 88, hull: 100, ore: 0, data: 0, charted: 0, status: 'flight',
    selectedId: 'pelagos', targetId: 'pelagos', scanning: false,
    log: [], route: [], particles: [], trail: [], events: [],
    upgrades: { shield: false, drive: false, echo: false },
    notice: null, harvesting: null, docking: false, storm: true,
    stranded: 0, damageFlash: 0, scanPulse: 0, score: 0, endReason: '',
  };

  function record(title, detail, color = 'mint', value = '') {
    state.log.unshift({ title, detail, color, value, time: state.elapsed });
    if (state.log.length > 16) state.log.pop();
  }

  function reset() {
    state.sites = SITES.map(site => ({ ...site, scanned: false, harvested: false, progress: 0 }));
    Object.assign(state.ship, { x: 305, y: 810, vx: 0, vy: 0, angle: -0.4, thrust: 0, invulnerable: 0 });
    Object.assign(state, { elapsed: 0, deadline: FLIGHT.missionSeconds, fuel: 88,
      hull: 100, ore: 0, data: 0, charted: 0, status: 'flight', selectedId: 'pelagos',
      targetId: 'pelagos', scanning: false, notice: null, harvesting: null,
      docking: false, stranded: 0, damageFlash: 0, scanPulse: 0, score: 0, endReason: '' });
    state.upgrades = { shield: false, drive: false, echo: false };
    for (const key of ['log', 'route', 'particles', 'trail', 'events']) state[key].length = 0;
    state.route.push({ x: state.ship.x, y: state.ship.y });
    record('Into the Quiet Reach', 'Chart 5 sites. Transmit at Far Lantern.', 'gold', 'MISSION');
  }

  function finish(success, reason) {
    if (state.status !== 'flight') return;
    state.status = success ? 'won' : 'lost';
    state.endReason = reason;
    state.score = Math.max(0, Math.round(state.data + state.ore + state.charted * 100
      + (success ? 600 + Math.max(0, state.deadline - state.elapsed) * 3 + state.hull * 2 : 0)));
    state.events.push(success ? 'complete' : 'lost');
    record(success ? 'The chart is transmitted' : 'Expedition ended', reason, success ? 'gold' : 'danger');
  }

  function discover(site) {
    site.scanned = true;
    site.progress = 1;
    state.charted += 1;
    state.data += site.value;
    if (site.upgrade) state.upgrades[site.upgrade] = true;
    if (site.upgrade === 'echo') state.deadline += 45;
    state.route.push({ x: state.ship.x, y: state.ship.y });
    state.notice = { title: site.discovery, detail: site.effect, site: site.name, life: 7.5, color: site.color };
    state.scanPulse = 1;
    state.events.push('discovery');
    record(site.discovery, site.name, site.kind === 'anomaly' ? 'violet' : 'mint', `+${site.value} DATA`);
    if (site.upgrade === 'shield') record('Field shield online', 'Ion exposure reduced by 75%.', 'cyan', 'UPGRADE');
    if (site.upgrade === 'drive') record('Salvage drive installed', 'Thrust uses 30% less fuel.', 'gold', 'UPGRADE');
    if (site.upgrade === 'echo') record('Departure window extended', 'The echo buys another 45 seconds.', 'violet', '+00:45');
    for (let i = 0; i < 36; i++) {
      const a = random() * Math.PI * 2;
      state.particles.push({ x: site.x, y: site.y, vx: Math.cos(a) * 90,
        vy: Math.sin(a) * 90, life: 2, max: 2, color: site.color });
    }
  }

  function hurt(amount) {
    state.hull = Math.max(0, state.hull - amount);
    state.damageFlash = 0.35;
  }

  function select(id) {
    if (state.sites.some(site => site.id === id)) state.selectedId = id;
  }

  function step(dt, controls = idleControls()) {
    state.events.length = 0;
    if (state.status !== 'flight') return;
    state.elapsed += dt;
    state.storm = state.elapsed % 28 < 20;
    state.damageFlash = Math.max(0, state.damageFlash - dt);
    state.scanPulse = Math.max(0, state.scanPulse - dt * 0.5);
    if (state.notice) { state.notice.life -= dt; if (state.notice.life <= 0) state.notice = null; }
    const ship = state.ship;
    ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // The rescue tug is always available, but a detour spends precious time and cargo.
    if (controls.tow && state.fuel < 5) {
      state.elapsed += 55;
      state.ore = Math.max(0, state.ore - 45);
      state.hull = Math.max(10, state.hull - 15);
      state.fuel = 55;
      Object.assign(ship, { x: 285, y: 840, vx: 0, vy: 0 });
      state.stranded = 0;
      record('Rescue tug dispatched', 'Keel tow: −55 seconds, −45 ore.', 'orange', 'RESCUE');
      state.events.push('dock');
    }

    let x = controls.x || 0, y = controls.y || 0;
    const magnitude = Math.hypot(x, y);
    if (magnitude > 1) { x /= magnitude; y /= magnitude; }
    const power = Math.min(1, magnitude);
    ship.thrust = state.fuel > 0 && !state.harvesting ? power : 0;
    if (ship.thrust) {
      ship.vx += x * FLIGHT.acceleration * dt;
      ship.vy += y * FLIGHT.acceleration * dt;
      const desired = Math.atan2(y, x);
      let turn = (desired - ship.angle + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      ship.angle += turn * Math.min(1, dt * 9);
      state.fuel = Math.max(0, state.fuel - power * FLIGHT.fuelBurn * dt * (state.upgrades.drive ? 0.7 : 1));
    }
    const braking = controls.brake || state.harvesting;
    const drag = Math.exp(-(braking ? 3.6 : FLIGHT.drag) * dt);
    ship.vx *= drag; ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > FLIGHT.maxSpeed) { ship.vx *= FLIGHT.maxSpeed / speed; ship.vy *= FLIGHT.maxSpeed / speed; }
    ship.x = clamp(ship.x + ship.vx * dt, 35, SECTOR.width - 35);
    ship.y = clamp(ship.y + ship.vy * dt, 35, SECTOR.height - 35);
    if (ship.x === 35 || ship.x === SECTOR.width - 35) ship.vx *= -0.4;
    if (ship.y === 35 || ship.y === SECTOR.height - 35) ship.vy *= -0.4;

    let nearest = null, nearestDistance = Infinity;
    for (const site of state.sites) {
      const gap = distance(ship, site) - site.r;
      if (gap < nearestDistance) { nearest = site; nearestDistance = gap; }
      if (gap < 15 && site.kind !== 'anomaly' && site.kind !== 'beacon') {
        const angle = Math.atan2(ship.y - site.y, ship.x - site.x);
        ship.x = site.x + Math.cos(angle) * (site.r + 16);
        ship.y = site.y + Math.sin(angle) * (site.r + 16);
        ship.vx = Math.cos(angle) * 44; ship.vy = Math.sin(angle) * 44;
        if (ship.invulnerable === 0) {
          hurt(8); ship.invulnerable = 1.8; state.events.push('hit');
        }
      }
      if (site.kind === 'lava' && gap < 46) hurt(dt * 4);
    }
    const selected = state.sites.find(site => site.id === state.selectedId);
    const target = selected && distance(ship, selected) - selected.r < FLIGHT.scanRange
      ? selected : nearestDistance < FLIGHT.scanRange ? nearest : selected;
    state.targetId = target?.id;
    const inRange = target && distance(ship, target) - target.r <= FLIGHT.scanRange;
    state.scanning = !!(controls.scan && inRange && target.kind !== 'station' && !target.scanned);
    if (state.scanning) {
      // The scan array gently stabilizes the ship once it has a nearby lock.
      ship.vx *= Math.exp(-3 * dt); ship.vy *= Math.exp(-3 * dt);
      if (Math.hypot(ship.vx, ship.vy) < 70) {
        if (target.kind === 'beacon') {
          if (state.charted >= 5) {
            target.progress += dt / 3;
            if (target.progress >= 1) finish(true, 'Far Lantern carries your discoveries home.');
          }
        } else {
          target.progress += dt / FLIGHT.scanSeconds;
          if (target.progress >= 1) discover(target);
        }
      }
    }
    state.docking = !!(inRange && target.kind === 'station' && controls.harvest);
    if (state.docking) {
      ship.vx *= Math.exp(-4 * dt); ship.vy *= Math.exp(-4 * dt);
      state.fuel = Math.min(100, state.fuel + 27 * dt);
      state.hull = Math.min(100, state.hull + 18 * dt);
    }
    if (controls.harvest && inRange && target.scanned && !target.harvested && !state.harvesting
      && (target.fuel || target.ore)) {
      state.harvesting = { id: target.id, progress: 0 };
      state.events.push('harvest');
    }
    if (state.harvesting) {
      const source = state.sites.find(site => site.id === state.harvesting.id);
      state.harvesting.progress += dt / 2.5;
      if (state.harvesting.progress >= 1) {
        state.fuel = Math.min(100, state.fuel + (source.fuel || 0));
        state.ore += source.ore || 0;
        source.harvested = true;
        record('Resources secured', source.name, 'gold', `${source.fuel ? '+' + source.fuel + ' FUEL' : '+' + source.ore + ' ORE'}`);
        state.harvesting = null;
        state.events.push('dock');
      }
    }
    const ion = ((ship.x - HAZARD.x) / HAZARD.rx) ** 2 + ((ship.y - HAZARD.y) / HAZARD.ry) ** 2;
    if (ion < 1 && state.storm) hurt(dt * (state.upgrades.shield ? 1.1 : 4.4));
    if (state.fuel <= 0) { state.stranded += dt; if (state.stranded > 12) hurt(dt * 1.4); }
    else state.stranded = 0;
    if (state.elapsed >= state.deadline) finish(false, 'The departure window closed before transmission.');
    if (state.hull <= 0) finish(false, 'The survey vessel could not withstand the Reach.');

    if (state.trail.length === 0 || distance(ship, state.trail[state.trail.length - 1]) > 5) {
      state.trail.push({ x: ship.x, y: ship.y });
      if (state.trail.length > 100) state.trail.shift();
    }
    if (ship.thrust && random() < 0.65) {
      const a = ship.angle + Math.PI + (random() - 0.5) * 0.4;
      state.particles.push({ x: ship.x - Math.cos(ship.angle) * 20, y: ship.y - Math.sin(ship.angle) * 20,
        vx: ship.vx * 0.4 + Math.cos(a) * 70, vy: ship.vy * 0.4 + Math.sin(a) * 70,
        life: 0.45, max: 0.45, color: '#9be2cc' });
    }
    for (const particle of state.particles) {
      particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.life -= dt;
    }
    state.particles = state.particles.filter(particle => particle.life > 0).slice(-140);
  }

  reset();
  return { state, reset, step, select };
}
