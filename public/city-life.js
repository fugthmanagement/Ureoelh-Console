// Residents with daily routines, traffic, sun/rain weather and day/night.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,panel} from './city3d.js?v=18';
import {line,exchange} from './city-dialogue.js?v=1';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],ball=new T.SphereGeometry(1,10,8);
const names=['Maya','DeAndre','Tasha','Jules','Rico','Nia','Malik','Cam','Zoe','Andre','Lex','Imani','Dre','Sasha','Jay','Kiki','Tone','Bree','Marcus','Lala','Quan','Vee','Sky','Deja'];
const lines=['Welcome home. City changed since you left.','Court got day work if you need cash.','Get you a real phone, I can text you.','Weather turning later, grab an umbrella.','Keep your head down, heat been high.'];
const mesh=(p,geo,c,x,y,z,sx,sy,sz,basic)=>{const m=new T.Mesh(geo,new (basic?T.MeshBasicMaterial:T.MeshStandardMaterial)({color:c}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const unit=new T.BoxGeometry(1,1,1);
// sidewalk lines run along both edges of every block, so routes never cross a building
const lanes=[];for(let b=-3;b<=3;b++){lanes.push(b*44-15,b*44+15)}
export const npcs=names.map((name,i)=>{const g=person(pick(['#ffad72','#76d9ff','#d58bff','#f5d46a','#74d6a0','#ff7d9d','#e8e8f0']));g.position.set(pick(lanes),0,rnd(-140,140));
 const um=new T.Group();mesh(um,unit,'#999',.3,2.3,0,.05,.9,.05);mesh(um,new T.ConeGeometry(1,1,10),pick(['#e2495a','#4fc8ff','#ffe14d','#c49bff','#222']),.3,2.95,0,1,.45,1);um.visible=false;g.add(um);
 return {id:'city-resident-'+i,name,g,um,hasUm:i%3!==0,persona:i%7===0?'geek':i%5===0?'employee':'resident',speed:rnd(2,3.6),tx:g.position.x,tz:g.position.z,axis:i%2,wait:0,met:false,dialogueHistory:{}}});
function newGoal(n){const p=n.g.position,onX=lanes.some(l=>Math.abs(p.x-l)<.6),onZ=lanes.some(l=>Math.abs(p.z-l)<.6);n.axis=onX&&onZ?(Math.random()<.5?0:1):onX?1:0;n.tx=p.x;n.tz=p.z;if(n.axis)n.tz=pick(lanes);else n.tx=pick(lanes)}
const N=900,pos=new Float32Array(N*6);for(let i=0;i<N;i++){const x=rnd(-30,30),y=rnd(0,30),z=rnd(-30,30);pos.set([x,y,z,x-.15,y-1.1,z],i*6)}
const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:'#a9ccff',transparent:true,opacity:.55}));rain.frustumCulled=false;rain.visible=false;G.scene.add(rain);
const disc=new T.Mesh(ball,new T.MeshBasicMaterial({color:'#ffd36b',fog:false}));disc.scale.setScalar(8);G.scene.add(disc);
const heroUm=new T.Group();mesh(heroUm,unit,'#999',.3,2.3,0,.05,.9,.05);mesh(heroUm,new T.ConeGeometry(1,1,10),'#45e6ff',.3,2.95,0,1,.45,1);G.hero.add(heroUm);
const sky=new T.Color(),DAY='#7fb6ef',DUSK='#d9688a',NIGHT='#10142e';
// 0-5 min dry, 5-8 rain, then dry, repeating every 12 minutes
export const weather=c=>{const m=c%720;return m>=300&&m<480?'rain':'clear'};
export const hour=c=>(16+c/40)%24;
let was='clear';
function shelter(g,um,has,wet,sunny){um.visible=has&&wet;if(wet&&has){g.arms[1].rotation.x=-2.3}else if(wet){g.arms[0].rotation.x=g.arms[1].rotation.x=-2.7}else if(sunny&&!has){g.arms[1].rotation.x=-2.4;g.arms[1].rotation.z=-.5;return}g.arms[1].rotation.z=0}
G.hooks.push((dt,t)=>{const w=weather(G.s.clock),h=hour(G.s.clock),wet=w==='rain',day=h>7&&h<19,sunny=!wet&&h>9&&h<18.5,hero=(G.car?.g||G.ride?.g||G.hero).position;
 if(w!==was){say(wet?'It is starting to rain.':'The rain is letting up.');was=w}
 sky.set(h>=7&&h<17.5?DAY:h>=17.5&&h<20?DUSK:h>=5&&h<7?DUSK:NIGHT);if(wet)sky.lerp(new T.Color('#2b3448'),.7);G.scene.background.lerp(sky,dt*.6);G.scene.fog.color.copy(G.scene.background);G.scene.fog.far=wet?140:230;
 G.hemi.intensity+=((day?1.9:1)-G.hemi.intensity)*dt;G.sun.intensity+=((day&&!wet?2:.5)-G.sun.intensity)*dt;for(const m of G.towers)m.material.emissiveIntensity=day?.25:.95;
 disc.visible=sunny||(!wet&&h>=18.5&&h<19.5);const a=(h-6)/13*Math.PI;disc.position.set(hero.x-Math.cos(a)*160,Math.sin(a)*90+4,hero.z-200);
 rain.visible=wet&&hero.x<500;if(rain.visible){rain.position.set(hero.x,0,hero.z);const near=(G.roofs||[]).filter(r=>Math.abs(r.x-hero.x)<45&&Math.abs(r.z-hero.z)<45),um=heroUm.visible;
  for(let i=1;i<pos.length;i+=6){pos[i]-=30*dt;pos[i+3]-=30*dt;const x=hero.x+pos[i-1],z=hero.z+pos[i+1];let floor=0;for(const r of near)if(Math.abs(x-r.x)<11.5&&Math.abs(z-r.z)<8.5){floor=7;break}if(G.car&&Math.abs(x-hero.x)<2.4&&Math.abs(z-hero.z)<2.4)floor=Math.max(floor,2.3);if(um&&Math.hypot(x-hero.x,z-hero.z)<1.3)floor=Math.max(floor,2.8);
   if(Math.min(pos[i],pos[i+3])<floor){const len=Math.abs(pos[i]-pos[i+3]);pos[i]=30+Math.random()*4;pos[i+3]=pos[i]+len}}geo.attributes.position.needsUpdate=true}
 if(G.s.umColor&&heroUm.userData.c!==G.s.umColor){heroUm.userData.c=G.s.umColor;heroUm.traverse(o=>{if(o.isMesh){o.userData.own||=(o.material=o.material.clone());if(o.geometry.type!=='CylinderGeometry'&&(o.geometry.type==='ConeGeometry'||o.scale.x>.5))o.material.color.set(G.s.umColor)}})}
 /* umbrella is an item from the weapon wheel: never automatic, never in a car or on a bike */
 {const o=G.s.owned||=['Fists'];if(G.s.umbrella&&!o.includes('Umbrella'))o.push('Umbrella');if(G.s.weapon==='Umbrella'&&!(G.s.umbrella||o.includes('Umbrella')))G.s.weapon='Fists';heroUm.visible=G.s.weapon==='Umbrella'&&(G.s.umbrella||o.includes('Umbrella'))&&!G.car&&!G.ride;if(heroUm.visible)G.hero.arms[1].rotation.x=-2.3}
 let near=null,best=3;
 for(const n of npcs){if(n.down||n.angry||n.squat||n.crew)continue;const p=n.g.position,dx=n.tx-p.x,dz=n.tz-p.z,d=Math.hypot(dx,dz);let moving=false;
  if(n.calling){walk(n.g,false,t);n.g.arms[1].rotation.x=-1.65;continue}if(n.wait>0)n.wait-=dt;else if(d<.5){if(!G.plan?.(n)){newGoal(n);n.wait=Math.random()<.4?rnd(1,4):0}}else{const s=n.speed*(wet&&!n.hasUm?1.9:1)*dt;p.x+=dx/d*s;p.z+=dz/d*s;n.g.rotation.y=Math.atan2(dx,dz);moving=true}
  walk(n.g,moving,t+n.speed);shelter(n.g,n.um,n.hasUm,wet,sunny&&(t+n.speed*7)%11<4);const q=Math.hypot(p.x-hero.x,p.z-hero.z);if(q<best){best=q;near=n}}
 if(near&&G.talk&&!G.car&&!G.ride){near.g.rotation.y=Math.atan2(hero.x-near.g.position.x,hero.z-near.g.position.z);near.wait=.5;G.action={label:'Talk',run:()=>G.talk(near)}}});
G.talk=n=>{const ambient=line('ambient',n)||pick(lines);panel(n.name,ambient,[['Chat',()=>{if(!n.met){n.met=true;G.s.rep++}say(n.name+': '+(line('followup',n)||'Stay up out here.'))}],['Ask about S.A.E.',()=>say(exchange('sae.explain',{id:'player',name:'Mael',persona:'resident'},n),7)],['Get their number',()=>{if(!G.s.phone)return say('Your old phone is full. Buy a smartphone first.');if(G.s.contacts.includes(n.name))return say('You already have '+n.name+'.');G.s.contacts.push(n.name);say(n.name+' saved in your phone.')}],['Ask for the S.A.E. technician',()=>say(exchange('sae.explain',{id:'player',name:'Mael',persona:'resident'},{id:'sae-clerk',name:'S.A.E. technician',persona:'geek',job:'electronics technician'}),7)]])};
let saeConversation=18;G.hooks.push(dt=>{if((saeConversation-=dt)>0)return;saeConversation=18+Math.random()*12;const n=npcs.find(p=>Math.hypot(p.g.position.x-PLACES.phone.x,p.g.position.z-PLACES.phone.z)<24);if(n&&Math.random()<.55)exchange('sae.explain',n,{id:'sae-clerk',name:'S.A.E. technician',persona:'geek',job:'electronics technician'})});
if(window.__city)window.__city.npcs=npcs;
G.people=npcs;

let socialClock=5;
G.hooks.push((dt,t)=>{if(!G.playing||(socialClock-=dt)>0)return;socialClock=9+Math.random()*10;
 const residents=npcs.filter(n=>!n.down&&!n.angry&&!n.calling&&n.wait<=0);
 let pair;
 for(const a of residents){const b=residents.find(b=>b!==a&&a.g.position.distanceTo(b.g.position)<3);if(b){pair=[a,b];break}}
 if(!pair)return;
 const [a,b]=pair;
 a.wait=b.wait=3;a.g.rotation.y=Math.atan2(b.g.position.x-a.g.position.x,b.g.position.z-a.g.position.z);b.g.rotation.y=a.g.rotation.y+Math.PI;
 a.ambientInteractions=(a.ambientInteractions||0)+1;b.ambientInteractions=(b.ambientInteractions||0)+1;
 G.events?.emit('resident-interaction',{actors:[a.id,b.id],kind:Math.random()<.35?'exchange':'conversation'});
});
