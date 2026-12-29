// Side hustles, hit-up calls, licks with a partner and cousin talks. The main mission and its waypoint are never touched here.
import {G,PLACES,person,walk,move,say,save,panel} from './city3d.js?v=23';
import {pedestrianGraph,sidewalkRoute} from './city-population-brain.js?v=2';
const S=()=>G.s,list=()=>S().side||=[],me=()=>(G.car?.g||G.ride?.g||G.hero).position,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const el=(css,text,tag='div')=>{const e=document.createElement(tag);e.style.cssText=css;if(text!=null)e.textContent=text;return e};
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const tracked=()=>list().find(h=>h.id===S().sideTrack);
/* ---- incoming calls: a card at the side, the game keeps going ---- */
const ring=el('position:fixed;right:8px;top:64px;width:min(250px,60vw);z-index:9;background:#10172cf2;border:1px solid #39e8ff;border-radius:16px;color:#fff;padding:10px;font:600 13px system-ui'),tag=el('position:fixed;right:8px;top:64px;z-index:8;background:#10172ce6;border:1px solid #ffd36a;border-radius:12px;color:#fff;font:800 12px system-ui;padding:7px 10px;text-align:right;white-space:pre');
ring.hidden=tag.hidden=true;ring.id='sideRing';tag.id='sideTag';document.body.append(ring,tag);
let ringing=null;
function offer(h){h={id:'h'+Date.now()+(Math.random()*999|0),left:300,pay:0,...h};if(list().length>=8)return;list().push({...h,status:'new'});const item=list().at(-1);ringing={item,left:20};
 ring.replaceChildren(el('font-weight:900','📱 '+h.from),el('margin:4px 0;opacity:.9',h.text));
 const row=el('display:flex;gap:6px');for(const [t,c,f] of [['I’m in','#1f8f4e',()=>accept(item)],['Later','#333c55',()=>{}],['Pass','#8f2c3a',()=>drop(item)]]){const b=el(`flex:1;padding:8px 4px;border:0;border-radius:10px;background:${c};color:#fff;font:800 12px system-ui`,t,'button');b.onclick=()=>{ringing=null;ring.hidden=true;f();save()};row.append(b)}ring.append(row);ring.hidden=false;return item}
function accept(h){if(!list().includes(h))return;h.status='on';S().sideTrack=h.id;if(h.type==='lick'){h.stage='pickup';h.x=h.meet.x;h.z=h.meet.z}say(h.type==='lick'?`Pick ${h.from} up first. Your main mission stays put.`:'Added to your side hustles.',4);save()}
function drop(h){if(!h)return;const i=list().indexOf(h);if(i>=0)list().splice(i,1);if(ringing?.item===h){ringing=null;ring.hidden=true}if(S().sideTrack===h.id)S().sideTrack=null;if(h.type==='lick')gone(h);save()}
function done(h,pay,line){if(!list().includes(h)||h.status!=='on'||h.claimed)return;h.claimed=true;S().cash=(S().cash||0)+pay;S().rep=(S().rep||0)+1;if(h.type==='favor')G.recordFavor?.(h);drop(h);say(line||`Side hustle done: +$${pay}`,5);save()}
function checkIn(h){panel('Contract check-in',h.text+'\n\nYou made it to the right place. Confirm your check-in to collect the agreed payment.',[['Check in · collect $'+h.pay,()=>done(h,h.pay)],['Review details',()=>say(h.text,5)],['Cancel contract',()=>drop(h)]])}
/* ---- the phone list ---- */
function open(){panel('⏱ Side hustles',list().length?'Tap one to follow it. The main mission keeps its own marker.':'Nothing on the table. People will call.',[
 ...list().map(h=>[`${S().sideTrack===h.id?'▶ ':''}${h.from}: ${h.title} · $${h.pay} · ${h.stage==='away'?'GET AWAY':['journal','activity','delivery','contract'].includes(h.type)?'MARKER':clock(h.left)}`,()=>{if(h.status!=='on')accept(h);else{S().sideTrack=S().sideTrack===h.id?null:h.id;say(S().sideTrack?'Following '+h.title:'Stopped following.',2);save()}}]),
 ...(tracked()?[['✖ Drop the one I am following',()=>drop(tracked())]]:[])])}
(G.phoneApps||=[]).unshift(['⏱','Hustles','#ff9f0a',()=>{G.hustle?.close?.();open()}]);
/* ---- licks: your partner has to be with you, going in and getting out ---- */
const pals=new Map();
function gone(h){const pal=pals.get(h.id);if(pal){const n=pal.userData.sideResident;if(n){const prior=pal.userData.sidePrior;n.activityOverride=prior?.activity??null;n.squat=prior?.squat??false;pal.visible=prior?.visible??true;if(prior?.position)pal.position.copy(prior.position);delete pal.userData.sideResident;delete pal.userData.sidePrior}pals.delete(h.id)}}
function safeMeet(p){for(let r=0;r<=20;r+=2)for(let a=0;a<8;a++){const x=p.x+Math.cos(a*Math.PI/4)*r,z=p.z+Math.sin(a*Math.PI/4)*r;if(!G.blocked(x,z,.7))return {x,z}}return p}

function lick(from,target,take,kind='Hustler',name){const h=me(),a=Math.random()*6.28,pool=(G.people||[]).filter(n=>n.g&&n.g.position.x<500&&!n.down&&!n.cop&&!n.angry&&!n.activityOverride&&!n.crew&&!n.vehicle&&!n.squat),resident=pool.find(n=>n.name===from)||pool.find(n=>n.name?.split(' ')[0]===from)||pool.sort((a,b)=>dist(a.g.position,h)-dist(b.g.position,h))[0];if(!resident)return;return offer({type:'lick',actorId:resident.rid,from:resident.name||from,title:'Lick: '+(name||'a spot'),text:`“I got a lick. $${take} inside. Come get me.”`,pay:take,left:420,kind,meet:safeMeet({x:resident.g.position.x,z:resident.g.position.z}),target:{x:target.x,z:target.z}})}
let followGraph=null,followSource=null;
function companionStep(pal,p,dt,t){const pos=pal.position;let dest=p;if(!G.los(pos,p)&&p.x<500&&pos.x<500){if(followSource!==G.roadNetwork){followSource=G.roadNetwork;followGraph=pedestrianGraph(followSource?.xs||[],followSource?.zs||[],G.blocked)}let r=pal.userData.sideRoute;if(!r||dist(r.target,p)>7||!r.path.length){r=pal.userData.sideRoute={target:{x:p.x,z:p.z},path:sidewalkRoute(pos,p,followGraph,G.blocked)}}while(r.path.length&&dist(pos,r.path[0])<.8)r.path.shift();dest=r.path[0]||p}else delete pal.userData.sideRoute;const d=dist(pos,dest);if(d>.1){const dx=(dest.x-pos.x)/d,dz=(dest.z-pos.z)/d,v=Math.min(d,Math.min(13,6+d*.4)*dt);move(pos,dx*v,dz*v);pal.rotation.y=Math.atan2(dx,dz);walk(pal,true,t)}}
function runLick(h,dt,t){if(h.x===undefined)return;const p=me();
 let pal=pals.get(h.id);
 if(!pal){const pool=(G.people||[]).filter(n=>n.g&&!n.down&&!n.cop&&!n.angry&&!n.activityOverride&&!n.crew&&!n.vehicle&&!n.squat);const resident=pool.find(n=>n.rid===h.actorId||n.name===h.from)||(h.actorId==null?pool.find(n=>n.g.position.x<500):null);if(!resident){if(h.id===S().sideTrack)say('Contact is busy right now; check the pickup again shortly.',.5);return}pal=resident.g;pal.userData.sidePrior={activity:resident.activityOverride,squat:resident.squat,visible:pal.visible,position:pal.position.clone()};resident.activityOverride='mission';resident.squat=true;pal.userData.sideResident=resident;h.actorId=resident.rid;h.from=resident.name||h.from;pals.set(h.id,pal);const spot=safeMeet(h.stage==='pickup'?h.meet:{x:p.x+2,z:p.z+2});pal.position.set(spot.x,0,spot.z);if(h.stage==='pickup'){h.meet=spot;h.x=spot.x;h.z=spot.z;save()}}
 if(pal.userData.sideResident?.down){say(h.from+' cannot continue right now.',2);drop(h);return}
 const d=dist(pal.position,p);
 if(h.stage==='pickup'){pal.arms[1].rotation.x=-2.4+Math.sin(t*6)*.4;if(h.id===S().sideTrack&&d<(G.car||G.ride?7:4)&&(!(G.car||G.ride)||Math.abs((G.car||G.ride).v||0)<2)){G.sideAction=G.action={label:'Link up with '+h.from,run:()=>{h.stage='go';h.x=h.target.x;h.z=h.target.z;say(`${h.from}: “Let’s ride. Don’t leave me.”`,4);save()}}}return}
 pal.visible=!((G.car||G.ride)&&d<14);if((G.car||G.ride)&&d<14)pal.position.set(p.x+1,0,p.z+1);
 else if(d>2.6)companionStep(pal,p,dt,t);else walk(pal,false,t);
 if(h.stage==='go'&&h.id===S().sideTrack&&dist(p,h.target)<6&&!G.car&&!G.ride){if(d>10){say(`Wait for ${h.from}.`,.5);return}G.sideAction=G.action={label:'Hit the lick',run:()=>panel(`${h.from}: “How we doing this?”`,'',[['Quiet, through the back',()=>hit(h,1)],['Loud, kick the door',()=>hit(h,3)]])}}
 if(h.stage==='away'){const far=dist(p,h.target),hurt=(S().hp??100)<45;
  if((hurt&&h.kind!=='Rider')||(h.kind==='Snake'&&far>35)){gone(h);const lost=h.kind==='Snake';if(!lost)S().cash+=h.pay;say(lost?`${h.from} took the bag and ran!`:`${h.from} got scared and ran. You kept the bag: $${h.pay}.`,5);const i=list().indexOf(h);list().splice(i,1);S().sideTrack=null;save();return}
  if(d>60){say(`You left ${h.from}. No split, no friend.`,5);drop(h);return}
  if((G.storyHeatClear?.()??!G.wanted)&&far>55&&d<14){const cut=Math.ceil(h.pay*(h.kind==='Rider'?.6:.5));S().licks=(S().licks||0)+1;done(h,cut,`You and ${h.from} got away together. Your cut: $${cut}.`)}}}
function hit(h,stars){if(h.stage!=='go'||!list().includes(h))return;h.stage='away';delete h.x;h.x=h.target.x;h.z=h.target.z;G.crime?.(stars===3?3:1,stars===3?'Home invasion!':'Somebody saw you.',stars===3);say(`${h.from}: “Got it! Go go go!” Get far away and lose the heat, together.`,6);save()}
/* ---- marker, timers, arrival ---- */
let sync=0,sideSave=null;
G.hooks.push((dt,t)=>{if(!G.playing)return;G.sideAction=null;const h=tracked();if(sideSave!==S()){if(sideSave){for(const id of pals.keys())gone({id});ringing=null;ring.hidden=true}sideSave=S()}
 if(ringing){ringing.left-=dt;if(ringing.left<=0){ringing=null;ring.hidden=true}}
 ring.hidden=!ringing||!!G.cine||!document.getElementById('panel').hidden;
 for(const x of [...list()]){if(['journal','activity','delivery','contract'].includes(x.type))continue;if(x.stage==='away'){runLick(x,dt,t);continue}if((x.left-=dt)<=0){say(`Missed it: ${x.title}.`,3);drop(x);continue}if(x.type==='lick'&&x.status==='on')runLick(x,dt,t)}
 const cur=tracked();
 if(cur&&cur.status==='on'&&!['lick','journal','activity','delivery','contract'].includes(cur.type)&&!G.car&&!G.ride&&dist(me(),cur)<5){G.sideAction=G.action={label:cur.type==='favor'?'Check in · read the favor':'Finish: '+cur.title,run:()=>cur.type==='favor'?checkIn(cur):done(cur,cur.pay)}}
 tag.hidden=!cur||!ring.hidden||!!G.cine;if(cur)tag.textContent=`SIDE · ${cur.title}\n${cur.stage==='away'?'Lose the heat':['journal','activity','delivery','contract'].includes(cur.type)?'Objective':clock(cur.left)}${cur.x!==undefined&&cur.stage!=='away'?' · '+Math.round(dist(me(),cur))+'m':''}`;
 G.blips||=[];if(cur&&cur.x!==undefined&&cur.stage!=='away')G.blips.push({x:cur.x,z:cur.z,c:'#ff9f0a'})});
/* a job you pick yourself: listed, followed on the side */
function add(from,title,at,pay,left=600,meta={}){const same=list().find(h=>h.title===title&&h.type===meta.type);const h=same||(list().push({id:'h'+Date.now()+(Math.random()*999|0),from,title,x:at.x,z:at.z,pay,left,status:'on',...meta}),list().at(-1));Object.assign(h,meta,{x:at.x,z:at.z,pay,left,status:'on',stage:null});S().sideTrack=h.id;say(title+' is on your side list.',3);save();return h}
G.side={offer,add,open,lick,list,drop,blips:()=>{const c=tracked();return c&&c.x!==undefined?[{x:c.x,z:c.z,c:'#ff9f0a',t:c.title}]:[]}};
/* ---- talking face to face: camera on you and your cousin, tap for the next line ---- */
const box=el('position:fixed;left:50%;bottom:14px;transform:translateX(-50%);width:min(620px,94vw);z-index:19;background:#000d;border:1px solid #fff3;border-radius:14px;color:#fff;padding:12px 16px;font:700 16px Georgia');box.id='talkBox';box.hidden=true;document.body.append(box);
let talk=null;
G.talkScene=(lines,then)=>{end();const h=G.hero.position,f=G.hero.rotation.y,n=(G.people||[]).find(n=>n.name==='Tay'&&!n.down&&!n.activityOverride)||(G.people||[]).find(n=>!n.cop&&!n.down&&!n.angry&&!n.activityOverride&&!n.crew&&n.g);if(!n){G.cutscene(lines.map(([who,line])=>who+': '+line),h.x,h.z);then?.();return}const cuz=n.g,prior=cuz.position.clone();n.activityOverride='dialogue';n.squat=true;cuz.position.set(h.x+Math.sin(f)*1.9,0,h.z+Math.cos(f)*1.9);cuz.rotation.y=f+Math.PI;
 G.cutscene([''],h.x,h.z);if(G.cine){G.cine.dur=1e9;clearInterval(G.cine.timer);G.cine.focusHero=true}
 const reel=[...document.body.children].find(e=>e.style.zIndex==='18');if(reel)reel.hidden=true;talk={cuz,n,prior,lines,i:0,then};show();box.hidden=false};
function show(){const [who,text]=talk.lines[talk.i];box.replaceChildren(el('color:#ffc93c;font:900 12px system-ui;letter-spacing:2px',who.toUpperCase()),el('margin-top:4px',text),el('opacity:.55;font:600 11px system-ui;margin-top:6px',`tap · ${talk.i+1}/${talk.lines.length}`));talk.cuz.arms[0].rotation.x=who==='Tay'?-1.1:0}
function end(){if(!talk)return;const t=talk;talk=null;box.hidden=true;t.cuz.position.copy(t.prior);t.n.activityOverride=null;t.n.squat=false;G.endCine();t.then?.()}
box.onclick=()=>{if(!talk)return;if(++talk.i>=talk.lines.length)end();else show()};
G.endTalk=end;
