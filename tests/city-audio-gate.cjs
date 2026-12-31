const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
(async()=>{
class Element{constructor(){this.hidden=false;this.children=[];this.style={};this.dataset={};this.handlers={};this.queries=new Map()}append(...args){this.children.push(...args)}replaceChildren(){this.children=[]}setAttribute(){}querySelector(id){if(!this.queries.has(id))this.queries.set(id,new Element);return this.queries.get(id)}addEventListener(k,f){this.handlers[k]=f}}
const body=new Element,head=new Element,doc={body,head,hidden:false,handlers:{},createElement:()=>new Element,getElementById:id=>id==='citySmartphone'&&G.phoneOpen?{}:null,addEventListener(k,f){this.handlers[k]=f}};
let playCalls=0,loadCalls=0,audio;class Audio{constructor(){this.paused=true;this.currentTime=0;this.duration=12;this.handlers={};audio=this}load(){loadCalls++}addEventListener(k,f){(this.handlers[k]??=[]).push(f)}emit(k){for(const f of this.handlers[k]||[])f()}play(){playCalls++;this.paused=false;this.emit('play');return Promise.resolve()}pause(){this.paused=true;this.emit('pause')}}
let phone=false,headset=false,charge=0,fetchCalls=0;
const G={hero:{position:{x:0,y:0,z:0}},s:{settings:{}},playing:true,hooks:[],phoneOpen:false,devices:{canUsePhone:()=>phone&&charge>0,canPlayMusic:()=>phone&&charge>0&&headset,battery:()=>charge,headset:()=>headset?'headphones':null,carried:()=>null},hustle:{close(){G.phoneOpen=false}},resetMovement(){}};
const sirenSource=fs.readFileSync(require('node:path').join(__dirname,'../public/city-siren-core.js'),'utf8').replace(/\bexport /g,'');
const worldSource=fs.readFileSync(require('node:path').join(__dirname,'../public/city-sfx.js'),'utf8').replace(/^import .*$/gm,'').replace(/\bexport /g,'').replace(/\bconst BASE=/,'const SFX_BASE=').replace(/fetch\(BASE\+/g,'fetch(SFX_BASE+').replace(/\bconst clamp=/,'const clampSfx=').replace(/\bclamp\(/g,'clampSfx(');
const source=fs.readFileSync(require('node:path').join(__dirname,'../public/city-audio.js'),'utf8').replace(/^import .*$/gm,'');
const {createActivityAudio}=await import('../public/city-world-activity-core.js');
const foley=await import('../public/city-audio-events.js');
vm.runInNewContext(sirenSource+'\n'+worldSource+'\n'+source,{G,...foley,createActivityAudio,installVehicleRadio:()=>({selected:()=>false,stop(){}}),installWorldActivity:()=>({clearActors(){},audioCue(){return null}}),document:doc,window:{},Audio,say(){},save(){},fetch:async()=>{fetchCalls++;return {ok:true,json:async()=>({tracks:[{title:'Fixture',artist:'Fixture',mood:'test',file:'fixture.mp3'}]})}},localStorage:{getItem:()=>null,setItem(){}},addEventListener(){},setTimeout,clearTimeout});
assert.equal(fetchCalls,0);assert.equal(playCalls,0);G.cityAudio.setScene('game');await doc.handlers.pointerdown();G.hooks.forEach(f=>f(.5));assert.equal(playCalls,0);
const root=body.children.find(x=>x.id==='mvradio');assert.ok(root.hidden);G.cityAudio.open();assert.ok(root.hidden);assert.equal(fetchCalls,0);
phone=true;charge=100;G.phoneOpen=true;G.phoneApps.find(a=>a[1]==='Music')[3]();await new Promise(r=>setImmediate(r));assert.equal(fetchCalls,1);assert.equal(root.hidden,false);assert.equal(playCalls,0);
root.querySelector('#mvrplay').onclick();assert.equal(playCalls,0,'without headphones even explicit Play does nothing');
headset=true;G.hooks.forEach(f=>f(1));root.querySelector('#mvrplay').onclick();assert.equal(playCalls,1);assert.equal(G.cityAudio.isActive(),true);
G.cityAudio.close();assert.equal(root.hidden,true);assert.equal(G.cityAudio.isActive(),true,'phone close keeps manually enabled music');
headset=false;G.hooks.forEach(f=>f(1));assert.equal(G.cityAudio.isActive(),false);headset=true;G.hooks.forEach(f=>f(1));assert.equal(playCalls,1,'re-equipping does not auto-play');
G.phoneOpen=true;G.cityAudio.open();root.querySelector('#mvrplay').onclick();assert.equal(playCalls,2);charge=0;G.hooks.forEach(f=>f(1));assert.equal(G.cityAudio.isActive(),false);charge=100;G.hooks.forEach(f=>f(1));assert.equal(playCalls,2,'recharge does not auto-play');
G.phoneOpen=true;G.cityAudio.open();root.querySelector('#mvrplay').onclick();assert.equal(playCalls,3);G.s={settings:{}};G.cityAudio.setScene('game');assert.equal(G.cityAudio.isActive(),false);assert.equal(playCalls,3,'switching saves cannot start music');
console.log('PASS soundtrack starts only on explicit smartphone Play with power/headphones; closes handset, stops on remove/depletion, recharge and save switch stay silent');
})().catch(e=>{console.error(e);process.exit(1)});
