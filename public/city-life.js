// Residents with daily routines, traffic, sun/rain weather and day/night.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,panel} from './city3d.js?v=3';
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],ball=new T.SphereGeometry(1,10,8);
const names=['Maya','DeAndre','Tasha','Jules','Rico','Nia','Malik','Cam','Zoe','Andre','Lex','Imani','Dre','Sasha','Jay','Kiki','Tone','Bree','Marcus','Lala','Quan','Vee','Sky','Deja'];
const lines=['Welcome home. City changed since you left.','Court got day work if you need cash.','Get you a real phone, I can text you.','Weather turning later, grab an umbrella.','Keep your head down, heat been high.'];
const mesh=(p,geo,c,x,y,z,sx,sy,sz,basic)=>{const m=new T.Mesh(geo,new (basic?T.MeshBasicMaterial:T.MeshStandardMaterial)({color:c}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
const unit=new T.BoxGeometry(1,1,1);
// sidewalk lines run along both edges of every block, so routes never cross a building
const lanes=[];for(let b=-3;b<=3;b++){lanes.push(b*44-15,b*44+15)}
export const npcs=names.map((name,i)=>{const g=person(pick(['#ffad72','#76d9ff','#d58bff','#f5d46a','#74d6a0','#ff7d9d','#e8e8f0']));g.position.set(pick(lanes),0,rnd(-140,140));
 const um=new T.Group();mesh(um,unit,'#999',.3,2.3,0,.05,.9,.05);mesh(um,new T.ConeGeometry(1,1,10),pick(['#e2495a','#4fc8ff','#ffe14d','#c49bff','#222']),.3,2.95,0,1,.45,1);um.visible=false;g.add(um);
 return {name,g,um,hasUm:i%3!==0,speed:rnd(2,3.6),tx:g.position.x,tz:g.position.z,axis:i%2,wait:0,met:false}});
function newGoal(n){const p=n.g.position,onX=lanes.some(l=>Math.abs(p.x-l)<.6),onZ=lanes.some(l=>Math.abs(p.z-l)<.6);n.axis=onX&&onZ?(Math.random()<.5?0:1):onX?1:0;n.tx=p.x;n.tz=p.z;if(n.axis)n.tz=pick(lanes);else n.tx=pick(lanes)}
const cars=Array.from({length:14},(_,i)=>{const g=new T.Group(),c=pick(['#c4323f','#2f6fd0','#e0b030','#1f9b8b','#7a3fa0','#d8d8e0']);mesh(g,unit,c,0,.8,0,2,.8,4.2);mesh(g,unit,'#10141f',0,1.45,-.2,1.8,.6,2.1);for(const s of [-.65,.65]){mesh(g,unit,'#fff6c0',s,.85,2.12,.45,.25,.05,true);mesh(g,unit,'#ff2a3c',s,.85,-2.12,.45,.25,.05,true)}G.scene.add(g);
 const vertical=i%2===0,road=(i%7-4)*44+22,dir=i%4<2?1:-1;return {g,vertical,road:road+dir*3,dir,p:rnd(-105,105),speed:rnd(10,17)}});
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
G.hooks.push((dt,t)=>{const w=weather(G.s.clock),h=hour(G.s.clock),wet=w==='rain',day=h>7&&h<19,sunny=!wet&&h>9&&h<18.5,hero=G.hero.position;
 if(w!==was){say(wet?'It is starting to rain.':'The rain is letting up.');was=w}
 sky.set(h>=7&&h<17.5?DAY:h>=17.5&&h<20?DUSK:h>=5&&h<7?DUSK:NIGHT);if(wet)sky.lerp(new T.Color('#2b3448'),.7);G.scene.background.lerp(sky,dt*.6);G.scene.fog.color.copy(G.scene.background);G.scene.fog.far=wet?140:230;
 G.hemi.intensity+=((day?1.9:1)-G.hemi.intensity)*dt;G.sun.intensity+=((day&&!wet?2:.5)-G.sun.intensity)*dt;for(const m of G.towers)m.material.emissiveIntensity=day?.25:.95;
 disc.visible=sunny||(!wet&&h>=18.5&&h<19.5);const a=(h-6)/13*Math.PI;disc.position.set(hero.x-Math.cos(a)*160,Math.sin(a)*90+4,hero.z-200);
 rain.visible=wet;if(wet){rain.position.set(hero.x,0,hero.z);for(let i=1;i<pos.length;i+=6){pos[i]-=30*dt;pos[i+3]-=30*dt;if(pos[i]<0){pos[i]+=30;pos[i+3]+=30}}geo.attributes.position.needsUpdate=true}
 shelter(G.hero,heroUm,G.s.umbrella,wet,sunny&&Math.hypot(0,0)===0&&(t%9<3));
 let near=null,best=3;
 for(const n of npcs){const p=n.g.position,dx=n.tx-p.x,dz=n.tz-p.z,d=Math.hypot(dx,dz);let moving=false;
  if(n.wait>0)n.wait-=dt;else if(d<.5){newGoal(n);n.wait=Math.random()<.4?rnd(1,4):0}else{const s=n.speed*(wet&&!n.hasUm?1.9:1)*dt;p.x+=dx/d*s;p.z+=dz/d*s;n.g.rotation.y=Math.atan2(dx,dz);moving=true}
  walk(n.g,moving,t+n.speed);shelter(n.g,n.um,n.hasUm,wet,sunny&&(t+n.speed*7)%11<4);const q=Math.hypot(p.x-hero.x,p.z-hero.z);if(q<best){best=q;near=n}}
 for(const c of cars){const x=c.vertical?c.road:c.p,z=c.vertical?c.p:c.road,ahead=c.vertical?(hero.z-z)*c.dir:(hero.x-x)*c.dir,side=c.vertical?Math.abs(hero.x-x):Math.abs(hero.z-z);if(!(side<2&&ahead>0&&ahead<8))c.p+=c.speed*c.dir*dt*(wet?.7:1);if(c.p*c.dir>160)c.p=-160*c.dir;
  c.g.position.set(c.vertical?c.road:c.p,0,c.vertical?c.p:c.road);c.g.rotation.y=c.vertical?(c.dir>0?0:Math.PI):c.dir*Math.PI/2}
 if(near&&G.talk){near.g.rotation.y=Math.atan2(hero.x-near.g.position.x,hero.z-near.g.position.z);near.wait=.5;G.action={label:'Talk',run:()=>G.talk(near)}}});
G.talk=n=>panel(n.name,pick(lines),[['Chat',()=>{if(!n.met){n.met=true;G.s.rep++}say(n.name+': Stay up out here.')}],['Get their number',()=>{if(!G.s.phone)return say('Your old phone is full. Buy a smartphone first.');if(G.s.contacts.includes(n.name))return say('You already have '+n.name+'.');G.s.contacts.push(n.name);say(n.name+' saved in your phone.')}]]);
if(window.__city)window.__city.npcs=npcs;
