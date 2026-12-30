// All drawing: the pebbled sheet, painted house, granite stones with
// handles, brush trails, aim guide, scoreboard and banners.

import { VIEW, SHEET, STONE_R, TEAMS, ENDS, STONES_PER_END } from './config.js';
import { distanceToTee } from './physics.js';

const pebbles = [];
for (let i = 0; i < 2600; i++) {
  pebbles.push({
    x: SHEET.left + ((i * 7919) % 1140),
    y: SHEET.top + ((i * 104729) % 500),
    r: 0.7 + ((i * 31) % 10) / 7,
    a: 0.05 + ((i * 17) % 10) / 90,
  });
}

export function drawScene(ctx, state, fx) {
  drawArena(ctx);
  drawSheet(ctx);
  drawBrushTrail(ctx, fx.trail);
  if (state.phase === 'aim') drawAim(ctx, state);
  for (const s of state.stones) if (s.live) drawStone(ctx, s, state);
  if (state.phase === 'aim') drawStone(ctx, state.aimStone, state);
  drawParticles(ctx, fx.particles);
  drawScoreboard(ctx, state);
  drawHint(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner);
}

function drawArena(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#10233f'); g.addColorStop(0.55, '#0b1626'); g.addColorStop(1, '#060d18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Arena boards with a soft crowd glow above the sheet.
  const glow = ctx.createRadialGradient(640, 90, 60, 640, 90, 720);
  glow.addColorStop(0, 'rgba(120,180,255,0.20)'); glow.addColorStop(1, 'rgba(120,180,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, VIEW.w, 220);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 90; i++) {
    ctx.beginPath();
    ctx.arc(30 + ((i * 137) % 1220), 18 + ((i * 53) % 86), 2.4, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#f4f8ff';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HAMMER & HOUSE', 48, 62);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('C U R L I N G', 50, 88);
}

function drawSheet(ctx) {
  const { left, right, top, bottom, teeX, teeY, ringRadii } = SHEET;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14;
  const ice = ctx.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, '#eef6fd'); ice.addColorStop(0.5, '#dcecf9'); ice.addColorStop(1, '#cfe4f6');
  ctx.fillStyle = ice;
  roundRect(ctx, left, top, right - left, bottom - top, 26); ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, left, top, right - left, bottom - top, 26); ctx.clip();
  // Pebble texture and skate sheen.
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(90,140,190,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  const sheen = ctx.createLinearGradient(left, top, right, bottom);
  sheen.addColorStop(0.25, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.75, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen; ctx.fillRect(left, top, right - left, bottom - top);

  // House rings: blue, white, red, button.
  const ringColors = ['#2b6cb0', '#ffffff', '#c53030', '#ffffff'];
  ringRadii.forEach((r, i) => {
    ctx.fillStyle = ringColors[i];
    ctx.beginPath(); ctx.arc(teeX, teeY, r, 0, 7); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(30,60,100,0.35)'; ctx.lineWidth = 2;
  ringRadii.forEach((r) => { ctx.beginPath(); ctx.arc(teeX, teeY, r, 0, 7); ctx.stroke(); });

  // Lines: centre, tee, hog lines, back line.
  ctx.strokeStyle = 'rgba(43,108,176,0.55)'; ctx.lineWidth = 3;
  line(ctx, left + 8, teeY, right - 8, teeY);
  ctx.strokeStyle = 'rgba(197,48,48,0.75)'; ctx.lineWidth = 5;
  line(ctx, SHEET.hogNearX, top + 6, SHEET.hogNearX, bottom - 6);
  line(ctx, SHEET.hogFarX, top + 6, SHEET.hogFarX, bottom - 6);
  ctx.strokeStyle = 'rgba(30,60,100,0.5)'; ctx.lineWidth = 3;
  line(ctx, teeX, top + 6, teeX, bottom - 6);
  line(ctx, teeX + ringRadii[0] + 26, top + 6, teeX + ringRadii[0] + 26, bottom - 6);
  // Hack.
  ctx.fillStyle = '#2d3748';
  roundRect(ctx, SHEET.hackX - 26, teeY - 7, 52, 14, 6); ctx.fill();
  ctx.fillStyle = '#718096';
  roundRect(ctx, SHEET.hackX - 26, teeY - 7, 52, 5, 3); ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(160,200,240,0.8)'; ctx.lineWidth = 3;
  roundRect(ctx, left, top, right - left, bottom - top, 26); ctx.stroke();
}

// The swept path: fading brush streaks in front of the sliding stone.
function drawBrushTrail(ctx, trail) {
  for (const t of trail) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, t.life) * 0.5;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(t.x - 16, t.y); ctx.lineTo(t.x + 16, t.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,190,255,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(t.x - 20, t.y - 6); ctx.lineTo(t.x + 20, t.y - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(t.x - 20, t.y + 6); ctx.lineTo(t.x + 20, t.y + 6); ctx.stroke();
    ctx.restore();
  }
}

export function drawStone(ctx, s, state) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.fillStyle = 'rgba(20,40,70,0.28)';
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 7); ctx.fill();
  const granite = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  granite.addColorStop(0, '#f7fafc'); granite.addColorStop(0.55, '#cbd5e0'); granite.addColorStop(1, '#8a97a8');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(45,55,72,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Coloured running band and handle, rotating with the stone's spin.
  ctx.strokeStyle = team.color; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 4, 0, 7); ctx.stroke();
  ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.fillStyle = team.dark;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.light;
  roundRect(ctx, -11, -4.5, 22, 3.5, 2); ctx.fill();
  ctx.restore();
  if (state && state.counting && state.counting.includes(s)) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,190,40,0.95)'; ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 7, 0, 7); ctx.stroke();
    ctx.restore();
  }
}

function drawAim(ctx, state) {
  const { aim } = state;
  const from = { x: SHEET.hackX, y: SHEET.teeY };
  ctx.save();
  ctx.strokeStyle = 'rgba(20,60,110,0.75)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(aim.x, aim.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#d92638'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 14, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(aim.x - 20, aim.y); ctx.lineTo(aim.x + 20, aim.y);
  ctx.moveTo(aim.x, aim.y - 20); ctx.lineTo(aim.x, aim.y + 20); ctx.stroke();
  // Curl arrow showing which way the stone will bend.
  const dir = aim.spin >= 0 ? 1 : -1;
  ctx.strokeStyle = 'rgba(14,124,134,0.9)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(from.x + 90, from.y + dir * 46, 30, dir > 0 ? -2.2 : 2.2, dir > 0 ? -0.6 : 0.6, dir < 0);
  ctx.stroke();
  ctx.fillStyle = '#0e7c86'; ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(dir > 0 ? 'curl ↘  (A/D)' : 'curl ↗  (A/D)', from.x + 58, from.y + dir * 96);
  // Weight meter.
  const power = aim.power;
  ctx.fillStyle = 'rgba(11,22,38,0.82)';
  roundRect(ctx, 48, 664, 330, 34, 10); ctx.fill();
  ctx.fillStyle = '#9fc3e8'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('WEIGHT', 62, 686);
  const grad = ctx.createLinearGradient(130, 0, 360, 0);
  grad.addColorStop(0, '#38b2ac'); grad.addColorStop(0.65, '#ecc94b'); grad.addColorStop(1, '#e53e3e');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 130, 674, 230, 14, 7); ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, 130, 674, 230 * power, 14, 7); ctx.fill();
  ctx.restore();
}

function drawScoreboard(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,18,34,0.88)';
  roundRect(ctx, 742, 26, 492, 96, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,240,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc3e8'; ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`END ${Math.min(state.end, ENDS)} / ${ENDS}`, 988, 52);
  TEAMS.forEach((team, i) => {
    const x = i === 0 ? 852 : 1124;
    ctx.fillStyle = team.light; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(team.name + (state.hammer === i ? '  🔨' : ''), x, 52);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText(String(state.score[i]), x, 96);
    // Stones remaining as pips.
    for (let k = 0; k < STONES_PER_END; k++) {
      ctx.fillStyle = k < state.remaining[i] ? team.color : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(x - 45 + k * 18, 110, 6, 0, 7); ctx.fill();
    }
  });
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('—', 988, 94);
  ctx.restore();
}

function drawHint(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,18,34,0.82)';
  roundRect(ctx, 420, 664, 812, 34, 10); ctx.fill();
  ctx.fillStyle = '#dbeafe'; ctx.font = '600 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(state.hint, 826, 686);
  ctx.restore();
}

function drawBanner(ctx, banner) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,13,24,0.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(banner.title, VIEW.w / 2, 330);
  ctx.fillStyle = '#bcd8f5'; ctx.font = '600 24px system-ui, sans-serif';
  banner.lines.forEach((text, i) => ctx.fillText(text, VIEW.w / 2, 382 + i * 36));
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.restore();
  }
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function shotDistanceLabel(s) {
  return `${(distanceToTee(s) / 10).toFixed(1)} ft`;
}
