// Robbery, ATMs, the phone bank.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,panel,say,save} from './city3d.js?v=19';
const rnd=(a,b)=>Math.floor(a+Math.random()*(b-a)),pick=a=>a[Math.random()*a.length|0];
const acts=document.getElementById('acts'),rob=document.createElement('button');rob.id='robBtn';rob.textContent='Rob';rob.hidden=true;acts.append(rob);
const transfer=(from,to,n)=>{const s=G.s;s.bank??=0;const amt=Math.min(n,from==='cash'?s.cash:s.bank);if(amt<=0)return say('Nothing to move.');s[from]-=amt;s[to]+=amt;say(`${to==='bank'?'Deposited':'Withdrew'} $${amt}.`);save()};
G.bank=(where='Bank')=>{const s=G.s;s.bank??=0;panel(where,`Cash $${s.cash} · Bank $${s.bank}. Police cannot take what is in the bank.`,[['Deposit $20',()=>transfer('cash','bank',20)],['Deposit all',()=>transfer('cash','bank',1e9)],['Withdraw $20',()=>transfer('bank','cash',20)],['Withdraw all',()=>transfer('bank','cash',1e9)]])};
const atms=[[-28,28],[28,-28],[72,16],[-72,-16],[16,72],[-16,-72]].map(([x,z])=>{const g=new T.Group();g.position.set(x,0,z);const b=(c,y,w,h,d,dz=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}));m.position.set(0,y,dz);g.add(m)};b('#1f4f8f',1.1,1.3,2.2,.8);b('#7dffb0',1.5,.8,.6,.1,.42);b('#ffd23c',2.35,1.3,.25,.8);G.scene.add(g);return {x,z,g}});
const shops=['phone','clothes','store','guns','cards','dice'],cold={};
function stickUp(k){const s=G.s,now=s.clock;if(now<(cold[k]||0))return say('Register is empty. Come back later.');cold[k]=now+120;const armed=s.weapon&&s.weapon!=='Fists';
 if(!armed&&Math.random()<.35){G.crime?.(1,'The clerk hit the alarm.');return say('Clerk: You ain’t even strapped. Get out!')}
 const n=rnd(30,armed?140:80);s.cash+=n;s.licks=(s.licks||0)+1;G.crime?.(armed?2:1,`Robbery: $${n}.`);save()}
function mug(n){const s=G.s,armed=s.weapon&&s.weapon!=='Fists';n.robbed=s.clock+200;const roll=Math.random();
 if(roll<(armed?.8:.45)){const c=rnd(5,45);s.cash+=c;say(`${n.name}: Aight, take it. +$${c}`);if(Math.random()<.35)G.crime?.(1,'Somebody saw that.')}
 else if(roll<.8){n.brave=true;n.angry=true;say(`${n.name}: You got me messed up!`)}
 else{n.speed=6;say(`${n.name} ran off yelling for the police!`);G.crime?.(1)}save()}
// knocked-out residents leave cash behind
const hurt=G.hurt;G.hurt=(n,d,car)=>{const was=n.down;hurt?.(n,d,car);if(!was&&n.down){const c=rnd(4,30);G.s.cash+=c;say(`Took $${c} off ${n.name}.`)}};
let target=null;rob.onclick=()=>{if(target&&document.getElementById('panel').hidden)target()};
G.hooks.push(()=>{target=null;if(!G.car){const h=G.hero.position;
  for(const k of shops){const d=PLACES[k].door;if(Math.hypot(d.x-h.x,d.z-h.z)<5){target=()=>stickUp(k);break}}
  if(!target)for(const n of G.people||[])if(!n.down&&!n.angry&&!(n.robbed>G.s.clock)&&n.g.position.distanceTo(h)<3){target=()=>mug(n);break}
  for(const a of atms)if(Math.hypot(a.x-h.x,a.z-h.z)<3)G.action={label:'ATM',run:()=>G.bank('ATM')}}
 rob.hidden=!target});
G.atms=atms;

/* ---------- someone hits you up for a lick ---------- */
let next=60;function offer(){const s=G.s,from=pick(s.contacts.length?s.contacts:['A dude on the corner']),k=pick(shops),p=PLACES[k],cut=rnd(60,200);
 G.side?.lick(from,p.door,cut+80,pick(['Rider','Hustler','Scared','Snake']),p.name)}
/* Street dice: choose a living resident group at a walkable corner, never create extra people. */
const candidates=[];for(let x=-132;x<=132;x+=44)for(let z=-132;z<=132;z+=44){let px=x+14.5,pz=z+14.5;if(!G.blocked(px,pz,.8))candidates.push({x:px,z:pz})}
let diceGroup=null,nextGroup=0;
const live=n=>!!n?.g&&!n.down&&!n.angry&&!n.cop&&!n.vehicle&&!n.crew;
function releaseDice(){if(!diceGroup)return;for(const n of diceGroup.men){n.activityOverride=null;n.squat=false;n.g.position.y=0}diceGroup=null}
function gatherDice(){const s=G.s;if(!candidates.length)return;const spot=pick(candidates),men=(G.people||[]).filter(n=>live(n)&&!n.squat&&!n.activityOverride&&n.g.position.x<500&&(n.goal==='social'||n.goal==='gamble'||n.activity==='dice')).sort((a,b)=>Math.hypot(a.g.position.x-spot.x,a.g.position.z-spot.z)-Math.hypot(b.g.position.x-spot.x,b.g.position.z-spot.z)).slice(0,3);if(men.length<2)return;diceGroup={...spot,men,until:s.clock+90};men.forEach((n,i)=>{n.activityOverride='dice';n.squat=true;n.diceTarget={x:spot.x+Math.cos(i*2.1)*1.5,z:spot.z+Math.sin(i*2.1)*1.5}})}
G.streetDicePlayers=()=>diceGroup?.men.filter(n=>live(n)&&Math.hypot(n.g.position.x-diceGroup.x,n.g.position.z-diceGroup.z)<4)||[];
G.hooks.push((dt,t)=>{if(!G.playing)return;const s=G.s,h=G.hero.position;
 if(G.who!==s){releaseDice();G.who=s;for(const n of G.people||[])n.crew=(s.crew||[]).includes(n.name)}
 if((next-=dt)<0){next=170+Math.random()*120;if(!G.cine&&!G.wanted)offer()}
 if(!diceGroup&&(nextGroup-=dt)<=0){nextGroup=20;gatherDice()}
 if(diceGroup){if(s.clock>diceGroup.until||diceGroup.men.filter(live).length<2)releaseDice();else{
 for(const n of diceGroup.men.filter(live)){const p=n.g.position,q=n.diceTarget,dist=Math.hypot(q.x-p.x,q.z-p.z);if(dist>.8){move(p,(q.x-p.x)/dist*Math.min(dt*2.5,dist),(q.z-p.z)/dist*Math.min(dt*2.5,dist));n.g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);walk(n.g,true,t)}else{n.g.rotation.y=Math.atan2(diceGroup.x-p.x,diceGroup.z-p.z);walk(n.g,false,t)}}
 if(!G.car&&!G.ride&&Math.hypot(diceGroup.x-h.x,diceGroup.z-h.z)<4&&G.streetDicePlayers().length>=2)G.action={label:'Shoot dice',run:()=>{if(G.streetDicePlayers().length>=2)G.dice?.({title:'Street dice',bet:10,players:G.streetDicePlayers})}}}}
 let foe=(G.people||[]).find(n=>n.angry&&!n.down);for(const n of G.people||[])if(n.crew&&!n.down){const p=n.g.position,q=foe&&foe.g.position.distanceTo(h)<14?foe.g.position:h,d=Math.hypot(q.x-p.x,q.z-p.z),stop=q===h?3:1.6;if(d>stop)move(p,(q.x-p.x)/d*7*dt,(q.z-p.z)/d*7*dt);n.g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);walk(n.g,d>stop,t);if(q!==h&&d<2&&(n.cool=(n.cool||0)-dt)<=0){n.cool=1.1;G.hurt(foe,15)}}});
/* ---------- full map: places unlock as you get near them ---------- */
const INFO={prison:'County lockup',phone:'Phones · robbable',clothes:'Outfits · robbable',store:'Umbrellas · robbable',dice:'Dice game',cards:'Five-card draw',court:'Day jobs and licks',home:'Your apartment',guns:'Weapons and ammo',chop:'Sell vehicles',hospital:'Heal up'};
const sheet=document.createElement('div');sheet.hidden=true;sheet.style.cssText='position:fixed;inset:0;z-index:14;background:#061020f5;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;overflow:auto;padding:8px';document.body.append(sheet);
const radar=document.getElementById('radar');radar.style.pointerEvents='auto';
function openMap(){const s=G.s,seen=s.seen||=['prison','home'],size=Math.min(innerHeight-16,innerWidth*.62,520),c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),X=v=>(v+185)/500*size;
 g.fillStyle='#1f6f9e';g.fillRect(0,0,size,size);g.fillStyle='#d9bd84';g.fillRect(X(-177),X(-177),X(177)-X(-177),X(177)-X(-177));g.fillStyle='#3a3d46';g.fillRect(X(-166),X(-166),X(166)-X(-166),X(166)-X(-166));g.fillStyle='#8d8578';for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)g.fillRect(X(a*44-15),X(b*44-15),30/370*size,30/370*size);
 const dot=(x,z,col,r,t)=>{g.fillStyle=col;g.beginPath();g.arc(X(x),X(z),r,0,7);g.fill();if(t){g.font='700 10px system-ui';g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=3;g.strokeText(t,X(x),X(z)-9);g.fillText(t,X(x),X(z)-9)}};
 G.mapExtra?.(g,X);G.drawMapRoute?.(g,X);c.onclick=e=>{const r=c.getBoundingClientRect(),w=v=>v/r.width*500-185;G.nav?.set(w(e.clientX-r.left),w(e.clientY-r.top),'Waypoint');sheet.hidden=true};
 for(const [k,p] of Object.entries(PLACES))seen.includes(k)?dot(p.door.x,p.door.z,p.c,6,p.name):dot(p.door.x,p.door.z,'#555',5,'?');
 for(const a of G.atms||[])dot(a.x,a.z,'#7dffb0',3);dot(G.hero.position.x,G.hero.position.z,'#fff',5,'YOU');
 const list=document.createElement('div');list.style.cssText='display:grid;gap:5px;max-height:96vh;overflow:auto;min-width:200px';const add=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;list.append(b)};
 add(`✕ Close (${seen.length}/${Object.keys(PLACES).length} found)`,()=>sheet.hidden=true);for(const k of seen)add(`${PLACES[k].name} · ${INFO[k]}`,()=>{G.objective={text:'Go to '+PLACES[k].name,at:k};G.manual=true;sheet.hidden=true});
 for(const [n,x,z] of G.districtLabels||[]){g.font='italic 900 13px Georgia';g.textAlign='center';g.fillStyle='#ffe9a8';g.fillText(n,X(x),X(z))}
 sheet.replaceChildren(c,list);sheet.hidden=false}
radar.onclick=()=>{if(G.playing)openMap()};
G.hooks.push(()=>{const s=G.s,h=G.hero.position;s.seen||=['prison','home'];for(const [k,p] of Object.entries(PLACES))if(!s.seen.includes(k)&&Math.hypot(p.door.x-h.x,p.door.z-h.z)<22){s.seen.push(k);say('Unlocked on map: '+p.name)}
 const d=PLACES.hospital.door;if(!G.car&&Math.hypot(d.x-h.x,d.z-h.z)<5)G.action={label:'Doctor',run:()=>panel('General Hospital','Full check-up.',[['Heal — $20',()=>{if(s.cash<20)return say('Not enough cash.');s.cash-=20;s.hp=100}]])}});
