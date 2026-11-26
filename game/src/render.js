// Ember Sky Courier — scene rendering: sky, sea, islands, rings and runway.
import { ISLANDS, RINGS, RUNWAY, DROP_ZONE, cameraBasis, project } from './world.js';
import { drawPlaneChase, drawPlaneShadow, drawCockpitFrame } from './plane-art.js';

export function makeView(w, h) {
  return { w, h, cx: w / 2, cy: h * 0.46, focal: h * 0.95 };
}

export function chaseCamera(plane, mode) {
  if (mode === 'cockpit') {
    return {
      x: plane.x, y: plane.y + 2.4, z: plane.z,
      heading: plane.heading, pitch: plane.pitch, roll: plane.roll,
    };
  }
  const back = 30, up = 8.5;
  return {
    x: plane.x - Math.sin(plane.heading) * back,
    y: plane.y + up - Math.sin(plane.pitch) * back * 0.4,
    z: plane.z - Math.cos(plane.heading) * back,
    heading: plane.heading,
    pitch: plane.pitch * 0.55 - 0.06,
    roll: plane.roll * 0.6,
  };
}

function drawSky(ctx, view, cam, time) {
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, '#27356e');
  g.addColorStop(0.34, '#5d6fb0');
  g.addColorStop(0.52, '#e8906f');
  g.addColorStop(0.60, '#ffc98a');
  g.addColorStop(0.64, '#f7a56b');
  g.addColorStop(1, '#1d4e6e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.h);

  // Sun low over the western sea, with a warm halo.
  const sunAz = -0.12;
  let rel = sunAz - cam.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const sunX = view.cx + Math.tan(rel) * view.focal;
  const sunY = view.cy - Math.tan(0.05 - cam.pitch) * view.focal;
  if (sunX > -200 && sunX < view.w + 200) {
    const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 260);
    halo.addColorStop(0, 'rgba(255,236,180,0.95)');
    halo.addColorStop(0.25, 'rgba(255,190,110,0.45)');
    halo.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  return { sunX, sunY };
}

function drawSea(ctx, view, cam, basis, sun) {
  const horizonY = view.cy + Math.tan(cam.pitch) * view.focal;
  const g = ctx.createLinearGradient(0, horizonY, 0, view.h);
  g.addColorStop(0, '#e88a5f');
  g.addColorStop(0.12, '#7d7fae');
  g.addColorStop(0.4, '#2e6b8f');
  g.addColorStop(1, '#123f5e');
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.max(0, horizonY), view.w, view.h - Math.max(0, horizonY));

  // Projected swell lines give the water motion and scale.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1;
  const step = 500;
  const zStart = Math.floor((cam.z - 1000) / step) * step;
  for (let z = zStart; z < cam.z + 16000; z += step) {
    const a = project(cam, basis, cam.x - 9000, 0, z, view);
    const b = project(cam, basis, cam.x + 9000, 0, z, view);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Sun glitter path.
  if (sun.sunX > -100 && sun.sunX < view.w + 100) {
    ctx.fillStyle = 'rgba(255,205,120,0.20)';
    ctx.beginPath();
    ctx.moveTo(sun.sunX - 26, horizonY);
    ctx.lineTo(sun.sunX + 26, horizonY);
    ctx.lineTo(sun.sunX + 130, view.h);
    ctx.lineTo(sun.sunX - 130, view.h);
    ctx.closePath();
    ctx.fill();
  }
}

function islandColour(t) {
  if (t < 0.12) return '#e8cf96';
  if (t < 0.45) return '#5d9e5f';
  if (t < 0.72) return '#3f7d4e';
  if (t < 0.9) return '#6b6f7a';
  return '#e9eef2';
}

function drawIsland(ctx, view, cam, basis, isle) {
  const base = project(cam, basis, isle.x, 0, isle.z, view);
  if (!base || base.z > 26000) return;
  const peak = project(cam, basis, isle.x, isle.height, isle.z, view);
  const left = project(cam, basis, isle.x - isle.radius, 0, isle.z, view);
  const right = project(cam, basis, isle.x + isle.radius, 0, isle.z, view);
  const front = project(cam, basis, isle.x, 0, isle.z - isle.radius, view);
  if (!peak || !left || !right || !front) return;

  // Sandy shore ellipse where the island meets the sea.
  const rx = Math.max(3, Math.abs(right.x - left.x) / 2);
  const ry = Math.max(2, Math.abs(front.y - base.y));
  if (base.z > 1500) {
    ctx.fillStyle = '#e8cf96';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isle.flat) {
    // Plateau island: a skirt down to the shore and a flat green top.
    const topC = project(cam, basis, isle.x, isle.height, isle.z, view);
    const topL = project(cam, basis, isle.x - isle.radius * 0.94, isle.height, isle.z, view);
    const topR = project(cam, basis, isle.x + isle.radius * 0.94, isle.height, isle.z, view);
    if (topC && topL && topR) {
      ctx.fillStyle = '#8a6a3d';
      ctx.beginPath();
      ctx.moveTo(topL.x, topL.y);
      ctx.lineTo(topR.x, topR.y);
      ctx.lineTo(right.x, right.y);
      ctx.quadraticCurveTo(front.x, front.y + ry * 0.4, left.x, left.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#69a85e';
      ctx.beginPath();
      ctx.ellipse(topC.x, topC.y, Math.max(3, Math.abs(topR.x - topL.x) / 2), Math.max(2, ry * 0.8), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
  // Cone silhouette with a height gradient: beach, green slopes, rock, snow.
  const g = ctx.createLinearGradient(0, peak.y, 0, base.y);
  g.addColorStop(0, isle.height > 420 ? '#eef3f7' : '#7fae62');
  g.addColorStop(0.3, '#5d9e5f');
  g.addColorStop(0.7, '#3f7d4e');
  g.addColorStop(1, '#c9a86a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.quadraticCurveTo((left.x + peak.x) / 2, (left.y + peak.y) / 2 - (base.y - peak.y) * 0.12, peak.x, peak.y);
  ctx.quadraticCurveTo((right.x + peak.x) / 2, (right.y + peak.y) / 2 - (base.y - peak.y) * 0.12, right.x, right.y);
  ctx.quadraticCurveTo(front.x, front.y + ry * 0.4, left.x, left.y);
  ctx.closePath();
  ctx.fill();

  // Contour arcs across the slopes for texture.
  ctx.strokeStyle = 'rgba(20,60,30,0.35)';
  ctx.lineWidth = 1.5;
  for (const t of [0.3, 0.55, 0.78]) {
    const y = peak.y + (base.y - peak.y) * t;
    const half = rx * (0.25 + t * 0.7);
    ctx.beginPath();
    ctx.ellipse(base.x, y, half, Math.max(2, ry * t * 0.55), 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  if (isle.height > 420) {
    ctx.fillStyle = '#f4f8fb';
    ctx.beginPath();
    ctx.moveTo(peak.x - rx * 0.1, peak.y + (base.y - peak.y) * 0.16);
    ctx.lineTo(peak.x, peak.y);
    ctx.lineTo(peak.x + rx * 0.1, peak.y + (base.y - peak.y) * 0.16);
    ctx.closePath();
    ctx.fill();
  }
  // Shaded eastern face so the cone reads as volume, not a disc.
  ctx.fillStyle = 'rgba(24,52,34,0.28)';
  ctx.beginPath();
  ctx.moveTo(peak.x, peak.y);
  ctx.quadraticCurveTo((right.x + peak.x) / 2, (right.y + peak.y) / 2 - (base.y - peak.y) * 0.12, right.x, right.y);
  ctx.quadraticCurveTo(front.x, front.y + ry * 0.4, base.x, base.y);
  ctx.closePath();
  ctx.fill();
  }
  if (base.z < 9000) {
    const label = project(cam, basis, isle.x, isle.height + 60, isle.z, view);
    if (label) {
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,18,34,0.55)';
      const wText = ctx.measureText(isle.name).width + 14;
      ctx.fillRect(label.x - wText / 2, label.y - 12, wText, 19);
      ctx.fillStyle = '#ffe9bd';
      ctx.fillText(isle.name, label.x, label.y + 2);
    }
  }
}

function drawRunway(ctx, view, cam, basis) {
  const half = RUNWAY.length / 2, hw = RUNWAY.width / 2;
  const corners = [
    project(cam, basis, RUNWAY.cx - hw, RUNWAY.elevation, RUNWAY.cz - half, view),
    project(cam, basis, RUNWAY.cx + hw, RUNWAY.elevation, RUNWAY.cz - half, view),
    project(cam, basis, RUNWAY.cx + hw, RUNWAY.elevation, RUNWAY.cz + half, view),
    project(cam, basis, RUNWAY.cx - hw, RUNWAY.elevation, RUNWAY.cz + half, view),
  ];
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (const c of corners) ctx.lineTo(c.x, c.y);
  ctx.closePath();
  ctx.fill();
  // Threshold bars and centreline dashes.
  ctx.strokeStyle = '#f5f7fa';
  for (let i = -2; i <= 2; i++) {
    const a = project(cam, basis, RUNWAY.cx + i * 11, RUNWAY.elevation + 0.4, RUNWAY.cz - half + 26, view);
    const b = project(cam, basis, RUNWAY.cx + i * 11, RUNWAY.elevation + 0.4, RUNWAY.cz - half + 92, view);
    if (a && b) {
      ctx.lineWidth = Math.max(1, 3 * a.scale);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  ctx.lineWidth = 2;
  for (let z = -half + 140; z < half - 60; z += 90) {
    const a = project(cam, basis, RUNWAY.cx, RUNWAY.elevation + 0.4, RUNWAY.cz + z, view);
    const b = project(cam, basis, RUNWAY.cx, RUNWAY.elevation + 0.4, RUNWAY.cz + z + 44, view);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // Edge lights.
  ctx.fillStyle = '#ffd76a';
  for (let z = -half; z <= half; z += 100) {
    for (const side of [-1, 1]) {
      const p = project(cam, basis, RUNWAY.cx + side * (hw + 4), RUNWAY.elevation + 1, RUNWAY.cz + z, view);
      if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, 2.2 * p.scale), 0, Math.PI * 2); ctx.fill(); }
    }
  }
  const label = project(cam, basis, RUNWAY.cx, RUNWAY.elevation + 46, RUNWAY.cz - half, view);
  if (label && label.z < 7000) {
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9bd';
    ctx.fillText(RUNWAY.name, label.x, label.y);
  }
}

function drawRing(ctx, view, cam, basis, ring, state, index) {
  const nx = Math.sin(ring.heading), nz = Math.cos(ring.heading);
  const rx = nz, rz = -nx;
  const pts = [];
  const seg = 28;
  for (let s = 0; s <= seg; s++) {
    const a = (s / seg) * Math.PI * 2;
    const p = project(
      cam, basis,
      ring.x + rx * Math.cos(a) * ring.r,
      ring.y + Math.sin(a) * ring.r,
      ring.z + rz * Math.cos(a) * ring.r,
      view
    );
    if (p) pts.push(p);
  }
  if (pts.length < 6) return;
  const centre = project(cam, basis, ring.x, ring.y, ring.z, view);
  const colours = { next: '#ffd76a', later: '#7fd4ff', done: '#69e58a' };
  ctx.strokeStyle = colours[state];
  ctx.lineWidth = state === 'next' ? 7 : 4;
  ctx.shadowColor = colours[state];
  ctx.shadowBlur = state === 'next' ? 18 : 6;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.shadowBlur = 0;
  if (centre && centre.z < 6000) {
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = colours[state];
    ctx.fillText('RING ' + (index + 1), centre.x, centre.y - ring.r * centre.scale - 8);
  }
}

function drawClouds(ctx, view, cam, basis, clouds, time) {
  for (const cloud of clouds) {
    const x = cloud.x + Math.sin(time * 0.02 * cloud.drift) * 40;
    const p = project(cam, basis, x, cloud.y, cloud.z, view);
    if (!p || p.z > 24000) continue;
    const s = cloud.scale * p.scale;
    if (s < 4) continue;
    ctx.fillStyle = 'rgba(255,240,225,0.75)';
    for (let i = 0; i < cloud.puffs; i++) {
      const off = (i - cloud.puffs / 2) * s * 0.55;
      ctx.beginPath();
      ctx.ellipse(p.x + off, p.y + Math.sin(i * 2.1) * s * 0.08, s * 0.62, s * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(230,170,140,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + s * 0.16, s * 0.9, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDropZone(ctx, view, cam, basis, time) {
  const p = project(cam, basis, DROP_ZONE.x, 4, DROP_ZONE.z, view);
  if (!p) return;
  const r = DROP_ZONE.r * p.scale;
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e05252';
  ctx.fillRect(p.x - 3, p.y - 14 * p.scale - 8, 6, 14 * p.scale + 8);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 14 * p.scale - 12, 3.5 + Math.sin(time * 5) * 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText(DROP_ZONE.name, p.x, p.y - r * 0.32 - 10);
}

export function drawScene(ctx, view, plane, sortie, clouds, cameraMode, particles) {
  const cam = chaseCamera(plane, cameraMode);
  const basis = cameraBasis(cam.heading, cam.pitch, cam.roll);
  const sun = drawSky(ctx, view, cam, plane.time);
  drawSea(ctx, view, cam, basis, sun);

  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const isle of sorted) drawIsland(ctx, view, cam, basis, isle);
  drawRunway(ctx, view, cam, basis);
  drawDropZone(ctx, view, cam, basis, plane.time);

  RINGS.forEach((ring, i) => {
    const state = i < sortie.ringsCleared ? 'done' : i === sortie.ringIndex && sortie.phase === 'rings' ? 'next' : 'later';
    drawRing(ctx, view, cam, basis, ring, state, i);
  });

  if (sortie.cargo && !sortie.cargo.landed) {
    const c = project(cam, basis, sortie.cargo.x, sortie.cargo.y, sortie.cargo.z, view);
    if (c) {
      ctx.fillStyle = '#8a5a2b';
      const s = Math.max(3, 7 * c.scale);
      ctx.fillRect(c.x - s / 2, c.y - s / 2, s, s * 0.8);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.moveTo(c.x - s, c.y - s * 1.4);
      ctx.lineTo(c.x + s, c.y - s * 1.4);
      ctx.stroke();
    }
  }

  drawClouds(ctx, view, cam, basis, clouds, plane.time);

  for (const pt of particles) {
    const p = project(cam, basis, pt.x, pt.y, pt.z, view);
    if (!p) continue;
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.5, 4 * p.scale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (cameraMode === 'cockpit') {
    drawCockpitFrame(ctx, view.w, view.h, plane.roll);
  } else {
    const groundP = project(cam, basis, plane.x, 0, plane.z, view);
    if (groundP && plane.y < 700) {
      drawPlaneShadow(ctx, groundP.x, groundP.y, Math.max(0.3, 1 - plane.y / 900), 0.35 * (1 - plane.y / 800));
    }
    const bob = Math.sin(plane.time * 2.2) * 2.2;
    drawPlaneChase(ctx, view.cx, view.h * 0.66 + bob, 1.55, plane.roll, plane.pitch, plane.propAngle, plane.throttle);
  }
  return { cam, basis };
}
