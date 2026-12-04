// The sector viewport: parallax stars, navigation chart, weather, bodies, and flight effects.
import { VIEW, MAP, SECTOR, HAZARD, COLORS as C, FLIGHT, clamp, seeded, distance } from './config.js';
import { drawSite, drawSurveyShip } from './planet-art.js';
import { label, panel, drawInstruments, drawComputer, drawMiniMap, drawNotice, drawFlightHint, drawOverlay } from './interface.js';

export function createRenderer(canvas, seed = 1) {
  const c = canvas.getContext('2d', { alpha: false });
  const random = seeded(seed + 400);
  const stars = Array.from({ length: 750 }, () => ({ x: random() * 2300, y: random() * 1400,
    r: random() < 0.93 ? 0.45 + random() * 0.7 : 1.5, alpha: 0.18 + random() * 0.6,
    color: random() < 0.2 ? '#e5cb9a' : '#b8d2d8' }));
  const dust = Array.from({ length: 170 }, () => ({ x: 1190 + random() * 250,
    y: 390 + random() * 530, size: 1 + random() * 3, a: random() }));
  const camera = { x: 620, y: 655, zoom: 0.68, wantedZoom: 0.68, overview: false };
  const layout = { scale: 1, x: 0, y: 0 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    layout.scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    layout.x = (canvas.width - VIEW.width * layout.scale) / 2;
    layout.y = (canvas.height - VIEW.height * layout.scale) / 2;
  }
  const project = point => ({ x: MAP.x + MAP.w / 2 + (point.x - camera.x) * camera.zoom,
    y: MAP.y + MAP.h / 2 + (point.y - camera.y) * camera.zoom });
  function updateCamera(s, dt = 1 / 60, instant = false) {
    const target = s.sites.find(site => site.id === s.targetId);
    let tx = s.ship.x + s.ship.vx * 0.55, ty = s.ship.y + s.ship.vy * 0.55;
    if (target && distance(s.ship, target) < 450) {
      tx += (target.x - s.ship.x) * 0.32;
      ty += (target.y - s.ship.y) * 0.32;
    }
    const zoom = camera.overview ? 0.442 : camera.wantedZoom;
    if (camera.overview) { tx = SECTOR.width / 2; ty = SECTOR.height / 2; }
    else {
      tx = clamp(tx, MAP.w / zoom / 2 - 70, SECTOR.width - MAP.w / zoom / 2 + 70);
      ty = clamp(ty, MAP.h / zoom / 2 - 45, SECTOR.height - MAP.h / zoom / 2 + 45);
    }
    const k = instant ? 1 : 1 - Math.exp(-dt * 3.5);
    camera.x += (tx - camera.x) * k; camera.y += (ty - camera.y) * k; camera.zoom += (zoom - camera.zoom) * k;
  }
  function nebula(x, y, radius, color) {
    const p = project({ x, y });
    const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * camera.zoom);
    glow.addColorStop(0, color); glow.addColorStop(1, '#07101800');
    c.fillStyle = glow; c.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  }
  function backdrop(s) {
    c.fillStyle = '#08131d'; c.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
    nebula(1100, 470, 650, '#405b682c'); nebula(1500, 810, 480, '#56435f29');
    nebula(430, 800, 510, '#1b655b20'); nebula(580, 160, 370, '#7255491c');
    for (const star of stars) {
      const x = MAP.x + ((star.x - camera.x * 0.3 + 3000) % 1900) / 1900 * MAP.w;
      const y = MAP.y + ((star.y - camera.y * 0.3 + 2200) % 1100) / 1100 * MAP.h;
      c.globalAlpha = star.alpha; c.fillStyle = star.color;
      c.beginPath(); c.arc(x, y, star.r, 0, Math.PI * 2); c.fill();
      if (star.r > 1.4) {
        c.globalAlpha = star.alpha * 0.35; c.fillRect(x - 4, y - 0.3, 8, 0.6); c.fillRect(x - 0.3, y - 4, 0.6, 8);
      }
    }
    c.globalAlpha = 1;
    c.strokeStyle = '#7bada30e'; c.lineWidth = 1;
    const startX = Math.floor((camera.x - MAP.w / camera.zoom / 2) / 160) * 160;
    const startY = Math.floor((camera.y - MAP.h / camera.zoom / 2) / 160) * 160;
    for (let x = startX; x < camera.x + MAP.w / camera.zoom / 2; x += 160) {
      const p = project({ x, y: 0 }); c.beginPath(); c.moveTo(p.x, MAP.y); c.lineTo(p.x, MAP.y + MAP.h); c.stroke();
    }
    for (let y = startY; y < camera.y + MAP.h / camera.zoom / 2; y += 160) {
      const p = project({ x: 0, y }); c.beginPath(); c.moveTo(MAP.x, p.y); c.lineTo(MAP.x + MAP.w, p.y); c.stroke();
    }
    label(c, 'QUIET REACH', MAP.x + 24, MAP.y + 29, 11, '#718d995c');
    label(c, 'PERSEID ARM / UNCHARTED TERRITORY', MAP.x + 24, MAP.y + 47, 8, '#718d994d');
    label(c, camera.overview ? 'SECTOR OVERVIEW  /  TAB TO FOLLOW' : 'LOCAL CHART  /  TAB FOR SECTOR', MAP.x + MAP.w - 18, MAP.y + 23, 9, C.faint, 'mono', 'right');
  }
  function drawWeather(s) {
    c.save(); c.translate(HAZARD.x, HAZARD.y); c.rotate(-0.27);
    const glow = c.createRadialGradient(0, 0, 15, 0, 0, HAZARD.ry);
    glow.addColorStop(0, s.storm ? '#9b6b5822' : '#5974800a'); glow.addColorStop(1, '#ad7a5700');
    c.fillStyle = glow; c.beginPath(); c.ellipse(0, 0, HAZARD.rx, HAZARD.ry, 0, 0, Math.PI * 2); c.fill();
    c.setLineDash([7, 11]); c.strokeStyle = s.storm ? '#ce9d6844' : '#9cbaad25'; c.lineWidth = 1;
    c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 9; i++) {
      const y = -150 + i * 37;
      c.strokeStyle = s.storm ? '#b494732b' : '#94b8ab14'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-65, y); c.bezierCurveTo(-5, y - 45, 35, y + 35, 95, y - 5); c.stroke();
    }
    c.restore();
    for (const rock of dust) {
      c.fillStyle = `rgba(156,149,127,${0.12 + rock.a * 0.3})`;
      c.beginPath(); c.ellipse(rock.x, rock.y, rock.size * 1.4, rock.size, rock.a * 6, 0, Math.PI * 2); c.fill();
    }
  }
  function chartLines(s) {
    c.strokeStyle = '#9ed7bd42'; c.lineWidth = 1 / camera.zoom;
    if (s.route.length > 1) {
      c.setLineDash([3 / camera.zoom, 7 / camera.zoom]); c.beginPath();
      s.route.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.setLineDash([]);
    }
    const selected = s.sites.find(site => site.id === s.selectedId);
    if (selected) {
      c.strokeStyle = '#b9d3bc4a'; c.setLineDash([2 / camera.zoom, 8 / camera.zoom]);
      c.beginPath(); c.moveTo(s.ship.x, s.ship.y); c.lineTo(selected.x, selected.y); c.stroke(); c.setLineDash([]);
    }
    if (s.trail.length > 1) {
      c.strokeStyle = '#8bd1c84a'; c.lineWidth = 1.3 / camera.zoom;
      c.beginPath(); s.trail.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
    }
    for (const site of s.sites) {
      if (['station', 'wreck', 'beacon', 'anomaly'].includes(site.kind)) continue;
      c.strokeStyle = '#9bbaa21b'; c.lineWidth = 0.7 / camera.zoom; c.setLineDash([3, 9]);
      c.beginPath(); c.ellipse(site.x, site.y, site.r * 2.5 + 25, site.r * 1.7 + 20, -0.35, 0.05, 5.4); c.stroke(); c.setLineDash([]);
    }
  }
  function scanner(s) {
    const site = s.sites.find(site => site.id === s.targetId);
    if (!site || distance(s.ship, site) - site.r > FLIGHT.scanRange) return;
    const r = site.r + 24;
    c.strokeStyle = '#9be2cc66'; c.lineWidth = 1.1 / camera.zoom;
    c.setLineDash([4 / camera.zoom, 10 / camera.zoom]); c.beginPath(); c.arc(site.x, site.y, r, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    if (s.scanning || site.progress > 0 && !site.scanned) {
      c.strokeStyle = '#a5ead3'; c.lineWidth = 3 / camera.zoom;
      c.beginPath(); c.arc(site.x, site.y, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, site.progress) * Math.PI * 2); c.stroke();
      if (s.scanning) {
        const a = s.elapsed * 2, rr = r + 4;
        c.fillStyle = '#a5ead320'; c.beginPath(); c.moveTo(site.x, site.y); c.arc(site.x, site.y, rr, a, a + 0.4); c.closePath(); c.fill();
        c.strokeStyle = '#a5ead38c'; c.lineWidth = 1 / camera.zoom;
        c.beginPath(); c.moveTo(s.ship.x, s.ship.y); c.lineTo(site.x, site.y); c.stroke();
      }
    }
    if (s.scanPulse > 0 && site.scanned) {
      c.globalAlpha = s.scanPulse; c.strokeStyle = site.color;
      c.beginPath(); c.arc(site.x, site.y, r + (1 - s.scanPulse) * 120, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
    }
  }
  function siteLabels(s) {
    for (const site of s.sites) {
      const p = project(site), radius = site.r * camera.zoom;
      if (p.x < MAP.x - 30 || p.x > MAP.x + MAP.w + 30 || p.y < MAP.y - 30 || p.y > MAP.y + MAP.h + 20) continue;
      let lx = p.x, ly = p.y + radius + (site.kind === 'ringed' ? 23 : 20);
      if (site.kind === 'wreck' || site.kind === 'station' || site.kind === 'beacon') ly += 9;
      const isTarget = site.id === s.targetId;
      c.shadowColor = '#071018'; c.shadowBlur = 8;
      label(c, `${site.scanned ? '✓ ' : ''}${site.name}`, lx, ly, isTarget ? 18 : 15, isTarget ? C.text : '#bccac3', 'serif', 'center');
      label(c, site.scanned ? `${site.value} DATA / CHARTED` : site.kind === 'beacon' ? 'TRANSMISSION RELAY' : site.type,
        lx, ly + 16, 8, site.scanned ? C.mint : site.color, 'mono', 'center');
      c.shadowBlur = 0;
    }
    const p = project({ x: HAZARD.x, y: HAZARD.y + HAZARD.ry + 30 });
    label(c, s.storm ? '△  ION TIDE / ACTIVE' : 'ION TIDE / RECEDING', p.x, p.y, 9, s.storm ? '#c19c77' : C.muted, 'mono', 'center');
    const goal = s.sites.find(site => site.id === s.selectedId), g = project(goal);
    if (g.x < MAP.x + 24 || g.x > MAP.x + MAP.w - 24 || g.y < MAP.y + 24 || g.y > MAP.y + MAP.h - 24) {
      const x = clamp(g.x, MAP.x + 72, MAP.x + MAP.w - 72), y = clamp(g.y, MAP.y + 80, MAP.y + MAP.h - 60);
      label(c, `◇ ${goal.name}`, x, y, 12, goal.color, 'mono', 'center');
      label(c, `${Math.round(distance(s.ship, goal))} SU`, x, y + 17, 9, C.muted, 'mono', 'center');
    }
  }
  function draw(s, ui) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = C.void; c.fillRect(0, 0, canvas.width, canvas.height);
    c.setTransform(layout.scale, 0, 0, layout.scale, layout.x, layout.y);
    c.save(); c.beginPath(); c.rect(MAP.x, MAP.y, MAP.w, MAP.h); c.clip();
    backdrop(s);
    c.save(); c.translate(MAP.x + MAP.w / 2, MAP.y + MAP.h / 2); c.scale(camera.zoom, camera.zoom); c.translate(-camera.x, -camera.y);
    chartLines(s); drawWeather(s);
    for (const site of s.sites) drawSite(c, site, s.elapsed);
    scanner(s);
    for (const particle of s.particles) {
      c.globalAlpha = particle.life / particle.max; c.fillStyle = particle.color;
      c.beginPath(); c.arc(particle.x, particle.y, 2 / camera.zoom, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1; c.restore();
    siteLabels(s);
    const ship = project(s.ship);
    c.strokeStyle = '#9be2cc4a'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(ship.x, ship.y); c.lineTo(ship.x + s.ship.vx * camera.zoom * 0.7, ship.y + s.ship.vy * camera.zoom * 0.7); c.stroke();
    drawSurveyShip(c, ship.x, ship.y, s.ship.angle, s.ship.thrust, s.elapsed, 0.85);
    c.strokeStyle = '#dce1c45e'; c.lineWidth = 0.7;
    c.beginPath(); c.arc(ship.x, ship.y, 27, 0.3, 1.3); c.arc(ship.x, ship.y, 27, 3.4, 4.4); c.stroke();
    label(c, 'KITE-07', ship.x, ship.y + 42, 8, C.mint, 'mono', 'center');
    drawMiniMap(c, s, camera); drawNotice(c, s); drawFlightHint(c, s);
    if (s.damageFlash > 0) { c.fillStyle = `rgba(230,104,84,${s.damageFlash * 0.15})`; c.fillRect(MAP.x, MAP.y, MAP.w, MAP.h); }
    c.restore();
    c.strokeStyle = '#29414b'; c.lineWidth = 1; c.strokeRect(MAP.x + 0.5, MAP.y + 0.5, MAP.w - 1, MAP.h - 1);
    drawInstruments(c, s, ui); drawComputer(c, s); drawOverlay(c, s, ui);
  }
  function hitSite(x, y, state) {
    if (x < MAP.x || x > MAP.x + MAP.w || y < MAP.y || y > MAP.y + MAP.h) return null;
    let best = null, closest = Infinity;
    for (const site of state.sites) {
      const p = project(site), d = Math.hypot(p.x - x, p.y - y);
      if (d < Math.max(22, site.r * camera.zoom + 16) && d < closest) { best = site.id; closest = d; }
    }
    return best;
  }
  resize(); window.addEventListener('resize', resize);
  return { draw, camera, updateCamera, project, hitSite, zoom(amount) {
    camera.overview = false; camera.wantedZoom = clamp(camera.wantedZoom + amount * 0.1, 0.44, 1.15);
  } };
}
