// Screenshot staging: ?shot=cover|aim|takeout|score builds a seeded,
// mid-game scene through the real game state so captures show the sheet,
// house, both teams, sweepers and a brush trail, and end/hammer/score.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function placed(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y);
  s.thrown = true; s.angle = angle;
  return s;
}

function houseStones(tee) {
  return [
    placed(0, tee.x - 16, tee.y + 24, 0.7),          // you, shot stone
    placed(1, tee.x + 36, tee.y - 30, -0.5),         // cpu close second
    placed(0, tee.x - 64, tee.y - 46, 1.2),
    placed(1, tee.x + 76, tee.y + 50, 0.2),
    placed(0, tee.x - 238, tee.y + 14, -0.9),        // guard
    placed(1, tee.x - 152, tee.y - 94, 0.9),
    placed(0, tee.x + 10, tee.y + 94, 0.1),
    placed(1, tee.x - 98, tee.y + 68, -1.3),
  ];
}

function spray(fx, x, y, n, spread = 46) {
  for (let i = 0; i < n; i++) {
    fx.particles.push({
      x: x + ((i * 37) % spread) - spread / 2,
      y: y + ((i * 53) % 34) - 17,
      vx: 0, vy: 0, r: 1.4 + (i % 4) * 0.7,
      life: 0.55 + (i % 5) * 0.1, color: '#ffffff',
    });
  }
}

export function stageShot(state, fx, kind) {
  state.end = 3;
  state.score = [4, 3];
  state.hammer = 0;
  state.remaining = [2, 2];
  state.counting = [];
  state.banner = null;
  fx.callout = null;
  const tee = { x: SHEET.teeX, y: SHEET.teeY };
  state.stones = houseStones(tee);
  state.counting = [state.stones[0]];

  if (kind === 'cover' || kind === 'play') {
    // Your stone sliding in with both sweepers working it hard.
    state.phase = 'slide';
    for (let i = 0; i < 30; i++) {
      fx.trail.push({ x: 520 + i * 12.5, y: SHEET.teeY - 6 + Math.sin(i / 3.4) * 22, life: 0.2 + i / 36 });
    }
    const slider = placed(0, 872, SHEET.teeY - 10, 0.8);
    slider.vx = 140; slider.spin = 0.8;
    state.stones.push(slider);
    fx.sweepAt = { x: 908, y: SHEET.teeY - 10 };
    spray(fx, 945, SHEET.teeY - 10, 26);
    fx.callout = { x: 640, y: 248, text: 'SWEEP! SWEEP!', color: '#d92638' };
    state.hint = 'SWEEP! Move the mouse fast / hold SPACE — brushing carries the stone farther';
  } else if (kind === 'aim') {
    state.phase = 'aim';
    state.aim = { x: tee.x - 28, y: tee.y + 38, power: 0.58, spin: 0.8 };
    state.aimStone = placed(0, SHEET.hackX, SHEET.teeY, 0);
    fx.callout = { x: 520, y: 248, text: 'DRAW TO THE BUTTON', color: '#0e7c86' };
    state.hint = 'Aim with the mouse · hold CLICK to set weight · A/D chooses curl · release to throw';
  } else if (kind === 'takeout') {
    // Impact frame: your stone smashes the CPU stone out of the house.
    state.phase = 'slide';
    state.stones = houseStones(tee).slice(0, 7);
    const hit = placed(0, tee.x - 52, tee.y - 34, 1.9);
    hit.vx = 260; hit.vy = -60;
    const victim = placed(1, tee.x - 14, tee.y - 48, -0.4);
    victim.vx = 320; victim.vy = -140;
    state.stones.push(hit, victim);
    state.counting = [state.stones[0]];
    for (let i = 0; i < 24; i++) {
      fx.trail.push({ x: 640 + i * 13, y: SHEET.teeY + 30 - i * 2.6, life: 0.2 + i / 30 });
    }
    spray(fx, tee.x - 30, tee.y - 42, 42, 90);
    fx.callout = { x: 700, y: 248, text: 'TAKE-OUT! 💥', color: '#d92638' };
    state.hint = 'Take-out weight: smash their shot stone clean out of the house';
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
