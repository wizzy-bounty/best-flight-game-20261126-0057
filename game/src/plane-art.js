// Ember Sky Courier — the courier plane, drawn as layered vector shapes.
export function drawPlaneChase(ctx, cx, cy, scale, roll, pitch, propAngle, throttle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll * 0.55);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.18));

  // Slipstream shimmer behind the wings at high throttle.
  if (throttle > 0.55) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 88, 4);
      ctx.quadraticCurveTo(side * 120, 26, side * 104, 58);
      ctx.stroke();
    }
  }

  // Main wing with ember-orange tips.
  const wing = ctx.createLinearGradient(-110, 0, 110, 0);
  wing.addColorStop(0, '#e8b23a');
  wing.addColorStop(0.18, '#f5d67b');
  wing.addColorStop(0.5, '#fdf3d0');
  wing.addColorStop(0.82, '#f5d67b');
  wing.addColorStop(1, '#e8b23a');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-112, 2);
  ctx.quadraticCurveTo(-60, -12, 0, -10);
  ctx.quadraticCurveTo(60, -12, 112, 2);
  ctx.quadraticCurveTo(60, 10, 0, 12);
  ctx.quadraticCurveTo(-60, 10, -112, 2);
  ctx.fill();
  ctx.fillStyle = '#d94f30';
  ctx.fillRect(-112, -2, 16, 7);
  ctx.fillRect(96, -2, 16, 7);

  // Tailplane.
  ctx.fillStyle = '#e8b23a';
  ctx.beginPath();
  ctx.moveTo(-38, 34);
  ctx.quadraticCurveTo(0, 26, 38, 34);
  ctx.quadraticCurveTo(0, 42, -38, 34);
  ctx.fill();

  // Fuselage, seen from behind and slightly above.
  const body = ctx.createLinearGradient(0, -34, 0, 44);
  body.addColorStop(0, '#fff6da');
  body.addColorStop(0.55, '#f2c94c');
  body.addColorStop(1, '#c47f1d');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.quadraticCurveTo(15, -18, 13, 8);
  ctx.quadraticCurveTo(11, 32, 5, 44);
  ctx.lineTo(-5, 44);
  ctx.quadraticCurveTo(-11, 32, -13, 8);
  ctx.quadraticCurveTo(-15, -18, 0, -40);
  ctx.fill();

  // Vertical fin with the courier stripe.
  ctx.fillStyle = '#d94f30';
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(4, 40);
  ctx.lineTo(-4, 40);
  ctx.closePath();
  ctx.fill();

  // Canopy glass.
  const glass = ctx.createLinearGradient(0, -34, 0, -8);
  glass.addColorStop(0, '#bfe9ff');
  glass.addColorStop(1, '#3d6f9e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -20, 8.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-3, -26, 2.6, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Propeller blur disc at the nose.
  ctx.save();
  ctx.translate(0, -42);
  ctx.fillStyle = 'rgba(240,245,255,0.20)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(propAngle);
  ctx.fillStyle = 'rgba(30,30,40,0.55)';
  ctx.fillRect(-30, -1.6, 60, 3.2);
  ctx.restore();
  ctx.fillStyle = '#7a4a12';
  ctx.beginPath();
  ctx.ellipse(0, -42, 4.5, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Navigation lights: red port, green starboard, white tail strobe.
  ctx.fillStyle = '#ff4b4b';
  ctx.beginPath(); ctx.arc(-110, 2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#53ff8a';
  ctx.beginPath(); ctx.arc(110, 2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 44, 2.4, 0, Math.PI * 2); ctx.fill();

  // Mail sack slung under the fuselage.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 16, 7, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7e3b0';
  ctx.fillRect(-4, 12, 8, 3);

  ctx.restore();
}

export function drawPlaneShadow(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#06233a';
  ctx.beginPath();
  ctx.ellipse(x, y, 60 * scale, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCockpitFrame(ctx, w, h, roll) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(roll * 0.06);
  ctx.translate(-w / 2, -h / 2);
  const dash = ctx.createLinearGradient(0, h * 0.72, 0, h);
  dash.addColorStop(0, '#2b2f3a');
  dash.addColorStop(1, '#12141c');
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.86);
  ctx.quadraticCurveTo(w * 0.5, h * 0.70, w, h * 0.86);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#454c5e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(w * 0.06, h);
  ctx.quadraticCurveTo(w * 0.10, h * 0.4, w * 0.30, h * 0.06);
  ctx.moveTo(w * 0.94, h);
  ctx.quadraticCurveTo(w * 0.90, h * 0.4, w * 0.70, h * 0.06);
  ctx.stroke();
  ctx.restore();
}
