// Extras on top of city-buildings: deeds, licks with your people, repeat-buyer deliveries, scouting, East Side map.
import * as T from './vendor/three.module.js';
import {G,PLACES,buildings,say,save,panel} from './city3d.js?v=14';
const HALF=166,S=()=>G.s;
const bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);p.add(m)};
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const spotOut=()=>buildings[Math.random()*buildings.length|0].door;
const go=(text,x,z)=>{G.manual=true;G.objective={text,x,z};S().way={x,z}},done=()=>{G.manual=false;G.objective={text:'Free roam'};S().way=null};
/* ---- who your people are ---- */
const TRAITS=[['Rider','down for any lick'],['Hustler','in if the cut is fair'],['Scared','will not rob anybody'],['Snake','says yes, then takes your money'],['Civilian','just a friend']];
const trait=n=>TRAITS[hash(n)%TRAITS.length];
let lick=null;
function setupLick(name){const [kind]=trait(name);if(kind==='Scared'||kind==='Civilian')return say(`${name}: "Nah, that ain't me."`,3);const {x,z}=spotOut();lick={name,kind,x,z,take:300+Math.random()*700|0,met:false};go(`Lick with ${name}`,x,z);say(`${name}: "I got one. Meet me there."`,4)}
function hitLick(){const l=lick;lick=null;done();panel(`${l.name}: "Somebody inside is holding $${l.take}."`,'How are we doing this?',[
 ['Quiet: in through the back',()=>{const ok=Math.random()<.65;if(ok)pay(l,.5);else{say('They woke up! Run!',3);G.crime?.(2,'Break-in reported.')}}],
 ['Loud: kick the door',()=>{pay(l,.6);G.crime?.(3,'Home invasion!')}],['Call it off',()=>say(`${l.name}: "Man, you wasting my time."`)]])}
function pay(l,share){if(l.kind==='Snake'&&Math.random()<.6){S().cash=Math.max(0,S().cash-80);say(`${l.name} ran off with the bag and lifted $80 off you.`,5);return}const v=l.take*(l.kind==='Rider'?share+.1:share)|0;S().cash+=v;S().licks=(S().licks||0)+1;say(`Your cut: $${v}.`,4);save()}
let order=null;
function buyerOrder(c){const h=S().hustle;if(!h?.bags)return say('No bags ready. Break some down first.');const {x,z}=spotOut(),n=c.purchases||1,units=Math.min(h.bags,1+Math.min(3,n/2|0));order={c,x,z,units,price:units*(h.size||1)*(10+Math.min(5,n))};go(`Deliver to ${c.name}`,x,z);say(`${c.name}: "Bring ${units}. I got $${order.price}."`,4)}
function people(){const names=[...new Set(S().contacts||[])],buyers=[...(S().customers||[])].sort((a,b)=>b.purchases-a.purchases);panel('Licks & repeat buyers',names.length||buyers.length?'Who is down, and who keeps buying.':'No numbers yet. Talk to people and sell to them.',[
 ...buyers.map(c=>[`💰 ${c.name} — bought ${c.purchases}x`,()=>buyerOrder(c)]),...names.map(n=>[`${n} — ${trait(n)[0]}: ${trait(n)[1]}`,()=>setupLick(n)])])}
(G.phoneApps||=[]).push(['🤝','Licks & Buyers','#5e5ce6',()=>{document.querySelectorAll('div[style*="inset:0"][style*="z-index:25"]').forEach(e=>e.remove());people()}]);
/* ---- reaching a mission marker means doing something there ---- */
let briefed='',wait=0,intel=null;const gems=[0,1,2].map(()=>{const m=new T.Mesh(new T.OctahedronGeometry(.6),new T.MeshBasicMaterial({color:'#ffd23c'}));m.visible=false;G.scene.add(m);return m});
const TIPS=['Two guards, one camera on the side.','The owner leaves at night.','Somebody inside already knows your face.','Cash moves every few hours. You are early.','The back way is clear if you keep your head down.'];
function scout(x,z,text){intel={left:3,text,end:90};gems.forEach((m,i)=>{let px=x,pz=z;for(let k=0;k<30;k++){const a=Math.random()*7,dist=7+Math.random()*9;px=x+Math.cos(a)*dist;pz=z+Math.sin(a)*dist;if(!G.blocked(px,pz,1))break}m.position.set(px,1.2,pz);m.visible=true});say('Grab the 3 pieces of intel around here. 90 seconds.',5)}
/* big map shows the East Side too */
G.mapExtra=(g,X)=>{const r=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(X(x-w/2),X(z-d/2),X(x+w/2)-X(x-w/2),X(z+d/2)-X(z-d/2))};r(HALF+79,0,142,240,'#4a4f58');for(const z of [-60,0,60])r(HALF+79,z,142,12,'#22252b');for(let i=0;i<3;i++)for(const z of [-96,-30])r(HALF+34+i*40,z,24,14,i===1&&z===-96?'#ff5a5a':'#8a4b38');for(let i=0;i<5;i++)for(const z of [28,92])r(HALF+22+i*27,z,13,11,'#b9a184');g.fillStyle='#fff';g.font='bold 11px system-ui';g.fillText('PROJECTS',X(HALF+50),X(-108));g.fillText('SUBURBS',X(HALF+50),X(112))};
/* your apartment door, lit and labelled so it is easy to find */
bx(G.scene,'#2bd56f',HALF+74,1.6,-88.85,3,3.2,.1);{const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#04150b';g.fillRect(0,0,512,96);g.fillStyle='#4dffa0';g.font='bold 48px system-ui';g.textAlign='center';g.fillText('YOUR APARTMENT',256,64);const m=new T.Mesh(new T.PlaneGeometry(10,1.9),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));m.position.set(HALF+74,4.6,-88.7);G.scene.add(m)}
const deeded=new Set();let rent=0;
function deed(m){const own=S().property||={},price=m.kind==='bank'?3000:m.kind==='apartment'?700:1500;if(own[m.id])return say('You own this place. It pays you every few minutes.',3);panel('Buy this building',`It earns $${price/20} every few minutes, paid to your bank.`,[[`Buy — $${price}`,()=>{if(S().cash<price)return say('You need $'+price+'.');S().cash-=price;own[m.id]=price/20;say('It is yours.');save()}]])}
G.scout=scout;
G.hooks.push(dt=>{if(!G.playing)return;const h=G.hero.position;
 for(const m of G.buildingInteriors?.rooms.values()||[])if(!deeded.has(m)){deeded.add(m);m.spots.push({x:m.x-m.w+1.3,z:m.z+m.d-2,label:'Deed',run:()=>deed(m)})}
 if((rent+=dt)>240){rent=0;const v=Object.values(S().property||{}).reduce((a,b)=>a+b,0);if(v){S().bank=(S().bank||0)+v;say(`🏢 Your buildings paid $${v} to your bank.`,4)}}
 if(intel){intel.end-=dt;for(const m of gems){m.rotation.y+=dt*3;if(m.visible&&Math.hypot(m.position.x-h.x,m.position.z-h.z)<1.8){m.visible=false;intel.left--;say(`Intel ${3-intel.left}/3`,2)}}
  if(!intel.left){S().cash+=120;S().rep=(S().rep||0)+1;say('Scouted. You know the layout now. +$120 tip money.',5);intel=null}else if(intel.end<=0){gems.forEach(m=>m.visible=false);intel=null;say('The window closed. Handle it anyway.',4)}}
 if(G.car||h.x>500)return;
 if(lick&&Math.hypot(lick.x-h.x,lick.z-h.z)<5){G.action={label:'Hit the lick',run:hitLick};return}
 if(order&&Math.hypot(order.x-h.x,order.z-h.z)<5)G.action={label:'Hand it over',run:()=>{const o=order;order=null;S().hustle.bags-=o.units;S().cash+=o.price;o.c.purchases++;o.c.total=(o.c.total||0)+o.price;done();say(`+$${o.price}. ${o.c.name} will hit you up again.`,4);save()}}});
