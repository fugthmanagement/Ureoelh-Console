import {fitCityProp} from './city-models.js?v=2';
// Dogs with owners, the pet shop and your own pets, the elevated train, and real swimming and diving.
import * as T from './vendor/three.module.js';
import {G,solids,rooms,move,say,save,panel} from './city3d.js?v=21';
import * as MK from './model-kit.js?v=4';
import {createCrew} from './crew.js?v=1';
const HALF=166,S=()=>G.s,mats={},unit=new T.BoxGeometry(1,1,1);
const bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.7}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
/* ---- animals ---- */
const KIND={shepherd:{name:'German Shepherd',model:'animals/guardian-dog-lite',h:1.3,price:150,dog:1,c:'#8a5a2a'},pug:{name:'Pug',model:'post/characters-pug',h:.8,price:90,dog:1,c:'#d9b98a'},snake:{name:'Snake',model:'enemies/snake',h:.5,price:60,c:'#3f7a3a'},frog:{name:'Frog',model:'enemies/frog',h:.45,price:25,c:'#4caf50'}};
function animal(k,parent=G.scene){const a=KIND[k],g=new T.Group();bx(g,a.c,0,a.h*.45,0,a.h*.35,a.h*.35,a.h*.9);bx(g,a.c,0,a.h*.75,a.h*.5,a.h*.3,a.h*.3,a.h*.3);parent.add(g);
 MK.character(g,a.model,{height:a.h});g.userData.kind=k;return g}
const tickAnim=(g,dt)=>g.userData.skin?.update(dt);
let strays=null,mine=null;
const crew=createCrew({leader:()=>G.hero.position,facing:()=>G.hero.rotation.y,enemies:()=>[],move,los:(a,b)=>G.los(a,b),pose:()=>{}});
function setDog(k){if(mine){G.scene.remove(mine);crew.clear();mine=null}if(!k)return;mine=animal(k);const h=G.hero.position;mine.position.set(h.x+1.5,0,h.z+1.5);crew.add({name:k,g:mine})}
/* pet shop */
const shop={x:HALF+130,z:40};const shopFallback=bx(G.scene,'#2e6b57',shop.x,2.5,shop.z+6,14,5,6);fitCityProp('city-kit/small-building-3',G.scene,{position:[shop.x,0,shop.z+6],size:[14,5,6],hide:[shopFallback]});solids.push({x:shop.x,z:shop.z+6,w:7,d:3});bx(G.scene,'#ffd23c',shop.x,5.6,shop.z+3,10,1,.3);
const sign=document.createElement('canvas');sign.width=256;sign.height=64;{const g=sign.getContext('2d');g.fillStyle='#10231c';g.fillRect(0,0,256,64);g.fillStyle='#ffd23c';g.font='bold 36px system-ui';g.textAlign='center';g.fillText('PET SHOP',128,44)}
const sm=new T.Mesh(new T.PlaneGeometry(8,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(sign),side:2}));sm.position.set(shop.x,4,shop.z+2.9);sm.rotation.y=Math.PI;G.scene.add(sm);
function petShop(){const s=S(),own=s.pets||=[];panel('Pet Shop','Dogs walk with you and fight for you. Snakes and frogs live in your apartment.',Object.entries(KIND).map(([k,a])=>[own.includes(k)?(a.dog?(s.dog===k?`Leave ${a.name} home`:`Walk your ${a.name}`):`${a.name} is at home`):`${a.name} — $${a.price}`,()=>{if(!own.includes(k)){if(s.cash<a.price)return say('You need $'+a.price+'.');s.cash-=a.price;own.push(k);say(a.name+' is yours.')}if(a.dog){s.dog=s.dog===k?null:k;setDog(s.dog)}save()}]))}
let homeShown='';function homePets(){const home=rooms.find(r=>r.id==='home'),list=(S().pets||[]).filter(k=>k!==S().dog);if(!home||list.join()===homeShown)return;homeShown=list.join();home.pets?.forEach(p=>home.g.remove(p));home.pets=list.map((k,i)=>{const g=animal(k,home.g);g.position.set(-2+i*1.6,0,4);g.rotation.y=Math.PI;return g})}
/* ---- elevated train on a rounded loop, so the skyline is not all square ---- */
const R=60,E=HALF-6,L=2*(E-R),ARC=Math.PI/2*R,TOTAL=4*(L+ARC);
function track(s){s=((s%TOTAL)+TOTAL)%TOTAL;const side=s/(L+ARC)|0,u=s-side*(L+ARC),a=side*Math.PI/2;let x,z,h;
 if(u<L){x=E;z=-(E-R)+u;h=0}else{const t=(u-L)/R;x=E-R+Math.cos(t)*R;z=E-R+Math.sin(t)*R;h=-t}
 const c=Math.cos(a),n=Math.sin(a);return {x:x*c-z*n,z:x*n+z*c,h:h-a}}
const rails=new T.InstancedMesh(unit,new T.MeshStandardMaterial({color:'#59616e'}),Math.ceil(TOTAL/4)*2),o=new T.Object3D();let n=0;
for(let s=0;s<TOTAL;s+=4){const p=track(s);o.position.set(p.x,8.6,p.z);o.rotation.set(0,p.h,0);o.scale.set(3.4,.35,4.3);o.updateMatrix();rails.setMatrixAt(n++,o.matrix);if(n%7===1){o.position.y=4.3;o.scale.set(.7,8.6,.7);o.updateMatrix();rails.setMatrixAt(n++,o.matrix)}}rails.count=n;rails.computeBoundingSphere();G.scene.add(rails);
const cars_=['train/locomotive-front','train/locomotive-passenger-carriage','train/locomotive-passenger-carriage'].map((id,i)=>{const g=new T.Group();bx(g,i?'#2f6fd0':'#c4323f',0,1.6,0,2.8,2.8,8.4);G.scene.add(g);if(MK.on())MK.vehicle(g,id,{length:9});return g});
const STATIONS=[0,2].map(i=>track(i*(L+ARC)+L/2));for(const p of STATIONS){bx(G.scene,'#8a7b68',p.x*.95,.2,p.z*.95,5,.4,5);bx(G.scene,'#ffd23c',p.x*.95,2,p.z*.95,.3,3.6,.3);bx(G.scene,'#ffd23c',p.x*.95,4,p.z*.95,2.4,.8,.3)}
let pos=0,riding=false;
/* ---- swimming and diving ---- */
const floor=bx(G.scene,'#1c4a52',0,-10,HALF+55,HALF*2,1,90);
for(let i=0;i<8;i++){const g=new T.Group();g.position.set(-140+i*40,-5-(i%3),HALF+30+(i%4)*9);G.scene.add(g);if(MK.on())MK.vehicle(g,['sea/fish','sea/shark','sea/dolphin','sea/manta-ray'][i%4],{length:i%4?3:1.4})}
const tint=document.createElement('div');tint.style.cssText='position:fixed;inset:0;background:#0a5a8066;pointer-events:none;z-index:2';tint.hidden=true;document.body.append(tint);
const diveBtn=document.createElement('button');diveBtn.id='diveBtn';diveBtn.style.cssText='position:fixed;right:12px;bottom:160px;width:66px;height:66px;border-radius:50%;border:2px solid #7de;background:#05324acc;color:#fff;font:800 13px system-ui;z-index:6';diveBtn.hidden=true;document.body.append(diveBtn);
let diving=false,depth=0,breath=20,wasWet=false;diveBtn.onclick=()=>diving=!diving;
const prevView=()=>null;let base=null,hooked=false;
function view(){if(!hooked){hooked=true;base=G.view;G.view=(dt,at,yaw,pitch)=>{base?.(dt,at,yaw,pitch);const c=G.camera,h=G.hero.position;
 if(riding){const p=cars_[1].position,d=track(pos-26);c.position.set(d.x*.9,17,d.z*.9);c.lookAt(p.x,9,p.z)}
 else if(diving){const f=G.hero.rotation.y;c.position.set(h.x-Math.sin(f)*6,h.y+2.2,h.z-Math.cos(f)*6);c.lookAt(h.x,h.y+.8,h.z)}}}}
function swim(dt,t){const h=G.hero.position,wet=!G.car&&h.z>HALF+9&&h.x<500,u=G.hero.userData;diveBtn.hidden=!wet;
 if(!wet){if(wasWet){wasWet=false;diving=false;depth=0;breath=20;u.pitch=0;u.anim=null;tint.hidden=true;G.hero.rotation.x=0;h.y=0}return}wasWet=true;
 const moving=Math.hypot(G.joy.x,G.joy.y)>.1;depth+=((diving?5:0)-depth)*Math.min(1,dt*1.6);
 h.y=-2.1-depth+Math.sin(t*2.5)*.07;u.pitch=moving||depth>.5?1.3:.25;u.anim=moving||depth>.5?'Run':'Idle';if(!u.skin){G.hero.rotation.order='YXZ';G.hero.rotation.x=moving?.9:0}
 const under=depth>.8;tint.hidden=!under;breath=under?breath-dt:Math.min(20,breath+dt*6);diveBtn.textContent=diving?'Up ▲':'Dive ▼';
 if(under){say(breath>0?`Air ${Math.ceil(breath)}s`:'Out of air! Go up!',.3);if(breath<=0){S().hp=(S().hp??100)-dt*12;if(S().hp<=0){diving=false;depth=0;G.hospital?.('You nearly drowned.')}}}}
let dogInit=false,biteT=0,petT=0;
G.hooks.push((dt,t)=>{if(!G.playing)return;view();const h=G.hero.position;
 if(!dogInit){dogInit=true;setDog(S().dog)}
 if(!strays&&G.people?.length){strays=[];for(const n of G.people){if(strays.length>=5)break;if(n.angry||n.down)continue;const d=animal(strays.length%2?'pug':'shepherd');d.position.set(n.g.position.x+1,0,n.g.position.z);strays.push({g:d,owner:n})}}
 for(const s of strays||[]){const p=s.g.position,q=s.owner.g.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);s.g.visible=p.distanceTo(h)<80;if(!s.g.visible)continue;if(d>12){p.set(q.x+1,0,q.z)}else if(d>1.6){move(p,dx/d*Math.min(d,3.4*dt),dz/d*Math.min(d,3.4*dt));s.g.rotation.y=Math.atan2(dx,dz)}tickAnim(s.g,dt)
  if(!G.car&&p.distanceTo(h)<2.2)G.action={label:'Pet dog',run:()=>{say(`You pet ${s.owner.name}'s dog. Tail going crazy.`,2.5);petT=1.5;s.g.userData.anim='Idle'}}}
 if(mine){mine.visible=h.x<500&&!G.car;const p=mine.position,foe=(G.people||[]).find(n=>n.angry&&!n.down&&n.g.position.distanceTo(h)<16);mine.userData.anim=null;
  if(foe&&mine.visible){const q=foe.g.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1;mine.rotation.y=Math.atan2(dx,dz);if(d>1.4)move(p,dx/d*8*dt,dz/d*8*dt);else{mine.userData.anim='Attack';if((biteT-=dt)<=0){biteT=.9;G.hurt(foe,22);say('Your dog is on them!',1)}}}
  else crew.update(dt,t);tickAnim(mine,dt);if(!foe&&!G.car&&p.distanceTo(h)<2)G.action??={label:'Pet your dog',run:()=>say('Good dog.',2)}}
 homePets();rooms.find(r=>r.id==='home')?.pets?.forEach(g=>tickAnim(g,dt));
 if(!G.car&&Math.hypot(shop.x-h.x,shop.z-h.z)<5)G.action={label:'Pet shop',run:petShop};
 pos+=dt*16;cars_.forEach((g,i)=>{const p=track(pos-i*10);g.position.set(p.x,8.8,p.z);g.rotation.y=p.h});
 if(riding){G.action={label:'Get off',run:()=>{const c=cars_[1].position,st=STATIONS.reduce((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)<Math.hypot(b.x-c.x,b.z-c.z)?a:b);riding=false;G.hero.visible=true;h.set(st.x*.92,0,st.z*.92)}};G.hero.visible=false}
 else if(!G.car)for(const s of STATIONS)if(Math.hypot(s.x*.95-h.x,s.z*.95-h.z)<4)G.action={label:'Ride train',run:()=>{riding=true}};
 swim(dt,t)});
G.pets={setDog,petShop};
