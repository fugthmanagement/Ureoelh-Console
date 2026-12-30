import assert from 'node:assert/strict';
import {chooseShot,segmentClear,transitionShot} from '../public/city-cinematic-core.js';
const room=p=>p.x< -3||p.x>3||p.z< -3||p.z>3||p.y<.2||p.y>2.8||p.x>1&&p.x<1.4&&p.z>-.8&&p.z<.8;
const target={x:0,y:1.45,z:0};
const shot=chooseShot(target,{heading:Math.PI/2,range:3.5,height:3.2,blocked:room,low:.25,high:2.75});assert.ok(shot&&!room(shot.position));assert.ok(segmentClear(target,shot.position,room));assert.ok(shot.position.y<=2.75);
const a={x:0,y:1.7,z:0},b={x:0,y:1.7,z:2};const moved=transitionShot(a,b,.1,room);assert.ok(moved.z>0&&moved.z<2);assert.ok(segmentClear(a,moved,room));
const across={x:2,y:1.7,z:0};assert.deepEqual(transitionShot(a,across,.35,room),across);assert.equal(segmentClear(a,across,room),false);
const outside=chooseShot(target,{heading:0,range:4,height:2.3,blocked:()=>false});assert.deepEqual(outside.position,{x:0,y:2.3,z:4});
console.log('PASS cinematic collision-safe sightline, room ceiling, smooth steps, wall-obstructed intentional cut');
