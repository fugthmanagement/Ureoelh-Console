// Extras on top of city-buildings: deeds, licks with your people, repeat-buyer deliveries, scouting, East Side map.
import * as T from './vendor/three.module.js';
import {G,PLACES,buildings,say,save,panel} from './city3d.js?v=304';
const HALF=166,S=()=>G.s;
const bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);p.add(m)};
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const spotOut=()=>{const doors=buildings.map(b=>b.door).filter(p=>p&&Number.isFinite(p.x+p.z)&&!G.blocked(p.x,p.z,.7));return doors[Math.random()*doors.length|0]||PLACES.store.door};
const go=(text,x,z,pay=0)=>G.side?.add('Contact',text,{x,z},pay),done=text=>G.side?.list().filter(h=>h.title===text).forEach(h=>G.side.drop(h));
/* ---- who your people are ---- */
const TRAITS=[['Rider','down for any lick'],['Hustler','in if the cut is fair'],['Scared','will not rob anybody'],['Snake','says yes, then takes your money'],['Civilian','just a friend']];
const trait=n=>TRAITS[hash(n)%TRAITS.length];
let lick=null;
function setupLick(name){const [kind]=trait(name);if(kind==='Scared'||kind==='Civilian')return say(`${name}: "Nah, that ain't me."`,3);const {x,z}=spotOut();G.side?.lick(name,{x,z},300+Math.random()*700|0,kind,'their spot')}
function hitLick(){const l=lick;lick=null;panel(`${l.name}: "Somebody inside is holding $${l.take}."`,'How are we doing this?',[
 ['Quiet: in through the back',()=>{const ok=Math.random()<.65;if(ok)pay(l,.5);else{say('They woke up! Run!',3);G.crime?.(2,'Break-in reported.')}}],
 ['Loud: kick the door',()=>{pay(l,.6);G.crime?.(3,'Home invasion!')}],['Call it off',()=>say(`${l.name}: "Man, you wasting my time."`)]])}
function pay(l,share){if(l.kind==='Snake'&&Math.random()<.6){S().cash=Math.max(0,S().cash-80);say(`${l.name} ran off with the bag and lifted $80 off you.`,5);return}const v=l.take*(l.kind==='Rider'?share+.1:share)|0;S().cash+=v;S().licks=(S().licks||0)+1;say(`Your cut: $${v}.`,4);save()}
const pendingOrder=()=>S().repeatOrder||null;
function clearOrder(o){for(const h of G.side?.list().filter(h=>h.type==='delivery'&&h.missionKey===o.id)||[])G.side.drop(h);S().repeatOrder=null;save()}
function markOrder(o){G.side?.add('Customer','Deliver to '+o.name,o,0,900,{type:'delivery',missionKey:o.id})}
function buyerOrder(c){const existing=pendingOrder();if(existing){markOrder(existing);return say('Finish the current delivery first.',3)}const h=S().hustle;if(!h?.bags)return say('No bags ready. Break some down first.');const {x,z}=spotOut(),n=c.purchases||1,units=Math.min(h.bags,1+Math.min(3,n/2|0)),o=S().repeatOrder={id:'delivery-'+Date.now(),name:c.name,x,z,units,price:units*(h.size||1)*(10+Math.min(5,n))};markOrder(o);say(`${c.name}: "Bring ${units}. I got $${o.price}."`,4);save()}
function people(){const names=[...new Set(S().contacts||[])],buyers=[...(S().customers||[])].sort((a,b)=>b.purchases-a.purchases),o=pendingOrder();panel('Licks & repeat buyers',names.length||buyers.length?'Who is down, and who keeps buying.':'No numbers yet. Talk to people and sell to them.',[
 ...(o?[[o.name+' · active delivery',()=>markOrder(o)],['Cancel delivery',()=>clearOrder(o)]]:[]),...buyers.map(c=>[`💰 ${c.name} — bought ${c.purchases}x`,()=>buyerOrder(c)]),...names.map(n=>[`${n} — ${trait(n)[0]}: ${trait(n)[1]}`,()=>setupLick(n)])])}
(G.phoneApps||=[]).push(['🤝','Licks & Buyers','#5e5ce6',()=>{G.hustle?.close?.();people()}]);
/* ---- reaching a mission marker means doing something there ---- */
let briefed='',wait=0,intel=null;const gems=[0,1,2].map(()=>{const m=new T.Mesh(new T.OctahedronGeometry(.6),new T.MeshBasicMaterial({color:'#ffd23c'}));m.visible=false;G.scene.add(m);return m});
const TIPS=['Two guards, one camera on the side.','The owner leaves at night.','Somebody inside already knows your face.','Cash moves every few hours. You are early.','The back way is clear if you keep your head down.'];
function scout(x,z,text,then,key=text){if(intel)return say('Finish the current scouting task first.',3);if((S().scoutedContracts||={})[key])return say('You already collected this scouting payment.',3);intel={left:3,text,end:90,then,key,save:S()};const chosen=[];gems.forEach(m=>{let pos=null;for(let k=0;k<90;k++){const a=Math.random()*Math.PI*2,d=7+Math.random()*9,p={x:x+Math.cos(a)*d,z:z+Math.sin(a)*d};if(!G.blocked(p.x,p.z,1)&&chosen.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>3)){pos=p;break}}if(!pos){const p=spotOut();pos={x:p.x,z:p.z}}chosen.push(pos);m.position.set(pos.x,1.2,pos.z);m.visible=true});say('Grab the 3 pieces of intel around here. 90 seconds.',5)}
/* big map shows the East Side too */
G.mapExtra=(g,X)=>{const r=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(X(x-w/2),X(z-d/2),X(x+w/2)-X(x-w/2),X(z+d/2)-X(z-d/2))};r(HALF+79,0,142,240,'#4a4f58');for(const z of [-60,0,60])r(HALF+79,z,142,12,'#22252b');for(let i=0;i<3;i++)for(const z of [-96,-30])r(HALF+34+i*40,z,24,14,i===1&&z===-96?'#ff5a5a':'#8a4b38');for(let i=0;i<5;i++)for(const z of [28,92])r(HALF+22+i*27,z,13,11,'#b9a184');g.fillStyle='#fff';g.font='bold 11px system-ui';g.fillText('PROJECTS',X(HALF+50),X(-108));g.fillText('SUBURBS',X(HALF+50),X(112))};
const deeded=new Set();let rent=0;
function deed(m){const own=S().property||={},price=m.kind==='bank'?3000:m.kind==='apartment'?700:1500;if(own[m.id])return say('You own this place. It pays you every few minutes.',3);panel('Buy this building',`It earns $${price/20} every few minutes, paid to your bank.`,[[`Buy — $${price}`,()=>{if(S().cash<price)return say('You need $'+price+'.');S().cash-=price;own[m.id]=price/20;say('It is yours.');save()}]])}
G.scout=scout;
G.hooks.push(dt=>{if(!G.playing)return;const h=G.hero.position;
 for(const m of G.buildingInteriors?.rooms.values()||[])if(!deeded.has(m)){deeded.add(m);m.spots.push({x:m.x-m.w+1.3,z:m.z+m.d-2,label:'Deed',run:()=>deed(m)})}
 if((rent+=dt)>240){rent=0;const v=Object.values(S().property||{}).reduce((a,b)=>a+b,0);if(v){S().bank=(S().bank||0)+v;say(`🏢 Your buildings paid $${v} to your bank.`,4)}}
 if(intel&&intel.save!==S()){gems.forEach(m=>m.visible=false);intel=null}
 if(intel){intel.end-=dt;for(const m of gems){m.rotation.y+=dt*3;if(m.visible&&Math.hypot(m.position.x-h.x,m.position.z-h.z)<1.8){m.visible=false;intel.left--;say(`Intel ${3-intel.left}/3`,2)}}
  if(!intel.left){const q=intel;intel=null;if(!(S().scoutedContracts||={})[q.key]){S().scoutedContracts[q.key]=true;S().cash+=120;S().rep=(S().rep||0)+1;q.then?.();save();say('Scouted. You know the layout now. +$120 tip money.',5)}}else if(intel.end<=0){gems.forEach(m=>m.visible=false);intel=null;say('The window closed. Handle it anyway.',4)}}
 if(G.car||h.x>500)return;
 if(lick&&Math.hypot(lick.x-h.x,lick.z-h.z)<5){G.action={label:'Hit the lick',run:hitLick};return}
 const o=pendingOrder();if(o&&!G.ride&&!G.contractAction&&Math.hypot(o.x-h.x,o.z-h.z)<5)G.contractAction=G.action={label:'Hand it over · '+o.name,run:()=>panel('Repeat delivery',o.name+' ordered '+o.units+' item(s). Payment: $'+o.price,[['Confirm handover',()=>{if(pendingOrder()?.id!==o.id)return;const stash=S().hustle,c=(S().customers||[]).find(q=>q.name===o.name);if(!stash||stash.bags<o.units||!c)return say('Bring the full order first.',3);stash.bags-=o.units;stash.soldBags=(stash.soldBags||0)+o.units;S().cash+=o.price;c.purchases++;c.total=(c.total||0)+o.price;c.loyalty=Math.min(100,(c.loyalty||0)+12);clearOrder(o);say('+$'+o.price+'. '+o.name+' will hit you up again.',4);save()}],['Cancel delivery',()=>clearOrder(o)]])}});
