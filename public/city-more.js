// Robbery, ATMs, the phone bank.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,panel,say,save} from './city3d.js?v=323';
import {settleEncounter} from './city-interactions-core.js?v=323';
const rnd=(a,b)=>Math.floor(a+Math.random()*(b-a)),pick=a=>a[Math.random()*a.length|0];
const acts=document.getElementById('acts'),rob=document.createElement('button');rob.id='robBtn';rob.textContent='Rob';rob.hidden=true;acts.append(rob);
const transfer=(from,to,n)=>{const s=G.s;s.bank??=0;const amt=Math.min(n,from==='cash'?s.cash:s.bank);if(amt<=0)return say('Nothing to move.');s[from]-=amt;s[to]+=amt;say(`${to==='bank'?'Deposited':'Withdrew'} $${amt}.`);save()};
G.bank=(where='Bank')=>{const s=G.s;s.bank??=0;panel(where,`Cash $${s.cash} · Bank $${s.bank}. Police cannot take what is in the bank.`,[['Deposit $20',()=>transfer('cash','bank',20)],['Deposit all',()=>transfer('cash','bank',1e9)],['Withdraw $20',()=>transfer('bank','cash',20)],['Withdraw all',()=>transfer('bank','cash',1e9)]])};
const atms=[[-28,28],[28,-28],[72,16],[-72,-16],[16,72],[-16,-72]].map(([x,z])=>{const g=new T.Group();g.position.set(x,0,z);const b=(c,y,w,h,d,dz=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}));m.position.set(0,y,dz);g.add(m)};b('#1f4f8f',1.1,1.3,2.2,.8);b('#7dffb0',1.5,.8,.6,.1,.42);b('#ffd23c',2.35,1.3,.25,.8);G.scene.add(g);return {x,z,g}});
const shops=['phone','clothes','store','guns','cards','dice'],cold={};
function stickUp(k){const s=G.s,now=s.clock;if(now<(cold[k]||0))return say('Register is empty. Come back later.');cold[k]=now+120;const armed=s.weapon&&s.weapon!=='Fists';
 if(!armed&&Math.random()<.35){G.crime?.(1,'The clerk hit the alarm.');return say('Clerk: You ain’t even strapped. Get out!')}
 const n=rnd(30,armed?140:80);s.cash+=n;s.licks=(s.licks||0)+1;G.crime?.(armed?2:1,`Robbery: $${n}.`);G.events?.emit('business-disruption',{sector:k==='phone'?'technology':'retail',amount:n,place:k});save()}
// Explicit fictional in-person event. Starting, waiting, aiming or injuring
// somebody never credits money. Only one player-confirmed result can settle it.
let activeEncounter=null,target=null;
const gameReady=()=>G.playing&&!G.paused&&!G.car&&!G.ride&&!G.heroDown&&!G.cine&&!G.cinematicInputLocked?.()&&!G.aircraft?.active&&!G.phoneOpen&&!G.wheelOpen&&!G.minigameActive&&document.getElementById('panel').hidden;
const memoryFor=n=>Number.isInteger(n?.rid)&&G.population?.records?.[n.rid]?G.population.memory(n.rid):null;
function eligible(n,{current=false}={}){
 const h=G.hero.position,m=memoryFor(n),p=n?.g?.position;
 return !!(gameReady()&&m&&!m.deceased&&!n.dead&&!n.down&&!n.angry&&!n.cop&&!n.officer&&!n.crew&&!n.vehicle&&!n.emergencyCarried&&!n.emergencyCase&&!n.calling&&p&&n.g.parent===G.scene&&n.g.visible!==false&&Math.abs(h.y-p.y)<1.35&&Math.hypot(h.x-p.x,h.z-p.z)<3.2&&G.los(h,p)!==false&&(current||!(m.encounterCooldown>G.s.clock)&&!(n.robbed>G.s.clock)&&(!n.activityOverride||n.activityOverride==='pointed-reaction')));
}
function closeEncounter(reason='interrupted'){
 const e=activeEncounter;if(!e)return false;activeEncounter=null;const n=e.n;
 if(n.activityOverride==='player-encounter'){n.activityOverride=null;n.squat=e.squat;n.replanPending=true}
 if(n.g?.h7?.pose==='hands-up'){n.g.h7.pose='idle';n.g.h7.poseUntil=0}
 G.events?.emit?.('player-encounter',{id:e.id,targetId:n.rid,state:reason,position:{x:n.g.position.x,z:n.g.position.z}});
 return true
}
function startEncounter(n){
 if(activeEncounter||!eligible(n))return false;const p=n.g.position,m=memoryFor(n),s=G.s;
 s.streetEncounterSeq=Math.max(0,Number(s.streetEncounterSeq)||0)+1;activeEncounter={id:'street-event-'+s.streetEncounterSeq,n,owner:s,squat:n.activityOverride==='pointed-reaction'?false:!!n.squat,elapsed:0,stage:'waiting',used:false,health:n.hp};
 n.activityOverride='player-encounter';n.squat=true;n.callInterrupted=true;n.g.rotation.y=Math.atan2(G.hero.position.x-p.x,G.hero.position.z-p.z);m.encounterCooldown=(s.clock||0)+200;
 G.clearNPCSelection?.();G.crime?.(1,'Street confrontation reported.',false,p);G.events?.emit?.('player-encounter',{id:activeEncounter.id,targetId:n.rid,state:'started',position:{x:p.x,z:p.z}});say('Street encounter · stay nearby or walk away to cancel.',2);save();return true
}
function confirmEncounter(){
 const e=activeEncounter;if(!e||e.stage!=='ready'||e.owner!==G.s||!eligible(e.n,{current:true})||e.used)return false;const n=e.n,m=memoryFor(n),before=G.s.cash;
 m.cash??=Math.max(0,Math.floor(Number(n.record?.cash)||0));const amount=settleEncounter(G.s,m,{id:e.id,confirmed:true,eligible:true,used:e.used});
 e.used=true;if(amount){G.campaign?.recordCash?.(amount,'questionable','game-incident',before);say('Game encounter completed. +$'+amount,2)}else say('Game encounter completed · no cash available.',2);
 closeEncounter('completed');save();return true
}
function encounterTick(dt){
 const e=activeEncounter;if(!e)return;
 if(e.owner!==G.s||!eligible(e.n,{current:true})||e.n.activityOverride!=='player-encounter'||e.n.hp!==e.health){closeEncounter();return}
 const n=e.n,p=n.g.position,h=G.hero.position;e.elapsed+=Math.max(0,dt);n.g.rotation.y=Math.atan2(h.x-p.x,h.z-p.z);G.poseH7?.(n.g,'hands-up',1,.35);
 if(e.elapsed>=.9&&e.stage==='waiting'){e.stage='ready';say('Choose the highlighted interaction or walk away.',1.8)}
 if(e.elapsed>5)closeEncounter('expired')
}
G.streetEncounter={eligible,start:startEncounter,confirm:confirmEncounter,cancel:closeEncounter,get active(){return activeEncounter},get canConfirm(){return activeEncounter?.stage==='ready'}};
rob.onclick=()=>{if(!gameReady())return;if(activeEncounter){confirmEncounter();return}if(target)target()};
G.hooks.push((dt)=>{encounterTick(dt);target=null;if(gameReady()){
 const h=G.hero.position;
 if(!activeEncounter){
  const n=(G.people||[]).filter(n=>eligible(n)).sort((a,b)=>Math.hypot(a.g.position.x-h.x,a.g.position.z-h.z)-Math.hypot(b.g.position.x-h.x,b.g.position.z-h.z))[0];
  if(n)target=()=>startEncounter(n);
  if(!target)for(const k of shops){const d=PLACES[k].door;if(Math.hypot(d.x-h.x,d.z-h.z)<5){target=()=>stickUp(k);break}}
 }
 for(const a of atms)if(Math.hypot(a.x-h.x,a.z-h.z)<3)G.action={label:'ATM',run:()=>G.bank('ATM')}
 }
 rob.textContent=activeEncounter?(activeEncounter.stage==='ready'?'Confirm':'Wait…'):'Rob';rob.disabled=!!activeEncounter&&activeEncounter.stage!=='ready';
 rob.hidden=!gameReady()||(!target&&!activeEncounter)
});
G.atms=atms;

/* ---------- someone hits you up for a lick ---------- */
let next=60;function offer(){const s=G.s,from=pick(s.contacts.length?s.contacts:['A dude on the corner']),k=pick(shops),p=PLACES[k],cut=rnd(60,200);
 G.side?.lick(from,p.door,cut+80,pick(['Rider','Hustler','Scared','Snake']),p.name)}
/* Street dice: choose a living resident group at a walkable corner, never create extra people. */
const candidates=[];for(let x=-132;x<=132;x+=44)for(let z=-132;z<=132;z+=44){let px=x+14.5,pz=z+14.5;if(!G.blocked(px,pz,.8))candidates.push({x:px,z:pz})}
let diceGroup=null,nextGroup=0;
const live=n=>!!n?.g&&!n.dead&&!n.down&&!n.angry&&!n.cop&&!n.vehicle&&!n.crew;
function releaseDice(){if(!diceGroup)return;for(const n of diceGroup.men){n.activityOverride=null;n.squat=false;n.g.position.y=0}diceGroup=null}
function gatherDice(){const s=G.s;if(!candidates.length)return;const spot=pick(candidates),men=(G.people||[]).filter(n=>live(n)&&!n.squat&&!n.activityOverride&&n.g.position.x<500&&(n.goal==='social'||n.goal==='gamble'||n.activity==='dice')).sort((a,b)=>Math.hypot(a.g.position.x-spot.x,a.g.position.z-spot.z)-Math.hypot(b.g.position.x-spot.x,b.g.position.z-spot.z)).slice(0,3);if(men.length<2)return;diceGroup={...spot,men,until:s.clock+90};men.forEach((n,i)=>{n.activityOverride='dice';n.squat=true;n.diceTarget={x:spot.x+Math.cos(i*2.1)*1.5,z:spot.z+Math.sin(i*2.1)*1.5}})}
G.streetDicePlayers=()=>diceGroup?.men.filter(n=>live(n)&&Math.hypot(n.g.position.x-diceGroup.x,n.g.position.z-diceGroup.z)<4)||[];
G.hooks.push((dt,t)=>{if(!G.playing)return;const s=G.s,h=G.hero.position;
 if(G.who!==s){releaseDice();G.who=s;for(const n of G.people||[])n.crew=(s.crew||[]).includes(n.name)}
 if(!G.onlineMode&&(next-=dt)<0){next=170+Math.random()*120;if(!G.cine&&!G.wanted)offer()}
 if(!diceGroup&&(nextGroup-=dt)<=0){nextGroup=20;gatherDice()}
 if(diceGroup){if(s.clock>diceGroup.until||diceGroup.men.filter(live).length<2)releaseDice();else{
 for(const n of diceGroup.men.filter(live)){const p=n.g.position,q=n.diceTarget,dist=Math.hypot(q.x-p.x,q.z-p.z);if(dist>.8){move(p,(q.x-p.x)/dist*Math.min(dt*2.5,dist),(q.z-p.z)/dist*Math.min(dt*2.5,dist));n.g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);walk(n.g,true,t)}else{n.g.rotation.y=Math.atan2(diceGroup.x-p.x,diceGroup.z-p.z);walk(n.g,false,t)}}
 if(!G.car&&!G.ride&&Math.hypot(diceGroup.x-h.x,diceGroup.z-h.z)<4&&G.streetDicePlayers().length>=2)G.action={label:'Shoot dice',run:()=>{if(G.streetDicePlayers().length>=2)G.dice?.({title:'Street dice',bet:10,players:G.streetDicePlayers})}}}}
 let foe=(G.people||[]).find(n=>n.angry&&!n.dead&&!n.down);for(const n of G.people||[])if(n.crew&&!n.dead&&!n.down){const p=n.g.position,q=foe&&foe.g.position.distanceTo(h)<14?foe.g.position:h,d=Math.hypot(q.x-p.x,q.z-p.z),stop=q===h?3:1.6;if(d>stop)move(p,(q.x-p.x)/d*7*dt,(q.z-p.z)/d*7*dt);n.g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);walk(n.g,d>stop,t);if(q!==h&&d<2&&(n.cool=(n.cool||0)-dt)<=0){n.cool=1.1;G.hurt(foe,15)}}});
/* ---------- full map: places unlock as you get near them ---------- */
// The live pause map is the only map UI; do not generate a second outdated map.
const radar=document.getElementById('radar');radar.style.pointerEvents='auto';
radar.onclick=()=>{if(G.playing)G.openMap?.()};
G.hooks.push(()=>{const s=G.s,h=G.hero.position;s.seen||=['prison','home'];for(const [k,p] of Object.entries(PLACES))if(!s.seen.includes(k)&&Math.hypot(p.door.x-h.x,p.door.z-h.z)<22){s.seen.push(k);say('Unlocked on map: '+p.name)}
 const d=PLACES.hospital.door;if(!G.car&&Math.hypot(d.x-h.x,d.z-h.z)<5)G.action={label:'Doctor',run:()=>panel('General Hospital','Full check-up.',[['Heal — $20',()=>{if(s.cash<20)return say('Not enough cash.');s.cash-=20;s.hp=100}]])}});
