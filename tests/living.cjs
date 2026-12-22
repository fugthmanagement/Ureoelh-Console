const assert=require('assert'),fs=require('fs'),vm=require('vm');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('public/murim-living.js','utf8'),ctx);
for(const f of ['murim-village.js','murim-forge.js','murim-energy.js'])vm.runInNewContext(fs.readFileSync('public/'+f,'utf8'),Object.assign(ctx,{globalThis:ctx.window,console}));
const L=ctx.window.MurimLiving,E=ctx.window.MurimEnergy;
const npc=(id,extra={})=>({id,name:'Lin '+id,kind:'local',homeSite:0,hp:100,silver:30,x:0,z:0,realm:1,profession:'Villager',...extra});
const s={day:1,npcs:Array.from({length:20},(_,i)=>npc(i)),followers:[],territories:[{owner:0}],villageFlags:{flags:[{site:0,claimed:false,flagDestroyed:false}]}};
for(let d=1;d<=400;d++){s.day=d;L.tick(s)}
const people=Object.values(s.lives.people);
assert.ok(people.some(p=>p.spouse),'marriages happen');
assert.ok(people.some(p=>p.born!==null&&p.parents.length===2),'children have two parents');
for(const p of people.filter(p=>p.spouse!==null))assert.equal(s.lives.people[p.spouse].spouse,p.id,'marriage is mutual');
assert.ok(people.length<=300);
const parent=people.find(p=>typeof p.id==='number'&&p.spouse!==null&&typeof p.spouse==='number');
const total=()=>s.npcs.reduce((a,n)=>a+n.silver,0)+(s.lives.court||[]).reduce((a,c)=>a+c.treasury,0),before=total();
s.npcs[parent.id].hp=0;s.day++;L.tick(s);
assert.ok(s.lives.people[parent.id].dead);assert.equal(total(),before,'inheritance conserves silver');
assert.equal(L.deters(s,0),false,'unowned village is raidable');
s.villageFlags.flags[0].claimed=true;
assert.equal(L.deters(s,0),false,'owned but unguarded is raidable');
for(const n of s.npcs.slice(0,8))if(n.hp>0)n.profession='Guard';
assert.ok(L.deters(s,0),'owned and guarded deters raids');
L.tick(s);assert.equal(s.territories[0].playerHeld,true);
const copy=JSON.parse(JSON.stringify(s));L.tick(copy);assert.equal(Object.keys(copy.lives.people).length,Object.keys(s.lives.people).length,'survives save and reload');

// schedules
const t={day:1,time:60,x:0,z:0,followers:[],npcs:[npc(1),npc(2,{profession:'Guard'})]};L.tick(t);
assert.equal(L.routine(t,t.npcs[0]).at,'home','asleep at midnight');
t.time=0;assert.notEqual(L.routine(t,t.npcs[0]).why,'sleeping','awake at noon');
assert.equal(L.routine(t,npc(1,{x:500})),null,'travellers are left alone');
// taxes conserve silver
const g={day:1,followers:[],silver:0,npcs:[npc(1),npc(2,{profession:'Guard'}),npc(3,{profession:'Blacksmith'})],villageFlags:{flags:[{site:0,claimed:true}]}};
const town=[{wood:25,silver:500}],sum=()=>town[0].silver+g.silver+g.npcs.reduce((a,n)=>a+n.silver,0)+(g.lives?g.lives.court?.[0].treasury||0:0);
L.tick(g);const start=sum();for(let d=2;d<=60;d++){g.day=d;L.tick(g,town)}
assert.equal(sum(),start,'taxes and pay only move silver');assert.equal(L.title(g),'Baron');
assert.ok(L.collect(g,0).ok&&g.silver>0);assert.equal(sum(),start);
// smith order
g.silver=50;assert.ok(L.order(g,0,'sword').ok);assert.equal(L.pickUp(g,0).ok,false,'not ready the same day');
g.day++;L.tick(g);const got=L.pickUp(g,0);assert.ok(got.ok&&got.weapon.invested===0);assert.equal(g.forge.weapons.length,1);
// disciplines
const p={hp:100,maxHp:100,qi:0,maxQi:100};assert.equal(E.mult(p,{range:3}),1);E.choose(p,'ki');for(let i=0;i<50;i++)E.practise(p);
assert.ok(E.mult(p,{range:3})>1);assert.equal(p.energy.skill.magic,0,'skills are separate');
console.log('PASS living world: families, inheritance, security, schedules, taxes, smiths, disciplines');
