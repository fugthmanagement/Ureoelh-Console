// Maverick City residential schedule adapter. Street travel stays in resident AI;
// indoor traversal uses the very same seeded floor paths/doors as the player.
import {G,walk,say,panel,save} from './city3d.js?v=324';
import {POP} from './city-population.js?v=324';
import {assignHomes,residenceTarget,makeMeetup,validMeetup,availableForMeetup,friendCandidates,meetupDestination,hash,buyLighter,giftLighter,lighterCount,canAskLight,requestLight,hasLightRequest} from './city-home-life-core.js?v=324';
const visits=new Map(),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),hour=c=>(16+c/40)%24,day=c=>Math.floor((c+640)/960),clock=()=>G.s.clock||0;
const mem=n=>G.population.memory(typeof n==='number'?n:n.rid),remember=(n,key,delta=0)=>{const m=mem(n);if(!Array.isArray(m.events))m.events=[];return G.population.remember(n.rid,key,delta)},point=p=>({x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100,y:Math.round((p.y||0)*100)/100});
const actor=n=>n&&Number.isInteger(n.rid)&&n.record?.role==='civilian'&&!n.cop&&!n.officer&&!n.crew&&!n.generic&&!n.wrapped;
const safe=n=>actor(n)&&n.g?.parent&&!n.down&&!n.angry&&!n.calling&&!n.squat&&!n.vehicle&&!mem(n).courtAppointment&&!(n.hazard?.until>clock())&&!(mem(n).hazard?.until>clock());
const outside=p=>!G.blocked(p.x,p.z,.39,0)&&!G.isWater?.(p.x,p.z);
let homes=null,builtFor=null,builtSave=null,lastSave=null,diagnostic=0,requestTimer=0;const layoutMemo=new Map();
const building=id=>G.buildings?.find(b=>b.id===id);
function directory(){
 if(homes&&builtFor===G.habitatFloors&&builtSave===G.s)return homes;
 if(!G.habitatFloors?.unitsFor)return null;
 builtFor=G.habitatFloors;builtSave=G.s;
 const named=new Set(Object.values(G.places||{}).flatMap(p=>p.shellParts||[]));
 const lots=G.buildings.filter(b=>!b.parts?.some(o=>named.has(o))&&b.kind==='apartment'&&!b.specialId&&outside(b.door));
 homes=assignHomes(POP,lots,b=>G.habitatFloors.unitsFor(b.id),G.homeRentals?.reservedIds?.()||[]);return homes
}
function homeTarget(n){
 const r=n.record||POP[n.rid],home=directory()?.get(r?.household);
 if(!home)return null;const m=mem(n);m.homeUnit={...home};return {...home}
}
function currentMeet(n){return validMeetup(mem(n).homeMeetup,clock())}
function publicPoint(n){
 const q=G.landmarks?.filter(a=>dist(a,n.g.position)<100&&outside(a)).sort((a,b)=>dist(a,n.g.position)-dist(b,n.g.position));
 if(q?.length)return{x:q[0].x,z:q[0].z};
 const p=n.g.position;for(let r=6;r<=16;r+=2)for(let d=0;d<8;d++){const a={x:p.x+r*Math.cos(d*Math.PI/4),z:p.z+r*Math.sin(d*Math.PI/4)};if(outside(a))return a}
 return null
}
function schedule(n,location='home',fallback=null){
 if(!safe(n)||!availableForMeetup(n.record,hour(clock()))||currentMeet(n))return null;
 const active=new Map((G.residentAI?.active||[]).map(x=>[x.rid,x]));
 const excluded=r=>{
  const peer=active.get(r.id),visit=visits.get(peer);
  if(!safe(peer)||currentMeet(peer)||dist(peer.g.position,n.g.position)>350)return true;
  if(peer.activityOverride){const assigned=homeTarget(peer);return peer.activityOverride!=='residence'||!visit||visit.target.unitId!==assigned?.unitId||['upper-exit','lift-down','from-lift','ground-exit','walk-out'].includes(visit.phase)}
  return false
 };
 const records=[...active.values()].map(x=>x.record).filter(Boolean),peers=friendCandidates(n.record,records,mem(n),hour(clock()),excluded);
 // When district peers are unavailable, a free nearby acquaintance is a
 // legitimate new social connection instead of fabricating an absent host.
 if(!peers.length)peers.push(...records.filter(r=>r.id!==n.rid&&r.household!==n.record.household&&availableForMeetup(r,hour(clock()))&&(mem(n).relations?.[r.id]?.affinity||0)>=0&&!excluded(r)).sort((a,b)=>dist(active.get(a.id).g.position,n.g.position)-dist(active.get(b.id).g.position,n.g.position)||a.id-b.id));
 for(const r of peers){
  const host=active.get(r.id),home=location==='home'?homeTarget(host):null,target=location==='home'?home:fallback&&outside(fallback)?fallback:publicPoint(n);
  if(!target)continue;
  const meet=makeMeetup(host.rid,n.rid,location,target,clock());if(!meet)continue;
  for(const p of [host,n]){mem(p).homeMeetup={...meet};mem(p).lastMeetupDay=day(clock());p.replanPending=true;p.wait=0}
  G.events?.emit('resident-meetup-planned',{meetupId:meet.id,hostId:host.rid,visitorId:n.rid,location,target:meet.target});return meet
 }
 return null
}
function pendingMeetup(n){if(!actor(n))return null;const m=currentMeet(n);return m?{key:'meetup:'+m.id,target:meetupDestination(m)}:null}
function socialTarget(n,fallback){
 if(!n.g||!safe(n))return fallback;
 const m=mem(n);
 if(currentMeet(n))return meetupDestination(currentMeet(n));
 // Only a few discretionary free-time plans choose a meetup on each day.
 // Other social schedules keep existing public destinations.
 if(m.lastMeetupDay!==day(clock())&&hash(n.rid+':'+day(clock()))%4===0){
  const location=hash(n.rid+':'+day(clock())+':place')%3!==0?'home':'public',meet=schedule(n,location,fallback);
  if(meet)return meetupDestination(meet)
 }
 return fallback
}
function unitFor(target){
 const key=target.buildingId+'|'+target.floor;let plan=layoutMemo.get(key);
 if(!plan){plan=G.habitatFloors?.layoutFor?.(target.buildingId,target.floor);if(plan){layoutMemo.set(key,plan);if(layoutMemo.size>96)layoutMemo.delete(layoutMemo.keys().next().value)}}
 const u=plan?.units?.find(u=>u.id===target.unitId);
 return u&&u.entry&&u.destination?{plan,u}:null
}
const owns=(v)=>v&&['entry','to-lift','from-lift','ground-exit','walk-out'].includes(v.phase);
function snapshot(n,v){if(!v.target?.buildingId)return;mem(n).homeVisit={v:1,taskId:v.taskId,target:{...v.target},phase:v.phase,position:point(n.g.position),arrivedAt:v.arrivedAt||0,remaining:Math.max(0,Math.min(30,v.remaining||0))}}
function setPhase(n,v,phase){v.phase=phase;v.path=null;v.pathIndex=0;v.stuck=0;v.elapsed=0;snapshot(n,v)}
function floorVisible(v){
 if(!v.target?.buildingId)return true;
 if(v.phase==='lift-up'||v.phase==='lift-down')return false;
 const floor=G.habitatFloors?.active;
 if(['upper','room','upper-exit'].includes(v.phase))return floor?.buildingId===v.target.buildingId&&floor.floor===v.target.floor;
 return !floor||floor.floor===0
}
function visibility(n,v){
 const should=floorVisible(v);
 if(!should&&n.g.visible){n.g.visible=false;n.homeLifeHidden=true}
 else if(should&&n.homeLifeHidden){n.g.visible=true;delete n.homeLifeHidden}
}
function clearVisibility(n){if(n.homeLifeHidden){n.g.visible=true;delete n.homeLifeHidden}}
const taskProgress=(n,v,phase,outcome)=>G.residentAI?.homeProgress(n.rid,v.taskId,phase,outcome);
function roomFor(v){
 const b=building(v.target.buildingId);if(!b)return null;const m=G.buildingInteriors?.stream?.(b);if(!m)return null;
 const e=G.habitatFloors?.registered?.get(b.id);if(!e)return null;
 return{b,m,e,front:b.z+b.d/2}
}
function heldCount(){return [...visits.values()].filter(v=>!['room','public'].includes(v.phase)).length}
function holds(id){return [...visits.values()].some(v=>owns(v)&&v.target.buildingId===id)}
function nearDoor(x,z,floor){return [...visits.entries()].some(([n,v])=>v.target.floor===floor&&['upper','upper-exit'].includes(v.phase)&&dist(n.g.position,{x,z})<1.35)}
function openFront(n,v,room){if(!room.m.open)G.habitat?.doorMotion(n.g,room.b,room.m,1.8)}
// No move() here: its recovery mode searches a twelve-metre radius and can
// jump a blocked actor through an interior partition. Follow sampled segments.
function stepTo(n,q,dt,t,collision=true){
 const p=n.g.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<.14){walk(n.g,false,t);return true}
 const k=Math.min(d,Math.max(.025,2.2*dt))/d,x=p.x+dx*k,z=p.z+dz*k,r=.37;
 if(collision&&(G.blocked(x,z,r,p.y)||G.isWater?.(x,z))){walk(n.g,false,t);return false}
 p.x=x;p.z=z;n.g.rotation.y=Math.atan2(dx,dz);walk(n.g,true,t);
 return false
}
function follow(n,v,destination,dt,t,upper){
 if(!v.path){
  v.path=upper?G.habitatFloors?.routeFor(v.target.buildingId,v.target.floor,n.g.position,destination):G.habitatFloors?.routeForGround(v.target.buildingId,n.g.position,destination);
  v.pathIndex=0;if(!Array.isArray(v.path)||!v.path.length){v.path=null;v.stuck+=dt;return false}
 }
 const before=point(n.g.position),q=v.path[v.pathIndex];
 if(q&&stepTo(n,q,dt,t,!upper||floorVisible(v))){v.pathIndex++;if(v.pathIndex===v.path.length){if(dist(n.g.position,destination)<.48)return true;v.path=null;v.stuck+=dt;return false}}
 if(dist(before,n.g.position)<.015)v.stuck+=dt;else v.stuck=0;
 return false
}
function finish(n,v,outcome='interrupted'){
 if(v.phase!=='room'&&mem(n).actorTask?.id===v.taskId&&!['completed','failed','cancelled'].includes(mem(n).actorTask.phase))taskProgress(n,v,'failed',outcome);
 delete mem(n).homeVisit;visits.delete(n);clearVisibility(n);if(n.activityOverride==='residence'||n.activityOverride==='meetup')n.activityOverride=null;
 n.replanPending=true;n.wait=1;n.tx=n.g.position.x;n.tz=n.g.position.z;
}
function startResidence(n,v){
 const target=residenceTarget(v.target),unit=target&&unitFor(target),b=target&&building(target.buildingId);
 if(!target||!unit||!b)return false;
 if(heldCount()>=5){n.wait=1;return true}
 const room=roomFor(v);if(!room){n.wait=1;return true}
 if(!taskProgress(n,v,'performing'))return false;
 visits.set(n,v);n.activityOverride='residence';v.phase='entry';v.stuck=0;v.elapsed=0;openFront(n,v,room);snapshot(n,v);return true
}
function arrival(n,task){
 if(!task?.target||!safe(n)||n.activityOverride||visits.has(n))return false;
 const target=task.target,meet=currentMeet(n),v={taskId:task.id,target:{...target},arrivedAt:0,stuck:0,elapsed:0};
 if(target.meetupId&&(!meet||target.meetupId!==meet.id)){taskProgress(n,v,'failed','expired');n.replanPending=true;return true}
 if(target.buildingId&&target.unitId)return startResidence(n,v);
 if(meet&&target.meetupId===meet.id&&meet.location==='public'){
  if(!taskProgress(n,v,'performing'))return false;
  v.phase='public';v.arrivedAt=clock();visits.set(n,v);n.activityOverride='meetup';return true
 }
 return false
}
function sameMeet(a,b){return a&&b&&a.id===b.id&&a.host===b.host&&a.visitor===b.visitor&&a.location===b.location}
function meetScene(n,v){
 const m=currentMeet(n);if(!m)return false;
 const peerId=m.host===n.rid?m.visitor:m.host,peer=(G.residentAI?.active||[]).find(p=>p.rid===peerId),pv=peer&&visits.get(peer);
 if(mem(n).lastCompletedMeetup===m.id){
  if(peer&&pv&&floorVisible(v)&&clock()<(v.socialUntil||0)){n.g.rotation.y=Math.atan2(peer.g.position.x-n.g.position.x,peer.g.position.z-n.g.position.z);if(n.g.arms?.[1])n.g.arms[1].rotation.x=-.45-.2*Math.sin(clock()*4+n.rid)}
  return true
 }
 if(!safe(peer)||!pv||!sameMeet(m,currentMeet(peer))||!['room','public'].includes(pv.phase)||!['room','public'].includes(v.phase)||dist(n.g.position,peer.g.position)>6.0||m.location==='home'&&(v.target.unitId!==m.target.unitId||pv.target.unitId!==m.target.unitId))return false;
 // Real concurrent arrivals are required; a clock alone never completes a meetup.
 for(const [a,s] of [[n,v],[peer,pv]]){
  mem(a).lastCompletedMeetup=m.id;mem(a).lastMeetup={id:m.id,other:a===n?peer.rid:n.rid,location:m.location,buildingId:m.target.buildingId||null,unitId:m.target.unitId||null,at:clock()};
  if(s.target.meetupId===m.id)taskProgress(a,s,'completed','visited');
  s.socialUntil=clock()+8;remember(a,'meetup-'+m.location,0);snapshot(a,s)
 }
 G.population.interact(n.rid,peer.rid,'conversation');G.events?.emit('resident-meetup',{meetupId:m.id,actorId:m.host,visitorId:m.visitor,location:m.location,buildingId:m.target.buildingId||null,unitId:m.target.unitId||null});
 if(dist(n.g.position,G.hero.position)<8&&floorVisible(v))say(peer.name.split(' ')[0]+': Good to see you. Come in.',3);
 return true
}
function depart(n,v){
 if(v.phase==='public'){finish(n,v);return}
 if(heldCount()>=5)return;
 setPhase(n,v,'upper-exit')
}
function unitDestination(n,v,unit){
 // Cohabitants share the apartment but seek separate walkable standing spots.
 const base=unit.u.destination,active=G.habitatFloors?.active,normal=unit.u.door?.normal||{x:0,z:1},tangent={x:-normal.z,z:normal.x},b=building(v.target.buildingId);
 const peers=[...visits].filter(([other,o])=>other!==n&&o.target.unitId===v.target.unitId&&['upper','room'].includes(o.phase));
 if(!peers.length)return base;
 const occupied=peers.map(([other,o])=>o.destination||other.g.position),reserved=peers.some(([other])=>other.rid<n.rid);
 if(!reserved&&!occupied.some(p=>dist(p,base)<.44))return base;
 for(const [side,depth] of [[1,.25],[-1,.25],[1,.75],[-1,.75],[0,.75]]){
  const offset={x:base.x+tangent.x*.65*side-normal.x*depth,z:base.z+tangent.z*.65*side-normal.z*depth,y:base.y};
  const [x0,z0,x1,z1]=unit.u.bounds;if(offset.x-b.x<x0+.38||offset.x-b.x>x1-.38||offset.z-b.z<z0+.38||offset.z-b.z>z1-.38||occupied.some(p=>dist(p,offset)<.44))continue;
  const path=G.habitatFloors.routeFor(v.target.buildingId,v.target.floor,unit.u.entry,offset);
  if((active?.buildingId!==v.target.buildingId||active.floor!==v.target.floor||!G.blocked(offset.x,offset.z,.37,offset.y))&&path?.length&&dist(path.at(-1),offset)<.35)return offset
 }
 return base
}
function update(n,v,dt,t){
 if(!n.g?.parent){visits.delete(n);return}
 if(n.down||n.angry){walk(n.g,false,t);visibility(n,v);return}
 const p=n.g.position;v.elapsed=(v.elapsed||0)+dt;
 if(v.phase==='public'){
  walk(n.g,false,t);if(meetScene(n,v)){if(clock()>=v.socialUntil){delete mem(n).homeMeetup;finish(n,v)}}else if(!currentMeet(n)){finish(n,v)}return
 }
 const unit=unitFor(v.target);if(!unit){finish(n,v);return}
 const b=building(v.target.buildingId),floorY=unit.u.destination.y??v.target.floor*3.25,upperLift=G.habitatFloors.registered.get(v.target.buildingId)?.point||(b&&unit.plan.elevator?{x:b.x+unit.plan.elevator.x,z:b.z+unit.plan.elevator.z}:null);
 if(!upperLift&&['upper-exit','lift-down','lift-up'].includes(v.phase)){return}
 visibility(n,v);
 if(v.phase==='room'){
  p.y=floorY;walk(n.g,false,t);const meet=currentMeet(n);
  if(!meet&&!mem(n).courtAppointment&&!(n.hazard?.until>clock())&&floorVisible(v)&&G.cityFixtures?.residentUse(n,v.target,dt,t)){snapshot(n,v);return}
  if(meet&&(meet.location!=='home'||meet.target.unitId!==v.target.unitId)){depart(n,v);return}
  const met=meetScene(n,v);
  const urgent=mem(n).courtAppointment||n.hazard?.until>clock()||mem(n).hazard?.until>clock();
  const daytime=hour(clock())>=6&&hour(clock())<23;
  if(met&&clock()<v.socialUntil)return;
  if(met){delete mem(n).homeMeetup;if(meet&&meet.visitor===n.rid)depart(n,v);return}
  if(meet&&clock()<meet.until&&!urgent)return;
  if(urgent||v.target.meetupId&&!meet||daytime&&clock()-v.arrivedAt>5)depart(n,v);return
 }
 if(v.phase==='entry'||v.phase==='to-lift'||v.phase==='from-lift'||v.phase==='ground-exit'||v.phase==='walk-out'){
  const r=roomFor(v);if(!r){return}
  const lift=r.e.point;
  if(v.phase==='entry'){
   openFront(n,v,r);
   const aligned=Math.abs(p.x-r.b.x)<.22||p.z<r.front+.45,goal={x:r.b.x,z:aligned?r.front-1.05:r.front+1.05};if(stepTo(n,goal,dt,t)&&aligned){setPhase(n,v,'to-lift')}
   else if(v.elapsed>8){if(p.z>=r.front+.30){finish(n,v);return}setPhase(n,v,'ground-exit')}
  }else if(v.phase==='to-lift'){
   if(follow(n,v,lift,dt,t,false)){setPhase(n,v,'lift-up');v.remaining=Math.max(.9,v.target.floor*.65);snapshot(n,v)}
   else if(v.stuck>5){setPhase(n,v,'ground-exit')}
  }else if(v.phase==='from-lift'){
   const goal={x:r.b.x,z:r.front-1.05};if(follow(n,v,goal,dt,t,false)){openFront(n,v,r);setPhase(n,v,'ground-exit')}else if(v.stuck>5){v.path=null;v.stuck=0}
  }else if(v.phase==='ground-exit'){
   // First navigate to the inside threshold, then step through the open door.
   const goal={x:r.b.x,z:r.front-1.05};if(follow(n,v,goal,dt,t,false)||dist(p,goal)<.25){openFront(n,v,r);setPhase(n,v,'walk-out')}else if(v.stuck>5){v.path=null;v.stuck=0}
  }else if(v.phase==='walk-out'){
   openFront(n,v,r);if(stepTo(n,{x:r.b.x,z:r.front+1.35},dt,t)){n.lastHabitatVisit=clock();finish(n,v)}
  }
 }else if(v.phase==='lift-up'||v.phase==='lift-down'){
  v.remaining-=dt;if(v.remaining<=0){
   if(v.phase==='lift-up'){
    const lift=upperLift;p.set(lift.x,floorY,lift.z);setPhase(n,v,'upper')
   }else{
    const r=roomFor(v);if(!r){v.remaining=.5;return}
    p.set(r.e.point.x,0,r.e.point.z);setPhase(n,v,'from-lift')
   }
  }
 }else if(v.phase==='upper'){
  p.y=floorY;
  if(dist(p,unit.u.entry)<1.65&&floorVisible(v))G.habitatFloors.openUnitFor(n.g,v.target.unitId);
  v.destination??=unitDestination(n,v,unit);
  if(follow(n,v,v.destination,dt,t,true)&&p.x-b.x>unit.u.bounds[0]&&p.x-b.x<unit.u.bounds[2]&&p.z-b.z>unit.u.bounds[1]&&p.z-b.z<unit.u.bounds[3]){
   setPhase(n,v,'room');v.arrivedAt=clock();mem(n).lastResidence={buildingId:v.target.buildingId,unitId:v.target.unitId,unitNumber:v.target.unitNumber,floor:v.target.floor,at:v.arrivedAt};snapshot(n,v);
   if(!v.target.meetupId)taskProgress(n,v,'completed','arrived');
   G.events?.emit('habitat-visit',{buildingId:v.target.buildingId,actorId:n.rid,unit:v.target.unitNumber,floor:v.target.floor,unitId:v.target.unitId})
  }else if(v.stuck>5){v.path=null;v.stuck=0}
 }else if(v.phase==='upper-exit'){
  p.y=floorY;
  if(dist(p,unit.u.entry)<1.65&&floorVisible(v))G.habitatFloors.openUnitFor(n.g,v.target.unitId);
  const lift=upperLift;if(follow(n,v,lift,dt,t,true)){
   setPhase(n,v,'lift-down');v.remaining=Math.max(.9,v.target.floor*.65);snapshot(n,v)
  }else if(v.stuck>5){v.path=null;v.stuck=0}
 }
 snapshot(n,v)
}
const phases=new Set(['entry','to-lift','lift-up','upper','room','upper-exit','lift-down','from-lift','ground-exit','walk-out']);
function onSave(s){
 if(lastSave===s)return;lastSave=s;
 for(const [n] of visits){clearVisibility(n);if(['residence','meetup'].includes(n.activityOverride))n.activityOverride=null}
 visits.clear()
}
function restore(n,m){
 const saved=m.homeVisit,target=residenceTarget(saved?.target),b=target&&building(target.buildingId),p=saved?.position;
 if(saved?.v!==1||!b||!target||!p||![p.x,p.y,p.z].every(Number.isFinite)||dist(p,b)>Math.max(b.w,b.d)+6||!phases.has(saved.phase)||!unitFor(target)){delete m.homeVisit;return false}
 const v={phase:saved.phase,target:{...saved.target},taskId:saved.taskId,remaining:Math.max(.2,Math.min(30,saved.remaining||.2)),arrivedAt:Number(saved.arrivedAt)||clock(),path:null,stuck:0,elapsed:0};
 if(owns(v)&&!roomFor(v)){delete m.homeVisit;return false}
 n.g.position.set(p.x,p.y,p.z);visits.set(n,v);n.activityOverride='residence';visibility(n,v);return true
}
function releaseOffscreen(n){const v=visits.get(n);if(v?.phase!=='room'||floorVisible(v))return false;snapshot(n,v);visits.delete(n);clearVisibility(n);n.activityOverride=null;return true}
function talkChoices(n){
 if(!safe(n))return [];
 const m=currentMeet(n),home=homeTarget(n);
 const choices=[['Where are you headed?',()=>{const result=m?(m.location==='home'?'Meeting a friend at their apartment.':'Meeting a friend outside.'):home?'Home is apartment '+home.unitNumber+', floor '+(home.floor+1)+'.':'I live around here.';say(n.name+': '+result,4)}]];
 if(!m&&availableForMeetup(n.record,hour(clock())))choices.push(['Suggest a meetup',()=>panel('Meetup location','Choose where this resident and an available friend should meet.',[['Friend’s apartment',()=>{const m=schedule(n,'home');say(m?'They’re heading over to a friend’s place.':'No available friend right now.')}],['Public hangout',()=>{const m=schedule(n,'public');say(m?'They’re heading to a public meetup spot.':'No available friend right now.')}]] )]);
 return choices
}
G.homeLife={homeTarget,socialTarget,pendingMeetup,arrival,onSave,restore,releaseOffscreen,holds,nearDoor,talkChoices,schedule,get active(){return visits},directory};
 // The older street ragdoll/recovery controller assumes Y=0. Preserve the
 // apartment slab for a floor-bound occupant after those late hooks run.
 function settleFloorBodies(dt){
  for(const [n,v] of visits){if(!['upper','room','upper-exit'].includes(v.phase))continue;const floorY=v.target.floor*3.25;
   if(n.down&&n.homeLifeHidden&&!n.dead&&n.hp>0&&!n.emergencyCase){n.down=Math.max(0,n.down-dt);if(!n.down){n.g.rotation.x=n.g.rotation.z=0}}
   if(n.g.position.y<floorY-.2||n.g.position.y>floorY+2.2)n.g.position.y=floorY+(n.down?.28:0);
   visibility(n,v)
  }
 }
 if(document.readyState==='loading'||document.readyState==='interactive')window.addEventListener('load',()=>G.hooks.push(settleFloorBodies),{once:true});else G.hooks.push(settleFloorBodies);
function nearbyPerson(n,d=3.5){return safe(n)&&n.g.visible&&n.g.position.distanceTo(G.hero.position)<d&&!G.car&&!G.ride}
function buy(businessId){const r=buyLighter(G.s);if(!r.ok)return say(r.reason==='cash'?'You need $3.':'Your pockets are full.');if(businessId)G.events?.emit('business-sale',{businessId,sector:'retail',amount:3});say('Lighter purchased · check your pockets');save()}
function give(n){if(!nearbyPerson(n))return say('Move closer to '+n.name+'.');const result=giftLighter(G.s,mem(n),clock());if(!result.ok)return say(result.reason==='empty'?'Get a lighter from Fuel & Go first.':'They don’t need one right now.');remember(n,'lighter-gift',4);G.events?.emit('resident-light-gift',{actorId:n.rid});say(n.name+': Thanks, I appreciate it.',3);save()}
function lightChoices(n){if(!safe(n)||!hasLightRequest(mem(n),clock()))return [];return [['Give lighter'+(lighterCount(G.s)?'':' (none in pockets)'),()=>give(n)],['Not right now',()=>say(n.name+': No worries.')]]}
G.lighter={buy,give,request:n=>nearbyPerson(n)&&requestLight(mem(n),clock()),choices:lightChoices,line:n=>safe(n)&&hasLightRequest(mem(n),clock())?'Hey, do you have a light?':null,count:()=>lighterCount(G.s)};
G.hooks.push((dt,t)=>{
 if(!G.playing)return;onSave(G.s);
 for(const [n,v] of [...visits])update(n,v,dt,t);
 if((requestTimer-=dt)<=0){requestTimer=13;
  const near=(G.residentAI?.active||[]).filter(n=>nearbyPerson(n,3.3)&&!n.activityOverride&&canAskLight(mem(n),clock())&&!hasLightRequest(mem(n),clock())&&hash(n.rid+':'+Math.floor(clock()/40))%4===0);
  if(near.length){const n=near[0];requestLight(mem(n),clock());say(n.name+': Hey, do you have a light?',4);save()}
 }
 if((diagnostic-=dt)<=0){diagnostic=3;globalThis.UreoelhDiagnostics?.publish('citybreakout','residential-life',{households:directory()?.size||0,inside:[...visits.values()].filter(v=>v.phase==='room').length,transit:heldCount(),meetups:[...new Set([...visits.keys()].map(n=>currentMeet(n)?.id).filter(Boolean))].length})}
 // Existing talk interaction intentionally skips activityOverride. Residential
 // occupants remain approachable on the player's actual active floor.
 if(G.car||G.ride||G.doorBusy||G.habitatFloors?.riding||G.action?.label)return;
 const nearby=[...visits].filter(([n,v])=>['room','public'].includes(v.phase)&&nearbyPerson(n,2.2)).sort((a,b)=>G.hero.position.distanceTo(a[0].g.position)-G.hero.position.distanceTo(b[0].g.position));
 if(nearby.length){const n=nearby[0][0];G.action={label:'Talk to '+n.name.split(' ')[0],run:()=>G.talk(n)}}
});
