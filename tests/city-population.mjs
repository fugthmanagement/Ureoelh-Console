import assert from 'node:assert/strict';
import {FIRST,LAST,POP,buildPopulation,createRegistry} from '../public/city-population.js';
import {choose,reward,sense,pedestrianGraph,sidewalkRoute,clearWalk} from '../public/city-population-brain.js';
assert.ok(FIRST.length>=200&&LAST.length>=200);
assert.equal(POP.length,400);assert.equal(POP.filter(r=>r.role==='civilian').length,350);assert.equal(POP.filter(r=>r.role==='police').length,50);
assert.equal(new Set(POP.map(r=>r.name)).size,400);
assert.equal(new Set(POP.map(r=>r.id)).size,400);
assert.deepEqual(buildPopulation(),POP);
assert.ok(new Set(POP.map(r=>r.family)).size>25);
assert.ok(new Set(POP.map(r=>r.district)).size===19);
assert.ok(new Set(POP.map(r=>r.heritage)).size>=6);
assert.equal(POP.filter(r=>r.job==='judge').length,3);
assert.equal(POP.slice(100,150).every(r=>r.role==='police'),true);assert.equal(POP.slice(150).every(r=>r.role==='civilian'),true);
const west=POP.slice(150,220);assert.deepEqual(new Set(west.map(r=>r.district)),new Set(['Maple Heights','Foundry Quarter','Westwood']));assert.ok(west.every(r=>r.address.x<0&&r.address.x>-342));
const outer=POP.slice(220);assert.equal(new Set(outer.map(r=>r.district)).size,10);assert.ok(outer.some(r=>r.address.x<-400)&&outer.some(r=>r.address.z<-300));
const families=new Map();for(const r of POP){const prior=families.get(r.household);if(prior)assert.deepEqual(r.address,prior);else families.set(r.household,r.address)}

let save={};const registry=createRegistry(()=>save);
const mesh=()=>({parent:{},userData:{}});
const civilian=Array.from({length:347},()=>mesh());
const police=Array.from({length:50},()=>mesh());
const civIDs=civilian.map(g=>registry.claim(g,{role:'civilian'}).id);assert.equal(new Set(civIDs).size,347);
assert.equal(registry.claim(mesh(),{role:'civilian'}),null,'judge assignments reserved');
const judges=[97,98,99].map(preferredId=>registry.claim(mesh(),{role:'civilian',preferredId,job:'judge'}).id);
assert.deepEqual(judges,[97,98,99]);
const officerIDs=police.map(g=>registry.claim(g,{role:'police'}).id);assert.equal(new Set(officerIDs).size,50);
assert.equal(registry.claim(mesh(),{role:'police'}),null);
assert.equal(registry.stats().active,400);
assert.equal(registry.claim(civilian[0]).id,civIDs[0]);
registry.remember(civIDs[0],'chat',2);registry.remember(civIDs[0],'hurt',-6);
assert.equal(registry.memory(civIDs[0]).trust,-4);
const restored=createRegistry(()=>JSON.parse(JSON.stringify(save)));assert.equal(restored.memory(civIDs[0]).trust,-4);
civilian[0].parent=null;registry.sweep();assert.equal(registry.claim(mesh()).id,civIDs[0]);
const r=POP[0], m=registry.memory(0),a={rid:0};
assert.equal(choose(a,r,sense(a,{hour:8}),m,()=>.99).engine,'GOAP');
assert.equal(choose(a,r,sense(a,{hour:3}),m,()=>.99).kind,'home');
assert.equal(choose({...a,down:true},r,sense({...a,down:true},{hour:8}),m,()=>0).kind,'recover');
const leisure=choose(a,r,sense(a,{hour:19}),m,()=>.99);assert.equal(leisure.engine,'GOAP');
const learning=choose(a,r,sense(a,{hour:19}),m,()=>0);assert.equal(learning.engine,'Q-learning');
reward(m,'social',1);assert.ok(m.q.social>0);
console.log('PASS exact persistent civilian and police population, household diversity, bounded bindings, memory, GOAP + learning');

const blocked=(x,z)=>Math.abs(x)<6&&Math.abs(z)<6;
const nodes=pedestrianGraph([-22,22],[-22,22],blocked),start={x:-15,z:0},end={x:15,z:0},path=sidewalkRoute(start,end,nodes,blocked);
assert.ok(path.length>=2,'route must go around central obstruction');assert.deepEqual(path.at(-1),end);let prev=start;for(const next of path){assert.ok(clearWalk(prev,next,blocked));prev=next}
console.log('PASS sidewalk route avoids collision geometry');
