import assert from 'node:assert/strict';
import {makeArcadeFlight,stepArcadeFlight,planeKinds} from '../public/city-aircraft-core.js';
const world={surface:()=>0,bounds:{minX:-2000,maxX:500,minZ:-2000,maxZ:500},water:()=>false,blocked:()=>false};
for(const kind of Object.keys(planeKinds)){
 const q=makeArcadeFlight({x:-150,y:0,z:-800},0,kind,0);for(let i=0;i<12;i++)stepArcadeFlight(q,{pitch:1},.1,world);assert.equal(q.airborne,false);assert.equal(q.y,0);
 for(let i=0;i<45;i++)stepArcadeFlight(q,{throttle:true},.1,world);assert.equal(q.airborne,false);assert.ok(q.speed>planeKinds[kind].launch);const z=q.z;
 for(let i=0;i<20;i++)stepArcadeFlight(q,{throttle:true,pitch:1,turn:.25},.1,world);assert.ok(q.airborne&&q.y>4&&q.z>z&&q.bank<0);assert.equal(q.lastLand.y,0);
 for(let i=0;i<200;i++){stepArcadeFlight(q,{brake:true,pitch:-1},.1,world);if(!q.airborne&&q.speed<.1)break}assert.equal(q.airborne,false);assert.equal(q.y,0);assert.ok(q.speed<.1);
}
const wall=makeArcadeFlight({x:0,y:0,z:0},0,'light',0);for(let i=0;i<80;i++)stepArcadeFlight(wall,{throttle:true},.1,{...world,blocked:(x,z)=>z>3});assert.ok(wall.z<=3);assert.equal(wall.airborne,false);
console.log('PASS fictional ground roll, explicit pitch lift, banking, descent/land/brake, obstacle stop, two aircraft classes');
