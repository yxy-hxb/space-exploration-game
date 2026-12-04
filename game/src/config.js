// Sector design and flight tuning. Distances are survey units; time is seconds.
export const TITLE = 'Starlight Survey';
export const SUBTITLE = 'THE QUIET REACH';
export const BEST_KEY = 'quiet-reach.best.v1';
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const MAP = { x: 24, y: 139, w: 936, h: 510 };
export const SECTOR = { width: 1960, height: 1120 };
export const FLIGHT = {
  acceleration: 155,
  maxSpeed: 230,
  drag: 0.11,
  fuelBurn: 6.2,
  scanSeconds: 3.8,
  scanRange: 145,
  missionSeconds: 360,
};
export const COLORS = {
  void: '#071018', panel: '#0c1821', line: '#253943',
  text: '#e8efe6', muted: '#8ca6ac', faint: '#48636e',
  mint: '#9be2cc', gold: '#edc886', orange: '#e7966f',
  cyan: '#7ad7ef', danger: '#f28e83', violet: '#b9a4e8',
};
export const SITES = [
  { id: 'keel', name: 'Keel Anchorage', kind: 'station', x: 190, y: 840, r: 30,
    color: '#9be2cc', type: 'SURVEY TENDER', note: 'Safe harbour. Refuel and repair here.', value: 0 },
  { id: 'pelagos', name: 'Pelagos', kind: 'ocean', x: 470, y: 665, r: 79,
    color: '#79c9c7', type: 'OCEAN WORLD', value: 120,
    discovery: 'A living ocean', detail: 'Luminous plankton trace the tides.', effect: 'Ice vents yield +38 fuel. Press E to harvest.', fuel: 38 },
  { id: 'ember', name: 'Emberfall', kind: 'lava', x: 670, y: 270, r: 52,
    color: '#e59a78', type: 'VOLCANIC MOON', value: 210,
    discovery: 'The singing mantle', detail: 'Basalt columns hum below the crust.', effect: 'Rare ore: +90 cargo. Hot corona damages hull.', ore: 90 },
  { id: 'vesper', name: 'Vesper', kind: 'ringed', x: 1055, y: 540, r: 108,
    color: '#e7c28c', type: 'RINGED GAS GIANT', value: 180,
    discovery: 'Shelter in the rings', detail: 'Magnetic filaments bend the ion tide.', effect: 'Field shield installed. Ion damage reduced 75%.', upgrade: 'shield' },
  { id: 'wreck', name: 'The Last Orchard', kind: 'wreck', x: 1000, y: 925, r: 31,
    color: '#b4bdc8', type: 'SEEDSHIP DERELICT', value: 240,
    discovery: 'A garden, still growing', detail: 'A thousand seedlings outlived their crew.', effect: 'Salvaged drive: thrust uses 30% less fuel.', upgrade: 'drive' },
  { id: 'glass', name: 'Glasswake', kind: 'ice', x: 1440, y: 245, r: 64,
    color: '#aadce4', type: 'FRACTURED ICE WORLD', value: 200,
    discovery: 'An ocean under glass', detail: 'Warm currents turn beneath blue ice.', effect: 'Crystalline reserves: harvest +48 fuel, +45 ore.', fuel: 48, ore: 45 },
  { id: 'hush', name: 'The Hush', kind: 'anomaly', x: 1540, y: 855, r: 47,
    color: '#b7a4e7', type: 'GRAVITATIONAL ECHO', value: 320,
    discovery: 'Someone left a light on', detail: 'The signal repeats a map of the way home.', effect: 'Far Lantern decoded. Departure window +45 s.', upgrade: 'echo' },
  { id: 'lantern', name: 'Far Lantern', kind: 'beacon', x: 1795, y: 500, r: 25,
    color: '#d8e2a2', type: 'DEEP SPACE RELAY', note: 'Chart 5 sites, then hold scan to transmit.', value: 0 },
];
export const HAZARD = { x: 1300, y: 670, rx: 153, ry: 198 };
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function clock(seconds) {
  const value = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(value / 60).toString().padStart(2, '0')}:${(value % 60).toString().padStart(2, '0')}`;
}
export function seeded(seed) {
  let state = (seed >>> 0) || 73;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
