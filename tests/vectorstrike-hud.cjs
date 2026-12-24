'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const hud=fs.readFileSync('public/vector3d-hud.js','utf8');
const game=fs.readFileSync('public/vector3d.js','utf8');
const html=fs.readFileSync('public/vector3d.html','utf8');
const lobby=fs.readFileSync('public/vector3d-lobby.js','utf8');
assert.doesNotThrow(()=>new vm.Script(hud,{filename:'vector3d-hud.js'}),'Vector Strike HUD must parse as valid JavaScript');
assert.doesNotThrow(()=>execFileSync(process.execPath,['--input-type=module','--check'],{input:game}),'Vector Strike game engine must parse as an ES module');
assert.equal(hud.split('function spaceOut(').length-1,1,'touch spacing must have one active implementation');
assert.ok(hud.includes('window.VS?.openTacticalMap'),'mobile HUD opens the shared tactical map renderer');
assert.ok(hud.includes("b.textContent='MAP'"),'multiplayer HUD has a visible map button');
assert.ok(hud.includes("const CONTROLS=['#stick','#hip','#posture','#equipControls button','#actions button'"),'touch spacing includes equipment and action controls');
assert.ok(!hud.includes('function spaceOut(){return;'),'touch spacing is not disabled by an unconditional return');
assert.ok(game.includes('vehicle.fuel=Math.max(0,vehicle.fuel-Math.hypot(x,z)*dt*.18)'),'driving consumes vehicle fuel');
assert.ok(game.includes('Vehicle entered · drive with movement controls'),'vehicle entry provides driving feedback');
assert.ok(game.includes('Vehicle exited'),'vehicle exit is available');
assert.ok(game.includes('walls=walls.filter(w=>w!==car.obstacle)'),'entering a vehicle removes its own collision obstacle');
assert.ok(game.includes("mode==='Battle Royale'?spot(0,0,limit*.88)"),'Battle Royale enemy drops are distributed throughout the playable map');
assert.ok(game.includes("i.kind==='ammo'&&i.id===b.weapon&&b.reserve<W[b.weapon].mag*3"),'NPCs consider ammunition when resupply is needed');
assert.ok(game.includes('const riskLimit=urgent?.92:confident?.72:.38'),'NPC loot decisions account for urgency and confidence under nearby threat');
console.log('PASS Vector Strike HUD syntax, multiplayer tactical-map access, active touch-control spacing, and vehicle basics');


// Vector Strike weapon rig, pose, and camera-aligned targeting regressions.
assert.ok(game.includes("gun.userData.gripRig=gripRig"),'first-person arms and hands are attached to the equipped weapon');
assert.ok(game.includes("hands.userData.leftArm.position.set"),'support hand animates with the reload instead of floating independently');
assert.ok(!game.includes('camera.userData.fpArms'),'detached camera-space placeholder arms are removed');
assert.ok(game.includes("u.arms[j].rotation.x+=(armTarget+swing*.10-u.arms[j].rotation.x)*.22"),'third-person arms animate through ready, ADS, movement, and reload poses');
assert.ok(game.includes('function holdWeapon(b,u,aimingPose,runPose,reloadPose)')&&game.includes('function shoulderCamera()'),'third-person weapon follows the operator combat pose');
assert.ok(game.includes("g.rotation.set(-.08,0,-.10)"),'lobby weapon points forward instead of being rotated upright');
assert.ok(game.includes("function actor(t,pos,isPlayer=false){let g=soldier("),'combat NPCs use the tactical soldier rig rather than random non-combat outfits');
assert.ok(game.includes("camera.getWorldDirection(V()).normalize()"),'hitscan follows the actual camera center ray');
assert.ok(game.includes("p.g.userData.gun?.localToWorld(V(0,0,-.62))"),'third-person tracers begin at the visible weapon muzzle');
assert.ok(game.includes('cumulativeTeamScore()'),'match score display continues using the cumulative team score');
assert.ok(game.includes('roundWins'),'round-win tally remains separate from per-round elimination counters');
console.log('PASS Vector Strike weapon grip rig, combat poses, camera-aligned targeting, and match score persistence invariants');
