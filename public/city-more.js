// Robbery, ATMs, the phone bank.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,panel,say,save} from './city3d.js?v=14';
const rnd=(a,b)=>Math.floor(a+Math.random()*(b-a)),pick=a=>a[Math.random()*a.length|0];
const acts=document.getElementById('acts'),rob=document.createElement('button');rob.textContent='Rob';rob.hidden=true;acts.append(rob);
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

/* ---------- residents with goals (needs -> pick a goal -> route along sidewalks) ---------- */
const lanes=[];for(let b=-3;b<=3;b++)lanes.push(b*44-15,b*44+15);
const lane=v=>lanes.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
const GOALS={work:{at:'court',need:'broke',verb:'heading to work'},eat:{at:'store',need:'hungry',verb:'getting food'},shop:{at:'clothes',need:'bored',verb:'shopping'},gamble:{at:'dice',need:'bored',verb:'chasing the dice'},rest:{at:'home',need:'tired',verb:'going home'},text:{at:'phone',need:'bored',verb:'fixing a phone'}};
const hour=()=>(16+G.s.clock/40)%24;
function choose(n){n.need??={broke:Math.random(),hungry:Math.random(),bored:Math.random(),tired:Math.random()*.5};const h=hour(),night=h>21||h<6;
 for(const k in n.need)n.need[k]=Math.min(1,n.need[k]+Math.random()*.15);if(night)n.need.tired=Math.min(1,n.need.tired+.3);
 let best,top=-1;for(const [k,g] of Object.entries(GOALS)){const u=n.need[g.need]+Math.random()*.3+(k==='work'&&h>7&&h<17?.3:0)-(k==='work'&&night?.6:0)+(k==='gamble'&&night?.25:0);if(u>top){top=u;best=k}}return best}
G.plan=n=>{if(n.route?.length){[n.tx,n.tz]=n.route.shift();return true}
 if(n.goal){n.need[GOALS[n.goal].need]=0;n.goal=null;n.wait=3+Math.random()*8;return true}
 n.goal=choose(n);const d=PLACES[GOALS[n.goal].at].door,p=n.g.position,gx=lane(d.x+Math.random()*20-10),gz=lane(d.z+10),onX=Math.abs(p.x-lane(p.x))<.8;
 n.route=onX?[[lane(p.x),gz],[gx,gz]]:[[gx,lane(p.z)],[gx,gz]];[n.tx,n.tz]=n.route.shift();return true};
/* ---------- tiny Q-learning: residents learn whether fighting you or running pays off ---------- */
const Q=()=>G.s.q||={};
const state=()=>(G.s.weapon&&G.s.weapon!=='Fists'?'armed':'bare')+((G.s.crew||[]).length?'+crew':'');
const prev=G.hurt;G.hurt=(n,d,car)=>{const s=state(),q=Q()[s]||={fight:0,run:0},learn=(a,r)=>q[a]+=.3*(r-q[a]);
 if(n.picked){learn(n.picked,(n.hp??100)-d<=0?-1:-.3);if(n.picked==='run')learn('run',.6)}
 if(!car&&!n.squat){n.picked=Math.random()<.2?(Math.random()<.5?'fight':'run'):q.fight>=q.run?'fight':'run';n.brave=n.picked==='fight'}
 prev(n,d,car)};
/* ---------- talking ---------- */
const LINES={work:['Can’t be late, boss tripping.','Court’s hiring if you need bread.'],eat:['I’m starving, don’t hold me up.','Store got them snacks.'],shop:['Threads just got new fits.','Can’t be out here looking crazy.'],gamble:['I’m up today, watch me.','Dice alley stay hot after dark.'],rest:['Long day. I’m going in.','Don’t be out too late.'],text:['Phone died again.','Get a smartphone, stay connected.'],none:['Just posted up.','Police been deep lately.','You the one just came home?']};
G.talk=n=>{const s=G.s,line=pick(LINES[n.goal]||LINES.none),o=[['What you on?',()=>say(`${n.name}: ${n.goal?'I’m '+GOALS[n.goal].verb+'.':'Chilling.'}`)],['Get their number',()=>{if(!s.phone)return say('Buy a smartphone first.');if(!s.contacts.includes(n.name)){s.contacts.push(n.name);s.rep++}n.met=true;say(n.name+' saved.')}]];
 if(s.contacts.includes(n.name))o.push(['Run with me (join crew)',()=>{s.crew||=[];if(s.crew.length>=3)return say('Your crew is full.');if(s.rep<4)return say(n.name+': Build your name first. (Rep 4)');if(!s.crew.includes(n.name))s.crew.push(n.name);n.crew=true;n.squat=false;say(n.name+': I got your back.')}]);
 panel(n.name,line,o)};
/* ---------- someone hits you up for a lick ---------- */
let next=60;function offer(){const s=G.s,from=pick(s.contacts.length?s.contacts:['A dude on the corner']),k=pick(shops),p=PLACES[k],cut=rnd(60,200);
 panel(`${from} hits you up`,`“Got a lick at ${p.name}. $${cut} extra if you with it.”`,[['I’m in',()=>{s.lick={k,cut};G.objective={text:`Lick: ${p.name}`,at:k};G.manual=true;cold[k]=0}],['Nah, I’m good',()=>say(from+': Your loss.')]])}
/* ---------- street dice crews (cannot be trusted) ---------- */
const spots=[[-59,15],[29,-29],[15,59],[-15,-59],[59,73]],crews=spots.map(([x,z],i)=>{const men=[0,1,2].map(j=>{const g=person(pick(['#333a4d','#5a2430','#24503a','#54442a']));g.position.set(x+Math.cos(j*2.1)*1.5,0,z+Math.sin(j*2.1)*1.5);return {name:pick(['Smoke','Peanut','Big Ru','Tay','Dollar','Slim','Ace','Boo'])+' ',g,squat:true,brave:true,home:g.position.clone(),face:Math.atan2(-Math.cos(j*2.1),-Math.sin(j*2.1)),hp:100,crewId:i}});return {x,z,men,wins:0,mad:0}});
function turn(c){c.mad=20;c.wins=0;for(const n of c.men){n.squat=false;n.angry=true;n.g.position.y=0}say('“Nah, you ain’t walking off with that!”',3)}
function streetDice(c){const play=()=>G.dice?.({title:'Street dice',bet:10,done:won=>{if(won>0){c.wins++;const s=G.s;if(c.wins===2&&!s.contacts.includes(c.men[0].name.trim())){s.contacts.push(c.men[0].name.trim());s.rep++;say(c.men[0].name+'respects your game. Number saved.')}if(c.wins>=3&&Math.random()<.6)return turn(c)}else c.wins=Math.max(0,c.wins-1)},closed:()=>{}});play()}
let shot=0,joined=false;
G.hooks.push((dt,t)=>{const s=G.s,h=G.hero.position;
 if(!joined&&G.people){joined=true;for(const c of crews)G.people.push(...c.men)}
 if(G.who!==s){G.who=s;for(const n of G.people||[])n.crew=(s.crew||[]).includes(n.name)}
 if((next-=dt)<0){next=110+Math.random()*90;if(document.getElementById('panel').hidden&&!G.car&&!G.wanted)offer()}
 if(s.lick&&!G.car){const d=PLACES[s.lick.k].door;if(Math.hypot(d.x-h.x,d.z-h.z)<5&&(cold[s.lick.k]||0)>s.clock){s.cash+=s.lick.cut;say(`Lick paid: +$${s.lick.cut}`);s.lick=null;G.manual=false}}
 let foe=null;for(const n of G.people||[])if(n.angry&&!n.down){foe=n;break}
 for(const n of G.people||[])if(n.crew&&!n.down){const p=n.g.position,t2=foe&&foe.g.position.distanceTo(h)<14?foe.g.position:h,d=Math.hypot(t2.x-p.x,t2.z-p.z),stop=t2===h?3:1.6;if(d>45)p.set(h.x+2,0,h.z+2);else if(d>stop)move(p,(t2.x-p.x)/d*7*dt,(t2.z-p.z)/d*7*dt);n.g.rotation.y=Math.atan2(t2.x-p.x,t2.z-p.z);walk(n.g,d>stop,t);if(t2!==h&&d<2&&(n.cool=(n.cool||0)-dt)<=0){n.cool=1.1;G.hurt(foe,15)}}
 for(const c of crews){if(c.mad>0){c.mad-=dt;const d=Math.hypot(c.x-h.x,c.z-h.z),up=c.men.filter(n=>!n.down);if(d<30&&up.length&&(shot-=dt)<0){shot=1.3;if(Math.random()<.45){s.hp=(s.hp??100)-8;say('Shots! Move!',1);if(s.hp<=0){c.mad=0;s.cash=Math.floor(s.cash*.6);G.hospital?.('You got shot.')}}}if(d>34||!up.length)c.mad=0}
   else for(const n of c.men){if(n.down)continue;n.angry=false;n.squat=true;n.g.position.copy(n.home);n.g.rotation.y=n.face}
  if(c.mad<=0){for(const n of c.men)if(n.squat&&!n.down){n.g.position.y=-.42;n.g.legs[0].rotation.x=n.g.legs[1].rotation.x=-1.3;n.g.rotation.y=n.face}
   if(!G.car&&Math.hypot(c.x-h.x,c.z-h.z)<4)G.action={label:'Shoot dice',run:()=>streetDice(c)}}}});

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
