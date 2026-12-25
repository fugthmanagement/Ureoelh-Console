// Robbery, ATMs, the phone bank.
import * as T from './vendor/three.module.js';
import {G,PLACES,panel,say,save} from './city3d.js?v=5';
const rnd=(a,b)=>Math.floor(a+Math.random()*(b-a)),pick=a=>a[Math.random()*a.length|0];
const acts=document.getElementById('acts'),rob=document.createElement('button');rob.textContent='Rob';rob.hidden=true;acts.append(rob);
const move=(from,to,n)=>{const s=G.s;s.bank??=0;const amt=Math.min(n,from==='cash'?s.cash:s.bank);if(amt<=0)return say('Nothing to move.');s[from]-=amt;s[to]+=amt;say(`${to==='bank'?'Deposited':'Withdrew'} $${amt}.`);save()};
G.bank=(where='Bank')=>{const s=G.s;s.bank??=0;panel(where,`Cash $${s.cash} · Bank $${s.bank}. Police cannot take what is in the bank.`,[['Deposit $20',()=>move('cash','bank',20)],['Deposit all',()=>move('cash','bank',1e9)],['Withdraw $20',()=>move('bank','cash',20)],['Withdraw all',()=>move('bank','cash',1e9)]])};
const atms=[[-28,28],[28,-28],[72,16],[-72,-16],[16,72],[-16,-72]].map(([x,z])=>{const g=new T.Group();g.position.set(x,0,z);const b=(c,y,w,h,d,dz=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}));m.position.set(0,y,dz);g.add(m)};b('#1f4f8f',1.1,1.3,2.2,.8);b('#7dffb0',1.5,.8,.6,.1,.42);b('#ffd23c',2.35,1.3,.25,.8);G.scene.add(g);return {x,z}});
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
