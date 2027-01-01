// Cardinal law queue: observation -> report -> finite available patrol -> travel -> arrival -> outcome.
// Persistent plain records; the live meshes are resolved by stable roster/vehicle IDs, never saved.
import {G,say,save} from './city3d.js?v=323';
import {cops} from './city-cars.js?v=323';
import './city-police-evidence.js?v=323';
import {caseStore,caseSync,reviewCases,attachPublicRumor} from './city-law-cases.js?v=323';
const E=globalThis.CityPoliceEvidence;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),at=()=>(G.car?.g||G.ride?.g||G.hero).position;
const active=n=>!!n?.g?.parent&&n.g.visible!==false&&!n.down&&!(n.out&&n.footAgent?.down>0);
const rural=p=>['verdant','ashen'].includes(G.countyTerrain?.countyAt?.(p.x,p.z)?.id);
const relativeHeight=p=>(p.y||0)-(rural(p)?G.landHeight?.(p.x,p.z)||0:0);
const visible=(a,b,r=30)=>rural(a)||rural(b)?dist(a,b)<r&&Math.abs(relativeHeight(a)-relativeHeight(b))<1.45&&G.los(a,b):typeof G.blocked==='function'?E.lineOfSight(a,b,G.blocked,r):dist(a,b)<r&&Math.abs((a.y||0)-(b.y||0))<1.45&&G.los(a,b);
const applyConfirmed=G.crime, assigned=new Set(),calls=[],vehicles=new Map(),custodyHolds=new Map();
const jurisdiction=p=>G.police?.jurisdictionAt?.(p)||{department:'central',precinct:'Central',name:'Maverick City Police'};
const unitPoint=u=>u.out&&u.driver?.parent?u.driver.position:u.g.position;
const unitDepartment=u=>u.department||jurisdiction(u.home||u.g.position).department;
const finished=m=>['resolved','expired','cancelled'].includes(m.state);
let now=0,bound=false,loaded=null,lastCharge='',identified=false;
const store=()=>{const c=G.s.card||={};return c.dispatch??={seq:0,missions:[]}};
const all=()=>store().missions;
const ledger=()=>caseStore(store());
function syncCase(m){return caseSync(ledger(),m,G.s.clock)}
function reviewLedger(){for(const c of reviewCases(ledger(),G.s.clock)){publishService({service:'case',missionId:c.id,department:c.department,precinct:c.precinct,state:c.state,line:c.agency+': case '+c.id+' archived after scheduled review.',position:c.position});G.events?.emit?.('law-case-review',{id:c.id,state:c.state});save()}}
const radioHistory=()=>{const s=store();return s.radio??=[]};
function observation(m){
 if(m.actorId==='player'){
  const vehicle=G.car||G.ride,look={...(G.wardrobe?.description||{})};if(G.s.bag&&G.s.bag!=='none')look.bag=G.s.bag;
  return E.description({subject:'Suspect',look,vehicle:vehicle?.kind?.name||'',passenger:!!G.ride&&!G.car});
 }
 const n=G.population?.records?.find(r=>String(r.id)===String(m.actorId));
 return E.description({subject:n?.name||'Resident',look:{},vehicle:'',passenger:false});
}
const aliveWitness=n=>!!n&&active(n)&&!n.cop&&!n.inVehicle&&!n.vehicle&&!n.angry&&!n.down;
function evidenceFor(m,{source='witness',witnessId=null,unitId=null,observer=null,known=false,confidence=.5,willingness=.5,position=m.position,eventId=null,desc}={}){
 const record=E.observed({source,witnessId,unitId,position,witnessPosition:observer,known,confidence,willingness,at:now,eventId,desc:known?(desc||observation(m)):null});if(record)E.append(m,record);return record;
}
function capturePlayerReport(position,witnessId,source='driver-witness'){
 const p=E.point(position||at());if(!p)return null;
 const witness=(G.people||[]).find(n=>String(n.rid)===String(witnessId)&&active(n)),witnessPosition=witness?.g.position||p;
 // These are explicit callbacks from the actual in-game driver/vehicle event,
 // not asynchronous access to the suspect's future appearance.
 return E.observed({source,witnessId,position:p,witnessPosition,known:true,confidence:.86,willingness:.82,desc:observation({actorId:'player'}),at:now,eventId:'vehicle-witness:'+String(witnessId)+':'+Math.floor(now)});
}
function reportDescription(m){const found=(m.evidence||[]).filter(e=>e.known&&e.description).sort((a,b)=>E.confidence(b,now)-E.confidence(a,now))[0];return found?.description||null;}
function radioMessage(m,state,reason=''){
 // An unreported incident is not police knowledge. Only evidence-backed calls,
 // actual assignments/arrivals and observed description changes are broadcast.
 if(state==='incident'||(state==='cancelled'&&!m.reporter))return;
 const district=m.currentPrecinct||m.precinct||'City',unit=(state.startsWith('interview')?(m.interview?.unitId||m.interview?.lastUnitId):null)||m.unitId||m.lastUnitId||'Dispatch',observed=m.identified&&m.description;
 const details=observed?[observed.subject,observed.appearance,observed.vehicle?(observed.passenger?'Passenger in ':'In ')+observed.vehicle:''].filter(Boolean).join(' · '):'Subject not identified';
 const detailsLine=details?'. '+details:'';
 let line;
 switch(state){
 case 'reported':line=`${district} dispatch: ${m.charge}${detailsLine}. Assess the reported location.`;break;
 case 'assigned':line=`${district} dispatch to ${unit}: ${G.police?.agencyFor?.(m)||'Patrol'} respond to call ${m.id}.`;break;
 case 'handoff':{const h=m.handoffs?.at(-1);line=`${h?.fromPrecinct||h?.from||'Dispatch'} hands call ${m.id} to ${h?.toPrecinct||h?.to||district}. ${h?.continued?'Existing unit maintains contact.':'Local unit requested.'}`;break;}
 case 'travel':line=`${unit}, responding to call ${m.id} in ${district}.`;break;
 case 'arrived':line=`${unit}, on scene in ${district}. Checking the reported incident.`;break;
 case 'search':line=`${district} dispatch to ${unit}: searching the reported scene. No confirmed subject contact.`;break;
 case 'interview-assigned':line=`${district} dispatch to ${m.interview?.unitId||'patrol'}: check a recorded witness at call ${m.id}.`;break;
 case 'interview':line=`${district} dispatch: witness follow-up for call ${m.id}: ${String(reason||'completed').replaceAll('-',' ')}.`;break;
 case 'description':line=`${district} dispatch: updated subject description for call ${m.id}${detailsLine}.`;break;
 case 'resolved':case 'expired':case 'cancelled':line=`${district} dispatch: call ${m.id} ${state}. ${String(reason||'').replaceAll('-',' ')}.`;break;
 default:return;
 }
 if(reason==='queue-restored')return;
 const radioAt=state.startsWith('interview')?(m.interview?.position||m.position):m.position;const s=store(),list=radioHistory(),record={seq:s.radioSeq=(Number(s.radioSeq)||0)+1,missionId:m.id,at:now,department:m.department,precinct:district,state,unit,line,position:{x:radioAt.x,z:radioAt.z}};
 list.push(record);if(list.length>80)list.splice(0,list.length-80);G.events?.emit?.('dispatch-radio',record);
}
function recordSighting(m,u,p,desc){const id=unitKey(u),prior=m.lastSighting;m.lastSighting={unitId:id,at:now,position:E.point(p)};m.trackMode=desc.vehicle?'vehicle':'foot';m.search=null;updateLocation(m,p);if(m.actorId==='player'){
  if(!prior||now-(m.descriptionCheck??-100)>=2){m.descriptionCheck=now;const changed=JSON.stringify(desc)!==JSON.stringify(m.description);m.description=desc;evidenceFor(m,{source:'patrol-sighting',unitId:id,observer:unitPoint(u),position:p,known:true,confidence:.95,willingness:1,desc});if(changed)radioMessage(m,'description')}
  if(G.wanted)G.zone={x:p.x,z:p.z,r:34+11*G.wanted}
 }}
function actorContact(m,u){if(!m||!u||!m.identified)return null;if(m.actorId!=='player')return null;
 const p=at();if(!visible(unitPoint(u),p,30))return null;const desc=observation(m);if(!E.canContact(m,desc,unitKey(u),now))return null;recordSighting(m,u,p,desc);return E.point(p);
}
function transition(m,state,reason){if(m.state===state)return;m.state=state;m.updatedAt=now;if(reason)m.outcome=reason;const h=m.history??=[];h.push({state,at:now,reason:reason||'',unitId:m.unitId||m.lastUnitId||null});h.splice(0,Math.max(0,h.length-12));G.events?.emit('law-mission',{missionId:m.id,kind:m.kind,actorId:m.actorId,unitId:m.unitId||m.lastUnitId||null,state,reason,department:m.department,precinct:m.precinct,position:m.position});radioMessage(m,state,reason);syncCase(m);if(typeof save==='function')save();}
function trim(){const a=all();while(a.length>80){let i=a.findIndex(finished);if(i<0)break;a.splice(i,1)}}
function units(){return [...cops.map((u,i)=>({u,id:'cruiser-'+i,kind:'cruiser'})).filter(({u})=>u.init&&active(u)&&!u.dead&&!u.sinking&&!u.sunk&&!u.carjack&&(!(u.playerTaken||G.car===u||G.ride===u)||u.out&&u.driver?.parent===G.scene&&!u.footAgent?.down)),...(G.police?.roster||[]).filter(o=>active(o)&&!o.dead&&o.state!=='reserve').map(u=>({u,id:'officer-'+u.rid,kind:'foot'}))]}
function unitOf(m){return units().find(x=>x.id===m.unitId)?.u}
function unitKey(u){const i=cops.findIndex(c=>c===u||c.footAgent===u||c.driver===u?.g);return i>=0?'cruiser-'+i:'officer-'+u?.rid}
function missionFor(u){const id=unitKey(u);return all().find(m=>!finished(m)&&(m.unitId===id||m.interview?.unitId===id));}
function isInterview(u,m=missionFor(u)){return !!m&&m.interview?.unitId===unitKey(u)}
function assignedUnit(id){return units().find(x=>x.id===id)?.u}
function witnessActor(id){return (G.people||[]).find(n=>String(n.rid)===String(id)&&aliveWitness(n))}
function interviewTarget(m,u){const interview=m.interview;if(!interview)return null;const n=witnessActor(interview.witnessId);if(n&&visible(unitPoint(u),n.g.position,10))interview.position=E.point(n.g.position);return interview.position;}

function policeNear(p){return units().filter(({u})=>visible(unitPoint(u),p,24)).sort((a,b)=>Number(!!missionFor(a.u))-Number(!!missionFor(b.u))||dist(unitPoint(a.u),p)-dist(unitPoint(b.u),p)||a.id.localeCompare(b.id))[0]}
function vehicleOf(m){const v=vehicles.get(m.id)||(G.cars||[]).find(c=>m.vehicleId!=null&&c.trafficId===m.vehicleId);return v?.g?.parent&&!v.dead?v:null}
function updateLocation(m,p){m.position=E.point(p);const j=jurisdiction(p);m.currentDepartment=j.department;m.currentPrecinct=j.precinct}
function target(m,viewer=unitOf(m)){
 if(viewer&&isInterview(viewer,m))return interviewTarget(m,viewer);
 const u=unitOf(m);if(!u)return m.position;
 if(m.kind==='traffic'){const v=vehicleOf(m);if(v&&v.g.visible!==false&&visible(unitPoint(u),v.g.position,25)){updateLocation(m,v.g.position);return E.point(v.g.position);}}
 if(m.kind==='npc'&&m.npcCustody?.destination&&m.state==='arrived')return m.npcCustody.destination;
 if(m.actorId!=='player'&&m.identified){const n=(G.people||[]).find(n=>String(n.rid)===String(m.actorId)&&active(n));if(n&&visible(unitPoint(u),n.g.position,24)){updateLocation(m,n.g.position);return E.point(n.g.position);}}
 if(m.actorId==='player'&&m.kind==='crime'){const contact=actorContact(m,u);if(contact){delete m.staging;return contact}if(m.state==='arrived'&&m.search?.point)return m.search.point;if(G.blocked?.(m.position.x,m.position.z,.55,m.position.y||0)||relativeHeight(m.position)>1.45){const origin=m.position;if(!m.staging||dist(m.staging.origin,origin)>2){const candidates=[];for(const r of [4,8,12,16])for(let i=0;i<8;i++){const a=i*Math.PI/4,q={x:origin.x+Math.cos(a)*r,y:0,z:origin.z+Math.sin(a)*r};q.y=G.landHeight?.(q.x,q.z)||0;if(!G.blocked?.(q.x,q.z,.55,q.y)&&!G.isWater?.(q.x,q.z))candidates.push(q)}candidates.sort((a,b)=>dist(a,origin)+dist(a,unitPoint(u))*.2-dist(b,origin)-dist(b,unitPoint(u))*.2);if(candidates.length)m.staging={origin:E.point(origin),point:candidates[0]}}if(m.staging)return m.staging.point;}}
 return m.position;
}
function hasContact(u,m=missionFor(u)){if(!m||m.unitId!==unitKey(u)||isInterview(u,m)||m.kind!=='crime'||m.actorId!=='player')return false;return !!actorContact(m,unitOf(m))}
function searchPoint(m,index=0){const anchor=m.search?.origin||m.position,phase=(m.id*1.83+index*1.61),r=5+Math.min(index,3)*3;for(let i=0;i<5;i++){const a=phase+i*1.27,p={x:anchor.x+Math.cos(a)*r,y:anchor.y||0,z:anchor.z+Math.sin(a)*r};if(rural(p)&&relativeHeight(anchor)<1.45)p.y=G.landHeight?.(p.x,p.z)||0;if(!G.blocked?.(p.x,p.z,.42,p.y)&&!G.isWater?.(p.x,p.z))return p}return E.point(anchor)}
function searchScene(m,u,dt){if(!m.search){m.search={phase:'searching',origin:E.point(m.position),startedAt:now,index:0,visited:0,point:null,nextAt:now};radioMessage(m,'search');if(typeof save==='function')save();}
 const s=m.search;if(now-s.startedAt>26){end(m,'resolved',s.visited>0?'searched-scene':'scene-access-blocked');return}
 const reached=s.point&&dist(unitPoint(u),s.point)<2.5&&visible(unitPoint(u),s.point,4);if(reached){s.visited=(s.visited||0)+1;G.events?.emit('police-search-step',{missionId:m.id,unitId:unitKey(u),position:E.point(s.point)})}
 if(!s.point||reached||now>=s.nextAt){s.point=searchPoint(m,s.index++);s.nextAt=now+7;}
}
function syncStore(){
 const s=store();if(loaded===s)return s;
 if(loaded){for(const [n] of custodyHolds)releaseNpcHold(n,'save-changed');custodyHolds.clear();for(const c of calls)c.n.calling=false;calls.length=0;for(const v of vehicles.values())v.policeHold=0;vehicles.clear();assigned.clear()}
 loaded=s;
 // Legacy saves have mission timestamps but no dispatch clock. Never seed
 // response deadlines from the accelerated day/night clock.
 now=Number.isFinite(s.clock)&&s.clock>=0?s.clock:Math.max(0,...all().flatMap(m=>[m.createdAt,m.updatedAt].filter(Number.isFinite)));
 s.clock=now;lastCharge='';identified=false;noticeEvents.clear();
 for(const m of all())if(!finished(m)&&m.state!=='incident'){const j=jurisdiction(m.position);m.department??=j.department;m.precinct??=j.precinct;m.lastUnitId=m.unitId||m.lastUnitId||null;m.unitId=null;m.position=E.point(m.position);m.evidence=Array.isArray(m.evidence)?m.evidence.slice(-E.MAX_EVIDENCE):[];m.description=E.description(m.description);if(m.lastSighting)m.lastSighting.unitId=null;if(m.interview?.unitId){m.interview.unitId=null;m.interview.status='pending'}if(m.search)m.search.point=null;delete m.npcContact;if(m.npcCustody){delete m.npcCustody;const mem=Number.isInteger(m.actorId)?G.population?.memory?.(m.actorId):null;if(mem?.custody?.missionId===m.id){mem.custody.status='interrupted';mem.custody.releaseAt=G.s.clock||0}}transition(m,'reported','queue-restored');if(m.actorId==='player'&&m.kind==='crime'&&m.identified){m.confirmed=true;lastCharge=m.charge;identified=true}}
 return s;
}
function incident({kind='incident',charge,actorId=null,position,stars=1,violent=false,amount=30,vehicleId=null,vehicle,stolen=false,eventId=null,encounterId=null,victimId=null}={}){
 syncStore();if(!position||!Number.isFinite(position.x)||!Number.isFinite(position.z))return null;
 const duplicate=all().find(m=>!finished(m)&&(eventId&&charge==='Collision scene'?m.eventId===eventId:m.kind===kind&&m.actorId===actorId&&m.charge===(charge||kind)&&dist(m.position,position)<(kind==='assistance'?12:40)));if(duplicate){if(vehicle)vehicles.set(duplicate.id,vehicle);return duplicate;}
 if(all().filter(m=>!finished(m)).length>=24)return null;
 const s=store(),j=jurisdiction(position),m={id:++s.seq,kind,charge:charge||kind,actorId,department:j.department,precinct:j.precinct,originDepartment:j.department,stolen,eventId,encounterId,victimId,position:E.point(position),incidentPosition:E.point(position),evidence:[],stars,violent,amount,vehicleId,identified:false,state:'incident',createdAt:now,updatedAt:now,history:[{state:'incident',at:now}]};
 s.missions.push(m);if(vehicle)vehicles.set(m.id,vehicle);trim();G.events?.emit('law-mission',{missionId:m.id,kind,actorId,state:'incident',position:m.position});return m;
}
function confirmPlayer(m){if(m.actorId!=='player'||m.kind!=='crime'||m.confirmed)return;m.confirmed=true;lastCharge=m.charge;const count=all().filter(x=>x.confirmed&&x.violent&&!finished(x)&&x.actorId==='player').length;m.responseTier=Math.min(5,Math.max(m.stars,m.violent&&count>=4?5:m.violent&&count>=2?4:1));syncCase(m);applyConfirmed?.(m.responseTier,m.charge,m.violent,m.position);if(G.s.record){G.s.record.push({why:m.charge,level:m.stars>1?'felony':'misdemeanor',day:Math.floor((G.s.clock||0)/1440)});if(G.s.record.length>40)G.s.record.shift()}}
function report(m,known,reporter){if(!m||m.state!=='incident')return m;m.identified=!!known&&m.actorId!=null;m.reporter=reporter;m.description=m.identified?reportDescription(m):null;m.trackMode=m.description?.vehicle?'vehicle':'foot';delete m.observed;transition(m,'reported');
 if(m.actorId==='player'&&m.kind==='crime'){if(m.identified)confirmPlayer(m);else if(!G.wanted)G.zone={...m.position,r:34};if(typeof save==='function')save();}
 syncCase(m);return m;
}
function finishInterview(m,outcome){const j=m.interview;if(!j)return;if(j.unitId)j.lastUnitId=j.unitId;j.unitId=null;j.status=outcome;j.completedAt=now;radioMessage(m,'interview',outcome);G.events?.emit?.('law-witness-interview',{missionId:m.id,witnessId:j.witnessId,unitId:j.lastUnitId,state:outcome,position:j.position});if(typeof save==='function')save()}
function advanceInterview(m,dt){
 if(finished(m)||m.kind!=='crime'||m.state==='incident'||!m.unitId)return;
 const existing=m.interview;if(existing&&['cooperated','declined','not-found','closed','unavailable'].includes(existing.status))return;
 // Do not consume a patrol needed for a pending priority incident.
 if(!existing?.unitId&&all().some(a=>!finished(a)&&a.state==='reported'&&a.id!==m.id&&a.violent))return;
 const e=(m.evidence||[]).find(x=>x.source==='witness'&&x.witnessId===existing?.witnessId)||E.witnessCandidates(m).find(x=>now-x.at<=90);
 if(!e)return;
 if(!existing?.unitId){const pool=units().filter(x=>!missionFor(x.u)&&unitDepartment(x.u)===m.department&&dist(unitPoint(x.u),e.witnessPosition)<90).sort((a,b)=>dist(unitPoint(a.u),e.witnessPosition)+(a.kind==='cruiser'?12:0)-dist(unitPoint(b.u),e.witnessPosition)-(b.kind==='cruiser'?12:0));const chosen=pool[0];if(!chosen)return;
  m.interview={witnessId:e.witnessId,unitId:chosen.id,status:'travel',position:E.point(e.witnessPosition),assignedAt:now,contact:0};radioMessage(m,'interview-assigned');if(typeof save==='function')save();return;
 }
 const j=m.interview,u=assignedUnit(j.unitId);if(!u){finishInterview(m,'unavailable');return}const target=interviewTarget(m,u);
 if(now-j.assignedAt>28){finishInterview(m,'not-found');return}
 const n=witnessActor(j.witnessId);
 if(!n||!visible(unitPoint(u),n.g.position,3.5)){j.contact=0;return}
 j.status='interviewing';j.contact+=dt;if(j.contact<1.6)return;
 const outcome=E.interviewOutcome(e);if(outcome==='cooperated'){
  evidenceFor(m,{source:'interview',witnessId:e.witnessId,unitId:j.unitId,observer:target,position:e.position,known:e.known,confidence:Math.max(.45,E.confidence(e,now)),willingness:e.willingness,desc:e.description,eventId:'interview:'+j.witnessId});
  // Retain the witnessed incident position; a conversation is not a tracking feed.
  if(!m.identified&&e.known&&e.description){m.identified=true;m.description=e.description;m.trackMode=e.description.vehicle?'vehicle':'foot';confirmPlayer(m);radioMessage(m,'description')}
 }
 finishInterview(m,outcome);
}
// Only corroborate real in-game social posts by recorded witnesses. No private
// data or current suspect coordinates are extracted from the social feed.
let socialScan=0;
function checkSocialEvidence(dt){if((socialScan-=dt)>0)return;socialScan=5;
 for(const m of all())if(!finished(m)&&m.state!=='incident'&&m.kind==='crime'){
  const seen=m.socialEvidence??=[];for(const p of (G.s.citySocial?.posts||[]).slice(0,18)){
   if(!p||seen.includes(p.id)||!['police','pursuit','conflict'].includes(p.kind)||!p.participants?.includes(m.actorId)||Math.abs((G.s.clock||0)-p.at)>120)continue;
   const witness=(m.evidence||[]).find(x=>x.source==='witness'&&x.witnessId===p.author);if(!witness)continue;
   seen.push(p.id);if(seen.length>8)seen.shift();evidenceFor(m,{source:'social-post',witnessId:p.author,position:witness.position,observer:witness.witnessPosition,known:false,confidence:.4,willingness:witness.willingness,eventId:p.id});
  }
 }
}
function assign(m,{onSceneOnly=false}={}){if(m.state!=='reported'||m.unitId)return false;const j=jurisdiction(m.position);m.department??=j.department;m.precinct??=j.precinct;
 // Ownership identifies the CASE, not the available officer's physical location.
 // A responding unit already on scene wins across a precinct boundary, and
 // units on another call (including a separate witness interview) stay busy.
 const free=units().filter(x=>!missionFor(x.u)&&!(m.skipped||[]).includes(x.id)).map(x=>{const point=unitPoint(x.u),meters=dist(point,m.position),foot=x.kind==='foot'||x.u.out&&x.u.driver?.parent===G.scene,onScene=meters<=24&&visible(point,m.position,25);return {...x,meters,foot,onScene,local:unitDepartment(x.u)===m.department}});
 const available=m.localRequested&&free.some(x=>x.local)?free.filter(x=>x.local):free;const direct=available.filter(x=>x.onScene).sort((a,b)=>a.meters-b.meters||a.id.localeCompare(b.id));
 let pool=direct;if(!pool.length){if(onSceneOnly)return false;
 // Long foot journeys are not dispatched when an available road unit exists.
 // Current physical distance/estimated travel time dominate, home jurisdiction
 // only breaks near ties; a local officer cannot lose to a far city patrol.
 pool=available.filter(x=>x.meters<=180||!x.foot);if(!pool.length)pool=available;
 const score=x=>x.meters/(x.foot?4.3:12)+(x.foot?0:4)+(x.local?0:1.5);
 pool.sort((a,b)=>score(a)-score(b)||a.meters-b.meters||a.id.localeCompare(b.id));
 }
 const u=pool[0];if(!u)return false;m.best=null;m.bestAt=now;
 m.unitId=u.id;delete m.localRequested;m.assignedAt=now;m.unitDepartment=unitDepartment(u.u);m.unitSelection=u.onScene?'on-scene':'nearest-available';transition(m,'assigned',u.onScene?'on-scene-unit':'nearest-available');return true;}
function handoff(m){if(!m.currentDepartment)return false;const next=m.currentDepartment,old=m.department,fromPrecinct=m.precinct,toPrecinct=m.currentPrecinct;
 const continuing=m.kind==='crime'&&m.identified&&m.lastSighting?.unitId===m.unitId&&now-m.lastSighting.at<1.5;
 if(next===old&&toPrecinct===fromPrecinct){if(!continuing&&m.unitDepartment&&m.unitDepartment!==next&&m.handoffs?.at(-1)?.continued&&m.lastSighting&&now-m.lastSighting.at>4){m.lastUnitId=m.unitId||m.lastUnitId;m.unitId=null;m.unitDepartment=null;m.localRequested=true;transition(m,'reported','local-unit-requested');return true}return false}
 m.department=next;m.precinct=toPrecinct;const history=m.handoffs??=[];history.push({from:old,to:next,fromPrecinct,toPrecinct,at:now,continued:!!continuing});if(history.length>12)history.shift();radioMessage(m,'handoff');syncCase(m);if(typeof save==='function')save();
 // A contact actually witnessed by the original officer can continue across district boundaries.
 if(continuing||next===old)return false;m.lastUnitId=m.unitId||m.lastUnitId||null;m.unitId=null;m.unitDepartment=null;m.localRequested=true;transition(m,'reported','jurisdiction-handoff');return true;}

function end(m,state='resolved',reason='completed'){if(m.npcCustody){const n=npcActor(m.actorId);if(n)releaseNpcHold(n,'contact-interrupted');delete m.npcCustody}if(m.npcContact){const n=npcActor(m.actorId);if(n?.activityOverride==='police-contact'){n.activityOverride=null;n.squat=false;n.replanPending=true}delete m.npcContact}if(m.interview?.unitId){m.interview.lastUnitId=m.interview.unitId;m.interview.unitId=null;m.interview.status='closed'}const v=vehicleOf(m);if(v)v.policeHold=0;vehicles.delete(m.id);m.lastUnitId=m.unitId||m.lastUnitId||null;m.unitId=null;transition(m,state,reason);if(m.clusterEventId)G.events?.emit?.('traffic-cluster-resolved',{eventId:m.clusterEventId,position:m.position,outcome:reason,state});trim();}
const npcActor=id=>(G.people||[]).find(n=>String(n.rid)===String(id)&&active(n));
const actualFoot=u=>!!u&&(!cops.includes(u)||u.out&&u.driver?.parent===G.scene);
const custodyCharge=m=>/fight|assault|shooting|robbery|theft|violence/i.test(String(m.charge||''));
function custodyMemory(n){return Number.isInteger(n?.rid)?G.population?.memory?.(n.rid):null}
function releaseNpcHold(n,reason='released-at-scene'){if(!n)return;const h=custodyHolds.get(n),mem=custodyMemory(n);if(n.activityOverride==='police-custody'){n.activityOverride=null;n.squat=false;n.replanPending=true;n.wait=2;n.g?.arms?.forEach(a=>a.rotation.x=0)}if(h&&mem?.custody?.missionId===h.missionId){mem.custody.status=reason;mem.custody.releaseAt=G.s.clock||0}custodyHolds.delete(n)}
function updateCustodyHolds(){for(const [n,h] of custodyHolds){if(!n.g?.parent||n.dead||n.emergencyCase||h.until!=null&&now>=h.until){releaseNpcHold(n);continue}if(n.activityOverride==='police-custody')n.g.arms?.forEach(a=>a.rotation.x=-1.8)}}
function escortPoint(n,u){const from=n.g.position,preferred=cops.includes(u)?u.g.position:u.home||unitPoint(u);let best=null,bd=Infinity;for(const r of [5,8,12])for(let i=0;i<12;i++){const a=i*Math.PI/6,q={x:from.x+Math.cos(a)*r,z:from.z+Math.sin(a)*r,y:from.y||0};if(G.blocked?.(q.x,q.z,.6,q.y)||G.isWater?.(q.x,q.z)||!visible(from,q,18))continue;const score=dist(q,preferred)+r*.6;if(score<bd){best=q;bd=score}}return best||E.point(from)}
function beginNpcCustody(m,n,u){const point=E.point(n.g.position),mem=custodyMemory(n),officerId=u.rid??u.driverRecord?.id??null;G.npcInteractions?.resolve(m.encounterId,m.actorId);n.angry=false;n.calling=false;n.squat=true;n.activityOverride='police-custody';n.wait=0;
 evidenceFor(m,{source:'patrol-contact',unitId:unitKey(u),witnessId:officerId,observer:unitPoint(u),position:point,known:true,confidence:.95,willingness:1,eventId:'custody:'+m.id});
 delete m.npcContact;m.npcCustody={destination:escortPoint(n,u),beganAt:now,officerId,contactAt:now};custodyHolds.set(n,{missionId:m.id,until:null});
 if(mem){mem.custody={missionId:m.id,officerId,charge:m.charge,status:'escorting',at:G.s.clock||0,position:point}}
 G.events?.emit('npc-police-contact',{actorId:m.actorId,officerId,missionId:m.id,charge:m.charge,state:'custody',position:point});radioMessage(m,'description','npc-custody');save();
}
function finishNpcCustody(m,n,u){const hold=custodyHolds.get(n),mem=custodyMemory(n),point=E.point(n.g.position);if(hold)hold.until=now+12;if(mem?.custody?.missionId===m.id){mem.custody.status='detained-at-scene';mem.custody.position=point;mem.custody.detainedAt=G.s.clock||0}
 G.events?.emit('npc-police-custody',{actorId:m.actorId,officerId:m.npcCustody?.officerId,missionId:m.id,charge:m.charge,state:'detained-at-scene',position:point});m.custodyOutcome={state:'detained-at-scene',at:now,position:point};delete m.npcCustody;end(m,'resolved','npc-detained-at-scene')
}
function progressNpcCustody(m,u,dt){const n=npcActor(m.actorId),c=m.npcCustody,op=unitPoint(u);if(!n||!actualFoot(u)||!c||now-c.beganAt>16||dist(op,n.g.position)>11){if(n)releaseNpcHold(n,'contact-interrupted');delete m.npcCustody;end(m,'resolved','npc-contact-interrupted');return}
 n.angry=false;n.activityOverride='police-custody';n.squat=true;const gap=dist(op,n.g.position);const moving=gap>2&&visible(op,n.g.position,11)&&G.police?.moveToward?.(n,op.x,op.z,3.2,dt);n.g.legs?.forEach((l,i)=>l.rotation.x=moving?Math.sin(now*7+i*Math.PI)*.45:0);n.g.arms?.forEach(a=>a.rotation.x=-1.8);updateLocation(m,n.g.position);
 if(dist(op,c.destination)<3&&dist(n.g.position,c.destination)<4&&gap<4){finishNpcCustody(m,n,u)}
}
function advance(m,dt){
 if(finished(m))return;
 if(m.actorId==='player'&&m.kind==='crime'&&m.identified&&!G.wanted){end(m,'resolved','search-ended');return}
 // A call with a unit still making progress is never dropped by the clock alone.
 const progressing=m.unitId&&now-(m.bestAt??-1e9)<30;
 if(now-m.createdAt>(progressing?420:150)){end(m,'expired','time-limit');return}
 if(m.state==='incident'){if(now-m.createdAt>12&&!calls.some(c=>c.m===m))end(m,'cancelled','unreported');return}
 if(m.state==='reported'){assign(m);return}
 if(m.state==='assigned'){transition(m,'travel');return}
 const u=unitOf(m);if(!u){if(m.npcCustody){const n=npcActor(m.actorId);if(n)releaseNpcHold(n,'unit-unavailable');delete m.npcCustody}m.unitId=null;transition(m,'reported','unit-unavailable');return}
 const p=target(m),d=dist(unitPoint(u),p);if(!m.npcCustody&&handoff(m))return;
 if(m.kind==='traffic'&&d<18){const v=vehicleOf(m);if(v&&visible(unitPoint(u),v.g.position,18)){v.policeHold=2;if(m.actorId==='player'&&G.car===v&&!m.stopAnnounced){m.stopAnnounced=true;say('🚔 '+m.precinct+' police: pull over safely.',3)}}}
 if(m.state==='travel'){
  if(m.best==null||d<m.best-2){m.best=d;m.bestAt=now}
  else if(now-(m.bestAt??now)>30){(m.skipped??=[]).push(m.unitId);m.lastUnitId=m.unitId;m.unitId=null;if(m.skipped.length>3){end(m,'expired','no-route');return}transition(m,'reported','unit-blocked');return}
 }
 if(m.state==='travel'&&d<6){m.arrivedAt=now;transition(m,'arrived');return}
 if(m.state!=='arrived')return;
 if(m.kind==='npc'&&m.npcCustody){progressNpcCustody(m,u,dt);return}
 if(d>12&&!m.search){m.contact=0;transition(m,'travel','target-moved');return}
 if(m.clusterEventId){if(now-m.arrivedAt>=3)end(m,'resolved','collision-scene-assessed');return}
 if(m.kind==='traffic'){
  const v=vehicleOf(m);if(v&&(!visible(unitPoint(u),v.g.position,12))){if(now-m.arrivedAt>6)end(m,'resolved','vehicle-not-found');return}if(v&&Math.max(Math.abs(v.v||0),Math.abs(v.roll||0))>=3)return;
  if(!v&&m.vehicleId!=null){end(m,'resolved','vehicle-not-found');return}if(m.actorId==='player'){
   if(v&&G.ride===v){end(m,'resolved','passenger-not-driver');return}
   if(v===G.car&&m.stolen&&v.reg==null&&v.hot){G.busted?.('Arrested at a traffic stop.',{type:'vehicle',charge:'Reported stolen vehicle',department:m.department,precinct:m.precinct,missionId:m.id});end(m,'resolved','vehicle-arrest');return}
   if(document.getElementById('panel').hidden&&G.court?.offerCitation(m.charge,m.amount,{department:m.department,precinct:m.precinct}))end(m,'resolved','citation-issued');else if(now-m.arrivedAt>15)end(m,'expired','contact-unavailable');}
  else if(m.actorId!=null){G.court?.issue(m.actorId,m.charge,m.amount,{department:m.department,precinct:m.precinct});G.events?.emit('npc-police-stop',{actorId:m.actorId,officerId:u.rid??u.driverRecord?.id,charge:m.charge});end(m,'resolved','citation-issued');}
  else end(m,'resolved','checked-scene');
 }else if(m.actorId==='player'&&m.kind==='crime'){
  if(m.identified&&!G.wanted){end(m,'resolved','search-ended');return}
  const sight=actorContact(m,u);if(!sight){m.contact=0;searchScene(m,u,dt);return}
  const gap=dist(unitPoint(u),sight);if((m.responseTier||m.stars||1)>=5)return;
  if(G.handsUp&&!G.car&&!G.ride&&gap<7){G.handsUp=false;G.busted?.('You surrendered.',{type:'surrender',charge:m.charge,department:m.department,precinct:m.precinct,missionId:m.id});end(m,'resolved','surrendered')}
  else if(!m.violent&&m.stars===1&&!/carjack|vehicle taken|robbery|break.in/i.test(m.charge)&&!G.car&&!G.ride&&gap<4&&document.getElementById('panel').hidden&&G.court?.offerCitation(m.charge,m.amount||50,{department:m.department,precinct:m.precinct}))end(m,'resolved','citation-issued');
  else if(!G.car&&!G.ride&&gap<3.2){m.contact=(m.contact||0)+dt;if(!m.commanded){m.commanded=true;say('🚔 '+m.precinct+' police: stop! Hands up.',3)}G.held=true;if(m.contact>4.5){G.busted?.('Police caught you on foot.',{type:'pursuit',charge:m.charge,department:m.department,precinct:m.precinct,missionId:m.id});end(m,'resolved','pursuit-arrest')}}
  else if(G.car&&Math.abs(G.car.v||0)<2&&gap<3.5){m.contact=(m.contact||0)+dt;if(m.contact>3){G.busted?.('Police stopped your vehicle.',{type:'vehicle',charge:m.charge,department:m.department,precinct:m.precinct,missionId:m.id});end(m,'resolved','vehicle-arrest')}}
  else m.contact=0;

 }else {
  const n=m.identified?npcActor(m.actorId):null,op=unitPoint(u);
  if(n&&actualFoot(u)&&dist(op,n.g.position)<4.3&&visible(op,n.g.position,4.4)){
   m.contact=(m.contact||0)+dt;G.npcInteractions?.resolve(m.encounterId,m.actorId);n.angry=false;n.activityOverride='police-contact';n.squat=true;m.npcContact=true;
   if(custodyCharge(m)&&m.evidence?.some(e=>e.known&&['officer-eye','resident-event','patrol-contact'].includes(e.source))){if(m.contact>=1.4)beginNpcCustody(m,n,u)}
   else if(m.contact>=.7){n.wait=8;G.events?.emit('npc-police-contact',{actorId:m.actorId,officerId:u.rid??u.driverRecord?.id,missionId:m.id,charge:m.charge,position:E.point(n.g.position)});end(m,'resolved','contact-completed')}
  }else {m.contact=0;if(m.npcContact){if(n?.activityOverride==='police-contact'){n.activityOverride=null;n.squat=false;n.replanPending=true}delete m.npcContact}if(now-m.arrivedAt>10&&(!n||!visible(op,n.g.position,18)))end(m,'resolved','scene-checked')}

 }
}
const noticeEvents=new Set();
function onTraffic(e){if(!e)return null;const vehicle=e.vehicle||(G.cars||[]).find(c=>c.trafficId===e.vehicleId),passenger=!!vehicle&&G.ride===vehicle;
 const valid=id=>id==='player'||id!=null&&(!G.population||G.population.records?.some(r=>String(r.id)===String(id)));
 const raw=e.position||{x:e.x,z:e.z},position=Number.isFinite(raw?.x+raw?.z)&&!Number.isFinite(raw.y)?{...raw,y:G.landHeight?.(raw.x,raw.z)||0}:raw;
 if(e.kind==='collision-cluster'){
  // One real multi-vehicle scene, one assistance call. Do not infer who's
  // responsible for a pileup. The participants and actual observers are evidence.
  if(!e.eventId||!E.point(position))return null;
  const prior=all().find(m=>m.clusterEventId===e.eventId);if(prior)return prior;
  const observer=policeNear(position),other=e.other,participant=vehicle?.g?.parent&&dist(vehicle.g.position,position)<12||other?.g?.parent&&dist(other.g.position,position)<12;
  const witness=(G.people||[]).find(n=>aliveWitness(n)&&visible(n.g.position,position,15));
  if(!observer&&!participant&&!witness)return null;
  const m=incident({kind:'assistance',charge:'Collision scene',position,amount:0,eventId:e.eventId});if(!m)return null;m.clusterEventId=e.eventId;
  evidenceFor(m,{source:observer?'officer-eye':'traffic-event',unitId:observer?.id,witnessId:witness?.rid??vehicle?.driverRecord?.id??other?.driverRecord?.id??null,observer:observer?unitPoint(observer.u):witness?.g.position||vehicle?.g.position||other?.g.position,position,known:false,confidence:observer?.id ? .98 : .62,willingness:1,eventId:e.eventId});
  report(m,false,observer?'officer-eye':'traffic-report');if(observer)assign(m,{onSceneOnly:true});return m;
 }
 if(e.kind==='red-light'){
  // Cameras cite the registered OWNER, never turn a lawful stop or passenger into a wanted suspect.
  // A camera message is not a dispatch mission and never creates wanted stars.
  const key=e.eventId||[e.vehicleId,e.signal?.x,e.signal?.z,Math.floor(now)].join(':');
  if(noticeEvents.has(key))return null;noticeEvents.add(key);if(noticeEvents.size>1000)noticeEvents.delete(noticeEvents.values().next().value);
  const owner=vehicle?.reg!=null?'player':vehicle?.registeredOwnerId??e.registeredOwnerId??vehicle?.driverRecord?.id??null;
  if(!valid(owner)||!Number.isFinite(position.x)||!Number.isFinite(position.z))return null;
  const j=jurisdiction(position);
  return G.court?.issue(owner,'Red-light camera',e.amount||80,{source:'camera',eventId:key,department:j.name,precinct:j.precinct,vehicleId:e.vehicleId,position:{x:position.x,z:position.z}});
 }
 const actorId=vehicle?(G.car===vehicle&&!passenger?'player':vehicle.driverRecord?.id??(e.driverId==='player'?null:e.driverId)):e.playerDriver===true&&e.playerResponsible!==false?'player':e.driverId==='player'?null:e.driverId;
 const known=valid(actorId);const officer=policeNear(position),observer=officer?unitPoint(officer.u):null,other=e.other,nearby=(G.people||[]).find(n=>aliveWitness(n)&&visible(n.g.position,position,15)),driver=other?.driverRecord&&other?.g?.visible!==false&&other?.g?.parent?other.driverRecord:null;
 // A collision is actually observed by a patrol, real nearby witness or the other
 // occupied vehicle. No police call or identity is conjured merely from telemetry.
 const struck=other?.g?.parent===G.scene&&other.g.visible!==false&&dist(other.g.position,position)<4?other:null;if(!officer&&!nearby&&!driver&&!struck)return null;
 const witnessId=officer?(officer.u.driverRecord?.id??officer.u.rid):nearby?.rid??driver?.id??struck?.rid??null;
 const recognized=known&&(!!officer||!!driver||!!struck);
 const m=incident({kind:'traffic',charge:e.kind==='stop-sign'?'Stop-sign violation':e.kind==='headlights-off'?'Driving without lights at night':String(e.kind||'Traffic infraction'),actorId:recognized?actorId:null,position,amount:e.amount||30,vehicleId:e.vehicleId,vehicle,stolen:!!vehicle?.hot&&vehicle.reg==null,eventId:e.eventId});if(m&&m.state==='incident'){evidenceFor(m,{source:officer?'officer-eye':nearby||driver||struck?'witness':'traffic-event',witnessId,unitId:officer?.id,observer:observer||nearby?.g.position||other?.g?.position,position,known:recognized,confidence:officer?.id ? .98 : .7,willingness:1,eventId:e.eventId});report(m,recognized,officer?'officer-eye':'traffic-report');if(officer)assign(m,{onSceneOnly:true})}return m;}
function onNpc(e){const actorId=e.actorId??e.attacker?.rid??null,p=E.point(e.position);if(!p)return null;if(!Number.isFinite(e.position?.y))p.y=G.landHeight?.(p.x,p.z)||0;const n=actorId!=null?npcActor(actorId):null,near=policeNear(p),op=near?unitPoint(near.u):null,actual=!!n&&dist(n.g.position,p)<8;
 const directlySeen=!!(actual&&near&&visible(op,n.g.position,24)),victimId=e.victimId??(e.victim==='player'?'player':null),victim=victimId==='player'?{g:G.hero}:witnessActor(victimId),victimSeen=!!(actual&&victim?.g?.parent&&visible(victim.g.position,p,16));
 const observer=e.observedOnly&&actual&&!directlySeen&&!victimSeen?(G.people||[]).find(w=>w!==n&&aliveWitness(w)&&visible(w.g.position,p,18)&&visible(w.g.position,n.g.position,18)):null;if(e.observedOnly&&!directlySeen&&!victimSeen&&!observer)return null;
 const reportedKind=String(e.kind||'assault'),caseSeverity=Math.max(1,Math.min(5,Number(e.stars)||(/\b(?:shooting|robbery)\b/i.test(reportedKind)?2:1)));const m=incident({kind:'npc',charge:reportedKind,actorId,position:p,stars:1,encounterId:e.encounterId,victimId});if(m)m.caseSeverity=Math.max(m.caseSeverity||1,caseSeverity);if(!m)return null;
 const known=directlySeen||victimSeen||!!observer;
 evidenceFor(m,{source:directlySeen?'officer-eye':'resident-event',witnessId:directlySeen?(near.u.rid??near.u.driverRecord?.id??null):observer?.rid??victimId,unitId:directlySeen?near.id:null,observer:directlySeen?op:victimSeen?victim.g.position:observer?.g.position??null,position:p,known,confidence:directlySeen?.98:victimSeen?.80:.40,willingness:directlySeen?1:.7,eventId:e.encounterId??e.eventId??null});
 if(m.state==='incident'){report(m,known,directlySeen?'officer-eye':'resident-report');if(directlySeen)assign(m,{onSceneOnly:true})}else if(known&&!m.identified){m.identified=true;m.description=reportDescription(m);radioMessage(m,'description');}
 return m
}
G.crime=(stars=1,why='',violent=false,pos)=>{
 const actual=at(),p=E.point(pos||actual);if(!p)return;if(pos&&pos.y==null&&dist(p,actual)<5)p.y=actual.y||0;
 const m=incident({kind:'crime',charge:why,actorId:'player',position:p,stars,violent,amount:50});if(!m||m.state!=='incident')return;
 const direct=policeNear(p);if(direct){const u=direct.u,known=visible(unitPoint(u),actual,24)&&dist(actual,p)<8;
  evidenceFor(m,{source:'officer-eye',unitId:direct.id,observer:unitPoint(u),position:p,known,confidence:known?.95:.42,willingness:1});if(known)m.lastSighting={unitId:direct.id,at:now,position:E.point(actual)};report(m,known,'officer-eye');assign(m,{onSceneOnly:true});return}
 if(calls.some(c=>c.m===m))return;const witnesses=(G.people||[]).filter(n=>aliveWitness(n)&&!n.activityOverride&&(!G.population||Number.isInteger(n.rid))&&visible(n.g.position,p,28)&&!calls.some(c=>c.n===n)).sort((a,b)=>(dist(a.g.position,p)-(a.record?.traits?.caution??.5)*8)-(dist(b.g.position,p)-(b.record?.traits?.caution??.5)*8)).slice(0,5);
 for(const n of witnesses){const d=dist(n.g.position,p),caution=n.record?.traits?.caution??.5,respect=n.record?.traits?.respect??.5,known=(d<12||Math.random()<.45+caution*.35)&&visible(n.g.position,actual,28)&&dist(actual,p)<8,willingness=Math.min(1,Math.max(0,.18+caution*.55+respect*.27));
  const record=evidenceFor(m,{source:'witness',witnessId:n.rid??null,observer:n.g.position,position:p,known,confidence:known?Math.max(.42,.95-d*.018):.40,willingness});if(!record||calls.some(c=>c.m===m))continue;
  if(!violent&&(willingness<.4||d>18&&Math.random()>.45+caution*.45))continue;
  calls.push({n,m,left:violent?2:3,known});n.calling=true;n.callInterrupted=false;G.population?.remember(n.rid,'reported-incident',0);
 }
};
function reportPlayer(why,position,witnessId,captured){
 const p=E.point(position||at());if(!p)return null;
 let m=all().find(m=>!finished(m)&&m.kind==='crime'&&m.actorId==='player'&&dist(m.incidentPosition||m.position,p)<12&&(/shot|fire|gun/i.test(m.charge)||m.charge===why));
 // Direct driver event supplies a snapshot of the witnessed moment. Delayed
 // callbacks cannot derive new appearance from an unseen actor.
 const evidence=captured||(dist(p,at())<8?capturePlayerReport(p,witnessId):null);
 if(!m)m=incident({kind:'crime',charge:why||'Passenger gunfire reported',actorId:'player',position:p,stars:2,violent:true,amount:50});
 if(!m)return null;if(evidence)E.append(m,evidence);
 if(m.state!=='incident'){if(!m.identified&&evidence?.known&&evidence.description){m.identified=true;m.reporter=witnessId??'driver-witness';m.description=evidence.description;m.trackMode=m.description.vehicle?'vehicle':'foot';radioMessage(m,'description');confirmPlayer(m);G.events?.emit('law-mission',{missionId:m.id,kind:m.kind,state:m.state,actorId:m.actorId,identified:true,position:m.position});if(typeof save==='function')save()}return m}
 for(let i=calls.length-1;i>=0;i--)if(calls[i].m===m){calls[i].n.calling=false;calls.splice(i,1)}return report(m,!!evidence?.known,witnessId??'driver-witness');
}
// Player phone requests are assistance/witness follow-up, not automatic crimes.
function reportPhone(caller,existingId=null){const p=E.point(caller);if(!p||dist(at(),p)>5||!G.isOutside?.(p.x,p.z))return null;if(existingId!=null){const m=all().find(m=>m.id===existingId&&!finished(m)&&dist(p,m.position)<=65);if(!m)return null;if(m.state==='incident'){if(!visible(p,m.position,65))return null;evidenceFor(m,{source:'phone-witness',witnessId:'player',observer:p,position:m.position,known:false,confidence:.5,willingness:1});report(m,false,'player-phone')}return m}const m=incident({kind:'assistance',charge:'Caller requests police assistance',actorId:null,position:p,stars:1,violent:false,amount:0});if(m?.state==='incident'){evidenceFor(m,{source:'phone-witness',witnessId:'player',observer:p,position:p,known:false,confidence:.6,willingness:1});report(m,false,'player-phone')}return m}
// Rail telemetry describes a service incident, not an identified suspect.
function onRailIncident(e){const p=E.point(e?.position);if(!p||!e.eventId)return null;const prior=all().find(m=>m.eventId===e.eventId);if(prior||ledger().files.some(c=>c.eventId===e.eventId))return prior||null;const m=incident({kind:'npc',charge:'Rail service incident',position:p,actorId:null,stars:2,eventId:e.eventId});if(m?.state==='incident'){evidenceFor(m,{source:'service-report',position:p,known:false,confidence:.5,willingness:1,eventId:e.eventId});report(m,false,'rail-service')}return m}
function publishService(record){if(!record?.line||!Number.isFinite(record.position?.x+record.position?.z))return false;const s=store(),list=radioHistory();list.push({...record,missionId:record.service+'-'+record.missionId,seq:s.radioSeq=(Number(s.radioSeq)||0)+1,department:record.department||'municipal'});if(list.length>80)list.splice(0,list.length-80);return true}
G.dispatch={recordPublicRumor:r=>{const count=attachPublicRumor(ledger(),r,G.s.clock);if(count)save();return count},get cases(){return ledger().files},get caseRevision(){return ledger().revision},reportPhone,reportPlayer,capturePlayerReport,hasContact,canSee:visible,isInterview,assigned,publishService,get radioHistory(){return radioHistory()},calls,missionFor,targetFor:u=>{const m=missionFor(u);return m?target(m,u):null},onTraffic,onNpc,get missions(){return all()},get identified(){return identified},get lastCharge(){return lastCharge},get arrived(){return all().filter(m=>m.actorId==='player'&&m.kind==='crime'&&m.state==='arrived').length},resolvePlayerSearch(reason,except){for(const m of all())if(m.id!==except&&m.actorId==='player'&&!finished(m)&&m.kind==='crime')end(m,'resolved',reason||'search-ended')},unitPoint,get capacity(){return cops.length},
 get searching(){return all().some(m=>m.actorId==='player'&&m.kind==='crime'&&m.state==='arrived'&&!finished(m)&&!!m.search)},
 get enroute(){return all().some(m=>m.actorId==='player'&&m.kind==='crime'&&m.identified&&['reported','assigned','travel'].includes(m.state))},
 get status(){const m=all().find(m=>m.actorId==='player'&&m.kind==='crime'&&m.state!=='incident'&&!finished(m));if(!m)return '';const h=m.handoffs?.at(-1);if(h&&now-h.at<8)return 'Case handoff · '+h.fromPrecinct+' → '+h.toPrecinct;const agency=G.police?.agencyFor?.(m)||'Patrol';if(m.state==='arrived')return agency+(m.search?' searching reported scene':' on scene')+' · '+(m.unitId||m.lastUnitId||'Patrol');const u=unitOf(m);return (m.precinct||'')+' · '+(u?(m.unitId||agency)+(dist(unitPoint(u),m.position)<6?' on scene':' en route · '+Math.round(dist(unitPoint(u),m.position))+'m'):'Waiting for a free unit')},
 get eta(){return null}};
let caseScan=0;
G.hooks.push(dt=>{
 if(!G.playing)return;
 const s=syncStore();now+=dt;s.clock=now;updateCustodyHolds();
 if(!bound&&G.events?.on){bound=true;G.events.on('traffic-incident',onTraffic);G.events.on('npc-incident',onNpc);G.events.on('assault',onNpc);G.events.on('rail-service-incident',onRailIncident);}
 for(let i=calls.length-1;i>=0;i--){const c=calls[i];if(!active(c.n)||c.n.angry||c.n.callInterrupted){c.n.calling=false;calls.splice(i,1);end(c.m,'cancelled','witness-interrupted');continue}
  if(c.n.g.arms)c.n.g.arms[1].rotation.x=-1.65;
  if((c.left-=dt)<=0){c.n.calling=false;calls.splice(i,1);report(c.m,c.known,c.n.rid??'witness')}}
 const ordered=[...all()].sort((a,b)=>Number(b.violent)-Number(a.violent)||(b.stars||0)-(a.stars||0)||a.id-b.id);for(const m of ordered)advance(m,dt);for(const m of ordered)advanceInterview(m,dt);checkSocialEvidence(dt);if((caseScan-=dt)<=0){caseScan=2;for(const m of ordered)if(!finished(m))syncCase(m);reviewLedger()}
 assigned.clear();const wanted=all().filter(m=>!finished(m)&&m.kind==='crime'&&m.actorId==='player'&&m.state!=='incident');identified=wanted.some(m=>m.identified);for(const m of wanted){const u=unitOf(m);if(u)assigned.add(u);const interview=assignedUnit(m.interview?.unitId);if(interview)assigned.add(interview)}
 if(!wanted.length){G.zone=null;G.wanted=0;}else if(!G.zone){const m=wanted.find(m=>m.identified)||wanted[0];G.zone={...m.position,r:m.identified?34+11*m.stars:34};}
});
