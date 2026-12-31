import assert from 'node:assert/strict';
import {darkAt,drivingHour,resolveHeadlights,lightProfile,routeTurn,indicatorBits} from '../public/city-vehicle-lights-core.js';
assert.equal(drivingHour(0),16);assert.equal(darkAt(80),true);assert.equal(darkAt(560),false);assert.equal(darkAt(440),true);
assert.equal(resolveHeadlights({clock:100,driver:true}),true);assert.equal(resolveHeadlights({clock:0,driver:true}),false);assert.equal(resolveHeadlights({clock:100,driver:false}),false);assert.equal(resolveHeadlights({clock:100,driver:true,mode:'off'}),false);assert.equal(resolveHeadlights({clock:0,driver:true,mode:'on'}),true);
assert.equal(resolveHeadlights({clock:85,driver:true,profile:'manual'}),false);assert.equal(resolveHeadlights({clock:105,driver:true,profile:'manual'}),true);assert.equal(resolveHeadlights({clock:310,driver:true,profile:'forgetful'}),false);
const profiles=Array.from({length:200},(_,i)=>lightProfile(i));assert.ok(profiles.filter(p=>p==='automatic').length>95);assert.ok(profiles.includes('manual')&&profiles.includes('forgetful'));
const start={x:0,z:0};assert.equal(routeTurn(start,0,[{x:0,z:8},{x:12,z:8}]),'left');assert.equal(routeTurn(start,0,[{x:0,z:8},{x:-12,z:8}]),'right');assert.equal(routeTurn(start,0,[{x:0,z:25},{x:12,z:25}]),'off');assert.equal(routeTurn(start,0,[{x:2,z:3},{x:2,z:27}]),'off');assert.equal(routeTurn(start,0,[{x:0,z:3},{x:0,z:15}]),'off');
assert.deepEqual(indicatorBits('left',.1),{left:true,right:false,flash:true});assert.equal(indicatorBits('left',.6).flash,false);assert.deepEqual(indicatorBits('hazard',1),{left:true,right:true,flash:true});
console.log('PASS game-clock automatic headlights, deterministic NPC manual/forgetful profiles, predictive turns and blink cycle');
