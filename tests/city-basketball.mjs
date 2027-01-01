import assert from 'node:assert/strict';
import {basketballInventory,deployBall,recoverBall,nearestLoose,stepBall,shotVelocity} from '../public/city-basketball-core.js';
const s={items:[{name:'Basketball',type:'recreation',id:'basketball'}]};
const owned=deployBall(s,'community',{x:0,y:0,z:2});assert.equal(s.items.length,0);assert.equal(s.basketball.personal.length,1);assert.equal(deployBall(s,'community',{}),null);assert.equal(recoverBall(s,owned.id,0),false);assert.ok(recoverBall(s,owned.id,4));assert.equal(recoverBall(s,owned.id,4),false);assert.equal(s.items.length,1);
const a={state:'loose',position:{x:0,z:0},reservedBy:'npc'},b={state:'loose',position:{x:1,z:2}};assert.equal(nearestLoose([a,b],{x:0,z:0}),b);
function simulate(timing){const from={x:0,y:1.95,z:6},rim={x:0,y:3.045,z:0},b={position:{...from},velocity:shotVelocity(from,rim,timing,()=>.5),state:'shot'};let score=0;for(let i=0;i<3000&&b.state==='shot';i++)if(stepBall(b,.005,0,rim))score++;assert.equal(b.state,'loose');assert.equal(b.position.y,.12);return score}
assert.equal(simulate(.62),1);assert.equal(simulate(.1),0);assert.equal(simulate(.99),0);
console.log('PASS inventory transfers, no duplicates, ball reservation, ballistic arc, basket and bounce settling.');
