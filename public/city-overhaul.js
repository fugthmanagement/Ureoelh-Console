// Maverick City immersion pass: animated doors, staffed named interiors, interaction repair, and mod effects.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,say,panel,save} from './city3d.js?v=22';
import {fitCityProp} from './city-models.js?v=3';
const S=()=>G.s,box=new T.BoxGeometry(1,1,1),mats=new Map();
const material=(c,emissive=false)=>{const k=c+emissive;if(!mats.has(k))mats.set(k,emissive?new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.7,roughness:.45}):new T.MeshStandardMaterial({color:c,roughness:.72}));return mats.get(k)};
const mesh=(g,c,x,y,z,sx,sy,sz,glow=false)=>{const m=new T.Mesh(box,material(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
const doorMap=new Map(),namedRooms=new Map(),returnStack=[];
function makeDoor(id,p,color='#9b6944'){
 const d=p.door,g=new T.Group(),b=p.parts?p:G.buildings.find(b=>b.id===id||p.shellParts?.some(q=>b.parts?.includes(q)));
 const frontage=b?b.z+b.d/2+.18:id==='chop'?d.z:d.z-1.08;
 g.position.set(d.x-1,0,frontage);
 mesh(g,'#293541',-.065,1.33,0,.13,2.66,.16);mesh(g,'#293541',2.065,1.33,0,.13,2.66,.16);mesh(g,'#293541',1,2.61,0,2.26,.13,.16);
 const hinge=new T.Group();hinge.position.set(.08,0,.14);g.add(hinge);mesh(hinge,color,.92,1.22,0,1.82,2.42,.14);mesh(hinge,'#d7b46a',1.65,1.2,.1,.09,.09,.08);
 (G.chunkAt?.(d.x,frontage)||G.scene).add(g);g.userData.hinge=hinge;doorMap.set(id,g);if(b?.entryMesh)b.entryMesh.visible=false;if(b?.mesh)b.mesh.attach(g);return g
}
const styles={phone:{c:'#168cc4',sign:'S.A.E. ELECTRONICS',wall:'#153e59'},guns:{c:'#87916a',sign:'AMMO & SUPPLY',wall:'#384435'},hospital:{c:'#f0f3f6',sign:'GENERAL HOSPITAL',wall:'#a8c4d5'},court:{c:'#b8a88d',sign:'COMMUNITY COURT',wall:'#665b4c'},diner:{c:'#db8c36',sign:'BURGER STOP',wall:'#713c2c'},dice:{c:'#b58a34',sign:'DICE ALLEY',wall:'#4b3420'},cards:{c:'#9c77c9',sign:'CARD ROOM',wall:'#3a294e'},prison:{c:'#89939b',sign:'COUNTY LOCKUP',wall:'#424b57'},chop:{c:'#a2aa59',sign:'CHOP SHOP',wall:'#424a2c'}};
for(const [id,p] of Object.entries(PLACES)){if(!p.door||id==='court')continue;makeDoor(id,p,styles[id]?.c||p.c||'#9b6944')}
function fixture(room,kind,x,z,w,h,d,color='#66584b',angle=0){
 const primitive=mesh(room.g,color,x,h/2,z,w,h,d);
 if(kind)fitCityProp(kind,room.g,{position:[x,0,z],size:[w,h,d],yaw:angle,hide:[primitive]});
 room.solids.push({x:room.x+x,z:room.z+z,w:w/2,d:d/2});return primitive
}
function placard(room,text,x,z){
 const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#162338';ctx.fillRect(0,0,256,64);ctx.font='bold 30px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,32);
 const m=new T.Mesh(new T.PlaneGeometry(4,.95),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));m.position.set(x,3.1,z);room.g.add(m);
}
function makeRoom(id,index){const p=PLACES[id],x=2400+index*48,w=id==='courthouse'?24:id==='cards'?13:9,d=id==='courthouse'?15:id==='cards'?12:8,g=new T.Group();g.position.set(x,0,0);G.scene.add(g);const room={id:'named-'+id,kind:id==='cards'?'casino':id,x,z:0,w,d,solids:[],spots:[],g};rooms.push(room);namedRooms.set(id,room);
 mesh(g,styles[id]?.wall||'#29394d',0,0,0,w*2,.12,d*2);
 for(const [px,pz,sx,sz] of [[0,-d,w*2,.35],[-w,0,.35,d*2],[w,0,.35,d*2],[-w/2-.8,d,w-1.6,.35],[w/2+.8,d,w-1.6,.35]]){mesh(g,'#26384e',px,2,pz,sx,4,sz);room.solids.push({x:x+px,z:pz,w:sx/2,d:sz/2})}
 mesh(g,'#1c2637',0,.08,d-1,2.2,.06,.12);mesh(g,'#39e8ff',0,1.1,d-.12,1.6,2,.12,true);
 const talk=(label,run)=>room.spots.push({x:x,z:-2.4,label,run});
 if(id==='courthouse'){
  const lobby={x,z:9},courtrooms=[];
  fixture(room,'furniture/work-table-06',0,5,5,1.15,1.4,'#745237');
  for(const dx of [-19,19])fixture(room,'furniture/couch-08',dx,10,5,1.3,1.4);
  for(const [i,dx] of [-16,0,16].entries()){
   const letter=['A','B','C'][i];courtrooms.push({id:letter,x:x+dx,z:-6});
   placard(room,'COURTROOM '+letter,dx,-.95);
   fixture(room,'furniture/work-table-06',dx,-12,7,1.7,2,'#6d4328');
   fixture(room,'furniture/chair-17',dx,-13.7,1.3,1.9,1.4);
   for(const off of [-3,3])for(const row of [-3,-6,-9])fixture(room,'furniture/chair-17',dx+off,row,1.15,1.2,1.25,'#7c6c58');
   for(const side of [-1,1]){const xx=dx+side*7.7;if(Math.abs(xx)>23)continue;fixture(room,null,xx,-7,.3,4,14,'#a5a398')}
  }
  G.courthouse={room,lobby,rooms:courtrooms,enter:()=>enterPlace('courthouse')};
  room.spots.push({x,z:7,label:'Court clerk',run:()=>panel('Justice Center','Check the phone citations for your docket and walk to the assigned courtroom.',[['Show courtrooms',()=>say('Courtrooms A, B and C are down the main corridor.')]])});
 }else if(id==='phone'){
  for(const dx of [-5,5]){fixture(room,'furniture/work-table-06',dx,-4,3,1.1,1.6);fixture(room,'furniture/computer-01',dx,-3.7,1,1,.8,'#1c2534');fixture(room,'furniture/closet-01',dx,-6.8,3,2.8,1.25)}
  fixture(room,'furniture/work-table-06',0,-4.7,5,1.25,1.3);placard(room,'S.A.E. ELECTRONICS',0,-7.6);
 }else if(id==='guns'){
  fixture(room,'furniture/work-table-06',0,-4.7,6,1.35,1.2,'#464a3d');
  for(const dx of [-5.8,5.8]){fixture(room,'furniture/closet-01',dx,-4,1.3,3.1,4,'#47513a');fixture(room,'city/box',dx,2,2.1,1.3,1.5)}
  placard(room,'AMMO & SUPPLY',0,-7.6)
 }else if(id==='hospital'){
  fixture(room,'furniture/work-table-06',0,-4.7,5,1.2,1.4);
  for(const dx of [-5.7,5.7])fixture(room,'furniture/bed-02',dx,-3,2.1,1.25,4);
  for(const dx of [-5,5])fixture(room,'furniture/chair-17',dx,3,1.3,1.2,1.2);placard(room,'GENERAL HOSPITAL',0,-7.6);
 }else if(id==='diner'){
  fixture(room,'furniture/kitchen-d-01',0,-5,6,1.25,1.3,'#b88949');
  for(const dx of [-5.4,5.4]){fixture(room,'furniture/kitchen-table-09',dx,1,2.6,1.2,1.8);fixture(room,'furniture/chair-17',dx,3,1,1.1,1);fixture(room,'furniture/chair-17',dx,-1,1,1.1,1)}
 }else if(id==='cards'||id==='dice'){
  for(const dx of [-w+1.6,w-1.6])for(const dz of [-d+3,d-3])fixture(room,'furniture/couch-08',dx,dz,2.4,1.3,2.5,'#754125')
  placard(room,id==='cards'?'MAVERICK CASINO':'DICE LOUNGE',0,-d+.4)
 }else if(id==='chop'){
  for(const dx of [-6,6])fixture(room,'city/box',dx,-4,4,1.8,2,'#545950');
  fixture(room,'furniture/work-table-06',0,-4.7,5,1.2,1.4)
 }else{fixture(room,'furniture/work-table-06',0,-4.7,5,1.2,1.4);for(const dx of [-6,6])fixture(room,'furniture/chair-17',dx,1,1.3,1.25,1.3)}
 if(id==='phone')talk('Talk to S.A.E. technician',()=>panel('S.A.E. Electronics','Welcome in. Phones, chargers and accessories.',[['Buy smartphone — $45',()=>{if(S().cash<45)return say('You need $45.');S().cash-=45;S().phone=true;save();say('Smartphone purchased. Open your phone to use the apps.')}],['Buy earbuds — $18',()=>{if(S().cash<18)return say('You need $18.');S().cash-=18;(S().electronics||=[]).push('Earbuds');save();say('Earbuds added.')}],['Buy power bank — $22',()=>{if(S().cash<22)return say('You need $22.');S().cash-=22;(S().electronics||=[]).push('Power bank');save();say('Power bank added.')}]]));
 else if(id==='guns')talk('Talk to ammo clerk',()=>panel('Ammo & Supply','Legal purchases. Pick your equipment.',[['Pistol — $250',()=>{if(S().cash<250)return say('You need $250.');S().cash-=250;(S().owned||=[]).includes('Pistol')||S().owned.push('Pistol');S().ammoByWeapon??={};S().ammoByWeapon.Pistol=(S().ammoByWeapon.Pistol||0)+24;save();say('Pistol purchased with 24 rounds.')}],['Uzi — $600',()=>{if(S().cash<600)return say('You need $600.');S().cash-=600;(S().owned||=[]).includes('Uzi')||S().owned.push('Uzi');S().ammoByWeapon??={};S().ammoByWeapon.Uzi=(S().ammoByWeapon.Uzi||0)+60;save();say('Uzi purchased with 60 rounds.')}],['Ammo refill — $35',()=>{if(S().cash<35)return say('You need $35.');S().cash-=35;S().ammoByWeapon??={};S().ammoByWeapon[S().weapon]=(S().ammoByWeapon[S().weapon]||0)+30;S().ammo=S().ammoByWeapon[S().weapon];save();say('30 rounds added.')}]]));
 else if(id==='hospital')talk('Talk to reception',()=>panel('General Hospital','Medical services are available.',[['Treatment — $25',()=>{if(S().cash<25)return say('You need $25.');S().cash-=25;S().hp=100;save();say('You are patched up.')}],['Leave',()=>{}]]));
 else if(id==='courthouse')talk('Talk to court clerk',()=>panel('Community Court','The clerk can help with city paperwork.',[['Review citations',()=>G.hustle?.citations?.()||say('No citation desk is available.')],['Ask about day work',()=>say('Clerk: Check the job board and come back tomorrow.')]]));
 else if(id==='diner')talk('Talk to the cashier',()=>panel('Burger Stop','A hot meal and a minute off the street.',[['Meal — $12 (+35 health)',()=>{if(S().cash<12)return say('You need $12.');S().cash-=12;S().hp=Math.min(100,(S().hp??100)+35);save();say('Meal finished. +35 health.')}]]));
 else if(id==='dice')talk('Talk to the host',()=>G.dice?.()||panel('Dice Alley','The table is open.',[['Play dice',()=>say('The next table round is opening soon.')]]));
 else if(id==='cards')talk('Talk to the dealer',()=>G.poker?.()||panel('Card Room','The dealer is ready.',[['Play cards',()=>say('The next card round is opening soon.')]]));
 else if(id==='chop')talk('Talk to the mechanic',()=>panel('Chop Shop','Repairs and vehicle services.',[['Repair your car — $40',()=>{if(!G.car)return say('Bring your vehicle inside the service bay.');if(S().cash<40)return say('You need $40.');S().cash-=40;G.car.hp=100;save();say('Vehicle repaired.')}]]));
 else if(id==='prison')talk('Talk to the desk officer',()=>panel('County Lockup','Keep your record clean. The desk is not a place to hang around.',[['Ask about visiting hours',()=>say('Visiting hours are posted at the front desk.')]]));
 room.spots.push({x,z:d-1.1,label:'Exit building',run:()=>exitRoom(id)});return room}
const namedIds=['phone','guns','hospital','diner','dice','cards','prison','chop','courthouse'];namedIds.forEach(makeRoom);
let opening=null,doorTimer=0;
function animate(door,done){if(opening)return;G.joy.x=G.joy.y=0;G.cityAudio?.sfx('door');opening={door,done,t:0,closing:false};G.doorBusy=true}
function enterPlace(id){const r=namedRooms.get(id);if(!r)return;const h=G.hero.position;returnStack.push({x:h.x,z:h.z,id});animate(doorMap.get(id),()=>{h.set(r.x,0,r.d-5.2);G.action=null;G.doorBusy=false;say((PLACES[id]?.name||id)+' · inside',2);save()})}
function exitRoom(id){const back=returnStack.pop()||PLACES[id]?.door;if(!back)return;animate(doorMap.get(id),()=>{G.hero.position.set(back.x,0,back.z);G.action=null;G.doorBusy=false;say('Back outside.',2);save()})}
function modTick(dt){const m=S().settings?.mods||{};if(m.godMode)S().hp=100;if(m.infiniteAmmo||m.noReload){S().ammo=999;S().ammoByWeapon??={};for(const w of S().owned||[])S().ammoByWeapon[w]=999}if(m.noWanted){G.wanted=0;G.zone=null}if(m.vehicleGodMode&&G.car)G.car.hp=100;if(m.infiniteCash)S().cash=999999;if(m.allWeapons){S().owned=[...new Set([...(S().owned||[]),'Fists','Pistol','Uzi','Revolver','Shotgun','Carbine','SMG'])]} }
G.hooks.push((dt,t)=>{
 modTick(dt);
 if(opening){opening.t+=dt;const p=Math.min(1,opening.t/.58),ease=p*p*(3-2*p);(opening.door.userData.hinge||opening.door).rotation.y=(opening.closing?1.2: -1.2)*ease;if(p>=1){const done=opening.done;opening=null;G.doorBusy=false;done?.();doorTimer=1.1}return}
 if(doorTimer>0){doorTimer-=dt;if(doorTimer<=0)for(const d of doorMap.values())(d.userData.hinge||d).rotation.y=0}
 const h=G.hero.position,inside=namedIds.find(id=>{const r=namedRooms.get(id);return Math.abs(h.x-r.x)<r.w&&Math.abs(h.z)<r.d});
 if(inside){const r=namedRooms.get(inside),near=r.spots.find(q=>Math.hypot(q.x-h.x,q.z-h.z)<2.8);G.action=near?{label:near.label,run:near.run}:null;return}
 if(!G.playing||G.car)return;
 for(const id of namedIds){const p=PLACES[id],d=Math.hypot(h.x-p.door.x,h.z-p.door.z);if(d<5.5){G.action={label:'Open '+p.name,run:()=>enterPlace(id),__doorWrapped:true};return}}
 if(G.action&&!G.action.__doorWrapped&&/^Enter\b|^Open\b|^Shop\b|^Go inside\b/.test(G.action.label||'')){const action=G.action,candidates=[...Object.entries(PLACES).map(([id,p])=>({id,door:p.door})),...(G.buildings||[]).map(b=>b)],best=candidates.reduce((a,b)=>{const d=Math.hypot(h.x-b.door.x,h.z-b.door.z);return d<a.d?{b,d}:a},{d:6});if(best.b){const d=doorMap.get(best.b.id)||makeDoor(best.b.id,best.b,'#9b6944');action.__doorWrapped=true;const run=action.run;action.run=()=>animate(d,run)}}
});
const phoneBtn=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='📱');
if(phoneBtn)phoneBtn.onclick=()=>{if(!G.playing)return;if(!S().phone)G.oldPhone?.();else if(G.hustle?.open)G.hustle.open();else panel('Phone','Your apps are loading.',(G.phoneApps||[]).map(([i,n,c,fn])=>[n,fn]))};
const style=document.createElement('style');style.textContent='#panel{z-index:60;pointer-events:auto}#panel button{pointer-events:auto}#mvpause{z-index:70}';document.head.append(style);
G.cityOverhaul={namedRooms,doorMap};
