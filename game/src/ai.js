// The CPU skip: reads the house, chooses draw / guard / take-out, and
// throws with human-like error so ends stay winnable but never free.

import { SHEET, PHYS } from './config.js';
import { distanceToTee, previewRest } from './physics.js';

// Pick a target point and weight for the CPU's next stone.
export function planCpuShot(state, rand) {
  const mine = state.stones.filter((s) => s.live && s.team === 1);
  const theirs = state.stones.filter((s) => s.live && s.team === 0);
  const bestTheirs = theirs.sort((a, b) => distanceToTee(a) - distanceToTee(b))[0];
  const bestMine = mine.sort((a, b) => distanceToTee(a) - distanceToTee(b))[0];
  const stonesLeft = state.remaining[1];
  let target, weight, kind;

  if (bestTheirs && distanceToTee(bestTheirs) < 70 &&
      (!bestMine || distanceToTee(bestTheirs) < distanceToTee(bestMine)) && rand() < 0.72) {
    kind = 'take-out';
    target = { x: bestTheirs.x, y: bestTheirs.y };
    weight = 1.28; // firm weight to clear the house
  } else if (bestMine && distanceToTee(bestMine) < 55 && stonesLeft > 1 && rand() < 0.55) {
    kind = 'guard';
    target = { x: SHEET.teeX - 210, y: bestMine.y + (rand() - 0.5) * 30 };
    weight = 0.82;
  } else {
    kind = 'draw';
    const angle = rand() * Math.PI * 2, r = rand() * 34;
    target = { x: SHEET.teeX + Math.cos(angle) * r, y: SHEET.teeY + Math.sin(angle) * r };
    weight = 1.0;
  }
  return { kind, target, weight };
}

// Convert a plan into a release velocity, searching weights against the
// physics preview, then add execution error scaled by difficulty.
export function cpuRelease(state, plan, rand) {
  const from = { x: SHEET.hackX, y: SHEET.teeY };
  const spin = plan.target.y >= SHEET.teeY ? -0.8 : 0.8;
  let best = null;
  for (let speed = PHYS.minThrow; speed <= PHYS.maxThrow; speed += 8) {
    const dx = plan.target.x - from.x, dy = plan.target.y - from.y;
    const d = Math.hypot(dx, dy);
    const stone = {
      team: 1, x: from.x, y: from.y, live: true, thrown: true, angle: 0,
      vx: (dx / d) * speed * plan.weight, vy: (dy / d) * speed * plan.weight, spin,
    };
    if (Math.hypot(stone.vx, stone.vy) > PHYS.maxThrow + 90) continue;
    const rest = previewRest(state.stones, stone, false);
    const err = Math.hypot(rest.x - plan.target.x, rest.y - plan.target.y);
    if (!best || err < best.err) best = { stone, err };
  }
  const wobble = 0.022; // ~2% execution error
  best.stone.vx *= 1 + (rand() - 0.5) * 2 * wobble;
  best.stone.vy += (rand() - 0.5) * 14;
  return best.stone;
}
