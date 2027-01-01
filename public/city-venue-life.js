import * as T from './vendor/three.module.js';
import {venueKind,publicVenue,near,venueHours,venueScore,venueCapacity} from './city-venue-core.js?v=324';
const localPoint=new T.Vector3();
export function installVenueLife(G,move,walk){
 const sessions=new Map(),cooldown=new Map(),MAX=6;let saved=null,scan=0,active=null;
 const inside=(m,p)=>Math.abs(p.x-m.x)<m.w-.16&&Math.abs(p.z-m.z)<m.d-.16&&Math.abs(p.y||0)<1.2;
 const clear=(x,z)=>!G.blocked(x,z,.38,0)&&!G.isWater?.(x,z);
 const world=(m,x,z)=>{m.g.updateWorldMatrix(true,false);localPoint.set(x,0,z);m.g.localToWorld(localPoint);return{x:localPoint.x,z:localPoint.z}};
 const branchFor=(id,b)=>b?.business||G.businessDirectory?.locations?.find(q=>q.placeId===id||q.id===b?.id||q.id===id);
 function descriptor(m,b,id,named=false){
  const kind=named?venueKind(id):m.kind,branch=branchFor(id,b);
  if(!publicVenue(kind)||!branch||!m.g?.parent||!m.g.visible)return null;
  const normal=named?{x:0,z:1}:b.entry?.normal||{x:0,z:1},
   center=named?{x:m.x,z:m.front}:{x:m.x+normal.x*(normal.x?m.w:m.d),z:m.z+normal.z*(normal.x?m.w:m.d)};
  const around=t=>({x:center.x+normal.x*t,z:center.z+normal.z*t});
  return {m,b,id,named,kind,branch,center,out:around(1.2),inner:around(-1.45)};
 }
 function findActive(){
  if(G.car||G.ride||G.habitatFloors?.active||G.habitatFloors?.riding)return null;
  const p=G.hero.position,rooms=[];
  for(const [id,m] of G.habitat?.made||[]){const b=G.buildings.find(b=>b.id===id),v=b&&descriptor(m,b,id);if(v&&(inside(m,p)||near(p,v.out)<8))rooms.push(v)}
  for(const [id,e] of G.cityLandmarks?.registry||[]){if(!e.loaded||!venueKind(id))continue;const v=descriptor(e.room,e.building,id,true);if(v&&(inside(v.m,p)||near(p,v.out)<8))rooms.push(v)}
  return rooms.sort((a,b)=>Number(inside(b.m,p))-Number(inside(a.m,p))||near(p,a.out)-near(p,b.out))[0]||null;
 }
 const line=(a,b)=>{const d=near(a,b),steps=Math.ceil(d/.45);for(let i=1;i<=steps;i++)if(!clear(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false;return true};
 function path(v,a,b){if(line(a,b))return[b];return globalThis.CityFloorPlan?.route([v.m.x-v.m.w,v.m.z-v.m.d,v.m.x+v.m.w,v.m.z+v.m.d],v.m.solids||[],a,b,.39,.65)||[]}
 function spot(v,staff,index){
  const {m}=v,spots=[];
  const food=!staff&&['restaurant','cafe'].includes(v.kind)?G.cityFixtures?.nearby('food-counter',{x:m.x,z:m.z,y:0},Math.max(m.w,m.d)+2,{visible:true})?.find(f=>f.metadata?.roomId===m.id):null;if(food){const p=food.worldPoint();for(const x of [0,-1.2,1.2])spots.push({x:p.x+x,z:p.z+.35});}
  if(staff&&m.clerkSpot)spots.push(world(m,m.clerkSpot.x,m.clerkSpot.z));
  if(staff&&v.named)spots.push(G.cityLandmarks.pointIn(m,0,-5.7));
  const authored=(food?[]:m.spots||[]).filter(q=>!/(exit|leave|service entrance|restroom|bathroom|rear|staff|private|range)/i.test(q.label||'')&&(!staff||/(clerk|counter|checkout|reception|teller|order|desk)/i.test(q.label||'')));
  spots.push(...authored);
  if(!food)for(const d of [2.5,3.5,4.5])for(const off of [-1.5,1.5,-2.4,2.4]){const nx=v.out.x-v.center.x,nz=v.out.z-v.center.z;spots.push({x:v.center.x-nx*d/1.2+nz*off/1.2,z:v.center.z-nz*d/1.2-nx*off/1.2})}
  const occupied=[...sessions.values()].filter(s=>s.v.m===m&&s.spot).map(s=>s.spot);
  const usable=spots.filter(q=>q&&inside(m,q)&&clear(q.x,q.z)&&occupied.every(o=>near(q,o)>1.15)&&near(q,v.inner)>.65);
  if(!usable.length)return null;const offset=staff?0:index%usable.length;
  for(let k=0;k<Math.min(usable.length,5);k++){const q=usable[(offset+k)%usable.length],route=path(v,v.inner,q);if(route.length)return{q,route,food}}
  return null;
 }
 const eligible=n=>n?.record?.role==='civilian'&&Number.isInteger(n.rid)&&n.g?.parent===G.scene&&n.g.visible!==false&&!n.down&&!n.dead&&!n.emergencyCase&&!n.vehicle&&!n.angry&&!n.calling&&!n.crew&&!n.cop&&!n.squat&&!n.encounterId&&!n.activityOverride&&!n.activity&&!n.hazard&&!n.goalTarget?.legacyGrocery&&!G.population.memory(n.rid).courtAppointment&&!G.population.memory(n.rid).homeMeetup&&!sessions.has(n)&&!(cooldown.get(n.rid)>G.s.clock);
 function start(v){
  const h=(16+G.s.clock/40)%24;if(!venueHours(v.kind,h)||sessions.size>=MAX)return;
  const group=[...sessions.values()].filter(s=>s.v.m===v.m);if(group.length>=venueCapacity(v.kind)+(G.employment?.active?.buildingId===v.m.id&&v.m.stockWork?2:0))return;
  const candidates=(G.people||[]).filter(n=>eligible(n)&&!inside(v.m,n.g.position)&&near(n.g.position,v.out)<=22&&line(n.g.position,v.out));
  const mealScore=n=>{if(!['restaurant','cafe'].includes(v.kind))return 0;const m=G.population.memory(n.rid),last=m.lastMeal?.at??-120;return (m.cash??n.record.cash)<8||G.s.clock-last<15?Infinity:-Math.min(12,(G.s.clock-last)/12)};
  let staff=!group.some(s=>s.staff);let ranked=candidates.map(n=>({n,score:venueScore(n,v.branch,v.kind,h,near(n.g.position,v.out),staff)+(staff?0:mealScore(n))})).filter(q=>Number.isFinite(q.score)).sort((a,b)=>a.score-b.score||a.n.rid-b.n.rid);
  if(staff&&!ranked.length){staff=false;ranked=candidates.map(n=>({n,score:venueScore(n,v.branch,v.kind,h,near(n.g.position,v.out),false)+mealScore(n)})).filter(q=>Number.isFinite(q.score)).sort((a,b)=>a.score-b.score||a.n.rid-b.n.rid)}
  if(!ranked.length)return;const n=ranked[0].n;let q=spot(v,staff,group.length);if(!q)return;const list=!staff&&G.stockWork?.shopperStops(v.m,n)||[];let retailStops=list.filter(p=>clear(p.x,p.z));if(retailStops.length){const first=retailStops.shift(),route=path(v,v.inner,first);if(route.length){q={q:first,route};const check=(v.m.spots||[]).find(q=>/checkout|^pay$|counter/i.test(q.label)&&clear(q.x,q.z));if(check)retailStops.push({...check,checkout:true});}else retailStops=[];}
  n.activityOverride='public-venue';n.squat=false;const task=G.residentAI?.getTask(n.rid),taskId=task?.target?.businessId===v.branch.id?task.id:null;
  sessions.set(n,{v,n,staff,spot:q.q,inRoute:q.route,phase:'approach',route:[],elapsed:0,stuck:0,wait:staff?35:7+(n.rid%9),taskId,completed:false,retailStops,retailItems:q.q.category?[q.q.category,...retailStops.filter(p=>p.category).map(p=>p.category)]:[],category:q.q.category,checkout:q.q.checkout,retail:!!q.q.category,food:q.food||null,foodBefore:G.population.memory(n.rid).lastMeal?.id||null,foodRetry:0});
 }
 function open(s){if(s.v.named)G.cityLandmarks?.openFor(s.v.id,s.n.g,1.8);else G.habitat?.doorMotion(s.n.g,s.v.b,s.v.m,1.8)}
 function routeExit(s){
  G.cityFixtures?.cancelObject(s.n.g);const p=s.n.g.position;if(!inside(s.v.m,p)){s.phase='outside';return}
  s.phase='exit-room';s.route=path(s.v,p,s.v.inner);s.stuck=0;s.elapsed=0;
 }
 function finish(s){
  const {n,v}=s;if(v.m.clerk===n)v.m.clerk=null;sessions.delete(n);cooldown.set(n.rid,G.s.clock+16+(n.rid%6));
  if(n.activityOverride==='public-venue')n.activityOverride=null;
  if(!s.taskSettled&&s.taskId)G.residentAI?.cancelVenue?.(n,s.taskId);
  n.replanPending=true;
 }
 function walkTo(s,q,dt,t){
  const p=s.n.g.position,d=near(p,q);if(d<.22){s.stuck=0;return true}const x=p.x,z=p.z,step=Math.min(d,2.25*dt);
  if(inside(s.v.m,p)||near(p,s.v.center)<3||!G.traffic?.canCross||G.traffic.canCross(p,q,{actor:s.n}))move(p,(q.x-x)/d*step,(q.z-z)/d*step,.38);
  const moved=Math.hypot(p.x-x,p.z-z)>.003;s.stuck=moved?0:s.stuck+dt;s.n.g.rotation.y=Math.atan2(q.x-x,q.z-z);walk(s.n.g,moved,t);
  return false;
 }
 function arrive(s){
  if(!inside(s.v.m,s.n.g.position)||near(s.n.g.position,s.spot)>.45)return false;
  s.phase='dwell';s.elapsed=0;s.stuck=0;
  if(s.staff)s.v.m.clerk=s.n;
  G.events?.emit('habitat-visit',{buildingId:s.v.id,actorId:s.n.rid,role:s.staff?'staff':'visitor',businessId:s.v.branch.id});
  return true;
 }
 function tickSession(s,dt,t){
  const {n,v}=s,p=n.g.position;if(!n.g.parent||n.dead||n.emergencyCase||n.down||n.angry||n.activityOverride!=='public-venue'){
   // Never move a ragdoll or a resident under another controller.
   if(!n.g.parent||!inside(v.m,p)){finish(s);return}if(v.m.clerk===n)v.m.clerk=null;s.phase='interrupted';return
  }
  if(s.phase==='interrupted'){routeExit(s);return}
  s.elapsed+=dt;
  if(s.phase==='approach'){
   if(active?.m!==v.m||s.elapsed>20||s.stuck>4){finish(s);return}
   if(walkTo(s,v.out,dt,t)){open(s);s.phase='cross';s.elapsed=0}return
  }
  if(s.phase==='cross'){
   if(!v.m.open)open(s);
   if(walkTo(s,v.inner,dt,t)){s.phase='to-spot';s.route=s.inRoute.slice();s.elapsed=0}
   else if(s.stuck>4||s.elapsed>12)routeExit(s);return
  }
  if(s.phase==='to-spot'){
   if(active?.m!==v.m||s.stuck>4||s.elapsed>22){routeExit(s);return}
   const q=s.route[0]||s.spot;if(walkTo(s,q,dt,t)&&s.route.length)s.route.shift();
   if(!s.route.length&&near(p,s.spot)<.35)arrive(s);return
  }
  if(s.phase==='dwell'){
   if(s.retail&&s.category&&s.elapsed>1.3&&s.elapsed<3.5&&!s.asked&&G.employment?.active?.buildingId===v.m.id&&near(G.hero.position,p)<1.6){s.asked=true;G.stockWork?.customerQuestion(v.m,n,s.category);}
   if(s.retail&&s.retailStops.length&&s.elapsed>=2.7){const next=s.retailStops.shift(),route=path(v,p,next);if(route.length){s.category=next.category;s.checkout=next.checkout;s.spot=next;s.route=route;s.phase='to-spot';s.elapsed=0;return;}s.elapsed=2.5;return;}
   if(!inside(v.m,p)){finish(s);return}
   if(!G.cityFixtures?.objectSessions?.has(n.g)){walk(n.g,false,t);if(!s.staff)n.g.rotation.y+=Math.sin(t*.9+n.rid)*dt*.25}
   if(!s.food&&!s.seatTried&&!s.staff&&['restaurant','cafe','hotel'].includes(v.kind)){s.seatTried=true;const f=G.cityFixtures?.nearby('seat',p,1.25,{visible:true})?.[0];if(f)G.cityFixtures.request(n.g,f.id,'sit')}
   if(s.food&&!s.completed){const mem=G.population.memory(n.rid),receipt=mem.lastMeal;if(receipt?.id!==s.foodBefore&&receipt?.fixtureId===s.food.id&&receipt?.taskId===(s.taskId||null)){s.completed=true;if(s.taskId)s.taskSettled=G.residentAI?.completeVenue?.(n,s.taskId,v.branch,false,receipt);G.events?.emit('venue-activity',{actorId:n.rid,businessId:v.branch.id,activity:'meal',receiptId:receipt.id})}else if(!G.cityFixtures?.objectSessions?.has(n.g)&&(s.foodRetry-=dt)<=0){s.foodRetry=.65;G.cityFixtures?.request(n.g,s.food.id,'meal',{taskId:s.taskId})}}
   else if(!s.completed&&s.elapsed>=3){s.completed=true;if(s.taskId)s.taskSettled=G.residentAI?.completeVenue?.(n,s.taskId,v.branch,s.staff);else if(s.retail&&s.checkout){const mem=G.population.memory(n.rid),price=s.retailItems.length*(2+n.rid%3);mem.cash??=n.record.cash;if(mem.cash>=price&&(mem.lastLocalShop??-999)+40<G.s.clock){mem.cash-=price;mem.lastLocalShop=G.s.clock;mem.lastRetailList=s.retailItems.slice(0,3);G.events?.emit('shopping',{actorId:n.rid,businessId:v.branch.id,place:v.branch.name,amount:price,items:mem.lastRetailList});G.save?.()}}G.events?.emit('venue-activity',{actorId:n.rid,businessId:v.branch.id,activity:s.staff?'staff-duty':s.retail&&s.checkout?'retail-checkout':'browse',items:s.retailItems})}
   if(active?.m!==v.m||s.elapsed>(s.food&&!s.completed?Math.max(16,s.wait):s.wait)||!venueHours(v.kind,(16+G.s.clock/40)%24)){if(v.m.clerk===n)v.m.clerk=null;routeExit(s)}return
  }
  if(s.phase==='exit-room'){
   if(!inside(v.m,p)){finish(s);return}if(s.stuck>4||!s.route.length&&near(p,v.inner)>.35){s.route=path(v,p,v.inner);s.stuck=0;if(!s.route.length)return}
   if(s.route.length&&walkTo(s,s.route[0],dt,t))s.route.shift();if(!s.route.length&&near(p,v.inner)<.4){open(s);s.phase='exit-cross';s.elapsed=0}return
  }
  if(s.phase==='exit-cross'){if(!v.m.open)open(s);if(walkTo(s,v.out,dt,t)||!inside(v.m,p)&&near(p,v.out)<.8)finish(s);return}
  if(s.phase==='outside')finish(s)
 }
 function tick(dt,t=G.h7Time||0){if(!G.playing)return;
  if(saved!==G.s){for(const s of sessions.values()){if(s.v.m.clerk===s.n)s.v.m.clerk=null;if(s.n.activityOverride==='public-venue')s.n.activityOverride=null}sessions.clear();cooldown.clear();saved=G.s;active=null;scan=0}
  if((scan-=dt)<=0){scan=.85;active=findActive();if(active)start(active)}
  for(const s of [...sessions.values()])if(s.v.m.g?.parent||s.v.m.g?.userData.cityDormantRoom)tickSession(s,dt,t);else if(!inside(s.v.m,s.n.g.position)||!s.n.g.parent)finish(s);
 }
 return {tick,supportsNamed:id=>!!venueKind(id),supportsRoom:(m,b)=>publicVenue(m?.kind)&&!!b?.business,expects:b=>active?.branch?.id===b?.id,holds:m=>[...sessions.values()].some(s=>s.v.m===m),holdsDoor:m=>[...sessions.values()].some(s=>s.v.m===m&&['cross','exit-cross'].includes(s.phase)),clerk:id=>[...sessions.values()].find(s=>s.v.branch.id===id&&s.staff&&s.phase==='dwell')?.n||null,stats:()=>({active:active?.branch?.id||null,count:sessions.size,cap:MAX,actors:[...sessions.values()].map(s=>({id:s.n.rid,buildingId:s.v.id,phase:s.phase,staff:s.staff}))})};
}
