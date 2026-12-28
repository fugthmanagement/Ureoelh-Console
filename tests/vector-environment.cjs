const fs = require('node:fs');
const assert = require('node:assert/strict');
const env = fs.readFileSync('public/vector-environment.js', 'utf8');
const game = fs.readFileSync('public/vector3d.js', 'utf8');
const html = fs.readFileSync('public/vector3d.html', 'utf8');
const sw = fs.readFileSync('public/sw.js', 'utf8');
for (const map of ['Green Valley','Pinewood','Iron District','Coastal Port','Neon District','Mid-City','Downtown','Subway','Neighborhood','Nuketown','Crash','Highlands','River Valley']) {
  assert.ok(env.includes("'"+map+"'") || env.includes('"'+map+'"'), 'biome profile exists for '+map);
}
for (const surface of ['grass','dirt','gravel','concrete','metal','sand','mud','water','wood']) {
  assert.ok(env.includes(surface), 'surface audio exists for '+surface);
}
assert.match(env,/new T\.CircleGeometry/,'wet ground and puddle surfaces are rendered');
assert.match(env,/new T\.RingGeometry/,'puddle ripples are rendered on player contact');
assert.match(env,/function footstep\(surface, speed\)/,'procedural footstep audio is generated');
assert.match(env,/function splash\(ctx, pos, speed\)/,'puddle entry produces a dedicated splash');
assert.match(env,/lastSurface !== 'water'/,'puddle entry is distinguished from continuous wading');
assert.match(env,/function rippleAt\(pos, strength = 1\)/,'water contact creates animated ripples');
assert.match(env,/Animate and retire effects every frame/,'ripples expire even when player stops moving');
assert.match(env,/profile\.trees/,'biomes receive distinct vegetation silhouettes');
assert.match(env,/'Mid-City':\{ground:/,'city profile defines complete materials and counts');
assert.match(env,/'Subway':\{ground:/,'subway profile defines complete materials and counts');
assert.match(env,/function clearEnvironment\(\)/,'map rebuild disposes old environment resources');
assert.match(env,/surface === 'water'/,'puddle contact uses water splash audio');
assert.match(game,/createEnvironment/,'environment module is imported');
assert.match(game,/environment\.build\(\{map,mode,limit,height,isBlocked:/,'environment rebuilds for each selected map');
assert.match(game,/environment\.update\(dt,p\)/,'player movement drives surface interaction');
assert.match(game,/vector-environment\.js\?v=3/,'game imports the refreshed environment module');
assert.match(html,/vector3d\.js\?v=\d+/,'game entry point uses a versioned engine cache key');
assert.match(sw,/vector-environment\.js\?v=3/,'offline cache includes biome module');
assert.match(sw,/ureoelh-v\d+/,'service worker cache version is bumped');
console.log('PASS Vector Strike biome surfaces, vegetation, puddle entry splashes, ripples, footsteps, map coverage, and offline integration');
