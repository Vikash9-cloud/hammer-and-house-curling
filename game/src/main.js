// Hammer & House: a complete curling match against the CPU skip.
// Aim with the mouse, hold to set weight, A/D for curl, release to throw,
// then sweep with fast mouse movement or SPACE to carry the stone.

import { SHEET, TEAMS, ENDS, STONES_PER_END, PHYS, mulberry32 } from './config.js';
import { makeStone, stepStones, anyMoving, scoreEnd, speedOf } from './physics.js';
import { planCpuShot, cpuRelease } from './ai.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, setRumble, clack, swish, cheer } from './audio.js';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rand = mulberry32(Number(params.get('seed') || 7));

const state = {
  phase: 'title', // title | aim | slide | cpu | banner | over
  end: 1, score: [0, 0], hammer: 0, turn: 0,
  remaining: [STONES_PER_END, STONES_PER_END],
  stones: [], counting: [], banner: null,
  aim: { x: SHEET.teeX, y: SHEET.teeY, power: 0, spin: 0.8 },
  aimStone: null, hint: '',
};
const fx = { trail: [], particles: [], sweepAt: null, callout: null };
const mouse = { x: 900, y: 400, down: false, speed: 0, lastX: 900, lastY: 400 };
let charging = false, chargeDir = 1, cpuTimer = 0, settleTimer = 0, sweepCooldown = 0;

function newMatch() {
  state.end = 1; state.score = [0, 0]; state.hammer = 0;
  startEnd();
}

function startEnd() {
  state.stones = []; state.counting = []; state.banner = null;
  state.remaining = [STONES_PER_END, STONES_PER_END];
  state.turn = 1 - state.hammer; // hammer throws last
  nextTurn();
}

function nextTurn() {
  if (state.remaining[0] === 0 && state.remaining[1] === 0) return finishEnd();
  if (state.remaining[state.turn] === 0) state.turn = 1 - state.turn;
  if (state.turn === 0) {
    state.phase = 'aim';
    state.aimStone = makeStone(0, SHEET.hackX, SHEET.teeY);
    state.aim.power = 0; charging = false;
    state.hint = 'Aim with the mouse · hold CLICK to set weight · A/D chooses curl · release to throw';
  } else {
    state.phase = 'cpu'; cpuTimer = 0.9;
    state.hint = 'CPU skip is reading the house…';
  }
}

function throwPlayer() {
  const from = { x: SHEET.hackX, y: SHEET.teeY };
  const dx = state.aim.x - from.x, dy = state.aim.y - from.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const speed = PHYS.minThrow + state.aim.power * (PHYS.maxThrow - PHYS.minThrow);
  const s = state.aimStone;
  s.vx = (dx / d) * speed; s.vy = (dy / d) * speed;
  s.spin = state.aim.spin; s.thrown = true;
  state.stones.push(s);
  state.remaining[0]--;
  state.phase = 'slide'; settleTimer = 0;
  state.hint = 'SWEEP! Move the mouse fast / hold SPACE — brushing carries the stone farther';
}

function throwCpu() {
  const plan = planCpuShot(state, rand);
  const stone = cpuRelease(state, plan, rand);
  state.stones.push(stone);
  state.remaining[1]--;
  state.phase = 'slide'; settleTimer = 0;
  state.hint = `CPU plays a ${plan.kind}…`;
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.counting = result.counting;
  if (result.team >= 0) {
    state.score[result.team] += result.points;
    state.hammer = 1 - result.team;
    if (result.team === 0) cheer(result.points >= 3);
  }
  const last = state.end >= ENDS;
  const winner = state.score[0] === state.score[1] ? -1 : (state.score[0] > state.score[1] ? 0 : 1);
  state.banner = {
    title: last
      ? (winner === 0 ? '🏆 YOU WIN THE MATCH' : winner === 1 ? 'CPU TAKES THE MATCH' : 'MATCH TIED')
      : `END ${state.end} — ${result.team === -1 ? 'BLANK END' : `${TEAMS[result.team].name} SCORE ${result.points}`}`,
    lines: [
      `YOU ${state.score[0]} — ${state.score[1]} CPU`,
      last ? 'Click to play a new match' : `Hammer: ${TEAMS[state.hammer].name} · click for end ${state.end + 1}`,
    ],
  };
  state.phase = last ? 'over' : 'banner';
  state.hint = 'Closest stone scores — every stone nearer than their best counts';
}

function update(dt) {
  fx.trail = fx.trail.filter((t) => (t.life -= dt * 0.55) > 0);
  fx.particles = fx.particles.filter((p) => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt;
    return (p.life -= dt * 0.9) > 0;
  });

  if (state.phase === 'aim' && charging) {
    state.aim.power += chargeDir * dt * 0.85;
    if (state.aim.power >= 1) { state.aim.power = 1; chargeDir = -1; }
    if (state.aim.power <= 0) { state.aim.power = 0; chargeDir = 1; }
  }
  if (state.phase === 'cpu') {
    cpuTimer -= dt;
    if (cpuTimer <= 0) throwCpu();
  }
  if (state.phase === 'slide') {
    const moving = state.stones.filter((s) => s.live && speedOf(s) > PHYS.stopSpeed);
    const lead = moving.sort((a, b) => b.x - a.x)[0];
    let sweep = null;
    fx.sweepAt = null;
    if (lead && (mouse.speed > 520 || keys.has(' '))) {
      sweep = { x: lead.x + 42, y: lead.y, strength: 1 };
      fx.sweepAt = { x: lead.x + 36, y: lead.y };
      fx.trail.push({ x: sweep.x, y: sweep.y + Math.sin(performance.now() / 40) * 14, life: 1 });
      sweepCooldown -= dt;
      if (sweepCooldown <= 0) { swish(); sweepCooldown = 0.28; }
    }
    const events = [];
    stepStones(state.stones, dt, sweep, events);
    for (const e of events) {
      if (e.type === 'hit') {
        clack(e.power);
        burst(e.x, e.y, '#ffffff', Math.min(16, 4 + e.power / 26));
      }
    }
    setRumble(lead ? speedOf(lead) / 2600 : 0);
    if (!anyMoving(state.stones)) {
      settleTimer += dt;
      if (settleTimer > 0.55) {
        setRumble(0);
        state.counting = scoreEnd(state.stones).counting;
        state.turn = 1 - state.turn;
        nextTurn();
      }
    }
  }
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, v = 30 + rand() * 130;
    fx.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 1.6 + rand() * 2.4, life: 0.8, color });
  }
}

const keys = new Set();
function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height),
  };
}
canvas.addEventListener('mousemove', (e) => {
  const p = toGame(e);
  mouse.speed = Math.hypot(p.x - mouse.lastX, p.y - mouse.lastY) * 14;
  mouse.lastX = mouse.x = p.x; mouse.lastY = mouse.y = p.y;
  if (state.phase === 'aim' && !charging) { state.aim.x = p.x; state.aim.y = p.y; }
});
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  mouse.down = true;
  if (state.phase === 'title') return newMatch();
  if (state.phase === 'banner') { state.end++; return startEnd(); }
  if (state.phase === 'over') return newMatch();
  if (state.phase === 'aim') { charging = true; chargeDir = 1; state.aim.power = 0; }
});
window.addEventListener('mouseup', () => {
  mouse.down = false;
  if (state.phase === 'aim' && charging) { charging = false; throwPlayer(); }
});
window.addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key.toLowerCase() === 'a') state.aim.spin = 0.8;
  if (e.key.toLowerCase() === 'd') state.aim.spin = -0.8;
  if (e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

state.banner = {
  title: 'HAMMER & HOUSE',
  lines: ['Curling vs the CPU skip — 4 ends, 6 stones each', 'Draw, guard, take out. Sweep to carry your stone.', 'Click to play'],
};
state.hint = 'Mouse aim · hold click for weight · A/D curl · sweep with mouse / SPACE';
state.remaining = [STONES_PER_END, STONES_PER_END];
if (params.get('shot')) stageShot(state, fx, params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  mouse.speed *= 0.82;
  if (!params.get('shot')) update(dt);
  drawScene(ctx, state, fx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
