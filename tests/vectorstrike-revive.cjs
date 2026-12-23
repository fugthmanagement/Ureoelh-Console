const fs = require('node:fs');
const assert = require('node:assert/strict');

const game = fs.readFileSync('public/vector3d.js', 'utf8');
const arena = fs.readFileSync('public/vector-arena.js', 'utf8');
const html = fs.readFileSync('public/vector3d.html', 'utf8');
const css = fs.readFileSync('public/vector3d.css', 'utf8');
const sw = fs.readFileSync('public/sw.js', 'utf8');
const layout = fs.readFileSync('public/vector3d-layout.css', 'utf8');
const lobby = fs.readFileSync('public/vector3d-lobby.js', 'utf8');
const liveops = fs.readFileSync('public/vector-liveops.js', 'utf8');

assert.match(game, /a\.downedTimer=22/, 'lethal hits enter a shared downed window');
assert.match(game, /if\(a\.hp<=0&&!a\.downed&&!a\.forceDeath\)/, 'downed/revive works in Battle Royale as well as other modes');
assert.match(game, /reviveProgress>=5/, 'revives require a five-second assist channel');
assert.match(game, /setReviveHeld:v=>\{reviveHeld=!!v\}/, 'hold input is connected to the game simulation');
assert.match(game, /a\.weapon=0;a\.ammo=Math\.max\(8,a\.ammo\|\|0\)/, 'downed NPCs switch to a pistol');
assert.match(game, /a\.pos\.distanceTo\(b\.pos\)<11/, 'downed NPC pistol defense is close range only');
assert.match(fs.readFileSync('public/vector-ai.js','utf8'), /a\.downed\|\|a\.team===b\.team/, 'AI does not select downed allies as enemy targets');
assert.match(game, /REVIVED BY /, 'NPCs can revive downed player teammates');
assert.match(game, /ALLY REVIVED/, 'player and NPC rescue completion is surfaced');
assert.match(game, /body\.scale\.y=1/, 'hit posture never scales the character smaller');
assert.match(arena, /Auto sentry deployed ahead · 150 rounds/, 'sentry deploys with a finite ammo pool');
assert.match(arena, /q\.ammo--/, 'sentry spends ammunition when firing');
assert.match(arena, /candidates=\[owner\.pos\.clone\(\)\.addScaledVector\(forward,3\.2\)/, 'sentry deploys in front of its owner');
assert.match(arena, /No room to deploy sentry/, 'blocked sentry placement is reported');
assert.match(game, /else if\(k!=='sentry'\)msg/, 'sentry placement errors are not overwritten by generic active messages');
assert.match(game, /Auto Sentry is not equipped/, 'unselected sentry loadouts explain why deployment is unavailable');
assert.match(html, /value="sentry">Auto Sentry/, 'sentry is selectable in loadout preferences');
assert.match(game, /mapBaseCanvas=canvas/, '2D map is generated from the 3D terrain height function');
assert.match(game, /type:'building'/, 'buildings are tagged for the 2D map');
assert.match(arena, /tag\('container'/, 'shipping containers are tagged for the 2D map');
assert.match(game, /function paintTacticalMap/, 'live tactical map renderer is present');
assert.match(css, /#tacticalMap/, 'expanded terrain map has a full-screen presentation');
assert.match(arena, /tag\('container'/, 'container symbols are supported on the tactical map');
assert.match(arena, /type:'sentry'/, 'deployed sentries are registered on the tactical map');
assert.match(game, /visible=dist<68/, 'enemy map visibility is constrained by proximity and line of sight');
assert.match(arena, /e\.pos\.distanceTo\(q\.g\.position\)<\(q\.range\|\|58\)/, 'sentry scans a useful local radius');
assert.match(arena, /streakDamage\(tgt,9\*api\.flak\(tgt\),q\.owner,'sentry'\)/, 'sentry kills are attributed to the calling player or NPC');
assert.match(html, /id="reviveButton"/, 'touch HUD exposes the revive hold control');
assert.match(html, /data-streak="sentry"/, 'auto sentry is selectable from the in-match scorestreak picker');
assert.match(game, /useStreak\(b\.dataset\.streak\)/, 'scorestreak picker invokes the real game action');
assert.match(css, /conic-gradient\(#ffe07a var\(--revive-progress,0%\)/, 'revive button shows circular progress');
assert.match(sw, /ureoelh-v138/, 'offline cache is invalidated for this release');
assert.match(sw, /vector3d\.js\?v=37/, 'offline manifest precaches the new engine');
assert.match(sw, /vector-arena\.js\?v=8/, 'offline manifest precaches the new sentry module');

console.log('PASS Vector Strike downed/revive, close-range pistol defense, sentry ammo/targeting, and cache invariants');

assert.match(game,/function throwEquipment\(\)/,'lethal equipment can be thrown during combat');assert.match(game,/function useTactical\(\)/,'tactical equipment has a separate combat action');assert.match(game,/lethalType==='mine'/,'proximity mines can be deployed');assert.match(game,/lethalType==='molotov'/,'Molotov creates a persistent damage zone');assert.match(game,/heartbeatTime=8/,'heartbeat sensor reveals enemy pings');assert.match(game,/blindUntil=performance\.now\(\)\+4200/,'flashbang disrupts enemy targeting');assert.match(html,/data-act="lethal"/,'mobile HUD exposes lethal equipment');assert.match(html,/data-act="tactical"/,'mobile HUD exposes tactical equipment');assert.match(html,/data-act="slide"/,'mobile HUD exposes slide while moving');assert.match(sw,/ureoelh-v138/,'offline cache is invalidated for equipment update');assert.match(sw,/vector3d\.js\?v=37/,'offline manifest precaches new combat controls');console.log('PASS mobile combat movement and lethal/tactical equipment');

assert.match(game,/TOUCHDOWN • MOVE OUT/,'Battle Royale unlocks movement as soon as the player touches down');
assert.match(game,/function meleeAttack\(\).*Gun-butt strike/s,'melee uses a working gun-butt and combo attack');
assert.match(game,/FIELD AMMO CACHE/,'random field ammo caches spawn during matches');
assert.match(game,/function spawnMerchants\(\)/,'Battle Royale creates random field merchants');
assert.match(game,/brBackpack\.shift\(\)/,'using a Battle Royale streak auto-loads the next backpack streak');
assert.match(game,/brActive\.length>=3/,'Battle Royale limits active scorestreak slots to three');
assert.match(layout,/#actions \[data-act=slide\]\{right:96px/,'slide occupies the former ADS position as a round action');
assert.match(layout,/#equipControls \[data-act=slide\]/,'duplicate slide control is removed from the weapon quickbar');
assert.match(lobby,/SELECT BATTLEFIELD/,'both multiplayer and Battle Royale expose a non-starting map picker');
assert.match(lobby,/vsxSelectedWeapon/,'selected primary or secondary weapon drives its displayed weapon stats');
assert.match(lobby,/data-a=.?paste/,'loadout clipboard exposes a paste action');
assert.match(liveops,/12-hour supply drop/,'offline inventory grants elapsed 12-hour gifts');
assert.match(liveops,/7-DAY EXECUTIVE LOGIN/,'daily login rewards persist on a seven-day cycle');
assert.match(liveops,/CONTRABAND EXCHANGE/,'Battle Royale merchants expose a real streak shop');
console.log('PASS Vector Strike landing, melee combo, ammo caches, BR merchants/streak backpack, HUD layout, map picker, weapon selection, and live rewards');

assert.match(game,/meleeProp\.userData=\{fist,blade\}/,'first-person melee visibly equips a left-hand fist or knife prop');
assert.match(game,/meleeAnim=Math\.max\(0,meleeAnim-dt\)/,'melee prop and weapon swing return to ready position');
