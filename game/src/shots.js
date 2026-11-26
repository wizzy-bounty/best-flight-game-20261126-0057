// Ember Sky Courier — seeded mid-action states for the maker's screenshots.
// Each shot places the sortie in the middle of the action with a full HUD.
import { RINGS, DROP_ZONE } from './world.js';
import { pushFeed, showBanner } from './missions.js';

export function shotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function applyShot(plane, sortie, shot) {
  if (!shot) return false;
  sortie.elapsed = 96;
  plane.fuel = 71;
  plane.hull = 88;
  plane.airborne = true;

  if (shot === 'cover' || shot === 'rings') {
    // Banking toward ring 3 with two rings already cleared.
    const ring = RINGS[2];
    plane.x = ring.x - Math.sin(ring.heading) * 820;
    plane.z = ring.z - Math.cos(ring.heading) * 820;
    plane.y = ring.y + 24;
    plane.heading = ring.heading + 0.06;
    plane.pitch = 0.05;
    plane.roll = 0.42;
    plane.speed = 64;
    plane.throttle = 0.78;
    plane.vy = 2;
    sortie.phase = 'rings';
    sortie.ringIndex = 2;
    sortie.ringsCleared = 2;
    sortie.score = 1730;
    pushFeed(sortie, 'RING 2 CLEARED  +880', 'good');
    pushFeed(sortie, 'WIND GUST FROM THE WEST', 'warn');
    pushFeed(sortie, 'EMBER TOWER: TRAFFIC CLEAR', 'info');
    showBanner(sortie, 'RING 2 CLEARED', '+880 points');
    sortie.bannerUntil = sortie.elapsed + 30;
    return true;
  }

  if (shot === 'drop') {
    plane.x = DROP_ZONE.x - 640;
    plane.z = DROP_ZONE.z - 1500;
    plane.y = 360;
    plane.heading = 0.44;
    plane.pitch = -0.04;
    plane.roll = -0.3;
    plane.speed = 52;
    plane.throttle = 0.62;
    plane.vy = -1;
    sortie.phase = 'drop';
    sortie.ringIndex = RINGS.length;
    sortie.ringsCleared = RINGS.length;
    sortie.score = 4410;
    sortie.cargoDropped = true;
    sortie.cargo = {
      x: DROP_ZONE.x - 210, y: 170, z: DROP_ZONE.z - 430,
      vx: 8, vz: 14, vy: -18, landed: false,
    };
    pushFeed(sortie, 'MAIL SACK AWAY', 'info');
    pushFeed(sortie, 'RING COURSE COMPLETE', 'good');
    pushFeed(sortie, 'BUOY K-7 IN SIGHT', 'info');
    showBanner(sortie, 'SACK AWAY', 'Watch it fall to Buoy K-7');
    sortie.bannerUntil = sortie.elapsed + 30;
    return true;
  }

  if (shot === 'landing') {
    plane.x = 18;
    plane.z = -980;
    plane.y = 88;
    plane.heading = -0.02;
    plane.pitch = -0.07;
    plane.roll = 0.08;
    plane.speed = 38;
    plane.throttle = 0.3;
    plane.vy = -2.4;
    sortie.phase = 'landing';
    sortie.ringIndex = RINGS.length;
    sortie.ringsCleared = RINGS.length;
    sortie.cargoHit = true;
    sortie.cargoDropped = true;
    sortie.score = 5380;
    pushFeed(sortie, 'SACK ON TARGET  +760', 'good');
    pushFeed(sortie, 'EMBER TOWER: CLEARED TO LAND', 'info');
    pushFeed(sortie, 'WIND CALM ON FINAL', 'info');
    showBanner(sortie, 'FINAL APPROACH', 'Strip 36 ahead — gentle hands');
    sortie.bannerUntil = sortie.elapsed + 30;
    return true;
  }

  if (shot === 'coast') {
    plane.x = -1750;
    plane.z = 4550;
    plane.y = 240;
    plane.heading = 0.55;
    plane.pitch = 0.1;
    plane.roll = -0.5;
    plane.speed = 71;
    plane.throttle = 0.85;
    plane.vy = 4;
    sortie.phase = 'rings';
    sortie.ringIndex = 3;
    sortie.ringsCleared = 3;
    sortie.score = 2680;
    pushFeed(sortie, 'GULL ROCK ABEAM', 'info');
    pushFeed(sortie, 'RING 3 CLEARED  +940', 'good');
    pushFeed(sortie, 'SUNSET TRAFFIC: NONE', 'info');
    showBanner(sortie, 'RING 3 CLEARED', '+940 points');
    sortie.bannerUntil = sortie.elapsed + 30;
    return true;
  }
  return false;
}
