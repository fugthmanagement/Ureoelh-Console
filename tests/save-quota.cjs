const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const data=new Map();let limit=400000;
const localStorage={getItem:k=>data.has(k)?data.get(k):null,removeItem:k=>data.delete(k),setItem(k,v){let used=v.length;for(const [key,val] of data)if(key!==k)used+=val.length;if(used>limit){const e=Error('full');e.name='QuotaExceededError';throw e}data.set(k,String(v))}};
const ctx=vm.createContext({console,localStorage});ctx.window=ctx;vm.runInContext(fs.readFileSync('public/murim-save.js','utf8'),ctx);
const S=ctx.StarlandSave;
const world={version:2,name:'Soul · é 仙',x:1,z:2,territories:[],npcs:Array.from({length:3000},(_,i)=>({id:i,name:'Ash villager '+i,hp:100,genesis:{goal:'Patrol village',memory:[]}}))};
assert.ok(JSON.stringify(world).length>200000);
for(let n=0;n<4;n++){world.x=n;S.write(1,world)}
assert.equal(S.get(1).state.x,3);assert.equal(S.get(1).state.name,world.name);
limit=150000;world.x=9;S.write(1,world);assert.equal(S.get(1).state.x,9,'a world too big for storage saves compressed');
assert.equal(S.get(1).state.npcs.length,3000);
console.log('PASS saves survive a full storage quota');
