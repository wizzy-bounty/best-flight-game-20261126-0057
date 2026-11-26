// Ember Sky Courier — flight model: throttle, lift, stall, wind and damage.
import { WORLD, groundHeightAt } from './world.js';

export function createPlane() {
  return {
    x: 0, y: 14, z: -420,
    heading: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0,
    vy: 0,
    fuel: 100, hull: 100,
    airborne: false,
    stalled: false,
    propAngle: 0,
    time: 0,
  };
}

const STALL_SPEED = 26;
const MAX_SPEED = 118;
const LIFTOFF_SPEED = 30;

export function stepPlane(plane, controls, dt, wind) {
  plane.time += dt;
  plane.propAngle += dt * (6 + plane.throttle * 46);

  // Throttle spools toward the lever position.
  const spool = 1.6 * dt;
  if (controls.throttleUp) plane.throttle = Math.min(1, plane.throttle + spool);
  if (controls.throttleDown) plane.throttle = Math.max(0, plane.throttle - spool);
  if (controls.throttleSet !== null && controls.throttleSet !== undefined) {
    plane.throttle += (controls.throttleSet - plane.throttle) * Math.min(1, dt * 3);
  }

  // Pitch and roll answer faster with airspeed, sluggish near the stall.
  const authority = 0.35 + Math.min(1, plane.speed / 70) * 0.85;
  const pitchRate = controls.pitch * 0.85 * authority;
  const rollRate = controls.roll * 1.9 * authority;
  plane.pitch = clamp(plane.pitch + pitchRate * dt, -0.62, 0.55);
  plane.roll += (controls.roll * 0.95 - plane.roll) * Math.min(1, dt * 3.2) + rollRate * dt * 0.12;
  plane.roll = clamp(plane.roll, -1.25, 1.25);
  if (!controls.roll) plane.roll *= Math.pow(0.55, dt);

  // Banking turns the aircraft; rudder trims it.
  plane.heading += Math.sin(plane.roll) * (plane.speed / 95) * dt * 0.85 + controls.yaw * 0.22 * dt;

  // Energy: thrust fights drag and gravity along the flight path.
  const thrust = plane.throttle * 34;
  const drag = plane.speed * plane.speed * 0.0021 + plane.speed * 0.035;
  const gravityPull = Math.sin(plane.pitch) * 9.8;
  plane.speed = clamp(plane.speed + (thrust - drag - gravityPull) * dt, 0, MAX_SPEED);

  plane.stalled = plane.airborne && plane.speed < STALL_SPEED;
  const lift = plane.airborne
    ? Math.min(1, plane.speed / 55) * (plane.stalled ? 0.25 : 1)
    : 0;

  const climb = Math.sin(plane.pitch) * plane.speed * (plane.airborne ? 0.92 : 0);
  plane.vy = climb * lift + (plane.airborne ? (lift - 0.62) * 6.5 : 0);
  if (plane.stalled) plane.vy -= 9;

  const gust = Math.sin(plane.time * 0.7) * wind * 0.35 + Math.sin(plane.time * 2.3) * wind * 0.12;
  plane.x += Math.sin(plane.heading) * plane.speed * dt + gust * dt;
  plane.z += Math.cos(plane.heading) * plane.speed * dt;
  plane.y += plane.vy * dt;

  // Fuel burns with throttle; an empty tank means a dead engine.
  plane.fuel = Math.max(0, plane.fuel - dt * (0.25 + plane.throttle * 1.15));
  if (plane.fuel <= 0) plane.throttle = Math.max(0, plane.throttle - dt * 2);

  const ground = groundHeightAt(plane.x, plane.z);
  const events = [];
  if (!plane.airborne) {
    plane.y = ground + 2;
    plane.pitch *= Math.pow(0.4, dt);
    if (plane.speed >= LIFTOFF_SPEED && plane.pitch > 0.03) {
      plane.airborne = true;
      plane.y = ground + 3;
      events.push({ kind: 'liftoff' });
    }
  } else if (plane.y <= ground + 2) {
    plane.y = ground + 2;
    events.push({ kind: 'touchdown', vy: plane.vy, speed: plane.speed, ground });
    plane.airborne = false;
  }
  if (plane.y > WORLD.ceiling) plane.y = WORLD.ceiling;
  return events;
}

export function applyDamage(plane, amount) {
  plane.hull = Math.max(0, plane.hull - amount);
  return plane.hull <= 0;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function knots(speed) {
  return speed * 1.944;
}

export function feet(metres) {
  return metres * 3.281;
}
