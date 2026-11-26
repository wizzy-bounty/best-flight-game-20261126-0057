// Ember Sky Courier — game boot, main loop and sortie flow.
import { buildClouds, WORLD } from './world.js';
import { createPlane, stepPlane, applyDamage } from './flight-model.js';
import { createControls, attachInput, consumePresses } from './input.js';
import {
  createSortie, pushFeed, showBanner, checkRingPass,
  dropCargo, stepCargo, judgeLanding, finishSortie,
} from './missions.js';
import { makeView, drawScene } from './render.js';
import { drawHud, drawTitle, drawEnd } from './hud.js';
import { createAudio } from './audio.js';
import { shotFromQuery, applyShot } from './shots.js';

const canvas = document.getElementById('sky');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
const ctx = canvas.getContext('2d');
const view = makeView(canvas.width, canvas.height);
const audio = createAudio();
const controls = createControls();
const pollControls = attachInput(canvas, controls);

let plane = createPlane();
let sortie = createSortie();
let clouds = buildClouds(7);
let particles = [];
let cameraMode = 'chase';
let started = false;
let lastTime = performance.now();
let shotMode = false;

function resetSortie() {
  plane = createPlane();
  sortie = createSortie();
  particles = [];
  pushFeed(sortie, 'EMBER TOWER: WIND WEST 6 KT', 'info');
  pushFeed(sortie, 'MAIL SACK SECURED', 'info');
  showBanner(sortie, 'EMBER SKY COURIER', 'Throttle up with W, rotate past 60 knots');
}

function burst(x, y, z, colour) {
  for (let i = 0; i < 22; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 60,
      y: y + (Math.random() - 0.5) * 60,
      z: z + (Math.random() - 0.5) * 60,
      life: 0.9 + Math.random() * 0.5,
      colour,
    });
  }
}

function startIfNeeded() {
  if (!started) {
    started = true;
    audio.start();
  }
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter') startIfNeeded();
});
canvas.addEventListener('click', startIfNeeded);

const shot = shotFromQuery();
if (shot) {
  document.getElementById('hint').style.display = 'none';
  shotMode = applyShot(plane, sortie, shot);
  started = shotMode;
}

function step(dt) {
  pollControls();
  const presses = consumePresses(controls);
  if (presses.restart) resetSortie();
  if (presses.camera) cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase';
  if (!started || sortie.finished) return;

  sortie.elapsed += dt;
  if (presses.drop && dropCargo(sortie, plane)) audio.drop();

  const prev = { x: plane.x, y: plane.y, z: plane.z };
  const events = stepPlane(plane, controls, dt, WORLD.windBase);
  audio.setEngine(plane.throttle, plane.speed);

  for (const ev of events) {
    if (ev.kind === 'liftoff') {
      sortie.phase = 'rings';
      pushFeed(sortie, 'AIRBORNE — GEAR UP', 'good');
      showBanner(sortie, 'AIRBORNE', 'First ring ahead, follow the gold arrow');
    }
    if (ev.kind === 'touchdown') {
      if (sortie.phase === 'landing') {
        const verdict = judgeLanding(sortie, plane, ev);
        if (verdict.ok) {
          sortie.landed = true;
          pushFeed(sortie, verdict.reason, 'good');
          finishSortie(sortie, plane, true, 'Down safe at Ember Cay with the mail delivered.');
          audio.fanfare();
        } else {
          applyDamage(plane, 70);
          finishSortie(sortie, plane, false, verdict.reason + '.');
          audio.thud();
        }
      } else if (ev.vy < -9) {
        const dead = applyDamage(plane, 55);
        pushFeed(sortie, 'HARD ARRIVAL — HULL DAMAGED', 'warn');
        audio.thud();
        if (dead) finishSortie(sortie, plane, false, 'The airframe gave up on touchdown.');
      } else {
        pushFeed(sortie, 'TOUCHDOWN — ROLL OUT OR CLIMB AWAY', 'info');
      }
    }
  }

  const ringResult = checkRingPass(sortie, plane, prev);
  if (ringResult === 'pass') {
    audio.ring();
    const ring = { x: plane.x, y: plane.y, z: plane.z };
    burst(ring.x, ring.y, ring.z, '#ffd76a');
  }
  if (ringResult === 'miss') audio.alarm();

  const cargoDist = stepCargo(sortie, dt);
  if (cargoDist !== null && sortie.cargoHit) audio.ring();

  if (plane.stalled && Math.random() < dt * 2) audio.alarm();
  if (plane.hull <= 0 && !sortie.finished) {
    finishSortie(sortie, plane, false, 'Hull failure over the Ember chain.');
  }

  for (const pt of particles) pt.life -= dt * 0.7;
  particles = particles.filter((pt) => pt.life > 0);
  for (const cloud of clouds) cloud.x += cloud.drift * dt;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!shotMode) step(dt);
  drawScene(ctx, view, plane, sortie, clouds, cameraMode, particles);
  drawHud(ctx, view, plane, sortie, cameraMode);
  if (!started) drawTitle(ctx, view);
  if (sortie.finished) drawEnd(ctx, view, sortie);
  requestAnimationFrame(frame);
}

resetSortie();
if (shot) {
  shotMode = applyShot(plane, sortie, shot);
  started = shotMode;
}
requestAnimationFrame(frame);
