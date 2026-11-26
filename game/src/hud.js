// Ember Sky Courier — flight instruments and mission panels.
import { ISLANDS, RINGS, RUNWAY, DROP_ZONE, headingDeg, bearingTo, angleDelta } from './world.js';
import { knots, feet } from './flight-model.js';
import { currentObjective } from './missions.js';

const INK = '#eaf3ff';
const DIM = '#9fb4d8';
const AMBER = '#ffd76a';
const PANEL = 'rgba(10,18,34,0.72)';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(140,175,230,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function tape(ctx, x, y, w, h, value, step, format, label) {
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 2, w - 4, h - 4);
  ctx.clip();
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let v = base - step * 4; v <= base + step * 4; v += step) {
    const yy = y + h / 2 - (v - value) * (h / (step * 6));
    ctx.fillStyle = DIM;
    ctx.fillText(format(v), x + w / 2, yy + 4);
    ctx.fillRect(x + 6, yy - 1, 8, 2);
    ctx.fillRect(x + w - 14, yy - 1, 8, 2);
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(x + w - 2, y + h / 2 - 7);
  ctx.lineTo(x + w + 9, y + h / 2);
  ctx.lineTo(x + w - 2, y + h / 2 + 7);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y - 6);
}

function compass(ctx, view, plane, objective) {
  const w = 420, h = 34, x = view.cx - w / 2, y = 14;
  panel(ctx, x, y, w, h);
  const hdg = headingDeg(plane.heading);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 3, y + 3, w - 6, h - 6);
  ctx.clip();
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((Math.round(hdg / 15) * 15 + d) % 360 + 360) % 360;
    const xx = view.cx + (d - (hdg % 15)) * 3.4;
    ctx.fillStyle = names[deg] ? INK : DIM;
    ctx.fillText(names[deg] || (deg % 30 === 0 ? String(deg / 10) : '·'), xx, y + 22);
  }
  if (objective) {
    const brg = headingDeg(bearingTo(plane.x, plane.z, objective.x, objective.z));
    const delta = ((brg - hdg + 540) % 360) - 180;
    if (Math.abs(delta) < 62) {
      const xx = view.cx + delta * 3.4;
      ctx.fillStyle = AMBER;
      ctx.beginPath();
      ctx.moveTo(xx, y + 27);
      ctx.lineTo(xx - 6, y + 33);
      ctx.lineTo(xx + 6, y + 33);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.fillRect(view.cx - 1, y + 3, 2, 10);
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(hdg)).padStart(3, '0') + '°', view.cx, y + h + 16);
}

function horizon(ctx, x, y, r, plane) {
  panel(ctx, x - r - 8, y - r - 8, (r + 8) * 2, (r + 8) * 2);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-plane.roll);
  const shift = plane.pitch * r * 1.4;
  ctx.fillStyle = '#4d7fb8';
  ctx.fillRect(-r * 2, -r * 2 + shift, r * 4, r * 2);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-r * 2, shift, r * 4, r * 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect(-r * 2, shift - 1, r * 4, 2);
  ctx.restore();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y);
  ctx.lineTo(x - r * 0.18, y);
  ctx.moveTo(x + r * 0.18, y);
  ctx.lineTo(x + r * 0.55, y);
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function bar(ctx, x, y, w, label, frac, colour) {
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.fillText(label, x, y - 3);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 9);
}

function minimap(ctx, view, plane, sortie) {
  const w = 190, h = 190, x = view.w - w - 16, y = view.h - h - 16;
  panel(ctx, x, y, w, h);
  const scale = w / 16000;
  const mx = (wx) => x + w / 2 + (wx - plane.x) * scale;
  const mz = (wz) => y + h / 2 - (wz - plane.z) * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 3, y + 3, w - 6, h - 6);
  ctx.clip();
  ctx.fillStyle = 'rgba(46,107,143,0.5)';
  ctx.fillRect(x, y, w, h);
  for (const isle of ISLANDS) {
    ctx.fillStyle = '#5d9e5f';
    ctx.beginPath();
    ctx.arc(mx(isle.x), mz(isle.z), Math.max(3, isle.radius * scale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#f5f7fa';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mx(RUNWAY.cx), mz(RUNWAY.cz - RUNWAY.length / 2));
  ctx.lineTo(mx(RUNWAY.cx), mz(RUNWAY.cz + RUNWAY.length / 2));
  ctx.stroke();
  RINGS.forEach((ring, i) => {
    ctx.strokeStyle = i < sortie.ringsCleared ? '#69e58a' : i === sortie.ringIndex ? AMBER : '#7fd4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx(ring.x), mz(ring.z), 5, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.strokeStyle = AMBER;
  ctx.beginPath();
  ctx.arc(mx(DROP_ZONE.x), mz(DROP_ZONE.z), 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(mx(plane.x), mz(plane.z));
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(5, 6);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.fillText('CHART', x + 10, y + 16);
}

function missionPanel(ctx, plane, sortie) {
  const x = 16, y = 14, w = 300, h = 168;
  panel(ctx, x, y, w, h);
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = AMBER;
  ctx.fillText('EMBER SKY COURIER', x + 12, y + 24);
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('Island mail run · Ember Cay', x + 12, y + 42);
  const rows = [
    ['Take off', sortie.phase !== 'takeoff'],
    ['Ring course ' + sortie.ringsCleared + '/' + RINGS.length, sortie.ringsCleared >= RINGS.length],
    ['Drop sack at Buoy K-7', sortie.cargoHit || sortie.phase === 'landing' || sortie.finished],
    ['Land at Ember Cay', sortie.landed],
  ];
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  rows.forEach(([label, done], i) => {
    ctx.fillStyle = done ? '#69e58a' : INK;
    ctx.fillText((done ? '✓ ' : '○ ') + label, x + 12, y + 68 + i * 20);
  });
  const obj = currentObjective(sortie);
  const dist = Math.round(Math.hypot(obj.x - plane.x, obj.z - plane.z));
  ctx.fillStyle = AMBER;
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('NEXT: ' + obj.label, x + 12, y + h - 26);
  ctx.fillStyle = DIM;
  ctx.fillText(dist + ' m · SCORE ' + sortie.score, x + 12, y + h - 9);
}

function feedPanel(ctx, view, sortie) {
  const x = 16, y = view.h - 150, w = 320, h = 134;
  panel(ctx, x, y, w, h);
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.fillText('RADIO LOG', x + 10, y + 16);
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  sortie.feed.forEach((item, i) => {
    ctx.fillStyle = item.tone === 'good' ? '#69e58a' : item.tone === 'warn' ? '#ff9d7a' : INK;
    ctx.fillText(item.text, x + 10, y + 38 + i * 19);
  });
}

export function drawHud(ctx, view, plane, sortie, cameraMode) {
  const objective = currentObjective(sortie);
  compass(ctx, view, plane, objective);
  missionPanel(ctx, plane, sortie);
  feedPanel(ctx, view, sortie);
  minimap(ctx, view, plane, sortie);

  tape(ctx, 332, view.h / 2 - 130, 64, 260, knots(plane.speed), 20, (v) => String(Math.max(0, Math.round(v))), 'KT');
  tape(ctx, view.w - 396, view.h / 2 - 130, 64, 260, feet(plane.y), 200, (v) => String(Math.max(0, Math.round(v))), 'FT');

  horizon(ctx, 120, view.h - 262, 44, plane);
  const bx = 196, bw = 150;
  bar(ctx, bx, view.h - 296, bw, 'THROTTLE', plane.throttle, AMBER);
  bar(ctx, bx, view.h - 262, bw, 'FUEL', plane.fuel / 100, plane.fuel < 25 ? '#ff7a5c' : '#69e58a');
  bar(ctx, bx, view.h - 228, bw, 'HULL', plane.hull / 100, plane.hull < 40 ? '#ff7a5c' : '#7fd4ff');

  // Vertical speed and ground speed readouts under the tapes.
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.fillText('VS ' + Math.round(plane.vy * 197) + ' fpm', view.w - 364, view.h / 2 + 152);
  ctx.fillText('AGL ' + Math.round(feet(Math.max(0, plane.y - 12))) + ' ft', view.w - 364, view.h / 2 + 170);

  // Objective direction arrow at screen centre.
  const delta = angleDelta(bearingTo(plane.x, plane.z, objective.x, objective.z), plane.heading);
  ctx.save();
  ctx.translate(view.cx, view.cy);
  ctx.strokeStyle = 'rgba(255,215,106,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(delta);
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(-6, -26);
  ctx.lineTo(6, -26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (plane.stalled) {
    ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b57';
    ctx.fillText('STALL — NOSE DOWN', view.cx, view.cy - 70);
  }
  if (plane.fuel <= 0 && !sortie.finished) {
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b57';
    ctx.fillText('ENGINE OUT — GLIDE HOME', view.cx, view.cy - 100);
  }

  if (sortie.banner && sortie.elapsed < sortie.bannerUntil) {
    ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(sortie.banner.text, view.cx, 120);
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(sortie.banner.sub, view.cx, 144);
  }

  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = DIM;
  ctx.fillText(cameraMode === 'cockpit' ? 'CAM: COCKPIT (C)' : 'CAM: CHASE (C)', view.w - 16, 30);
}

export function drawTitle(ctx, view) {
  ctx.fillStyle = 'rgba(8,12,24,0.55)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('EMBER SKY COURIER', view.cx, view.h * 0.36);
  ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Fly the island mail run: rings, a sack drop, and a landing at dusk.', view.cx, view.h * 0.36 + 40);
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('W/S throttle · Arrows or mouse to fly · X drops the sack · C camera · R restart', view.cx, view.h * 0.36 + 76);
  ctx.fillStyle = '#69e58a';
  ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to start the sortie', view.cx, view.h * 0.36 + 116);
}

export function drawEnd(ctx, view, sortie) {
  ctx.fillStyle = 'rgba(8,12,24,0.62)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = sortie.crashed ? '#ff8a70' : '#69e58a';
  ctx.fillText(sortie.crashed ? 'SORTIE LOST' : 'MAIL DELIVERED', view.cx, view.h * 0.38);
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(sortie.endReason || '', view.cx, view.h * 0.38 + 38);
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = AMBER;
  ctx.fillText('SCORE ' + sortie.score, view.cx, view.h * 0.38 + 80);
  if (sortie.bonusLine) {
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText(sortie.bonusLine, view.cx, view.h * 0.38 + 106);
  }
  ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#69e58a';
  ctx.fillText('Press R to fly again', view.cx, view.h * 0.38 + 146);
}
