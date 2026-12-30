// Jewelry and bank heists, clubs, your crew, five story missions.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,solids,person,walk,move,say,save,panel} from './city3d.js?v=27';
import {createCrew} from './crew.js?v=3';
import {pedestrianGraph,sidewalkRoute} from './city-population-brain.js?v=3';
const unit=new T.BoxGeometry(1,1,1),mats={},S=()=>G.s,HALF=166;
const bx=(p,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(unit,mats[c]||=new T.MeshStandardMaterial({color:c,roughness:.6}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m};
/* storefronts on the East Side */
const DOORS=[];
function front(id,name){const b=G.specialStorefronts?.[id];if(!b)return;DOORS.push({id,name,x:b.door.x,z:b.door.z,buildingId:b.id})}
function hall(id,i,floor,wall){const m={id,x:900+i*60,z:0,w:10,d:9,solids:[],g:new T.Group()};m.g.position.x=m.x;G.scene.add(m.g);rooms.push(m);bx(m.g,floor,0,0,0,20,.1,18);bx(m.g,wall,0,2,-9,20,4,.3);bx(m.g,wall,-10,2,0,.3,4,18);bx(m.g,wall,10,2,0,.3,4,18);bx(m.g,wall,0,.2,9,20,.4,.3);bx(m.g,'#2bd56f',0,.12,8.2,2.4,.06,1.2);return m}
const prop=(m,c,x,z,sx,sz,h)=>{bx(m.g,c,x,h/2,z,sx,h,sz);m.solids.push({x:m.x+x,z,w:sx/2,d:sz/2})};
front('jewels','ICE BOX JEWELERS');front('bank','FIRST CITY BANK');front('club','CLUB PULSE');front('lounge','VELVET LOUNGE');
const H={jewels:hall('jewels',0,'#e8e4da','#2c3553'),bank:hall('bank',1,'#bdb6a4','#6b6450'),club:hall('club',2,'#1a1030','#3a1d52'),lounge:hall('lounge',3,'#2a0d14','#521d2b')};
for(const x of [-6,0,6]){prop(H.jewels,'#7a5a3a',x,-3,3.4,1.4,1);bx(H.jewels.g,'#9fe8ff',x,1.15,-3,2.8,.2,1)}
prop(H.bank,'#5b3b27',-4,1,7,1.2,1.2);prop(H.bank,'#8a9099',6.5,-7.4,3.4,1.6,3);bx(H.bank.g,'#d9b23a',6.5,1.6,-6.55,.9,.9,.1);
for(const m of [H.club,H.lounge]){prop(m,'#111318',0,-7,8,2.4,1);prop(m,'#4a2a6a',-8,0,1.4,8,1.1)}
const tiles=[];for(let x=-3;x<=3;x++)for(let z=-2;z<=2;z++)tiles.push(bx(H.club.g,'#2a2450',x*1.6,.09,z*1.6,1.5,.04,1.5));
const hues=['#ff2a9d','#29d0ff','#ffe14d','#7dff9b'].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.5}));
const dancers=[],borrowed=new Map();
function reserve(name,activity,x,z){const pool=(G.people||[]).filter(n=>n.g&&!n.down&&!n.angry&&!n.cop&&!n.vehicle&&!n.crew&&!n.squat&&!n.activityOverride);const n=pool.find(n=>n.name===name)||pool.find(n=>n.job===name)||pool[0];if(!n)return null;borrowed.set(n.g,{n,at:n.g.position.clone(),oldActivity:n.activityOverride,oldSquat:n.squat,visible:n.g.visible});n.activityOverride=activity;n.squat=true;n.g.visible=true;n.g.position.set(x,0,z);return n}
function release(g){const r=borrowed.get(g);if(!r)return;r.n.activityOverride=r.oldActivity??null;r.n.squat=r.oldSquat??false;g.position.copy(r.at);g.visible=r.visible??true;borrowed.delete(g)}
if(H.lounge)for(const x of [-2.5,0,2.5])bx(H.lounge.g,'#d8dde6',x+.6,2.5,-7,.1,3,.1);
/* heists */
let job=null,dance=0,back=null,inside=null;
function syncInterior(){if(!inside){S().jobInterior=null;return}const record={id:inside,back:{...back},dance};if(job){const {guards,...data}=job;record.job={...data,looted:[...job.looted],guards:guards.map(g=>({rid:g.n.rid,x:g.g.position.x,z:g.g.position.z,hp:g.hp,down:g.down||0,cool:g.cool}))}}S().jobInterior=record}
function reserveGuard(id,x,z,saved){const m=H[id],n=reserve(saved?.rid!=null?(G.people||[]).find(p=>p.rid===saved.rid)?.name||'Security':'Security','security',saved?.x??m.x+x,saved?.z??z);if(!n)return null;if(saved){n.hp=saved.hp;n.down=saved.down||0;if(n.down){n.g.rotation.x=-1.5;n.g.position.y=.3}}return {g:n.g,n,get hp(){return n.hp??90},set hp(v){n.hp=v},get down(){return n.down},set down(v){n.down=v},cool:saved?.cool??2}}
function clearLiveInterior(){if(job)for(const g of job.guards)release(g.g);for(const g of dancers.splice(0))release(g);job=null;inside=null;back=null;dance=0}
function enter(d,resume=null){if(!d||!H[d.id])return say('That business is unavailable.',3);if(G.car||G.ride)return say('Get out before entering.',3);const h=G.hero.position;back=resume?.back||{x:h.x,z:h.z};inside=d.id;if(!resume)h.set(H[d.id].x,0,7);
 if(d.id==='jewels'||d.id==='bank'){const prior=resume?.job,guards=(d.id==='bank'?[[-6,-4],[5,0]]:[[7,-1]]).map(([x,z],i)=>reserveGuard(d.id,x,z,prior?.guards?.[i])).filter(Boolean);job={id:d.id,hot:false,alarm:25,off:false,locked:false,door:0,looted:[],code:100+Math.random()*900|0,knows:d.id!=='bank',...prior,guards};say(resume?'Resumed interior · loot and alarm restored.':d.id==='bank'?'Guards on the floor. The safe code is somewhere in here.':'Smash the cases when ready. Watch the guard.',4)}else{for(const [x,z] of [[-3,-1],[2,1],[4,-3]]){const n=reserve(null,'nightlife',H[d.id].x+x,z);if(n)dancers.push(n.g)}dance=resume?.dance||0;say(d.name+'. Enjoy the night.')}syncInterior();save()}
function restoreInterior(){clearLiveInterior();const q=S().jobInterior,h=G.hero.position,d=DOORS.find(d=>d.id===q?.id);if(q&&d&&Math.abs(h.x-H[d.id].x)<H[d.id].w&&Math.abs(h.z)<H[d.id].d){enter(d,q);return}if(q)S().jobInterior=null;const room=Object.values(H).find(m=>Math.abs(h.x-m.x)<m.w&&Math.abs(h.z)<m.d);if(room){const door=DOORS.find(d=>d.id===room.id);h.set(door?.x??PLACES.home.door.x,0,door?.z??PLACES.home.door.z);say('Return to the entrance to resume this older save.',3);save()}}
function leaveRoom(force=false){if(job?.locked&&!force)return say('Unlock the door before leaving.',3);const h=G.hero.position,hot=job?.hot,off=job?.off;h.set(back?.x??PLACES.home.door.x,0,back?.z??PLACES.home.door.z);clearLiveInterior();syncInterior();if(hot)G.crime?.(off?1:3,off?'They saw your face.':'Silent alarm!',false,h.clone());save()}
function start(){if(job.hot)return;job.hot=true;syncInterior();say(`Alarm in ${job.alarm|0}s unless you cut it!`,4)}
function loot(key,amount){if(job.looted.includes(key))return say('Already emptied.');if(G.s.weapon==='Fists'&&!job.guards.every(g=>g.down))return say('Guards first. Or bring a weapon.');job.looted.push(key);start();S().cash+=amount;S().licks++;S().heists=(S().heists||0)+1;(S().did||={})[job.id]=true;say('+$'+amount+' bagged.',3);syncInterior();save()}
function vault(){if(!job.knows)return say('You need the code. Check the manager desk.');const wrong=[job.code+111,job.code-37];const opts=[job.code,...wrong].sort(()=>Math.random()-.5);panel('Vault keypad','Enter the code.',opts.map(c=>[String(c),()=>{if(c===job.code)loot('vault',2500+Math.random()*2000|0);else{start();job.alarm=Math.min(job.alarm,6);syncInterior();save();say('Wrong code! The alarm is waking up.')}}]))}
function spots(){const m=H[inside],list=[];const at=(x,z,label,run)=>list.push({x:m.x+x,z,label,run});
 if(inside==='jewels'){for(const x of [-6,0,6])at(x,-1.6,'Smash case',()=>loot('case'+x,250+Math.random()*350|0))}
 if(inside==='bank'){at(-4,2.6,'Manager desk',()=>{job.knows=true;syncInterior();save();say('Sticky note: safe code '+job.code,6)});at(6.5,-5.6,'Vault',vault)}
 if(job){at(-8,-6,job.off?'Alarm is off':'Cut alarm',()=>{job.off=true;job.door=0;syncInterior();save();say('Alarm cut.')});at(-3,6,job.locked?'Unlock door':'Lock door',()=>{job.locked=!job.locked;syncInterior();save();say(job.locked?'Door locked. They will have to bust it down.':'Door open.')})}
 if(inside==='club')at(0,0,'Dance',()=>{dance=8;say('You caught the beat.')});
 if(inside==='lounge')at(0,-4.8,'Tip the dancers $20',()=>{if(S().cash<20)return say('Short on cash.');S().cash-=20;S().rep+=1;say('The room shows you love. Rep +1')});
 return list}
/* crew: same orders in any game (crew.js) */
let crewGraph=null,crewGraphSource=null;
function crewMissionRoute(m,p,dest,t){
 const blocked=(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z);
 if(G.los(p,dest)&&!blocked(dest.x,dest.z,.5)){delete m.route;return dest}
 if(p.x>=500||dest.x>=500)return p;
 if(crewGraphSource!==G.roadNetwork||!crewGraph){crewGraphSource=G.roadNetwork;crewGraph=pedestrianGraph(G.roadNetwork?.xs||[],G.roadNetwork?.zs||[],blocked)}
 let r=m.route;if(!r||Math.hypot(r.target.x-dest.x,r.target.z-dest.z)>5||(!r.path.length&&t>r.retry)){
  r=m.route={target:{x:dest.x,z:dest.z},path:sidewalkRoute(p,dest,crewGraph,blocked),retry:t+1.5}
 }
 while(r.path.length&&Math.hypot(p.x-r.path[0].x,p.z-r.path[0].z)<1.6)r.path.shift();
 return r.path[0]||p;
}
const crew=createCrew({leader:()=>G.hero.position,facing:()=>G.hero.rotation.y,move,los:(a,b)=>G.los(a,b),pose:(m,mv,t)=>walk(m.g,mv,t),missionRoute:crewMissionRoute,
 enemies:()=>[...(job?job.guards.map(g=>({pos:g.g.position,down:g.down,hit:d=>hitGuard(g,d)})):[]),...(G.people||[]).filter(n=>n.angry).map(n=>({pos:n.g.position,down:n.down,hit:d=>G.hurt(n,d)}))]});
const activeCrew=()=>crew.members.filter(m=>m.n&&!m.n.down&&(m.n.hp??100)>0);
const missionGoal=()=>{const o=G.objective;return G.playing&&!G.cine&&G.jobs?.story?.live>=0&&Number.isFinite(o?.x)&&Number.isFinite(o?.z)?o:null};
const cityCardinal=CardinalCompanions.create({game:'citybreakout',capabilities:['follow','hold','flank','attack','mission'],
 agents:()=>activeCrew().map((m,i)=>({id:m.n.rid??('crew-'+i),m})),
 dispatch:({command,actors})=>{
  if(actors.length!==activeCrew().length)return {ok:false,reason:'City crew orders apply to the full active crew'};
  if(command==='mission'){const chapter=G.jobs?.story?.live;if(chapter==null||chapter<0)return {ok:false,reason:'Start a story mission first'};
   return crew.set(command,missionGoal)?{ok:true,token:{chapter,world:S()}}:{ok:false,reason:'Crew cannot support the objective right now'}
  }
  return crew.set(command)?{ok:true}:{ok:false,reason:'Crew does not support that command'};
 },
 observe:task=>{const q=task.token;if(q?.world!==S())return {status:'cancelled',reason:'Save changed'};
  if((S().mission||0)>q.chapter){crew.set('follow');return {status:'completed',step:'finish',reason:'Story controller confirmed completion'}}
  if(G.jobs?.story?.live!==q.chapter){crew.set('follow');return {status:'failed',reason:'Story mission no longer active'}}
  const goal=missionGoal(),members=activeCrew();
  if(!members.length)return {status:'failed',reason:'No available crew'};
  if(!goal||members.every(m=>(m.g.position.x>=500)!==(goal.x>=500)))return {status:'blocked',step:'interact',reason:'Waiting for the player to complete the current story action'};
  if(members.some(m=>Math.hypot(m.g.position.x-goal.x,m.g.position.z-goal.z)<5))return {status:'blocked',step:'interact',reason:'Crew has reached the objective; player interaction is required'};
  if(members.every(m=>m.route&&!m.route.path.length))return {status:'blocked',step:'rally',reason:'No clear walking route to this objective yet'};
  return {status:'active',step:'rally'}
 }});
function hitGuard(g,d){if(g.down)return;g.hp-=d;start();if(g.hp<=0){g.down=8;g.g.rotation.x=-1.5;g.g.position.y=.3}}
const bar=document.createElement('div');bar.style.cssText='position:fixed;left:8px;top:122px;display:grid;gap:4px;z-index:6';document.body.append(bar);
const crewOn=()=>{bar.replaceChildren();if(!crew.members.length)return;for(const [o,l] of [['follow','Stay with me'],['hold','Hold here'],['flank','Flank'],['attack','Attack'],['mission','Finish mission · assist']]){const b=document.createElement('button');b.textContent=l;b.style.cssText='font:700 12px system-ui;padding:6px 8px;border-radius:8px;border:1px solid #fff5;color:#fff;background:'+(crew.order===o?'#d8324a':'#000a');b.onclick=()=>{const plan=o==='mission'?CardinalCompanions.plans.city('story-'+(G.jobs?.story?.live??-1)):null,r=cityCardinal.issue(o,{plan});say(r.ok?(o==='mission'?'Crew will move toward the actual objective; you handle required interactions.':'"'+l+'!"'):r.reason,3);crewOn()};bar.append(b)}};
function callCrew(){const s=S();if(crew.members.length){for(const m of crew.members)release(m.g);crew.clear();cityCardinal.reset();crewOn();return say('Crew went home.')}const names=(s.contacts||[]).slice(0,3);if(!names.length)return say('No numbers to call yet.');const h=G.hero.position;names.forEach((name,i)=>{const n=reserve(name,'crew',h.x+i-1,h.z+2);if(n)crew.add({name:n.name,g:n.g,n})});const r=cityCardinal.issue('follow');crewOn();say(r.ok?crew.members.map(m=>m.name).join(', ')+' pulled up.':r.reason)}
/* five story missions */
const M=[
 {name:'Welcome Home',intro:['Four years gone. The block kept moving.','Your people stayed in the projects.','Go see your door.'],to:()=>PLACES.home.door,done:()=>S().chapter>1,pay:50},
 {name:'Run That Money',intro:['Rent does not wait.','Put $150 cash in your pocket. How you get it is on you.'],done:()=>S().cash>=150,pay:80},
 {name:'The Front',intro:['Big Ru watched you come up.','Sell what you are holding: move three bags.'],start:()=>{const h=S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};h.bags+=4;S().phone=true;S().m3=h.bags;S().frontSalesBaseline=h.soldBags||0},done:()=>(S().hustle?.soldBags||0)-(S().frontSalesBaseline??0)>=3,pay:150},
 {name:'Ice Box',intro:['Diamonds under glass, one tired guard.','In and out of Ice Box Jewelers.'],to:()=>DOORS[0],done:()=>S().did?.jewels&&!inside,pay:300},
 {name:'First City',intro:['One vault. One code. No second try.','Rob First City Bank, then lose every star.'],to:()=>DOORS[1],done:()=>S().did?.bank&&!inside&&heatClear(),pay:1500}];
const near=(p,r)=>!!p&&Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z)<r;
const heatClear=()=>!G.wanted&&!(G.dispatch?.missions||[]).some(m=>m.actorId==='player'&&m.kind==='crime'&&!['resolved','expired','cancelled'].includes(m.state));
let live=-1,selected=-1,storySave=null;
const GOAL=['Goal: walk to your door at home.','Goal: get $150 cash in your pocket.','Goal: sell three bags.','Goal: rob Ice Box Jewelers and get out.','Goal: rob First City Bank, then lose the police.'];
const TALK=[
 [['Tay','Cuz! Four years. Look at you.'],['Mael','What I miss?'],['Tay','Mama kept your room. She won’t say it, but she been waiting.'],['Tay','Go see her before you see anybody else. I’ll holler after.']],
 [['Tay','Mama ain’t gon’ tell you, but rent is due Friday.'],['Mael','How much I need?'],['Tay','Hundred fifty in your pocket. Carry crates at the court, run a favor, whatever.'],['Mael','Say less.']],
 [['Tay','You paid rent with crate money. Big Ru noticed you don’t quit.'],['Mael','What he want?'],['Tay','Three bags moved. He fronting them. Watch who you talk to, some of them call it in.'],['Mael','And if one does?'],['Tay','Then you run.']],
 [['Tay','Ru counting you in now. That means a real one.'],['Tay','Ice Box Jewelers. One guard, glass cases.'],['Mael','He got kids?'],['Tay','He does. So nobody gets hurt that don’t have to. In and out.']],
 [['Tay','After Ice Box they looking for new faces. So this is the last one.'],['Tay','First City. The code is on the manager’s desk. Cut the alarm, lock the door.'],['Mael','And after?'],['Tay','Lose every star before you come home. Don’t bring that to Mama’s door.']]];
const DIALOG=['Mama: You came home. Do not make me lose you twice.','Landlord: Friday. Not Saturday.','Big Ru: Move it quiet and you eat with us.','Tay: One guard. He got kids. Think about that.','Tay: After this, the whole city knows your face.'];
function destination(n){return M[n]?.to?.()||PLACES.home.door}
function phaseGoal(n){const k=n===0?'home':n===1?'court':n===2?'dice':null,p=k?PLACES[k].door:destination(n),progress=n===1?' · $'+Math.floor(S().cash||0)+'/$150':n===2?' · '+Math.min(3,(S().hustle?.soldBags||0)-(S().frontSalesBaseline||0))+'/3 sold':'';return {text:GOAL[n].replace('Goal: ','')+progress+' · '+M[n].name,x:p.x,z:p.z,at:k||undefined}}
function markObjective(o,clear=false){if(clear)G.nav?.clear?.();G.manual=true;G.objective=o;G.nav?.refresh?.();}
function checkpoint(owner,label){if(S().checkpointOwner&&G.saveSlots?.getCheckpoint())return false;S().checkpointOwner=owner;G.captureCheckpoint?.(label);return true;}
function releaseCheckpoint(owner){if(S().checkpointOwner===owner||!S().checkpointOwner){G.clearCheckpoint?.();S().checkpointOwner=null}}
G.missionCheckpoint={capture:checkpoint,clear:releaseCheckpoint};
G.storyStageGoal=phaseGoal;G.markMissionObjective=markObjective;G.storyHeatClear=heatClear;
function markStory(n){if(!M[n]||n!==(S().mission||0))return say('Finish the previous chapter first.',3);if(live===n){G.storyRemark?.();return say('Current story objective marked.',3)}if(live>=0)return say('Finish your current story mission first.',3);selected=n;S().storySelected=n;const m=M[n],p=destination(n);markObjective({text:'Meet your contact · '+m.name,x:p.x,z:p.z,at:n===0?'home':undefined},true);say('Go to the mission marker to start.',3);save()}
function beginStory(n){if(n!==selected||!M[n]||!near(destination(n),7)||G.car||G.ride)return;checkpoint('story',M[n].name);const m=M[n];selected=-1;S().storySelected=-1;live=n;S().storyLive=n;if(n>=3&&S().did)S().did[n===3?'jewels':'bank']=false;m.start?.();markObjective(phaseGoal(n),true);if(!m.scripted){if(G.talkScene)G.talkScene(TALK[n],()=>say(GOAL[n],6));else say(GOAL[n],6)}save()}
function playStory(n){markStory(n)}
function retryStory(){return G.restoreCheckpoint?.()||false}
function missions(){const n=S().mission||0;panel('🎬 Missions & crew',n>=5?'All five done. The city knows your name.':`Mission ${n+1}/5: ${M[n].name}`,[...(n<5&&live!==n?[['Play mission',()=>playStory(n)]]:[]),['📞 Call / dismiss crew',callCrew]])}
const btn=document.createElement('button');btn.textContent='🎬';btn.style.cssText='position:fixed;right:176px;top:10px;width:44px;height:40px;border-radius:10px;border:1px solid #fc6;background:#0b1424cc;font-size:18px;z-index:6';btn.onclick=()=>(G.missionMenu||missions)();btn.hidden=true;document.body.append(btn);
G.hooks.push((dt,t)=>{btn.hidden=true;if(!G.playing)return;const h=G.hero.position;
 if(storySave!==S()){storySave=S();cityCardinal.reset();for(const m of crew.members)release(m.g);crew.clear();crewOn();restoreInterior();live=S().storyLive??-1;selected=S().storySelected??-1;if(live>=0){G.manual=true;G.storyRemark?.();if(live===2&&S().frontSalesBaseline==null){S().frontSalesBaseline=S().hustle?.soldBags||0;const h=S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};h.bags=Math.max(h.bags,3)}}else if(selected>=0){const p=destination(selected);markObjective({text:'Meet your contact · '+M[selected].name,x:p.x,z:p.z})}}crew.update(dt,t);cityCardinal.tick(dt);G.storyAction=selected>=0&&near(destination(selected),7)&&!G.car&&!G.ride?{label:'Start '+M[selected].name,run:()=>beginStory(selected)}:null;
 if(live>=0&&M[live].done()){const m=M[live];S().cash+=m.pay;S().mission=Math.max(S().mission||0,live+1);S().rep+=2;live=-1;S().storyLive=-1;releaseCheckpoint('story');G.manual=false;G.nav?.clear?.();S().way=null;if(G.missionDone)G.missionDone(m.name,m.pay,2,['Your block knows you are back.','Rent is paid. The landlord nods.','Big Ru counts you in.','Jewelers hire a second guard now.','Police will know your face.'][S().mission-1]);save()}
 const beat=Math.floor(t*3);if(inside==='club'||inside==='lounge'){tiles.forEach((m,i)=>m.material=hues[(i+beat)%4]);dancers.forEach((g,i)=>{const s=Math.sin(t*5+i*2);g.arms[0].rotation.x=-2+s;g.arms[1].rotation.x=-2-s;g.rotation.y=s});if(dance>0){dance-=dt;G.hero.rotation.y=t*5;G.hero.arms[0].rotation.x=G.hero.arms[1].rotation.x=-2.5+Math.sin(t*9)}}
 if(h.x<850){if(inside){clearLiveInterior();syncInterior()}for(const d of DOORS)if(!G.car&&near(d,4))G.action={label:'Enter',run:()=>enter(d)};return}
 if(!inside){if(Object.values(H).some(r=>Math.abs(h.x-r.x)<(r.w||8)))h.set(PLACES.home.door.x,0,PLACES.home.door.z);return}
 G.action=null;const m=H[inside];if(h.z>6.3&&Math.abs(h.x-m.x)<1.8)G.action={label:job?.locked?'Unlock door to exit':'Exit',run:()=>{if(job?.locked){job.locked=false;syncInterior();save();say('Door unlocked.',2)}else leaveRoom()}};else{const s=spots().find(s=>Math.hypot(s.x-h.x,s.z-h.z)<2.2);if(s)G.action={label:s.label,run:s.run}}
 if(!job)return;

 for(const g of job.guards){if(g.down)continue;const p=g.g.position,dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz)||1;if(!job.hot&&d<2.5)start();if(!job.hot)continue;g.g.rotation.y=Math.atan2(dx,dz);if(d>5){move(p,dx/d*3*dt,dz/d*3*dt);walk(g.g,true,t)}g.g.arms[1].rotation.x=-1.5;if(d<12&&G.los(p,h)&&(g.cool-=dt)<=0){g.cool=1.4;if(Math.random()<.4){S().hp=(S().hp??100)-7;say('Guard is shooting!',.6);if(S().hp<=0){leaveRoom(true);G.hospital?.('Shot by security.')}}}}
 if(!job)return;
 if(job.hot&&!job.off&&job.alarm>0){job.alarm-=dt;say(`Alarm in ${Math.ceil(job.alarm)}s`,.3);if(job.alarm<=0){job.door=job.locked?15:5;say('Alarm! Police are on the way.',3)}}
 else if(job.door>0){job.door-=dt;say(job.locked?`They are busting the door… ${Math.ceil(job.door)}s`:`Police arriving… ${Math.ceil(job.door)}s`,.3);if(job.door<=0){leaveRoom(true);G.crime?.(1,'Police breached!')}}if(inside)syncInterior()});
G.jobs={get guards(){return job?.guards||[]},story:{list:M,play:playStory,mark:markStory,retry:retryStory,begin:beginStory,get selected(){return selected},get live(){return live}},enter:id=>enter(DOORS.find(d=>d.id===id)),crew,callCrew,missions,cardinalCompanions:cityCardinal};
