// Residents with daily routines, traffic, sun/rain weather and day/night.
import * as T from './vendor/three.module.js';
import {G,PLACES,person,walk,move,say,panel,rooms} from './city3d.js?v=325';
import {POP,DISTRICT_CENTERS,createRegistry} from './city-population.js?v=325';
import {intent,reward,pedestrianGraph,sidewalkRoute} from './city-population-brain.js?v=325';
import {taskFor,setTask,advanceTask,terminal,taskTarget} from './cardinal-actor-tasks.js?v=3';
import './city-dialogue.js?v=325';
import {weatherAt,sunlight} from './city-calendar.js?v=325';
import {installLocalWeather} from './city-weather-local.js?v=325';
import {createUmbrella,carryUmbrella} from './city-umbrella.js?v=325';
import {installVenueLife} from './city-venue-life.js?v=325';
import {populationFocus,focusDistance,priority,chooseMaterialization,roofField,rainContact,validPoint,gap} from './city-local-population.js?v=325';
const rnd=(a,b)=>a+Math.random()*(b-a),ball=new T.SphereGeometry(1,10,8);
G.population=createRegistry(()=>G.s);
const initial=POP.slice(0,38);
for(const district of ['Maple Heights','Foundry Quarter','Westwood'])initial.push(...POP.filter(r=>r.id>=150&&r.district===district).slice(0,6));
const initialIds=new Set(initial.map(r=>r.id));
const shirts=['#ffad72','#76d9ff','#d58bff','#f5d46a','#74d6a0','#ff7d9d','#e8e8f0'],skins=['#8d5a3b','#c68a5e','#e0ac7e','#6b4128'],pants=['#1d2233','#2c3e57','#3a3228','#22252b'],hair=['#14100e','#2a1a10','#4a2c17','#0c0a09'],shoes=['#f4f1ea','#15130f','#8a5a32','#b03a32'],colors=['#e2495a','#4fc8ff','#ffe14d','#c49bff','#222'];
function umbrella(g,color){const um=createUmbrella(color);g.add(um);return um}
function ownership(r,m){return m.umbrellaOwned??=(r.role==='civilian'&&r.id%3!==0)}
// sidewalk lines run along both edges of every block, so routes never cross a building
const lanes=[];for(let b=-3;b<=3;b++){lanes.push(b*44-15,b*44+15)}
function makeResident(r,i=r.id){const name=r.name,m=G.population.memory(r.id),idx=r.id;if(m.deceased||m.prison?.releaseAt>G.s.clock)return null;const g=person(shirts[idx%shirts.length],{skin:skins[(idx*7)%skins.length],pants:pants[(idx*3+1)%pants.length],hairColor:hair[(idx*5+2)%hair.length],shoe:shoes[(idx*11+3)%shoes.length],hairStyle:G.H7HairStyles?.[idx%4]});const p=homeFor(r),loc=m.location,spot=validPoint(loc)&&loc.x<500&&!G.blocked(loc.x,loc.z,.4)&&!G.isWater?.(loc.x,loc.z)?loc:safePoint(p.x+(idx%3-1)*1.3,p.z+(idx%2)*1.7);g.position.set(spot.x,G.landHeight?.(spot.x,spot.z)||0,spot.z);const record=G.population.claim(g,{preferredId:r.id,strictPreferred:true,role:'civilian',key:'resident-'+r.id});if(record?.id!==r.id){G.population.release(g);G.scene.remove(g);return null}
 const hasUm=ownership(r,m),um=hasUm?umbrella(g,colors[idx%colors.length]):null;
 return {id:'resident-'+r.id,rid:r.id,record:r,name,job:r.job,g,um,hasUm,persona:idx%7===0?'geek':idx%5===0?'employee':'resident',speed:2+(idx%17)*.1,tx:g.position.x,tz:g.position.z,axis:idx%2,wait:0,met:(m.encounters||0)>0,dialogueHistory:{},replanPending:true,visit:m.visitCount||0,hazard:m.hazard||null}}
export const npcs=initial.map((r,i)=>makeResident(r,i)).filter(Boolean);
// Distinct households and shared district destinations; path is bounded to walkable sidewalk segments.
function safePoint(x,z){for(let r=0;r<=20;r+=2)for(let a=0;a<8;a++){const px=x+Math.cos(a*Math.PI/4)*r,pz=z+Math.sin(a*Math.PI/4)*r;if(!G.blocked(px,pz,.4)&&!G.isWater?.(px,pz))return{x:px,z:pz}}return {x:22,z:22}}
function curb(v){return Math.round((v-22)/44)*44+22+7}
function homeFor(r){
 const address=r.address||{x:DISTRICT_CENTERS[r.district][0],z:DISTRICT_CENTERS[r.district][1]};
 // Start from a curb-accessible address, not the middle of a building.
 return safePoint(curb(address.x),address.z);
}
function localPlace(r,kind,visit=0){
 const h=r.address,center=DISTRICT_CENTERS[r.district],dx=kind==='work'?22:kind==='errands'?-16:kind==='social'?14:0,dz=kind==='work'?8:kind==='errands'?14:kind==='social'?-16:0;
 if(kind==='work'||kind==='errands'||kind==='shelter'){const stores=(G.addressBook||[]).filter(a=>a.kind==='store'&&Math.hypot(a.x-center[0],a.z-center[1])<110&&!G.isWater?.(a.x,a.z)).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z));if(stores.length){const preferred=kind==='work'?stores.filter(a=>r.job==='nurse'?/clinic|pharmacy|health/i.test(a.name+' '+a.businessType):r.job==='cook'?/cafe|diner|restaurant|bakery/i.test(a.name+' '+a.businessType):r.job==='mechanic'?/repair|auto|hardware/i.test(a.name+' '+a.businessType):true):stores.filter(a=>/market|grocery|grocer|cafe|restaurant|shop|store|deli|bakery/i.test(a.name+' '+a.businessType));const pool=preferred.length?preferred:stores,a=pool[(r.id+(kind==='work'?0:visit))%Math.min(pool.length,4)],offset=visit%2===0?0:8,point=safePoint(a.x+(r.id%7-3)*.55+offset,a.z+(r.id%5-2)*.85); return{...point,businessId:a.id,businessName:a.name}}}
 if(kind==='social'&&G.landmarks?.length){const q=G.landmarks.filter(a=>Math.hypot(a.x-center[0],a.z-center[1])<100&&!G.isWater?.(a.x,a.z));if(q.length){const a=q[(r.id+visit)%q.length];return safePoint(a.x+(r.id%3)*2+(visit%2)*8,a.z-4-(visit%3)*4)}}
 return safePoint(curb(center[0]+dx+(r.id%3-1)*4),center[1]+dz+(r.id%13-6)*2.5+(visit%3)*9);
}
function targetPlace(n,kind){const r=n.record||POP[n.rid],home=homeFor(r),jobSites=['store','phone','hospital','guns','chop','court','clothes'];
 if(kind==='home')return G.homeLife?.homeTarget(n)||home;if(kind==='recover')return home;
 const owned=kind==='work'&&G.businessDirectory?.operatorShop.get(r.id);if(owned){const p=safePoint(owned.x,owned.z);return{...p,businessId:owned.id,operator:true}}
 const socialize=p=>kind==='social'?(G.homeLife?.socialTarget(n,p)||p):p;
 if(r.id>=150)return socialize(localPlace(r,kind,n.visit||0));
 const key=kind==='work'?jobSites[r.id%jobSites.length]:kind==='shelter'?'store':kind==='errands'?'store':kind==='social'?['court','dice','cards','park'][r.id%4]:null;
 const p=key&&PLACES[key];if(!p)return socialize(localPlace(r,kind));
 const point=safePoint((p.door?.x??p.x)+(r.id%5-2)*1.2,(p.door?.z??p.z)+(r.id%3-1)*1.2);
 const branch=G.businessDirectory?.locations.find(b=>b.placeId===key);
 return socialize({...point,...(branch?{businessId:branch.id}:{}),...(kind==='errands'&&key==='store'?{legacyGrocery:true}:{})});
}
let graph=null,graphKey='';
function walkGraph(){
 const bounds=G.bounds||{minX:-342,maxX:418,minZ:-166,maxZ:166},xs=[],zs=[];
 for(let x=22+44*Math.ceil((bounds.minX+7-22)/44);x<=bounds.maxX-7;x+=44)xs.push(x);
 for(let z=22+44*Math.ceil((bounds.minZ+7-22)/44);z<=bounds.maxZ-7;z+=44)zs.push(z);
 const key=[...xs,...zs,G.roadNetwork?.edges?.length||0].join(',');if(graphKey!==key||!graph){graphKey=key;graph=pedestrianGraph(xs,zs,(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z),G.roadNetwork)}return graph;
}
let routeBudget=3,routeCursor=0,residentWorld=null;
const dayAt=c=>Math.floor((c+640)/960),scheduleAt=c=>Math.floor((c+640)/40),outdoor=p=>p&&Number.isFinite(p.x+p.z)&&p.x<500&&!G.blocked(p.x,p.z,.4)&&!G.isWater?.(p.x,p.z);
const mDeceased=n=>!!G.s.population?.[n.rid]?.deceased;
const point=p=>({x:Math.round(p.x*10)/10,z:Math.round(p.z*10)/10});
function recordLocation(n){
 if(n.activityOverride||n.g.position.x>=500||!Number.isFinite(n.g.position.x+n.g.position.z))return;
 const m=G.population.memory(n.rid),next=point(n.g.position);if(m.homeVisit)return;if(!m.location||m.location.x!==next.x||m.location.z!==next.z)m.location=next
}
function restoreResidents(){
 if(residentWorld===G.s)return;
 const replacing=residentWorld!==null;residentWorld=G.s;G.homeLife?.onSave(G.s);
 for(const n of [...npcs]){
  const m=G.population.memory(n.rid),t=taskFor(m,n.rid),appointment=m.courtAppointment;if(m.deceased){dropResidentMesh(n);continue}if(replacing){delete n.emergencyCase;delete n.dead}
  const home=homeFor(n.record),start=outdoor(m.location)?m.location:safePoint(home.x+(n.rid%3-1)*1.3,home.z+(n.rid%2)*1.7);
  n.g.position.set(start.x,G.landHeight?.(start.x,start.z)||0,start.z);
  if(appointment?.entered&&Number.isFinite(appointment.roomX+appointment.roomZ))n.g.position.set(appointment.roomX+1,0,appointment.roomZ+2);
  n.tx=n.g.position.x;n.tz=n.g.position.z;n.lifeDue=null;n.lifeAccum=0;n.wait=0;n.goal=null;n.goalTarget=null;n.route=[];n.routeIndex=0;n.taskId=null;n.goalHour=undefined;n.replanPending=true;n.visit=m.visitCount||0;n.hazard=m.hazard||null;
  if(replacing){n.activity=null;n.activityTarget=null;n.activityKey='';n.activityOverride=null;n.pendingVenueExit=null;n.squat=false;n.shoppingCompleteUntil=0}
  // A cart/scene object cannot survive reload. Resume the same unfinished task
  // at its saved entrance, not a fictional completed transaction.
  if(t?.phase==='performing'&&t.target.legacyGrocery){advanceTask(m,n.rid,t.id,'planned',G.s.clock);m.location=point(t.target);n.g.position.set(t.target.x,0,t.target.z);n.tx=t.target.x;n.tz=t.target.z}
  if(!appointment)G.homeLife?.restore(n,m);
 }
}
function taskDecision(n,h,wet,offscreen=false){
 const m=G.population.memory(n.rid),c=G.s.clock,old=taskFor(m,n.rid),appointment=m.courtAppointment,hazard=n.hazard||m.hazard;
 if(hazard&&c>=hazard.until){delete m.hazard;delete n.hazard}
 if(appointment){const dest=safePoint(appointment.x,appointment.z);return setTask(m,n.rid,{key:'court:'+appointment.caseId,kind:'court',scope:'appointment',target:{...dest,caseId:appointment.caseId},deferred:offscreen},c)}
 if(hazard&&c<hazard.until){return setTask(m,n.rid,{key:'safety:'+hazard.until,kind:'safety',scope:'safety',target:hazard.target,deferred:offscreen},c)}
 if(n.activity&&n.activityTarget){const target=taskTarget(n.activityTarget);if(target){const override=setTask(m,n.rid,{key:'activity:'+n.activity+':'+target.x+':'+target.z,kind:n.activity,scope:'activity',target,deferred:offscreen},c);if(override)return override}}
 const meeting=G.homeLife?.pendingMeetup(n);if(meeting)return setTask(m,n.rid,{...meeting,kind:'social',scope:'activity',deferred:offscreen},c);
 if(old?.target.legacyGrocery&&!terminal(old)&&c>=old.startedAt&&c-old.startedAt<160)return old;
 const key='routine:'+scheduleAt(c);
 // Existing leisure routines may take a local scenic detour when a real
 // nearby opportunity appears. Keep it through routing, never interrupt
 // work, appointments or safety; offscreen residents cannot take photos.
 if(old?.kind==='photo'&&!terminal(old)&&c>=old.startedAt&&c-old.startedAt<100)return old;
 const shift=n.record.shiftStart,end=n.record.shiftEnd,onShift=shift<end?h>=shift&&h<end:h>=shift||h<end,leisure=!onShift&&h>=6&&h<23&&!wet;
 if(!offscreen&&leisure&&(!old||terminal(old)||['deferred','planned'].includes(old.phase)&&['social','errands'].includes(old.kind))){const photo=G.social?.opportunityFor?.(n);if(photo){m.lastSceneryAttemptAt=c;return setTask(m,n.rid,{key:'photo:'+scheduleAt(c)+':'+photo.photoSiteId,kind:'photo',scope:'activity',target:photo,engine:'GOAP',replacedBy:'superseded'},c)}}

 // An interrupted, still-unfinished commute can continue through hour/day
 // changes. It is only superseded by a real higher-priority event or expiry.
 if(old?.scope==='routine'&&(old.key===key||!terminal(old)&&c>=old.startedAt&&c-old.startedAt<160))return old;
 const wetHere=offscreen?false:wet&&n.rainExposure&&!n.hasUm;const d=intent(n,n.record,{hour:h,wet:wetHere,near:!offscreen&&gap(n.g.position,(G.car?.g||G.ride?.g||G.hero).position)<90},G.population);
 // Keep the same completed work/home/patrol visit through the applicable daily
 // window, rather than creating another reward-bearing action every hour.
 if(old?.scope==='routine'&&terminal(old)&&old.kind===d.kind&&dayAt(old.startedAt)===dayAt(c)&&(['work','home','patrol','shelter'].includes(old.kind)||old.kind==='errands'&&c-(old.endedAt||0)<110))return old;
 const target=targetPlace({...n,visit:m.visitCount||0},d.kind);
 return setTask(m,n.rid,{key,kind:d.kind,scope:'routine',target,engine:d.engine,deferred:offscreen,replacedBy:'expired'},c)
}
function newGoal(n,h=hour(G.s.clock),wet=weather(G.s.clock)==='rain'){
 if(!n.record)return false;if(routeBudget<=0&&n.replanPending)return false;const m=G.population.memory(n.rid),p=n.g.position,c=G.s.clock,task=taskDecision(n,h,wet);if(!task){n.wait=3;return false}
 if(routeBudget<=0&&!terminal(task)){n.replanPending=true;return false}if(!terminal(task))routeBudget--;n.replanPending=false;
 const changed=n.taskId!==task.id;n.taskId=task.id;n.goal=task.kind;n.goalTarget=task.target;n.brainEngine=task.engine;n.goalHour=scheduleAt(c);n.activityKey=n.activity?JSON.stringify(n.activityTarget||null):'';
 m.activity=task.kind;m.engine=task.engine;
 if(terminal(task)||task.phase==='performing'){
  n.route=[];n.routeIndex=0;n.tx=p.x;n.tz=p.z;n.wait=Math.max(n.wait||0,3);return true
 }
 if(task.phase==='blocked'&&Number.isFinite(task.retryAt)&&c<task.retryAt){n.route=[];n.tx=p.x;n.tz=p.z;n.wait=Math.max(n.wait||0,task.retryAt-c);return true}
 const dest=task.target,close=Math.hypot(p.x-dest.x,p.z-dest.z)<1.8;
 n.route=close?[dest]:sidewalkRoute(p,dest,walkGraph(),(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z));n.routeIndex=0;
 if(!n.route.length){
  advanceTask(m,n.rid,task.id,'blocked',c);task.retryAt=c+3;task.attempts=Math.min(99,(task.attempts||0)+1);if(changed||task.attempts===1)reward(m,n.goal,-.15);
  // Keep the original destination; a short actual nearby sidewalk path may
  // help clear a blocked local position but is not an arrival at the task.
  const graph=walkGraph(),blocked=(x,z,r)=>G.blocked(x,z,r)||G.isWater?.(x,z),near=graph.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)>8&&Math.hypot(q.x-p.x,q.z-p.z)<36).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
  n.route=[{x:p.x,z:p.z}];n.wait=2;
  for(const q of near.slice(0,(G.renderBudget?.pressure||0)>=2?1:4)){const path=sidewalkRoute(p,q,graph,blocked);if(path.length){n.route=path;n.wait=1;break}}
 }else{advanceTask(m,n.rid,task.id,'travel',c);delete task.retryAt}
 n.tx=n.route[0].x;n.tz=n.route[0].z;return true
}
function settle(n,t,phase,outcome){
 const m=G.population.memory(n.rid);if(!advanceTask(m,n.rid,t.id,phase,G.s.clock,outcome))return false;
 if(phase==='completed'){reward(m,t.kind,1);m.visitCount=Math.min(1000000,(m.visitCount||0)+1);n.visit=m.visitCount;m.activity=t.kind;m.engine=t.engine}
 n.wait=2+n.record.traits.patience*6;return true
}
function completeArrival(n,t){
 const m=G.population.memory(n.rid),p=n.g.position,c=G.s.clock;
 if(!t||terminal(t)||t.id!==n.taskId||Math.hypot(p.x-t.target.x,p.z-t.target.z)>=2)return false;
 recordLocation(n);
 if(t.kind==='photo'){const ok=G.social?.captureOpportunity?.(n,t.target,t.id);return settle(n,t,ok?'completed':'failed',ok?'photographed':'interrupted')}
 if(t.target.buildingId||t.target.meetupId){
  if(G.homeLife?.arrival(n,t))return true;
  // A doorstep arrival is not an apartment arrival. Keep the task pending
  // if the floor or the friend is temporarily unavailable.
  advanceTask(m,n.rid,t.id,'blocked',c);t.retryAt=c+3;n.wait=2;n.replanPending=true;return true
 }
 if(t.kind==='court'||t.target.legacyGrocery){
  // Court clerk/cart subsystem owns the actual completion.
  advanceTask(m,n.rid,t.id,'performing',c);n.wait=2;return true
 }
 const branch=t.target.businessId&&G.businessDirectory?.byId?.get(t.target.businessId),atBusiness=branch&&Math.hypot(p.x-branch.x,p.z-branch.z)<25;
 if(atBusiness&&['work','errands'].includes(t.kind)&&(t.venuePending||G.venueLife?.expects(branch)||t.kind==='errands'&&['restaurant','cafe'].includes(branch.businessType))){t.venuePending=true;advanceTask(m,n.rid,t.id,G.venueLife?.expects(branch)?'performing':'deferred',c);n.wait=3;return true}
 if(t.kind==='work'&&atBusiness&&n.record.job!=='unemployed'&&n.record.job!=='retired'){
  const day=dayAt(c),earned=m.lastWageDay!==day;
  if(!settle(n,t,'completed',earned?'work-credited':'work-already-credited'))return false;
  if(earned){const amount=25+n.rid%16;m.cash=(m.cash??n.record.cash)+amount;m.lastWageDay=day;G.events?.emit('resident-work',{actorId:n.rid,businessId:branch.id,amount,taskId:t.id})}
 }else if(t.kind==='errands'&&atBusiness){
  const price=2+n.rid%5;m.cash??=n.record.cash;
  if((m.lastLocalShop??-999)+110>=c)return settle(n,t,'completed','cooldown');
  if(m.cash<price)return settle(n,t,'failed','insufficient-funds');
  if(!settle(n,t,'completed','purchase'))return false;
  m.cash-=price;m.lastLocalShop=c;G.events?.emit('shopping',{actorId:n.rid,businessId:branch.id,place:branch.name,amount:price,items:['local goods'],taskId:t.id})
 }else if(t.kind==='safety'){
  if(!settle(n,t,'completed','safe'))return false;
  delete n.hazard;delete m.hazard;m.lastResponse='safe';n.wait=3
 }else if(!settle(n,t,'completed',atBusiness?'visited':'arrived'))return false;
 return true
}
function advance(n){
 if(n.route&&n.routeIndex<n.route.length-1){const next=n.route[++n.routeIndex];n.tx=next.x;n.tz=next.z;return}
 const m=G.population.memory(n.rid),t=taskFor(m,n.rid);
 if(!t||!completeArrival(n,t))newGoal(n);
}
function beginShopping(n,door){
 if(!Number.isInteger(n.rid)||!n.record||Math.hypot(n.g.position.x-door.x,n.g.position.z-door.z)>8)return null;
 const m=G.population.memory(n.rid),c=G.s.clock;if((m.shoppingCompleteUntil||0)>c||(m.lastLocalShop??-999)+110>c)return null;
 let t=taskFor(m,n.rid);
 if(t?.target.legacyGrocery){if(terminal(t))return null}
 else{
  const item=n.activity||n.goal;if(!['shop','shopping','grocery','groceries','eat','errands'].includes(item))return null;
  // A resident just passing the legacy grocery on an unrelated local-store
  // errand must not be redirected into a second purchase. An explicit activity
  // assignment remains supported by the existing shopping controller.
  if(!n.activity&&t&&t.kind==='errands'&&!t.target.legacyGrocery)return null;
  t=setTask(m,n.rid,{key:'legacy-grocery:'+scheduleAt(c),kind:'errands',scope:'activity',target:{...door,legacyGrocery:true}},c)
 }
 if(!t||terminal(t))return null;
 advanceTask(m,n.rid,t.id,'performing',c);m.location=point(door);n.taskId=t.id;return t.id
}
function finishShopping(n,id,items,complete){
 const m=G.population.memory(n.rid),t=taskFor(m,n.rid),c=G.s.clock;
 if(!t||t.id!==id||terminal(t)||!t.target.legacyGrocery)return false;
 if(!complete){advanceTask(m,n.rid,t.id,'planned',c);n.replanPending=true;return false}
 m.cash??=n.record?.cash||0;const goods=items.slice(0,Math.max(0,Math.floor(m.cash/2))),total=goods.length*2;
 if(!settle(n,t,total?'completed':'failed',total?'purchase':'insufficient-funds'))return false;
 m.shoppingCompleteUntil=c+80;m.lastLocalShop=c;
 if(total){m.cash-=total;m.shoppingTrips=(m.shoppingTrips||0)+1;G.events?.emit('shopping',{actorId:n.rid,items:goods,total,amount:total,place:'store',taskId:id});G.population.remember(n.rid,'shopping')}
 return true
}
function completeVenue(n,id,branch,staff,foodReceipt=null){
 const m=G.population.memory(n.rid),t=taskFor(m,n.rid),c=G.s.clock;
 if(!t||t.id!==id||terminal(t)||t.target.businessId!==branch.id)return false;
 advanceTask(m,n.rid,id,'performing',c);
 if(t.kind==='work'&&staff){
  const day=dayAt(c),earned=m.lastWageDay!==day;if(!settle(n,t,'completed',earned?'work-credited':'work-already-credited'))return false;
  if(earned){const amount=25+n.rid%16;m.cash=(m.cash??n.record.cash)+amount;m.lastWageDay=day;G.events?.emit('resident-work',{actorId:n.rid,businessId:branch.id,amount,taskId:id})}return true;
 }
 if(t.kind==='errands'&&!staff){
  if(foodReceipt){if(m.lastMeal?.id!==foodReceipt.id||foodReceipt.taskId!==id||foodReceipt.businessId!==branch.id)return false;if(!settle(n,t,'completed','meal-purchase'))return false;m.lastLocalShop=c;G.events?.emit('shopping',{actorId:n.rid,businessId:branch.id,place:branch.name,amount:foodReceipt.price,items:['meal'],taskId:id,receiptId:foodReceipt.id});return true}
  if(['restaurant','cafe'].includes(branch.businessType))return false;
  m.cash??=n.record.cash;if((m.lastLocalShop??-999)+110>=c)return settle(n,t,'completed','cooldown');
  let price=2+n.rid%5,items=['local goods'],itemId=null;
  if(branch.businessType==='electronics'||branch.brandId==='sae'){
   const result=G.devices?.residentPurchase?.(n,branch,id);if(!result?.ok)return settle(n,t,'failed',/fund|cash|afford/i.test(result?.reason||'')?'insufficient-funds':'interrupted');price=result.price;items=[result.item.name];itemId=result.item.id;
  }else{if(m.cash<price)return settle(n,t,'failed','insufficient-funds');m.cash-=price}
  if(!settle(n,t,'completed','purchase'))return false;m.lastLocalShop=c;G.events?.emit('shopping',{actorId:n.rid,businessId:branch.id,place:branch.name,amount:price,items,itemId,taskId:id});return true;
 }return false;
}
function cancelVenue(n,id){const m=G.population.memory(n.rid),t=taskFor(m,n.rid);if(!t||t.id!==id||terminal(t))return false;return advanceTask(m,n.rid,id,'planned',G.s.clock)}
function courtProgress(actorId,caseId,phase){
 const n=npcs.find(a=>a.rid===actorId),m=G.population.memory(actorId);let t=taskFor(m,actorId);
 if((!t||t.kind!=='court'||t.target.caseId!==caseId)&&m.courtAppointment?.caseId===caseId){const a=m.courtAppointment;t=setTask(m,actorId,{key:'court:'+caseId,kind:'court',scope:'appointment',target:{...safePoint(a.x,a.z),caseId}},G.s.clock)}
 if(!t||t.kind!=='court'||t.target.caseId!==caseId||terminal(t))return false;
 if(phase==='entered')return advanceTask(m,actorId,t.id,'performing',G.s.clock);
 if(phase!=='heard')return false;
 return n?settle(n,t,'completed','hearing'):advanceTask(m,actorId,t.id,'completed',G.s.clock,'hearing')
}
G.hooks.push(()=>{if(G.playing)restoreResidents()});
const N=500,pos=new Float32Array(N*6);for(let i=0;i<N;i++){const x=rnd(-30,30),y=rnd(0,30),z=rnd(-30,30);pos.set([x,y,z,x-.15,y-1.1,z],i*6)}
const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:'#a9ccff',transparent:true,opacity:.55}));rain.frustumCulled=false;rain.visible=false;G.scene.add(rain);
const disc=new T.Mesh(ball,new T.MeshBasicMaterial({color:'#ffd36b',fog:false}));disc.scale.setScalar(8);G.scene.add(disc);
const heroUm=umbrella(G.hero,'#45e6ff');
const sky=new T.Color(),cloudTint=new T.Color('#2b3448'),DAY='#7fb6ef',DUSK='#d9688a',NIGHT='#10142e';
// 0-5 min dry, 5-8 rain, then dry, repeating every 12 minutes
export const weather=weatherAt;
export const hour=c=>(16+c/40)%24;
let was='clear',towerDay=null,towerCount=-1;
// Geometry coverage is independent of rendering: hidden, unstreamed or
// low-detail buildings still stop rain. Rebuild only when the footprint set changes.
let roofCache=null,roofKey='',lastRoofRefresh=0;
function coverage(force=false){
 const k=G.buildings.length+'|'+(G.roofs?.length||0)+'|'+rooms.length;
 if(force||!roofCache||roofKey!==k){roofKey=k;roofCache=roofField(G.buildings,G.roofs||[],rooms)}
 return roofCache
}
function sheltered(p){return coverage().sheltered(p)}
const rainActors=new WeakMap(),rainPoint=new T.Vector3();let heroRain={},rainClock=0,rainSave=null,automaticUmbrella=false,manualSuppression=false;
function emitTouch(id,p,r){G.events?.emit('rain-touch',{actorId:id,position:{x:p.x,y:p.y||0,z:p.z},wetness:r.wetness})}
function rainStep(dt=.25){
 if(rainSave!==G.s){rainSave=G.s;heroRain={};automaticUmbrella=false;manualSuppression=false;roofCache=null}
 if((lastRoofRefresh-=dt)<0){lastRoofRefresh=2;coverage(true)}
 const raining=weather(G.s.clock)==='rain',s=G.s,g=G.hero,p=g.position,covered=!!(G.car||G.ride||G.swim||!g.parent||G.interiorContext?.(p)&&!G.interiorContext(p).open||sheltered(p)),owned=!!(s.umbrella||s.owned?.includes('Umbrella'));
 if(s.umbrella&&!(s.owned||=[]).includes('Umbrella'))s.owned.push('Umbrella');if(s.weapon==='Umbrella'&&!owned)s.weapon='Fists';
 if(automaticUmbrella&&s.weapon!=='Umbrella'){automaticUmbrella=false;manualSuppression=true}
 if(!raining||covered)manualSuppression=false;
 const permitted=s.weapon==='Fists'||!s.weapon||s.weapon==='Umbrella';
 heroRain=rainContact(heroRain,{raining,covered,owned,eligible:!G.heroDown,canOpen:permitted&&!G.aiming&&!G.handsUp&&!G.doorBusy&&!G.phoneOpen&&!G.cityFixtures?.sessions?.has(g),dt,suppressed:manualSuppression});
 if(heroRain.touch)emitTouch('player',p,heroRain);
 if(heroRain.open&&s.weapon!=='Umbrella'){s.weapon='Umbrella';automaticUmbrella=true}
 else if(!heroRain.open&&s.weapon==='Umbrella'&&(!raining||covered||!owned||G.heroDown)){s.weapon='Fists';automaticUmbrella=false}
 const all=new Set([...(G.people||[]),...(G.police?.roster||[])]),seen=new Set();
 for(const n of all){
  const g=n.g;if(!g?.arms||seen.has(g)||!g.parent||!Number.isInteger(n.rid))continue;seen.add(g);
  const m=G.population.memory(n.rid),r=n.record||POP[n.rid];if(!r)continue;
  const owned=ownership(r,m);n.hasUm=owned;g.getWorldPosition(rainPoint);
  const busy=!!(n.dead||n.emergencyCase||m.deceased||n.down||n.angry||n.calling||n.vehicle||n.encounterId||n.activityOverride||g.userData.swimming),
   visit=G.homeLife?.active?.get(n),inside=!!(g.parent!==G.scene||n.homeLifeHidden||!g.visible||visit&&['to-lift','lift-up','upper','room','upper-exit','lift-down','from-lift'].includes(visit.phase)||sheltered(rainPoint));
  const prev=rainActors.get(g)||{},state=rainContact(prev,{raining,covered:inside,owned,eligible:!n.dead&&!m.deceased&&!n.down&&!n.vehicle,canOpen:!busy,dt});
  rainActors.set(g,state);n.rainExposure=state.exposed;n.wetness=state.wetness;
  if(state.touch)emitTouch(n.rid,rainPoint,state);
  if(owned&&!n.um)n.um=umbrella(g,colors[n.rid%colors.length]);
  if(n.um)carryUmbrella(n.um,g,{owned,open:state.open,blocked:!!(n.dead||n.down||n.vehicle||n.homeLifeHidden||g.userData.swimming||!g.visible),stow:busy,dt:0});
 }
}
function umbrellaPose(dt){
 const hero=G.hero,s=G.s,owned=!!(s.umbrella||s.owned?.includes('Umbrella')),blocked=!!(G.car||G.ride||G.heroDown||G.swim||!hero.parent||G.cityFixtures?.objectSessions?.has(hero)),busy=!!(G.aiming||G.handsUp||G.doorBusy||G.phoneOpen||G.cityFixtures?.sessions?.has(hero)||hero.h7?.poseUntil>G.h7Time&&hero.h7.pose!=='idle'),weapon=s.weapon||'Fists',stow=busy||!['Fists','Umbrella'].includes(weapon);
 carryUmbrella(heroUm,hero,{owned,open:heroRain.open&&weapon==='Umbrella',blocked,stow,dt,color:s.umColor||'#45e6ff'});
 for(const n of G.people||[]){
  const g=n.g,st=g&&rainActors.get(g);if(!g)continue;
  const dead=!!(n.dead||n.emergencyCase||mDeceased(n)||n.down||n.vehicle||n.homeLifeHidden||!g.visible||!g.parent||g.userData.swimming||G.cityFixtures?.objectSessions?.has(g));
  const busy=!!(n.calling||n.angry||n.squat||n.activityOverride||n.encounterId||g.h7?.poseUntil>G.h7Time&&g.h7.pose!=='idle');
  if(n.um)carryUmbrella(n.um,g,{owned:!!n.hasUm,open:!!st?.open,blocked:dead,stow:busy,dt});
  if(!n.hasUm&&st?.contact&&!busy&&!dead){g.arms[0].rotation.x=-2.3;g.arms[1].rotation.x=-2.7}
 }
}
function rainPose(dt){
 if(!G.playing)return;
 if((rainClock-=dt)<=0){const elapsed=Math.max(.01,Math.min(.4,.22-rainClock));rainClock=.22;rainStep(elapsed)}
 umbrellaPose(dt);
}
G.localWeather=installLocalWeather(G,sheltered);
G.rain={sheltered,step(dt){rainStep(dt);umbrellaPose(dt)},visualProgress:()=>heroUm.userData.umbrella.progress,get heroCarry(){return !!(heroUm.visible&&!G.car&&!G.ride&&!G.swim&&!G.heroDown&&['Fists','Umbrella'].includes(G.s.weapon||'Fists'))},state:n=>n==='player'?{...heroRain}:{...(rainActors.get(n?.g||n)||{})},get heroOpen(){return heroRain.open&&G.s.weapon==='Umbrella'&&!G.car&&!G.ride}};
if(document.readyState==='loading'||document.readyState==='interactive')window.addEventListener('load',()=>G.hooks.push(rainPose,dt=>G.localWeather.step(dt)),{once:true});else G.hooks.push(rainPose,dt=>G.localWeather.step(dt));
G.hooks.push((dt,t)=>{const w=weather(G.s.clock),h=hour(G.s.clock),wet=w==='rain',day=h>7&&h<19,sunny=!wet&&h>9&&h<18.5,hero=(G.car?.g||G.ride?.g||G.hero).position;
 if(w!==was){if(wet||was==='rain')say(wet?'It is starting to rain.':'The rain is letting up.');was=w}
 sky.set(h>=7&&h<17.5?DAY:h>=17.5&&h<20?DUSK:h>=5&&h<7?DUSK:NIGHT);if(w!=='clear')sky.lerp(cloudTint,wet?.7:.35);G.scene.background.lerp(sky,dt*.6);G.scene.fog.color.copy(G.scene.background);G.scene.fog.far=wet?210:(G.renderBudget?.pressure>=2?320:390);G.scene.fog.near=wet?70:125;
 G.hemi.color.set(day?(wet?'#d7e1e8':'#f4f5ff'):'#7ea6de');G.hemi.groundColor.set(day?'#918c80':'#374556');G.sun.color.set(day?(wet?'#d3dce6':'#fff1d7'):'#99b5ef');G.hemi.intensity+=((day?1.65:1.12)-G.hemi.intensity)*dt;G.sun.intensity+=((day&&w==='clear'?2.25:day&&w==='cloudy'?1:.66)-G.sun.intensity)*dt;if(day!==towerDay||towerCount!==G.towers.length){towerDay=day;towerCount=G.towers.length;for(const m of G.towers)m.material.emissiveIntensity=day?.25:.95;}
 const light=sunlight(h);disc.visible=w==='clear'&&light.daylight>.02;disc.position.set(hero.x+light.x*180,light.y*180,hero.z+light.z*180);G.localWeather.shadow(dt,h,w);if(!G.sun.castShadow){G.sun.target.position.set(hero.x,0,hero.z);G.sun.position.set(hero.x+light.x*100,light.y*100,hero.z+light.z*100)}
 rain.visible=wet&&hero.x<500&&!sheltered(hero);if(rain.visible){rain.position.set(hero.x,0,hero.z);const field=coverage(),um=heroUm.userData.umbrella.progress>.8&&G.rain.heroOpen;
  for(let i=1;i<pos.length;i+=6){pos[i]-=30*dt;pos[i+3]-=30*dt;const x=hero.x+pos[i-1],z=hero.z+pos[i+1];let floor=Math.max(0,field.roof(x,z));if((G.car||G.ride)&&Math.abs(x-hero.x)<2.4&&Math.abs(z-hero.z)<2.4)floor=Math.max(floor,2.3);if(um&&Math.hypot(x-hero.x,z-hero.z)<1.3)floor=Math.max(floor,hero.y+2.8);
   if(Math.min(pos[i],pos[i+3])<floor){const len=Math.abs(pos[i]-pos[i+3]);pos[i]=Math.max(30,floor+2)+Math.random()*4;pos[i+3]=pos[i]+len}}geo.attributes.position.needsUpdate=true}

 let near=null,best=3;const pressure=G.renderBudget?.pressure||0;routeBudget=pressure>=2?1:4;const npcDt=dt,crowd=new Map();for(const n of npcs){if(n.down||n.g.parent!==G.scene||!n.g.visible||n.activityOverride)continue;const p=n.g.position,key=Math.floor(p.x/3)+','+Math.floor(p.z/3);(crowd.get(key)||crowd.set(key,[]).get(key)).push(n)}
 const avoidCrowd=(n,dx,dz)=>{const p=n.g.position,cx=Math.floor(p.x/3),cz=Math.floor(p.z/3);let ax=0,az=0;for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++)for(const other of crowd.get((cx+ix)+','+(cz+iz))||[]){if(other===n)continue;const q=other.g.position,x=p.x-q.x,z=p.z-q.z,d=Math.hypot(x,z);if(d<1.15){const factor=(1.15-d)*.38;if(d<.01){ax+=(n.rid%2?1:-1)*factor;az+=((n.rid%3)-1)*factor}else{ax+=x/d*factor;az+=z/d*factor}}}const vx=dx+ax,vz=dz+az,k=Math.hypot(vx,vz)||1;return[vx/k,vz/k]};
 const nCount=npcs.length;routeCursor=nCount?(routeCursor+(pressure>=2?1:4))%nCount:0;for(let idx=0;idx<nCount;idx++){const n=npcs[(routeCursor+idx)%nCount];let dt=npcDt;if(n.pendingVenueExit&&!n.down&&!n.angry&&!n.activityOverride){const p=n.pendingVenueExit;n.g.position.set(p.x,0,p.z);delete n.pendingVenueExit;n.replanPending=true}if(!n.dead&&!n.emergencyCase&&!mDeceased(n)&&G.cityFixtures?.npcStep(n,dt,t)){recordLocation(n);continue}if(n.dead||n.emergencyCase||mDeceased(n)||n.down||n.angry||n.squat||n.crew||n.activityOverride||!n.g.parent)continue;const p=n.g.position,m=G.population.memory(n.rid),appointment=m.courtAppointment;
 // Routine distant pedestrians move on the same sidewalk paths with bounded,
 // staggered simulation steps. Near interactions, emergencies, and court paths
 // remain responsive. This does not alter population identity or task records.
 if(pressure>=2&&gap(p,hero)>50&&!appointment&&!n.hazard&&!n.calling&&!n.activityOverride){const interval=.24;n.lifeAccum=(n.lifeAccum||0)+dt;if(n.lifeDue==null)n.lifeDue=t+interval*((n.rid*7)%13)/13;if(t+1e-6<n.lifeDue||n.lifeAccum<.075)continue;dt=Math.min(.36,n.lifeAccum);n.lifeAccum=Math.max(0,n.lifeAccum-dt);n.lifeDue=Math.max(t,n.lifeDue+interval)}else{n.lifeAccum=0;n.lifeDue=null}
 if(appointment?.entered){walk(n.g,false,t);continue}if((n.replanPending)||(appointment&&n.goal!=='court')||(!appointment&&n.goal==='court')||(n.activity&&(n.activity!==n.goal||n.activityKey!==JSON.stringify(n.activityTarget||null)))||(!n.activity&&n.activityKey)||(n.goalHour!==undefined&&n.goalHour!==scheduleAt(G.s.clock)&&!appointment&&!n.activity)){newGoal(n,h,wet)}if(n.hazard&&G.s.clock>=n.hazard.until){delete n.hazard;delete m.hazard;n.replanPending=true}if(n.replanPending){walk(n.g,false,t);continue}const dx=n.tx-p.x,dz=n.tz-p.z,d=Math.hypot(dx,dz);let moving=false;
  if(n.calling){walk(n.g,false,t);n.g.arms[1].rotation.x=-1.65;continue}if(n.wait>0)n.wait-=dt;else if(d<.5){advance(n)}else if(!G.traffic?.canCross||G.traffic.canCross(p,{x:n.tx,z:n.tz},{actor:n})){const speed=Math.min(d,n.speed*(n.goal==='safety'?1.7:n.rainExposure&&!n.hasUm?1.6:1)*(G.injury?.moveScale(n)??1)*dt),bx=p.x,bz=p.z;const [vx,vz]=G.traffic?.crossingFor?.(p)?[dx/d,dz/d]:avoidCrowd(n,dx/d,dz/d);move(p,vx*speed,vz*speed);n.g.rotation.y=Math.atan2(vx,vz);moving=Math.hypot(p.x-bx,p.z-bz)>.001;if(!moving){n.blockedTime=(n.blockedTime||0)+dt;if(n.blockedTime>2.5){n.blockedTime=0;reward(G.population.memory(n.rid),n.goal,-.2);newGoal(n)}}else n.blockedTime=0;}
  recordLocation(n);walk(n.g,moving,t+n.speed);const q=Math.hypot(p.x-hero.x,p.z-hero.z);if(q<best){best=q;near=n}}
 if(near&&G.talk&&!G.car&&!G.ride){G.action={label:'Talk',run:()=>G.talk(near)}}});
// All resident and generic street contacts use real identity-bound dialogue.
G.talk=n=>{if(n?.g?.parent&&!n.down&&!n.dead){const p=n.g.position,h=G.hero.position;n.g.rotation.y=Math.atan2(h.x-p.x,h.z-p.z);G.hero.rotation.y=Math.atan2(p.x-h.x,p.z-h.z)}if(G.desertMystery?.isActor(n))return G.desertMystery.open();if(!n?.g?.parent)return;if(!Number.isInteger(n.rid)&&!G.population.bind(n))return;return G.dialogue?.openResident?.(n)};
if(window.__city)window.__city.npcs=npcs;
G.people=[...npcs];
// A real city event changes nearby residents' GOAP goals; distant residents keep their own schedule.
// Stay out of traffic and never teleport to the target. Existing incident already belongs to dispatch.
let eventsBound=false;
function reactToIncident(e){if(!e.position||e.state!=='incident'||!['crime','npc','traffic'].includes(e.kind))return;const pos=e.position;
 for(const n of npcs){if(n.down||n.angry||n.calling||n.crew||n.squat||n.activityOverride||n.rid===e.actorId||n.cop)continue;const p=n.g.position,d=Math.hypot(pos.x-p.x,pos.z-p.z),radius=e.kind==='traffic'?12:32;if(d>radius||!G.los(p,pos)||G.population.memory(n.rid).courtAppointment)continue;
  const m=G.population.memory(n.rid);m.witnessed=(m.witnessed||0)+1;m.lastIncident={kind:e.kind,x:pos.x,z:pos.z,at:G.s.clock};
  const dx=(p.x-pos.x)/(d||1),dz=(p.z-pos.z)/(d||1),target=safePoint(p.x+dx*(e.kind==='traffic'?9:22)+(d<.2?12:0),p.z+dz*(e.kind==='traffic'?9:22));
  n.hazard={target,until:G.s.clock+30};m.hazard={...n.hazard};n.wait=0;n.replanPending=true;m.lastResponse='seeking-safety';G.population.remember(n.rid,'witnessed-'+e.kind);G.events?.emit('npc-witness',{actorId:n.rid,kind:e.kind,response:'seek-safety',position:{x:p.x,z:p.z}});
 }}
G.hooks.push(()=>{if(!eventsBound&&G.events?.on){eventsBound=true;G.events.on('law-mission',reactToIncident)}});
G.residentAI={get active(){return npcs},suspendForPrison(id){const n=npcs.find(n=>n.rid===id);if(!n)return false;dropResidentMesh(n);return true},adoptDriver(g,r){if(!g?.parent||!r||G.population.forMesh(g)?.id!==r.id)return null;const existing=npcs.find(n=>n.rid===r.id);if(existing)return existing.g===g?existing:null;const m=G.population.memory(r.id),p=g.position,n={id:'resident-'+r.id,rid:r.id,record:r,name:r.name,job:r.job,g,persona:'resident',speed:2.3+(r.id%7)*.12,tx:p.x,tz:p.z,axis:r.id%2,wait:0,met:(m.encounters||0)>0,dialogueHistory:{},replanPending:true,visit:m.visitCount||0,hasUm:false,vehicle:null};m.location={x:p.x,z:p.z};npcs.push(n);if(!G.people.some(a=>a.g===g))G.people.push(n);return n},reactToIncident,beginShopping,finishShopping,completeVenue,cancelVenue,courtProgress,homeProgress(id,taskId,phase,outcome){const n=npcs.find(a=>a.rid===id),m=G.population.memory(id),task=taskFor(m,id);if(!n||!task||task.id!==taskId||terminal(task))return false;return ['completed','failed','cancelled'].includes(phase)?settle(n,task,phase,outcome):advanceTask(m,id,taskId,phase,G.s.clock)},getTask:id=>taskFor(G.population.memory(id),id),ensureExact(id){
 if(!Number.isInteger(id)||POP[id]?.role!=='civilian'||G.population.memory(id).deceased)return null;
 const existing=(G.people||[]).find(n=>n.rid===id&&n.g?.parent);
 if(existing)return existing;
 // No substitute for an identity already represented by a different live object.
 if(G.population.active.has(id))return null;
 return activateResident(POP[id])
}};

// Distant residents retain the last observed position and deferred objectives.
// Without a reachable scene movement or native transaction, time cannot complete
// their task, grant wages, buy groceries, hear a case, or teleport them to a goal.
let populationHour=-1,populationSave=null,populationCursor=0;
G.hooks.push(dt=>{if(!G.playing)return;const h=Math.floor(hour(G.s.clock)),stamp=scheduleAt(G.s.clock);if(stamp!==populationHour||populationSave!==G.s){populationHour=stamp;populationSave=G.s;populationCursor=0;for(const r of POP)G.population.memory(r.id)}
 const end=Math.min(POP.length,populationCursor+(dt===undefined?POP.length:16));
 for(;populationCursor<end;populationCursor++){const r=POP[populationCursor];const m=G.population.memory(r.id),active=G.population.active.has(r.id);
  if(!active&&r.role==='civilian'&&r.job!=='judge'&&!m.deceased&&!(m.prison?.releaseAt>G.s.clock)){
   const proxy={rid:r.id,record:r,hazard:m.hazard};if(!outdoor(m.location)){const home=homeFor(r);m.location=point(home)}
   const t=taskDecision(proxy,h,weather(G.s.clock)==='rain',true);
   if(t&&!terminal(t)){advanceTask(m,r.id,t.id,'deferred',G.s.clock);m.activity=t.kind;m.engine=t.engine}
  }
  m.lastHour=h
 }
});
// Bounded, player-centered scene population. Persistent registry still owns
// all 400 records, even when far-away pedestrian meshes are unloaded.
const MAX_WALKERS=48;
let materializeClock=0,focusAreas=[],focusSave=null,focusAge=0,previousPlayer=null;
function activateResident(r){
 if(!r||G.population.active.has(r.id)||(G.population.memory(r.id).deceased||G.population.memory(r.id).prison?.releaseAt>G.s.clock))return null;
 const n=makeResident(r);if(!n)return null;
 const m=G.population.memory(r.id);npcs.push(n);G.people.push(n);G.homeLife?.restore(n,m);return n
}
function protectedResident(n){
 const m=G.population.memory(n.rid);
 return !!(n.dead||n.emergencyCase||m.deceased||m.emergencyCase||n.down||n.angry||n.calling||n.activity||n.squat||n.crew||n.vehicle||n.encounterId||n.pendingVenueExit||n.activityOverride&&n.activityOverride!=='residence'||m.courtAppointment||m.homeMeetup&&m.homeMeetup.until>G.s.clock||G.npcSelection?.selected===n||G.selection?.selected===n||(G.s.activeContact!=null&&G.s.activeContact===n.rid));
}
function dropResidentMesh(n){G.population.release(n.g);G.scene.remove(n.g);const i=npcs.indexOf(n);if(i>=0)npcs.splice(i,1);const k=G.people.indexOf(n);if(k>=0)G.people.splice(k,1)}
function releaseResident(n){
 if(n.activityOverride&&!G.homeLife?.releaseOffscreen(n))return false;
 const m=G.population.memory(n.rid);recordLocation(n);const task=taskFor(m,n.rid);if(task&&!terminal(task))advanceTask(m,n.rid,task.id,'deferred',G.s.clock);
 dropResidentMesh(n);return true
}
function refreshFocus(dt=1){
 if(!G.playing)return;
 for(const n of [...npcs])if(!n.g.parent&&mDeceased(n))dropResidentMesh(n);
 const p=(G.car?.g||G.ride?.g||G.hero).position;
 if(focusSave!==G.s){focusSave=G.s;focusAge=0;previousPlayer=null}
 focusAge+=dt;if(p.x>500||G.isWater?.(p.x,p.z))return;
 const pin=G.nav?.list?.[0]||G.s.way||G.rideApp?.trip?.goal||null;
 const trip=G.rideApp?.trip,route=trip?.goal&&pin&&gap(trip.goal,pin)<3?trip.pts:G.nav?.path||[];
 const rot=(G.car?.g||G.ride?.g||G.hero).rotation.y,heading=previousPlayer&&gap(previousPlayer,p)>.5&&gap(previousPlayer,p)<85?{x:p.x-previousPlayer.x,z:p.z-previousPlayer.z}:{x:Math.sin(rot),z:Math.cos(rot)};
 previousPlayer={x:p.x,z:p.z};focusAreas=populationFocus(p,{route,destination:pin,heading});
 // Unload distant, idle meshes with hysteresis. A live visit, mission,
 // conversation, arrest, ragdoll, or crew member must finish/retain identity.
 const far=npcs.filter(n=>!protectedResident(n)&&gap(n.g.position,p)>112&&(!initialIds.has(n.rid)||focusAge>5||gap(n.g.position,p)>200))
  .map(n=>({n,d:focusDistance(n.g.position,focusAreas),score:priority(n.g.position,focusAreas)}))
  .sort((a,b)=>b.score-a.score||b.d-a.d||b.n.rid-a.n.rid);
 const localCount=npcs.filter(n=>n.g.visible&&gap(n.g.position,p)<125).length;let removed=0;for(const row of far){if(removed>=6)break;const cold=row.score===Infinity&&row.d>135,oversubscribed=npcs.length>MAX_WALKERS,needsLocal=npcs.length>=MAX_WALKERS&&localCount<24&&row.score>110;if(!(cold||oversubscribed||needsLocal))continue;if(releaseResident(row.n))removed++}
 const budget=Math.min(5,MAX_WALKERS-npcs.length);if(budget<=0)return;
 const candidates=POP.filter(r=>r.role==='civilian'&&r.job!=='judge'&&!G.population.active.has(r.id)&&!G.population.memory(r.id).deceased).map(r=>{
  const m=G.population.memory(r.id),saved=m.homeVisit?.position||m.location,location=validPoint(saved)?saved:r.address;return {id:r.id,r,location}
 });
 const active=npcs.filter(n=>n.g.parent&&n.g.visible!==false&&!n.down).map(n=>n.g.position);
 for(const id of chooseMaterialization(candidates,active,focusAreas,budget))activateResident(POP[id]);
}
G.hooks.push(dt=>{if(!G.playing||(materializeClock-=dt)>0)return;const elapsed=Math.min(2,1.1-materializeClock);materializeClock=1.1;refreshFocus(elapsed)});
G.populationDirector={refresh:refreshFocus,get focus(){return focusAreas.map(o=>({...o}))},stats(){const p=(G.car?.g||G.ride?.g||G.hero).position;return{cap:MAX_WALKERS,walkers:npcs.length,near:npcs.filter(n=>n.g.visible&&gap(n.g.position,p)<125).length,ahead:npcs.filter(n=>focusAreas.slice(1).some(a=>gap(n.g.position,a)<a.radius)).length,identities:G.population.records.length,areas:focusAreas.map(a=>({...a}))}}};

G.venueLife=installVenueLife(G,move,walk);G.hooks.push((dt,t)=>G.venueLife.tick(dt,t));
