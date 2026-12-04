// Flight instruments, target readout, discovery ledger, and expedition screens.
import { COLORS as C, FLIGHT, SECTOR, MAP, clock, distance } from './config.js';

export function label(c, value, x, y, size = 14, color = C.text, face = 'mono', align = 'left') {
  const family = face === 'serif' ? 'Georgia, serif' : face === 'sans' ? 'system-ui, sans-serif' : 'ui-monospace, Consolas, monospace';
  c.font = `${face === 'sans' ? '600 ' : ''}${size}px ${family}`;
  c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = color; c.fillText(value, x, y);
}
export function panel(c, x, y, w, h, fill = C.panel, border = C.line) {
  c.fillStyle = fill; c.fillRect(x, y, w, h);
  c.strokeStyle = border; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function rule(c, x, y, w) { c.fillStyle = C.line; c.fillRect(x, y, w, 1); }
function bar(c, x, y, w, fraction, color) {
  c.fillStyle = '#1a3038'; c.fillRect(x, y, w, 3);
  c.fillStyle = color; c.fillRect(x, y, w * Math.max(0, Math.min(1, fraction)), 3);
}
function wrap(c, message, x, y, max, size = 13, color = C.muted) {
  const words = message.split(' '); let line = '', yy = y;
  c.font = `${size}px ui-monospace, Consolas, monospace`;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > max && line) { label(c, line, x, yy, size, color); yy += size + 6; line = word; }
    else line = next;
  }
  if (line) label(c, line, x, yy, size, color);
  return yy;
}

export function drawInstruments(c, s, ui) {
  c.fillStyle = C.void; c.fillRect(0, 0, 1280, 132); c.fillRect(0, 660, 1280, 60);
  label(c, 'STARLIGHT SURVEY', 25, 43, 25, C.text, 'sans');
  label(c, 'THE QUIET REACH', 26, 66, 11, C.gold);
  label(c, '/  EXPEDITION 07', 178, 66, 10, C.muted);
  const instruments = [
    { x: 425, name: 'PROPELLANT', value: `${Math.ceil(s.fuel).toString().padStart(2, '0')}%`, f: s.fuel / 100, color: s.fuel < 22 ? C.danger : C.mint },
    { x: 602, name: 'HULL INTEGRITY', value: `${Math.ceil(s.hull)}%`, f: s.hull / 100, color: s.hull < 35 ? C.danger : C.cyan },
    { x: 779, name: 'CARGO / ORE', value: `${s.ore.toString().padStart(3, '0')}`, f: s.ore / 200, color: C.gold },
    { x: 978, name: 'DEPARTURE IN', value: clock(s.deadline - s.elapsed), f: 1 - s.elapsed / s.deadline, color: s.deadline - s.elapsed < 60 ? C.danger : C.text },
  ];
  for (const item of instruments) {
    label(c, item.name, item.x, 27, 10, C.muted);
    label(c, item.value, item.x, 57, 28, item.color);
    bar(c, item.x, 69, 133, item.f, item.color);
  }
  label(c, ui.muted ? 'MUTE' : 'SOUND', 1225, 28, 9, C.muted, 'mono', 'center');
  label(c, 'Ⅱ', 1225, 61, 23, C.text, 'sans', 'center');
  rule(c, 24, 87, 1232);
  label(c, 'MISSION', 25, 114, 10, C.gold);
  label(c, 'Chart 5 sites. Carry their stories to Far Lantern.', 101, 114, 13, C.text);
  for (let i = 0; i < 5; i++) {
    c.beginPath(); c.arc(726 + i * 21, 109, 4, 0, Math.PI * 2);
    c.fillStyle = i < s.charted ? C.mint : '#203740'; c.fill();
  }
  label(c, `${Math.min(5, s.charted)} / 5`, 843, 114, 12, C.mint);
  label(c, s.charted >= 5 ? 'RELAY READY  →' : 'SURVEY IN PROGRESS', 1254, 114, 11, s.charted >= 5 ? C.gold : C.muted, 'mono', 'right');
  label(c, 'WASD / ↑↓←→  THRUST', 25, 685, 11, C.muted);
  label(c, 'SPACE / HOLD CLICK  SCAN', 259, 685, 11, C.mint);
  label(c, 'E  HARVEST', 540, 685, 11, C.muted);
  label(c, 'SHIFT  BRAKE', 682, 685, 11, C.muted);
  label(c, 'TAB  MAP', 852, 685, 11, C.muted);
  label(c, 'P  PAUSE', 990, 685, 11, C.muted);
  label(c, 'R  RESTART', 1120, 685, 11, C.muted);
  label(c, 'Q R / 0 7', 25, 710, 9, C.faint);
  label(c, 'RMB: thrust toward cursor  ·  wheel: zoom  ·  M: sound', 1254, 710, 9, C.faint, 'mono', 'right');
}

export function drawComputer(c, s) {
  const x = 980, w = 276;
  panel(c, x, 139, w, 510, '#0b1720');
  label(c, '◈  FLIGHT COMPUTER', x + 18, 164, 11, C.gold);
  rule(c, x + 18, 177, w - 36);
  const site = s.sites.find(site => site.id === s.targetId) || s.sites[1];
  const gap = Math.max(0, distance(s.ship, site) - site.r);
  const nearby = gap <= FLIGHT.scanRange;
  label(c, site.name, x + 18, 209, site.name.length > 16 ? 22 : 27, C.text, 'serif');
  label(c, site.type, x + 18, 231, 10, site.color);
  label(c, `${Math.round(gap)} SU`, x + w - 18, 231, 10, C.muted, 'mono', 'right');
  let caption = site.scanned ? 'SURVEY COMPLETE' : nearby ? 'WITHIN SCANNER RANGE' : 'APPROACH TO ESTABLISH LOCK';
  if (site.kind === 'beacon') caption = s.charted >= 5 ? 'UPLINK AVAILABLE' : 'REQUIRES 5 SURVEYS';
  if (site.kind === 'station') caption = 'SAFE HARBOUR / HOLD E TO DOCK';
  label(c, caption, x + 18, 259, 10, nearby ? C.mint : C.muted);
  bar(c, x + 18, 271, w - 36, site.progress, site.color);
  const message = s.harvesting ? 'Collecting surface reserves…' : site.scanned ? site.effect : site.kind === 'station' || site.kind === 'beacon' ? site.note : `Uncatalogued ${site.type.toLowerCase()}. Survey value: ${site.value} data.`;
  wrap(c, message, x + 18, 294, w - 36, 12, C.muted);
  const buttonText = s.harvesting ? `EXTRACTING ${Math.round(s.harvesting.progress * 100)}%`
    : site.scanned ? (site.fuel || site.ore) && !site.harvested ? '[ E ]  HARVEST RESERVES' : '✓  ADDED TO SECTOR CHART'
    : site.kind === 'station' ? '[ E ]  REFUEL & REPAIR'
    : s.scanning ? `SCANNING  ${Math.min(100, Math.floor(site.progress * 100))}%` : '[ SPACE ]  HOLD TO SCAN';
  panel(c, x + 18, 344, w - 36, 35, nearby ? '#132d31' : '#101f29', nearby ? '#41645f' : C.line);
  label(c, buttonText, x + w / 2, 366, 11, nearby ? C.mint : C.faint, 'mono', 'center');
  label(c, 'DISCOVERY LOG', x + 18, 406, 12, C.text, 'sans');
  label(c, `${s.charted.toString().padStart(2, '0')} FINDS`, x + w - 18, 406, 9, C.muted, 'mono', 'right');
  rule(c, x + 18, 418, w - 36);
  const entries = s.log.slice(0, 3);
  entries.forEach((entry, i) => {
    const yy = 440 + i * 65, color = C[entry.color] || C.mint;
    c.fillStyle = color; c.fillRect(x + 18, yy - 8, 3, 29);
    label(c, clock(entry.time), x + 30, yy, 9, C.faint);
    label(c, entry.value, x + w - 18, yy, 9, color, 'mono', 'right');
    label(c, entry.title, x + 30, yy + 19, 12, C.text, 'sans');
    label(c, entry.detail.length > 30 ? entry.detail.slice(0, 28) + '…' : entry.detail, x + 30, yy + 35, 10, C.muted);
  });
  rule(c, x + 18, 624, w - 36);
  label(c, `${s.data} DATA`, x + 18, 642, 11, C.mint);
  label(c, s.upgrades.shield ? 'SHIELD ONLINE' : 'FIELD SHIELD —', x + w - 18, 642, 9, s.upgrades.shield ? C.cyan : C.faint, 'mono', 'right');
}

export function drawMiniMap(c, s, camera) {
  const x = 43, y = 513, w = 174, h = 117;
  panel(c, x, y, w, h, '#09151de8', '#314750');
  label(c, 'SECTOR 07 / REACH', x + 10, y + 16, 9, C.muted);
  const sx = (w - 22) / SECTOR.width, sy = (h - 37) / SECTOR.height;
  c.save(); c.translate(x + 11, y + 28);
  c.strokeStyle = '#304953'; c.lineWidth = 0.6;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(i * 38, 0); c.lineTo(i * 38, 80); c.stroke(); }
  for (const site of s.sites) {
    c.fillStyle = site.scanned ? C.mint : site.color;
    c.beginPath(); c.arc(site.x * sx, site.y * sy, site.kind === 'ringed' ? 3.5 : 2.2, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = '#99cbb76b';
  c.strokeRect((camera.x - MAP.w / camera.zoom / 2) * sx, (camera.y - MAP.h / camera.zoom / 2) * sy,
    Math.min(152, MAP.w / camera.zoom * sx), Math.min(80, MAP.h / camera.zoom * sy));
  c.fillStyle = '#f5ecd2'; c.fillRect(s.ship.x * sx - 2, s.ship.y * sy - 2, 4, 4);
  c.restore();
}

export function drawNotice(c, s) {
  if (!s.notice) return;
  const n = s.notice;
  c.save(); c.globalAlpha = Math.min(1, n.life);
  panel(c, 44, 158, 495, 80, '#0b1c24f2', '#47645e');
  c.fillStyle = n.color; c.fillRect(44, 158, 3, 80);
  label(c, `DISCOVERY / ${n.site.toUpperCase()}`, 62, 179, 10, n.color);
  label(c, n.title, 62, 208, 25, C.text, 'serif');
  label(c, '+ SURVEY DATA ARCHIVED', 62, 227, 9, C.muted);
  c.restore();
}

export function drawFlightHint(c, s) {
  if (s.fuel < 5) {
    panel(c, 254, 586, 678, 44, '#2b1b20ee', '#9c5c53');
    label(c, 'FUEL CRITICAL  ·  T: rescue tow costs 55 s + 45 ore', 593, 613, 13, C.danger, 'mono', 'center');
  } else if (s.scanning) {
    const target = s.sites.find(site => site.id === s.targetId);
    panel(c, 274, 583, 641, 48, '#0a1c25ee', '#3e6866');
    label(c, '◉  ARRAY LOCKED', 293, 604, 11, C.mint);
    label(c, `Reading ${target.name} · keep holding scan`, 293, 621, 11, C.muted);
    label(c, `${Math.min(100, Math.floor(target.progress * 100))}%`, 892, 614, 25, C.mint, 'mono', 'right');
    bar(c, 493, 601, 290, target.progress, C.mint);
  } else {
    label(c, `SURVEYOR / KITE-07     DRIFT ${Math.round(Math.hypot(s.ship.vx, s.ship.vy)).toString().padStart(3, '0')} SU/S`, 932, 632, 10, C.muted, 'mono', 'right');
  }
}

export function drawOverlay(c, s, ui) {
  if (ui.screen === 'play') return;
  c.fillStyle = '#041017c7'; c.fillRect(0, 0, 1280, 720);
  if (ui.screen === 'title') {
    panel(c, 180, 113, 920, 498, '#0b1821f5', '#47635e');
    label(c, 'REACH CARTOGRAPHIC SOCIETY  /  FLIGHT BRIEF 07', 232, 157, 11, C.gold);
    label(c, 'Starlight Survey', 229, 232, 66, C.text, 'serif');
    label(c, 'T H E   Q U I E T   R E A C H', 233, 267, 14, C.mint);
    label(c, 'Somewhere out there, someone left a light on.', 233, 315, 21, C.text, 'serif');
    wrap(c, 'Take a small ship into an uncharted sector. Find living worlds, salvage forgotten technology, and bring the map home before the relay window closes.', 233, 348, 700, 14);
    rule(c, 233, 393, 814);
    label(c, '01  FLY', 233, 426, 13, C.gold); label(c, '02  LISTEN', 510, 426, 13, C.gold); label(c, '03  RETURN', 787, 426, 13, C.gold);
    label(c, 'WASD thrust · Shift brake', 233, 452, 12, C.muted);
    label(c, 'Hold Space near a world', 510, 452, 12, C.muted);
    label(c, 'Chart 5 · reach Far Lantern', 787, 452, 12, C.muted);
    label(c, 'E harvests fuel and ore', 233, 474, 12, C.muted);
    label(c, 'Discoveries upgrade your ship', 510, 474, 12, C.muted);
    label(c, '6 minutes. Every burn counts.', 787, 474, 12, C.muted);
    panel(c, 233, 518, 340, 48, '#a2ddc4', '#a2ddc4');
    label(c, 'BEGIN EXPEDITION  →', 403, 549, 16, '#0c242a', 'sans', 'center');
    label(c, 'ENTER / SPACE / CLICK', 608, 548, 11, C.muted);
    label(c, `PERSONAL BEST  ${ui.best || '—'}`, 1047, 590, 10, C.faint, 'mono', 'right');
  } else if (ui.screen === 'paused') {
    panel(c, 385, 236, 510, 242, '#0b1821fa', '#47635e');
    label(c, 'ENGINES IDLE', 640, 276, 11, C.gold, 'mono', 'center');
    label(c, 'The stars can wait.', 640, 332, 40, C.text, 'serif', 'center');
    label(c, 'Expedition paused. Your window is preserved.', 640, 370, 13, C.muted, 'mono', 'center');
    label(c, 'P / ESC / CLICK  TO RESUME', 640, 429, 13, C.mint, 'mono', 'center');
  } else {
    const won = s.status === 'won';
    panel(c, 260, 124, 760, 478, '#0b1821f7', '#59766a');
    label(c, won ? 'TRANSMISSION RECEIVED / EXPEDITION COMPLETE' : 'FLIGHT RECORDER / EXPEDITION ENDED', 640, 166, 12, won ? C.mint : C.danger, 'mono', 'center');
    label(c, won ? 'A little less unknown.' : 'The Reach remembers.', 640, 225, 44, C.text, 'serif', 'center');
    label(c, s.endReason, 640, 260, 13, C.muted, 'mono', 'center');
    const metrics = [[`${s.charted}/6`, 'WORLDS CHARTED'], [String(s.data), 'SURVEY DATA'], [String(s.ore), 'ORE RECOVERED'], [clock(s.elapsed), 'FLIGHT TIME']];
    metrics.forEach(([v, name], i) => {
      label(c, v, 378 + i * 175, 332, 34, i ? C.text : C.mint, 'mono', 'center');
      label(c, name, 378 + i * 175, 358, 10, C.muted, 'mono', 'center');
    });
    rule(c, 309, 387, 662);
    label(c, 'EXPEDITION MERIT', 309, 422, 11, C.gold);
    label(c, String(s.score), 309, 470, 43, C.text);
    label(c, `PERSONAL BEST  ${Math.max(ui.best, s.score)}`, 971, 429, 12, C.mint, 'mono', 'right');
    label(c, won ? 'Quiet places. Extraordinary discoveries.' : 'A different route may tell a different story.', 971, 465, 12, C.muted, 'serif', 'right');
    panel(c, 309, 513, 662, 43, '#183831', '#456e5f');
    label(c, 'R / ENTER / CLICK  —  ANOTHER EXPEDITION', 640, 540, 13, C.mint, 'mono', 'center');
    label(c, 'YOUR SURVEY LOG IS PRESERVED IN THE STARS', 640, 581, 9, C.faint, 'mono', 'center');
  }
}
