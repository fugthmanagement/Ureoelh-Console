// The East Side (projects + suburbs), swimming, street crowds, traffic that hits, better cars and chop customization.
import * as T from './vendor/three.module.js';
import {G,PLACES,solids,buildings,person,walk,move,say,save,panel} from './city3d.js?v=14';
import {cars,spawnCar,leave} from './city-cars.js?v=14';
const HALF=166,unit=new T.BoxGeometry(1,1,1),mats={},pick=a=>a[Math.random()*a.length|0];
const mat=(c,glow)=>mats[c+(glow||'')]||=new T.MeshStandardMaterial({color:c,roughness:.6,...(glow?{emissive:c,emissiveIntensity:.8}:{})});
const bx=(p,c,x,y,z,sx,sy,sz,glow)=>{const m=new T.Mesh(unit,mat(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const W=new T.Group();G.scene.add(W);
const block=(c,x,z,sx,sz,h)=>{bx(W,c,x,h/2,z,sx,h,sz);if(sx>=10&&sz>=10&&h>=4&&!(x===HALF+74&&z===-96)){const id='east-building-'+buildings.length,door={x,z:z+sz/2+1.15};buildings.push({id,x,z,w:sx,d:sz,h,color:c,door,kind:h>12?'apartment':sx>=18?'store':'house'});solids.push({x:x-sx/2+.45,z,w:.45,d:sz/2},{x:x+sx/2-.45,z,w:.45,d:sz/2},{x,z:z-sz/2+.45,w:sx/2,d:.45},{x:x-sx/4-.6,z:z+sz/2-.25,w:sx/4-.6,d:.25},{x:x+sx/4+.6,z:z+sz/2-.25,w:sx/4-.6,d:.25})}else solids.push({x,z,w:sx/2,d:sz/2})};
/* East Side ground and streets */
bx(W,'#77736a',HALF+79,.02,0,142,.1,240);for(const z of [-60,0,60]){bx(W,'#2e3036',HALF+79,.09,z,142,.06,12);for(let x=HALF+14;x<HALF+148;x+=9)bx(W,'#e8c53a',x,.13,z,4,.02,.3)}
/* the projects (your home) */
for(let i=0;i<3;i++)for(const z of [-96,-30]){const x=HALF+34+i*40;block('#8a4b38',x,z,24,14,16+i%2*4);for(let f=0;f<5;f++)for(let w=-4;w<=4;w++)bx(W,(w+f+i)%3?'#232a36':'#e9c46a',x+w*2.4,2.6+f*2.8,z+(z<-60?7.05:-7.05),1.1,1.3,.08);bx(W,'#2b2b2b',x,1.1,z+(z<-60?7.1:-7.1),2,2.2,.1)}
for(let x=HALF+16;x<HALF+140;x+=3){bx(W,'#59595f',x,.8,-13,.12,1.6,.12);if(x%2)bx(W,pick(['#c0262d','#2d6cc0','#e8c53a']),x,1.1,-112,2.4,1.4,.1)}
for(const x of [HALF+54,HALF+94]){bx(W,'#a4532f',x,.12,-46,14,.06,10);bx(W,'#cccccc',x+6,2,-46,.25,4,.25);bx(W,'#ffffff',x+5.8,4,-46,.2,1.2,1.8)}
/* suburbs */
for(let i=0;i<5;i++)for(const z of [28,92]){const x=HALF+22+i*27,c=pick(['#d9b38c','#9fb8c9','#c9d1a0','#e0a7a0','#eeeae0']);bx(W,'#5d8a47',x,.1,z,23,.08,34);block(c,x,z,13,11,5);bx(W,'#7a3b2e',x,5.6,z,14,1.2,12);bx(W,'#5a3a22',x,1.2,z+(z>60?-5.55:5.55),1.8,2.4,.1);for(const s of [-4,4])bx(W,'#bfe4ff',x+s,2.5,z+(z>60?-5.55:5.55),2.2,1.6,.08)}
PLACES.home.x=HALF+74;PLACES.home.z=-96;PLACES.home.door={x:HALF+74,z:-84};PLACES.home.name='YOUR PROJECTS';
/* harbor rail and ladders */
for(let x=-HALF;x<=HALF;x+=4){if(Math.abs(x%40)<5){bx(W,'#c9ced8',x,.1,HALF+9,3,.2,2);continue}bx(W,'#9aa2ad',x,.6,HALF+8,.2,1.2,.2);bx(W,'#9aa2ad',x+2,1.15,HALF+8,4,.12,.12)}
/* gas station */
for(const x of [HALF+112,HALF+120])block('#c23b3b',x,12,1.2,1.2,2);bx(W,'#eeeeee',HALF+116,4.6,14,18,.5,12);for(const x of [-8,8])bx(W,'#888888',HALF+116+x,2.3,18,.4,4.6,.4);bx(W,'#ffd23c',HALF+116,5.4,14,8,1,.4,true);
/* crowds */
let crowd=null;
function makeCrowd(){crowd=[];for(let i=0;i<34;i++){const e=i<12,x=e?HALF+20+Math.random()*120:-154+(i%8)*44+17,z=e?pick([-68,-52,-8,8,52,68]):-150+Math.random()*300,g=person(pick(['#3d5a80','#81b29a','#e07a5f','#f2cc8f','#6d597a','#222831','#c9ada7']));g.position.set(x,0,z);const n={name:pick(['Jay','Kiki','Marcus','Lena','Dre','Sofia','Tone','Amir','Bri','Vic']),g,tx:x,tz:z,speed:1.4+Math.random(),crowd:1,um:{visible:false,rotation:{},position:{}},hasUm:false};crowd.push(n);G.people.push(n)}}
/* cars: detail, customization, luxury */
function detail(c){if(c.detailed)return;c.detailed=true;const g=c.g,bike=c.kind.name==='Motorcycle';if(bike)return;
 for(const x of [-.65,.65]){bx(g,'#fff6c8',x,.75,2.02,.36,.2,.08,true);bx(g,'#ff2a3c',x,.75,-2.02,.36,.18,.08,true);for(const z of [-1.35,1.35])bx(g,'#cfd5de',x*1.62,.42,z,.08,.34,.34);bx(g,'#111318',x*1.62,1.15,.75,.12,.16,.3)}
 bx(g,'#0d1420',0,.55,2.03,1,.24,.06);bx(g,'#d8dde6',0,.42,2.06,2,.12,.08);bx(g,'#d8dde6',0,.42,-2.06,2,.12,.08)}
const paint=(c,col)=>{c.g.traverse(o=>{if(o.isMesh&&o===c.g.children[0]){o.material=mat(col);o.userData.paint=o.material}})};
function addon(c,k){const g=c.g;if(k==='spoiler'){for(const x of [-.7,.7])bx(g,'#111318',x,1.15,-1.8,.1,.4,.15);bx(g,'#111318',0,1.38,-1.85,2,.08,.45)}if(k==='neon')bx(g,'#29f0ff',0,.16,0,2.2,.05,3.8,true);if(k==='rims')for(const x of [-1.06,1.06])for(const z of [-1.35,1.35])bx(g,'#e2b23a',x,.42,z,.08,.46,.46);if(k==='armor'){c.hp=200;bx(g,'#3a3f46',0,.55,2.12,2.2,.5,.15)}}
function custom(){const c=G.car,s=G.s,buy=(cost,fn)=>{if(s.cash<cost)return say('You need $'+cost+'.');s.cash-=cost;fn();say('Done. Looking clean.');save()};
 panel('Chop Shop · Customs','Make it yours.',[...[['Midnight black','#0b0c10'],['Candy red','#b3121f'],['Pearl white','#f1efe8'],['Royal purple','#5b22a8'],['Gold','#c9a227']].map(([n,col])=>[`Paint ${n} — $40`,()=>buy(40,()=>paint(c,col))]),['Spoiler — $80',()=>buy(80,()=>addon(c,'spoiler'))],['Gold rims — $120',()=>buy(120,()=>addon(c,'rims'))],['Neon underglow — $150',()=>buy(150,()=>addon(c,'neon'))],['Armor plating — $400',()=>buy(400,()=>addon(c,'armor'))]])}
const LUX=[['Velour S600',900,'#0b0c10',['rims']],['Falcone V12',2500,'#b3121f',['rims','spoiler','neon']],['Sovereign Armored',6000,'#f1efe8',['rims','armor']]];
function dealer(){const s=G.s;panel('Luxury lot','Delivered right here.',LUX.map(([n,cost,col,extra])=>[`${n} — $${cost}`,()=>{if(s.cash<cost)return say('You need $'+cost+'.');s.cash-=cost;const h=G.hero.position,c=spawnCar(2,col,h.x+4,h.z);c.parked=true;c.speed=0;c.mine=true;c.g.position.set(h.x+4,0,h.z);detail(c);extra.forEach(k=>addon(c,k));say(n+' is yours.',4);save()}]))}
const btn=document.createElement('button');btn.textContent='🎨 Customs';btn.style.cssText='position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:6';btn.hidden=true;document.body.append(btn);
btn.onclick=()=>G.car?custom():dealer();
/* per frame */
const last=new Map;let hitCool=0;
G.hooks.push((dt,t)=>{if(!G.playing)return;if(!crowd&&G.people)makeCrowd();const h=G.hero.position;hitCool-=dt;
 for(const c of cars){detail(c);const p=c.g.position,q=last.get(c);if(q&&!G.car&&c.g.visible&&!c.parked&&hitCool<=0&&Math.hypot(p.x-h.x,p.z-h.z)<2.1){const v=Math.hypot(p.x-q.x,p.z-q.z)/dt;if(v>5&&v<60){hitCool=2;G.s.hp=(G.s.hp??100)-Math.min(35,v*2.5);move(h,(h.x-p.x)*2,(h.z-p.z)*2);say('A car hit you!',1.5);if(G.s.hp<=0)G.hospital?.('Hit by a car.')}}last.set(c,{x:p.x,z:p.z})}
 const d=PLACES.chop.door,at=(G.car?G.car.g:G.hero).position,atChop=Math.hypot(d.x-at.x,d.z-at.z)<14;btn.hidden=!atChop;btn.textContent=G.car?'🎨 Customs':'🏎 Luxury lot';
 /* water */
 if(G.car&&G.car.g.position.z>HALF+11){const c=G.car;leave(true);c.hp=0;say('Your car went in the harbor! Swim for a ladder.',4)}
 const wet=!G.car&&h.z>HALF+9&&h.x<500;if(wet){const moving=Math.hypot(G.joy.x,G.joy.y)>.1;G.swim=moving?'moving':'still';h.y=-.95+Math.sin(t*3)*.08;G.hero.legs[0].rotation.x=Math.sin(t*6)*.5;G.hero.legs[1].rotation.x=-G.hero.legs[0].rotation.x;if(moving){G.hero.arms[0].rotation.x=t*7;G.hero.arms[1].rotation.x=t*7+3.14}}else{if(G.swim)h.y=0;G.swim=null}
 for(const o of [...(G.police?.squad||[]),...(G.people||[])])if(!o.down)o.g.position.y=o.g.position.z>HALF+9&&o.g.position.x<500?-.95:0;
 for(const n of crowd||[]){const p=n.g.position;n.g.visible=p.distanceTo(h)<110;if(!n.g.visible||n.down||n.angry||n.held)continue;const dx=n.tx-p.x,dz=n.tz-p.z,m=Math.hypot(dx,dz);if(m<1||(n.wait=(n.wait||0)+dt)>14){n.wait=0;if(Math.random()<.5){n.tx=p.x+(Math.random()*40-20);n.tz=p.z}else{n.tx=p.x;n.tz=p.z+(Math.random()*40-20)}}else{move(p,dx/m*n.speed*dt,dz/m*n.speed*dt);n.g.rotation.y=Math.atan2(dx,dz);walk(n.g,true,t)}}});
/* cocky people, real punches, weapons, and a gas station shop */
const TALK=['"You looking at something?"','"Watch where you walking."','"Say it with your chest."','"This MY block."','"Keep it moving, tough guy."'];
let talkT=6;
const gas={x:HALF+116,z:17};
G.hooks.push((dt,t)=>{if(!G.playing)return;const h=G.hero.position;talkT-=dt;
 for(const n of G.people||[]){if(n.down||n.held)continue;const d=n.g.position.distanceTo(h);
  if(n.angry){if(n.armed===undefined){n.armed=Math.random()<.3;if(n.armed)bx(n.g.arms[1],'#9aa2ad',0,-.95,.25,.08,.08,.65)}
   const c=n.cool||0,wind=c>.6?0:c>.2?1:2; /* guard up, pull back, swing */
   n.g.arms[0].rotation.x=wind===2?-.6:-1.3;n.g.arms[1].rotation.x=wind===0?-1.1:wind===1?.9:-1.9;n.g.rotation.x=wind===2?.18:0;
   if(n.armed&&d<2.2&&c>0&&c<.05){G.s.hp=(G.s.hp??100)-8;if(G.s.hp<=0)G.hospital?.('Lost that fight.')}}
  else{if(n.g.rotation.x===.18)n.g.rotation.x=0;if(talkT<=0&&d<3&&!G.car){talkT=14;say(`${n.name}: ${pick(TALK)}`,2.5);if(Math.random()<.12)n.angry=n.brave=true}}}
 if(!G.car&&Math.hypot(gas.x-h.x,gas.z-h.z)<5)G.action={label:'Gas station',run:()=>panel('Fuel & Go','Snacks and car care.',[['Snack and drink — $6',()=>{if(G.s.cash<6)return say('Short on cash.');G.s.cash-=6;G.s.hp=Math.min(100,(G.s.hp??100)+35);say('+35 health')}],['Repair nearest car — $40',()=>{const c=cars.find(c=>!c.dead&&c.g.position.distanceTo(h)<20);if(!c)return say('Park your car closer.');if(G.s.cash<40)return say('You need $40.');G.s.cash-=40;c.hp=Math.max(c.hp,100);say('Car fixed.')}]])}});
