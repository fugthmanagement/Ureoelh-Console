const assert=require('node:assert/strict'),fs=require('node:fs');
const store=new Map();global.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
const A=require('../public/achievements.js'),ids=require('../public/games.json').map(x=>x.id);
assert.deepEqual([...Object.keys(A.catalog)].sort(),[...ids].sort());
for(const id of ids){const list=A.report(id);assert.equal(list.filter(x=>!x.reserved).length,id==='citybreakout'?30:10);assert.equal(new Set(list.map(x=>x.id)).size,list.length);for(const a of list.filter(x=>!x.reserved)){assert.ok(a.metric&&a.target>0&&a.title&&a.description)}}
assert.equal(A.summary('citybreakout').reserved,3);
A.gameScore('snake',10,'run1');A.gameScore('snake',20,'run1');assert.equal(A.report('snake').find(x=>x.id==='score-10').unlocked,true);assert.equal(A.report('snake').find(x=>x.id==='three-runs').progress,1);
A.gameScore('snake',15,'run2');A.gameScore('snake',20,'run3');assert.equal(A.report('snake').find(x=>x.id==='three-runs').unlocked,true);
A.observe('citybreakout',{rent:75,storyEarned:150});assert.ok(!A.report('citybreakout').find(x=>x.id==='rent').unlocked);A.observe('citybreakout',{rentPaid:1});assert.ok(A.report('citybreakout').find(x=>x.id==='rent').unlocked);assert.ok(!A.report('citybreakout').find(x=>x.id==='wages-rent').unlocked);
A.distinct('citybreakout','discoveries','family-photo');A.distinct('citybreakout','discoveries','family-photo');assert.equal(A.report('citybreakout').find(x=>x.id==='discovery-three').progress,1);A.distinct('citybreakout','discoveries','airport');A.distinct('citybreakout','discoveries','plaque');assert.equal(A.report('citybreakout').find(x=>x.id==='discovery-three').unlocked,true);
A.observe('citybreakout',{'beta-31':999,wageRent:1});assert.equal(A.report('citybreakout').find(x=>x.id==='beta-31').unlocked,false);
assert.deepEqual([...store.keys()],[A.KEY]);assert.equal(A.summary('fps').unlocked,0);assert.equal(A.summary('citybreakout').reserved,3);console.log('PASS 27 actual catalog games, 290 unlockable achievements + 3 reserved; local-only unique events, progress, rent and save isolation');
