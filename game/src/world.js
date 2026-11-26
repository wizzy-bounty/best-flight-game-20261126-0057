// Ember Sky Courier — the island world: terrain, rings, runway and camera math.
// World units are metres. x points east, z points north, y points up.

export const WORLD = {
  seaLevel: 0,
  ceiling: 2600,
  windBase: 3.2,
};

export const ISLANDS = [
  { name: 'Ember Cay', x: 0, z: 0, radius: 1500, height: 60, flat: true },
  { name: 'Lantern Isle', x: 2600, z: 3400, radius: 900, height: 260 },
  { name: 'Gull Rock', x: -3100, z: 5200, radius: 700, height: 340 },
  { name: 'Saltspire', x: 1800, z: 7600, radius: 1100, height: 480 },
  { name: 'Mistral Atoll', x: -2400, z: 9800, radius: 1300, height: 180 },
  { name: 'Cinder Peak', x: 900, z: 12400, radius: 1000, height: 620 },
  { name: 'West Shoal', x: -5200, z: 2400, radius: 800, height: 140 },
  { name: 'Far Lantern', x: 5600, z: 6600, radius: 850, height: 300 },
  { name: 'South Reef', x: -1600, z: -4200, radius: 950, height: 200 },
  { name: 'Harbour Point', x: 4200, z: -2600, radius: 800, height: 240 },
];

export const RUNWAY = {
  name: 'Ember Cay Strip 36',
  cx: 0,
  cz: 0,
  heading: 0, // points north
  length: 1100,
  width: 64,
  elevation: 12,
};

export const RINGS = [
  { x: 500, y: 320, z: 2100, r: 90, heading: 0.2 },
  { x: 1900, y: 430, z: 3600, r: 85, heading: 0.5 },
  { x: 400, y: 560, z: 5600, r: 80, heading: -0.4 },
  { x: -1500, y: 480, z: 7600, r: 80, heading: -0.5 },
  { x: -600, y: 700, z: 10200, r: 75, heading: 0.3 },
  { x: 700, y: 620, z: 12200, r: 75, heading: 0.6 },
];

export const DROP_ZONE = { name: 'Buoy K-7', x: 2400, z: 9200, r: 260 };

export function islandHeightAt(x, z) {
  let best = 0;
  for (const isle of ISLANDS) {
    const dx = x - isle.x;
    const dz = z - isle.z;
    const d = Math.hypot(dx, dz);
    if (d >= isle.radius) continue;
    const t = 1 - d / isle.radius;
    const h = isle.flat ? isle.height * Math.min(1, t * 3) : isle.height * t * t;
    if (h > best) best = h;
  }
  return best;
}

export function groundHeightAt(x, z) {
  const onStrip =
    Math.abs(x - RUNWAY.cx) < RUNWAY.width &&
    Math.abs(z - RUNWAY.cz) < RUNWAY.length / 2 + 80;
  if (onStrip) return RUNWAY.elevation;
  return Math.max(WORLD.seaLevel, islandHeightAt(x, z));
}

// Deterministic pseudo-random generator so every run of a seed matches.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildClouds(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const clouds = [];
  for (let i = 0; i < 90; i++) {
    clouds.push({
      x: (rng() - 0.5) * 22000,
      y: 650 + rng() * 900,
      z: (rng() - 0.35) * 24000,
      scale: 180 + rng() * 420,
      puffs: 3 + Math.floor(rng() * 4),
      drift: 1.5 + rng() * 3,
    });
  }
  return clouds;
}

// Camera basis from heading, pitch and roll (all radians).
export function cameraBasis(heading, pitch, roll) {
  const sh = Math.sin(heading), ch = Math.cos(heading);
  const sp = Math.sin(pitch), cp = Math.cos(pitch);
  const sr = Math.sin(roll), cr = Math.cos(roll);
  const fwd = { x: sh * cp, y: sp, z: ch * cp };
  const right0 = { x: ch, y: 0, z: -sh };
  const up0 = {
    x: fwd.y * right0.z - fwd.z * right0.y,
    y: fwd.z * right0.x - fwd.x * right0.z,
    z: fwd.x * right0.y - fwd.y * right0.x,
  };
  const right = {
    x: right0.x * cr + up0.x * sr,
    y: right0.y * cr + up0.y * sr,
    z: right0.z * cr + up0.z * sr,
  };
  const up = {
    x: up0.x * cr - right0.x * sr,
    y: up0.y * cr - right0.y * sr,
    z: up0.z * cr - right0.z * sr,
  };
  return { fwd, right, up };
}

// Project a world point into screen space. Returns null behind the camera.
export function project(cam, basis, px, py, pz, view) {
  const dx = px - cam.x, dy = py - cam.y, dz = pz - cam.z;
  const cz = dx * basis.fwd.x + dy * basis.fwd.y + dz * basis.fwd.z;
  if (cz < 4) return null;
  const cx = dx * basis.right.x + dy * basis.right.y + dz * basis.right.z;
  const cy = dx * basis.up.x + dy * basis.up.y + dz * basis.up.z;
  const f = view.focal;
  return {
    x: view.cx + (cx / cz) * f,
    y: view.cy - (cy / cz) * f,
    z: cz,
    scale: f / cz,
  };
}

export function headingDeg(rad) {
  let d = (rad * 180) / Math.PI;
  d = ((d % 360) + 360) % 360;
  return d;
}

export function bearingTo(fromX, fromZ, toX, toZ) {
  return Math.atan2(toX - fromX, toZ - fromZ);
}

export function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
