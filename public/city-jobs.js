import {rentStatus,canFinishRent} from './city-rent-core.js?v=321';
// Jewelry and bank heists, clubs, your crew, five story missions.
import * as T from './vendor/three.module.js';
import {G,PLACES,rooms,solids,person,walk,move,say,save,panel} from './city3d.js?v=321';
import {createCrew} from './crew.js?v=3';
import {pedestrianGraph,sidewalkRoute} from './city-population-brain.js?v=321';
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
function reserveExact(id,x,z){
 const n=G.residentAI?.ensureExact?.(id);if(!n||n.rid!==id||!n.g?.parent||n.down||n.angry||n.cop||n.vehicle||n.crew||n.squat||n.activityOverride||(n.hp??100)<=0)return null;
 borrowed.set(n.g,{n,at:n.g.position.clone(),oldActivity:n.activityOverride,oldSquat:n.squat,visible:n.g.visible});
 n.activityOverride='crew';n.crew=true;n.squat=true;n.g.visible=true;
 if(Number.isFinite(x)&&Number.isFinite(z)&&!G.blocked(x,z,.45)&&!G.isWater?.(x,z))n.g.position.set(x,0,z);
 return n;
}
function release(g){const r=borrowed.get(g);if(!r)return;if(r.n.activityOverride==='crew')r.n.crew=false;r.n.activityOverride=r.oldActivity??null;r.n.squat=r.oldSquat??false;g.position.copy(r.at);g.visible=r.visible??true;borrowed.delete(g)}
if(H.lounge)for(const x of [-2.5,0,2.5])bx(H.lounge.g,'#d8dde6',x+.6,2.5,-7,.1,3,.1);
/* heists: named landmark rooms use the same physical doorway/interior adapter as homes.
 * The old room coordinates remain a fallback for older standalone builds and save migration.
 */
const legacyCenter=Object.fromEntries(Object.entries(H).map(([id,m])=>[id,{x:m.x,z:m.z}]));
let registered=false;
function registerHalls(){const api=G.cityLandmarks;if(!api||registered)return false;for(const [id,r] of Object.entries(H)){const building=G.specialStorefronts?.[id],door=DOORS.find(d=>d.id===id);if(building&&door)api.registerLandmark(id,r,{building,afterEnter:()=>{if(inside!==id){const prior=S().jobInterior;enter(door,prior?.id===id?prior:{back:{x:door.x,z:door.z},world:true},true)}},afterExit:()=>{if(inside===id)leaveRoom(false,true)}})}registered=true;return true}
registerHalls();
const localPoint=(m,x,z)=>registered&&G.cityLandmarks?.pointIn?G.cityLandmarks.pointIn(m,x,z):{x:m.x+x,z:m.z+z};
const inHall=(id)=>!!H[id]&&(registered?G.cityLandmarks?.insideLandmark(id):Math.abs(G.hero.position.x-H[id].x)<H[id].w&&Math.abs(G.hero.position.z-H[id].z)<H[id].d);
let job=null,dance=0,back=null,inside=null,nightlifeRemove=null;
function syncNightlife(){
 if(nightlifeRemove||!G.worldActivity||!['club','lounge'].includes(inside))return;
 const id=inside,m=H[id],style=id==='club'?'house':'street';
 nightlifeRemove=G.worldActivity.register({id:'nightlife:'+id,anchor:()=>{if(!m.g?.parent||m.g.visible===false)return null;const p=localPoint(m,0,-5);return {x:p.x,y:.9,z:p.z}},actors:()=>dancers,style,range:23,environment:'interior',kind:'club',active:()=>inside===id&&inHall(id),
 chatter:id==='club'?['I love this part.','Finally, a night off.','Come on, keep the rhythm going.']:['That groove is smooth.','The lounge is packed tonight.','Stay for another one.']});
}
function syncInterior(){if(!inside){S().jobInterior=null;return}const record={id:inside,back:{...back},dance,world:registered};if(job){const {guards,...data}=job;record.job={...data,looted:[...job.looted],guards:guards.map(g=>({rid:g.n.rid,x:g.g.position.x,z:g.g.position.z,hp:g.hp,down:g.down||0,cool:g.cool}))}}S().jobInterior=record}
function reserveGuard(id,x,z,saved){const m=H[id],p=saved?{x:saved.x,z:saved.z}:localPoint(m,x,z),n=reserve(saved?.rid!=null?(G.people||[]).find(p=>p.rid===saved.rid)?.name||'Security':'Security','security',p.x,p.z);if(!n)return null;if(saved){n.hp=saved.hp;n.down=saved.down||0;if(n.down){n.g.rotation.x=-1.5;n.g.position.y=.3}}return {g:n.g,n,get hp(){return n.hp??90},set hp(v){n.hp=v},get down(){return n.down},set down(v){n.down=v},cool:saved?.cool??2}}
function clearLiveInterior(){nightlifeRemove?.();nightlifeRemove=null;if(job)for(const g of job.guards)release(g.g);for(const g of dancers.splice(0))release(g);job=null;inside=null;back=null;dance=0}
function enter(d,resume=null,landmarkArrived=false){if(!d||!H[d.id])return say('That business is unavailable.',3);if(landmarkArrived&&inside===d.id)return;if(G.car||G.ride)return say('Get out before entering.',3);registerHalls();const h=G.hero.position;
 if(registered&&!resume&&!landmarkArrived){const previous={x:h.x,z:h.z};return G.cityLandmarks.enterLandmark(d.id,()=>enter(d,{back:previous,world:true},true))}
 back=registered&&resume?.back?.x>=500?{x:d.x,z:d.z}:resume?.back||{x:h.x,z:h.z};inside=d.id;if(!resume&&!registered)h.set(H[d.id].x,0,7);
 if(d.id==='jewels'||d.id==='bank'){const prior=resume?.job,guards=(d.id==='bank'?[[-6,-4],[5,0]]:[[7,-1]]).map(([x,z],i)=>reserveGuard(d.id,x,z,(()=>{const saved=prior?.guards?.[i];if(!saved||!registered||resume?.world)return saved;const old=legacyCenter[d.id],p=localPoint(H[d.id],saved.x-old.x,saved.z-old.z);return {...saved,...p}})())).filter(Boolean);job={id:d.id,hot:false,alarm:25,off:false,locked:false,door:0,looted:[],code:100+Math.random()*900|0,knows:d.id!=='bank',...prior,guards};job.looted=[...new Set([...(job.looted||[]),...(G.storyEvents?.priorLoot(d.id)||[])])];say(resume&&!landmarkArrived?'Resumed interior · loot and alarm restored.':d.id==='bank'?'Guards on the floor. The safe code is somewhere in here.':'Smash the cases when ready. Watch the guard.',4)}else{for(const [x,z] of [[-3,-1],[2,1],[4,-3]]){const p=localPoint(H[d.id],x,z),n=reserve(null,'nightlife',p.x,p.z);if(n)dancers.push(n.g)}dance=resume?.dance||0;syncNightlife();say(d.name+'. Enjoy the night.')}syncInterior();save()}
function restoreInterior(){registerHalls();clearLiveInterior();const q=S().jobInterior,h=G.hero.position,d=DOORS.find(d=>d.id===q?.id);
 if(q&&d&&inHall(d.id)){enter(d,q);return}
 if(q&&d&&registered&&q.world!==true&&Number.isFinite(h.x+h.z)&&Math.abs(h.x-legacyCenter[d.id].x)<11&&Math.abs(h.z-legacyCenter[d.id].z)<10){const p=localPoint(H[d.id],h.x-legacyCenter[d.id].x,h.z-legacyCenter[d.id].z);h.set(p.x,0,p.z);enter(d,q);return}
 if(q)S().jobInterior=null;const r=Object.values(H).find(m=>inHall(m.id));if(r){const door=DOORS.find(d=>d.id===r.id);h.set(door?.x??PLACES.home.door.x,0,door?.z??PLACES.home.door.z);say('Return to the entrance to resume this older save.',3);save()}}
function leaveRoom(force=false,landmarkExited=false){const leaving=inside;if(!leaving)return;if(job?.locked&&!force&&!landmarkExited)return say('Unlock the door before leaving.',3);
 if(registered&&leaving&&!force&&!landmarkExited)return G.cityLandmarks.exitLandmark(leaving,()=>leaveRoom(false,true));
 const h=G.hero.position,hot=job?.hot,off=job?.off,door=DOORS.find(d=>d.id===leaving);if(!landmarkExited)h.set(registered?(door?.x??PLACES.home.door.x):(back?.x??PLACES.home.door.x),0,registered?(door?.z??PLACES.home.door.z):(back?.z??PLACES.home.door.z));clearLiveInterior();syncInterior();G.storyEvents?.exit(leaving);if(hot)G.crime?.(off?1:3,off?'They saw your face.':'Silent alarm!',false,h.clone());save()}
function start(){if(job.hot)return;job.hot=true;syncInterior();say(`Alarm in ${job.alarm|0}s unless you cut it!`,4)}
function loot(key,amount){if(job.looted.includes(key)||G.storyEvents?.canLoot(job.id,key)===false)return say('This objective cannot be collected again.');if(G.s.weapon==='Fists'&&!job.guards.every(g=>g.down))return say('Guards first. Or bring a weapon.');job.looted.push(key);start();S().cash+=amount;G.campaign?.recordCash(amount,'questionable','story-score',S().cash-amount);S().licks++;S().heists=(S().heists||0)+1;(S().did||={})[job.id]=true;G.storyEvents?.loot(job.id,key);say('+$'+amount+' bagged.',3);syncInterior();save()}
function vault(){if(!job.knows)return say('You need the code. Check the manager desk.');const wrong=[job.code+111,job.code-37];const opts=[job.code,...wrong].sort(()=>Math.random()-.5);panel('Vault keypad','Enter the code.',opts.map(c=>[String(c),()=>{if(c===job.code)loot('vault',2500+Math.random()*2000|0);else{start();job.alarm=Math.min(job.alarm,6);syncInterior();save();say('Wrong code! The alarm is waking up.')}}]))}
function spots(){const m=H[inside],list=[];if(G.s.storyArc?.route==='records'&&G.jobs?.story?.live===G.s.storyArc.n&&inside===(G.s.storyArc.n===3?'jewels':'bank'))return list;const at=(x,z,label,run)=>list.push({...localPoint(m,x,z),label,run});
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
 if(crewGraphSource!==G.roadNetwork||!crewGraph){crewGraphSource=G.roadNetwork;crewGraph=pedestrianGraph(G.roadNetwork?.xs||[],G.roadNetwork?.zs||[],blocked,G.roadNetwork)}
 let r=m.route;if(!r||Math.hypot(r.target.x-dest.x,r.target.z-dest.z)>5||(!r.path.length&&t>r.retry)){
  r=m.route={target:{x:dest.x,z:dest.z},path:sidewalkRoute(p,dest,crewGraph,blocked),retry:t+1.5}
 }
 while(r.path.length&&Math.hypot(p.x-r.path[0].x,p.z-r.path[0].z)<1.6)r.path.shift();
 return r.path[0]||p;
}
const crew=createCrew({leader:()=>G.hero.position,facing:()=>G.hero.rotation.y,move,los:(a,b)=>G.los(a,b),pose:(m,mv,t)=>walk(m.g,mv,t),missionRoute:crewMissionRoute,
 enemies:()=>[...(job?job.guards.map(g=>({pos:g.g.position,down:g.down,hit:d=>hitGuard(g,d)})):[]),...(G.people||[]).filter(n=>n.angry).map(n=>({pos:n.g.position,down:n.down,hit:d=>G.hurt(n,d)}))]});
const activeCrew=()=>crew.members.filter(m=>m.n&&!m.n.down&&(m.n.hp??100)>0);
const crewOrders=['follow','hold','flank','attack','mission'];
let crewScope=null,crewHydrateClock=0;
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=1400&&Math.abs(p.z)<=1400;
const point=p=>validPoint(p)?{x:p.x,z:p.z}:null;
function roster(){
 let r=S().cardinalCrew;
 if(!r||r.version!==1||!Array.isArray(r.members))r=S().cardinalCrew={version:1,order:'follow',members:[]};
 return r;
}
function captureCrew(){
 if(crewScope!==S())return;
 const r=roster(),previous=new Map(r.members.map(m=>[m.rid,m]));
 for(const m of crew.members){const n=m.n,prior=previous.get(n.rid)||{},saved=borrowed.get(n.g);if(!Number.isInteger(n.rid))continue;
  previous.set(n.rid,{rid:n.rid,position:point(m.g.position),post:point(m.post),returnAt:point(saved?.at)||prior.returnAt||null,hp:Number.isFinite(n.hp)?Math.max(0,Math.min(300,n.hp)):100,down:Number.isFinite(n.down)?Math.max(0,Math.min(120,n.down)):0})
 }
 r.members=[...previous.values()].slice(0,3);r.order=crew.order;
}
G.captureCardinalCrew=captureCrew;
function restoreCrew(){
 const r=roster();if(!r.members.length)return false;
 let changed=false;const seen=new Set(),valid=[];
 for(const row of r.members.slice(0,3)){if(!row||!Number.isInteger(row.rid)||G.population?.records?.[row.rid]?.role!=='civilian'||seen.has(row.rid))continue;seen.add(row.rid);valid.push(row);
  if(crew.members.some(m=>m.n?.rid===row.rid))continue;
  const pos=point(row.position),n=reserveExact(row.rid,pos?.x,pos?.z);if(!n)continue;
  const saved=borrowed.get(n.g),ret=point(row.returnAt);if(saved&&ret&&!G.blocked(ret.x,ret.z,.45)&&!G.isWater?.(ret.x,ret.z))saved.at.set(ret.x,0,ret.z);
  if(Number.isFinite(row.hp))n.hp=Math.max(0,Math.min(300,row.hp));if(Number.isFinite(row.down))n.down=Math.max(0,Math.min(120,row.down));
  crew.add({name:n.name,g:n.g,n,post:point(row.post)});changed=true
 }
 r.members=valid;const order=crewOrders.includes(r.order)?r.order:'follow';
 if(changed||crew.order!==order){crew.set(order,order==='mission'?missionGoal:undefined);if(order==='hold')for(const m of crew.members){const p=point(valid.find(row=>row.rid===m.n.rid)?.post);if(p)m.post=p}crewOn()}
 return changed
}
function loadCrew(){
 if(crewScope===S())return;
 for(const m of crew.members)release(m.g);crew.clear();crew.set('follow');crewScope=S();
 cityCardinal.restore(S().cardinalCompanions);restoreCrew();
 const r=roster();
 if(r.members.length&&!cityCardinal.listTasks().some(t=>['active','blocked'].includes(t.status))){
  const selected=r.members.map(m=>m.rid),chapter=G.jobs?.story?.live;
  if(r.order==='mission'&&chapter>=0)cityCardinal.adopt({actorIds:selected,plan:CardinalCompanions.plans.city('story-'+chapter),ref:'story-'+chapter,token:{chapter,world:S()}});
  else if(r.order!=='mission')cityCardinal.adopt({command:r.order,actorIds:selected,ref:'crew-group'})
 }crewOn();
}
const missionGoal=()=>{const o=G.objective;return G.playing&&!G.cine&&G.jobs?.story?.live>=0&&Number.isFinite(o?.x)&&Number.isFinite(o?.z)?o:null};
const cityCardinal=CardinalCompanions.create({game:'citybreakout',capabilities:['follow','hold','flank','attack','mission'],
 agents:()=>activeCrew().filter(m=>Number.isInteger(m.n.rid)).map(m=>({id:m.n.rid,m})),
 dispatch:({command,actors})=>{
  if(actors.length!==activeCrew().length||roster().members.length!==activeCrew().length)return {ok:false,reason:'City crew orders apply to the full active crew'};
  if(command==='mission'){const chapter=G.jobs?.story?.live;if(chapter==null||chapter<0)return {ok:false,reason:'Start a story mission first'};
   return crew.set(command,missionGoal)?{ok:true,token:{chapter,world:S()},ref:'story-'+chapter}:{ok:false,reason:'Crew cannot support the objective right now'}
  }
  return crew.set(command)?{ok:true,ref:'crew-group'}:{ok:false,reason:'Crew does not support that command'};
 },
 persist:record=>{if(crewScope===S()){S().cardinalCompanions=record;captureCrew();save()}},
 resolve:task=>{
  if(crewScope!==S())return null;
  if(task.command==='mission'){
   const chapter=Number(String(task.ref||'').replace('story-',''));
   if(!Number.isInteger(chapter)||chapter<0||chapter>4)return {status:'failed',reason:'Invalid saved story chapter'};
   if((S().mission||0)>chapter){crew.set('follow');roster().order='follow';return {status:'completed',step:'finish',reason:'Saved story completion confirmed'}}
   if(G.jobs?.story?.live!==chapter){crew.set('follow');roster().order='follow';return {status:'failed',reason:'Saved story is no longer active'}}
   if(roster().order!=='mission')return {status:'cancelled',reason:'Crew order was changed'};
   if(task.actors.some(id=>!roster().members.some(m=>String(m.rid)===id)))return {status:'failed',reason:'Saved crew roster no longer matches mission'};
   if(task.actors.some(id=>!crew.members.some(m=>String(m.n.rid)===id)))return {status:'blocked',reason:'Waiting for exact saved resident to arrive'};
   return {token:{chapter,world:S()},status:'active'}
  }
  if(roster().order!==task.command)return {status:'cancelled',reason:'Saved crew order was superseded'};
  if(task.actors.some(id=>!roster().members.some(m=>String(m.rid)===id)))return {status:'failed',reason:'Saved companion no longer belongs to crew'};
  if(task.actors.some(id=>!crew.members.some(m=>String(m.n.rid)===id)))return {status:'blocked',reason:'Waiting for exact saved resident'};
  return {token:null,status:'active'}
 },
 observeCommand:task=>{
  if(roster().order!==task.command)return {status:'cancelled',reason:'Crew order changed'};
  if(!task.actors.some(id=>activeCrew().some(m=>String(m.n.rid)===id)))return {status:'blocked',reason:'Waiting for crew availability or recovery'};
  return {status:'active'}
 },
 cancelNative:()=>{crew.set('follow');roster().order='follow';return {ok:true,reason:'Crew recalled from the current assignment'}},
 observe:task=>{const q=task.token;if(q?.world!==S())return {status:'cancelled',reason:'Save changed'};
  if((S().mission||0)>q.chapter){crew.set('follow');roster().order='follow';return {status:'completed',step:'finish',reason:'Story controller confirmed completion'}}
  if(G.jobs?.story?.live!==q.chapter){crew.set('follow');roster().order='follow';return {status:'failed',reason:'Story mission no longer active'}}
  const goal=missionGoal(),members=activeCrew();
  if(!members.length)return {status:'blocked',reason:'Waiting for assigned crew to recover'};
  if(!goal||members.every(m=>(m.g.position.x>=500)!==(goal.x>=500)))return {status:'blocked',step:'interact',reason:'Waiting for the player to complete the current story action'};
  if(members.some(m=>Math.hypot(m.g.position.x-goal.x,m.g.position.z-goal.z)<5))return {status:'blocked',step:'interact',reason:'Crew has reached the objective; player interaction is required'};
  if(members.every(m=>m.route&&!m.route.path.length))return {status:'blocked',step:'rally',reason:'No clear walking route to this objective yet'};
  return {status:'active',step:'rally'}
 }});
function hitGuard(g,d){if(g.down)return;g.hp-=d;start();if(g.hp<=0){g.down=8;g.g.rotation.x=-1.5;g.g.position.y=.3}}
const bar=document.createElement('div');bar.style.cssText='position:fixed;left:8px;top:122px;display:grid;gap:4px;z-index:6';document.body.append(bar);
const crewOn=()=>{bar.replaceChildren();if(!crew.members.length)return;for(const [o,l] of [['follow','Stay with me'],['hold','Hold here'],['flank','Flank'],['attack','Attack'],['mission','Finish mission · assist']]){const b=document.createElement('button');b.textContent=l;b.style.cssText='font:700 12px system-ui;padding:6px 8px;border-radius:8px;border:1px solid #fff5;color:#fff;background:'+(crew.order===o?'#d8324a':'#000a');b.onclick=()=>{const plan=o==='mission'?CardinalCompanions.plans.city('story-'+(G.jobs?.story?.live??-1)):null,r=cityCardinal.issue(o,{plan});say(r.ok?(o==='mission'?'Crew will move toward the actual objective; you handle required interactions.':'"'+l+'!"'):r.reason,3);crewOn()};bar.append(b)}if(crew.order==='mission'){const b=document.createElement('button');b.textContent='Recall crew';b.onclick=()=>{const task=cityCardinal.listTasks().find(t=>t.command==='mission'&&['active','blocked'].includes(t.status));const r=task&&cityCardinal.cancel(task.id);say(r?.ok?'Crew recalled.':r?.reason||'No active task');crewOn()};bar.append(b)}};
function callCrew(){
 loadCrew();const r=roster();if(r.members.length||crew.members.length){
  for(const task of cityCardinal.listTasks())if(['active','blocked'].includes(task.status))cityCardinal.cancel(task.id);
  for(const m of crew.members)release(m.g);crew.clear();crew.set('follow');r.members=[];r.order='follow';captureCrew();save();crewOn();return say('Crew went home.')
 }
 const names=(S().contacts||[]).slice(0,3);if(!names.length)return say('No numbers to call yet.');
 const h=G.hero.position,seen=new Set();
 names.forEach((name,i)=>{const id=G.population?.records?.find(p=>p.role==='civilian'&&p.name===name)?.id;if(!Number.isInteger(id)||seen.has(id))return;seen.add(id);const n=reserveExact(id,h.x+i-1,h.z+2);if(n)crew.add({name:n.name,g:n.g,n})});
 if(!crew.members.length)return say('Your contacts are unavailable. Try later.');
 captureCrew();const order=cityCardinal.issue('follow');crewOn();say(order.ok?crew.members.map(m=>m.name).join(', ')+' pulled up.':order.reason);
}
/* five story missions */
const M=[
 {name:'Welcome Home',intro:['Four years gone. The block kept moving.','Your people stayed in the projects.','Go see your door.'],to:()=>PLACES.home.door,done:()=>S().chapter>1,pay:50},
 {name:'Run That Money',intro:['Mama is $2,500 short on rent.','Earn real wages and bring them to her apartment.'],done:()=>S().storyArc?.n===1&&S().storyArc.stage==='done'&&canFinishRent(S().storyArc),pay:80},
 {name:'The Front',intro:['Big Ru watched you come up.','Sell what you are holding: move three bags.'],start:()=>{const h=S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};h.bags+=4;S().phone=true;S().m3=h.bags;S().frontSalesBaseline=h.soldBags||0},done:()=>(S().hustle?.soldBags||0)-(S().frontSalesBaseline??0)>=3,pay:150},
 {name:'Ice Box',intro:['Diamonds under glass, one tired guard.','In and out of Ice Box Jewelers.'],to:()=>DOORS[0],done:()=>S().did?.jewels&&!inside,pay:300},
 {name:'First City',intro:['One vault. One code. No second try.','Rob First City Bank, then lose every star.'],to:()=>DOORS[1],done:()=>S().did?.bank&&!inside&&heatClear(),pay:1500}];
const near=(p,r)=>!!p&&Math.hypot(p.x-G.hero.position.x,p.z-G.hero.position.z)<r;
const heatClear=()=>!G.wanted&&!(G.dispatch?.missions||[]).some(m=>m.actorId==='player'&&m.kind==='crime'&&!['resolved','expired','cancelled'].includes(m.state));
let live=-1,selected=-1,storySave=null;
const GOAL=['Goal: walk to your door at home.','Goal: earn money and pay Mama’s $2,500 rent.','Goal: meet the old faces.','Goal: pick up Tasha.','Goal: meet Tay for the evening.'];
const TALK=[
 [['Tay','Cuz! Four years. Look at you.'],['Mael','What I miss?'],['Tay','Mama kept your room. She won’t say it, but she been waiting.'],['Tay','Go see her before you see anybody else. I’ll holler after.']],
 [['Tay','Mama ain’t gon’ tell you, but rent is due Friday.'],['Mael','How much I need?'],['Tay','Twenty-five hundred in your pocket. Carry crates at the court, run a favor, whatever.'],['Mael','Say less.']],
 [['Tay','You paid rent with crate money. Big Ru noticed you don’t quit.'],['Mael','What he want?'],['Tay','Three bags moved. He fronting them. Watch who you talk to, some of them call it in.'],['Mael','And if one does?'],['Tay','Then you run.']],
 [['Tay','Ru counting you in now. That means a real one.'],['Tay','Ice Box Jewelers. One guard, glass cases.'],['Mael','He got kids?'],['Tay','He does. So nobody gets hurt that don’t have to. In and out.']],
 [['Tay','After Ice Box they looking for new faces. So this is the last one.'],['Tay','First City. The code is on the manager’s desk. Cut the alarm, lock the door.'],['Mael','And after?'],['Tay','Lose every star before you come home. Don’t bring that to Mama’s door.']]];
const DIALOG=['Mama: You came home. Do not make me lose you twice.','Landlord: Friday. Not Saturday.','Big Ru: Move it quiet and you eat with us.','Tay: One guard. He got kids. Think about that.','Tay: After this, the whole city knows your face.'];
function destination(n){return M[n]?.to?.()||PLACES.home.door}
function phaseGoal(n){const k=n===0?'home':n===1?'court':n===2?'dice':null,p=k?PLACES[k].door:destination(n),progress=n===1?' · Paid $'+rentStatus(S().storyArc).paid+'/$'+rentStatus(S().storyArc).due:'';return {text:GOAL[n].replace('Goal: ','')+progress+' · '+M[n].name,x:p.x,z:p.z,at:k||undefined}}
function markObjective(o,clear=false){G.manual=true;G.objective=o;G.nav?.refresh?.();}
function checkpoint(owner,label){if(S().checkpointOwner&&G.saveSlots?.getCheckpoint())return false;S().checkpointOwner=owner;G.captureCheckpoint?.(label);return true;}
function releaseCheckpoint(owner){if(S().checkpointOwner===owner||!S().checkpointOwner){G.clearCheckpoint?.();S().checkpointOwner=null}}
G.missionCheckpoint={capture:checkpoint,clear:releaseCheckpoint};
G.storyStageGoal=phaseGoal;G.markMissionObjective=markObjective;G.storyHeatClear=heatClear;
function markStory(n){if(!M[n]||n!==(S().mission||0))return say('Finish the previous mission first.',3);if(live===n){G.storyRemark?.();return say('Current story objective marked.',3)}if(live>=0)return say('Finish your current story mission first.',3);if(G.campaign?.state()?.active||G.season?.active)return say('Finish or drop the active chapter follow-up first.',3);selected=n;S().storySelected=n;const m=M[n],p=destination(n);markObjective({text:'Meet your contact · '+m.name,x:p.x,z:p.z,at:n===0?'home':undefined},true);say('Go to the mission marker to start.',3);save()}
function beginStory(n){if(n!==selected||!M[n]||!near(destination(n),7)||G.car||G.ride)return;checkpoint('story',M[n].name);const m=M[n];selected=-1;S().storySelected=-1;live=n;S().storyLive=n;/* Existing native activity completion stays intact. */m.start?.();markObjective(phaseGoal(n),true);if(!m.scripted){if(G.talkScene)G.talkScene(TALK[n],()=>say(GOAL[n],6));else say(GOAL[n],6)}save()}
const STORY_CONTACTS=[['Tay','#76c59c'],['Mama','#c295eb'],['Big Ru','#c18e67'],['Tasha','#64c3dc'],['Tay','#efb778']];
function availableMarker(){const n=Number(S().mission)||0;if(n>=5)return G.season?.availableMarker?.()||null;const p=destination(n),c=STORY_CONTACTS[n];if(G.onlineMode||!M[n]||!c||live>=0||selected>=0||G.campaign?.state()?.active||G.journal?.active||!p)return null;return {id:'available:story:'+n,index:n,name:c[0]+' · '+M[n].name,contact:c[0],initial:c[0][0],color:c[1],x:p.x,z:p.z,available:true};}
function playStory(n){markStory(n)}
function retryStory(){return G.restoreCheckpoint?.()||false}
function missions(){const n=S().mission||0;panel('🎬 Missions & crew',n>=5?'Opening five missions complete. Chapter 1 continues in future story episodes; optional activities stay available.':`Chapter 1 · Mission ${n+1}/23 · ${M[n].name}`,[...(n<5&&live!==n?[['Play mission',()=>playStory(n)]]:[]),['📞 Call / dismiss crew',callCrew]])}
const btn=document.createElement('button');btn.textContent='🎬';btn.style.cssText='position:fixed;right:176px;top:10px;width:44px;height:40px;border-radius:10px;border:1px solid #fc6;background:#0b1424cc;font-size:18px;z-index:6';btn.onclick=()=>(G.missionMenu||missions)();btn.hidden=true;document.body.append(btn);
G.hooks.push((dt,t)=>{btn.hidden=true;if(!G.playing)return;const h=G.hero.position;
 if(storySave!==S()){storySave=S();restoreInterior();live=S().storyLive??-1;selected=S().storySelected??-1;if(live>=0){G.manual=true;G.storyRemark?.();if(live===2&&!M[live].scripted&&!S().storyArc&&S().frontSalesBaseline==null){S().frontSalesBaseline=S().hustle?.soldBags||0;const h=S().hustle||={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};h.bags=Math.max(h.bags,3)}}else if(selected>=0){const p=destination(selected);markObjective({text:'Meet your contact · '+M[selected].name,x:p.x,z:p.z})}loadCrew()}else if((crewHydrateClock-=dt)<=0){crewHydrateClock=2;restoreCrew()}crew.update(dt,t);cityCardinal.tick(dt);const available=availableMarker();G.storyAction=selected>=0&&near(destination(selected),7)&&!G.car&&!G.ride?{label:'Start '+M[selected].name,run:()=>beginStory(selected)}:available&&available.index<5&&near(available,7)&&!G.car&&!G.ride?{label:'Meet '+available.contact+' · '+M[available.index].name,run:()=>{markStory(available.index);beginStory(available.index)}}:null;
 if(live>=0&&M[live].done()){const m=M[live];S().cash+=m.pay;const route=S().storyArc?.route,source=live===2&&route==='stock'||live>=3&&route==='score'?'questionable':live===1||['club','records'].includes(route)?'wages':'unknown';G.campaign?.recordCash(m.pay,source,'story-reward',S().cash-m.pay);S().mission=Math.max(S().mission||0,live+1);S().rep+=2;live=-1;S().storyLive=-1;releaseCheckpoint('story');G.manual=false;G.nav?.refresh?.();if(G.missionDone)G.missionDone(m.name,m.pay,2,S().mission===1?'Your block knows you are back.':S().mission===2?'Mama’s rent was paid. The next mission is available when you choose.':'Your choices are recorded. Chapter 1 continues.');save()}
 const beat=Math.floor(t*3);if(inside==='club'||inside==='lounge'){syncNightlife();tiles.forEach((m,i)=>m.material=hues[(i+beat)%4]);if(!G.worldActivity)dancers.forEach((g,i)=>{const s=Math.sin(t*5+i*2);g.arms[0].rotation.x=-.8+s*.23;g.arms[1].rotation.x=-.8-s*.23});if(dance>0){dance-=dt;G.hero.rotation.y=t*5;G.hero.arms[0].rotation.x=G.hero.arms[1].rotation.x=-2.5+Math.sin(t*9)}}
 registerHalls();if(inside&&!inHall(inside)&&!G.doorBusy){if(registered)leaveRoom(false,true);else{clearLiveInterior();syncInterior()}}
 if(!inside){for(const d of DOORS)if(!G.car&&!G.ride&&!G.doorBusy&&near(d,4))G.action={label:'Enter',run:()=>enter(d)};if(!registered&&h.x>=850&&Object.values(H).some(r=>Math.abs(h.x-r.x)<(r.w||8)))h.set(PLACES.home.door.x,0,PLACES.home.door.z);return}
 G.action=null;const m=H[inside],exit=localPoint(m,0,7.4);if(near(exit,registered?Math.min(2.2,1.8*Math.max(m.scaleX||1,m.scaleZ||1)):2.2))G.action={label:job?.locked?'Unlock door to exit':'Exit',run:()=>{if(job?.locked){job.locked=false;syncInterior();save();say('Door unlocked.',2)}else leaveRoom()}};else{const s=spots().find(s=>Math.hypot(s.x-h.x,s.z-h.z)<2.2);if(s)G.action={label:s.label,run:s.run}}
 if(!job||S().storyArc?.route==='records'&&G.jobs?.story?.live===S().storyArc.n&&inside===(S().storyArc.n===3?'jewels':'bank'))return;

 for(const g of job.guards){if(g.down)continue;const p=g.g.position,dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz)||1;if(!job.hot&&d<2.5)start();if(!job.hot)continue;g.g.rotation.y=Math.atan2(dx,dz);if(d>5){move(p,dx/d*3*dt,dz/d*3*dt);walk(g.g,true,t)}g.g.arms[1].rotation.x=-1.5;if(d<12&&G.los(p,h)&&(g.cool-=dt)<=0){g.cool=1.4;if(Math.random()<.4){S().hp=(S().hp??100)-7;say('Guard is shooting!',.6);if(S().hp<=0){leaveRoom(true);G.hospital?.('Shot by security.')}}}}
 if(!job)return;
 if(job.hot&&!job.off&&job.alarm>0){job.alarm-=dt;say(`Alarm in ${Math.ceil(job.alarm)}s`,.3);if(job.alarm<=0){job.door=job.locked?15:5;say('Alarm! Police are on the way.',3)}}
 else if(job.door>0){job.door-=dt;say(job.locked?`They are busting the door… ${Math.ceil(job.door)}s`:`Police arriving… ${Math.ceil(job.door)}s`,.3);if(job.door<=0){leaveRoom(true);G.crime?.(1,'Police breached!')}}if(inside)syncInterior()});
G.jobs={get guards(){return job?.guards||[]},story:{list:M,availableMarker,play:playStory,mark:markStory,retry:retryStory,begin:beginStory,get selected(){return selected},get live(){return live}},enter:id=>enter(DOORS.find(d=>d.id===id)),crew,callCrew,missions,cardinalCompanions:cityCardinal,restoreCrew,storyRooms:H,inStoryRoom:id=>inside===id&&inHall(id),storyOperation:()=>job?{id:job.id,knows:!!job.knows,looted:[...(job.looted||[])]}:null};
