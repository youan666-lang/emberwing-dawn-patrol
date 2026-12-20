// Emberwing Dawn Patrol — game flow: take the dawn patrol through seven
// golden rings over the valley, then bring her home and land on the runway
// before the fuel or the hull gives out.

import { VIEW, PALETTE, FONT } from './config.js';
import { RINGS, RUNWAY, terrainHeight } from './world.js';
import { newFlight, stepFlight } from './flight.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { drawWorld, drawHud, formatTime } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = makeInput(canvas);
const audio = makeAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  mode: 'title', // title | flying | paused | done
  flight: newFlight(),
  nextRing: 0,
  score: 0,
  timeLeft: 300,
  time: 0,
  banner: '',
  bannerUntil: 0,
  cockpit: false,
  outcome: '',
  scrapeCooldown: 0,
};

function reset() {
  state.mode = 'flying';
  state.flight = newFlight();
  state.nextRing = 0;
  state.score = 0;
  state.timeLeft = 300;
  state.banner = 'Thread the golden rings, then land her home';
  state.bannerUntil = state.time + 4;
  state.outcome = '';
  announce('Dawn patrol airborne. Fly through the golden rings.');
}

function announce(text) {
  status.textContent = text;
}

function missionText() {
  if (state.nextRing < RINGS.length) {
    return `◉ ${RINGS[state.nextRing].name}  (${state.nextRing}/${RINGS.length})`;
  }
  return '◉ All rings done — land on the runway';
}

function checkRing() {
  if (state.nextRing >= RINGS.length) return;
  const ring = RINGS[state.nextRing];
  const f = state.flight;
  const dist = Math.hypot(f.x - ring.x, f.y - ring.y, f.z - ring.z);
  if (dist < ring.r) {
    state.nextRing += 1;
    const bonus = 250 + Math.round(f.speed);
    state.score += bonus;
    audio.ring();
    state.banner = state.nextRing >= RINGS.length
      ? 'Course complete — bring her home'
      : `${ring.name.split('·')[0].trim()} threaded  +${bonus}`;
    state.bannerUntil = state.time + 3.2;
    announce(state.banner);
  }
}

function finish(outcome) {
  state.mode = 'done';
  state.outcome = outcome;
  if (outcome === 'landed') {
    const fuelBonus = Math.round(state.flight.fuel * 400);
    const hullBonus = Math.round(state.flight.hull * 300);
    const timeBonus = Math.round(state.timeLeft * 2);
    state.score += fuelBonus + hullBonus + timeBonus;
    state.banner = `Home safe. Fuel +${fuelBonus} · Hull +${hullBonus} · Time +${timeBonus}`;
    audio.landed();
  } else if (outcome === 'crashed') {
    state.banner = 'The Emberwing is down in the valley';
    audio.crashed();
  } else {
    state.banner = 'Out of time — the patrol is recalled';
  }
  state.bannerUntil = Infinity;
  announce(state.banner);
}

function update(dt) {
  state.time += dt;
  if (state.mode !== 'flying') return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    finish('timeout');
    return;
  }
  const events = stepFlight(state.flight, input.axes(), dt);
  checkRing();
  state.scrapeCooldown -= dt;
  for (const event of events) {
    if (event === 'landed') {
      if (state.nextRing >= RINGS.length) finish('landed');
      else {
        state.banner = 'Down safe, but the course is unfinished — press R to fly again';
        state.bannerUntil = Infinity;
        state.mode = 'done';
        state.outcome = 'early-landing';
        audio.landed();
      }
    } else if (event === 'crashed') finish('crashed');
    else if (event === 'scrape' && state.scrapeCooldown <= 0) {
      audio.scrape();
      state.scrapeCooldown = 0.5;
      state.banner = 'Hull scraping — climb away!';
      state.bannerUntil = state.time + 1.6;
    } else if (event === 'fuel-empty') {
      state.banner = 'Fuel empty — glide her home';
      state.bannerUntil = state.time + 3.5;
    }
  }
  audio.engine(state.flight.throttle, state.flight.speed, true);
}

function overlay(title, lines, footer) {
  ctx.fillStyle = 'rgba(20,16,34,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText(title, VIEW.width / 2, 238);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 23px ${FONT}`;
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 300 + i * 38));
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 19px ${FONT}`;
  ctx.fillText(footer, VIEW.width / 2, 300 + lines.length * 38 + 44);
}

function draw() {
  drawWorld(ctx, state);
  drawHud(ctx, {
    flight: state.flight,
    mission: missionText(),
    score: state.score,
    timeLeft: state.timeLeft,
    banner: state.time < state.bannerUntil ? state.banner : '',
  });
  if (state.mode === 'title') {
    overlay('EMBERWING DAWN PATROL', [
      'Seven golden rings over the dawn valley, then home to the runway.',
      'W/S or ↑/↓ pitch · A/D or ←/→ bank · Shift/Ctrl throttle',
      'Hold the mouse to steer · C cockpit view · P pause',
      'Mind the stall, the fuel and the hull — land slow and level.',
    ], 'Press Enter or click to take off');
  } else if (state.mode === 'paused') {
    overlay('PAUSED', ['The valley waits.'], 'Press P to fly on');
  } else if (state.mode === 'done') {
    const title = state.outcome === 'landed' ? 'PATROL COMPLETE'
      : state.outcome === 'crashed' ? 'DOWN IN THE VALLEY'
      : state.outcome === 'early-landing' ? 'DOWN SAFE, COURSE UNFINISHED'
      : 'PATROL RECALLED';
    overlay(title, [
      state.banner,
      `Rings ${state.nextRing}/${RINGS.length} · Score ${state.score} · Time left ${formatTime(state.timeLeft)}`,
    ], 'Press R or Enter to fly the patrol again');
  }
}

/** Deterministic poses for the maker's screenshots (?shot=...). */
function applyShot(name) {
  const f = state.flight;
  state.mode = 'flying';
  state.time = 12.4;
  if (name === 'cover') {
    Object.assign(f, { x: -95, y: 230, z: -430, heading: 0.13, pitch: 0.02, roll: -0.2, speed: 132, throttle: 0.74, fuel: 0.86, hull: 1 });
    state.nextRing = 0;
    state.score = 0;
    state.banner = 'Thread the golden rings, then land her home';
  } else if (name === 'cockpit') {
    Object.assign(f, { x: 210, y: 240, z: 430, heading: 0.62, pitch: 0.12, roll: 0.3, speed: 141, throttle: 0.8, fuel: 0.72, hull: 0.94 });
    state.nextRing = 1;
    state.score = 382;
    state.cockpit = true;
    state.banner = 'Ring 1 threaded  +382';
  } else if (name === 'rings') {
    Object.assign(f, { x: 540, y: 315, z: 760, heading: 0.5, pitch: 0.14, roll: 0.55, speed: 148, throttle: 0.86, fuel: 0.58, hull: 0.9 });
    state.nextRing = 2;
    state.score = 764;
    state.banner = 'Ring 2 threaded  +391';
  } else if (name === 'landing') {
    Object.assign(f, { x: 6, y: 64, z: -430, heading: 0.015, pitch: -0.1, roll: 0.05, speed: 96, throttle: 0.34, fuel: 0.31, hull: 0.88, verticalSpeed: -7 });
    state.nextRing = RINGS.length;
    state.score = 2418;
    state.banner = 'Course complete — bring her home';
  }
  state.bannerUntil = Infinity;
  state.timeLeft = 214;
}

if (shot) {
  applyShot(shot);
  draw();
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.justPressed('KeyC')) state.cockpit = !state.cockpit;
    if (input.justPressed('KeyP') && (state.mode === 'flying' || state.mode === 'paused')) {
      state.mode = state.mode === 'flying' ? 'paused' : 'flying';
    }
    if (input.justPressed('Enter') && state.mode !== 'flying') {
      audio.unlock();
      reset();
    }
    if (input.justPressed('KeyR') && state.mode !== 'title') {
      audio.unlock();
      reset();
    }
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  canvas.addEventListener('pointerdown', () => {
    audio.unlock();
    if (state.mode === 'title' || state.mode === 'done') reset();
  });
  draw();
  requestAnimationFrame(frame);
}

// Keep the terrain helper referenced for the dossier outline: the patrol
// route crosses ground that rises from the airfield to the high saddle.
export const ROUTE_GROUND = RINGS.map((ring) => Math.round(terrainHeight(ring.x, ring.z)));
export const HOME = RUNWAY;
