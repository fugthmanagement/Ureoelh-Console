import * as T from './vendor/three.module.js';
import {startScreen} from './game-start.js?v=2';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.random()*a.length|0];
const KEY='ureoelh-citybreakout3d',renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.5,900);scene.background=new T.Color('#07101f');scene.fog=new T.Fog('#07101f',75,260);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
const hemi=new T.HemisphereLight('#83cfff','#101827',1.45),sun=new T.DirectionalLight('#9bbcff',.72);sun.position.set(60,80,20);scene.add(hemi,sun);
const unit=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,10,8),M=new Map();
const paletteTag=c=>({'#07101f':'night-structure','#182435':'asphalt','#526174':'concrete','#8795a8':'concrete-light','#26384e':'steel-blue','#153a58':'glass-cool','#39e8ff':'neon-cyan','#397bff':'neon-blue','#ff3fae':'neon-magenta','#a56bff':'neon-violet','#ffc66b':'warm-amber','#4dffd2':'neon-mint','#ff5b72':'warning','#246b67':'foliage'}[String(c).toLowerCase()]||'source-color');const mat=(c,glow)=>{const k=c+(glow||'');if(!M.has(k)){const m=glow?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.8});m.userData={cityPaletteTag:paletteTag(c),citySourceColor:c};M.set(k,m)}return M.get(k)};
const box=(p,c,x,y,z,sx,sy,sz,glow)=>{const m=new T.Mesh(unit,mat(c,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
function sign(text,color,x,y,z,w,ry=0){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#0b0d18';g.fillRect(0,0,512,96);g.font='800 54px system-ui';g.textAlign='center';g.textBaseline='middle';g.shadowColor=color;g.shadowBlur=18;g.strokeStyle=color;g.lineWidth=5;g.strokeRect(6,6,500,84);g.fillStyle=color;g.fillText(text,256,50);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,w*.19),new T.MeshBasicMaterial({map:t,fog:false}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m}
/* ---------- the island: 7x7 blocks of 30 units with 14 unit streets, beach and ocean ---------- */
const STEP=44,HALF=166,solids=[],CH=44,chunks=new Map();
const chunk=(x,z)=>{const k=Math.round(x/CH)+','+Math.round(z/CH);let c=chunks.get(k);if(!c){c=new T.Group();c.cx=Math.round(x/CH)*CH;c.cz=Math.round(z/CH)*CH;chunks.set(k,c);scene.add(c)}return c};
const sea=box(scene,'#102d49',0,-2.2,0,1400,1,1400);
box(scene,'#526174',0,-1.3,0,HALF*2+22,2,HALF*2+22);box(scene,'#182435',0,-.6,0,HALF*2,1.2,HALF*2);
const windows=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,64,128);for(let y=6;y<120;y+=14)for(let x=6;x<60;x+=14)if(Math.random()<.55){g.fillStyle=pick(['#ffc66b','#ffe2a6','#39e8ff','#a8f4ff']);g.fillRect(x,y,7,8)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
export const buildings=[];const towers=[];function building(x,z,w,d,h){const c=chunk(x,z),color=pick(['#26384e','#344a66','#38516f','#3d5368','#34445e','#493d68','#24506a']),m=new T.Mesh(unit,new T.MeshStandardMaterial({color,emissive:'#ffffff',emissiveMap:windows,emissiveIntensity:.5,roughness:.85}));m.position.set(x,h/2,z);m.scale.set(w,h,d);c.add(m);towers.push(m);const cap=box(c,'#182435',x,h+.3,z,w+.6,.6,d+.6),base=box(c,'#101a2a',x,1.6,z,w+.15,3.2,d+.15);const id='building-'+buildings.length,door={x,z:z+d/2+1.15};buildings.push({parts:[m,cap,base],id,x,z,w,d,h,color,door,kind:h>24?'apartment':w>=12?'store':'house'});solids.push({x:x-w/2+.45,z,w:.45,d:d/2},{x:x+w/2-.45,z,w:.45,d:d/2},{x,z:z-d/2+.45,w:w/2,d:.45},{x:x-w/4-.6,z:z+d/2-.25,w:w/2-1.2,d:.25},{x:x+w/4+.6,z:z+d/2-.25,w:w/2-1.2,d:.25})}
function wall(c,col,x,z,w,d,h=5){box(c,col,x,h/2,z,w,h,d);solids.push({x,z,w:w/2,d:d/2})}
const roofs=[];
// a shop you can walk into: three walls, a doorway, a counter, and a roof that hides while you are inside
function shop(p,x,z){const c=chunk(x,z),col=pick(['#26384e','#344a66','#493d68','#24506a']);box(c,'#526174',x,.2,z-4,22,.1,16);wall(c,col,x,z-12,22,.6);wall(c,col,x-11,z-4,.6,16);wall(c,col,x+11,z-4,.6,16);wall(c,col,x-7,z+4,8,.6);wall(c,col,x+7,z+4,8,.6);
 wall(c,'#5b3d2a',x,z-8,9,1.4,1.3);box(c,p.c,x,1.36,z-8,9.2,.1,1.5,1);for(const s of [-8,8])wall(c,'#6b5342',x+s,z-7,2,6,2.2);
 const roof=box(c,'#101a2a',x,5.2,z-4,22.6,.4,16.6);roofs.push({roof,x,z:z-4});p.door={x,z:z+5.5}}
export const PLACES={prison:{x:-88,z:88,name:'COUNTY LOCKUP',c:'#ff6b6b'},phone:{x:-44,z:44,name:'S.A.E. ELECTRONICS',c:'#45e6ff'},clothes:{x:0,z:44,name:'THREADS',c:'#ff5fd2'},store:{x:44,z:0,name:'CORNER STORE',c:'#7dff9b'},dice:{x:-44,z:0,name:'DICE ALLEY',c:'#ffe14d'},cards:{x:0,z:-44,name:'CARD ROOM',c:'#c49bff'},diner:{x:44,z:-44,name:'BURGER STOP',c:'#ffb13d'},court:{x:44,z:44,name:'COMMUNITY COURT',c:'#ff9a4d'},home:{x:88,z:-88,name:'YOUR APARTMENT',c:'#ffffff'},guns:{x:88,z:44,name:'AMMO & SUPPLY',c:'#ff8a3d'},hospital:{x:-44,z:-88,name:'GENERAL HOSPITAL',c:'#ff4d6d'},chop:{x:-88,z:-88,name:'CHOP SHOP',c:'#b6ff4d'}};
const blockKind={};for(const [k,p] of Object.entries(PLACES))blockKind[p.x+','+p.z]=k;
function palm(c,x,z){box(c,'#7a5a3a',x,3,z,.45,6,.45);for(let i=0;i<6;i++){const l=box(c,'#2f7d3f',x+Math.cos(i*1.05)*1.3,6,z+Math.sin(i*1.05)*1.3,2.8,.12,.7);l.rotation.y=-i*1.05;l.rotation.z=-.25}solids.push({x,z,w:.3,d:.3})}
for(let bx=-3;bx<=3;bx++)for(let bz=-3;bz<=3;bz++){const x=bx*STEP,z=bz*STEP,kind=blockKind[x+','+z],c=chunk(x,z),park=!kind&&(Math.abs(bx)+Math.abs(bz))%5===3;box(c,park?'#246b67':'#526174',x,.05,z,32,.1,32);
 if(kind){const p=PLACES[kind];
  if(kind==='court'){box(c,'#493d68',x,.15,z,22,.1,18);for(const s of [-9,9]){box(c,'#ccc',x+s,2,z,.3,4,.3);box(c,'#fff',x+s,4,z,.2,1.4,2.2)}p.door={x,z:z+12}}
  else if(kind==='prison'){building(x,z-4,22,16,9);p.door={x,z:z+7}}
  else if(kind==='chop'){box(c,'#182435',x,.15,z,24,.1,24);wall(c,'#246b67',x,z-12,24,.6);wall(c,'#6c7a52',x-12,z,.6,24);p.door={x,z}}
  else{shop(p,x,z);if(kind==='home')building(x,z-20,22,6,22)}
  const s=sign(p.name,p.c,x,kind==='court'?5.6:6.2,kind==='court'?z-9:kind==='chop'?z-11.6:z+4.4,14);c.add(s)}
 else if(park){for(let i=0;i<7;i++)palm(c,x+rnd(-13,13),z+rnd(-13,13))}
 else{for(const [dx,dz] of [[-7.5,-7.5],[7.5,-7.5],[-7.5,7.5],[7.5,7.5]]){const h=Math.abs(bx)<2&&Math.abs(bz)<2?rnd(12,34):rnd(5,13);building(x+dx,z+dz,12,12,h);if(Math.random()<.35)c.add(sign(pick(['BURGERS','24/7','PAWN','MOTEL','BARBER','PIZZA','LIQUOR','WASH','TACOS','DONUTS']),pick(['#45e6ff','#ff5fd2','#ffe14d','#7dff9b','#ff6b6b']),x+dx,4.2,z+dz+6.2,8))}palm(c,x-15,z+rnd(-8,8));palm(c,x+15,z+rnd(-8,8))}}
for(let i=-4;i<=3;i++){const at=i*STEP+22;for(let t=-148;t<=148;t+=8){box(chunk(at,t),'#39e8ff',at,.02,t,.25,.02,3.4,1);box(chunk(t,at),'#39e8ff',t,.02,at,3.4,.02,.25,1)}}
for(let bx=-3;bx<=3;bx++)for(let bz=-3;bz<=3;bz++){const x=bx*STEP+15.5,z=bz*STEP+15.5,c=chunk(x,z);box(c,'#3a3d46',x,2.5,z,.25,5,.25);box(c,'#ffe9b0',x,5.1,z,.9,.3,.9,1)}
for(let i=0;i<60;i++){const e=i%4,t=rnd(-160,160),r=HALF+rnd(1,7),x=e<2?t:(e===2?r:-r),z=e>1?t:(e===0?r:-r);palm(chunk(x,z),x,z)}
// only draw the blocks near the camera and in front of it
const fwd=new T.Vector3();function cull(){camera.getWorldDirection(fwd);for(const c of chunks.values()){const dx=c.cx-camera.position.x,dz=c.cz-camera.position.z,d=Math.hypot(dx,dz);c.visible=d<70||(d<200&&(dx*fwd.x+dz*fwd.z)/d>.25)}const h=(G.car?.g||G.ride?.g||G.hero).position;let activeRoom=null;if(h.x>500){activeRoom=rooms.find(r=>Math.abs(h.x-r.x)<r.w+2&&Math.abs(h.z-r.z)<r.d+2)||null}for(const room of rooms){const dx=room.x-h.x,dz=-h.z,d=Math.hypot(dx,dz);room.g.visible=room===activeRoom&&d<100}for(const r of roofs){r.roof.visible=!(Math.abs(h.x-r.x)<11&&Math.abs(h.z-r.z)<8)}}
const beacon=new T.Mesh(new T.CylinderGeometry(1.6,1.6,40,12,1,true),new T.MeshBasicMaterial({color:'#ff5b72',transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}));scene.add(beacon);
/* ---------- people ---------- */
export function person(shirt){const g=new T.Group();g.rotation.order='YXZ';const skin=pick(['#8d5a3b','#c68a5e','#e0ac7e','#6b4128']),hair=pick(['#14100e','#2a1a10','#4a2c17','#0c0a09']),pants=pick(['#1d2233','#2c3e57','#3a3228','#22252b']),style=Math.random()*4|0;
 box(g,shirt,0,1.3,0,.66,.74,.36);box(g,pants,0,.9,0,.52,.2,.32);box(g,skin,0,1.72,0,.17,.16,.17);box(g,skin,0,1.98,0,.38,.42,.38);
 for(const x of [-.085,.085]){box(g,'#f4f1ea',x,2.02,.19,.085,.055,.03);box(g,'#17100c',x,2.02,.21,.04,.045,.02)}box(g,hair,-.085,2.09,.19,.11,.025,.03);box(g,hair,.085,2.09,.19,.11,.025,.03);box(g,skin,0,1.95,.21,.06,.09,.06);box(g,'#7a3b3b',0,1.87,.19,.13,.035,.03);
 if(style===0){box(g,hair,0,2.18,-.02,.37,.11,.37)}else if(style===1){box(g,hair,0,2.2,-.05,.43,.26,.41)}else if(style===2){box(g,hair,0,2.18,-.02,.38,.14,.38);box(g,hair,0,1.86,-.21,.36,.62,.14)}else{box(g,hair,0,2.18,-.02,.38,.13,.38);box(g,hair,0,2.02,-.29,.17,.46,.17)}
 const limb=(x,y,c,l,w,end,ew,el,ed)=>{const j=new T.Group();j.position.set(x,y,0);box(j,c,0,-l/2,0,w,l,w);box(j,end,0,-l-el/2+.04,(ed-w)/2,ew,el,ed);g.add(j);return j},shoe=pick(['#f4f1ea','#15130f','#8a5a32','#b03a32']);
 g.legs=[limb(-.17,.86,pants,.76,.24,shoe,.25,.14,.4),limb(.17,.86,pants,.76,.24,shoe,.25,.14,.4)];g.arms=[limb(-.43,1.64,shirt,.66,.17,skin,.15,.16,.16),limb(.43,1.64,shirt,.66,.17,skin,.15,.16,.16)];scene.add(g);return g}
export function walk(g,moving,t){const s=moving?Math.sin(t*9)*.7:0;g.legs[0].rotation.x=s;g.legs[1].rotation.x=-s;g.arms[0].rotation.x=-s;g.arms[1].rotation.x=s}
const hero=person('#39e8ff');
export const rooms=[];export{solids};
export function blocked(x,z,r=.5){if(x>500)return !rooms.some(m=>Math.abs(x-m.x)<m.w-r&&Math.abs(z-m.z)<m.d-r&&!m.solids.some(o=>Math.abs(x-o.x)<o.w+r&&Math.abs(z-o.z)<o.d+r));const main=Math.abs(x)<=HALF+8&&Math.abs(z)<=HALF+8,east=x>HALF&&x<HALF+150&&Math.abs(z)<120,sea=z>HALF&&z<HALF+70&&Math.abs(x)<=HALF;return !(main||east||sea)||solids.some(s=>Math.abs(x-s.x)<s.w+r&&Math.abs(z-s.z)<s.d+r)}
export function move(o,dx,dz){if(o.x>500){if(!blocked(o.x+dx,o.z))o.x+=dx;if(!blocked(o.x,o.z+dz))o.z+=dz;return}if(blocked(o.x,o.z)){o.x+=dx;o.z+=dz;o.x=clamp(o.x,-HALF,HALF+150);o.z=clamp(o.z,-HALF,HALF+70);return}if(!blocked(o.x+dx,o.z))o.x+=dx;if(!blocked(o.x,o.z+dz))o.z+=dz}
/* ---------- state, controls ---------- */
const fresh=()=>({hp:100,weapon:'Fists',ammo:0,ammoByWeapon:{},attachments:{},owned:['Fists'],firstPerson:false,cash:12,phone:false,electronics:[],fit:'Release fit',umbrella:false,contacts:[],rep:0,heat:0,jobs:0,licks:0,chapter:1,clock:0,x:-88,z:97,savedAt:0});
export const G={joy:null,keys:null,car:null,wanted:0,s:fresh(),hero,scene,camera,renderer,hemi,sun,towers,playing:false,firstPerson:false,aiming:false,recoil:0,hooks:[],action:null,objective:{text:'Get to your apartment',at:'home'}};
G.buildings=buildings;G.roofs=roofs;
export function save(){const at=(G.car||G.ride)?.g.position||hero.position;G.s.x=at.x;G.s.z=at.z;G.s.savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(G.s))}catch{}}
let sayT=0;export function say(t,s=4){$('say').textContent=t;$('say').hidden=false;sayT=s}
export function panel(title,text,choices){const p=$('panel');p.replaceChildren();p.hidden=false;const h=document.createElement('h3');h.textContent=title;p.append(h);if(text){const d=document.createElement('p');d.textContent=text;p.append(d)}for(const [label,fn] of [...choices,['Close',()=>{}]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{p.hidden=true;fn();save()};p.append(b)}}
let yaw=0,run=false;const joy={x:0,y:0},keys={};G.joy=joy;G.keys=keys;G.blocked=blocked;let stickId=null,look=null;
const stick=$('stick'),knob=stick.firstElementChild,drag=e=>{const r=stick.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.42),y=(e.clientY-r.top-r.height/2)/(r.height*.42);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;knob.style.transform=`translate(${x*40}px,${y*40}px)`};
function resetStick(){const id=stickId;stickId=null;if(id!==null&&stick.hasPointerCapture(id))stick.releasePointerCapture(id);joy.x=joy.y=0;knob.style.transform=''}
G.resetMovement=()=>{resetStick();for(const k of Object.keys(keys))keys[k]=0};
stick.onpointerdown=e=>{if(stick.hidden||G.car||G.ride||G.cine||!G.playing)return;e.preventDefault();stickId=e.pointerId;drag(e);stick.setPointerCapture(e.pointerId)};stick.onpointermove=e=>{if(e.pointerId===stickId)drag(e)};stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===stickId)resetStick()};
addEventListener('blur',()=>G.resetMovement());document.addEventListener('visibilitychange',()=>{if(document.hidden)G.resetMovement()});
// one finger on the world looks around (up/down too), two fingers zoom
let pitch=.38,zoom=11,pinch=0,looked=0;const touches=new Map(),cv=renderer.domElement,gap=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
cv.onpointerdown=e=>{if(!G.playing||G.cine||!$('panel').hidden)return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,t:performance.now(),moved:false});if(touches.size===2){for(const p of touches.values())p.moved=true;pinch=gap()}};
addEventListener('pointermove',e=>{const p=touches.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(Math.hypot(p.x-p.startX,p.y-p.startY)>10)p.moved=true;if(!p.moved&&touches.size===1)return;looked=2.5;const sens=G.s.settings?.lookSensitivity??1,aimSens=G.aiming?(G.s.settings?.aimSensitivity??1):1;if(touches.size>1){const g=gap();zoom=clamp(zoom-(g-pinch)*.06,4,34);pinch=g}else{yaw-=dx*.008*sens*aimSens;pitch=clamp(pitch+dy*.006*sens*aimSens*(G.s.settings?.invertY?-1:1),-.55,1.35)}});
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{const p=touches.get(e.pointerId);touches.delete(e.pointerId);if(n==='pointerup'&&p&&!p.moved&&performance.now()-p.t<450&&G.playing&&!G.cine&&$('panel').hidden&&!G.car&&!G.ride)G.selectAt?.(e.clientX,e.clientY)});
addEventListener('wheel',e=>{zoom=clamp(zoom+e.deltaY*.02,4,34)},{passive:true});
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(e.key==='e'&&!$('act').hidden)$('act').click()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
$('run').onclick=()=>{if(G.car||G.ride)return;run=!run;$('run').textContent=run?'Running':'Run'};
$('act').onclick=()=>{if(G.playing&&!G.cine&&!$('act').hidden&&$('panel').hidden){if(G.ride)G.leaveRide?.();else if(G.action)G.action.run()}};
const screen=startScreen({id:'citybreakout',key:KEY,kicker:'UREOELH ORIGINAL · OPEN CITY',title:'MAVERICK CITY',blurb:'Mael Elijah Lawrence is free. Twelve dollars, an old phone, and a whole city between him and his next move.',onNew:()=>begin(fresh()),onContinue:d=>begin({...fresh(),...d})});
$('menuBtn').onclick=()=>{save();screen.sync();G.playing=false;screen.show()};
function begin(s){const first=!s.savedAt;G.s=s;hero.position.set(s.x,0,s.z);G.playing=true;if(first){save();G.cutscene(['Mael Elijah Lawrence. Four years behind the gate, now released.','Twelve dollars. One old phone. A city that kept moving without you.','Find your way home, Mael. This is your next chapter.'],PLACES.prison.door.x,PLACES.prison.door.z)}say(s.chapter>1?'Welcome back.':'You are free. Follow the red marker home, or take your time.',6)}
/* ---------- radar ---------- */
const rad=$('radar').getContext('2d');
function radar(){const h=(G.car?G.car.g:(G.ride?G.ride.g:hero)).position,k=.75,pt=(x,z,col,r)=>{let dx=(x-h.x)*k,dz=(z-h.z)*k,u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw);const l=Math.hypot(u,v);if(l>54){u*=54/l;v*=54/l}rad.fillStyle=col;rad.fillRect(60+u-r,60+v-r,r*2,r*2)};
 rad.clearRect(0,0,120,120);rad.save();rad.beginPath();rad.arc(60,60,58,0,7);rad.clip();rad.fillStyle='#1f6f9e';rad.fillRect(0,0,120,120);rad.translate(60,60);rad.rotate(yaw);rad.translate(-h.x*k,-h.z*k);rad.fillStyle='#4a4d55';rad.fillRect(-HALF*k,-HALF*k,HALF*2*k,HALF*2*k);rad.fillStyle='#8d8578';for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)rad.fillRect((a*44-15)*k,(b*44-15)*k,30*k,30*k);rad.restore();
 if(G.zone){const z=G.zone;let dx=(z.x-h.x)*k,dz=(z.z-h.z)*k;rad.save();rad.beginPath();rad.arc(60,60,58,0,7);rad.clip();rad.fillStyle='#ff2a3c44';rad.strokeStyle='#ff2a3c';rad.beginPath();rad.arc(60+dx*Math.cos(yaw)-dz*Math.sin(yaw),60+dx*Math.sin(yaw)+dz*Math.cos(yaw),z.r*k,0,7);rad.fill();rad.stroke();rad.restore()}
 for(const p of Object.values(PLACES))pt(p.door.x,p.door.z,p.c,2.5);for(const m of G.blips||[])pt(m.x,m.z,m.c,3);const goal=G.objective.at&&PLACES[G.objective.at];if(G.drawRoute)G.drawRoute(pt);else if(goal)pt(goal.door.x,goal.door.z,'#ff3b3b',4.5);pt(h.x,h.z,'#fff',3.5)}
/* ---------- loop ---------- */
let last=performance.now(),t=0,saveT=0;const cam=new T.Vector3();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
 if(G.playing&&!G.cine){const x=joy.x+(keys.d?1:0)-(keys.a?1:0),y=joy.y+(keys.s?1:0)-(keys.w?1:0),len=Math.hypot(x,y),moving=len>.15&&$('panel').hidden&&!G.car&&!G.ride&&!G.doorBusy;
  if(moving){const v=(G.swim?4.5:run||keys.shift?15:7)*(G.s.settings?.moveSensitivity??1)*(G.s.settings?.mods?.superSpeed?1.8:1)*dt/Math.max(1,len),dx=(x*Math.cos(yaw)+y*Math.sin(yaw))*v,dz=(y*Math.cos(yaw)-x*Math.sin(yaw))*v;move(hero.position,dx,dz);hero.rotation.y=Math.atan2(dx,dz)}if(!G.car&&!G.ride)walk(hero,moving,t);
  G.s.clock+=dt*(G.s.settings?.mods?.fastClock?8:1);G.action=null;for(const f of G.hooks)f(dt,t);
  const side=G.side?.blips?.()[0],main=G.objective.at&&PLACES[G.objective.at],goal=side||main?.door;beacon.visible=false;
  if((saveT+=dt)>8){saveT=0;save()}if((sayT-=dt)<0)$('say').hidden=true;
  $('act').textContent=G.ride?'Exit ride':G.action?.label||'Action';
  const hh=Math.floor((16+G.s.clock/40)%24),mm=Math.floor(((16+G.s.clock/40)%1)*60);$('hud').innerHTML=`<div class="clock">${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}</div><div class="money">$${String(G.s.cash).padStart(6,'0')}</div><div class="hp"><i style="width:${G.s.hp??100}%"></i></div><div>${G.s.weapon||'Fists'}${['Pistol','Uzi','Revolver','Shotgun','Carbine','SMG'].includes(G.s.weapon)?' · '+(G.s.ammoByWeapon?.[G.s.weapon]??G.s.ammo??0):''}</div>`;$('mission').textContent=(side?'SIDE MISSION · '+(side.t||'Active task'):G.objective.text)+(goal&&hero.position.x<500?' · '+Math.round(Math.hypot(goal.x-((G.car||G.ride)?.g.position||hero.position).x,goal.z-((G.car||G.ride)?.g.position||hero.position).z))+'m':'')}
 const at=G.car?G.car.g.position:(G.ride?G.ride.g.position:hero.position);looked-=dt;if((G.car||G.ride)&&looked<=0){const want=(G.car||G.ride).g.rotation.y+Math.PI;yaw+=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw))*Math.min(1,dt*3)}if(G.firstPerson&&!G.car&&!G.ride){cam.set(at.x,1.62,at.z);camera.position.lerp(cam,1-Math.exp(-dt*16));camera.lookAt(at.x+Math.sin(yaw)*24,1.62+Math.sin(pitch)*24,at.z+Math.cos(yaw)*24)}else{let d=zoom+((G.car||G.ride)?4:0);const flat=Math.cos(pitch);while(d>2.5&&blocked(at.x+Math.sin(yaw)*d*flat,at.z+Math.cos(yaw)*d*flat,.6))d-=.6;cam.set(at.x+Math.sin(yaw)*d*flat,Math.max(.7,2.4+Math.sin(pitch)*d),at.z+Math.cos(yaw)*d*flat);camera.position.lerp(cam,1-Math.exp(-dt*7));camera.lookAt(at.x,2.4+Math.max(0,-pitch)*18,at.z)}cull();radar();
 if(G.cine){const c=G.cine;c.t+=dt;const a=c.t*.16+.72,r=8.5+Math.sin(c.t*.45)*.7,focus=c.focusHero?hero.position:null,fx=focus?focus.x:c.x,fz=focus?focus.z:c.z;camera.position.set(fx+Math.sin(a)*r,focus?4.1:7.5,fz+Math.cos(a)*r);camera.lookAt(fx,focus?1.45:2,fz);cull();if(c.t>c.dur)G.endCine()}
 if(!G.cine&&G.playing)G.view?.(dt,at,yaw,pitch);
 draw();requestAnimationFrame(frame)}
/* ---------- performance: a phone cannot draw thousands of separate boxes ---------- */
let batched=false,playT=0,drawAt=performance.now(),slow=0,ratio=Math.min(devicePixelRatio,1.25);renderer.setPixelRatio(ratio);
/* merge the parts of the city that never move into one draw call per material */
function batch(){batched=true;const keep=new Set([...towers,...buildings.flatMap(b=>b.parts),...roofs.map(r=>r.roof)]),roomGroups=new Set(rooms.map(r=>r.g));
 const statics=[...chunks.values(),...scene.children.filter(c=>c.isGroup&&!roomGroups.has(c)&&!c.position.x&&!c.position.z&&c.children.length>40)];
 for(const g of new Set(statics)){const by=new Map();for(const m of g.children){if(!m.isMesh||m.isInstancedMesh||m.children.length||!m.visible||Array.isArray(m.material)||!m.material.isMeshStandardMaterial||m.material.transparent||keep.has(m))continue;const k=m.geometry.uuid+m.material.uuid;(by.get(k)||by.set(k,[]).get(k)).push(m)}
  for(const list of by.values()){if(list.length<3)continue;const inst=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);list.forEach((m,i)=>{m.updateMatrix();inst.setMatrixAt(i,m.matrix);g.remove(m)});inst.computeBoundingSphere();g.add(inst)}}}
/* people and cars far from the camera are skipped for this frame only, so game logic is untouched */
const skipped=[];function draw(){const now=performance.now(),ms=now-drawAt;drawAt=now;
 if(G.playing&&!batched&&(playT+=ms)>2500)batch();
 /* still slow: lower the render resolution a step */
 if(G.playing&&batched){slow=ms>45?slow+1:Math.max(0,slow-1);if(slow>90&&ratio>.75){ratio=Math.max(.75,ratio-.25);renderer.setPixelRatio(ratio);slow=0}}
 const cx=camera.position.x,cz=camera.position.z;for(const o of scene.children){if(!o.visible||!o.isGroup||!(o.position.x||o.position.z)||o.children.length>40)continue;const dx=o.position.x-cx,dz=o.position.z-cz;if(dx*dx+dz*dz>8100){o.visible=false;skipped.push(o)}}
 renderer.render(scene,camera);for(const o of skipped)o.visible=true;skipped.length=0}
/* ---------- short cutscenes ---------- */
const reel=document.createElement('div');reel.hidden=true;reel.style.cssText='position:fixed;inset:0;z-index:18;display:flex;flex-direction:column;justify-content:space-between;pointer-events:auto';reel.innerHTML='<div style="height:11%;background:#000"></div><div style="background:#000;padding:14px;text-align:center;font:italic 700 17px Georgia,serif"><span></span><br><small style="opacity:.6">tap to skip</small></div>';document.body.append(reel);
G.cutscene=(lines,x,z)=>{G.endCine();G.cine={t:0,dur:Math.max(3,lines.length*3.1),x,z,focusHero:true};reel.hidden=false;reel.querySelector('small').textContent='tap to skip';const cap=reel.querySelector('span');cap.textContent=lines[0]||'';G.cine.timer=setInterval(()=>{const i=Math.floor(G.cine.t/3.1);if(lines[i])cap.textContent=lines[i]},120)};
G.endCine=()=>{if(!G.cine)return;clearInterval(G.cine.timer);G.cine=null;reel.hidden=true};reel.onclick=()=>G.endCine();
hero.position.set(-88,0,97);camera.position.set(-88,9,112);requestAnimationFrame(frame);
if(location.search.includes('debug'))window.__city=G;
