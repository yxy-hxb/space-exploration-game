// Original procedural planet surfaces, orbital structures, and the survey ship silhouette.
import { seeded } from './config.js';

const surfaces = new Map();
const TAU = Math.PI * 2;
function disk(c, x, y, r, color) {
  c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function line(c, points, color, width = 1) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
}

function planetSurface(site) {
  if (surfaces.has(site.id)) return surfaces.get(site.id);
  const canvas = document.createElement('canvas');
  canvas.width = 400; canvas.height = 400;
  const c = canvas.getContext('2d');
  const random = seeded(site.name.split('').reduce((sum, ch) => sum * 3 + ch.charCodeAt(0), 17));
  const r = 184;
  c.translate(200, 200);
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  const palette = {
    ocean: ['#96dad0', '#307e87', '#173b50'],
    lava: ['#ffc387', '#995048', '#3b2637'],
    ringed: ['#f5e1b0', '#bb996c', '#675b50'],
    ice: ['#e2f4e9', '#6ca9bd', '#2a5068'],
  }[site.kind];
  const base = c.createLinearGradient(-r, -r, r, r);
  base.addColorStop(0, palette[0]); base.addColorStop(0.48, palette[1]); base.addColorStop(1, palette[2]);
  c.fillStyle = base; c.fillRect(-200, -200, 400, 400);
  if (site.kind === 'ringed') {
    for (let y = -190; y < 200; y += 3) {
      const band = Math.sin(y * 0.083) * 0.5 + Math.sin(y * 0.21) * 0.2;
      c.strokeStyle = band > 0 ? `rgba(255,231,183,${0.08 + band * 0.18})` : `rgba(73,63,69,${-band * 0.25})`;
      c.lineWidth = 3 + random() * 6; c.beginPath();
      for (let x = -205; x <= 205; x += 10) {
        const yy = y + Math.sin(x * 0.016 + y * 0.02) * 7;
        x === -205 ? c.moveTo(x, yy) : c.lineTo(x, yy);
      }
      c.stroke();
    }
    c.save(); c.translate(-54, 55); c.rotate(-0.18);
    for (let i = 18; i > 0; i--) {
      c.strokeStyle = i % 3 ? '#bd9474aa' : '#f2d6a2bb'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(0, 0, i * 2.7, i * 1.07, 0, 0, TAU); c.stroke();
    }
    c.restore();
  } else if (site.kind === 'ocean') {
    for (let n = 0; n < 23; n++) {
      const x = random() * 360 - 180, y = random() * 360 - 180;
      const size = 15 + random() * 42;
      c.fillStyle = n % 3 === 0 ? '#b9c59b99' : '#397e73cc';
      c.beginPath();
      for (let i = 0; i < 15; i++) {
        const a = i / 15 * TAU, v = size * (0.45 + random() * 0.7);
        const px = x + Math.cos(a) * v * 1.5, py = y + Math.sin(a) * v * 0.6;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.closePath(); c.fill();
    }
    for (let n = 0; n < 46; n++) {
      const y = random() * 360 - 180, x = random() * 330 - 165;
      c.strokeStyle = '#e0f2de44'; c.lineWidth = 2 + random() * 5;
      c.beginPath(); c.ellipse(x, y, 20 + random() * 50, 4 + random() * 9, -0.12, 3.1, 5.5); c.stroke();
    }
  } else if (site.kind === 'lava') {
    for (let n = 0; n < 90; n++) {
      const x = random() * 400 - 200, y = random() * 400 - 200, size = random() * 23 + 4;
      disk(c, x, y, size, '#392f3999');
      if (n % 4 === 0) { c.strokeStyle = '#e2a37866'; c.lineWidth = 1; c.stroke(); }
    }
    for (let n = 0; n < 13; n++) {
      let x = random() * 330 - 165, y = random() * 330 - 165;
      const points = [[x, y]];
      for (let i = 0; i < 6; i++) { x += (random() - 0.4) * 35; y += (random() - 0.5) * 37; points.push([x, y]); }
      c.shadowColor = '#ff995e'; c.shadowBlur = 9;
      line(c, points, '#ff9d65', 2.6); c.shadowBlur = 0;
    }
  } else if (site.kind === 'ice') {
    for (let n = 0; n < 65; n++) {
      const x = random() * 400 - 200, y = random() * 400 - 200;
      c.fillStyle = n % 2 ? '#d5f2e936' : '#184d702c';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + random() * 80, y - 20);
      c.lineTo(x + 15, y + 50 + random() * 30); c.closePath(); c.fill();
    }
    for (let n = 0; n < 20; n++) {
      let x = random() * 350 - 175, y = random() * 350 - 175;
      const points = [[x, y]];
      for (let i = 0; i < 5; i++) { x += (random() - 0.45) * 65; y += (random() - 0.5) * 70; points.push([x, y]); }
      line(c, points, '#1b557b99', 3); line(c, points, '#c5f3ed88', 0.9);
    }
  }
  // A soft terminator gives every body a lit limb and a dark hemisphere.
  const shade = c.createRadialGradient(-76, -74, 45, 53, 31, 250);
  shade.addColorStop(0, '#06111b00'); shade.addColorStop(0.52, '#06111b08');
  shade.addColorStop(0.86, '#031019a8'); shade.addColorStop(1, '#020a12ef');
  c.fillStyle = shade; c.fillRect(-200, -200, 400, 400);
  c.restore();
  c.strokeStyle = site.color + '88'; c.lineWidth = 1.7;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  surfaces.set(site.id, canvas);
  return canvas;
}

function drawRings(c, site, front) {
  c.save(); c.rotate(-0.35);
  for (let i = 0; i < 35; i++) {
    if (i === 15 || i === 16 || i === 28) continue;
    const r = site.r * (1.25 + i * 0.021);
    c.lineWidth = site.r * 0.018;
    c.strokeStyle = i % 4 ? '#c9b79877' : '#fff0c4aa';
    c.beginPath(); c.ellipse(0, 0, r, r * 0.29, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke();
  }
  c.restore();
}

export function drawSite(c, site, time) {
  c.save(); c.translate(site.x, site.y);
  const r = site.r;
  const halo = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.45);
  halo.addColorStop(0, site.color + '18'); halo.addColorStop(1, site.color + '00');
  disk(c, 0, 0, r * 1.45, halo);
  if (['ocean', 'lava', 'ringed', 'ice'].includes(site.kind)) {
    if (site.kind === 'ringed') drawRings(c, site, false);
    c.drawImage(planetSurface(site), -r * 200 / 184, -r * 200 / 184, r * 400 / 184, r * 400 / 184);
    if (site.kind === 'ringed') drawRings(c, site, true);
    if (site.kind === 'ocean') {
      disk(c, r * 1.46, -r * 0.63, r * 0.17, '#70888d');
      disk(c, r * 1.44, -r * 0.65, r * 0.12, '#aebbb0');
    }
  } else if (site.kind === 'anomaly') {
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.4);
    glow.addColorStop(0, '#e8dfef'); glow.addColorStop(0.09, '#c2a6ed');
    glow.addColorStop(0.25, '#8763c57c'); glow.addColorStop(1, '#8660bd00');
    disk(c, 0, 0, r * 1.4, glow);
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = i % 2 ? '#c2b0e999' : '#7e6ab766'; c.lineWidth = 1.4;
      c.beginPath(); c.ellipse(0, 0, r * (0.6 + i * 0.12), r * (0.13 + i * 0.025), time * 0.14 + i * 0.45, 0, TAU); c.stroke();
    }
    c.fillStyle = '#fbf2df'; c.fillRect(-1, -r, 2, r * 2); c.fillRect(-r, -1, r * 2, 2);
  } else if (site.kind === 'station') {
    c.rotate(-0.4);
    c.strokeStyle = '#94bcb4'; c.lineWidth = 4;
    c.beginPath(); c.arc(0, 0, r * 0.85, 0, TAU); c.stroke();
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(i * Math.PI / 2);
      c.fillStyle = '#203e49'; c.strokeStyle = '#9bbfb7'; c.lineWidth = 1.5;
      c.fillRect(10, -7, 34, 14); c.strokeRect(10, -7, 34, 14);
      c.fillStyle = '#95d9c5'; c.fillRect(21, -3, 4, 6); c.restore();
    }
    disk(c, 0, 0, 12, '#d5dfc7'); disk(c, 0, 0, 5, '#5b9f9b');
  } else if (site.kind === 'wreck') {
    c.rotate(0.53);
    c.fillStyle = '#526773'; c.strokeStyle = '#a9b2ad'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-45, -9); c.lineTo(26, -12); c.lineTo(47, 0);
    c.lineTo(22, 11); c.lineTo(-29, 10); c.lineTo(-17, 1); c.closePath(); c.fill(); c.stroke();
    for (const x of [-24, 1, 21]) { c.fillStyle = '#6a816e'; c.fillRect(x, -23, 9, 14); c.fillRect(x, 12, 9, 18); }
    line(c, [[-9, -11], [-2, -3], [-14, 3], [-5, 10]], '#071018', 4);
    disk(c, 10, -3, 3, '#b9d69d'); disk(c, -57, 17, 3, '#6c7b7b'); disk(c, 50, -24, 2, '#9d9990');
  } else {
    c.rotate(time * 0.15);
    c.strokeStyle = site.color; c.lineWidth = 2;
    for (const radius of [r * 0.7, r * 1.3]) {
      c.beginPath(); c.moveTo(0, -radius); c.lineTo(radius * 0.62, 0);
      c.lineTo(0, radius); c.lineTo(-radius * 0.62, 0); c.closePath(); c.stroke();
    }
    disk(c, 0, 0, 5, '#f5edc9');
  }
  c.restore();
}

export function drawSurveyShip(c, x, y, angle, thrust, time, scale = 1) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(scale, scale);
  if (thrust > 0) {
    const length = 20 + thrust * 18 + Math.sin(time * 47) * 7;
    const glow = c.createLinearGradient(-12, 0, -length - 14, 0);
    glow.addColorStop(0, '#eaf8d9'); glow.addColorStop(0.3, '#8ddccc'); glow.addColorStop(1, '#4cb4b000');
    c.fillStyle = glow; c.beginPath(); c.moveTo(-12, -5); c.lineTo(-length - 14, 0); c.lineTo(-12, 5); c.fill();
    c.fillStyle = '#e5f5d8'; c.fillRect(-19, -2, 10, 4);
  }
  c.shadowColor = '#8bd1c855'; c.shadowBlur = 12;
  c.fillStyle = '#7ab6af'; c.strokeStyle = '#cee7d8'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(3, -5); c.lineTo(-13, -16); c.lineTo(-8, -3);
  c.lineTo(-8, 3); c.lineTo(-13, 16); c.lineTo(3, 5); c.closePath(); c.fill(); c.stroke();
  c.shadowBlur = 0; c.fillStyle = '#ecebcd';
  c.beginPath(); c.moveTo(22, 0); c.lineTo(1, -7); c.lineTo(-14, -4);
  c.lineTo(-11, 0); c.lineTo(-14, 4); c.lineTo(1, 7); c.closePath(); c.fill();
  c.fillStyle = '#294e61'; c.beginPath(); c.moveTo(13, 0); c.lineTo(2, -3); c.lineTo(2, 3); c.closePath(); c.fill();
  c.fillStyle = '#e4ad68'; c.fillRect(-6, -4, 3, 8);
  c.fillStyle = '#b9f0cf'; c.fillRect(-11, -14, 3, 2); c.fillRect(-11, 12, 3, 2);
  c.restore();
}
