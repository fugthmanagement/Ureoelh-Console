import './city-ground-rail.js?v=325';
// Dogs with owners, the pet shop and your own pets, the elevated train, and real swimming and diving.
import * as T from './vendor/three.module.js';
import {G,solids,rooms,move,say,save,panel} from './city3d.js?v=325';
import * as MK from './model-kit.js?v=4';
import {createCrew} from './crew.js?v=3';
import {idleDefense,observeDefense,advanceDefense,stopDefense} from './city-pet-defense.js?v=325';
import {mountAnimalArt} from './city-animal-art.js?v=325';
import {installWildlife} from './city-wildlife.js?v=325';
import {installAnimalStruggle} from './city-animal-struggle.js?v=325';
const HALF=166,S=()=>G.s,mats={},unit=new T.BoxGeometry(1,1,1);
const bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.7}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
/* ---- animals ---- */
const KIND={shepherd:{name:'German Shepherd',model:'animals/guardian-dog-world',h:.85,price:150,dog:1,c:'#8a5a2a'},pug:{name:'Pug',model:'post/characters-pug',h:.43,price:90,dog:1,c:'#d9b98a'},snake:{name:'Snake',model:'enemies/snake',h:.85,price:60,c:'#3f7a3a'},frog:{name:'Frog',model:'enemies/frog',h:.13,price:25,c:'#4caf50'}};
function animal(k,parent=G.scene){const a=KIND[k],g=new T.Group();parent.add(g);g.name=a.name;mountAnimalArt(g,{model:a.model,size:a.h,axis:a.dog?'height':'length',color:a.c});g.userData.kind=k;if(a.dog)g.userData.petDefense=idleDefense();return g}
const tickAnim=(g,dt)=>g.userData.skin?.update(dt);
let strays=null,mine=null;
const crew=createCrew({leader:()=>G.hero.position,facing:()=>G.hero.rotation.y,enemies:()=>[],move,los:(a,b)=>G.los(a,b),pose:()=>{}});
function setDog(k){if(mine){G.cityFixtures?.cancelObject(mine);mine.userData.skin?.dispose?.();G.scene.remove(mine);crew.clear();mine=null}if(!KIND[k]?.dog)return;mine=animal(k);const h=G.hero.position;mine.position.set(h.x+1.5,0,h.z+1.5);crew.add({name:k,g:mine})}
/* pet shop */
// The pet shop now takes an existing registered storefront instead of occupying the east road.
const shop=G.specialStorefronts?.pet?.door||{x:308,z:57.6};
function petShop(){const s=S(),own=s.pets||=[];panel('Pet Shop','Dogs walk with you and fight for you. Snakes and frogs live in your apartment.',Object.entries(KIND).map(([k,a])=>[own.includes(k)?(a.dog?(s.dog===k?`Leave ${a.name} home`:`Walk your ${a.name}`):`${a.name} is at home`):`${a.name} — $${a.price}`,()=>{if(!own.includes(k)){if(s.cash<a.price)return say('You need $'+a.price+'.');s.cash-=a.price;own.push(k);say(a.name+' is yours.')}if(a.dog){s.dog=s.dog===k?null:k;setDog(s.dog)}save()}]))}
let homeShown='';function homePets(){const home=rooms.find(r=>r.id==='home'),list=(S().pets||[]).filter(k=>k!==S().dog);if(!home||list.join()===homeShown)return;homeShown=list.join();home.pets?.forEach(p=>{p.userData.skin?.dispose?.();home.g.remove(p)});home.pets=list.map((k,i)=>{const g=animal(k,home.g);g.position.set(-2+i*1.6,0,4);g.rotation.y=Math.PI;return g})}
/* ---- elevated train: perimeter right-of-way, never a column in an active traffic lane. ---- */
const left=G.bounds.minX-2,right=G.bounds.maxX+8,north=G.bounds.minZ-2,south=G.bounds.maxZ+2,R=11;
const X=(right-left)/2,Z=(south-north)/2,CX=(left+right)/2,CZ=(north+south)/2,arc=Math.PI*R/2,vert=2*(Z-R),horiz=2*(X-R),TOTAL=2*(vert+horiz)+4*arc;
const trackParts=[
 [vert,u=>[X,-Z+R+u,0]],
 [arc,u=>[X-R+R*Math.cos(u/R),Z-R+R*Math.sin(u/R),-u/R]],
 [horiz,u=>[X-R-u,Z,-Math.PI/2]],
 [arc,u=>[-X+R+R*Math.cos(Math.PI/2+u/R),Z-R+R*Math.sin(Math.PI/2+u/R),-Math.PI/2-u/R]],
 [vert,u=>[-X,Z-R-u,Math.PI]],
 [arc,u=>[-X+R+R*Math.cos(Math.PI+u/R),-Z+R+R*Math.sin(Math.PI+u/R),Math.PI-u/R]],
 [horiz,u=>[-X+R+u,-Z,Math.PI/2]],
 [arc,u=>[X-R+R*Math.cos(1.5*Math.PI+u/R),-Z+R+R*Math.sin(1.5*Math.PI+u/R),Math.PI/2-u/R]]
];
function track(s){let u=((s%TOTAL)+TOTAL)%TOTAL;for(const [len,p] of trackParts){if(u<=len){const [x,z,h]=p(u);return{x:x+CX,z:z+CZ,h}}u-=len}return{x:right,z:north+R,h:0}}
function inRoad(x,z,padding=0){const net=G.roadNetwork;if(!net)return true;return (z>G.bounds.minZ-6&&z<G.bounds.maxZ+6&&net.xs.some(q=>Math.abs(x-q)<6+padding))||(x>G.bounds.minX-7&&x<G.bounds.maxX+7&&net.zs.some(q=>Math.abs(z-q)<6+padding))}
const capacity=Math.ceil(TOTAL/4)*2,rails=new T.InstancedMesh(unit,new T.MeshStandardMaterial({color:'#59616e'}),capacity),o=new T.Object3D(),supports=[];let n=0,segment=0;
for(let s=0;s<TOTAL;s+=4){const p=track(s);o.position.set(p.x,8.6,p.z);o.rotation.set(0,p.h,0);o.scale.set(3.4,.35,4.3);o.updateMatrix();rails.setMatrixAt(n++,o.matrix);if(segment++%7===0&&!inRoad(p.x,p.z,.5)&&!(p.z>G.bounds.maxZ-2&&(G.beaches||[]).some(b=>Math.abs(p.x-b.x)<11))){
 o.position.y=4.3;o.scale.set(.7,8.6,.7);o.updateMatrix();rails.setMatrixAt(n++,o.matrix);supports.push({x:p.x,z:p.z});solids.push({x:p.x,z:p.z,w:.35,d:.35});
}}rails.count=n;rails.computeBoundingSphere();G.scene.add(rails);
const cars_=['train/locomotive-front','train/locomotive-passenger-carriage','train/locomotive-passenger-carriage'].map((id,i)=>{const g=new T.Group();bx(g,i?'#2f6fd0':'#c4323f',0,1.6,0,2.8,2.8,8.4);G.scene.add(g);if(MK.on())MK.vehicle(g,id,{length:9});return g});
const STATIONS=[{x:right-1,z:CZ},{x:left+1,z:CZ}];
for(const p of STATIONS){bx(G.scene,'#8a7b68',p.x,.2,p.z,2,.4,5);bx(G.scene,'#d6a539',p.x,2,p.z,.3,3.6,.3);bx(G.scene,'#d6a539',p.x,4,p.z,1.8,.55,.3)}
G.railway={supports,stations:STATIONS,track};
let pos=0,riding=false;
/* ---- buoyancy, wading, freestyle strokes and diving ---- */
const W=G.waterSurface,swimBounds=G.swimBounds;
// Fish are visual inhabitants under the real sloped sea surface, not obstacles.

const tint=document.createElement('div');tint.style.cssText='position:fixed;inset:0;background:linear-gradient(#116e8b45,#0b42616b);pointer-events:none;z-index:2';tint.hidden=true;document.body.append(tint);
const diveBtn=document.createElement('button');diveBtn.id='diveBtn';diveBtn.style.cssText='position:fixed;right:12px;bottom:160px;width:66px;height:66px;border-radius:50%;border:2px solid #7de;background:#05324acc;color:#fff;font:800 13px system-ui;z-index:6';diveBtn.hidden=true;document.body.append(diveBtn);
const air=document.createElement('div');air.id='swimAir';air.style.cssText='position:fixed;bottom:110px;left:50%;transform:translateX(-50%);background:#12354bc9;color:#e1f6ff;font:bold 13px system-ui;border:1px solid #73c7e4;border-radius:10px;padding:6px 12px;pointer-events:none;z-index:4';air.hidden=true;document.body.append(air);
const ringGeo=new T.RingGeometry(.76,1,24),ringPool=Array.from({length:18},()=>{const m=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:'#dffaf6',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.visible=false;G.scene.add(m);return{m,left:0}});let ringNext=0;
function ripple(x,z,size=1){const r=ringPool[ringNext++%ringPool.length];r.left=.8;r.scale=size;r.m.position.set(x,W+.028,z);r.m.scale.setScalar(.2*size);r.m.visible=true}
let diving=false,depth=0,breath=20,wasWet=false;
diveBtn.onclick=()=>{const h=G.hero.position;if(G.waterDepth(h.x,h.z)<1.8&&!diving)return say('Swim into deeper water first.',2);diving=!diving};
let base=null,hooked=false;
function view(){if(!hooked){hooked=true;base=G.view;G.view=(dt,at,yaw,pitch)=>{base?.(dt,at,yaw,pitch);const c=G.camera,h=G.hero.position;
 if(riding){const p=cars_[1].position,d=track(pos-26);c.position.set(d.x+(p.x-d.x)*.1,17,d.z+(p.z-d.z)*.1);c.lookAt(p.x,9,p.z)}
 else if(diving&&depth>.25){const f=yaw+.46;c.position.set(h.x+Math.sin(f)*5.5,Math.min(W-.25,h.y+1.4),h.z+Math.cos(f)*5.5);c.lookAt(h.x,h.y+.5,h.z)}
 else if((G.swim==='moving'||G.swim==='still')&&!G.firstPerson){const a=yaw+.5,f=G.hero.rotation.y;c.position.set(h.x+Math.sin(a)*6.1,W+2.8+Math.sin(pitch)*2,h.z+Math.cos(a)*6.1);c.lookAt(h.x+Math.sin(f)*1.4,W+.3,h.z+Math.cos(f)*1.4)}}}}
const motion=new WeakMap();
function resetSwim(g){if(!g.userData.swimming)return;g.userData.swimming=false;g.rotation.x=0;g.rotation.z=0;g.userData.pitch=0;g.userData.anim=null;for(const joint of [...(g.arms||[]),...(g.legs||[])]){joint.rotation.x=0;joint.rotation.z=0}}
function poseSwimmer(g,moving,t,dt,submerged=0){const p=g.position,u=g.userData,d=G.waterDepth(p.x,p.z),floor=G.landHeight(p.x,p.z),swimming=d>=.7;
 u.swimming=true;u.pitch=0;u.anim=null; // Do not fake swimming with a running character clip.
 if(!swimming){g.rotation.x=0;g.rotation.z=0;p.y=floor;for(let i=0;i<2;i++){const s=moving?Math.sin(t*6+i*Math.PI)*.35:0;g.legs[i].rotation.x=s;g.arms[i].rotation.x=-s*.5;g.arms[i].rotation.z=(i?1:-1)*.13}return 'wading'}
 const go=moving||submerged>.25,phase=t*(go?5.4:2.9),pitch=go?1.13:.09;
 g.rotation.order='YXZ';g.rotation.x+=(pitch-g.rotation.x)*Math.min(1,dt*9);g.rotation.z=go?Math.sin(phase)*.13:Math.sin(t*2)*.035;
 // Alternating overhead reach and through-water pull; flutter kick follows the stroke rhythm.
 for(let i=0;i<2;i++){const k=phase+i*Math.PI,c=Math.sin(k),a=g.arms[i],l=g.legs[i],sign=i?1:-1;
  a.rotation.x=go?-1.45+c*1.23:-.85+Math.sin(k)*.55;a.rotation.z=sign*(go?.13+Math.max(0,c)*.55:.65+Math.sin(k)*.22);l.rotation.x=Math.sin(phase*1.8+i*Math.PI)*(go?.29:.42);l.rotation.z=sign*.07}
 const float=go?W-.38:W-1.65,target=Math.max(floor+.09,float-submerged+Math.sin(t*3)*.07);p.y+=(target-p.y)*Math.min(1,dt*11);
 let m=motion.get(g);if(!m){m={x:p.x,z:p.z,nextRipple:0};motion.set(g,m)}m.nextRipple-=dt;if(submerged<.22&&(m.nextRipple<=0)){if(go||g===G.hero)ripple(p.x,p.z,go?1.05:.72);m.nextRipple=go?.29:.85}
 return go?'moving':'still'}
function swim(dt,t){if(G.aircraft?.active||G.airport?.tripActive||G.ferry?.tripActive||G.boats?.active){G.swim=null;diveBtn.hidden=true;air.hidden=true;tint.hidden=true;wasWet=false;diving=false;depth=0;breath=20;return}const g=G.hero,h=g.position,wet=!G.heroDown&&!G.car&&!G.ride&&!riding&&G.isWater(h.x,h.z),ground=G.landHeight(h.x,h.z),available=G.waterDepth(h.x,h.z);
 diveBtn.hidden=!wet||available<1.8;
 if(!wet){const resurfaced=wasWet;if(wasWet){wasWet=false;diving=false;depth=0;breath=20;resetSwim(g);tint.hidden=true;air.hidden=true}G.swim=null;if(!G.heroDown&&!G.car&&!G.ride&&!G.heroMotion?.airborne&&!G.countyUpperHero?.()&&G.isOutside(h.x,h.z)&&(resurfaced||h.z>=G.bounds.maxZ||G.countyTerrain?.countyAt(h.x,h.z)?.id!=='maverick'&&!!G.countyTerrain?.countyAt(h.x,h.z)))h.y=ground;
 }else{wasWet=true;const moving=Math.hypot(G.joy.x,G.joy.y)>.1||G.keys.w||G.keys.s||G.keys.a||G.keys.d;
  const maxDepth=Math.max(0,Math.min(4.6,available-1.05));if(maxDepth<.6)diving=false;depth+=((diving?maxDepth:0)-depth)*Math.min(1,dt*2.2);G.swim=poseSwimmer(g,!!moving,t,dt,depth);
  const under=depth>.8;tint.hidden=!under;air.hidden=!under;breath=under?Math.max(0,breath-dt):Math.min(20,breath+dt*6);diveBtn.textContent=diving?'Surface ▲':'Dive ▼';
  if(under){air.textContent=breath>0?`Air ${Math.ceil(breath)}s`:'Out of air! Surface!';if(breath<=0){S().hp=Math.max(0,(S().hp??100)-dt*12);if(S().hp<=0){diving=false;depth=0;G.hospital?.('You nearly drowned.')}}}}
 // Independent civilians and officers use the same swimming pose, never floating upright on water.
 const others=new Set([...(G.people||[]),...(G.police?.roster||[])]);for(const n of others){const g=n.g;if(!g?.arms||!g?.legs||g.parent!==G.scene||!g.visible||n.vehicle||n.down)continue;const p=g.position;if(G.isWater(p.x,p.z)){let m=motion.get(g);const moving=m?Math.hypot(p.x-m.x,p.z-m.z)>dt*.4:true;poseSwimmer(g,moving,t+(n.rid||0)*.3,dt);m=motion.get(g)||{};m.x=p.x;m.z=p.z;motion.set(g,m)}else{const old=g.userData.swimming;resetSwim(g);if(G.isOutside(p.x,p.z)&&(old||p.z>=G.bounds.maxZ||G.countyTerrain?.countyAt(p.x,p.z)?.id!=='maverick'&&!!G.countyTerrain?.countyAt(p.x,p.z)))p.y=G.landHeight(p.x,p.z)}}
 for(const r of ringPool){if(!r.m.visible)continue;r.left-=dt;r.m.material.opacity=Math.max(0,r.left/.8)*.34;r.m.scale.setScalar((.2+(1-r.left/.8)*1.4)*r.scale);if(r.left<=0)r.m.visible=false}
}
G.waterMotion={poseSwimmer,get diving(){return diving},get breath(){return breath},get depth(){return depth},ripple};
let petSave=null,eventsBound=false,barkTexture=null;
const planar=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const actorById=id=>id==='player'?{g:G.hero,rid:'player',down:G.heroDown,dead:G.s.hp<=0,vehicle:G.car||G.ride,swimming:G.swim}:(G.people||[]).find(n=>n.rid===id&&n.g?.parent===G.scene);
const physicallyHere=(a,allowDown=false)=>!!a?.g&&a.g.parent===G.scene&&(a.rid==='player'||a.g.visible!==false)&&!a.vehicle&&!a.dead&&!a.emergencyCarried&&(allowDown||!a.down)&&!a.swimming&&!a.g.userData.swimming&&Math.abs(a.g.position.y)<.85;
function credible(dog,owner,target){
 if(!dog?.parent||!dog.visible||!physicallyHere(owner,true)||!physicallyHere(target)||owner.rid===target.rid)return false;
 const p=dog.position,o=owner.g.position,q=target.g.position;
 return planar(p,o)<=8&&planar(p,q)<=8&&planar(o,q)<=8&&Math.abs(p.y-q.y)<.85&&G.los(p,o)&&G.los(p,q)&&G.los(o,q);
}
function barkMarker(g){
 if(g.userData.barkMarker)return g.userData.barkMarker;
 if(!barkTexture){const c=document.createElement('canvas');c.width=192;c.height=64;const cx=c.getContext('2d');cx.fillStyle='#101826dd';cx.beginPath();cx.roundRect(5,5,182,54,12);cx.fill();cx.font='800 30px system-ui';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff3d0';cx.fillText('WOOF!',96,32);barkTexture=new T.CanvasTexture(c);barkTexture.colorSpace=T.SRGBColorSpace}
 const m=new T.Sprite(new T.SpriteMaterial({map:barkTexture,transparent:true,depthWrite:false}));m.position.set(0,(KIND[g.userData.kind]?.h||1)+.4,0);m.scale.set(.92,.31,1);m.visible=false;m.name='Pet defensive bark';g.add(m);g.userData.barkMarker=m;return m;
}
function petPairs(){return [...(strays||[]).filter(s=>s.g?.parent).map(s=>({g:s.g,ownerId:s.ownerId})),...(mine?[{g:mine,ownerId:'player'}]:[])]}
function witnessedHit(e){
 if(!G.playing||petSave!==G.s)return;
 for(const {g,ownerId} of petPairs()){
  if(e?.targetId!==ownerId)continue;
  const owner=actorById(ownerId),target=actorById(e.actorId);
  if(!owner||!target||!e.position||planar(owner.g.position,e.position)>2)continue;
  if(observeDefense(g.userData.petDefense,e,{ownerId,observed:credible(g,owner,target)})){
   G.cityFixtures?.cancelObject(g);barkMarker(g).visible=true;g.userData.petBark=.72;
   G.events?.emit('pet-defense',{state:'guard',ownerId,attackerId:e.actorId});
  }
 }
}
function refreshPets(){
 if(!eventsBound&&G.events?.on){eventsBound=true;G.events.on('combat-hit',witnessedHit)}
 if(petSave!==G.s){for(const s of strays||[]){G.cityFixtures?.cancelObject(s.g);s.g?.userData.skin?.dispose?.();s.g?.removeFromParent()}strays=null;petSave=G.s;homeShown=null;setDog(S().dog)}
 if(!strays&&G.people?.length){
  const old=Array.isArray(S().npcPetOwners)?S().npcPetOwners:[],ids=new Set(),valid=old.filter(s=>Number.isInteger(s?.ownerId)&&KIND[s.kind]?.dog&&!ids.has(s.ownerId)&&ids.add(s.ownerId)).slice(0,5);
  if(!valid.length)for(const n of G.people){if(valid.length>=5)break;if(!Number.isInteger(n.rid)||ids.has(n.rid)||n.record?.role!=='civilian'||n.down||n.dead||!n.g?.parent)continue;ids.add(n.rid);valid.push({ownerId:n.rid,kind:valid.length%2?'pug':'shepherd'})}
  if(valid.length){S().npcPetOwners=valid;strays=valid.map(s=>({...s,g:null,owner:null}))}
 }
 for(const s of strays||[]){
  const owner=actorById(s.ownerId);if(!physicallyHere(owner,true)){if(s.g){s.g.visible=false;stopDefense(s.g.userData.petDefense);s.g.userData.barkMarker&&(s.g.userData.barkMarker.visible=false)}continue}
  if(!s.g){s.g=animal(s.kind);s.owner=null}
  if(s.owner!==owner){s.owner=owner;s.g.position.copy(owner.g.position);s.g.position.x+=1;s.g.visible=true;stopDefense(s.g.userData.petDefense);s.g.userData.petDefense.cooldown=0}
 }
}
function defensiveStep(g,ownerId,dt,t){
 if(G.animalStruggle?.isDog(g)){g.userData.anim='Attack';g.rotation.x=-.11*Math.abs(Math.sin(t*12));return true}
 const state=g.userData.petDefense,owner=actorById(ownerId),target=actorById(state.target),p=g.position,prior=state.target;
 const observed=state.target!==null&&credible(g,owner,target),q=target?.g.position;
 const action=advanceDefense(state,dt,{present:!!owner&&!!target,nearOwner:observed,clear:observed,contact:observed&&planar(p,q)<=1.35});
 const marker=g.userData.barkMarker;if(g.userData.petBark>0){g.userData.petBark=Math.max(0,g.userData.petBark-dt);if(marker)marker.visible=action!=='idle'&&g.userData.petBark>0}
 if(action==='idle'){g.rotation.x=0;g.userData.anim=null;if(marker)marker.visible=false;if(prior!==null)G.events?.emit('pet-defense',{state:'return',ownerId,attackerId:prior});return false}
 G.cityFixtures?.cancelObject(g);const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1;g.rotation.y=Math.atan2(dx,dz);
 if(action==='approach'){g.userData.anim=null;g.rotation.x=0;if(!G.traffic?.canCross||G.traffic.canCross(p,q,{actor:g}))move(p,dx/d*Math.min(d,4.2*dt),dz/d*Math.min(d,4.2*dt),.35)}
 else{g.userData.anim=action==='contact'?'Attack':'Idle';g.rotation.x=-.12*Math.abs(Math.sin(t*13));if(action==='contact'){
   // Bounded, non-lethal arcade feedback. It cannot use the actor's own
   // melee/weapon controls or continue after loss of physical contact.
   g.userData.petBark=.55;barkMarker(g).visible=true;
   const hp=target.rid==='player'?G.s.hp:target.hp??100,damage=Math.min(5,Math.max(0,(hp-1)/(target.rid==='player'?2:1)));let result=false;
   if(damage>0&&credible(g,owner,target)&&planar(p,q)<=1.35)result=target.rid==='player'?G.injury?.damagePlayer?.(damage,{source:'pet-defense',actorId:ownerId,region:'core',from:p}):G.worldDamage?.(target,damage,'pet-defense',{actorId:ownerId,region:'core',from:p});
   if(result){G.events?.emit('pet-defense',{state:'contact',ownerId,attackerId:target.rid});if(target.rid==='player')G.animalStruggle?.begin(g,ownerId,()=>stopDefense(state))}
  }}
 return true;
}
function petTick(dt,t){
 refreshPets();const h=G.hero.position;
 for(const s of strays||[]){if(!s.g||!physicallyHere(s.owner,true)||s.owner.rid!==s.ownerId)continue;
  const p=s.g.position,q=s.owner.g.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);s.g.visible=planar(p,h)<80;if(!s.g.visible){stopDefense(s.g.userData.petDefense);if(s.g.userData.barkMarker)s.g.userData.barkMarker.visible=false;continue}
  const defending=defensiveStep(s.g,s.ownerId,dt,t);
  if(!defending&&!G.cityFixtures?.dogStep(s.g,dt,s.owner.g)){
   if(d>12){p.set(q.x+1,0,q.z)}else if(d>1.6){move(p,dx/d*Math.min(d,3.4*dt),dz/d*Math.min(d,3.4*dt),.35);s.g.rotation.y=Math.atan2(dx,dz)}
  }tickAnim(s.g,dt);
  if(!defending&&!G.car&&p.distanceTo(h)<2.2)G.action={label:'Pet dog',run:()=>{if(!s.g.visible||planar(s.g.position,G.hero.position)>2.3)return;s.g.userData.anim='Idle';G.karma?.animalChoice('care','pet-owner:'+s.ownerId);say(`You pet ${s.owner.name}'s dog. Tail going crazy.`,2.5)}}
 }
 if(mine){mine.visible=h.x<500&&!G.car&&!G.ride&&!G.swim&&Math.abs(h.y)<.85;const defending=defensiveStep(mine,'player',dt,t);if(mine.visible&&!defending&&!G.cityFixtures?.dogStep(mine,dt,G.hero))crew.update(dt,t);tickAnim(mine,dt);if(!defending&&mine.visible&&mine.position.distanceTo(h)<2)G.action??={label:'Pet your dog',run:()=>{if(!mine?.visible||planar(mine.position,G.hero.position)>2.3)return;G.karma?.animalChoice('care','player-pet:'+S().dog);say('Good dog.',2)}}}
}
G.hooks.push((dt,t)=>{if(!G.playing)return;view();const h=G.hero.position;
 petTick(dt,t);
 homePets();rooms.find(r=>r.id==='home')?.pets?.forEach(g=>tickAnim(g,dt));
 // Pet shop counter is now inside its live local storefront (city-buildings.js).
 pos+=dt*16;cars_.forEach((g,i)=>{const p=track(pos-i*10);g.position.set(p.x,8.8,p.z);g.rotation.y=p.h});
 if(riding){G.action={label:'Get off',run:()=>{const c=cars_[1].position,st=STATIONS.reduce((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)<Math.hypot(b.x-c.x,b.z-c.z)?a:b);riding=false;G.hero.visible=true;h.set(st.x,0,st.z)}};G.hero.visible=false}
 else if(!G.car)for(const s of STATIONS)if(Math.hypot(s.x-h.x,s.z-h.z)<4)G.action={label:'Ride train',run:()=>{riding=true}};
 swim(dt,t)});
G.metroRideActive=()=>riding;
G.pets={setDog,petShop,refresh:refreshPets,tick:petTick,get linked(){return (strays||[]).filter(s=>s.g?.parent).map(s=>({g:s.g,ownerId:s.ownerId,owner:s.owner}))},get dog(){return mine}};

G.animalStruggle=installAnimalStruggle(G);G.wildlife=installWildlife(G,say,panel,save);
