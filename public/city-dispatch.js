// Cardinal law queue: observation -> report -> finite available patrol -> travel -> arrival -> outcome.
// Persistent plain records; the live meshes are resolved by stable roster/vehicle IDs, never saved.
import {G,say,save} from './city3d.js?v=304';
import {cops} from './city-cars.js?v=304';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),at=()=>(G.car?.g||G.ride?.g||G.hero).position;
const active=n=>!!n?.g?.parent&&n.g.visible!==false&&!n.down&&!(n.out&&n.footAgent?.down>0);
const visible=(a,b,r=30)=>dist(a,b)<r&&G.los(a,b);
const applyConfirmed=G.crime, assigned=new Set(),calls=[],vehicles=new Map();
const jurisdiction=p=>G.police?.jurisdictionAt?.(p)||{department:'central',precinct:'Central',name:'Maverick City Police'};
const unitPoint=u=>u.out&&u.driver?.parent?u.driver.position:u.g.position;
const unitDepartment=u=>u.department||jurisdiction(u.home||u.g.position).department;
const finished=m=>['resolved','expired','cancelled'].includes(m.state);
let now=0,bound=false,loaded=null,lastCharge='',identified=false;
const store=()=>{const c=G.s.card||={};return c.dispatch??={seq:0,missions:[]}};
const all=()=>store().missions;
const radioHistory=()=>{const s=store();return s.radio??=[]};
function observation(m){
 if(m.actorId==='player'){
 const vehicle=G.car||G.ride,look={...(G.wardrobe?.description||{})};
 const parts=[look.hat&&look.hat+' headwear',look.shirt&&look.shirt+' top',look.pants&&look.pants+' pants',look.shoes&&look.shoes+' shoes',look.glasses&&look.glasses+' eyewear',G.s.bag&&G.s.bag!=='none'&&G.s.bag].filter(Boolean);
 return {subject:'Suspect',look,appearance:parts.join(', '),vehicle:vehicle?.kind?.name||'',passenger:!!G.ride&&!G.car};
 }
 const n=G.population?.records?.find(r=>String(r.id)===String(m.actorId));
 return {subject:n?.name||'Resident',appearance:'',vehicle:'',passenger:false}
}
function radioMessage(m,state,reason=''){
 // An unreported incident is not police knowledge. Only evidence-backed calls,
 // actual assignments/arrivals and observed description changes are broadcast.
 if(state==='incident'||(state==='cancelled'&&!m.reporter))return;
 const district=m.currentPrecinct||m.precinct||'City',unit=m.unitId||m.lastUnitId||'Dispatch',observed=m.identified&&m.description;
 const details=observed?[observed.subject,observed.appearance,observed.vehicle?(observed.passenger?'Passenger in ':'In ')+observed.vehicle:''].filter(Boolean).join(' · '):'Subject not identified';
 const detailsLine=details?'. '+details:'';
 let line;
 switch(state){
 case 'reported':line=`${district} dispatch: ${m.charge}${detailsLine}. Assess the reported location.`;break;
 case 'assigned':line=`${district} dispatch to ${unit}: respond to call ${m.id}.`;break;
 case 'travel':line=`${unit}, responding to call ${m.id} in ${district}.`;break;
 case 'arrived':line=`${unit}, on scene in ${district}. Checking the reported incident.`;break;
 case 'description':line=`${district} dispatch: updated subject description for call ${m.id}${detailsLine}.`;break;
 case 'resolved':case 'expired':case 'cancelled':line=`${district} dispatch: call ${m.id} ${state}. ${String(reason||'').replaceAll('-',' ')}.`;break;
 default:return;
 }
 if(reason==='queue-restored')return;
 const s=store(),list=radioHistory(),record={seq:s.radioSeq=(Number(s.radioSeq)||0)+1,missionId:m.id,at:now,department:m.department,precinct:district,state,unit,line,position:{x:m.position.x,z:m.position.z}};
 list.push(record);if(list.length>80)list.splice(0,list.length-80);G.events?.emit?.('dispatch-radio',record);
}
function updateDescription(m){if(m.actorId!=='player'||!m.identified||now-(m.descriptionCheck??-100)<2)return;
 m.descriptionCheck=now;const description=observation(m);if(JSON.stringify(description)!==JSON.stringify(m.description)){m.description=description;radioMessage(m,'description');}}

function transition(m,state,reason){if(m.state===state)return;m.state=state;m.updatedAt=now;if(reason)m.outcome=reason;const h=m.history??=[];h.push({state,at:now,reason:reason||'',unitId:m.unitId||m.lastUnitId||null});h.splice(0,Math.max(0,h.length-12));G.events?.emit('law-mission',{missionId:m.id,kind:m.kind,actorId:m.actorId,unitId:m.unitId||m.lastUnitId||null,state,reason,department:m.department,precinct:m.precinct,position:m.position});radioMessage(m,state,reason);if(typeof save==='function')save();}
function trim(){const a=all();while(a.length>80){let i=a.findIndex(finished);if(i<0)break;a.splice(i,1)}}
function units(){return [...cops.map((u,i)=>({u,id:'cruiser-'+i,kind:'cruiser'})).filter(x=>x.u.init&&active(x.u)&&!x.u.dead),...(G.police?.roster||[]).filter(o=>active(o)&&o.state!=='reserve').map(u=>({u,id:'officer-'+u.rid,kind:'foot'}))]}
function unitOf(m){return units().find(x=>x.id===m.unitId)?.u}
function unitKey(u){const i=cops.indexOf(u);return i>=0?'cruiser-'+i:'officer-'+u.rid}
function missionFor(u){return all().find(m=>!finished(m)&&m.unitId===unitKey(u));}
function policeNear(p){return units().some(({u})=>unitDepartment(u)===jurisdiction(p).department&&visible(unitPoint(u),p,24))}
function vehicleOf(m){const v=vehicles.get(m.id)||(G.cars||[]).find(c=>m.vehicleId!=null&&c.trafficId===m.vehicleId);return v?.g?.parent&&!v.dead?v:null}
function updateLocation(m,p){m.position={x:p.x,z:p.z};const j=jurisdiction(p);m.currentDepartment=j.department;m.currentPrecinct=j.precinct}
function target(m){
 if(m.kind==='traffic'){const v=vehicleOf(m),u=unitOf(m);if(v&&u&&v.g.visible!==false&&visible(unitPoint(u),v.g.position,25)){updateLocation(m,v.g.position);return v.g.position;}}
 if(m.actorId!=='player'&&m.identified){const n=(G.people||[]).find(n=>String(n.rid)===String(m.actorId)&&active(n));const u=unitOf(m);if(n&&u&&visible(unitPoint(u),n.g.position,24)){updateLocation(m,n.g.position);return n.g.position;}}
 if(m.actorId==='player'&&m.identified){const u=unitOf(m),p=at();if(u&&visible(unitPoint(u),p,30)){updateLocation(m,p);updateDescription(m);return p;}}
 return m.position;
}
function syncStore(){
 const s=store();if(loaded===s)return s;
 if(loaded){for(const c of calls)c.n.calling=false;calls.length=0;for(const v of vehicles.values())v.policeHold=0;vehicles.clear();assigned.clear()}
 loaded=s;
 // Legacy saves have mission timestamps but no dispatch clock. Never seed
 // response deadlines from the accelerated day/night clock.
 now=Number.isFinite(s.clock)&&s.clock>=0?s.clock:Math.max(0,...all().flatMap(m=>[m.createdAt,m.updatedAt].filter(Number.isFinite)));
 s.clock=now;lastCharge='';identified=false;noticeEvents.clear();
 for(const m of all())if(!finished(m)&&m.state!=='incident'){const j=jurisdiction(m.position);m.department??=j.department;m.precinct??=j.precinct;m.lastUnitId=m.unitId||m.lastUnitId||null;m.unitId=null;transition(m,'reported','queue-restored');if(m.actorId==='player'&&m.kind==='crime'&&m.identified){lastCharge=m.charge;identified=true}}
 return s;
}
function incident({kind='incident',charge,actorId=null,position,stars=1,violent=false,amount=30,vehicleId=null,vehicle,stolen=false,eventId=null,encounterId=null,victimId=null}={}){
 syncStore();if(!position||!Number.isFinite(position.x)||!Number.isFinite(position.z))return null;
 const duplicate=all().find(m=>!finished(m)&&m.kind===kind&&m.actorId===actorId&&m.charge===(charge||kind)&&dist(m.position,position)<40);if(duplicate){if(vehicle)vehicles.set(duplicate.id,vehicle);return duplicate;}
 if(all().filter(m=>!finished(m)).length>=24)return null;
 const s=store(),j=jurisdiction(position),m={id:++s.seq,kind,charge:charge||kind,actorId,department:j.department,precinct:j.precinct,originDepartment:j.department,stolen,eventId,encounterId,victimId,position:{x:position.x,z:position.z},stars,violent,amount,vehicleId,identified:false,state:'incident',createdAt:now,updatedAt:now,history:[{state:'incident',at:now}]};
 m.observed=actorId!=null?observation(m):null;s.missions.push(m);if(vehicle)vehicles.set(m.id,vehicle);trim();G.events?.emit('law-mission',{missionId:m.id,kind,actorId,state:'incident',position:m.position});return m;
}
function report(m,known,reporter){if(!m||m.state!=='incident')return m;m.identified=!!known&&m.actorId!=null;m.reporter=reporter;m.description=m.identified?(m.observed||observation(m)):null;delete m.observed;transition(m,'reported');
 if(m.actorId==='player'&&m.kind==='crime'){if(m.identified){lastCharge=m.charge;applyConfirmed?.(m.stars,m.charge,m.violent,m.position);if(G.s.record){G.s.record.push({why:m.charge,level:m.stars>1?'felony':'misdemeanor',day:Math.floor((G.s.clock||0)/1440)});if(G.s.record.length>40)G.s.record.shift()}}else if(!G.wanted)G.zone={...m.position,r:34};if(typeof save==='function')save();}
 return m;
}
function assign(m){const j=jurisdiction(m.position);m.department??=j.department;m.precinct??=j.precinct;
 // The county that owns this call handles it. A foot patrol is preferred for an on-foot suspect.
 const foot=m.kind==='crime'&&m.actorId==='player'&&!G.car&&!G.ride;
 const score=x=>dist(unitPoint(x.u),m.position)+(foot&&x.kind==='cruiser'?8:0);
 const free=units().filter(x=>!missionFor(x.u)&&!(m.skipped||[]).includes(x.id));
 // Own county first; if nobody there is free after a few seconds, a neighbouring county answers.
 let pool=free.filter(x=>unitDepartment(x.u)===m.department);if(!pool.length&&now-m.updatedAt>5)pool=free;
 const u=pool.sort((a,b)=>score(a)-score(b))[0];if(!u)return;m.best=null;m.bestAt=now;
 m.unitId=u.id;m.assignedAt=now;m.unitDepartment=unitDepartment(u.u);transition(m,'assigned');}
function handoff(m){if(!m.currentDepartment||m.currentDepartment===m.department)return false;
 const next=m.currentDepartment,old=m.department;m.lastUnitId=m.unitId||m.lastUnitId||null;m.unitId=null;m.department=next;m.precinct=m.currentPrecinct;m.unitDepartment=null;
 (m.handoffs??=[]).push({from:old,to:next,at:now});transition(m,'reported','jurisdiction-handoff');return true;}
function end(m,state='resolved',reason='completed'){const v=vehicleOf(m);if(v)v.policeHold=0;vehicles.delete(m.id);m.lastUnitId=m.unitId||m.lastUnitId||null;m.unitId=null;transition(m,state,reason);trim();}
function advance(m,dt){
 if(finished(m))return;
 if(m.actorId==='player'&&m.kind==='crime'&&m.identified&&!G.wanted){end(m,'resolved','search-ended');return}
 // A call with a unit still making progress is never dropped by the clock alone.
 const progressing=m.unitId&&now-(m.bestAt??-1e9)<30;
 if(now-m.createdAt>(progressing?420:150)){end(m,'expired','time-limit');return}
 if(m.state==='incident'){if(now-m.createdAt>12&&!calls.some(c=>c.m===m))end(m,'cancelled','unreported');return}
 if(m.state==='reported'){assign(m);return}
 if(m.state==='assigned'){transition(m,'travel');return}
 const u=unitOf(m);if(!u){m.unitId=null;transition(m,'reported','unit-unavailable');return}
 const p=target(m),d=dist(unitPoint(u),p);if(handoff(m))return;
 if(m.kind==='traffic'&&d<18){const v=vehicleOf(m);if(v){v.policeHold=2;if(m.actorId==='player'&&G.car===v&&!m.stopAnnounced){m.stopAnnounced=true;say('🚔 '+m.precinct+' police: pull over safely.',3)}}}
 if(m.state==='travel'){
  if(m.best==null||d<m.best-2){m.best=d;m.bestAt=now}
  else if(now-(m.bestAt??now)>30){(m.skipped??=[]).push(m.unitId);m.lastUnitId=m.unitId;m.unitId=null;if(m.skipped.length>3){end(m,'expired','no-route');return}transition(m,'reported','unit-blocked');return}
 }
 if(m.state==='travel'&&d<6){m.arrivedAt=now;transition(m,'arrived');return}
 if(m.state!=='arrived')return;
 if(d>12){m.contact=0;transition(m,'travel','target-moved');return}
 if(m.kind==='traffic'){
  const v=vehicleOf(m);if(v&&(!visible(unitPoint(u),v.g.position,12))){if(now-m.arrivedAt>6)end(m,'resolved','vehicle-not-found');return}if(v&&Math.max(Math.abs(v.v||0),Math.abs(v.roll||0))>=3)return;
  if(!v&&m.vehicleId!=null){end(m,'resolved','vehicle-not-found');return}if(m.actorId==='player'){
   if(v&&G.ride===v){end(m,'resolved','passenger-not-driver');return}
   if(v===G.car&&m.stolen&&v.reg==null&&v.hot){G.busted?.('Arrested at a traffic stop.',{type:'vehicle',charge:'Reported stolen vehicle',department:m.department,precinct:m.precinct,missionId:m.id});end(m,'resolved','vehicle-arrest');return}
   if(document.getElementById('panel').hidden&&G.court?.offerCitation(m.charge,m.amount,{department:m.department,precinct:m.precinct}))end(m,'resolved','citation-issued');else if(now-m.arrivedAt>15)end(m,'expired','contact-unavailable');}
  else if(m.actorId!=null){G.court?.issue(m.actorId,m.charge,m.amount,{department:m.department,precinct:m.precinct});G.events?.emit('npc-police-stop',{actorId:m.actorId,officerId:u.rid??u.driverRecord?.id,charge:m.charge});end(m,'resolved','citation-issued');}
  else end(m,'resolved','checked-scene');
 }else if(m.actorId==='player'&&m.kind==='crime'&&m.identified){
  if(!G.wanted){end(m,'resolved','search-ended');return}
  if(G.handsUp&&!G.car&&!G.ride&&visible(unitPoint(u),at(),7)){G.handsUp=false;G.busted?.('You surrendered.',{type:'surrender',charge:m.charge,department:m.department,precinct:m.precinct,missionId:m.id});end(m,'resolved','surrendered')}
  else if(!m.violent&&m.stars===1&&!/carjack|vehicle taken|robbery|break.in/i.test(m.charge)&&!G.car&&!G.ride&&visible(unitPoint(u),at(),4)&&document.getElementById('panel').hidden&&G.court?.offerCitation(m.charge,m.amount||50,{department:m.department,precinct:m.precinct}))end(m,'resolved','citation-issued');
  else if(!G.car&&!G.ride&&visible(unitPoint(u),at(),3.2)){m.contact=(m.contact||0)+dt;if(!m.commanded){m.commanded=true;say('🚔 '+m.precinct+' police: stop! Hands up.',3)}G.held=true;if(m.contact>4.5){G.busted?.('Police caught you on foot.',{type:'pursuit',charge:m.charge,department:m.department,precinct:m.precinct,missionId:m.id});end(m,'resolved','pursuit-arrest')}}
  else if(G.car&&Math.abs(G.car.v||0)<2&&visible(unitPoint(u),at(),3.5)){m.contact=(m.contact||0)+dt;if(m.contact>3){G.busted?.('Police stopped your vehicle.',{type:'vehicle',charge:m.charge,department:m.department,precinct:m.precinct,missionId:m.id});end(m,'resolved','vehicle-arrest')}}
  else if(now-m.arrivedAt>30&&!visible(unitPoint(u),at(),30))end(m,'resolved','searched-scene');
  else m.contact=0;
 }else {
  const n=(G.people||[]).find(n=>String(n.rid)===String(m.actorId)&&active(n));
  if(n&&visible(unitPoint(u),n.g.position,12)){G.npcInteractions?.resolve(m.encounterId,m.actorId);n.angry=false;n.wait=10;G.events?.emit('npc-police-contact',{actorId:m.actorId,officerId:u.rid??u.driverRecord?.id,missionId:m.id});end(m,'resolved','contact-completed')}
  else if(now-m.arrivedAt>3)end(m,'resolved','scene-checked');
 }
}
const noticeEvents=new Set();
function onTraffic(e){if(!e)return null;const vehicle=e.vehicle||(G.cars||[]).find(c=>c.trafficId===e.vehicleId),passenger=!!vehicle&&G.ride===vehicle;
 const valid=id=>id==='player'||id!=null&&(!G.population||G.population.records?.some(r=>String(r.id)===String(id)));
 const position=e.position||{x:e.x,z:e.z};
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
 const known=valid(actorId);const m=incident({kind:'traffic',charge:e.kind==='stop-sign'?'Stop-sign violation':String(e.kind||'Traffic infraction'),actorId:known?actorId:null,position,amount:e.amount||30,vehicleId:e.vehicleId,vehicle,stolen:!!vehicle?.hot&&vehicle.reg==null,eventId:e.eventId});if(m)report(m,known,'traffic-report');return m;}
function onNpc(e){const actorId=e.actorId??e.attacker?.rid??null;const m=incident({kind:'npc',charge:String(e.kind||'assault'),actorId,position:e.position,stars:1,encounterId:e.encounterId,victimId:e.victimId});if(m)report(m,actorId!=null,'resident-report');return m;}
G.crime=(stars=1,why='',violent=false,pos)=>{
 const p=pos||at(),m=incident({kind:'crime',charge:why,actorId:'player',position:p,stars,violent,amount:50});if(!m||m.state!=='incident')return;
 if(policeNear(p)){report(m,true,'officer-eye');return}
 if(calls.some(c=>c.m===m))return;const witnesses=(G.people||[]).filter(n=>!n.cop&&!n.inVehicle&&!n.vehicle&&!n.angry&&!n.down&&!n.activityOverride&&(!G.population||Number.isInteger(n.rid))&&active(n)&&visible(n.g.position,p,28)&&!calls.some(c=>c.n===n)).sort((a,b)=>(dist(a.g.position,p)-(a.record?.traits?.caution??.5)*8)-(dist(b.g.position,p)-(b.record?.traits?.caution??.5)*8));
 for(const n of witnesses){const d=dist(n.g.position,p),caution=n.record?.traits?.caution??.5;if(!violent&&d>18&&Math.random()>.45+caution*.45)continue;calls.push({n,m,left:violent?2:3,known:d<12||Math.random()<.45+caution*.35});n.calling=true;n.callInterrupted=false;G.population?.remember(n.rid,'reported-incident',0);break}
};
function reportPlayer(why,position,witnessId){const p=position||at();let m=all().find(m=>!finished(m)&&m.kind==='crime'&&m.actorId==='player'&&dist(m.position,p)<12&&(/shot|fire|gun/i.test(m.charge)||m.charge===why));if(m&&m.state!=='incident'){if(!m.identified){m.identified=true;m.reporter=witnessId??'driver-witness';m.description=observation(m);radioMessage(m,'description');lastCharge=m.charge;applyConfirmed?.(m.stars,m.charge,m.violent,m.position);if(G.s.record){G.s.record.push({why:m.charge,level:m.stars>1?'felony':'misdemeanor',day:Math.floor((G.s.clock||0)/1440)});if(G.s.record.length>60)G.s.record.shift()}G.events?.emit('law-mission',{missionId:m.id,kind:m.kind,state:m.state,actorId:m.actorId,identified:true,position:m.position});if(typeof save==='function')save()}return m}if(!m)m=incident({kind:'crime',charge:why||'Passenger gunfire reported',actorId:'player',position:p,stars:2,violent:true,amount:50});if(!m)return null;for(let i=calls.length-1;i>=0;i--)if(calls[i].m===m){calls[i].n.calling=false;calls.splice(i,1)}return report(m,true,witnessId??'driver-witness')}
function publishService(record){if(!record?.line||!Number.isFinite(record.position?.x+record.position?.z))return false;const s=store(),list=radioHistory();list.push({...record,missionId:record.service+'-'+record.missionId,seq:s.radioSeq=(Number(s.radioSeq)||0)+1,department:'municipal'});if(list.length>80)list.splice(0,list.length-80);return true}
G.dispatch={reportPlayer,assigned,publishService,get radioHistory(){return radioHistory()},calls,missionFor,targetFor:u=>{const m=missionFor(u);return m?target(m):null},onTraffic,onNpc,get missions(){return all()},get identified(){return identified},get lastCharge(){return lastCharge},get arrived(){return all().filter(m=>m.actorId==='player'&&m.kind==='crime'&&m.state==='arrived').length},resolvePlayerSearch(reason,except){for(const m of all())if(m.id!==except&&m.actorId==='player'&&!finished(m)&&m.kind==='crime')end(m,'resolved',reason||'search-ended')},unitPoint,get capacity(){return cops.length},
 get enroute(){return all().some(m=>m.actorId==='player'&&m.kind==='crime'&&m.identified&&['reported','assigned','travel'].includes(m.state))},
 get status(){const m=all().find(m=>m.actorId==='player'&&m.kind==='crime'&&m.state!=='incident'&&!finished(m));if(!m)return '';if(m.state==='arrived')return 'Police on scene';const u=unitOf(m);return u?'Unit en route · '+Math.round(dist(unitPoint(u),m.position))+'m':'Waiting for a free unit'},
 get eta(){return null}};
G.hooks.push(dt=>{
 if(!G.playing)return;
 const s=syncStore();now+=dt;s.clock=now;
 if(!bound&&G.events?.on){bound=true;G.events.on('traffic-incident',onTraffic);G.events.on('npc-incident',onNpc);G.events.on('assault',onNpc);}
 for(let i=calls.length-1;i>=0;i--){const c=calls[i];if(!active(c.n)||c.n.angry||c.n.callInterrupted){c.n.calling=false;calls.splice(i,1);end(c.m,'cancelled','witness-interrupted');continue}
  if(c.n.g.arms)c.n.g.arms[1].rotation.x=-1.65;
  if((c.left-=dt)<=0){c.n.calling=false;calls.splice(i,1);report(c.m,c.known,c.n.rid??'witness')}}
 for(const m of all())advance(m,dt);
 assigned.clear();const wanted=all().filter(m=>!finished(m)&&m.kind==='crime'&&m.actorId==='player'&&m.state!=='incident');identified=wanted.some(m=>m.identified);for(const m of wanted){const u=unitOf(m);if(u)assigned.add(u)}
 if(!wanted.length){G.zone=null;G.wanted=0;}else if(!G.zone){const m=wanted.find(m=>m.identified)||wanted[0];G.zone={...m.position,r:m.identified?34+11*m.stars:34};}
});
