const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={console};w.window=w;vm.createContext(w);vm.runInContext(fs.readFileSync('public/murim-village.js','utf8'),w);const V=w.MurimVillage;
const v=V.VIL[0],L=V.layout(v);
assert.equal(L.homes.length,8);assert.ok(L.homes.every(h=>Math.hypot(h.x-v.x,h.z-v.z)<14),'homes sit inside the village ring');
// a home is stable and shared, never changes between calls
const n={id:42,job:'Farmer'};assert.equal(V.homeFor(n,L).id,V.homeFor(n,L).id);
// schedules by role and hour
const sm={id:1,job:'Blacksmith'},mer={id:2,job:'Merchant'},war={id:3,job:'Warrior'};
assert.equal(V.schedule(sm,10,L).at,'work');assert.equal(V.schedule(sm,22,L).at,'home','smiths sleep at home');
assert.equal(V.schedule(mer,12,L).at,'market');assert.equal(V.schedule(war,19,L).why,'militia drill');assert.equal(V.schedule(n,8,L).at,'field');
assert.equal(V.schedule(sm,2,L).why,'sleeping');
// militia strength
assert.equal(V.militia(0).want,0);assert.equal(V.militia(5).want,2);assert.equal(V.militia(70).want,10);assert.equal(V.militia(70,{wounded:3}).ready,7);assert.equal(V.militia(5,{wounded:9}).ready,0);
// smithy capacity counts only that village's living smiths
const npcs=[{job:'Blacksmith',village:'Ash Village'},{job:'Smith',village:'Ash Village',dead:1},{job:'Blacksmith',village:'Reed Village'}];assert.equal(V.smithyCapacity(npcs,v).smiths,1);assert.equal(V.smithyCapacity(npcs,v).perDay,2);
// civilians shrink under raid pressure and never exceed 40
assert.ok(V.civilians(100,0)>V.civilians(100,.5));assert.equal(V.civilians(10000),40);
// hour wraps
assert.equal(V.hour(25),1);assert.equal(V.hour(-1),23);
console.log('PASS village: layout, stable households, role schedules, militia, smithy capacity, civilians');
