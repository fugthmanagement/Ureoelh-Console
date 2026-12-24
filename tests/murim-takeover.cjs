/* Taking over an undead follower and swapping back. Run: node tests/murim-takeover.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const w={console};w.window=w;vm.createContext(w);
for(const f of ['murim-core.js','murim-society.js','murim-civilization.js'])vm.runInContext(fs.readFileSync('public/'+f,'utf8'),w);
const C=w.MurimCore,V=w.MurimCivilization;
const body=(id,name,x)=>({id,name,x,z:2,hp:80,maxHp:160,realm:3,stage:1,strength:20,agility:12,willpower:9,profession:'Warrior',kind:'local',region:0,arrived:true,dead:0,active:true,injury:{limbs:[],bleed:0,down:false},genesis:{},infernalUndead:true,roots:['Fire']});
const s=C.create();s.region=0;s.day=2;s.npcs=[body(1,'First',5),body(2,'Second',9)];s.followers=[1,2];s.soul=true;s.x=0;s.z=0;s.infernal={boundIds:[2],temporaryIds:[1]};
let r=V.takeover(s,s.npcs[0]);assert.ok(r.ok,r.reason);assert.equal(s.soul,false);assert.equal(s.possessedBodyId,1);assert.equal(s.x,5);assert.ok(!s.followers.includes(1));assert.ok(Math.abs(s.hp/s.maxHp-.5)<.02,'keeps the body health');
s.x=20;r=V.takeover(s,s.npcs[1]);assert.ok(r.ok,r.reason);const first=s.npcs[0];
assert.equal(s.possessedBodyId,2);assert.ok(C.living(first),'old body stands up');assert.ok(first.infernalUndead&&s.followers.includes(1));assert.equal(first.x,20);
r=V.takeover(s,first);assert.ok(r.ok,r.reason);assert.equal(s.possessedBodyId,1);assert.ok(s.followers.includes(2)&&C.living(s.npcs[1]));assert.ok(s.infernal.boundIds.length+s.infernal.temporaryIds.length===1);
assert.equal(V.takeover(s,{id:9}).ok,false);
console.log('PASS undead body takeover and swap back');
