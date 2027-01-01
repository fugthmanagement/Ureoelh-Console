import assert from 'node:assert/strict';
import {createAI,arcadeLoadout} from '../public/vector-ai.js';
class Vec{constructor(x=0,y=0,z=0){this.set(x,y,z)}set(x,y,z){Object.assign(this,{x,y,z});return this}clone(){return new Vec(this.x,this.y,this.z)}distanceToSquared(q){return (this.x-q.x)**2+(this.y-q.y)**2+(this.z-q.z)**2}}
const V=(...a)=>new Vec(...a),bot=(team,x,z)=>({team,role:'defender',pos:V(x,0,z),goal:V(x,0,z),hp:100,ammo:30,reserve:90,skill:.8,alive:true,phase:2});
let t=0,difficulty='regular',walls=[{x:0,z:0,w:1,d:4}],visible=true;
const a=bot(0,-6,-6),mate=bot(0,-6,6),enemy=bot(1,8,0),all=[a,mate,enemy];
const ai=createAI({V,rand:(a,b)=>(a+b)/2,now:()=>t,mode:()=> 'Frontline',difficulty:()=>difficulty,zone:()=>null,player:()=>null,walls:()=>walls,navWalls:()=>walls,walkable:(x,z)=>Math.abs(x)<98&&Math.abs(z)<98&&!walls.some(w=>Math.abs(x-w.x)<w.w/2+.55&&Math.abs(z-w.z)<w.d/2+.55),height:()=>0,clearLine:(a,b)=>Math.min(a.y,b.y)>=1,canSee:()=>visible,eyePt:a=>V(a.pos.x,1.55,a.pos.z),sightSq:()=>100**2,range:()=>80,objective:()=>{},revive:()=>false});
const tick=()=>{t+=.25;ai.frame(all);ai.think(a,all);ai.think(mate,all)};
for(let i=0;i<8;i++)tick();
assert.ok(a.cover,'first defender reserves nearby cover');
assert.equal(mate.cover,null,'second defender cannot pile onto same obstacle');
assert.equal(ai.diagnostics().coverClaims,1);
const old=a.cover.wall;for(let i=0;i<18;i++)tick();
assert.notEqual(a.cover?.wall,old,'cover lease expires even while same opponent is visible');
assert.ok(a.coverCooldown>t-3,'departing cover has anti-camp cooldown');
visible=false;walls=[];const route=new Set();a.patrolPoint=null;
for(let i=0;i<7;i++){t+=1;assert.ok(ai.patrol(a,100));route.add(Math.round(a.goal.x)+':'+Math.round(a.goal.z));a.pos.set(a.goal.x,0,a.goal.z)}
assert.ok(route.size>=5,'bot visits multiple map-wide zones');
const initial=['assault','defender','flanker','support','recon','survivalist'].map((r,i)=>arcadeLoadout(r,2,0,i).primary);
assert.ok(new Set(initial).size>=5,'role-based primary classes differ across squad');
assert.notEqual(arcadeLoadout('assault',2,0,0).primary,arcadeLoadout('assault',2,1,0).primary,'respawn rotates fictional game class');
difficulty='veteran';a.skillBase=.95;assert.equal(ai.loadout(a,6,true).rank,3);
difficulty='recruit';assert.equal(ai.loadout(a,6,true).rank,1);
console.log('PASS cover leases, rotation, map-wide patrol zones, diversified classes and difficulty ranks',route.size,[...new Set(initial)]);
