const fs = require('node:fs');
const assert = require('node:assert/strict');

const game = fs.readFileSync('public/vector3d.js', 'utf8');
const arena = fs.readFileSync('public/vector-arena.js', 'utf8');
const html = fs.readFileSync('public/vector3d.html', 'utf8');
const css = fs.readFileSync('public/vector3d.css', 'utf8');
const sw = fs.readFileSync('public/sw.js', 'utf8');

assert.match(game, /a\.downedTimer=22/, 'lethal hits enter a shared downed window');
assert.match(game, /if\(a\.hp<=0&&!a\.downed&&!a\.forceDeath\)/, 'downed/revive works in Battle Royale as well as other modes');
assert.match(game, /reviveProgress>=5/, 'revives require a five-second assist channel');
assert.match(game, /setReviveHeld:v=>\{reviveHeld=!!v\}/, 'hold input is connected to the game simulation');
assert.match(game, /a\.weapon=0;a\.ammo=Math\.max\(8,a\.ammo\|\|0\)/, 'downed NPCs switch to a pistol');
assert.match(game, /a\.pos\.distanceTo\(b\.pos\)<11/, 'downed NPC pistol defense is close range only');
assert.match(game, /a\.downed\|\|a\.team===b\.team/, 'AI does not select downed allies as enemy targets');
assert.match(game, /REVIVED BY /, 'NPCs can revive downed player teammates');
assert.match(game, /ALLY REVIVED/, 'player and NPC rescue completion is surfaced');
assert.match(game, /body\.scale\.y=1/, 'hit posture never scales the character smaller');
assert.match(arena, /Auto sentry online · 150 rounds/, 'sentry deploys with a finite ammo pool');
assert.match(arena, /q\.ammo--/, 'sentry spends ammunition when firing');
assert.match(arena, /e\.pos\.distanceTo\(q\.g\.position\)<\(q\.range\|\|58\)/, 'sentry scans a useful local radius');
assert.match(arena, /streakDamage\(tgt,9\*api\.flak\(tgt\),q\.owner,'sentry'\)/, 'sentry kills are attributed to the calling player or NPC');
assert.match(html, /id="reviveButton"/, 'touch HUD exposes the revive hold control');
assert.match(html, /data-streak="sentry"/, 'auto sentry is selectable from the in-match scorestreak picker');
assert.match(game, /useStreak\(b\.dataset\.streak\)/, 'scorestreak picker invokes the real game action');
assert.match(css, /conic-gradient\(#ffe07a var\(--revive-progress,0%\)/, 'revive button shows circular progress');
assert.match(sw, /ureoelh-v128/, 'offline cache is invalidated for this release');
assert.match(sw, /vector3d\\.js\\?v=29/, 'offline manifest precaches the new engine');
assert.match(sw, /vector-arena\.js\?v=7/, 'offline manifest precaches the new sentry module');

console.log('PASS Vector Strike downed/revive, close-range pistol defense, sentry ammo/targeting, and cache invariants');
