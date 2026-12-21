const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={console};w.window=w;vm.createContext(w);for(const f of ['murim-core.js','murim-forge.js','murim-missions.js'])vm.runInContext(fs.readFileSync('public/'+f,'utf8'),w);
const F=w.MurimForge,M=w.MurimMissions,C=w.MurimCore;
const s=C.create();s.silver=100;s.maxQi=3000;s.qi=3000;F.init(s);
// nothing done yet: nothing paid
assert.equal(M.check(s).length,0);assert.equal(s.silver,100);
// forge a weapon: first-forge pays exactly once
F.learn(s,'smithing');s.forge.mats['iron|80']=12;
const r=F.forge(s,{recipe:'sword',where:'player',steps:[{slot:'primary',mat:'iron',qty:8}],melt:Array(16).fill(0).map((_,i)=>[.3,.45,.65,.58][Math.floor(i/4)]),hammer:[.9,.9,.9,.9,.9,.9],qi:0,imprints:[]},()=>.9);
assert.ok(r.ok);const paid=M.check(s);assert.ok(paid.some(m=>m.id==='first-forge'));const silverAfter=s.silver;
assert.equal(M.check(s).length,0,'a mission never pays twice');assert.equal(s.silver,silverAfter);
// mining counts toward ore-hunter
F.learn(s,'mining');s.forge.prof.mining.lvl=1;const vein=F.makeVein(()=>.5,0,1);vein.ore='iron';vein.need=1;vein.depth=1;vein.left=vein.size=60;
for(let i=0;i<40;i++)F.mine(s,vein,[.9,.9,.9,.9],.9,()=>.9);
const st=M.state(s).find(m=>m.id==='ore-hunter');assert.equal(st.done,true,'mined '+s.forge.stats.mined);
// progress capped at target and reported
assert.ok(M.state(s).every(m=>m.progress<=m.n));
// old saves: missions appear with zero progress and no silver
const old=C.create();F.init(old);assert.ok(M.state(old).every(m=>!m.done));
console.log('PASS missions: pay once, progress from real actions, capped, old saves');
