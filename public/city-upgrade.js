// Sound and radio, the weapon button, movement and hit animations, shadows, smooth characters,
// police citations, the diner and walk-in counters, and a planned (GOAP) mission line.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,person,walk,move,say,save,panel} from './city3d.js?v=17';
const S=()=>G.s,cfg=()=>G.s.settings||{},h=()=>G.hero.position;
const el=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css;if(text)e.textContent=text;document.body.append(e);return e};

/* ---------- audio: everything is synthesised here, so it works offline and uses no licensed songs ---------- */
let ac=null,master,musicBus,sfxBus,noise,step=0,nextNote=0,station=0,radio=false;
export const STATIONS=[{name:'West Side FM',bpm:92,root:41,scale:[0,3,5,7,10],lead:'sawtooth'},{name:'Bay Bounce 104',bpm:102,root:38,scale:[0,2,3,7,9],lead:'square'},{name:'Night Drive',bpm:80,root:43,scale:[0,3,7,8,10],lead:'triangle'}];
const hz=m=>440*2**((m-69)/12);
function start(){if(ac){ac.resume?.().catch(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}master=ac.createGain();master.connect(ac.destination);musicBus=ac.createGain();musicBus.connect(master);sfxBus=ac.createGain();sfxBus.connect(master);
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
addEventListener('pointerdown',start,true);addEventListener('keydown',start,true);
function tone(bus,f,t,dur,vol,type='sine',to){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+.02)}
function hiss(bus,t,dur,vol,freq,type='highpass'){const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=noise;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(bus);s.start(t,Math.random()*.5,dur+.02)}
export function sfx(kind){if(!ac||ac.state!=='running')return;const t=ac.currentTime;
 if(kind==='step')hiss(sfxBus,t,.06,.18,700,'lowpass');else if(kind==='splash')hiss(sfxBus,t,.35,.3,1200,'bandpass');else if(kind==='punch'){tone(sfxBus,130,t,.12,.6,'sine',50);hiss(sfxBus,t,.05,.25,500,'lowpass')}
 else if(kind==='shot'){hiss(sfxBus,t,.22,.8,900,'lowpass');tone(sfxBus,180,t,.15,.5,'square',40)}else if(kind==='cash'){tone(sfxBus,1200,t,.08,.2,'square');tone(sfxBus,1700,t+.08,.12,.2,'square')}else if(kind==='engine')tone(sfxBus,55+Math.abs(G.car?.v||0)*3,t,.13,.1,'sawtooth')}
function music(){const st=STATIONS[station],len=60/st.bpm/4;if(nextNote<ac.currentTime)nextNote=ac.currentTime+.05;
 while(nextNote<ac.currentTime+.25){const s=step%64,bar=s%16,t=nextNote,chord=[0,0,3,4][(s/16)|0];
  if(bar===0||bar===7||bar===10)tone(musicBus,110,t,.18,.7,'sine',42);if(bar===4||bar===12){hiss(musicBus,t,.14,.35,1500);tone(musicBus,190,t,.09,.2,'triangle')}if(bar%2===0)hiss(musicBus,t,.03,bar%4?.12:.07,7000);
  if([0,3,6,10,13].includes(bar))tone(musicBus,hz(st.root+st.scale[chord]+(bar===13?12:0)),t,len*2.4,.32,'triangle');
  if(s%32>7&&[0,2,5,8,11,14].includes(bar))tone(musicBus,hz(st.root+36+st.scale[(s*5+chord*3)%5]),t,len*1.6,.055,st.lead);
  if(bar===0)for(const n of [0,2,4])tone(musicBus,hz(st.root+24+st.scale[(chord+n)%5]),t,len*14,.035,'sawtooth');step++;nextNote+=len}}
const radioBtn=el('button','position:fixed;left:150px;top:10px;z-index:6;height:36px;border-radius:10px;border:1px solid #7de;background:#0b1424cc;color:#fff;font:700 12px system-ui;padding:0 10px','📻 Off');radioBtn.hidden=true;
radioBtn.onclick=()=>{start();if(!radio){radio=true;station=0}else if(++station>=STATIONS.length){station=0;radio=false}step=0;say(radio?'📻 '+STATIONS[station].name:'Radio off.',2)};
let wasCar=false,stride=0,lastAmmo=null,lastCash=null,swing=0,engine=0,last=new T.Vector3();
setInterval(()=>{if(!ac||ac.state!=='running')return;const s=G.s?.settings||{},menu=!G.playing;master.gain.value=(s.master??100)/100;musicBus.gain.value=(s.music??70)/100*(menu?.5:.8);sfxBus.gain.value=(s.sfx??85)/100;
 if(document.hidden)return;if(menu||radio)music()},100);
const attack=G.attack;G.attack=(...a)=>{const gun=G.combatLabel==='Shoot',before=G.s.ammo;attack?.(...a);if(performance.now()-swing>350){swing=performance.now();if(!gun)sfx('punch')}};

/* ---------- top-right weapon button (opens the wheel) and camera button under it ---------- */
const ICONS={Fists:'👊',Bat:'🏏',Pistol:'🔫',Revolver:'🔫',Uzi:'💥',SMG:'⚡',Shotgun:'🛡️',Carbine:'🎯',Umbrella:'☂️'};
const wbtn=el('button','position:fixed;right:12px;top:54px;z-index:6;width:58px;height:58px;border-radius:14px;border:3px solid #fff;background:#000b;font-size:28px;padding:0','👊');wbtn.id='weaponBtn';wbtn.hidden=true;
wbtn.onclick=()=>{const b=[...document.querySelectorAll('button')].find(b=>b!==wbtn&&/swap|weapon/i.test(b.textContent+b.id));if(G.openWheel)G.openWheel();else b?.click()};
function placeCamera(){const all=[...document.querySelectorAll('button')],cam=all.find(b=>b.textContent.includes('📷')),dup=all.find(b=>/^(1P|3P)$/.test(b.textContent.trim()));if(cam){cam.style.cssText+=';position:fixed;right:12px;left:auto;top:118px;bottom:auto;width:58px;height:44px;z-index:6;padding:0';if(dup)dup.style.display='none'}$hud()}
const $hud=()=>{const e=document.getElementById('hud');if(e)e.style.right='80px'};
setTimeout(placeCamera,1500);setTimeout(placeCamera,6000);

/* ---------- shadows under people and cars (cheap, follows the Shadows switch) ---------- */
const blobMat=new T.MeshBasicMaterial({color:'#000000',transparent:true,opacity:.35,depthWrite:false}),disc=new T.CircleGeometry(1,16);
function blob(g,w,d){const m=new T.Mesh(disc,blobMat);m.rotation.x=-Math.PI/2;m.position.y=.06;m.scale.set(w,d,1);m.userData.blob=true;g.add(m);g.userData.blob=m}
/* ---------- smooth characters instead of blocks ---------- */
const capsule=new T.CapsuleGeometry(.5,.5,4,10),ball=new T.SphereGeometry(.56,14,10);
function smooth(g,on){if(g.userData.smooth===on)return;g.userData.smooth=on;g.traverse(o=>{if(!o.isMesh||o.userData.blob||o.userData.part===undefined&&o.geometry.type!=='BoxGeometry')return;if(o.userData.part===undefined){o.userData.part=o.geometry;o.userData.size=o.scale.clone()}const s=o.userData.size;if(on){const round=s.y<.45;o.geometry=round?ball:capsule;o.scale.set(s.x,round?s.y:s.y/1.5,s.z)}else{o.geometry=o.userData.part;o.scale.copy(s)}})}
const everyone=()=>{const all=[];G.scene.traverse(o=>{if(o.legs&&o.arms)all.push(o)});return all};
let dressTick=0;function dressUp(){const on=false;/* cube characters everywhere */for(const g of everyone()){if(!g.legs)continue;if(!g.userData.blob)blob(g,.55,.45);smooth(g,on)}blobMat.visible=cfg().shadows!==false}

/* ---------- movement: sprint lean, swimming stroke ---------- */
let swam=false;function animate(t,speed){const g=G.hero;if(G.swim){swam=true;const go=G.swim==='moving',s=t*(go?5:2.5);g.rotation.x=go?1.3:.12;g.position.y=(go?-.55:-1.35)+Math.sin(t*2.5)*.05;
  g.arms[0].rotation.x=go?-(s%6.283):-1.3+Math.sin(s)*.4;g.arms[1].rotation.x=go?-((s+3.14)%6.283):-1.3-Math.sin(s)*.4;g.legs[0].rotation.x=Math.sin(s*2)*.3;g.legs[1].rotation.x=-g.legs[0].rotation.x;return}
 if(swam){swam=false;g.rotation.x=0;g.position.y=0}
 if(g.userData.fall)return;if(speed>10&&!G.aiming){g.rotation.x=.18;const s=Math.sin(t*14)*1.15;g.legs[0].rotation.x=s;g.legs[1].rotation.x=-s;g.arms[0].rotation.x=-s;g.arms[1].rotation.x=s}else if(!G.aiming){g.rotation.x=0}}

/* ---------- hits: knockback by weapon, stumble, the struck part jerks, falls slide and tumble ---------- */
const FORCE={Fists:1.6,Bat:3.2,Pistol:2.6,Revolver:4,Uzi:2,SMG:2.2,Shotgun:8,Carbine:5},bodies=[];
function impact(n,force,from){const p=n.g.position,dx=p.x-from.x,dz=p.z-from.z,l=Math.hypot(dx,dz)||1,part=['arm0','arm1','leg0','leg1','torso'][Math.random()*5|0];bodies.push({n,vx:dx/l*force*2.2,vz:dz/l*force*2.2,vy:n.down?Math.min(5,force*.7):0,t:0,part,spin:(Math.random()-.5)*force*.4,force})}
const hurt=G.hurt;G.hurt=(n,d,car)=>{const was=n.down;hurt?.(n,d,car);if(was)return;impact(n,car?Math.min(12,Math.abs(G.car?.v||8)):FORCE[S().weapon||'Fists']||2,(G.car?G.car.g:G.hero).position)};
function physics(dt){for(let i=bodies.length-1;i>=0;i--){const b=bodies[i],g=b.n.g;b.t+=dt;move(g.position,b.vx*dt,b.vz*dt);b.vx*=Math.exp(-dt*5);b.vz*=Math.exp(-dt*5);const k=Math.max(0,1-b.t*2.2),limb=b.part[0]==='a'?g.arms[+b.part[3]]:b.part[0]==='l'?g.legs[+b.part[3]]:null;
  if(limb){limb.rotation.x-=k*b.force*.28;limb.rotation.z=(b.part.endsWith('0')?-1:1)*k*b.force*.12}
  if(b.n.down){b.vy-=18*dt;g.position.y=Math.max(.3,g.position.y+b.vy*dt);g.rotation.x=Math.max(-1.5,-b.t*5);g.rotation.z=b.spin*Math.min(1,b.t*2)}else{g.rotation.x=-k*b.force*.09;g.rotation.z=b.spin*k*.3}
  if(b.t>.9){if(!b.n.down){g.rotation.x=g.rotation.z=0;for(const a of [...g.arms,...g.legs])a.rotation.z=0}bodies.splice(i,1)}}
 for(const n of G.people||[])if(!n.down&&n.g.userData.wasDown){n.g.rotation.x=n.g.rotation.z=0;n.g.position.y=0;for(const a of [...n.g.arms,...n.g.legs])a.rotation.set(0,0,0)}for(const n of G.people||[])n.g.userData.wasDown=!!n.down}
let lastHp=100,stagger=0;

/* ---------- citations: misdemeanours get a ticket, felonies get stars ---------- */
const MISD=/shoplift|assault\.|jaywalk|disorder|trespass|graffiti|litter|speed/i;let ticket=null;
const crime=G.crime;G.crime=(n=1,why='',...rest)=>{const felony=n>1||G.wanted>0||!MISD.test(why);(S().record||=[]).push({why:why||'Offence',level:felony?'felony':'misdemeanor',day:Math.floor((S().clock||0)/1440)});if(S().record.length>40)S().record.shift();
 if(felony)return crime?.(n,why,...rest);if(!ticket){ticket={why,fine:25+Math.random()*50|0,wait:4,cop:null};say('Misdemeanor: '+why+' An officer is coming to cite you.',4)}};
const dropCop=()=>{if(ticket?.cop)G.scene.remove(ticket.cop);ticket=null};
function police(dt,t){if(!ticket)return;if(G.wanted>0)return dropCop();if(!ticket.cop){if((ticket.wait-=dt)>0||h().x>500)return;ticket.cop=person('#27408f');ticket.cop.position.set(h().x+9,0,h().z+9);ticket.time=30}
 const p=ticket.cop.position,dx=h().x-p.x,dz=h().z-p.z,d=Math.hypot(dx,dz);ticket.cop.rotation.y=Math.atan2(dx,dz);ticket.time-=dt;
 if(d>45||G.car&&Math.abs(G.car.v)>10){const why=ticket.why;dropCop();say('You fled a citation. That is a warrant.',4);return crime?.(1,'Evading: '+why)}
 if(d>2){move(p,dx/d*(d>12?6:3.5)*dt,dz/d*(d>12?6:3.5)*dt);walk(ticket.cop,true,t);if(ticket.time<0){p.set(h().x+1.5,0,h().z)}return}
 walk(ticket.cop,false,t);const k=ticket;if(k.asked)return;k.asked=true;panel('Citation',`Officer: "${k.why} That is a $${k.fine} ticket."`,[[`Pay $${k.fine}`,()=>{if(S().cash>=k.fine){S().cash-=k.fine;say('Paid. Stay out of trouble.')}else{S().debt=(S().debt||0)+k.fine;say('Added to what you owe.')}dropCop()}],['Sign the ticket (pay later)',()=>{S().debt=(S().debt||0)+k.fine;dropCop();say('Ticket signed.')}]]);k.later=setTimeout(()=>{if(ticket===k)k.asked=false},8000)}

/* ---------- walk-in counters and the diner ---------- */
const unit=new T.BoxGeometry(1,1,1),mats={},bx=(p,c,x,y,z,w,hh,d)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.7}));m.position.set(x,y,z);m.scale.set(w,hh,d);p.add(m);return m};
const counters=[];
function inside(key,i,title,walls,label,use){const m={id:'in-'+key,x:3000+i*60,z:0,w:8,d:7,solids:[],g:new T.Group()};m.g.position.x=m.x;G.scene.add(m.g);rooms.push(m);
 bx(m.g,'#bfb8a8',0,0,0,16,.1,14);bx(m.g,walls,0,2,-7,16,4,.3);for(const x of [-8,8])bx(m.g,walls,x,2,0,.3,4,14);bx(m.g,walls,0,.2,7,16,.4,.3);bx(m.g,'#2bd56f',0,.12,6.2,2.2,.06,1.2);
 bx(m.g,'#8c2f2a',0,.6,-2.6,9,1.2,1.1);m.solids.push({x:m.x,z:-2.6,w:4.5,d:.55});for(const x of [-6,-3,3,6]){bx(m.g,'#6d747d',x,1,-6.4,2,2,.8);for(const y of [.9,1.6,2.2])bx(m.g,'#d8b25a',x,y,-6,1.6,.25,.3)}
 const clerk=person('#c0392b');clerk.position.set(m.x,0,-4);const c2=person('#3d6fb0');c2.position.set(m.x-5,0,1.5);c2.rotation.y=2;counters.push({key,m,label,use,title,back:null});return m}
function meals(){if(document.getElementById('meals'))return;const box=el('div','position:fixed;left:0;top:0;bottom:0;width:min(300px,55vw);z-index:12;background:linear-gradient(90deg,#000e,#0009);color:#fff;font:800 14px system-ui;padding:10px;overflow:auto');box.id='meals';let pickd=0;
 const M=[['Kids Meal',2,15],['Beef Tower',5,35],['Meat Stack',10,70],['Salad Meal',5,30]];const rows=[];const head=document.createElement('h2');head.textContent='Food';head.style.cssText='margin:0 0 8px;font:italic 900 30px Georgia';box.append(head);
 M.forEach(([n,p,hp],i)=>{const b=document.createElement('button');b.innerHTML=`🍔 ${n}<br><span style="color:#5fdc6a">$${p}</span>`;b.style.cssText='display:block;width:100%;text-align:left;border:0;background:transparent;margin:2px 0';b.onclick=()=>{pickd=i;rows.forEach((r,j)=>r.style.background=j===i?'#fff3':'transparent')};rows.push(b);box.append(b)});rows[0].style.background='#fff3';
 const bar=document.createElement('div');bar.style.cssText='display:flex;gap:10px;margin-top:10px';for(const [t,f] of [['$ Buy',()=>{const [n,p,hp]=M[pickd];if(S().cash<p)return say('Not enough cash.');S().cash-=p;S().hp=Math.min(100,(S().hp??100)+hp);S().meals=(S().meals||0)+1;sfx('cash');say(n+'. +'+hp+' health');save()}],['🚶 Quit',()=>box.remove()]]){const b=document.createElement('button');b.textContent=t;b.style.cssText='flex:1;height:52px;border-radius:26px;border:3px solid #fff;background:#000';b.onclick=f;bar.append(b)}box.append(bar)}
if(PLACES.diner){inside('diner',0,'Burger Stop','#b5482f','Order',meals)}
inside('guns',1,'Ammo & Supply','#4d4a3a','Counter',()=>G.doors?.guns?.());
inside('phone',2,'S.A.E. Electronics','#2f5d78','Counter',()=>G.doors?.phone?.());
inside('hospital',3,'General Hospital','#c9d4d8','Front desk',()=>G.doors?.hospital?.());
function doors(){const p=h();if(p.x>2900){const c=counters.find(c=>Math.abs(p.x-c.m.x)<9);if(!c)return;G.action=null;if(Math.hypot(p.x-c.m.x,p.z+1.4)<2.2)G.action={label:c.label,run:c.use};else if(p.z>5)G.action={label:'Exit',run:()=>{const d=c.back||PLACES[c.key].door;p.set(d.x,0,d.z);document.getElementById('meals')?.remove()}};return}
 if(G.car||p.x>500)return;for(const c of counters){const d=PLACES[c.key]?.door;if(d&&Math.hypot(d.x-p.x,d.z-p.z)<4.5)G.action={label:c.key==='diner'?'Eat':'Go in',run:()=>{c.back={x:p.x,z:p.z};p.set(c.m.x,0,5);say(c.title,2)}}}}

/* ---------- missions, planned: pick the goal, search actions whose needs are met, mark the next one ---------- */
const ACTIONS=[
 {id:'phone',text:'Buy a smartphone at S.A.E. Electronics',at:'phone',needs:['cash'],gives:'phone',done:s=>s.phone},
 {id:'cash',text:'Earn $60 (day job at the court)',at:'court',needs:[],gives:'cash',done:s=>s.cash>=60||s.phone},
 {id:'clothes',text:'Get a fresh fit at Threads',at:'clothes',needs:['cash'],gives:'look',done:s=>(s.wardrobe||[]).length>0},
 {id:'eat',text:'Eat at Burger Stop',at:'diner',needs:[],gives:'fed',done:s=>s.meals>0},
 {id:'contact',text:'Make a contact: talk to people',at:'dice',needs:['phone','look'],gives:'contact',done:s=>(s.contacts||[]).length>0},
 {id:'armed',text:'Protect yourself: visit Ammo & Supply',at:'guns',needs:['contact','cash'],gives:'armed',done:s=>(s.owned||[]).length>1},
 {id:'sleep',text:'Head home',at:'home',needs:['armed','fed'],gives:'established',done:s=>s.atHome}];
export function plan(s){const have=new Set(ACTIONS.filter(a=>a.done(s)).map(a=>a.gives));const seen=new Set();const next=goal=>{const a=ACTIONS.find(a=>a.gives===goal);if(!a||have.has(goal)||seen.has(goal))return null;seen.add(goal);for(const n of a.needs){const x=next(n);if(x)return x}return a};return next('established')||next('phone')}
let current='';
function missions(){const s=S();if(s.chapter<2||G.manual)return;s.atHome=current==='sleep'&&Math.abs(h().x-600)<9;const done=ACTIONS.find(a=>a.id===current&&a.done(s));
 if(done){s.cash+=20;s.missionsDone=(s.missionsDone||0)+1;sfx('cash');say('MISSION PASSED · '+done.text+' · +$20',5);current='';if(done.id==='sleep')s.line=1;save()}
 if(s.line)return;const a=plan(s);if(a){if(a.id!==current){current=a.id;say('New mission: '+a.text,5)}G.objective={text:a.text,at:a.at}}}

G.hooks.push((dt,t)=>{if(!G.playing)return;const p=h(),speed=Math.min(30,p.distanceTo(last)/Math.max(dt,.001));last.copy(p);
 wbtn.hidden=!!G.car;wbtn.textContent=ICONS[S().weapon||'Fists']||'👊';radioBtn.hidden=!(G.car||S().phone||radio);radioBtn.textContent=radio?'📻 '+STATIONS[station].name:'📻 Off';
 if(!!G.car!==wasCar){wasCar=!!G.car;if(G.car){radio=true;step=0}else radio=false}
 if(G.car){if((engine-=dt)<0){engine=.11;sfx('engine')}}else if(speed>1&&(stride-=dt)<0){stride=speed>10?.25:.45;sfx(G.swim?'splash':'step')}
 const ammo=S().ammo;if(lastAmmo!==null&&ammo<lastAmmo&&lastAmmo-ammo<3)sfx('shot');lastAmmo=ammo;
 const hp=S().hp??100;if(hp<lastHp-3)stagger=.45;lastHp=hp;if(stagger>0){stagger-=dt;G.hero.rotation.z=Math.sin(stagger*28)*stagger*.5;G.hero.userData.fall=1}else if(G.hero.userData.fall){G.hero.userData.fall=0;G.hero.rotation.z=0}
 if(!G.car)animate(t,speed);if((dressTick-=dt)<0){dressTick=1;dressUp()}physics(dt);police(dt,t);doors();missions()});
G.upgrade={plan,sfx,impact,meals};
