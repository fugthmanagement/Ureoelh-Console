import * as T from './vendor/three.module.js';
import {startScreen} from './game-start.js?v=1';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.random()*a.length|0];
const KEY='ureoelh-citybreakout3d',renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.5,500);scene.background=new T.Color('#141a3a');scene.fog=new T.Fog('#141a3a',60,240);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
const hemi=new T.HemisphereLight('#9fb4ff','#2a1f33',1.2),sun=new T.DirectionalLight('#ffd2a0',1.4);sun.position.set(60,80,20);scene.add(hemi,sun);
const unit=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,10,8),M=new Map();
const mat=(c,glow)=>{const k=c+(glow||'');if(!M.has(k))M.set(k,glow?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.8}));return M.get(k)};
const box=(p,c,x,y,z,sx,sy,sz,glow)=>{const m=new T.Mesh(unit,mat(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
function sign(text,color,x,y,z,w,ry=0){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#0b0d18';g.fillRect(0,0,512,96);g.font='800 54px system-ui';g.textAlign='center';g.textBaseline='middle';g.shadowColor=color;g.shadowBlur=18;g.strokeStyle=color;g.lineWidth=5;g.strokeRect(6,6,500,84);g.fillStyle=color;g.fillText(text,256,50);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,w*.19),new T.MeshBasicMaterial({map:t,fog:false}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m}
/* ---------- the city: 5x5 blocks of 30 units with 14 unit streets ---------- */
const STEP=44,HALF=110,solids=[];
const ground=box(scene,'#1b1e2a',0,-.5,0,260,1,260);
const windows=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,64,128);for(let y=6;y<120;y+=14)for(let x=6;x<60;x+=14)if(Math.random()<.55){g.fillStyle=pick(['#ffd98a','#8fe4ff','#ff8ad8','#fff1c0']);g.fillRect(x,y,7,8)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
const towers=[];function building(x,z,w,d,h){const m=new T.Mesh(unit,new T.MeshStandardMaterial({color:pick(['#2b3150','#3a2b4a','#22394a','#40303a','#303040']),emissive:'#ffffff',emissiveMap:windows,emissiveIntensity:.7,roughness:.7}));m.position.set(x,h/2,z);m.scale.set(w,h,d);scene.add(m);towers.push(m);box(scene,'#12141f',x,h+.3,z,w+.6,.6,d+.6);
 box(scene,pick(['#45e6ff','#ff5fd2','#ffe14d','#7dff9b']),x,3.6,z,w+.2,.14,d+.2,1);solids.push({x,z,w:w/2,d:d/2})}
export const PLACES={prison:{x:-88,z:88,name:'COUNTY LOCKUP',c:'#ff6b6b'},phone:{x:-44,z:44,name:'SIGNAL PHONES',c:'#45e6ff'},clothes:{x:0,z:44,name:'THREADS',c:'#ff5fd2'},store:{x:44,z:0,name:'CORNER STORE',c:'#7dff9b'},dice:{x:-44,z:0,name:'DICE ALLEY',c:'#ffe14d'},cards:{x:0,z:-44,name:'CARD ROOM',c:'#c49bff'},court:{x:44,z:44,name:'COMMUNITY COURT',c:'#ff9a4d'},home:{x:88,z:-88,name:'YOUR APARTMENT',c:'#ffffff'}};
const blockKind={};for(const [k,p] of Object.entries(PLACES))blockKind[p.x+','+p.z]=k;
for(let bx=-2;bx<=2;bx++)for(let bz=-2;bz<=2;bz++){const x=bx*STEP,z=bz*STEP,kind=blockKind[x+','+z];box(scene,'#4a4d5c',x,.08,z,32,.16,32);
 if(kind){const p=PLACES[kind];if(kind==='court'){box(scene,'#a4532f',x,.2,z,22,.1,18);for(const s of [-9,9]){box(scene,'#ccc',x+s,2,z,.3,4,.3);box(scene,'#fff',x+s,4,z,.2,1.4,2.2)}p.door={x,z:z+12}}
  else{building(x,z-4,22,16,kind==='prison'?9:kind==='home'?22:8);p.door={x,z:z+7}}
  sign(p.name,p.c,x,kind==='court'?5.6:5.2,kind==='court'?z-9:z+4.2,14)}
 else for(const [dx,dz] of [[-7.5,-7.5],[7.5,-7.5],[-7.5,7.5],[7.5,7.5]]){const h=rnd(9,30);building(x+dx,z+dz,12,12,h);if(Math.random()<.4)sign(pick(['NOODLES','24/7','PAWN','HOTEL','BARBER','PIZZA','ARCADE','WASH','TACOS','RECORDS']),pick(['#45e6ff','#ff5fd2','#ffe14d','#7dff9b','#ff6b6b']),x+dx,rnd(5,8),z+dz+6.15,8)}}
for(let i=-3;i<=2;i++){const c=i*STEP+22;for(let t=-104;t<=104;t+=7){box(scene,'#e8d36a',c,.02,t,.25,.02,3,1);box(scene,'#e8d36a',t,.02,c,3,.02,.25,1)}}
for(let bx=-2;bx<=2;bx++)for(let bz=-2;bz<=2;bz++){const x=bx*STEP+15,z=bz*STEP+15;box(scene,'#20222c',x,2.5,z,.25,5,.25);box(scene,'#ffe9b0',x,5.1,z,.9,.3,.9,1)}
const beacon=new T.Mesh(new T.CylinderGeometry(1.6,1.6,40,12,1,true),new T.MeshBasicMaterial({color:'#45e6ff',transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}));scene.add(beacon);
/* ---------- people ---------- */
export function person(shirt){const g=new T.Group(),skin=pick(['#8d5a3b','#c68a5e','#e0ac7e','#6b4128']);box(g,shirt,0,1.25,0,.7,.85,.4);box(g,skin,0,1.9,0,.38,.4,.38);box(g,'#14100e',0,2.16,0,.42,.16,.42);
 const limb=(x,y,c,l,w)=>{const j=new T.Group();j.position.set(x,y,0);box(j,c,0,-l/2,0,w,l,w);g.add(j);return j};g.legs=[limb(-.2,.85,'#1d2233',.85,.26),limb(.2,.85,'#1d2233',.85,.26)];g.arms=[limb(-.48,1.62,shirt,.75,.2),limb(.48,1.62,shirt,.75,.2)];scene.add(g);return g}
export function walk(g,moving,t){const s=moving?Math.sin(t*9)*.7:0;g.legs[0].rotation.x=s;g.legs[1].rotation.x=-s;g.arms[0].rotation.x=-s;g.arms[1].rotation.x=s}
const hero=person('#d96b2b');
export function blocked(x,z,r=.5){return Math.abs(x)>108||Math.abs(z)>108||solids.some(s=>Math.abs(x-s.x)<s.w+r&&Math.abs(z-s.z)<s.d+r)}
export function move(o,dx,dz){if(!blocked(o.x+dx,o.z))o.x+=dx;if(!blocked(o.x,o.z+dz))o.z+=dz}
/* ---------- state, controls ---------- */
const fresh=()=>({cash:12,phone:false,fit:'Release fit',umbrella:false,contacts:[],rep:0,heat:0,jobs:0,licks:0,chapter:1,clock:0,x:-88,z:97,savedAt:0});
export const G={s:fresh(),hero,scene,camera,hemi,sun,towers,playing:false,hooks:[],action:null,objective:{text:'Get to your apartment',at:'home'}};
export function save(){G.s.x=hero.position.x;G.s.z=hero.position.z;G.s.savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(G.s))}catch{}}
let sayT=0;export function say(t,s=4){$('say').textContent=t;$('say').hidden=false;sayT=s}
export function panel(title,text,choices){const p=$('panel');p.replaceChildren();p.hidden=false;const h=document.createElement('h3');h.textContent=title;p.append(h);if(text){const d=document.createElement('p');d.textContent=text;p.append(d)}for(const [label,fn] of [...choices,['Close',()=>{}]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{p.hidden=true;fn();save()};p.append(b)}}
let yaw=0,run=false;const joy={x:0,y:0},keys={};let stickId=null,look=null;
const stick=$('stick'),knob=stick.firstElementChild,drag=e=>{const r=stick.getBoundingClientRect();let x=(e.clientX-r.left-60)/50,y=(e.clientY-r.top-60)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;knob.style.transform=`translate(${x*40}px,${y*40}px)`};
stick.onpointerdown=e=>{stickId=e.pointerId;drag(e);stick.setPointerCapture(e.pointerId)};stick.onpointermove=e=>{if(e.pointerId===stickId)drag(e)};stick.onpointerup=stick.onpointercancel=()=>{stickId=null;joy.x=joy.y=0;knob.style.transform=''};
renderer.domElement.onpointerdown=e=>look={id:e.pointerId,x:e.clientX};addEventListener('pointermove',e=>{if(look&&e.pointerId===look.id){yaw-=(e.clientX-look.x)*.008;look.x=e.clientX}});addEventListener('pointerup',e=>{if(look&&e.pointerId===look.id)look=null});
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(e.key==='e')$('act').click()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
$('run').onclick=()=>{run=!run;$('run').textContent=run?'Running':'Run'};
$('act').onclick=()=>{if(G.playing&&$('panel').hidden){if(G.action)G.action.run();else say('Walk up to a lit door and tap Action.')}};
const screen=startScreen({id:'citybreakout',key:KEY,kicker:'UREOELH ORIGINAL · OPEN CITY',title:'CITY BREAKOUT',blurb:'Fresh out. Twelve dollars, an old phone, and a whole neon city between you and your apartment.',onNew:()=>begin(fresh()),onContinue:d=>begin({...fresh(),...d})});
$('menuBtn').onclick=()=>{save();screen.sync();G.playing=false;screen.show()};
function begin(s){G.s=s;hero.position.set(s.x,0,s.z);G.playing=true;say(s.chapter>1?'Welcome back.':'You are free. Follow the blue light home, or take your time.',6)}
/* ---------- loop ---------- */
let last=performance.now(),t=0,saveT=0;const cam=new T.Vector3();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
 if(G.playing){const x=joy.x+(keys.d?1:0)-(keys.a?1:0),y=joy.y+(keys.s?1:0)-(keys.w?1:0),len=Math.hypot(x,y),moving=len>.15&&$('panel').hidden;
  if(moving){const v=(run||keys.shift?13:7)*dt/Math.max(1,len),dx=(x*Math.cos(yaw)+y*Math.sin(yaw))*v,dz=(y*Math.cos(yaw)-x*Math.sin(yaw))*v;move(hero.position,dx,dz);hero.rotation.y=Math.atan2(dx,dz)}walk(hero,moving,t);
  G.s.clock+=dt;G.action=null;for(const f of G.hooks)f(dt,t);
  const goal=G.objective.at&&PLACES[G.objective.at];beacon.visible=!!goal;if(goal)beacon.position.set(goal.door.x,20,goal.door.z+1);
  if((saveT+=dt)>8){saveT=0;save()}if((sayT-=dt)<0)$('say').hidden=true;
  $('act').textContent=G.action?G.action.label:'Action';
  $('hud').innerHTML=`<b>$${G.s.cash}</b> · ${G.s.phone?'Smartphone':'Old phone'}<br>Rep ${G.s.rep} · Heat ${G.s.heat}<br>◎ ${G.objective.text}${goal?' · '+Math.round(Math.hypot(goal.door.x-hero.position.x,goal.door.z-hero.position.z))+'m':''}`}
 const d=13;cam.set(hero.position.x+Math.sin(yaw)*d,8.5,hero.position.z+Math.cos(yaw)*d);camera.position.lerp(cam,1-Math.exp(-dt*7));camera.lookAt(hero.position.x,2.5,hero.position.z);
 renderer.render(scene,camera);requestAnimationFrame(frame)}
hero.position.set(-88,0,97);camera.position.set(-88,9,112);requestAnimationFrame(frame);
if(location.search.includes('debug'))window.__city=G;
