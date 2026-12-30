// Sound and radio, the weapon button, movement and hit animations, shadows, smooth characters,
// police citations, the diner and walk-in counters, and a planned (GOAP) mission line.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,person,walk,move,say,save,panel} from './city3d.js?v=305';
const S=()=>G.s,cfg=()=>G.s.settings||{},h=()=>G.hero.position;
const el=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css;if(text)e.textContent=text;document.body.append(e);return e};

/* ---------- audio: everything is synthesised here, so it works offline and uses no licensed songs ---------- */
let ac=null,master,sfxBus,noise;
function start(){if(ac){ac.resume?.().catch(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}master=ac.createGain();master.connect(ac.destination);sfxBus=ac.createGain();sfxBus.connect(master);
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
addEventListener('pointerdown',start,true);addEventListener('keydown',start,true);
function tone(bus,f,t,dur,vol,type='sine',to){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+.02)}
function hiss(bus,t,dur,vol,freq,type='highpass'){const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=noise;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(bus);s.start(t,Math.random()*.5,dur+.02)}
export function sfx(kind){if(!ac||ac.state!=='running')return;const t=ac.currentTime;
 if(kind==='step')hiss(sfxBus,t,.06,.18,700,'lowpass');else if(kind==='splash')hiss(sfxBus,t,.35,.3,1200,'bandpass');else if(kind==='punch'){tone(sfxBus,130,t,.12,.6,'sine',50);hiss(sfxBus,t,.05,.25,500,'lowpass')}
 else if(kind==='shot'){hiss(sfxBus,t,.22,.8,900,'lowpass');tone(sfxBus,180,t,.15,.5,'square',40)}else if(kind==='cash'){tone(sfxBus,1200,t,.08,.2,'square');tone(sfxBus,1700,t+.08,.12,.2,'square')}else if(kind==='engine')tone(sfxBus,55+Math.abs(G.car?.v||0)*3,t,.13,.1,'sawtooth')}
// Radio lives exclusively in the purchased smartphone Music app. Legacy
// audio context is retained only for footsteps, engine and game sound effects.
let stride=0,lastAmmo=null,swing=0,engine=0,last=new T.Vector3();
setInterval(()=>{if(!ac||ac.state!=='running')return;const s=G.s?.settings||{};master.gain.value=(s.master??100)/100;sfxBus.gain.value=(s.sfx??85)/100;},100);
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
/* ---------- the H7 rig is authoritative for every pose ---------- */
const everyone=()=>{const all=[];G.scene.traverse(o=>{if(o.h7)all.push(o)});return all};
let dressTick=0;function dressUp(){for(const g of everyone())if(!g.userData.blob)blob(g,.55,.45);blobMat.visible=cfg().shadows!==false}
// Compatibility entry point for callers that used to request a different physical model.
G.useHeroPhysicsModel=()=>{G.hero.userData.citySkinActive=false;G.hero.userData.citySkinModel='H7'};
/* ---------- movement: sprint lean (water animation is handled by the water physics system) ---------- */
function animate(t,speed){const g=G.hero;if(G.swim||g.userData.swimming||G.ragdoll?.bodies.has(g)||G.heroDown>0||g.userData.fall)return;if(speed>10&&!G.aiming){g.rotation.x=.18;walk(g,true,t*1.5);for(const j of [...g.legs,...g.arms])j.rotation.x*=1.32}else if(!G.aiming)g.rotation.x=0}

/* ---------- compatibility: game injury state owns hit presentations ---------- */
const impact=(n,force,from)=>G.injury?.react?.(n,{region:'core',force,stagger:.32},from);
/* ---------- citations: misdemeanours get a ticket, felonies get stars ---------- */
const MISD=/shoplift|assault\.|jaywalk|disorder|trespass|graffiti|litter|speed/i;let ticket=null;
const crime=G.crime;G.crime=(n=1,why='',...rest)=>crime?.(n,why,...rest);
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
// The city-overhaul module provides the canonical, business-specific walk-in rooms.
function doors(){}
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
 wbtn.hidden=!!G.car;wbtn.textContent=ICONS[S().weapon||'Fists']||'👊';
 if(G.car){if((engine-=dt)<0){engine=.11;sfx('engine')}}else if(speed>1&&(stride-=dt)<0){stride=speed>10?.25:.45;sfx(G.swim?'splash':'step')}
 const ammo=S().ammo;if(lastAmmo!==null&&ammo<lastAmmo&&lastAmmo-ammo<3)sfx('shot');lastAmmo=ammo;
 if(!G.car)animate(t,speed);if((dressTick-=dt)<0){dressTick=1;dressUp()}police(dt,t);doors();missions()});
G.upgrade={plan,sfx,impact,meals};
