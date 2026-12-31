// Broadcast-arena rendering: floodlit crowd tiers, LED boards, glossy
// pebbled ice, the painted house, 3D granite stones with team handles,
// animated sweepers with brooms, brush trails, ice spray, aim guide with
// predicted curl, and a TV-style scoreboard.

import { VIEW, SHEET, STONE_R, TEAMS, ENDS, STONES_PER_END } from './config.js';
import { distanceToTee } from './physics.js';

const pebbles = [];
for (let i = 0; i < 3200; i++) {
  pebbles.push({
    x: SHEET.left + ((i * 7919) % 1140),
    y: SHEET.top + ((i * 104729) % 500),
    r: 0.6 + ((i * 31) % 10) / 6,
    a: 0.04 + ((i * 17) % 10) / 80,
  });
}
const scratches = [];
for (let i = 0; i < 70; i++) {
  scratches.push({
    x: SHEET.left + ((i * 104729) % 1100), y: SHEET.top + ((i * 7919) % 480),
    len: 26 + ((i * 37) % 90), ang: ((i * 53) % 40 - 20) / 90,
  });
}
const crowd = [];
const crowdColors = ['#3b5b8c', '#7a4a5e', '#4a7a6e', '#8c7a3b', '#5e4a8c', '#a8b8cc', '#8c4a3b'];
for (let row = 0; row < 5; row++) {
  for (let i = 0; i < 150; i++) {
    crowd.push({
      x: 14 + i * 8.5 + ((row * 37 + i * 13) % 5),
      y: 16 + row * 15 + ((i * 29 + row * 7) % 6),
      c: crowdColors[(i * 7 + row * 3) % crowdColors.length],
      r: 3.1 + ((i + row) % 3) * 0.5,
    });
  }
}

export function drawScene(ctx, state, fx) {
  const t = performance.now() / 1000;
  drawArena(ctx, t);
  drawSheet(ctx);
  drawBrushTrail(ctx, fx.trail);
  if (state.phase === 'aim') drawAim(ctx, state);
  for (const s of state.stones) if (s.live) drawStone(ctx, s, state);
  if (state.phase === 'aim' && state.aimStone) drawStone(ctx, state.aimStone, state);
  if (fx.sweepAt) drawSweepers(ctx, fx.sweepAt, t);
  drawParticles(ctx, fx.particles);
  if (fx.callout) drawCallout(ctx, fx.callout);
  drawScoreboard(ctx, state);
  drawHint(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner);
  drawVignette(ctx);
}

function drawArena(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#16294a'); g.addColorStop(0.5, '#0b1830'); g.addColorStop(1, '#050b16');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Crowd tiers behind glass.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VIEW.w, 96); ctx.clip();
  const tier = ctx.createLinearGradient(0, 0, 0, 96);
  tier.addColorStop(0, '#0d1d38'); tier.addColorStop(1, '#1a3260');
  ctx.fillStyle = tier; ctx.fillRect(0, 0, VIEW.w, 96);
  for (const p of crowd) {
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 2 + p.x * 0.05);
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Camera flashes.
  for (let i = 0; i < 7; i++) {
    const ph = (t * 0.7 + i * 0.37) % 1;
    if (ph < 0.06) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(90 + i * 175, 26 + (i % 3) * 22, 3.4, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  // Floodlight cones washing the sheet.
  for (const fx0 of [180, 640, 1100]) {
    const cone = ctx.createLinearGradient(fx0, 0, fx0, 660);
    cone.addColorStop(0, 'rgba(190,220,255,0.16)'); cone.addColorStop(1, 'rgba(190,220,255,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(fx0 - 26, 0); ctx.lineTo(fx0 + 26, 0);
    ctx.lineTo(fx0 + 300, 660); ctx.lineTo(fx0 - 300, 660);
    ctx.closePath(); ctx.fill();
  }
  // Title block over the boards.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HAMMER & HOUSE', 46, 128);
  ctx.shadowBlur = 0;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('C U R L I N G   C H A M P I O N S H I P', 48, 150 - 2);
  ctx.restore();
  // LED ribbon along the bottom boards.
  ctx.fillStyle = '#0a2a52';
  ctx.fillRect(0, 688, VIEW.w, 32);
  ctx.fillStyle = '#7fd4ff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HAMMER & HOUSE  •  DRAW  •  GUARD  •  TAKE OUT  •  SWEEP HARD  •  HAMMER & HOUSE  •  DRAW  •  GUARD  •  TAKE OUT', VIEW.w / 2, 709);
}

function drawSheet(ctx) {
  const { left, right, top, bottom, teeX, teeY, ringRadii } = SHEET;
  // Arena boards framing the ice.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  const board = ctx.createLinearGradient(0, top - 16, 0, bottom + 16);
  board.addColorStop(0, '#f2f7fd'); board.addColorStop(1, '#b9cfe6');
  ctx.fillStyle = board;
  roundRect(ctx, left - 14, top - 14, right - left + 28, bottom - top + 28, 30); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#d92638';
  ctx.fillRect(left - 14, top - 14, right - left + 28, 7);
  ctx.fillStyle = '#0e7c86';
  ctx.fillRect(left - 14, bottom + 7, right - left + 28, 7);

  const ice = ctx.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, '#f4faff'); ice.addColorStop(0.45, '#d9ecfc'); ice.addColorStop(1, '#bcd9f5');
  ctx.fillStyle = ice;
  roundRect(ctx, left, top, right - left, bottom - top, 22); ctx.fill();

  ctx.save();
  roundRect(ctx, left, top, right - left, bottom - top, 22); ctx.clip();
  // Deep-ice shading toward the far end.
  const depth = ctx.createLinearGradient(left, 0, right, 0);
  depth.addColorStop(0, 'rgba(70,130,200,0.10)');
  depth.addColorStop(0.7, 'rgba(70,130,200,0)');
  depth.addColorStop(1, 'rgba(40,90,170,0.14)');
  ctx.fillStyle = depth; ctx.fillRect(left, top, right - left, bottom - top);
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(80,135,195,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${p.a * 0.9})`;
    ctx.beginPath(); ctx.arc(p.x - p.r * 0.4, p.y - p.r * 0.4, p.r * 0.55, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  for (const s of scratches) {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(s.ang) * s.len, s.y + Math.sin(s.ang) * s.len);
    ctx.stroke();
  }
  // Glossy reflection bands.
  for (const [x0, w, a] of [[300, 210, 0.16], [760, 150, 0.12]]) {
    const sheen = ctx.createLinearGradient(x0, top, x0 + w, bottom);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, `rgba(255,255,255,${a})`);
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; ctx.fillRect(x0 - 120, top, w + 240, bottom - top);
  }
  // House rings with painted gloss.
  const ringColors = ['#1d5fa8', '#ffffff', '#c81e2e', '#ffffff'];
  ringRadii.forEach((r, i) => {
    ctx.fillStyle = ringColors[i];
    ctx.beginPath(); ctx.arc(teeX, teeY, r, 0, 7); ctx.fill();
  });
  const gloss = ctx.createRadialGradient(teeX - 44, teeY - 52, 10, teeX, teeY, ringRadii[0]);
  gloss.addColorStop(0, 'rgba(255,255,255,0.30)'); gloss.addColorStop(0.6, 'rgba(255,255,255,0.04)');
  gloss.addColorStop(1, 'rgba(10,40,90,0.12)');
  ctx.fillStyle = gloss;
  ctx.beginPath(); ctx.arc(teeX, teeY, ringRadii[0], 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(25,55,100,0.4)'; ctx.lineWidth = 2;
  ringRadii.forEach((r) => { ctx.beginPath(); ctx.arc(teeX, teeY, r, 0, 7); ctx.stroke(); });
  ctx.fillStyle = '#c81e2e';
  ctx.beginPath(); ctx.arc(teeX, teeY, 4, 0, 7); ctx.fill();

  // Lines: centre, tee, hog lines, back line.
  ctx.strokeStyle = 'rgba(29,95,168,0.6)'; ctx.lineWidth = 3;
  line(ctx, left + 8, teeY, right - 8, teeY);
  ctx.strokeStyle = 'rgba(200,30,46,0.85)'; ctx.lineWidth = 6;
  line(ctx, SHEET.hogNearX, top + 6, SHEET.hogNearX, bottom - 6);
  line(ctx, SHEET.hogFarX, top + 6, SHEET.hogFarX, bottom - 6);
  ctx.strokeStyle = 'rgba(25,55,100,0.55)'; ctx.lineWidth = 3;
  line(ctx, teeX, top + 6, teeX, bottom - 6);
  line(ctx, teeX + ringRadii[0] + 24, top + 6, teeX + ringRadii[0] + 24, bottom - 6);
  // Hack with rubber grip.
  ctx.fillStyle = '#1c2733';
  roundRect(ctx, SHEET.hackX - 28, teeY - 8, 56, 16, 7); ctx.fill();
  ctx.fillStyle = '#5b7186';
  roundRect(ctx, SHEET.hackX - 28, teeY - 8, 56, 6, 3); ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(190,220,250,0.9)'; ctx.lineWidth = 3;
  roundRect(ctx, left, top, right - left, bottom - top, 22); ctx.stroke();
}

// The swept path: a polished, glossy brush track with streaks.
function drawBrushTrail(ctx, trail) {
  for (const t of trail) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, t.life) * 0.55;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(t.x - 17, t.y); ctx.lineTo(t.x + 17, t.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,190,255,0.9)'; ctx.lineWidth = 3.4;
    for (const dy of [-8, -3, 3, 8]) {
      ctx.beginPath(); ctx.moveTo(t.x - 21, t.y + dy); ctx.lineTo(t.x + 21, t.y + dy); ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawStone(ctx, s, state) {
  const team = TEAMS[s.team];
  const R = STONE_R + 1.5;
  ctx.save();
  // Soft contact shadow.
  ctx.fillStyle = 'rgba(15,35,65,0.35)';
  ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 7, R, R * 0.8, 0, 0, 7); ctx.fill();
  // Granite body with bevel light.
  const granite = ctx.createRadialGradient(s.x - 7, s.y - 8, 3, s.x, s.y, R + 2);
  granite.addColorStop(0, '#ffffff'); granite.addColorStop(0.5, '#d5dee9'); granite.addColorStop(0.85, '#97a7ba'); granite.addColorStop(1, '#6e7f94');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(35,50,70,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Granite speckle.
  ctx.fillStyle = 'rgba(70,90,115,0.5)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + s.angle, rr = 5 + (i % 4) * 3.4;
    ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr, 1.1, 0, 7); ctx.fill();
  }
  // Team top disc.
  const disc = ctx.createRadialGradient(s.x - 4, s.y - 5, 2, s.x, s.y, R - 5);
  disc.addColorStop(0, team.light); disc.addColorStop(0.6, team.color); disc.addColorStop(1, team.dark);
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(s.x, s.y, R - 6, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Handle: stem + grip bar, rotating with spin.
  ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  roundRect(ctx, -12, -3, 24, 9, 4.5); ctx.fill();
  ctx.fillStyle = '#f4f7fb';
  roundRect(ctx, -12, -5, 24, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.dark;
  roundRect(ctx, -12, -5, 24, 4, 2); ctx.fill();
  ctx.fillStyle = '#2b3a4a';
  ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, 7); ctx.fill();
  ctx.restore();
  // Specular glint.
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(s.x - R * 0.42, s.y - R * 0.5, 4.6, 2.6, -0.7, 0, 7); ctx.fill();
  ctx.restore();
  if (state && state.counting && state.counting.includes(s)) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,190,40,0.98)'; ctx.lineWidth = 3.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, R + 8, 0, 7); ctx.stroke();
    ctx.restore();
  }
}

// Two sweepers leaning over their brooms ahead of the sliding stone.
function drawSweepers(ctx, at, t) {
  const bob = Math.sin(t * 14) * 3;
  drawSweeper(ctx, at.x + 6, at.y - 34 + bob, '#d92638', 1, t);
  drawSweeper(ctx, at.x + 6, at.y + 34 - bob, '#d92638', -1, t + 0.4);
}

function drawSweeper(ctx, x, y, color, side, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.55, 1.55); ctx.translate(-x, -y);
  const lean = Math.sin(t * 14) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(15,35,65,0.30)';
  ctx.beginPath(); ctx.ellipse(4, 16, 17, 6, 0, 0, 7); ctx.fill();
  // Legs in stride.
  ctx.strokeStyle = '#1c2733'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  line(ctx, 0, 4, -13, 16); line(ctx, 0, 4, 12, 15);
  // Torso leaning into the sweep.
  ctx.save(); ctx.rotate(lean * side);
  ctx.strokeStyle = color; ctx.lineWidth = 11;
  line(ctx, 0, 4, 9, -14);
  // Head with cap.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(12, -20, 7, 0, 7); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(12, -22, 7.2, Math.PI, 0); ctx.fill();
  ctx.fillRect(12, -23.5, 10, 3);
  // Arms down to the broom.
  ctx.strokeStyle = color; ctx.lineWidth = 5.5;
  line(ctx, 8, -11, 20, 2); line(ctx, 8, -11, 15, 6);
  ctx.restore();
  // Broom: shaft + head scrubbing the ice, spray flying.
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4;
  line(ctx, 18, 0, 30, 15);
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, 22, 13, 19, 7, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 6; i++) {
    const px = 34 + ((i * 37 + Math.floor(t * 30) * 7) % 22);
    const py = 12 + ((i * 23) % 12) - 4;
    ctx.beginPath(); ctx.arc(px, py, 1.7, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawCallout(ctx, callout) {
  ctx.save();
  ctx.translate(callout.x, callout.y);
  ctx.rotate(-0.06);
  ctx.font = '900 30px system-ui, sans-serif';
  const w = ctx.measureText(callout.text).width + 36;
  ctx.fillStyle = callout.color || '#d92638';
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  roundRect(ctx, -w / 2, -24, w, 48, 12); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
  ctx.fillText(callout.text, 0, 11);
  ctx.restore();
}

function drawAim(ctx, state) {
  const { aim } = state;
  const from = { x: SHEET.hackX, y: SHEET.teeY };
  ctx.save();
  // Predicted curling path: a dotted curve bending with the spin.
  const dir = aim.spin >= 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(20,70,140,0.85)';
  for (let i = 1; i <= 34; i++) {
    const u = i / 34;
    const x = from.x + (aim.x - from.x) * u;
    const y = from.y + (aim.y - from.y) * u + dir * 58 * u * u * (1 - u * 0.35);
    ctx.beginPath(); ctx.arc(x, y, 3.4 - u * 1.1, 0, 7); ctx.fill();
  }
  // Target reticle.
  ctx.strokeStyle = '#d92638'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 16, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(aim.x - 24, aim.y); ctx.lineTo(aim.x - 8, aim.y);
  ctx.moveTo(aim.x + 8, aim.y); ctx.lineTo(aim.x + 24, aim.y);
  ctx.moveTo(aim.x, aim.y - 24); ctx.lineTo(aim.x, aim.y - 8);
  ctx.moveTo(aim.x, aim.y + 8); ctx.lineTo(aim.x, aim.y + 24);
  ctx.stroke();
  ctx.fillStyle = '#d92638';
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 3, 0, 7); ctx.fill();
  // Curl arrow.
  ctx.strokeStyle = 'rgba(14,124,134,0.95)'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(from.x + 96, from.y + dir * 50, 32, dir > 0 ? -2.2 : 2.2, dir > 0 ? -0.55 : 0.55, dir < 0);
  ctx.stroke();
  ctx.fillStyle = '#0a5c63'; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(dir > 0 ? 'curl ↘  (A/D)' : 'curl ↗  (A/D)', from.x + 62, from.y + dir * 104);
  // Weight meter, broadcast style.
  ctx.fillStyle = 'rgba(8,18,34,0.88)';
  roundRect(ctx, 48, 658, 348, 40, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,240,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#9fc3e8'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('WEIGHT', 64, 683);
  const grad = ctx.createLinearGradient(138, 0, 380, 0);
  grad.addColorStop(0, '#38b2ac'); grad.addColorStop(0.65, '#ecc94b'); grad.addColorStop(1, '#e53e3e');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 138, 670, 242, 16, 8); ctx.fill();
  ctx.fillStyle = grad;
  if (aim.power > 0.01) { roundRect(ctx, 138, 670, 242 * aim.power, 16, 8); ctx.fill(); }
  ctx.restore();
}

function drawScoreboard(ctx, state) {
  ctx.save();
  const x0 = 726, y0 = 100, w = 508, h = 58;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  const bg = ctx.createLinearGradient(0, y0, 0, y0 + h);
  bg.addColorStop(0, 'rgba(16,36,66,0.95)'); bg.addColorStop(1, 'rgba(7,16,32,0.95)');
  ctx.fillStyle = bg;
  roundRect(ctx, x0, y0, w, h, 13); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(150,200,250,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  // Team colour tabs.
  ctx.fillStyle = TEAMS[0].color; roundRect(ctx, x0, y0, 10, h, 5); ctx.fill();
  ctx.fillStyle = TEAMS[1].color; roundRect(ctx, x0 + w - 10, y0, 10, h, 5); ctx.fill();
  ctx.textAlign = 'center';
  TEAMS.forEach((team, i) => {
    const x = i === 0 ? x0 + 108 : x0 + w - 108;
    ctx.fillStyle = team.light; ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(team.name + (state.hammer === i ? ' 🔨' : ''), x, y0 + 22);
    for (let k = 0; k < STONES_PER_END; k++) {
      ctx.fillStyle = k < state.remaining[i] ? team.color : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(x - 45 + k * 18, y0 + 40, 5.6, 0, 7); ctx.fill();
    }
  });
  ctx.fillStyle = '#ffffff'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`${state.score[0]} — ${state.score[1]}`, x0 + w / 2, y0 + 50);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(`END ${Math.min(state.end, ENDS)} / ${ENDS}`, x0 + w / 2, y0 + 18);
  ctx.restore();
}

function drawHint(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,18,34,0.85)';
  roundRect(ctx, 420, 658, 812, 40, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,240,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#e3f0ff'; ctx.font = '700 15.5px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(state.hint, 826, 683);
  ctx.restore();
}

function drawBanner(ctx, banner) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,11,22,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Centre panel so the house stays visible behind the result.
  const w = 760, h = 250, x = (VIEW.w - w) / 2, y = 232;
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, 'rgba(18,40,72,0.94)'); bg.addColorStop(1, 'rgba(8,18,36,0.94)');
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('★  H A M M E R  &  H O U S E  ★', VIEW.w / 2, y + 42);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillText(banner.title, VIEW.w / 2, y + 108);
  ctx.fillStyle = '#bcd8f5'; ctx.font = '600 23px system-ui, sans-serif';
  banner.lines.forEach((text, i) => ctx.fillText(text, VIEW.w / 2, y + 152 + i * 36));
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

function drawVignette(ctx) {
  const v = ctx.createRadialGradient(640, 370, 420, 640, 370, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,6,14,0.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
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
