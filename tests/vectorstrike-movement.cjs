const fs = require('node:fs');
const assert = require('node:assert/strict');

const source = fs.readFileSync('public/vector3d.js', 'utf8');
const start = source.indexOf('move = function boundedMove(');
const end = source.indexOf('};', start);
assert.ok(start >= 0 && end > start, 'bounded movement recovery is installed');

const implementation = source.slice(start + 'move = '.length, end + 1);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const makeVector = (x, y, z) => ({
  x, y, z,
  copy(other) { this.x = other.x; this.y = other.y; this.z = other.z; return this; },
});
const free = (x) => x <= 0.45;
const player = { pos: makeVector(0.35, 0, 0), walk: 0, moving: 0 };
const maxStep = Math.hypot(0.3, 0);
const move = new Function('free', 'p', 'height', 'V', 'clamp', 'limit',
  `let move = ${implementation}; return move;`)(free, player, () => 0, makeVector, clamp, 100);

for (let frame = 0; frame < 60; frame++) {
  const before = { x: player.pos.x, z: player.pos.z };
  move(player, 0.3, 0, 1 / 60);
  const displacement = Math.hypot(player.pos.x - before.x, player.pos.z - before.z);
  assert.ok(displacement <= maxStep + 1e-6, 'collision recovery never jumps farther than this frame requested');
  assert.ok(free(player.pos.x), 'collision recovery does not place the player inside the obstacle');
}

console.log('PASS Vector Strike movement stays bounded and collision-safe while recovering from a blocked path');
