// Screenshot staging: ?shot=cover|play|end|score builds a seeded,
// mid-game scene through the real game state so captures show the sheet,
// house, both teams, a brush trail, and end/hammer/score on screen.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function placed(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y);
  s.thrown = true; s.angle = angle;
  return s;
}

export function stageShot(state, fx, kind) {
  state.end = 3;
  state.score = [4, 3];
  state.hammer = 0;
  state.remaining = [2, 2];
  state.counting = [];
  state.banner = null;
  const tee = { x: SHEET.teeX, y: SHEET.teeY };
  state.stones = [
    placed(0, tee.x - 18, tee.y + 26, 0.7),          // you, shot stone
    placed(1, tee.x + 34, tee.y - 30, -0.5),         // cpu close second
    placed(0, tee.x - 62, tee.y - 48, 1.2),
    placed(1, tee.x + 74, tee.y + 52, 0.2),
    placed(0, tee.x - 235, tee.y + 12, -0.9),        // guard
    placed(1, tee.x - 150, tee.y - 96, 0.9),
    placed(0, tee.x + 8, tee.y + 96, 0.1),
    placed(1, tee.x - 96, tee.y + 70, -1.3),
  ];
  state.counting = [state.stones[0]];
  // Brush trail sweeping in front of a stone on its way to the house.
  for (let i = 0; i < 26; i++) {
    fx.trail.push({ x: 560 + i * 13, y: SHEET.teeY + Math.sin(i / 3.2) * 26, life: 0.25 + i / 34 });
  }
  const slider = placed(0, 905, SHEET.teeY - 8, 0.8);
  slider.vx = 120; slider.spin = 0.8;
  state.stones.push(slider);
  fx.sweepAt = { x: 945, y: SHEET.teeY - 8 };

  if (kind === 'cover' || kind === 'play') {
    state.phase = 'slide';
    state.hint = 'SWEEP! Move the mouse fast / hold SPACE — brushing carries the stone farther';
  } else if (kind === 'aim') {
    state.phase = 'aim';
    state.aim = { x: tee.x - 30, y: tee.y + 40, power: 0.58, spin: 0.8 };
    state.aimStone = placed(0, SHEET.hackX, SHEET.teeY, 0);
    state.hint = 'Aim with the mouse · hold CLICK to set weight · A/D chooses curl · release to throw';
  } else if (kind === 'score') {
    state.phase = 'banner';
    state.banner = {
      title: 'END 3 — YOU SCORE 2',
      lines: ['Shot stone 1.9 ft from the button', 'YOU 4 — 3 CPU · hammer stays with you', 'Click to start end 4'],
    };
    state.hint = 'Closest stone scores — every stone nearer than their best counts';
  }
  return state;
}
