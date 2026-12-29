// The East Side (projects + suburbs), swimming, street crowds, traffic that hits, better cars and chop customization.
import * as T from './vendor/three.module.js';
import {G,PLACES,solids,buildings,person,walk,move,say,save,panel} from './city3d.js?v=23';
import {cars,spawnCar,leave} from './city-cars.js?v=25';
const HALF=166,unit=new T.BoxGeometry(1,1,1),mats={},pick=a=>a[Math.random()*a.length|0];
const mat=(c,glow)=>mats[c+(glow||'')]||=new T.MeshStandardMaterial({color:c,roughness:.6,...(glow?{emissive:c,emissiveIntensity:.8}:{})});
const bx=(p,c,x,y,z,sx,sy,sz,glow)=>{const m=new T.Mesh(unit,mat(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const W=new T.Group();G.scene.add(W);
const xs=Array.from({length:18},(_,i)=>-330+i*44),zs=Array.from({length:8},(_,i)=>-154+i*44);
G.roadNetwork={xs,zs,bounds:{minX:-342,maxX:418,minZ:-174,maxZ:174},spacing:44};
const area=(x,z)=>G.chunkAt?.(x,z)||W;
const block=(c,x,z,sx,sz,h,kind)=>{const g=area(x,z),m=bx(g,c,x,h/2,z,sx,h,sz);if(sx>=10&&sz>=10&&h>=4){const id='east-building-'+buildings.length,door={x,z:z+sz/2+1.15};buildings.push({parts:[m],id,x,z,w:sx,d:sz,h,color:c,door,kind:kind||(h>12?'apartment':sx>=18?'store':'house')});solids.push({x,z,w:sx/2,d:sz/2})}else solids.push({x,z,w:sx/2,d:sz/2});return m};
/* East Side: same continuous road grid as old town, no overlapping ground surfaces. */

PLACES.courthouse={name:'MAVERICK JUSTICE CENTER',x:264,z:0,c:'#d3bb92',door:{x:264,z:12}};
G.neighborhoods=[{name:'Eastside Commons',x:220,z:-88},{name:'Vista Gardens',x:352,z:-88},{name:'Harbor View',x:352,z:88},{name:'Civic District',x:264,z:0},{name:'Maple Heights',x:-264,z:-88},{name:'Foundry Quarter',x:-264,z:44},{name:'Westwood',x:-176,z:88}];
for(let xi=4;xi<=9;xi++)for(let zi=-3;zi<=3;zi++){
 const x=xi*44,z=zi*44,g=area(x,z),main=x===264&&z===0,home=x===220&&z===-88,gasBlock=x===308&&z===44,park=(xi+zi+16)%6===0&&!main&&!home&&!gasBlock;
 bx(g,park?'#365c42':'#687178',x,.025,z,32,.05,32);
 if(main){const m=block('#cabba8',x,z,28,21,16,'courthouse');PLACES.courthouse.shellParts=[m];PLACES.courthouse.door={x,z:z+12};continue}
 if(home){const m=block('#855644',x,z,25,21,18,'apartment');const p=PLACES.home;G.retiredHomeFacade={x:p.x,z:p.z,shellParts:p.shellParts};p.signMesh?.removeFromParent();PLACES.home.x=x;PLACES.home.z=z;PLACES.home.door={x,z:z+12};PLACES.home.name='YOUR PROJECTS';PLACES.home.shellParts=[m];continue}
 if(gasBlock){block('#b59048',x,z-5,22,15,6,'store');bx(g,'#b3a08d',x,4.3,z+8,19,.45,7);for(const dx of [-6,6]){block('#c23b3b',x+dx,z+8,1.3,1.3,2);bx(g,'#78828a',x+dx,2.2,z+5,.4,4.2,.4)}continue}
 if(park){for(const xx of [-9,9])for(const zz of [-7,7]){const tree=bx(g,'#365942',x+xx,2,z+zz,1,4,1);tree.userData.cityProp='city/tree';tree.userData.propSize=[3,5,3];}bx(g,'#5c6169',x,.09,z,16,.06,3);continue}
 const apt=zi<0||xi<6;
 for(const [dx,dz] of [[-7.6,-7.6],[7.6,-7.6],[-7.6,7.6],[7.6,7.6]])block(apt?'#946c53':'#b5b9ac',x+dx,z+dz,12,12,apt?13+(xi%3)*4:5+((zi+4)%2)*2,apt?'apartment':'house');
}
/* New western neighborhoods: append after the existing east registry to keep all existing building IDs and interior saves stable. */
const shopNames=['Maple Bakery','Westwood Hardware','Corner Pharmacy','Foundry Market','Union Tailor','Juniper Cafe','Westwood Books','Cedar Deli','Maple Florist','Foundry Auto Parts','Maple Grocer','Union Coffee'];
let shopIndex=0;
for(let xi=-7;xi<=-4;xi++)for(let zi=-3;zi<=3;zi++){
 const x=xi*44,z=zi*44,g=area(x,z),green=(xi+zi+18)%7===0,commercial=zi>=0&&((xi+zi)%2===0);
 bx(g,green?'#486c45':'#73787b',x,.035,z,32,.06,32);
 if(green){
  for(const [dx,dz] of [[-11,-11],[-11,11],[11,-11],[11,11]]){const tree=bx(g,'#345e43',x+dx,2,z+dz,1,4,1);tree.userData.cityProp='city/tree';tree.userData.propSize=[4,6,4]}
  const bench=bx(g,'#6e6357',x,.5,z+6,2,.9,.8);bench.userData.cityProp='city/bench';bench.userData.propSize=[2.1,1,.8];continue;
 }
 for(const [j,[dx,dz]] of [[-8,-8],[8,-8],[-8,8],[8,8]].entries()){
  const kind=commercial?(j%2===0?'store':'apartment'):zi<0?'house':j===0?'store':'house',h=kind==='apartment'?13+(xi%3+3)%3*4:kind==='store'?6:5+(j%2)*2;
  block(kind==='store'?'#b6ada0':kind==='apartment'?'#8b776b':'#aeb4a3',x+dx,z+dz,12.6,12.6,h,kind);
  const b=buildings.at(-1);b.name=kind==='store'?shopNames[(shopIndex++)%shopNames.length]:kind==='apartment'?'Westhaven Apartments':'Residence';
  b.district=zi<0?'Maple Heights':xi<=-6?'Foundry Quarter':'Westwood';
 }
}
// Businesses use vacant existing registered lots. Keeping their IDs preserves saves, avoids
// duplicate collision volumes and prevents facade meshes spilling into a roadway.
const specialStores=[
 ['jewels','ICE BOX JEWELERS',190,-124,'city-kit/low-building-3'],
 ['bank','FIRST CITY BANK',222,-124,'city-kit/low-building-6'],
 ['club','CLUB PULSE',258,-124,'city-kit/low-building-7'],
 ['lounge','VELVET LOUNGE',292,-124,'city-kit/low-building-9'],
 ['pet','PET SHOP',296,46,'city-kit/small-building-3']
];
const reserved=new Set(Object.values(PLACES).flatMap(p=>p.shellParts||[]));
G.specialStorefronts={};
for(const [id,name,x,z,asset] of specialStores){
 const b=buildings.filter(b=>b.x>166&&!b.specialId&&!b.parts.some(p=>reserved.has(p))&&b.kind!=='courthouse').sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
 if(!b)continue;
 b.specialId=id;b.kind='store';b.name=name;b.asset=asset;G.specialStorefronts[id]=b;
}
// Address records are stable, data-only and available to GPS/phone/map consumers.
const streets=['Maple Avenue','Union Street','Foundry Drive','Cedar Avenue','Harbor Road','Elm Street','Civic Way','Broadway','East Avenue','Vista Drive','Juniper Road','Park Place','Linden Street','West Avenue','Lake Drive','Grove Avenue','Market Road','Crown Street'];
for(const b of buildings){const i=Math.max(0,Math.min(streets.length-1,Math.round((b.x+330)/44)));b.street??=streets[i];b.houseNumber??=Math.round((b.z+180)*4)+Math.round((b.x+342)%44);b.address??=b.houseNumber+' '+b.street;b.district??=b.x>166?'Eastside':b.x<22?'Old Town':'Downtown';b.name??=b.kind==='store'?'Local business':b.kind==='apartment'?'Apartments':'Residence'}
G.addressBook=buildings.map(b=>({id:b.id,name:b.name,address:b.address,district:b.district,kind:b.kind,x:b.door.x,z:b.door.z}));
const gas={x:308,z:58};
/* Harbor rails, with gaps at existing ladders. */
for(let x=-HALF;x<=HALF;x+=4){if(Math.abs(x%40)<5)continue;const g=area(x,HALF+8),m=bx(g,'#89929e',x,.6,HALF+8,3.9,1.2,.15);m.userData.cityProp='city/fence';m.userData.propSize=[4,1.2,.3]}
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
const last=new WeakMap;let hitCool=0;
G.hooks.push((dt,t)=>{if(!G.playing)return;const h=G.hero.position;hitCool-=dt;
 for(const c of cars){if(!c.g.parent||c.dead){last.delete(c);continue}detail(c);const p=c.g.position,q=last.get(c);if(q&&!G.car&&!G.ride&&c.g.visible&&!c.parked&&hitCool<=0&&Math.hypot(p.x-h.x,p.z-h.z)<2.1){const v=Math.hypot(p.x-q.x,p.z-q.z)/dt;if(v>5&&v<60&&(c.roll||0)>5){hitCool=2;G.traffic?.incident('pedestrian-collision',c,null,{speed:v,victimId:'player'});G.s.hp=(G.s.hp??100)-Math.min(35,v*2.5);move(h,(h.x-p.x)*2,(h.z-p.z)*2);say('A car hit you!',1.5);if(G.s.hp<=0)G.hospital?.('Hit by a car.')}}last.set(c,{x:p.x,z:p.z})}
 const d=PLACES.chop.door,at=(G.car?.g||G.ride?.g||G.hero).position,atChop=Math.hypot(d.x-at.x,d.z-at.z)<14;btn.hidden=!atChop;btn.textContent=G.car?'🎨 Customs':'🏎 Luxury lot';
 /* water */
 if(G.car&&G.car.g.position.z>HALF+11){const c=G.car;leave(true);c.damageSource='player';c.damageActorId='player';c.hp=0;say('Your car went in the harbor! Swim for a ladder.',4)}
 const wet=!G.car&&h.z>HALF+9&&h.x<500;if(wet){const moving=Math.hypot(G.joy.x,G.joy.y)>.1;G.swim=moving?'moving':'still';}else{if(G.swim)h.y=0;G.swim=null}
 for(const o of [...(G.police?.squad||[]),...(G.people||[])])if(!o.down)o.g.position.y=o.g.position.z>HALF+9&&o.g.position.x<500?-.95:0;
});
/* cocky people, real punches, weapons, and a gas station shop */
const TALK=['"You looking at something?"','"Watch where you walking."','"Say it with your chest."','"This MY block."','"Keep it moving, tough guy."'];
let talkT=6;
G.hooks.push((dt,t)=>{if(!G.playing)return;const h=G.hero.position;talkT-=dt;
 for(const n of G.people||[]){if(n.down||n.held||n.activityOverride||n.g.parent!==G.scene||n.g.visible===false||n.cop)continue;const d=n.g.position.distanceTo(h);
  if(n.angry){if(n.armed===undefined){n.armed=Math.random()<.3;if(n.armed)bx(n.g.arms[1],'#9aa2ad',0,-.95,.25,.08,.08,.65)}
   const c=n.cool||0,wind=c>.6?0:c>.2?1:2; /* guard up, pull back, swing */
   n.g.arms[0].rotation.x=wind===2?-.6:-1.3;n.g.arms[1].rotation.x=wind===0?-1.1:wind===1?.9:-1.9;n.g.rotation.x=wind===2?.18:0;
   if(n.armed&&d<2.2&&c>0&&c<.05&&G.los(n.g.position,h)){G.s.hp=(G.s.hp??100)-8;if(G.s.hp<=0)G.hospital?.('Lost that fight.')}}
  else{if(n.g.rotation.x===.18)n.g.rotation.x=0;if(talkT<=0&&d<3&&!G.car){talkT=14;say(`${n.name}: ${pick(TALK)}`,2.5);}}}
 if(!G.car&&!G.ride&&Math.hypot(gas.x-h.x,gas.z-h.z)<5)G.action={label:'Gas station',run:()=>panel('Fuel & Go','Snacks and car care.',[['Snack and drink — $6',()=>{if(G.s.cash<6)return say('Short on cash.');G.s.cash-=6;G.s.hp=Math.min(100,(G.s.hp??100)+35);say('+35 health')}],['Repair nearest car — $40',()=>{const c=cars.find(c=>!c.dead&&c.g.position.distanceTo(h)<20);if(!c)return say('Park your car closer.');if(G.s.cash<40)return say('You need $40.');G.s.cash-=40;c.hp=Math.max(c.hp,100);say('Car fixed.')}]])}});
