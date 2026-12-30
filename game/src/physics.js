// Stone physics: sliding friction, curl from spin, sweeping, collisions,
// and end scoring by distance to the tee.

import { SHEET, STONE_R, PHYS } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, live: true, thrown: false };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

export function anyMoving(stones) {
  return stones.some((s) => s.live && speedOf(s) > PHYS.stopSpeed);
}

// Advance every live stone one step. sweep is {x, y, strength} or null:
// brushing near a moving stone cuts its friction and straightens its curl.
export function stepStones(stones, dt, sweep, events) {
  for (const s of stones) {
    if (!s.live) continue;
    const sp = speedOf(s);
    if (sp <= PHYS.stopSpeed) { s.vx = 0; s.vy = 0; continue; }
    const ux = s.vx / sp, uy = s.vy / sp;
    const swept = sweep && Math.hypot(s.x - sweep.x, s.y - sweep.y) < 95;
    const fric = swept ? PHYS.sweptFriction : PHYS.friction;
    // Curl: lateral acceleration, strongest late in the slide.
    const curlScale = s.spin * PHYS.curlAccel * Math.min(1, 140 / Math.max(sp, 40));
    const straighten = swept ? 0.45 : 1;
    s.vx += (-uy * curlScale * straighten - ux * fric) * dt;
    s.vy += (ux * curlScale * straighten - uy * fric) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (s.y < SHEET.top + STONE_R || s.y > SHEET.bottom - STONE_R ||
        s.x > SHEET.right - STONE_R || s.x < SHEET.left - 40) {
      s.live = false; s.vx = 0; s.vy = 0;
      events.push({ type: 'out', stone: s });
    }
  }
  collide(stones, events);
}

// Equal-mass elastic collisions with a little energy loss: take-outs fly,
// gentle taps nudge, exactly the shots curling is built on.
function collide(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (!a.live || !b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = STONE_R * 2;
      if (d2 === 0 || d2 >= min * min) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * PHYS.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      events.push({ type: 'hit', power: rel, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    }
  }
}

export function distanceToTee(s) {
  return Math.hypot(s.x - SHEET.teeX, s.y - SHEET.teeY);
}

// Stones counting in the house: the team with the closest stone scores one
// for each of its stones nearer than the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((s) => s.live && distanceToTee(s) <= SHEET.ringRadii[0] + STONE_R)
    .sort((a, b) => distanceToTee(a) - distanceToTee(b));
  if (!inHouse.length) return { team: -1, points: 0, counting: [] };
  const winner = inHouse[0].team;
  const counting = [];
  for (const s of inHouse) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}

// Simulate a throw on a clone to preview where the stone would rest.
export function previewRest(stones, throwStone, sweep) {
  const clone = stones.map((s) => ({ ...s }));
  const t = { ...throwStone };
  clone.push(t);
  const events = [];
  for (let i = 0; i < 60 * 14 && anyMoving(clone); i++) {
    stepStones(clone, 1 / 60, sweep ? { x: t.x, y: t.y, strength: 1 } : null, events);
  }
  return t;
}
