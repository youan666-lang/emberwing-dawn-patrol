// Flight model: throttle, pitch, banked turns, stall, fuel and hull.

import { PLANE } from './config.js';
import { terrainHeight, onRunway } from './world.js';

export function newFlight() {
  return {
    x: PLANE.start.x,
    y: PLANE.start.y,
    z: PLANE.start.z,
    heading: PLANE.startHeading,
    pitch: 0, // -1..1, positive climbs
    roll: 0, // -1..1 bank
    speed: PLANE.startSpeed,
    throttle: 0.62,
    fuel: 1,
    hull: 1,
    verticalSpeed: 0,
    stalled: false,
    landed: false,
    crashed: false,
    message: '',
  };
}

/**
 * Advance the flight one step. `controls` carries pitch/roll/throttle axes
 * in -1..1 (throttle is a delta). Returns events that happened this step.
 */
export function stepFlight(f, controls, dt) {
  const events = [];
  if (f.crashed || f.landed) return events;

  f.throttle = clamp(f.throttle + controls.throttle * dt * 0.55, 0, 1);
  const pitchTarget = controls.pitch;
  const rollTarget = controls.roll;
  f.pitch += clamp(pitchTarget - f.pitch, -dt * 2.4, dt * 2.4);
  f.roll += clamp(rollTarget - f.roll, -dt * 3.0, dt * 3.0);

  // Speed chases what throttle and pitch imply: climb bleeds, dive gains.
  const targetSpeed = PLANE.minSpeed + f.throttle * (PLANE.maxSpeed - PLANE.minSpeed) - f.pitch * 34;
  f.speed += clamp(targetSpeed - f.speed, -dt * 26, dt * 18);
  f.stalled = f.speed < PLANE.stallSpeed;

  // Banked turn: authority fades as speed drops toward the stall.
  const authority = clamp((f.speed - 40) / 70, 0.25, 1);
  f.heading += f.roll * PLANE.turnRate * authority * dt;

  const metresPerSecond = f.speed * 0.62;
  f.x += Math.sin(f.heading) * metresPerSecond * dt;
  f.z += Math.cos(f.heading) * metresPerSecond * dt;

  let climb = f.pitch * PLANE.climbPerPitch * authority;
  if (f.stalled) climb -= 30; // the nose drops, the ground arrives
  f.verticalSpeed = climb;
  f.y += climb * dt;

  f.fuel = Math.max(0, f.fuel - (dt / PLANE.fuelSeconds) * (0.35 + f.throttle));
  if (f.fuel <= 0) {
    f.throttle = 0;
    if (!f.message) events.push('fuel-empty');
  }

  // Ground contact: a gentle arrival on the runway is a landing; anything
  // else is a scrape that costs hull, or a crash if it is hard.
  const ground = terrainHeight(f.x, f.z) + 4;
  if (f.y <= ground) {
    const gentle = f.verticalSpeed > -16 && Math.abs(f.roll) < 0.45;
    if (onRunway(f.x, f.z) && gentle && f.speed < 132) {
      f.y = ground;
      f.landed = true;
      events.push('landed');
    } else if (f.verticalSpeed < -34 || Math.abs(f.roll) > 0.8) {
      f.y = ground;
      f.crashed = true;
      events.push('crashed');
    } else {
      f.y = ground + 2;
      f.hull = Math.max(0, f.hull - dt * 0.55);
      f.speed = Math.max(PLANE.minSpeed, f.speed - dt * 30);
      events.push('scrape');
      if (f.hull <= 0) {
        f.crashed = true;
        events.push('crashed');
      }
    }
  }
  f.y = Math.min(f.y, 1400);
  return events;
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
