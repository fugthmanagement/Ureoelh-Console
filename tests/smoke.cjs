const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={};vm.runInNewContext(fs.readFileSync('public/games.js','utf8'),{window:w});vm.runInNewContext(fs.readFileSync('public/tycoon.js','utf8'),{window:w});assert.equal(w.Ureoelh.catalog.length,13);
for(const game of w.Ureoelh.catalog){let score=0,ended=false;const keys={};const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});const engine=w.Ureoelh.enginesFor(ctx,{keys,score:n=>{assert.ok(Number.isFinite(n));score=n},end:()=>{ended=true},message:()=>{}})[game.id]();engine.draw();engine.press?.('action');engine.click?.(400,340);for(let i=0;i<180&&!ended;i++){keys.right=i<30;keys.up=i>=30&&i<60;engine.update(.016);engine.draw()}console.log('PASS',game.id,score)}
for(const f of ['public/app.js','public/sw.js'])new vm.Script(fs.readFileSync(f,'utf8'));
for(const f of ['firebase.json','database.rules.json','public/manifest.webmanifest'])JSON.parse(fs.readFileSync(f,'utf8'));
