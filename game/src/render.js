// Rendering: a chase / cockpit view over the dawn valley, projected by hand
// on a 2D canvas — sky, terrain mesh, river, airfield, rings, the Emberwing
// herself, and a lit instrument panel with altitude, speed and heading.

import { VIEW, PALETTE, FONT, FONT_MONO } from './config.js';
import { terrainHeight, terrainColour, RINGS, RUNWAY, HANGARS, LIGHTHOUSE, headingName } from './world.js';

const W = VIEW.width;
const H = VIEW.height;

export function makeCamera(flight, cockpit) {
  const fwd = { x: Math.sin(flight.heading), y: flight.pitch * 0.34, z: Math.cos(flight.heading) };
  const len = Math.hypot(fwd.x, fwd.y, fwd.z);
  fwd.x /= len; fwd.y /= len; fwd.z /= len;
  const right = { x: fwd.z, y: 0, z: -fwd.x };
  const up = {
    x: fwd.y * right.z - fwd.z * right.y,
    y: fwd.z * right.x - fwd.x * right.z,
    z: fwd.x * right.y - fwd.y * right.x,
  };
  const back = cockpit ? -6 : 38;
  const lift = cockpit ? 3 : 17;
  return {
    pos: {
      x: flight.x - fwd.x * back,
      y: flight.y - fwd.y * back + lift,
      z: flight.z - fwd.z * back,
    },
    fwd, right, up,
    horizon: H * 0.385 - flight.pitch * 80,
  };
}

function project(cam, x, y, z) {
  const dx = x - cam.pos.x;
  const dy = y - cam.pos.y;
  const dz = z - cam.pos.z;
  const cz = dx * cam.fwd.x + dy * cam.fwd.y + dz * cam.fwd.z;
  if (cz < 3) return null;
  const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
  return {
    x: W / 2 + (cx / cz) * VIEW.focal,
    y: cam.horizon - (cy / cz) * VIEW.focal,
    depth: cz,
    scale: VIEW.focal / cz,
  };
}

function poly(ctx, points, fill) {
  if (points.some((p) => !p)) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, cam.horizon + 70);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.45, PALETTE.skyMid);
  grad.addColorStop(0.78, PALETTE.skyLow);
  grad.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // The rising sun, fixed in the east-north-east so it swings as you turn.
  const sun = project(cam, cam.pos.x + 2600, 420, cam.pos.z + 5200);
  if (sun) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 10, sun.x, sun.y, 340);
    glow.addColorStop(0, 'rgba(255,217,160,0.95)');
    glow.addColorStop(0.25, 'rgba(255,170,110,0.45)');
    glow.addColorStop(1, 'rgba(255,150,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 360, sun.y - 360, 720, 720);
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 46, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sun;
    ctx.fill();
  }

  // Dawn clouds: flat-bottomed puffs drifting slowly east.
  for (let i = 0; i < 26; i++) {
    const dist = 700 + ((i * 389) % 1900);
    const lat = (((i * 613) % 2400) - 1200) + Math.sin(time * 0.05 + i) * 30;
    const cx = cam.pos.x + cam.fwd.x * dist + cam.right.x * lat;
    const cz = cam.pos.z + cam.fwd.z * dist + cam.right.z * lat;
    const p = project(cam, cx, 560 + (i % 5) * 60, cz);
    if (!p || p.x < -260 || p.x > W + 260) continue;
    const s = Math.min(150, p.scale * 60);
    ctx.fillStyle = PALETTE.cloudShadow;
    ellipse(ctx, p.x, p.y + s * 0.16, s * 1.5, s * 0.34);
    ctx.fillStyle = PALETTE.cloud;
    ellipse(ctx, p.x - s * 0.5, p.y, s * 0.85, s * 0.4);
    ellipse(ctx, p.x + s * 0.25, p.y - s * 0.18, s, s * 0.5);
    ellipse(ctx, p.x + s * 0.85, p.y, s * 0.7, s * 0.36);
  }
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTerrain(ctx, cam) {
  // A mesh of quads in camera space, far rows first. Lateral extent grows
  // with distance so the valley fills the frame to the horizon.
  const rows = [];
  let d = 20;
  while (d < 2500) {
    rows.push(d);
    d *= 1.14;
  }
  const cols = 17;
  const grid = rows.map((dist) => {
    const halfWidth = dist * 1.02 + 50;
    const row = [];
    for (let c = 0; c < cols; c++) {
      const lat = -halfWidth + (2 * halfWidth * c) / (cols - 1);
      const x = cam.pos.x + cam.fwd.x * dist + cam.right.x * lat;
      const z = cam.pos.z + cam.fwd.z * dist + cam.right.z * lat;
      const h = terrainHeight(x, z);
      row.push({ x, z, h, p: project(cam, x, h, z) });
    }
    return row;
  });
  for (let r = grid.length - 2; r >= 0; r--) {
    for (let c = 0; c < cols - 1; c++) {
      const a = grid[r][c];
      const b = grid[r][c + 1];
      const e = grid[r + 1][c + 1];
      const g = grid[r + 1][c];
      const midH = (a.h + b.h + e.h + g.h) / 4;
      const colour = terrainColour((a.x + e.x) / 2, (a.z + e.z) / 2, midH, PALETTE);
      poly(ctx, [a.p, b.p, e.p, g.p], shade(colour, r / grid.length));
    }
  }
}

function shade(hex, t) {
  // Distance haze toward the dawn horizon colour.
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const k = Math.min(0.55, t * t * 0.62);
  const mix = (v, target) => Math.round(v + (target - v) * k);
  return `rgb(${mix(r, 240)},${mix(g, 178)},${mix(b, 138)})`;
}

function drawAirfield(ctx, cam) {
  const hw = RUNWAY.width / 2;
  const segments = 14;
  for (let i = segments - 1; i >= 0; i--) {
    const z0 = RUNWAY.zNear + ((RUNWAY.zFar - RUNWAY.zNear) * i) / segments;
    const z1 = RUNWAY.zNear + ((RUNWAY.zFar - RUNWAY.zNear) * (i + 1)) / segments;
    poly(ctx, [
      project(cam, -hw, 7, z0), project(cam, hw, 7, z0),
      project(cam, hw, 7, z1), project(cam, -hw, 7, z1),
    ], PALETTE.runway);
    if (i % 2 === 0) {
      poly(ctx, [
        project(cam, -1.2, 7.4, z0 + 8), project(cam, 1.2, 7.4, z0 + 8),
        project(cam, 1.2, 7.4, z0 + 24), project(cam, -1.2, 7.4, z0 + 24),
      ], PALETTE.runwayMark);
    }
  }
  // Threshold lights.
  for (const z of [RUNWAY.zNear, RUNWAY.zFar]) {
    for (const x of [-hw, hw]) {
      const p = project(cam, x, 10, z);
      if (!p) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, p.scale * 1.6), 0, Math.PI * 2);
      ctx.fillStyle = '#ffd76a';
      ctx.fill();
    }
  }
  for (const hangar of HANGARS) drawBox(ctx, cam, hangar, '#8a5a44', '#5e3d2e');
}

function drawBox(ctx, cam, box, wall, roof) {
  const { x, z, w, d, h } = box;
  const base = terrainHeight(x, z);
  const corners = [
    [x - w / 2, z - d / 2], [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2], [x - w / 2, z + d / 2],
  ];
  const top = corners.map(([cx, cz]) => project(cam, cx, base + h, cz));
  const bottom = corners.map(([cx, cz]) => project(cam, cx, base, cz));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    poly(ctx, [bottom[i], bottom[j], top[j], top[i]], i % 2 ? wall : shade(wall, 0.18));
  }
  poly(ctx, top, roof);
}

function drawLighthouse(ctx, cam, time) {
  const base = terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.z);
  const foot = project(cam, LIGHTHOUSE.x, base, LIGHTHOUSE.z);
  const top = project(cam, LIGHTHOUSE.x, base + 92, LIGHTHOUSE.z);
  if (!foot || !top) return;
  const w = Math.max(3, foot.scale * 11);
  for (let i = 0; i < 4; i++) {
    const y0 = foot.y + (top.y - foot.y) * (i / 4);
    const y1 = foot.y + (top.y - foot.y) * ((i + 1) / 4);
    const w0 = w * (1 - i * 0.09);
    const w1 = w * (1 - (i + 1) * 0.09);
    ctx.beginPath();
    ctx.moveTo(foot.x - w0, y0);
    ctx.lineTo(foot.x + w0, y0);
    ctx.lineTo(foot.x + w1, y1);
    ctx.lineTo(foot.x - w1, y1);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#f2ead8' : PALETTE.hull;
    ctx.fill();
  }
  const beam = 0.5 + 0.5 * Math.sin(time * 1.4);
  const glow = ctx.createRadialGradient(top.x, top.y, 2, top.x, top.y, 90 * beam + 20);
  glow.addColorStop(0, 'rgba(255,240,190,0.9)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(top.x - 120, top.y - 120, 240, 240);
}

function drawRings(ctx, cam, nextIndex, time) {
  // Far rings first so the golden next ring draws over them.
  const order = RINGS.map((ring, i) => ({ ring, i, p: project(cam, ring.x, ring.y, ring.z) }))
    .filter((e) => e.p)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { ring, i } of order) {
    const done = i < nextIndex;
    const isNext = i === nextIndex;
    const colour = done ? PALETTE.ringDone : isNext ? PALETTE.ringNext : PALETTE.ringLater;
    const pulse = isNext ? 1 + Math.sin(time * 4) * 0.045 : 1;
    ctx.beginPath();
    let started = false;
    for (let s = 0; s <= 40; s++) {
      const a = (s / 40) * Math.PI * 2;
      // Rings hang facing the approaching pilot, like course gates.
      const p = project(
        cam,
        ring.x + (cam.right.x * Math.cos(a) + cam.up.x * Math.sin(a)) * ring.r * pulse,
        ring.y + (cam.right.y * Math.cos(a) + cam.up.y * Math.sin(a)) * ring.r * pulse,
        ring.z + (cam.right.z * Math.cos(a) + cam.up.z * Math.sin(a)) * ring.r * pulse,
      );
      if (!p) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; }
      else ctx.lineTo(p.x, p.y);
    }
    const centre = project(cam, ring.x, ring.y, ring.z);
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(2, (centre ? centre.scale : 1) * (isNext ? 3.4 : 2.2));
    ctx.shadowColor = colour;
    ctx.shadowBlur = isNext ? 22 : 8;
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (isNext && centre && centre.depth > 120) {
      ctx.fillStyle = PALETTE.ringNext;
      ctx.font = `700 ${Math.max(15, Math.min(30, centre.scale * 9))}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('▼', centre.x, centre.y - ring.r * centre.scale - 14);
    }
  }
}

/** The Emberwing herself, drawn from behind and above, banking with roll. */
function drawPlane(ctx, flight, time) {
  const cx = W / 2;
  const cy = H * 0.62 - flight.pitch * 26;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(flight.roll * 0.62);
  const s = 1.55;

  // Exhaust wisps.
  ctx.fillStyle = 'rgba(247,239,226,0.35)';
  for (let i = 0; i < 5; i++) {
    const t = ((time * 2.2 + i * 0.2) % 1);
    ellipse(ctx, Math.sin(i * 7 + time * 9) * 8, 58 * s + t * 66, 7 + t * 15, 5 + t * 9);
  }

  // Wings with dawn stripes.
  wing(ctx, s, -1);
  wing(ctx, s, 1);
  // Tailplane and fin.
  ctx.fillStyle = PALETTE.hull;
  poly2(ctx, [[-52, 44], [52, 44], [40, 58], [-40, 58]], s);
  ctx.beginPath();
  ctx.moveTo(0, 30 * s);
  ctx.lineTo(0, -2 * s);
  ctx.lineTo(16 * s, 40 * s);
  ctx.closePath();
  ctx.fillStyle = PALETTE.hullStripe;
  ctx.fill();
  // Fuselage.
  const body = ctx.createLinearGradient(0, -70 * s, 0, 62 * s);
  body.addColorStop(0, '#e0604f');
  body.addColorStop(0.55, PALETTE.hull);
  body.addColorStop(1, '#93322c');
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 21 * s, 66 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  // Canopy with a lit glint.
  ctx.beginPath();
  ctx.ellipse(0, -22 * s, 13 * s, 26 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.canopy;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4 * s, -32 * s, 5 * s, 12 * s, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();
  // Propeller blur at the nose.
  ctx.beginPath();
  ctx.ellipse(0, -68 * s, 52 * s, 7 * s, Math.sin(time * 40) * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(40,32,44,0.4)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -68 * s, 7 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#2c2434';
  ctx.fill();
  ctx.restore();
}

function wing(ctx, s, side) {
  ctx.beginPath();
  ctx.moveTo(side * 10 * s, -6 * s);
  ctx.lineTo(side * 168 * s, 22 * s);
  ctx.lineTo(side * 172 * s, 38 * s);
  ctx.lineTo(side * 12 * s, 22 * s);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, side * 172 * s, 0);
  grad.addColorStop(0, PALETTE.hull);
  grad.addColorStop(1, '#a83a34');
  ctx.fillStyle = grad;
  ctx.fill();
  // Cream stripe and roundel.
  ctx.beginPath();
  ctx.moveTo(side * 118 * s, 13 * s);
  ctx.lineTo(side * 140 * s, 17 * s);
  ctx.lineTo(side * 141 * s, 31 * s);
  ctx.lineTo(side * 119 * s, 27 * s);
  ctx.closePath();
  ctx.fillStyle = PALETTE.hullStripe;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(side * 84 * s, 14 * s, 11 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#f7efe2';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(side * 84 * s, 14 * s, 6.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#2e6f8e';
  ctx.fill();
}

function poly2(ctx, points, s) {
  ctx.beginPath();
  ctx.moveTo(points[0][0] * s, points[0][1] * s);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0] * s, points[i][1] * s);
  ctx.closePath();
  ctx.fill();
}

function drawCockpitFrame(ctx, flight) {
  // Canopy pillars and a glareshield; the instruments sit below.
  ctx.fillStyle = '#241d31';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H * 0.34);
  ctx.quadraticCurveTo(W * 0.16, H * 0.62, W * 0.24, H);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, H);
  ctx.lineTo(W, H * 0.34);
  ctx.quadraticCurveTo(W * 0.84, H * 0.62, W * 0.76, H);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, 44);
  ctx.quadraticCurveTo(W / 2, 96, 0, 44);
  ctx.closePath();
  ctx.fill();
  // Gunsight ring.
  ctx.strokeStyle = 'rgba(143,227,168,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.42, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 52, H * 0.42);
  ctx.lineTo(W / 2 + 52, H * 0.42);
  ctx.moveTo(W / 2, H * 0.42 - 52);
  ctx.lineTo(W / 2, H * 0.42 + 52);
  ctx.stroke();
}

function gauge(ctx, x, y, r, label, value, unit, frac, warn) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#171326';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = warn ? PALETTE.warn : PALETTE.panelEdge;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.strokeStyle = PALETTE.muted;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.min(1, Math.max(0, frac)) * Math.PI * 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12));
  ctx.strokeStyle = warn ? PALETTE.warn : '#ffd76a';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 ${r * 0.42}px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(value, x, y + r * 0.52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 ${r * 0.26}px ${FONT}`;
  ctx.fillText(`${label} ${unit}`, x, y + r * 0.82);
}

function bar(ctx, x, y, w, label, frac, colour) {
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = frac < 0.25 ? PALETTE.warn : colour;
  ctx.fillRect(x, y, w * Math.min(1, Math.max(0, frac)), 10);
}

export function drawHud(ctx, state) {
  const { flight, mission, score, timeLeft, banner } = state;
  const heading = headingName(flight.heading);
  const altitudeFt = Math.round(flight.y * 3.28);

  // Compass tape across the top.
  ctx.fillStyle = 'rgba(24,20,38,0.55)';
  ctx.fillRect(W / 2 - 260, 14, 520, 40);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(W / 2 - 260, 14, 520, 40);
  const tapeStart = Math.floor((heading.deg - 60) / 15) * 15;
  for (let abs = tapeStart; abs <= heading.deg + 60; abs += 15) {
    const d = abs - heading.deg;
    const deg = ((abs % 360) + 360) % 360;
    const x = W / 2 + d * 4;
    ctx.fillStyle = d === 0 ? '#ffd76a' : PALETTE.text;
    ctx.font = `700 ${d % 45 === 0 ? 19 : 13}px ${FONT}`;
    ctx.textAlign = 'center';
    const label = deg % 45 === 0 ? headingName((deg * Math.PI) / 180).name : String(deg).padStart(3, '0');
    ctx.fillText(label, x, 41);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 56);
  ctx.lineTo(W / 2 + 8, 56);
  ctx.lineTo(W / 2, 66);
  ctx.closePath();
  ctx.fill();

  // Mission card, top left.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 22, 22, 330, 104, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `800 17px ${FONT}`;
  ctx.fillText('EMBERWING DAWN PATROL', 40, 50);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText(mission, 40, 78);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.fillText(`SCORE ${score}    TIME ${formatTime(timeLeft)}`, 40, 104);

  // Instrument panel along the bottom.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, W / 2 - 430, H - 148, 860, 132, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  gauge(ctx, W / 2 - 320, H - 82, 52, 'ALT', String(altitudeFt), 'FT', altitudeFt / 4000, altitudeFt < 260);
  gauge(ctx, W / 2 - 180, H - 82, 52, 'SPEED', String(Math.round(flight.speed)), 'KT', flight.speed / 220, flight.stalled);
  gauge(ctx, W / 2 - 40, H - 82, 52, 'HDG', String(heading.deg).padStart(3, '0'), heading.name, heading.deg / 360, false);
  const vs = Math.round(flight.verticalSpeed * 60);
  gauge(ctx, W / 2 + 100, H - 82, 52, 'V/S', (vs > 0 ? '+' : '') + vs, 'FPM', 0.5 + flight.verticalSpeed / 120, flight.verticalSpeed < -26);
  bar(ctx, W / 2 + 190, H - 112, 190, 'FUEL', flight.fuel, '#8fe3a8');
  bar(ctx, W / 2 + 190, H - 76, 190, 'HULL', flight.hull, '#57d8c9');
  bar(ctx, W / 2 + 190, H - 40, 190, 'THROTTLE', flight.throttle, '#ffc94d');

  if (flight.stalled && !flight.landed && !flight.crashed) {
    ctx.fillStyle = PALETTE.warn;
    ctx.font = `900 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('STALL — NOSE DOWN, POWER ON', W / 2, 130);
  }
  if (banner) {
    ctx.fillStyle = 'rgba(24,20,38,0.72)';
    roundRect(ctx, W / 2 - 330, 108, 660, 54, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = `800 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(banner, W / 2, 144);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Draw one whole frame of the world (HUD is drawn separately). */
export function drawWorld(ctx, state) {
  const { flight, nextRing, time, cockpit } = state;
  const cam = makeCamera(flight, cockpit);
  drawSky(ctx, cam, time);
  drawTerrain(ctx, cam);
  drawAirfield(ctx, cam);
  drawLighthouse(ctx, cam, time);
  drawRings(ctx, cam, nextRing, time);
  if (cockpit) drawCockpitFrame(ctx, flight);
  else drawPlane(ctx, flight, time);
}
