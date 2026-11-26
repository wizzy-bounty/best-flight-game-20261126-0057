// Ember Sky Courier — sortie objectives, scoring and the event feed.
import { RINGS, DROP_ZONE, RUNWAY } from './world.js';

export function createSortie() {
  return {
    phase: 'takeoff',
    ringIndex: 0,
    ringsCleared: 0,
    cargoDropped: false,
    cargoHit: false,
    landed: false,
    crashed: false,
    finished: false,
    score: 0,
    elapsed: 0,
    feed: [],
    banner: null,
    bannerUntil: 0,
    cargo: null,
  };
}

export function pushFeed(sortie, text, tone) {
  sortie.feed.unshift({ text, tone: tone || 'info', at: sortie.elapsed });
  if (sortie.feed.length > 5) sortie.feed.pop();
}

export function showBanner(sortie, text, sub) {
  sortie.banner = { text, sub: sub || '' };
  sortie.bannerUntil = sortie.elapsed + 3.2;
}

export function currentObjective(sortie) {
  if (sortie.finished) return { label: 'Sortie complete', x: RUNWAY.cx, z: RUNWAY.cz };
  if (sortie.phase === 'takeoff') return { label: 'Take off from Ember Cay Strip 36', x: 0, z: 900 };
  if (sortie.phase === 'rings') {
    const ring = RINGS[sortie.ringIndex];
    return { label: 'Fly through ring ' + (sortie.ringIndex + 1) + ' of ' + RINGS.length, x: ring.x, z: ring.z, y: ring.y };
  }
  if (sortie.phase === 'drop') return { label: 'Drop the mail sack over Buoy K-7 (X)', x: DROP_ZONE.x, z: DROP_ZONE.z };
  return { label: 'Land on Ember Cay Strip 36', x: RUNWAY.cx, z: RUNWAY.cz };
}

export function checkRingPass(sortie, plane, prev) {
  if (sortie.phase !== 'rings') return null;
  const ring = RINGS[sortie.ringIndex];
  const nx = Math.sin(ring.heading), nz = Math.cos(ring.heading);
  const sidePrev = (prev.x - ring.x) * nx + (prev.z - ring.z) * nz;
  const sideNow = (plane.x - ring.x) * nx + (plane.z - ring.z) * nz;
  if (sidePrev < 0 && sideNow >= 0) {
    const dx = plane.x - ring.x, dy = plane.y - ring.y, dz = plane.z - ring.z;
    const along = dx * nx + dz * nz;
    const radial = Math.hypot(dx - nx * along, dy, dz - nz * along);
    if (radial <= ring.r) {
      const centred = 1 - radial / ring.r;
      const points = Math.round(400 + centred * 600);
      sortie.score += points;
      sortie.ringsCleared += 1;
      sortie.ringIndex += 1;
      pushFeed(sortie, 'RING ' + sortie.ringsCleared + ' CLEARED  +' + points, 'good');
      if (sortie.ringIndex >= RINGS.length) {
        sortie.phase = 'drop';
        showBanner(sortie, 'RING COURSE COMPLETE', 'Next: drop the mail sack over Buoy K-7');
      } else {
        showBanner(sortie, 'RING ' + sortie.ringsCleared + ' CLEARED', '+' + points + ' points');
      }
      return 'pass';
    }
    pushFeed(sortie, 'RING MISSED — circle back', 'warn');
    return 'miss';
  }
  return null;
}

export function dropCargo(sortie, plane) {
  if (sortie.phase !== 'drop' || sortie.cargoDropped) return false;
  sortie.cargoDropped = true;
  sortie.cargo = {
    x: plane.x, y: plane.y - 3, z: plane.z,
    vx: Math.sin(plane.heading) * plane.speed * 0.85,
    vz: Math.cos(plane.heading) * plane.speed * 0.85,
    vy: plane.vy - 2,
    landed: false,
  };
  pushFeed(sortie, 'MAIL SACK AWAY', 'info');
  return true;
}

export function stepCargo(sortie, dt) {
  const c = sortie.cargo;
  if (!c || c.landed) return null;
  c.vy -= 9.8 * dt;
  c.vx *= Math.pow(0.6, dt);
  c.vz *= Math.pow(0.6, dt);
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  c.z += c.vz * dt;
  if (c.y <= 1) {
    c.y = 1;
    c.landed = true;
    const dist = Math.hypot(c.x - DROP_ZONE.x, c.z - DROP_ZONE.z);
    if (dist <= DROP_ZONE.r) {
      sortie.cargoHit = true;
      const points = Math.round(900 - (dist / DROP_ZONE.r) * 500);
      sortie.score += points;
      pushFeed(sortie, 'SACK ON TARGET  +' + points, 'good');
      showBanner(sortie, 'DELIVERY ON TARGET', '+' + points + ' points — bring her home');
    } else {
      pushFeed(sortie, 'SACK MISSED THE BUOY', 'warn');
      showBanner(sortie, 'DELIVERY MISSED', 'No points — bring her home anyway');
    }
    sortie.phase = 'landing';
    return dist;
  }
  return null;
}

export function judgeLanding(sortie, plane, touchdown) {
  const onStrip =
    Math.abs(plane.x - RUNWAY.cx) < RUNWAY.width &&
    Math.abs(plane.z - RUNWAY.cz) < RUNWAY.length / 2;
  const headingOk = Math.abs(((plane.heading % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) < 0.35 ||
    Math.abs(Math.abs(plane.heading) - Math.PI * 2) < 0.35;
  if (!onStrip) return { ok: false, reason: 'Down outside the strip' };
  if (!headingOk) return { ok: false, reason: 'Crossed the strip sideways' };
  if (touchdown.vy < -7) return { ok: false, reason: 'Slammed in at ' + Math.abs(Math.round(touchdown.vy)) + ' m/s' };
  if (touchdown.speed > 62) return { ok: false, reason: 'Too fast over the threshold' };
  const smooth = Math.max(0, 1 - Math.abs(touchdown.vy) / 7);
  const points = Math.round(500 + smooth * 500);
  sortie.score += points;
  return { ok: true, points, reason: 'Touchdown +' + points };
}

export function finishSortie(sortie, plane, won, reason) {
  sortie.finished = true;
  sortie.crashed = !won;
  if (won) {
    const timeBonus = Math.max(0, Math.round(1200 - sortie.elapsed * 2));
    const fuelBonus = Math.round(plane.fuel * 4);
    sortie.score += timeBonus + fuelBonus;
    sortie.bonusLine = 'Time +' + timeBonus + ' · Fuel +' + fuelBonus;
  }
  sortie.endReason = reason;
}
