import assert from 'node:assert/strict';
import {populationFocus,chooseMaterialization,roofField,rainContact,focusDistance} from '../public/city-local-population.js';
const local={x:0,z:0},end={x:310,z:90},areas=populationFocus(local,{route:[[0,0],[120,0],[120,90],[310,90]],destination:end});
assert.equal(areas[0].kind,'local');assert.ok(areas.some(x=>x.kind==='ahead'&&x.x>0&&x.x<=120));assert.deepEqual(areas.at(-1),{kind:'destination',...end,radius:92,budget:7});
const records=Array.from({length:30},(_,i)=>({id:i,location:{x:i*3,z:1}})).concat([{id:100,location:{x:305,z:92}},{id:101,location:{x:307,z:93}},{id:777,location:{x:600,z:600}}]);
const before=JSON.stringify(records),ids=chooseMaterialization(records,[],areas,5);assert.equal(ids.length,5);assert.ok(ids.some(x=>x<30));assert.ok(ids.some(x=>x>=100));assert.ok(!ids.includes(777));assert.equal(new Set(ids).size,ids.length);assert.equal(JSON.stringify(records),before);
assert.equal(chooseMaterialization(records,[],areas,0).length,0);assert.equal(focusDistance(end,areas),0);
assert.ok(!populationFocus(local,{heading:{x:0,z:1}}).some(p=>p.kind==='destination'));
const roofs=roofField([{id:'tower',x:25,z:0,w:10,d:16,h:24,visible:false}],[{x:0,z:0,top:6,w:8,d:8}],[{id:'room',x:550,z:0,w:3,d:5,ceilingHeight:3.5}]);
assert.equal(roofs.sheltered({x:25,y:0,z:0}),true);assert.equal(roofs.sheltered({x:25,y:20,z:0}),true);assert.equal(roofs.sheltered({x:25,y:24.3,z:0}),false);assert.equal(roofs.sheltered({x:31,y:0,z:0}),false);assert.equal(roofs.sheltered({x:550,z:0}),true);assert.equal(roofs.roof(25,0),24.25);
let state=rainContact(null,{raining:true,covered:true,owned:true});assert.equal(state.touch,false);assert.equal(state.open,false);
state=rainContact(state,{raining:true,covered:false,owned:true});assert.equal(state.touch,true);assert.equal(state.contact,true);assert.equal(state.open,true);assert.ok(state.wetness>0);
state=rainContact(state,{raining:true,covered:false,owned:true});assert.equal(state.contact,false);assert.equal(state.touch,false);
state=rainContact(state,{raining:true,covered:true,owned:true});assert.equal(state.open,false);
state=rainContact(state,{raining:true,covered:false,owned:false});assert.equal(state.touch,true);assert.equal(state.contact,true);assert.equal(state.open,false);
assert.equal(rainContact(state,{raining:false,owned:true}).open,false);
console.log('PASS bounded local/forward/waypoint identity selection, stable coordinates, cover-aware rain and owned umbrella reactions');

// A materialized resident keeps the exact identity across scene suspension.
const {createRegistry}=await import('../public/city-population.js');const world={},registry=createRegistry(()=>world),mesh=()=>({parent:{},userData:{}});
const m=mesh(),r=registry.claim(m,{preferredId:12,strictPreferred:true,key:'resident-12'});assert.equal(r.id,12);registry.release(m);assert.notEqual(registry.claim(mesh(),{preferredId:12,key:'new-driver'}).id,12);assert.equal(registry.claim(mesh(),{preferredId:12,strictPreferred:true,key:'resident-12'}).id,12);
registry.memory(20).deceased=true;assert.equal(registry.claim(mesh(),{preferredId:20,strictPreferred:true,key:'resident-20'}),null);
console.log('PASS deferred pedestrian identity reserved and deceased resident excluded');
