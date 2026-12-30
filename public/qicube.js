import * as T from './vendor/three.module.js';
const $=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* ---------- cultivation ranks (Nano Machine style ladder), four stages each ---------- */
const RANKS=['Third Rate','Second Rate','First Rate','Master','Superior Master','Absolute Master','Border of Life and Death','Nature Realm'],STAGES=['Low','Mid','High','Peak'];
const rankName=n=>RANKS[n>>2]+' · '+STAGES[n%4],need=n=>60+n*n*9+n*25,maxStep=RANKS.length*4-1,power=n=>1+n*.16+(n>>2)*.35;
/* ---------- renderer and world ---------- */
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.1,700);scene.background=new T.Color('#3a485c');scene.fog=new T.Fog('#3a485c',60,200);
const hemi=new T.HemisphereLight('#a9c1e0','#2c2a24',1.5),sun=new T.DirectionalLight('#cfe0ff',1.3);sun.position.set(-30,50,20);scene.add(hemi,sun);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
const M=new Map(),mat=(c,e)=>{const k=c+(e||'');if(!M.has(k))M.set(k,new T.MeshStandardMaterial({color:c,roughness:.85,...(e?{emissive:e,emissiveIntensity:1.4}:{})}));return M.get(k)};
const unit=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,14,10);
function put(parent,geo,color,x,y,z,sx=1,sy=1,sz=1,glow){const m=new T.Mesh(geo,mat(color,glow));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}
const box=(p,c,x,y,z,sx,sy,sz,g)=>put(p,unit,c,x,y,z,sx,sy,sz,g);
const solids=[];/* {x,z,r} things nobody can walk through */
// sea far below, and the mountain: a plateau whose west side is a sheer drop into the water
const sea=box(scene,'#14304a',0,-30,0,900,1,900);
const cliff=new T.CylinderGeometry(1,1.25,1,9);put(scene,cliff,'#4a4d52',8,-15.6,0,46,30,46);put(scene,cliff,'#4d5a3a',8,-.55,0,45.6,.9,45.6);
for(let i=0;i<46;i++){const a=rnd(0,6.28),r=rnd(44,56);put(scene,new T.ConeGeometry(1,1,5),'#41454b',8+Math.cos(a)*r,rnd(-30,-22),Math.sin(a)*r,rnd(3,7),rnd(8,20),rnd(3,7))}
for(let i=0;i<9;i++)put(scene,new T.ConeGeometry(1,1,6),'#34404a',40+i*36,rnd(-22,-12),(i%2?1:-1)*(170+rnd(0,30)),rnd(18,30),rnd(30,55),rnd(18,30));
// the only way up: a switchback road on the landward side
for(let i=0;i<22;i++){const x=52+i*2.6,z=Math.sin(i*.55)*11,y=-i*1.35-.1;const s=box(scene,'#8a7a5c',x,y,z,3.6,.5,7);s.rotation.y=Math.cos(i*.55)*.6;box(scene,'#4a4d52',x,y-4,z,3,8,5)}
const roadZ=x=>Math.sin((x-52)/2.6*.55)*11*clamp((x-44)/8,0,1),ground=x=>x<52?0:-Math.min(29,(x-52)/2.6*1.35);
box(scene,'#3f5232',145,-30,0,86,2,100);for(let i=0;i<50;i++){const x=rnd(112,182),z=(i%2?1:-1)*rnd(12,46);box(scene,'#4a3222',x,-27.8,z,.5,2.4,.5);put(scene,new T.ConeGeometry(1,1,7),'#24452f',x,-25.5,z,2,4,2)}
for(const [x,z] of [[66,0],[86,0],[118,6],[150,0]]){const px=x,pz=x<108?roadZ(x)+3.6:z+6,y=ground(x);box(scene,'#5b4432',px,y+1.6,pz,.2,3.2,.2);box(scene,'#8a2432',px+.6,y+2.8,pz,1.1,.7,.06)}
function tree(x,z){box(scene,'#4a3222',x,1.2,z,.5,2.4,.5);for(let j=0;j<3;j++)put(scene,new T.ConeGeometry(1,1,7),'#24452f',x,2.6+j,z,2-j*.45,2,2-j*.45);solids.push({x,z,r:.6})}
for(let i=0;i<26;i++){const a=rnd(-1.9,1.9),r=rnd(27,37),x=8+Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(z)>6||x<36)tree(x,z)}
for(let a=1.9;a<4.4;a+=.11){const x=8+Math.cos(a)*43,z=Math.sin(a)*43;box(scene,'#5b4432',x,.7,z,.3,1.4,.3);solids.push({x,z,r:1.4})}
const fires=[],smoke=[],huts=[];
function fire(x,z,s=1){for(let i=0;i<3;i++)fires.push(put(scene,new T.ConeGeometry(1,1,6),['#ff5a1e','#ff9a2a','#ffd34d'][i],x+rnd(-.3,.3),.5*s,z+rnd(-.3,.3),(.55-i*.12)*s,(1.3-i*.2)*s,(.55-i*.12)*s,['#ff3a00','#ff7a00','#ffaa00'][i]));
 for(let i=0;i<9;i++){const m=new T.Mesh(ball,new T.MeshBasicMaterial({color:'#20242a',transparent:true,opacity:.3,depthWrite:false}));m.userData={x,z,p:i/9};scene.add(m);smoke.push(m)}}
function hut(x,z,turn,burnt){const f0=fires.length,m0=smoke.length,g=new T.Group();g.position.set(x,0,z);g.rotation.y=turn;const wall=burnt?'#3a302a':'#8a6a48';box(g,wall,0,1.2,-2,5,2.4,.3);box(g,wall,-2.4,1.2,0,.3,2.4,4);box(g,wall,2.4,burnt?.7:1.2,0,.3,burnt?1.4:2.4,4);
 const roof=box(g,burnt?'#1d1a18':'#5a2f2a',-1,3,0,3.6,.2,5);roof.rotation.z=.45;if(!burnt){const o=box(g,'#5a2f2a',1.4,3,0,3.6,.2,5);o.rotation.z=-.45}else{const beam=box(g,'#14100e',1.3,.8,.6,4,.25,.25);beam.rotation.z=.4}scene.add(g);for(const d of [-1.6,1.6])solids.push({x:x+Math.cos(turn)*d,z:z-Math.sin(turn)*d,r:1.8});if(burnt){fire(x+rnd(-1,1),z+rnd(-1,1),rnd(.8,1.5));huts.push({g,x,z,turn,prog:0,flames:fires.slice(f0),puffs:smoke.slice(m0)})}return g}
[[-16,-14,.5,1],[-2,-20,0,1],[14,-18,-.4,0],[-22,3,1.57,1],[-14,17,2.6,1],[4,21,3.14,0],[20,15,-2.3,1],[26,-6,-1.57,1]].forEach(a=>hut(...a));
box(scene,'#6d6f76',4,.6,-4,2.4,1.2,2.4);box(scene,'#1b2c3c',4,1.22,-4,1.7,.05,1.7);solids.push({x:4,z:-4,r:1.7});
fire(-8,6,1.6);
/* village dressing: paths, lanterns, flags, firepit, well */
for(const [x,z] of [[-16,-14],[-2,-20],[14,-18],[-22,3],[-14,17],[4,21],[20,15],[26,-6],[0,0],[8,-4]])box(scene,'#6a6256',x,.03,z,3.4,.06,3.4);
for(let a=0;a<6.28;a+=.52){const x=8+Math.cos(a)*16,z=Math.sin(a)*16;const post=box(scene,'#4a3222',x,1.1,z,.14,2.2,.14);const lamp=put(scene,ball,'#ffd98a','#ffb347',x,2.3,z,.22,.3,.22);const l=new T.PointLight('#ffb347',.9,7);l.position.set(x,2.3,z);scene.add(l)}
for(let i=0;i<7;i++){const t=i/6,x=-12+t*24;const c1=['#c93f3f','#3f7fc9','#e8c547','#4fae5a'][i%4];const flag=box(scene,c1,x,4.6-Math.sin(t*3.1)*.5,-9+t*3,.9,.6,.04);flag.rotation.y=.3}
put(scene,new T.CylinderGeometry(1.1,1.3,1,10),'#5b5a52',6,.5,8,1.4,1,1.4);put(scene,new T.CylinderGeometry(.9,.9,1,10),'#14304a',6,.95,8,1.1,.3,1.1);solids.push({x:6,z:8,r:1.5});
for(let i=0;i<10;i++){const a=rnd(0,6.28),r=rnd(3,30);box(scene,'#55524a',8+Math.cos(a)*r,rnd(.1,.3),Math.sin(a)*r,rnd(.4,1),rnd(.3,.6),rnd(.4,1))}

/* ---------- people ---------- */
function person(robe,name){const g=new T.Group(),body=new T.Group();g.add(body);const skin='#c99b76';
 box(body,robe,0,1.2,0,.62,.8,.36);box(body,'#1b1d24',0,.84,0,.66,.14,.4);box(body,robe,0,.62,0,.6,.36,.38);put(body,ball,skin,0,1.86,0,.23,.25,.23);put(body,ball,'#1a1410',0,1.98,.04,.25,.18,.25);put(body,ball,'#1a1410',0,2.15,.05,.09,.11,.09);
 const limb=(x,y,len,c,w)=>{const j=new T.Group();j.position.set(x,y,0);box(j,c,0,-len/2,0,w,len,w);body.add(j);return j};
 const legs=[limb(-.17,.72,.72,'#23262e',.2),limb(.17,.72,.72,'#23262e',.2)],arms=[limb(-.42,1.52,.68,robe,.17),limb(.42,1.52,.68,robe,.17)];for(const a of arms){a.rotation.order='YXZ';put(a,ball,skin,0,-.72,0,.09,.09,.09)}
 // sword hangs from the right hand and points forward (local -z is the face direction)
 const sword=new T.Group();sword.position.y=-.72;sword.rotation.x=-Math.PI/2;box(sword,'#3b2416',0,0,0,.07,.07,.26);box(sword,'#c9a96a',0,0,-.15,.3,.06,.05);box(sword,'#dfe8f4',0,0,-.72,.07,.03,1.1);const tip=new T.Object3D();tip.position.z=-1.25;sword.add(tip);arms[1].add(sword);
 scene.add(g);const tag=document.createElement('div');tag.className='tag';$('tags').append(tag);
 return {g,body,legs,arms,sword,tip,tag,name,pos:g.position,face:0,hp:100,max:100,rank:0,swing:0,cool:0,stun:0,walk:0,armed:true,block:false,side:0,foe:null,down:0,hit:new Set()}}
const hero=person('#2f5d8a','You');
const folk=[['Elder Mok','#6b6350',-4,4,'Five of us breathe. Five, out of sixty. And you... you were cold an hour ago, child.',8],['Seo Rin','#8a3a4a',-10,11,'The raiders came up the road at night. From the sea no one can reach us. The cliff is too high.',5],['Old Smith Bae','#5a4a3a',1,8,'My forge went cold with my apprentice. When the fires die down, we will light it again.',6],['Little Dal','#4a7a5a',-6,10,'I hid in the well. The thunder has not stopped since.',0],['Guard Hwan','#44506a',10,3,'Want to learn not to die again? Press Spar beside any of us.',9]]
 .map(([name,robe,x,z,line,rank])=>{const n=person(robe,name);n.pos.set(x,0,z);Object.assign(n,{line,rank,home:V(x,0,z),max:100*power(rank),ally:true});n.hp=n.max;if(name!=='Guard Hwan'){n.sword.visible=false;n.armed=false}return n});
const hwan=folk[4];let rival=hwan;
const corpses=[[-12,-6],[-3,13],[9,-11],[16,6],[-18,10],[6,14],[12,-3]].map(([x,z])=>{const c=person('#4a3a34','');c.pos.set(x,.25,z);c.g.rotation.set(-1.55,0,rnd(0,6));c.sword.visible=false;c.tag.remove();return c});
let raiders=[];
/* island war plugs in here (qicube-world.js) */
const EX={actors:[],tick:[],fall:null,talk:null,targets:()=>[],foes:()=>[]};
function spawnRaiders(){for(let i=0;i<3;i++){const r=person('#2a2226','Raider');r.pos.set(42+i*2,0,(i-1)*3);r.rank=Math.max(0,state.step-1+i%2);r.max=70*power(r.rank);r.hp=r.max;r.enemy=true;raiders.push(r)}say('Raiders are coming up the road!',4)}
/* ---------- state, saving, messages ---------- */
const newState=()=>({step:0,qi:0,time:0,x:-3,z:13,raid:420,started:false,shame:0,mission:0,dark:0});
let state=newState(),mode='title',clock=0,sayT=0,sparring=false,meditating=false;
const load=()=>{try{const v=JSON.parse(localStorage.getItem('qicube-save'));return v&&typeof v==='object'&&Number.isFinite(v.step)&&Number.isFinite(v.time)?v:null}catch{return null}},save=()=>{try{if(typeof QI!=='undefined')QI.persistUndead?.();state.savedAt=Date.now();if(state.started)window.UreoelhAchievements?.observe('qicube',{step:state.step,mission:state.mission,lesson:Object.keys(state.lessons||{}).length,built:(state.built||[]).length,silver:state.silver});localStorage.setItem('qicube-save',JSON.stringify({...state,x:hero.pos.x,z:hero.pos.z},(key,value)=>key==='foe'?undefined:value));$('cont').hidden=false}catch(err){console.warn('Qi Cube save failed:',err.message);say('Device storage is full or unavailable. Progress could not be saved.',5)}};
function say(text,t=4.5){$('say').textContent=text;$('say').hidden=false;sayT=t}
function gain(q){state.qi+=Math.max(0,q)*(EX.riftBoost?.()||1);while(state.step<maxStep&&state.qi>=need(state.step)){state.qi-=need(state.step);state.step++;hero.rank=state.step;hero.max=100*power(state.step);hero.hp=hero.max;say('Breakthrough! '+rankName(state.step),4);boom(.5)}}
/* ---------- sound and storm ---------- */
let audio,rainGain;
function sound(){if(localStorage.getItem('qicube-sound')==='off'||audio)return;try{audio=new AudioContext();const b=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=audio.createBufferSource(),f=audio.createBiquadFilter();s.buffer=b;s.loop=true;f.type='highpass';f.frequency.value=1400;rainGain=audio.createGain();rainGain.gain.value=0;s.connect(f).connect(rainGain).connect(audio.destination);s.start()}catch{}}
function boom(v=1,cut=240){if(!audio||localStorage.getItem('qicube-sound')==='off')return;const n=audio.sampleRate*2,b=audio.createBuffer(1,n,audio.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+(Math.random()*2-1)*.08)*.985;d[i]=l*Math.pow(1-i/n,1.6)*2.4}const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=cut;g.gain.value=v;s.connect(f).connect(g).connect(audio.destination);s.start()}
const drops=1400,rainGeo=new T.BufferGeometry(),rp=new Float32Array(drops*6);for(let i=0;i<drops;i++){const x=rnd(-30,30),y=rnd(0,30),z=rnd(-30,30);rp.set([x,y,z,x-.12,y-.9,z],i*6)}rainGeo.setAttribute('position',new T.BufferAttribute(rp,3));
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:'#a9c4e8',transparent:true,opacity:.45}));rain.frustumCulled=false;scene.add(rain);
let flash=0,nextBolt=3;const DAY=240;
function weather(dt){const day=Math.floor(state.time/DAY),storm=mode==='cut'||day<7||day%5===0;rain.visible=storm;if(rainGain)rainGain.gain.value=storm&&mode!=='title'&&localStorage.getItem('qicube-sound')!=='off'?.09:0;
 if(storm){for(let i=0;i<drops;i++){const k=i*6;rp[k+1]-=28*dt;rp[k+4]-=28*dt;if(rp[k+1]<0){rp[k+1]+=30;rp[k+4]+=30}}rainGeo.attributes.position.needsUpdate=true;rain.position.set(camera.position.x,Math.max(0,camera.position.y-14),camera.position.z);
  if((nextBolt-=dt)<0){nextBolt=rnd(5,11);flash=1;setTimeout(()=>boom(rnd(.6,1)),rnd(150,900))}}
 flash=Math.max(0,flash-dt*3.5);$('flash').style.opacity=flash>.5?.55:flash*.3;
 const sky=new T.Color(storm?'#2b364a':'#8fb4d8');scene.background=sky;scene.fog.color=sky;hemi.intensity=(storm?1.25:2)+flash*3;
 fires.forEach((f,i)=>{f.scale.y=f.userData.h??=f.scale.y;f.scale.y=f.userData.h*(1+Math.sin(clock*9+i*1.7)*.22)});
 for(const m of smoke){const u=(m.userData.p+clock*.09)%1;m.position.set(m.userData.x+u*3+Math.sin(u*9)*.5,1+u*11,m.userData.z+u);m.scale.setScalar(.35+u*1.5);m.material.opacity=.34*(1-u)}}
/* ---------- cutscene: the soul in the storm ---------- */
const soul=new T.Group();put(soul,ball,'#bfe8ff',0,1.5,0,.16,.2,.16,'#8fd8ff');put(soul,ball,'#bfe8ff',0,1.02,0,.24,.42,.14,'#4fa8ff');const halo=new T.Mesh(ball,new T.MeshBasicMaterial({color:'#7fd0ff',transparent:true,opacity:.18,depthWrite:false}));halo.position.y=1.1;halo.scale.set(.75,1.1,.75);soul.add(halo);soul.add(new T.PointLight('#7fd0ff',14,14));soul.visible=false;scene.add(soul);
const body=V(-3,0,13);
// [seconds, camera from, camera to, soul position, caption]
const SHOTS=[[0,[-92,8,30],[-92,3,10],[-84,4,18],'Rain. Thunder. You have no hands to feel it.'],[6,[-84,10,26],[-54,8,8],[-48,4,4],'A soul without a body, drifting over a black sea...'],[12,[-46,22,34],[-26,11,20],[-18,6,8],'On a cliff no ship can climb, the Ash Village is burning.'],
 [18,[-22,6,8],[-4,4,-4],[-6,2,2],'Sixty lived here last night.'],[24,[-14,5,20],[2,4,18],[-4,2,11],'Only five survived.'],[30,[1,3,19],[-1,2.2,16],[-3,1,13.6],'One body is still warm. Its owner is gone.'],[36,[-3,6,21],[-3,3.6,18.6],[-3,0,13],'You take it, and breathe.'],[42]];
let cut=0,shot=-1;
function startCut(){sound();mode='cut';cut=0;shot=-1;$('title').hidden=true;$('cap').hidden=$('skip').hidden=false;soul.visible=true;hero.g.position.set(body.x,.25,body.z);hero.g.rotation.set(-1.55,0,.6);boom(1);flash=1}
function cutTick(dt){cut+=dt;let i=SHOTS.findIndex((s,n)=>cut>=s[0]&&cut<(SHOTS[n+1]?.[0]??1e9));if(i>=SHOTS.length-1)return begin();if(i!==shot){shot=i;$('cap').textContent=SHOTS[i][4];if(i){flash=1;boom(.9)}}
 const [t,a,b,s]=SHOTS[i],u=(cut-t)/(SHOTS[i+1][0]-t),e=u*u*(3-2*u),next=SHOTS[i+1][3]||s;camera.position.lerpVectors(V(...a),V(...b),e);soul.position.lerpVectors(V(...s),V(...next),e);soul.position.y+=Math.sin(cut*2.4)*.25;soul.rotation.y=cut;camera.lookAt(i>=3&&i<5?V(-6,1,4):V(soul.position.x,soul.position.y+1,soul.position.z));if(i===6)soul.scale.setScalar(1-e*.9)}
function begin(){mode='play';applyBuilt();setAura(false);soul.visible=false;soul.scale.setScalar(1);$('cap').hidden=$('skip').hidden=true;$('title').hidden=true;$('hud').hidden=$('play').hidden=false;hero.g.rotation.set(0,0,0);hero.pos.set(state.x,ground(state.x),state.z);hero.rank=state.step;hero.max=100*power(state.step);hero.hp=hero.max;yaw=0;revive(state.x,state.z);
 if(!state.started){state.started=true;say('Elder Mok: "You... you are breathing again?"',6)}save()}
/* ---------- combat: a blow only counts when the blade or fist actually touches ---------- */
function attack(a){if(a.cool>0||a.stun>0||a.down>0)return;a.swing=.001;a.cool=a.armed?.75:.45;a.hit.clear()}
const tipAt=V(),handAt=V(),probe=V();
function touches(a,b){a.g.updateMatrixWorld(true);if(a.armed){a.tip.getWorldPosition(tipAt);a.sword.getWorldPosition(handAt)}else{a.arms[1].localToWorld(handAt.set(0,-.55,0));a.arms[1].localToWorld(tipAt.set(0,-.85,0))}
 for(let i=0;i<=5;i++){probe.lerpVectors(handAt,tipAt,i/5);if(Math.hypot(probe.x-b.pos.x,probe.z-b.pos.z)<.52&&probe.y-b.pos.y>.2&&probe.y-b.pos.y<2.3)return true}
 const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d=Math.hypot(dx,dz),off=Math.atan2(-dx,-dz)-a.face;return d<(a.armed?2.1:1.45)&&Math.abs(b.pos.y-a.pos.y)<1.6&&Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<1}
function strike(a,targets){for(const b of targets){if(b===a||b.down>0||a.hit.has(b)||!touches(a,b))continue;a.hit.add(b);const facing=Math.abs(Math.atan2(Math.sin(b.face-a.face-Math.PI),Math.cos(b.face-a.face-Math.PI)))<1.1,blocked=b.block&&facing;
 let dmg=(a.armed?15:8)*power(a.rank)/Math.sqrt(power(b.rank))*(blocked?.15:1);if(a===hero){const art=a.armed?'sword':'fist';dmg*=(1+Math.min(1,(state[art]||0)/200))*(auraOn&&state.qi>0&&state.step>=3?1.4+(state.step>>2)*.25:1)*(1+(boon('flame')?.5:0)+(state.pact||0)*.03)*(EX.skillPower?.()||1)*(a.armed?(EX.forgePower?.()||1):1);state[art]=(state[art]||0)+1}if(sparring&&(a===rival||b===rival))dmg*=.5;if(b.yielded){if(a===hero){execute(b);return}continue}if(b===hero&&auraOn&&state.qi>0){const soak=Math.min(state.qi,dmg*.4);state.qi-=soak;dmg=Math.max(0,dmg-soak/.4)}if(b!==hero&&(b.rank|0)>=12){if(b.sh===undefined||clock-b.shT>8)b.sh=b.max*.5;b.shT=clock;const s=Math.min(b.sh,dmg);b.sh-=s;dmg-=s;if(s>0)spark(b,'#9fe8ff')}b.hp-=dmg;if(b.enemy&&!b.boss&&a===hero&&b.hp<b.max*.3&&!b.asked){b.asked=true;if(Math.random()<.6){yields(b);continue}}b.stun=blocked?.05:.28;const push=V(b.pos.x-a.pos.x,0,b.pos.z-a.pos.z).setLength(blocked?.15:.4);b.pos.add(push);spark(b,blocked?'#8fd8ff':'#ff3b4f');boom(blocked?.25:.4,blocked?2400:700);
 if(a===hero)gain(blocked?1:4);if(b.hp<=0)fall(b,a)}}
const sparks=[];function spark(b,c){for(let i=0;i<7;i++){const m=put(scene,ball,c,b.pos.x,b.pos.y+1.3,b.pos.z,.07,.07,.07,c);sparks.push({m,v:V(rnd(-3,3),rnd(1,4),rnd(-3,3)),t:.4})}}
/* shame: cut down someone who has admitted defeat and you slide back */
const SHAME=['Honorable','Stained','Cruel','Criminal','Demonic Outlaw'],shameName=()=>SHAME[Math.min(4,state.shame||0)];
function yields(r){r.yielded=true;r.enemy=false;r.foe=null;r.block=false;r.swing=0;r.hp=Math.max(1,r.hp);r.hit.clear();say(r.name+': "I yield! I admit defeat!" Walk away, or strike and carry the shame.',5);setTimeout(()=>{if(r.yielded&&raiders.includes(r)){r.tag.remove();scene.remove(r.g);raiders=raiders.filter(q=>q!==r);gain(15);if(state.dark===1){state.dark=2;say('The Dark Mother: "Good. Come to my stone after dusk."',6)}if(state.shame&&Math.random()<.5)state.shame--;save()}},9000)}
function execute(r){r.yielded=false;state.shame=Math.min(4,(state.shame||0)+1);say(`⚔️ You killed a man who surrendered. Bad karma. Shame: ${shameName()}.`,5);r.tag.remove();scene.remove(r.g);raiders=raiders.filter(q=>q!==r);save()}
function fall(b,by){if(b.rec){EX.fall?.(b,by);return}b.hp=0;b.down=b.enemy?3:5;if(b===rival&&sparring){sparring=false;say(rival.name+': "Enough! You win this one."');gain(40+state.step*8)}else if(b===hero){if(!sparring&&clock-(hero.lost||-99)>60){hero.lost=clock;state.qi=Math.floor((state.qi||0)*.5);if(state.step%4){state.step--;hero.rank=state.step;hero.max=100*power(state.step)}}say(sparring&&by===rival?rival.name+': "Get up. Again, when you are ready."':'You fall... your soul holds on.');sparring=false}else if(b.enemy&&by===hero){gain(25+b.rank*10);const s=3+b.rank*2+(b.boss?60:0),herb=Math.random()<.4||b.boss;state.silver=(state.silver||0)+s;if(herb)state.herbs=(state.herbs||0)+1;say(`${b.name} falls. +${s} silver${herb?', +1 herb':''}`,2.5)}}
/* ---------- moving, collision, AI ---------- */
function step(a,dx,dz){a.pos.x+=dx;a.pos.z+=dz;a.walk+=Math.hypot(dx,dz)*4;a.moved=true}
function separate(all){for(let k=0;k<2;k++)for(let i=0;i<all.length;i++){const a=all[i];for(let j=i+1;j<all.length;j++){const b=all[j];let dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d=Math.hypot(dx,dz);if(d<1&&!a.down&&!b.down){if(d<.001){dx=1;d=1}const p=(1-d)/2/d;a.pos.x-=dx*p;a.pos.z-=dz*p;b.pos.x+=dx*p;b.pos.z+=dz*p}}
 for(const s of solids){const dx=a.pos.x-s.x,dz=a.pos.z-s.z,d=Math.hypot(dx,dz),m=s.r+.4;if(d<m&&d>.001){a.pos.x=s.x+dx/d*m;a.pos.z=s.z+dz/d*m}}
 const dx=a.pos.x-8,d=Math.hypot(dx,a.pos.z),onRoad=a.pos.x>44&&Math.abs(a.pos.z-roadZ(a.pos.x))<5;if(d>44.3&&a.pos.x<54&&!onRoad){a.pos.x=8+dx/d*44.3;a.pos.z*=44.3/d}
 if(a.pos.x>=54&&a.pos.x<=108){const r=roadZ(a.pos.x);if(a.pos.x>100&&Math.abs(a.pos.z-r)>8){a.pos.x=108.1;continue}a.pos.z=clamp(a.pos.z,r-3.2,r+3.2)}else if(a.pos.x>108){a.pos.x=Math.min(a.pos.x,330);a.pos.z=clamp(a.pos.z,-130,130)}}}
const rings=new WeakMap();
function fight(n,foe,dt,crowd){const dx=foe.pos.x-n.pos.x,dz=foe.pos.z-n.pos.z,d=Math.hypot(dx,dz),reach=n.armed?1.55:.95;n.face=Math.atan2(-dx,-dz);
 // surround: everyone on the same target takes a slot; two strike while the rest circle
 let rg=rings.get(foe);if(!rg)rings.set(foe,rg=new Map());rg.set(n,clock);for(const [o,t] of rg)if(clock-t>.4||o.down>0)rg.delete(o);const list=[...rg.keys()],mine=Math.max(0,list.indexOf(n)),num=list.length,turn=Math.floor(clock/1.3),mineTurn=num<3||(mine-turn%num+num)%num<2,hold=mineTurn?reach*.9:3.4+(mine%3)*.5,
 ang=num<2?Math.atan2(-dz,-dx):mine/num*6.283+clock*.35,gx=foe.pos.x+Math.cos(ang)*hold,gz=foe.pos.z+Math.sin(ang)*hold,gd=Math.hypot(gx-n.pos.x,gz-n.pos.z);
 n.block=foe.swing>0&&foe.swing<.5&&d<2.6&&Math.sin(foe.cool*37+n.rank*5+mine)>.45&&!n.swing;
 if(gd>.25&&n.stun<=0)step(n,(gx-n.pos.x)/gd*Math.min(gd,3.4*dt),(gz-n.pos.z)/gd*Math.min(gd,3.4*dt));else if(mineTurn&&d<reach+.35&&!n.block&&Math.random()<dt*2.6)attack(n)}
function pose(a,dt){a.cool=Math.max(0,a.cool-dt);a.stun=Math.max(0,a.stun-dt);const m=a.moved?Math.sin(a.walk)*.75:0;a.moved=false;a.legs[0].rotation.x=m;a.legs[1].rotation.x=-m;a.arms[0].rotation.set(-m*.6,0,0);a.arms[1].rotation.set(a.foe?.5:m*.6,0,0);
 if(a.swing){a.swing+=dt*(a.armed?2.6:3.8);const u=a.swing;
  if(a.armed)a.arms[1].rotation.set(u<.3?1.57+u*3:1.57-(u-.3)*1.1,u<.3?-1.2:-1.2+clamp((u-.3)/.45,0,1)*2.2,0);else a.arms[1].rotation.set(u<.25?.4:1.55,0,u<.25?0:-.45);
  if(a.swing>=1)a.swing=0}
 if(a.block){a.arms[0].rotation.set(1.9,0,.6);a.arms[1].rotation.set(1.6,.9,0)}
 if(a.working){a.arms[1].rotation.set(1.5+Math.sin(clock*9+a.pos.x)*.9,0,0)}if(a.yielded){a.arms[0].rotation.set(2.8,0,0);a.arms[1].rotation.set(2.8,0,0)}a.g.rotation.set(0,a.face,0);a.body.rotation.x=a.stun>0?.18:0;
 if(a.down>0){a.down-=dt;a.g.rotation.x=-1.5;a.pos.y=ground(a.pos.x)+.2;if(a.down<=0){a.pos.y=ground(a.pos.x);if(a.undead){a.down=.5;return}if(a.enemy){a.tag.remove();scene.remove(a.g);raiders=raiders.filter(r=>r!==a)}else{a.hp=a.max;if(a===hero)revive(-3,13)}}}}
/* ---------- camps down the mountain, each stronger than the last ---------- */
const CAMPS=[{x:66,n:2,rank:1,name:'Road Bandit'},{x:86,n:3,rank:4,name:'Pass Raider'},{x:118,n:4,rank:7,name:'Valley Wolf'},{x:150,n:1,rank:11,name:'Bandit Chief',boss:true}];
function camps(){if(!MISSIONS[state.mission||0]){if(raiders.some(r=>r.camp!==undefined&&!r.boss))raiders=raiders.filter(r=>{if(r.camp===undefined)return true;r.tag.remove();scene.remove(r.g);return false});return}const day=Math.floor(state.time/DAY);CAMPS.forEach((c,i)=>{if(c.boss)return;const done=(state.cleared||={})[i];if(c.live){if(!raiders.some(r=>r.camp===i)){c.live=false;state.cleared[i]=day+1;say(c.boss?'The Bandit Chief is dead. The road is free!':c.name+' camp cleared. Stronger ones wait below.',5);save()}}else if((!done||day>=done)&&Math.abs(hero.pos.x-c.x)<13){c.live=true;for(let k=0;k<c.n;k++){const r=person(c.boss?'#5a1020':'#2a2226',c.name),x=c.x+4+k*1.6;r.pos.set(x,ground(x),x<108?roadZ(x)+(k%2?1.5:-1.5):(k-2)*3);r.rank=c.rank;r.max=(c.boss?220:55)*power(c.rank);r.hp=r.max;r.enemy=true;r.camp=i;r.boss=c.boss;if(c.boss)r.g.scale.setScalar(1.25);raiders.push(r)}say(c.name+'s · '+rankName(c.rank),3)}})}
/* ---------- aura ---------- */
let auraOn=false;const aura=new T.Mesh(ball,new T.MeshBasicMaterial({color:'#6fd8ff',transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending}));aura.visible=false;scene.add(aura);
function setAura(on){auraOn=on;aura.visible=on;$('aura').textContent=on?'Aura ON':'Aura'}
$('aura').onpointerdown=()=>{sound();setAura(!auraOn);if(auraOn){boom(.5,900);say('Your qi bursts outward.',1.5)}};
/* ---------- menu ---------- */
function openMenu(tab='Character'){shut();mode='menu';keys={};joy={x:0,y:0};meditating=false;const m=$('menu');m.hidden=false;m.replaceChildren();const nav=document.createElement('nav'),body=document.createElement('div');m.append(nav,body);
 const btn=(to,text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;to.append(b);return b},line=t=>{const p=document.createElement('p');p.textContent=t;body.append(p)};
 for(const t of ['Character','Inventory','Martial Arts','Forge','Map'])btn(nav,t,()=>openMenu(t));btn(nav,'▶ Resume',()=>{m.hidden=true;mode='play'});btn(nav,'Player account',()=>{$('accountDialog').showModal()});btn(nav,'Save & leave',()=>{save();location.href='index.html'});
 if(tab==='Character'){line(rankName(state.step));line(`HP ${Math.ceil(hero.hp)} / ${Math.ceil(hero.max)}`);line(`Qi ${Math.floor(state.qi)} / ${need(state.step)}`);line(`Day ${Math.floor(state.time/DAY)+1} · Homes rebuilt ${(state.built||[]).length} / 6`)}
 if(tab==='Inventory'){line(`Silver: ${state.silver||0}`);line(`Healing herbs: ${state.herbs||0}`);line('Iron sword (equip with the Sword/Fists button)');if(state.herbs)btn(body,'Use a herb',()=>{state.herbs--;hero.hp=Math.min(hero.max,hero.hp+hero.max*.5);save();openMenu(tab)})}
 if(tab==='Forge'){line('Bae & Sons · Craft and temper weapons. Gather ore and timber around the Ash Village smithy.');btn(body,'View smithy',()=>{m.hidden=true;mode='play';QI.forge?.show()})}
 if(tab==='Martial Arts'){for(const [k,n] of [['sword','Village Sword'],['fist','Village Fist']])line(`${n} · mastery ${Math.min(100,Math.floor((state[k]||0)/2))}%`);line('Qi Aura · +40% damage, takes less harm, burns qi')}
 EX.menuExtra?.(tab,body,btn,line,()=>{m.hidden=true;mode='play'},()=>openMenu(tab));
 if(tab==='Map'&&QI.islandMap){line('Inspect the live island, factions and settlements.');btn(body,'Open full island map',()=>{m.hidden=true;mode='play';QI.islandMap()})}else if(tab==='Map'){const c=document.createElement('canvas');c.width=520;c.height=240;body.append(c);const g=c.getContext('2d'),X=x=>(x+40)*2.25+4,Z=z=>120+z*2.25;g.fillStyle='#14304a';g.fillRect(0,0,520,240);g.fillStyle='#3f5232';g.beginPath();g.arc(X(8),Z(0),100,0,7);g.fill();g.fillRect(X(108),Z(-45),175,200);g.strokeStyle='#c9a96a';g.lineWidth=6;g.beginPath();for(let x=48;x<=112;x+=2)g.lineTo(X(x),Z(roadZ(x)));g.stroke();g.font='12px sans-serif';g.textAlign='center';const dot=(x,z,col,t)=>{g.fillStyle=col;g.beginPath();g.arc(X(x),Z(z),5,0,7);g.fill();g.fillStyle='#fff';g.fillText(t,X(x),Z(z)-9)};dot(0,0,'#ffd34d','Ash Village');CAMPS.forEach((k,i)=>dot(k.x,k.x<108?roadZ(k.x):0,state.cleared?.[i]?'#666':'#e2495a',k.boss?'Chief':'Camp '+(i+1)));dot(hero.pos.x,hero.pos.z,'#4fc8ff','You')}}
$('menuBtn').onclick=()=>openMenu();
/* ---------- rebuilding the village ---------- */
function repair(h,i){scene.remove(h.g,...h.flames,...h.puffs);for(const f of h.flames)fires.splice(fires.indexOf(f),1);for(const p of h.puffs)smoke.splice(smoke.indexOf(p),1);hut(h.x,h.z,h.turn,false);h.done=true}
function applyBuilt(){for(const i of state.built||[])if(huts[i]&&!huts[i].done)repair(huts[i],i)}
function work(n,k,dt){const open=huts.filter(h=>!h.done);if(!open.length)return false;const h=open[k%open.length],x=h.x+Math.sin(h.turn)*2.4,z=h.z+Math.cos(h.turn)*2.4,d=Math.hypot(x-n.pos.x,z-n.pos.z);
 if(d>1.3){const s=Math.min(d,1.8*dt);step(n,(x-n.pos.x)/d*s,(z-n.pos.z)/d*s);n.face=Math.atan2(n.pos.x-x,n.pos.z-z)}else{n.face=Math.atan2(n.pos.x-h.x,n.pos.z-h.z);n.working=true;h.prog+=dt;if(h.prog>35){const i=huts.indexOf(h);(state.built||=[]).push(i);repair(h,i);say(n.name+' finished rebuilding a home!',3);save()}}return true}
/* ---------- village life: daily schedule, cultivation, sparring ---------- */
const SLOTS=[[.12,'train','spar'],[.45,'build','train'],[.62,'cultivate','help'],[.74,'spar','train'],[.86,'help','build'],[1,'sleep','sleep']];
function sync(n,i){if(n.of===state)return;n.of=state;const v=(state.vil||={})[i];n.base??=n.rank;n.rank=v?v[0]:n.base;n.qi=v?v[1]:0;n.max=100*power(n.rank);n.hp=n.max}
function grow(n,i,q){n.qi+=q;if(n.rank<maxStep&&n.qi>=need(n.rank)){n.qi-=need(n.rank);n.rank++;n.max=100*power(n.rank);n.hp=n.max;say(n.name+' broke through: '+rankName(n.rank),3)}state.vil[i]=[n.rank,Math.round(n.qi)]}
function goTo(n,x,z,dt,v=1.8){const d=Math.hypot(x-n.pos.x,z-n.pos.z);if(d<.35)return true;const k=Math.min(d,v*dt)/d;step(n,(x-n.pos.x)*k,(z-n.pos.z)*k);n.face=Math.atan2(n.pos.x-x,n.pos.z-z);return false}
function arm(n,on){n.armed=on||n===hwan;n.sword.visible=n.armed}
function live(n,i,dt){const t=(state.time%DAY)/DAY,[,main,side]=SLOTS.find(s=>t<s[0]);
 // the side task takes over for a third of every minute, so a task moves between primary and secondary
 let job=(state.time+i*13)%60>40?side:main;if(job==='build'&&!huts.some(h=>!h.done))job='train';
 n.job=job;arm(n,job==='spar');n.hp=Math.min(n.max,n.hp+dt*(job==='sleep'?8:2));const h=n.home;
 if(job==='build'){n.task='Rebuilding homes';work(n,i,dt);grow(n,i,dt*.3)}
 else if(job==='sleep'){n.task='Sleeping';if(goTo(n,h.x,h.z,dt))n.act='sleep'}
 else if(job==='train'){n.task='Push-ups';if(goTo(n,h.x,h.z,dt)){n.act='pushup';grow(n,i,dt*.8)}}
 else if(job==='cultivate'){n.task='Cultivating';if(goTo(n,h.x,h.z,dt)){n.act='sit';grow(n,i,dt*2)}}
 else if(job==='spar'){const m=folk[i^1];if(m&&!m.down){n.task='Sparring '+m.name;const mid=(h.x+m.home.x)/2,mz=(h.z+m.home.z)/2;if(goTo(n,mid+(i%2?.8:-.8),mz,dt)){n.face=Math.atan2(n.pos.x-m.pos.x,n.pos.z-m.pos.z);if(!n.cool&&Math.random()<dt*1.5)attack(n);grow(n,i,dt*1.2)}}else{n.task='Sword forms';if(goTo(n,h.x,h.z,dt)){arm(n,true);if(!n.cool)attack(n);grow(n,i,dt)}}}
 else{const m=folk[(i+1)%folk.length];n.task='Helping '+m.name;if(goTo(n,m.pos.x+1.1,m.pos.z+.6,dt)){n.face=Math.atan2(n.pos.x-m.pos.x,n.pos.z-m.pos.z);n.act='sit';grow(m,(i+1)%folk.length,dt*.8);grow(n,i,dt*.6)}}}
function stance(n){const b=n.body;if(n.act==='pushup'){b.rotation.x=-1.4;b.position.y=.3+Math.sin(clock*5)*.14;for(const a of n.arms)a.rotation.x=1.4}else if(n.act==='sleep'){b.rotation.x=1.5;b.position.y=.25}else if(n.act==='sit')b.position.y=-.45}
/* ---------- controls ---------- */
let yaw=0,pitch=.38,joy={x:0,y:0},keys={},look=null,stickId=null;
const stick=$('stick'),knob=stick.firstElementChild;
function moveStick(e){const r=stick.getBoundingClientRect(),x=e.clientX-r.left-58,y=e.clientY-r.top-58,k=Math.min(1,46/Math.max(1,Math.hypot(x,y)));joy={x:x*k/46,y:y*k/46};knob.style.transform=`translate(${x*k}px,${y*k}px)`}
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)};stick.onpointermove=e=>{if(e.pointerId===stickId)moveStick(e)};stick.onpointerup=stick.onpointercancel=()=>{stickId=null;joy={x:0,y:0};knob.style.transform=''};
renderer.domElement.onpointerdown=e=>{look=[e.pointerId,e.clientX,e.clientY];sound()};addEventListener('pointermove',e=>{if(look?.[0]!==e.pointerId)return;yaw-=(e.clientX-look[1])*.006;pitch=clamp(pitch+(e.clientY-look[2])*.004,.08,1.1);look=[e.pointerId,e.clientX,e.clientY]});addEventListener('pointerup',e=>{if(look?.[0]===e.pointerId)look=null});
const nearest=()=>folk.filter(n=>n.pos.distanceTo(hero.pos)<3.2).sort((a,b)=>a.pos.distanceTo(hero.pos)-b.pos.distanceTo(hero.pos))[0];
const chatBox=document.createElement('div');chatBox.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;width:min(440px,92vw);max-height:92vh;overflow:auto;background:#101318f2;border:2px solid #ffd34d;border-radius:14px;padding:12px;color:#fff;font:600 14px system-ui;display:none';document.body.append(chatBox);
const shut=()=>chatBox.style.display='none';
function chat(n,text){chatBox.replaceChildren();chatBox.style.display='block';const h=document.createElement('div');h.textContent=`${n.name} (${rankName(n.rank)}): "${text}"`;chatBox.append(h);
 const opt=(label,f)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='display:block;width:100%;margin-top:7px;min-height:40px;border-radius:9px;border:1px solid #fff5;background:#1d222c;color:#fff;font:700 14px system-ui';b.onclick=f;chatBox.append(b)};
 const day=Math.floor(state.time/DAY),m=MISSIONS[state.mission||0],bad=(state.shame||0)>1;
 if(!state.accepted&&m)opt('📜 Give me a mission',()=>{if(!m)return chat(n,'You have done all we could ask.');state.accepted=true;save();chat(n,m[1]+'. Follow the gold lights. Come back alive.')});
 opt('🌑 Tell me of the Dark Mother',()=>chat(n,darkHint()));
 opt('Who are you?',()=>chat(n,`I am ${n.name}. ${n.task?'Today I am '+n.task.toLowerCase()+'.':'I keep this village alive.'}`));
 opt('What should I do?',()=>chat(n,m?`${m[1]}. Follow the gold lights down the road.`:'The road is free. Grow stronger.'));
 opt('Tell me about the raiders',()=>chat(n,'They hold camps down the mountain, each stronger than the last. Some will yield. A yielded man is not yours to kill.'));
 opt('Share a meal (5 silver)',()=>{if((state.silver||0)<5)return chat(n,'You have no silver, child.');state.silver-=5;hero.hp=hero.max;n.bond=(n.bond||0)+1;save();chat(n,'Eat. You look better already.')});
 opt('Train with me',()=>{shut();rival=n;sparring=true;arm(n,true);n.hp=n.max;say(n.name+': "Guard up!"')});
 opt('Teach me',()=>{const l=(state.lessons||={});if(bad)return chat(n,'I do not teach a criminal.');if(l[n.name]===day)return chat(n,'Enough for today. Come tomorrow.');l[n.name]=day;gain(20+(n.bond||0)*5);save();chat(n,'Breathe low. Let the qi settle. Good.')});
 for(const [l,f] of EX.chatOpts?.(n)||[])opt(l,()=>{shut();f()});
 opt('Goodbye',shut)}
const press={attack:()=>{meditating=false;attack(hero)},talk:()=>{if(atAltar())return altarTalk();const n=nearest();if(EX.talk?.(n))return;if(!n)return say('No one is close enough to hear you.',2);n.face=Math.atan2(n.pos.x-hero.pos.x,n.pos.z-hero.pos.z);chat(n,n.line)},
 meditate:()=>{meditating=!meditating;say(meditating?'You sit and draw in qi. Move to stop.':'You rise.',2)},weapon:()=>{hero.armed=!hero.armed;hero.sword.visible=hero.armed;$('weapon').textContent=hero.armed?'Sword':'Fists'},
 spar:()=>{if(sparring){sparring=false;rival.block=false;return say(rival.name+' lowers their guard.')}const n=folk.filter(f=>!f.down&&!f.hurtIn&&f.pos.distanceTo(hero.pos)<12).sort((a,b)=>a.pos.distanceTo(hero.pos)-b.pos.distanceTo(hero.pos))[0];if(!n||n.down)return say('Walk up to any villager to spar.',2.5);rival=n;sparring=true;arm(n,true);n.hp=n.max;say(n.name+': "Guard up!"')}};
for(const k of ['attack','talk','meditate','weapon','spar'])$(k).onpointerdown=press[k];
$('block').onpointerdown=()=>keys.k=true;$('block').onpointerup=$('block').onpointercancel=$('block').onpointerleave=()=>keys.k=false;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(mode==='play'){if(k==='j')press.attack();if(k==='e')press.talk()}});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
$('new').onclick=()=>{if(load()){if(!confirm('Start over? Your QI Cube save will be replaced.'))return;try{localStorage.setItem('qicube-save-backup',JSON.stringify(load()));localStorage.setItem('qicube-save',JSON.stringify({...newState(),savedAt:Date.now()}));sessionStorage.setItem('qicube-start-over','1')}catch{}window.QICubeAccount?.newJourney?.();return location.reload()}state=newState();startCut()};
$('cont').hidden=!load();$('cont').onclick=()=>{const data=load();if(!data)return say('No saved journey found.');state={...state,...data,step:clamp(Math.floor(data.step),0,maxStep),qi:Math.max(0,Number(data.qi)||0),x:Number.isFinite(data.x)?data.x:-3,z:Number.isFinite(data.z)?data.z:13};sound();begin()};$('skip').onclick=begin;
/* ---------- main loop ---------- */
/* safe spawn: clear of walls and enemies, with a few seconds of protection */
let safeT=0,stuckT=0;const clearAt=(x,z)=>!solids.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+.8)&&!raiders.some(r=>!r.down&&Math.hypot(x-r.pos.x,z-r.pos.z)<10);
function safeSpawn(x=-3,z=13){for(let r=0;r<24;r+=1.5)for(let a=0;a<6.28;a+=.5){const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(clearAt(px,pz)&&(px>52||Math.hypot(px-8,pz)<43))return[px,pz]}return[x,z]}
function revive(x,z){const [px,pz]=safeSpawn(x,z);hero.pos.set(px,ground(px),pz);hero.down=0;hero.stun=0;hero.cool=0;hero.swing=0;hero.g.rotation.set(0,hero.face||0,0);keys={};joy={x:0,y:0};stickId=null;knob.style.transform='';safeT=6}
stick.style.touchAction=renderer.domElement.style.touchAction='none';stick.addEventListener('lostpointercapture',()=>{stickId=null;joy={x:0,y:0};knob.style.transform=''});addEventListener('blur',()=>{keys={};joy={x:0,y:0}});
/* expeditions: one mission at a time, further down the mountain each time */
const MISSIONS=[['Elder Mok','Clear the Road Bandit camp',0,30],['Seo Rin','Break the Pass Raiders',1,60],['Elder Mok','Hunt the Valley Wolves',2,110],['Guard Hwan','Kill or humble the Bandit Chief',3,250]];
function missionLine(){const m=MISSIONS[state.mission||0];if(!m)return'All expeditions complete';if(!state.accepted)return'📜 Talk to a villager: Give me a mission';return `📜 ${m[1]} (${Math.max(0,Math.round(CAMPS[m[2]].x-hero.pos.x))}m down)`}
function missionTick(){const m=MISSIONS[state.mission||0];if(!m||!state.accepted||state.cleared?.[m[2]]===undefined)return;state.mission=(state.mission||0)+1;state.accepted=true;state.silver=(state.silver||0)+m[3];gain(m[3]);const n=MISSIONS[state.mission];say(`Mission complete: +${m[3]} silver and qi.`+(n?` ${n[0]}: "${n[1]}."`:' The mountain is yours.'),7);save()}
const trail=[...Array(24)].map(()=>{const m=new T.Mesh(ball,new T.MeshBasicMaterial({color:'#ffd34d'}));m.scale.setScalar(.2);m.visible=false;scene.add(m);return m}),beam=new T.Mesh(new T.CylinderGeometry(.7,.7,50,10,1,true),new T.MeshBasicMaterial({color:'#ffd34d',transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide,fog:false}));scene.add(beam);
function guide(){const m=MISSIONS[state.mission||0],c=m&&state.accepted&&CAMPS[m[2]];beam.visible=!!c;trail.forEach(d=>d.visible=false);if(!c)return;const cz=roadZ(c.x);beam.position.set(c.x,ground(c.x)+25,cz);let x=hero.pos.x,z=hero.pos.z;
 for(let i=0;i<trail.length;i++){const tx=x<50?52:Math.min(c.x,x+3),tz=x<50?0:roadZ(tx),dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);if(d<.5&&x>=c.x-.5)break;const k=Math.min(1,2.6/(d||1));x+=dx*k;z+=dz*k;if(x>49&&x<52&&d<3)x=52;const o=trail[i];o.position.set(x,ground(x)+.45+Math.sin(clock*5-i*.7)*.15,z);o.visible=true}}
const fixBtn=document.createElement('button');fixBtn.textContent='🔨 Fix';fixBtn.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:4;min-width:130px;min-height:48px';fixBtn.hidden=true;document.body.append(fixBtn);
const nearHut=()=>huts.find(h=>!h.done&&Math.hypot(h.x-hero.pos.x,h.z-hero.pos.z)<5.5);
fixBtn.onclick=()=>{const h=nearHut();if(!h)return;h.prog+=4;hero.swing=.001;boom(.2);if(h.prog>35){(state.built||=[]).push(huts.indexOf(h));repair(h,huts.indexOf(h));gain(30);say('You rebuilt a home!',3);save()}else say(`Rebuilding… ${Math.min(99,Math.round(h.prog/35*100))}%`,1.5)};
/* the wounded get carried indoors and patched up */
function care(dt){const home=huts[0];for(const n of folk){const floor=Math.round(100*power(state.step)*1.2);if(n.max<floor&&!(sparring&&n===rival)){n.max=floor;n.hp=floor}
  if(!(sparring&&n===rival)&&!n.hurtIn&&n.hp<n.max*.35&&home){n.hurtIn={t:12,in:false};n.helper=folk.find(f=>f!==n&&!f.down&&!f.hurtIn&&!f.helping);if(n.helper)n.helper.helping=n;say(n.name+' is badly hurt! Getting them inside.',3)}
  const w=n.hurtIn;if(!w){if(!n.down&&!n.foe)n.hp=Math.min(n.max,n.hp+dt*6);continue}const h=n.helper;
  if(!w.in){const dx=home.x-n.pos.x,dz=home.z+2.5-n.pos.z,d=Math.hypot(dx,dz);if(d<1.2||(w.go=(w.go||0)+dt)>10){w.in=true;n.g.visible=false;if(h){h.helping=null;n.helper=null}}else if(!h||h.pos.distanceTo(n.pos)<1.8){const v=Math.min(d,2.2*dt);step(n,dx/d*v,dz/d*v);if(h){h.pos.set(n.pos.x+.8,h.pos.y,n.pos.z+.3)}}else{const ex=n.pos.x-h.pos.x,ez=n.pos.z-h.pos.z,e=Math.hypot(ex,ez);step(h,ex/e*4*dt,ez/e*4*dt);h.face=Math.atan2(-ex,-ez)}}
  else if((w.t-=dt)<0){n.hurtIn=null;n.g.visible=true;n.hp=n.max;say(n.name+' is patched up.',3)}}}
/* the Dark Mother: three trials, then her gift is yours */
const altar=new T.Group();put(altar,unit,'#141018',0,.6,0,2,1.2,2);put(altar,ball,'#8b3cff',0,2,0,.45,.45,.45,'#6a1fd0');altar.position.set(-24,0,-6);scene.add(altar);
const atAltar=()=>Math.hypot(hero.pos.x+24,hero.pos.z+6)<4.5,night=()=>(state.time%DAY)/DAY>.6;
function darkHint(){const d=state.dark||0;return['Behind the village stands a black stone. Sit and meditate beside it.','She heard you. Now spare a man who yields. Walk away from him.','Return to the stone after dusk and meditate.','Her gift is yours. Use Void Palm.'][d]}
let sat=0;const voidBtn=document.createElement('button');voidBtn.textContent='🌑 Void Palm';voidBtn.style.cssText='position:fixed;right:10px;top:40%;z-index:4;min-height:48px';voidBtn.hidden=true;document.body.append(voidBtn);
voidBtn.onclick=()=>{if(state.qi<25)return say('You need 25 qi.',2);state.qi-=25;boom(1);flash=1;let n=0;for(const r of [...raiders,...EX.actors]){if(r.down>0||r.yielded||!(r.enemy||r.rec&&(r.rec.side==='bandit'||r.rec.side==='mainland'))||r.pos.distanceTo(hero.pos)>16)continue;n++;r.hp-=60*power(state.step);r.stun=1.5;spark(r,'#8b3cff');if(r.hp<=0){r.hp=0;fall(r,hero)}}say(n?`Void Palm strikes ${n}.`:'Void Palm: no enemy within reach.',2)};
function dark(dt){const d=state.dark||0;altar.children[1].position.y=2+Math.sin(clock*2)*.2;voidBtn.hidden=d<3;
 if((d===0||(d===2&&night()))&&meditating&&atAltar()){if((sat+=dt)>6){sat=0;state.dark=d+1;save();say(d?'The Dark Mother: "Then take my hand." You learned Void Palm!':'A voice: "Child. Show me mercy is not weakness. Spare one who yields."',7)}}else sat=0}
const boon=k=>(state.boons?.[k]||0)>state.time;
function altarTalk(){if((state.dark||0)<3)return chat({name:'Black Stone',rank:maxStep},darkHint());const day=Math.floor(state.time/DAY);
 chatBox.replaceChildren();chatBox.style.display='block';const h=document.createElement('div');h.textContent=`The Dark Mother: "My champion. What do you need?"  (one of each blessing per day)`;chatBox.append(h);
 const opt=(label,f)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='display:block;width:100%;margin-top:7px;min-height:40px;border-radius:9px;border:1px solid #b07cff88;background:#1d142c;color:#fff;font:700 14px system-ui';b.onclick=()=>{shut();f()};chatBox.append(b)};
 const bless=(k,label,f)=>opt(label,()=>{const u=(state.blessed||={});if(u[k]===day)return say('She has given that today. Return tomorrow.');u[k]=day;f();boom(.8);save()}),timed=(k,msg)=>()=>{(state.boons||={})[k]=state.time+300;say(msg,5)};
 bless('flame','🔥 Black Flame: +50% damage, 5 min',timed('flame','Her flame coats your hands.'));
 bless('breath','🌀 Devouring Breath: triple qi from meditating, 5 min',timed('breath','Your breath drinks the night.'));
 bless('step','👣 Shadow Step: move faster, 5 min',timed('step','Your feet leave no weight.'));
 bless('life','❤ Restore: full health and qi',()=>{hero.hp=hero.max;state.qi=Math.max(state.qi,need(state.step));say('You are made whole.')});
 opt(`⛓ Deepen the pact: +3% damage forever (${40+(state.pact||0)*20} silver)`,()=>{const c=40+(state.pact||0)*20;if((state.silver||0)<c)return say(`The pact needs ${c} silver.`);state.silver-=c;state.pact=(state.pact||0)+1;boom(1);save();say(`Pact ${state.pact}: your blows grow heavier.`,5)});
 opt('Leave',()=>{})}
function play(dt){state.time+=dt;missionTick();guide();care(dt);dark(dt);fixBtn.hidden=!nearHut();if(safeT>0){safeT-=dt;hero.hp=hero.max}
 let x=joy.x+(keys.d?1:0)-(keys.a?1:0),y=joy.y+(keys.s?1:0)-(keys.w?1:0);const len=Math.hypot(x,y);hero.block=!!keys.k&&!hero.down;
 if(len>.12&&!hero.down&&hero.stun<=0){meditating=false;const k=Math.min(1,len)/len,s=(hero.block?2:4.8)*(boon('step')?1.4:1)*(QI.boost?.()||1)*dt*k,dx=(x*Math.cos(yaw)+y*Math.sin(yaw))*s,dz=(y*Math.cos(yaw)-x*Math.sin(yaw))*s;step(hero,dx,dz);const ox=hero.pos.x,oz=hero.pos.z;separate([hero]);/* stuck against something: slide, then pop free */if(Math.hypot(hero.pos.x-ox+dx,hero.pos.z-oz+dz)<s*.15){stuckT+=dt;step(hero,-dz,dx);if(stuckT>1){stuckT=0;const [px,pz]=safeSpawn(hero.pos.x,hero.pos.z);hero.pos.set(px,ground(px),pz)}}else stuckT=0;if(!hero.swing)hero.face=Math.atan2(-dx,-dz)}
 if(meditating){gain(dt*(4+state.step*.6)*(boon('breath')?3:1));hero.hp=Math.min(hero.max,hero.hp+dt*8);hero.body.position.y=-.45}else hero.body.position.y=0;
 if((state.raid-=dt)<0&&!raiders.length&&state.time>DAY){state.raid=600;spawnRaiders()}
 camps();if(auraOn){state.qi=Math.max(0,state.qi-dt*2);if(state.qi===0)setAura(false);aura.position.set(hero.pos.x,hero.pos.y+1.1,hero.pos.z);aura.scale.set(.9+Math.sin(clock*9)*.06,1.45+Math.sin(clock*7)*.08,.9)}
 const foes=raiders.filter(r=>!r.down&&!r.yielded),yielded=raiders.filter(r=>r.yielded);for(const r of yielded){r.body.position.y=-.45;r.arms[0].rotation.x=r.arms[1].rotation.x=2.8}folk.forEach(sync);const bad=foes.concat(EX.actors.filter(a=>a.rec&&(a.rec.side==='bandit'||a.rec.side==='mainland')&&!a.rec.yielded&&!a.rec.dead&&!(a.down>0)));const alarm=foes.some(r=>r.pos.x<50);for(const n of folk){n.act='';n.body.rotation.x=0;n.body.position.y=0;n.defend=!n.away&&(alarm||bad.some(r=>r.pos.distanceTo(n.pos)<18));if(n.defend){arm(n,true);n.task='Defending the village'}}const friends=[hero,...folk.filter(n=>n===hwan||n.defend)].filter(a=>!a.down&&!a.away);
 // a swing turns toward the closest opponent, so a committed blow lands on them
 const opp=foes.concat(EX.targets(hero).filter(r=>r.hp>0&&!r.yielded&&!r.rec?.yielded),sparring?[rival]:[]).filter(a=>a.pos.distanceTo(hero.pos)<3).sort((a,b)=>a.pos.distanceTo(hero.pos)-b.pos.distanceTo(hero.pos))[0];hero.foe=opp||null;if(opp&&(hero.swing||hero.block))hero.face=Math.atan2(hero.pos.x-opp.pos.x,hero.pos.z-opp.pos.z);
 if(sparring&&(!rival||!rival.pos||rival.rec&&!EX.actors.includes(rival)))sparring=false;
 const claims=new Map(),go=(n,f)=>{n.foe=f;const c=claims.get(f)||[];claims.set(f,c);c.push(n);if(f&&!n.down)fight(n,f,dt,c)};
 for(const r of foes){const t=friends.slice().sort((a,b)=>a.pos.distanceTo(r.pos)-b.pos.distanceTo(r.pos))[0];if(r.camp===undefined||(t&&t.pos.distanceTo(r.pos)<(raiders.some(o=>o.camp===r.camp&&o.hp<o.max&&o.pos.distanceTo(r.pos)<30)?40:7)))go(r,t);else if(t&&!r.hailed&&t===hero&&r.pos.distanceTo(hero.pos)<18){r.hailed=true;say(r.name+': "Stop there! State your business on our road."',4)}}
 if(sparring&&rival!==hwan&&!rival.down&&!hero.down)go(rival,hero);if(!hwan.down){const t=sparring&&rival===hwan?(hero.down?null:hero):bad.filter(r=>r.pos.distanceTo(hwan.pos)<20).sort((a,b)=>a.pos.distanceTo(hwan.pos)-b.pos.distanceTo(hwan.pos))[0];if(t)go(hwan,t);else{hwan.foe=null;hwan.block=false}}
 for(const n of folk){if(sparring&&n===rival)continue;if(n!==hwan&&n.defend&&!n.down){const t=bad.slice().sort((a,b)=>a.pos.distanceTo(n.pos)-b.pos.distanceTo(n.pos))[0];if(t&&t.pos.distanceTo(n.pos)<40){n.goap=false;n.cower=false;go(n,t)}else n.foe=null}else if(n!==hwan)n.foe=null}
 folk.forEach((n,i)=>{if(n.away||n.foe||n.down||n.hurtIn||n.helping||n.goap)return;if(EX.order?.(n,dt))return;n.working=false;if(n.pos.distanceTo(hero.pos)<2.2&&len<.12){n.face=Math.atan2(n.pos.x-hero.pos.x,n.pos.z-hero.pos.z);return}live(n,i,dt)});
 for(const f of EX.tick){try{f(dt)}catch(err){console.error(err);if(!window.__err){window.__err=1;say('⚠ Glitch (screenshot this): '+String(err.message||err).slice(0,120),12)}}}
 const all=[hero,...folk,...raiders,...EX.actors];separate(all);for(const a of all){if(!a.down)a.pos.y=ground(a.pos.x);pose(a,dt);if(a.ally)stance(a);a.g.updateMatrixWorld(true)}
 for(const f of EX.after||[]){try{f()}catch(err){console.warn('Qi Cube frame extension:',err)}}
 for(const a of all)if(a.swing>.3&&a.swing<.85&&!a.down)strike(a,a.enemy?friends:a.rec?EX.targets(a):a===hero?(sparring?foes.concat(rival,yielded):foes.concat(yielded)).concat(EX.targets(a)):a===rival&&sparring?[hero]:a.defend||a.ally?foes.concat(EX.foes(a)):a.enemy?friends:[]);
 
 const dist=8,cx=hero.pos.x+Math.sin(yaw)*Math.cos(pitch)*dist,cz=hero.pos.z+Math.cos(yaw)*Math.cos(pitch)*dist;const view=EX.view?.();if(view){camera.position.lerp(view.p,1-Math.exp(-dt*5));camera.lookAt(view.l)}else{camera.position.lerp(V(cx,hero.pos.y+1.5+Math.sin(pitch)*dist,cz),1-Math.exp(-dt*8));camera.lookAt(hero.pos.x,hero.pos.y+1.5,hero.pos.z)}
 $('hud').innerHTML=`<b>${rankName(state.step)}</b><br>⚔️ ${shameName()} ${state.shame||0}<br>HP ${Math.ceil(hero.hp)}<div class="bar"><i style="width:${hero.hp/hero.max*100}%"></i></div>QI ${Math.floor(state.qi)} / ${need(state.step)}<div class="bar"><i id="qiBar" style="width:${Math.min(100,state.qi/need(state.step)*100)}%"></i></div>Day ${Math.floor(state.time/DAY)+1} · v12<br>${missionLine()}`;
 if(Math.floor(state.time/10)!==Math.floor((state.time-dt)/10))save()}
function tags(){for(const n of [...folk,...raiders,...EX.actors]){const p=V(n.pos.x,n.pos.y+2.5,n.pos.z).project(camera),on=mode==='play'&&p.z<1&&n.g.visible&&n.pos.distanceTo(hero.pos)<45;n.tag.hidden=!on;if(!on)continue;n.tag.style.left=(p.x*.5+.5)*innerWidth+'px';n.tag.style.top=(.5-p.y*.5)*innerHeight+'px';n.tag.innerHTML=(n.label?(n.pos.distanceTo(hero.pos)<9?n.label:n.label.split('\n')[0]).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/\n/g,'<br>'):n.name)+(n.ally?`<br><small>${n.task||''}</small>`:'')+(n.hp<n.max?`<div class="bar"><i style="width:${Math.max(0,n.hp/n.max*100)}%"></i></div>`:'')}}
let last=performance.now();
renderer.setAnimationLoop(now=>{const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;try{if(mode==='play')play(dt);else if(mode==='cut')cutTick(dt)}catch(err){console.error(err);if(!window.__err){window.__err=1;say('⚠ Glitch (screenshot this): '+String(err.message||err).slice(0,120),12)}}if(mode!=='play'&&mode!=='cut'&&mode!=='menu'){camera.position.set(-55+Math.sin(clock*.1)*8,16,42);camera.lookAt(0,0,0)}
 for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.t-=dt;s.v.y-=9*dt;s.m.position.addScaledVector(s.v,dt);if(s.t<0){scene.remove(s.m);sparks.splice(i,1)}}
 if(sayT>0&&(sayT-=dt)<=0)$('say').hidden=true;weather(dt);tags();renderer.render(scene,camera);try{EX.post?.()}catch(e){EX.post=null}});
window.QICubeSession={get active(){return mode==='play'||mode==='menu'||mode==='cut'},save:()=>{if(mode==='play'||mode==='menu')save()}};
const QI={renderer,openMenu,get joy(){return joy},solids,T,scene,camera,hero,folk,huts,solids,fires,smoke,EX,V,box,put,unit,ball,mat,person,fight,attack,step,say,boom,spark,gain,save,ground,roadZ,fire,rankName,power,need,maxStep,chat:(title,text,options)=>{chatBox.replaceChildren();chatBox.style.display='block';const h=document.createElement('div');h.textContent=title+(text?': '+text:'');h.style.whiteSpace='pre-line';chatBox.append(h);for(const [label,f] of [...options,['Close',()=>{}]]){const b=document.createElement('button');b.textContent=label;b.style.cssText='display:block;width:100%;margin-top:7px;min-height:40px;border-radius:9px;border:1px solid #fff5;background:#1d222c;color:#fff;font:700 14px system-ui';b.onclick=()=>{shut();f()};chatBox.append(b)}},spar:n=>{if(n){rival=n;sparring=true}else sparring=false},get sparring(){return sparring?rival:null},get raiders(){return raiders},get state(){return state},get mode(){return mode},get clock(){return clock},get storm(){return rain.visible},get aura(){return auraOn},shameName};
import('./qicube-world.js?v=18').then(async m=>{await m.init(QI);(await import('./qicube-lore.js?v=2')).init(QI);Object.assign(QI,{corpses,repair,fall});(await import('./qicube-awake.js?v=9')).init(QI);QI.life=(await import('./qicube-life.js?v=5')).init(QI);QI.society=(await import('./qicube-society.js?v=2')).init(QI);QI.forge=(await import('./qicube-forge.js?v=1')).init(QI);if(sessionStorage.getItem('qicube-start-over')){sessionStorage.removeItem('qicube-start-over');startCut()}}).catch(err=>{console.error('Quest modules could not start',err);say('Some quest systems could not start. Reload to retry. Your local save is safe.',8)});
if(location.search.includes('debug'))window.QI=QI;
if(location.search.includes('debug'))window.__qi={get state(){return state},hero,folk,get raiders(){return raiders},spawnRaiders,press,get mode(){return mode}};
