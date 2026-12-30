// Sheet geometry, teams and tuning for Hammer & House curling.
// The sheet runs left (hack) to right (house) on a 1280x720 canvas.

export const VIEW = { w: 1280, h: 720 };

export const SHEET = {
  left: 70, right: 1210, top: 150, bottom: 650,
  hackX: 150, hogNearX: 330, hogFarX: 930,
  teeX: 1065, teeY: 400,
  ringRadii: [118, 82, 46, 15], // 12ft, 8ft, 4ft, button (scaled)
};

export const STONE_R = 17;
export const STONES_PER_END = 6;      // per team
export const ENDS = 4;

export const TEAMS = [
  { id: 'you', name: 'YOU', color: '#d92638', dark: '#8f1424', light: '#ff7a86' },
  { id: 'cpu', name: 'CPU', color: '#0e7c86', dark: '#074f56', light: '#4fd1c5' },
];

// Physics tuning, in px and seconds.
export const PHYS = {
  friction: 46,        // px/s^2 deceleration on plain ice
  sweptFriction: 24,   // while the brush is working the stone
  curlAccel: 26,       // lateral px/s^2 at full spin, fades as stone slows
  stopSpeed: 4,
  restitution: 0.92,   // stone-on-stone energy kept
  minThrow: 150, maxThrow: 620, // px/s release speed range
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
