const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function env(limit=Infinity){const m=new Map(),ls={getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){if(ls.fail&&ls.fail(k,v))throw Object.assign(new Error('quota'),{name:'QuotaExceededError'});let sz=0;for(const [kk,vv] of m)if(kk!==k)sz+=vv.length;if(sz+v.length>limit)throw Object.assign(new Error('quota'),{name:'QuotaExceededError'});m.set(k,v)},removeItem:k=>m.delete(k),m};const w={localStorage:ls,console};w.window=w;vm.createContext(w);for(const f of ['murim-core.js','murim-forge.js','murim-save.js'])vm.runInContext(fs.readFileSync('public/'+f,'utf8'),w);return w}
const mk=(w,name='Hero')=>{const s=w.MurimCore.create();s.name=name;return s};
// new game -> save -> reload, with progression and Forge data
{const w=env(),C=w.MurimCore,F=w.MurimForge,S=w.StarlandSave,s=mk(w);s.x=12.5;s.z=-8;s.realm=3;s.silver=321;F.init(s);F.learn(s,'smithing');s.forge.mats['iron|80']=5;
 const at=S.write(1,s);assert.ok(at>0);const back=S.get(1).state;assert.equal(back.x,12.5);assert.equal(back.realm,3);assert.equal(back.silver,s.silver);assert.equal(back.forge.mats['iron|80'],5);assert.equal(back.npcs.length,s.npcs.length);assert.equal(S.status(1).source,'main')}
// progression -> save -> reload keeps equipment, weapons, Qi accounting
{const w=env(),F=w.MurimForge,S=w.StarlandSave,s=mk(w);s.maxQi=3000;s.qi=3000;s.silver=500;F.init(s);F.learn(s,'smithing');s.forge.mats['iron|80']=12;s.forge.mats.qistone=2;
 const r=F.forge(s,{recipe:'sword',where:'player',steps:[{slot:'primary',mat:'iron',qty:8}],melt:Array(16).fill(0).map((_,i)=>[.3,.45,.65,.58][Math.floor(i/4)]),hammer:[.9,.9,.9,.9,.9,.9],qi:400,imprints:[]},()=>.9);assert.ok(r.ok&&r.weapon);s.forge.equipped=r.weapon.id;
 S.write(2,s);const l=S.get(2).state;assert.equal(l.maxQi,2600);assert.equal(l.forge.weapons[0].invested,400);assert.equal(l.forge.equipped,r.weapon.id);F.init(l);assert.equal(l.forge.weapons.length,1)}
// interrupted save never destroys the good copy
{const w=env(),S=w.StarlandSave,s=mk(w);s.silver=1;S.write(1,s);s.silver=2;S.write(1,s);w.localStorage.fail=k=>k==='starland-save-v2:1';s.silver=3;assert.throws(()=>S.write(1,s),/untouched|full/);w.localStorage.fail=null;assert.equal(S.get(1).state.silver,2,'failed write keeps previous good save');
 // half-written / truncated main falls back
 w.localStorage.m.set('starland-save-v2:1','{"savedAt":1,"state":{"version":2,"npcs":[');assert.equal(S.status(1).damaged,true);assert.equal(S.get(1).state.silver,2,'damaged main recovers from previous copy ('+S.get(1).state.silver+')');assert.ok(['prev','backup'].includes(S.source(1)));
 // invalid object is refused and nothing is overwritten
 assert.throws(()=>S.write(1,{version:2}),/Invalid/);assert.equal(S.get(1).state.silver,2);
 // circular data is reported, not saved
 const c=mk(w);c.self=c;assert.throws(()=>S.write(1,c),/serialised/);assert.equal(S.get(1).state.silver,2)}
// storage full: backups are sacrificed before the live save is
{const probe=env();const s0=mk(probe);const size=JSON.stringify({savedAt:1,state:s0}).length;const w=env(size*2+500),S=w.StarlandSave,s=mk(w);s.silver=5;S.write(1,s);s.silver=6;S.write(1,s);s.silver=7;S.write(1,s);assert.equal(S.get(1).state.silver,7,'saves even when storage is tight')}
// old save with no forge section loads and gets defaults; damaged forge data is repaired
{const w=env(),F=w.MurimForge,S=w.StarlandSave,s=mk(w);S.write(1,s);const l=S.get(1).state;assert.equal(l.forge,undefined);F.init(l);assert.equal(l.forge.v,1);
 const bad=mk(w);F.init(bad);bad.forge.weapons.push({id:1,invested:NaN,cap:-5,reserve:999,cond:500,stage:9,q:7,rtype:'sword'},{id:1,invested:5},null);bad.forge.mats.iron=NaN;bad.forge.veins.push({size:10,left:99,stability:-4});bad.forge.equipped=77;const n=F.sanitize(bad);assert.ok(n>0);const wp=bad.forge.weapons;assert.equal(wp.length,1);assert.ok(wp[0].invested===0&&wp[0].cap===0&&wp[0].reserve===0&&wp[0].cond===100&&wp[0].stage===4&&wp[0].q===3);assert.equal(bad.forge.equipped,null);assert.ok(!('iron' in bad.forge.mats));assert.deepEqual([bad.forge.veins[0].left,bad.forge.veins[0].stability],[10,0])}
// economy: prices follow supply, trade is conserved, no free silver
{const w=env(),F=w.MurimForge,s=mk(w);s.silver=1000;F.init(s);s.forge.market={iron:28};const p0=F.matPrice(s,'iron','buy');s.forge.market={};const scarce=F.matPrice(s,'iron','buy');s.forge.market={iron:200};const glut=F.matPrice(s,'iron','buy');assert.ok(scarce>p0&&glut<p0,'scarce > normal > glut: '+[scarce,p0,glut]);assert.ok(F.matPrice(s,'iron','sell')<F.matPrice(s,'iron','buy'),'spread: no arbitrage');
 s.forge.market={iron:10};const b=F.buyMat(s,'iron',3);assert.ok(b.ok&&s.silver===1000-b.cost&&F.count(s.forge.market,'iron')===7&&F.count(s.forge.mats,'iron')===3);assert.ok(!F.buyMat(s,'heaven',1).ok,'rare ore not on the market');
 const before=s.silver,k=Object.keys(s.forge.mats)[0],g=F.sellMat(s,k,3);assert.ok(g.ok&&g.gain<b.cost,'buy then sell loses money');assert.equal(F.count(s.forge.market,'iron'),10);assert.ok(!F.sellMat(s,k,1).ok);
 for(let i=0;i<500;i++)F.marketTick(s,30,()=>.1);assert.ok(!F.count(s.forge.market,'heaven')&&!F.count(s.forge.market,'sky'),'ticks never conjure rare ores');assert.ok(F.count(s.forge.market,'iron')<=30*2+1,'stock drifts back to target');
 s.day=3;const d1=F.demand(s,'sword');s.war={camps:[1,2,3,4,5]};assert.ok(F.demand(s,'sword')>d1,'war raises weapon demand')}
// weapon sale: needs confirm, removes weapon, investment stays inside
{const w=env(),F=w.MurimForge,s=mk(w);s.maxQi=3000;s.qi=3000;s.silver=500;F.init(s);F.learn(s,'smithing');s.forge.mats['iron|80']=12;const r=F.forge(s,{recipe:'sword',where:'player',steps:[{slot:'primary',mat:'iron',qty:8}],melt:Array(16).fill(0).map((_,i)=>[.3,.45,.65,.58][Math.floor(i/4)]),hammer:[.9,.9,.9,.9,.9,.9],qi:300,quench:1,imprints:[]},()=>.9);const id=r.weapon.id,mx=s.maxQi;assert.ok(F.sellWeapon(s,id,false).needsConfirm);const sv=s.silver;assert.ok(F.sellWeapon(s,id,true).ok&&s.silver>sv&&s.maxQi===mx,'seller does not get the Qi back');assert.equal(s.forge.weapons.length,0)}
console.log('PASS save/load: round trip, interrupted writes, damage recovery, storage pressure, repair; market economy');
