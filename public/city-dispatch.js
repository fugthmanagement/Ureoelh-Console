// Cardinal law queue: observation -> report -> finite available patrol -> travel -> arrival -> outcome.
// Persistent plain records; the live meshes are resolved by stable roster/vehicle IDs, never saved.
import {G,say,save} from './city3d.js?v=21';
import {cops} from './city-cars.js?v=23';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),at=()=>(G.car?.g||G.ride?.g||G.hero).position;
const active=n=>!!n?.g?.parent&&n.g.visible!==false&&!n.down;
const visible=(a,b,r=30)=>dist(a,b)<r&&G.los(a,b);
const applyConfirmed=G.crime, assigned=new Set(),calls=[],vehicles=new Map();
const finished=m=>['resolved','expired','cancelled'].includes(m.state);
let now=0,bound=false,loaded=null,lastCharge='',identified=false;
const store=()=>{const c=G.s.card||={};return c.dispatch??={seq:0,missions:[]}};
const all=()=>store().missions;
function transition(m,state,reason){if(m.state===state)return;m.state=state;m.updatedAt=now;if(reason)m.outcome=reason;const h=m.history??=[];h.push({state,at:now,reason:reason||'',unitId:m.unitId||m.lastUnitId||null});h.splice(0,Math.max(0,h.length-12));G.events?.emit('law-mission',{missionId:m.id,kind:m.kind,actorId:m.actorId,unitId:m.unitId||m.lastUnitId||null,state,reason,position:m.position});if(typeof save==='function')save();}
function trim(){const a=all();while(a.length>80){let i=a.findIndex(finished);if(i<0)break;a.splice(i,1)}}
function units(){return [...cops.map((u,i)=>({u,id:'cruiser-'+i,kind:'cruiser'})).filter(x=>x.u.init&&active(x.u)&&!x.u.dead),...(G.police?.roster||[]).filter(o=>active(o)&&o.state!=='reserve').map(u=>({u,id:'officer-'+u.rid,kind:'foot'}))]}
function unitOf(m){return units().find(x=>x.id===m.unitId)?.u}
function unitKey(u){const i=cops.indexOf(u);return i>=0?'cruiser-'+i:'officer-'+u.rid}
function missionFor(u){return all().find(m=>!finished(m)&&m.unitId===unitKey(u));}
function policeNear(p){return units().some(({u})=>visible(u.g.position,p,24))}
function vehicleOf(m){const v=vehicles.get(m.id)||(G.cars||[]).find(c=>m.vehicleId!=null&&c.trafficId===m.vehicleId);return v?.g?.parent&&!v.dead?v:null}
function target(m){
 if(m.kind==='traffic'){const v=vehicleOf(m),u=unitOf(m);if(v&&u&&v.g.visible!==false&&visible(u.g.position,v.g.position,25)){m.position={x:v.g.position.x,z:v.g.position.z};return v.g.position;}}
 if(m.actorId!=='player'&&m.identified){const n=(G.people||[]).find(n=>String(n.rid)===String(m.actorId)&&active(n));const u=unitOf(m);if(n&&u&&visible(u.g.position,n.g.position,24)){m.position={x:n.g.position.x,z:n.g.position.z};return n.g.position;}}
 if(m.actorId==='player'&&m.identified){const u=unitOf(m),p=at();if(u&&visible(u.g.position,p,30)){m.position={x:p.x,z:p.z};return p;}}
 return m.position;
}
function syncStore(){
 const s=store();if(loaded===s)return s;
 if(loaded){for(const c of calls)c.n.calling=false;calls.length=0;for(const v of vehicles.values())v.policeHold=0;vehicles.clear();assigned.clear()}
 loaded=s;
 // Legacy saves have mission timestamps but no dispatch clock. Never seed
 // response deadlines from the accelerated day/night clock.
 now=Number.isFinite(s.clock)&&s.clock>=0?s.clock:Math.max(0,...all().flatMap(m=>[m.createdAt,m.updatedAt].filter(Number.isFinite)));
 s.clock=now;lastCharge='';identified=false;
 for(const m of all())if(!finished(m)&&m.state!=='incident'){m.lastUnitId=m.unitId||m.lastUnitId||null;m.unitId=null;transition(m,'reported','queue-restored');if(m.actorId==='player'&&m.kind==='crime'&&m.identified){lastCharge=m.charge;identified=true}}
 return s;
}
function incident({kind='incident',charge,actorId=null,position,stars=1,violent=false,amount=30,vehicleId=null,vehicle}={}){
 syncStore();if(!position||!Number.isFinite(position.x)||!Number.isFinite(position.z))return null;
 const duplicate=all().find(m=>!finished(m)&&m.kind===kind&&m.actorId===actorId&&m.charge===(charge||kind)&&dist(m.position,position)<40);if(duplicate){if(vehicle)vehicles.set(duplicate.id,vehicle);return duplicate;}
 if(all().filter(m=>!finished(m)).length>=24)return null;
 const s=store(),m={id:++s.seq,kind,charge:charge||kind,actorId,position:{x:position.x,z:position.z},stars,violent,amount,vehicleId,identified:false,state:'incident',createdAt:now,updatedAt:now,history:[{state:'incident',at:now}]};
 s.missions.push(m);if(vehicle)vehicles.set(m.id,vehicle);trim();G.events?.emit('law-mission',{missionId:m.id,kind,actorId,state:'incident',position:m.position});return m;
}
function report(m,known,reporter){if(!m||m.state!=='incident')return m;m.identified=!!known&&m.actorId!=null;m.reporter=reporter;transition(m,'reported');
 if(m.actorId==='player'&&m.kind==='crime'){if(m.identified){lastCharge=m.charge;applyConfirmed?.(m.stars,m.charge,m.violent,m.position);if(G.s.record){G.s.record.push({why:m.charge,level:m.stars>1?'felony':'misdemeanor',day:Math.floor((G.s.clock||0)/1440)});if(G.s.record.length>40)G.s.record.shift()}}else if(!G.wanted)G.zone={...m.position,r:34};if(typeof save==='function')save();}
 return m;
}
function assign(m){const u=units().filter(x=>!missionFor(x.u)).sort((a,b)=>dist(a.u.g.position,m.position)-dist(b.u.g.position,m.position))[0];if(!u)return;
 m.unitId=u.id;m.assignedAt=now;transition(m,'assigned');}
function end(m,state='resolved',reason='completed'){const v=vehicleOf(m);if(v)v.policeHold=0;vehicles.delete(m.id);m.lastUnitId=m.unitId||m.lastUnitId||null;m.unitId=null;transition(m,state,reason);trim();}
function advance(m,dt){
 if(finished(m))return;
 if(now-m.createdAt>150){end(m,'expired','time-limit');return}
 if(m.state==='incident'){if(now-m.createdAt>12&&!calls.some(c=>c.m===m))end(m,'cancelled','unreported');return}
 if(m.state==='reported'){assign(m);return}
 if(m.state==='assigned'){transition(m,'travel');return}
 const u=unitOf(m);if(!u){m.unitId=null;transition(m,'reported','unit-unavailable');return}
 const p=target(m),d=dist(u.g.position,p);
 if(m.kind==='traffic'&&d<18){const v=vehicleOf(m);if(v)v.policeHold=2}
 if(m.state==='travel'&&d<6){m.arrivedAt=now;transition(m,'arrived');return}
 if(m.state!=='arrived')return;
 if(d>12){transition(m,'travel','target-moved');return}
 if(m.kind==='traffic'){
  const v=vehicleOf(m);if(v&&(!visible(u.g.position,v.g.position,12))){if(now-m.arrivedAt>6)end(m,'resolved','vehicle-not-found');return}if(v&&Math.max(Math.abs(v.v||0),Math.abs(v.roll||0))>=3)return;
  if(!v&&m.vehicleId!=null){end(m,'resolved','vehicle-not-found');return}if(m.actorId==='player'){if(document.getElementById('panel').hidden&&G.court?.offerCitation(m.charge,m.amount))end(m);else if(now-m.arrivedAt>15)end(m,'expired','contact-unavailable');}
  else if(m.actorId!=null){G.court?.issue(m.actorId,m.charge,m.amount);G.events?.emit('npc-police-stop',{actorId:m.actorId,officerId:u.rid??u.driverRecord?.id,charge:m.charge});end(m,'resolved','citation-issued');}
  else end(m,'resolved','checked-scene');
 }else if(m.actorId==='player'&&m.kind==='crime'&&m.identified){
  if(!G.wanted){end(m,'resolved','search-ended');return}
  if(!m.violent&&m.stars===1&&!G.car&&!G.ride&&visible(u.g.position,at(),8)&&document.getElementById('panel').hidden&&G.court?.offerCitation(m.charge,m.amount||50))end(m,'resolved','citation-issued');
  else if(G.handsUp&&!G.car&&!G.ride){G.handsUp=false;G.busted?.('You surrendered.');end(m,'resolved','surrendered')}
  else if(now-m.arrivedAt>30&&!visible(u.g.position,at(),30))end(m,'resolved','searched-scene');
 }else {
  const n=(G.people||[]).find(n=>String(n.rid)===String(m.actorId)&&active(n));
  if(n&&visible(u.g.position,n.g.position,12)){n.angry=false;n.wait=10;G.events?.emit('npc-police-contact',{actorId:m.actorId,officerId:u.rid??u.driverRecord?.id,missionId:m.id});end(m,'resolved','contact-completed')}
  else if(now-m.arrivedAt>3)end(m,'resolved','scene-checked');
 }
}
function onTraffic(e){const vehicle=e.vehicle||(G.cars||[]).find(c=>c.trafficId===e.vehicleId),passenger=!!vehicle&&G.ride===vehicle;const actorId=vehicle?(G.car===vehicle&&!passenger?'player':vehicle.driverRecord?.id??(e.driverId==='player'?null:e.driverId)):e.playerDriver===true&&e.playerResponsible!==false?'player':e.driverId==='player'?null:e.driverId;
 const valid=actorId==='player'||G.population?.records?.some(r=>String(r.id)===String(actorId))||(!G.population&&actorId!=null);const m=incident({kind:'traffic',charge:String(e.kind||'Traffic infraction'),actorId:valid?actorId:null,position:e.position||{x:e.x,z:e.z},amount:e.amount||30,vehicleId:e.vehicleId,vehicle});if(m)report(m,valid,'traffic-report');return m;}
function onNpc(e){const actorId=e.actorId??e.attacker?.rid??null;const m=incident({kind:'npc',charge:String(e.kind||'assault'),actorId,position:e.position,stars:1});if(m)report(m,actorId!=null,'resident-report');return m;}
G.crime=(stars=1,why='',violent=false,pos)=>{
 const p=pos||at(),m=incident({kind:'crime',charge:why,actorId:'player',position:p,stars,violent,amount:50});if(!m||m.state!=='incident')return;
 if(policeNear(p)){report(m,true,'officer-eye');return}
 if(calls.some(c=>c.m===m))return;const witnesses=(G.people||[]).filter(n=>!n.cop&&!n.inVehicle&&!n.angry&&active(n)&&visible(n.g.position,p,28));
 for(const n of witnesses){if(calls.some(c=>c.n===n)||Math.random()>.48)continue;calls.push({n,m,left:3,known:Math.random()<.65});n.calling=true;n.callInterrupted=false;break}
};
G.dispatch={assigned,calls,missionFor,targetFor:u=>{const m=missionFor(u);return m?target(m):null},onTraffic,onNpc,get missions(){return all()},get identified(){return identified},get lastCharge(){return lastCharge},get arrived(){return all().filter(m=>m.actorId==='player'&&m.kind==='crime'&&m.state==='arrived').length},get capacity(){return cops.length},get eta(){return null}};
G.hooks.push(dt=>{
 if(!G.playing)return;
 const s=syncStore();now+=dt;s.clock=now;
 if(!bound&&G.events?.on){bound=true;G.events.on('traffic-incident',onTraffic);G.events.on('trafficIncident',onTraffic);G.events.on('npc-incident',onNpc);G.events.on('assault',onNpc);}
 for(let i=calls.length-1;i>=0;i--){const c=calls[i];if(!active(c.n)||c.n.angry||c.n.callInterrupted){c.n.calling=false;calls.splice(i,1);end(c.m,'cancelled','witness-interrupted');continue}
  if(c.n.g.arms)c.n.g.arms[1].rotation.x=-1.65;
  if((c.left-=dt)<=0){c.n.calling=false;calls.splice(i,1);report(c.m,c.known,c.n.rid??'witness');say('📻 Dispatch: an incident was reported.',2)}}
 for(const m of all())advance(m,dt);
 assigned.clear();const wanted=all().filter(m=>!finished(m)&&m.kind==='crime'&&m.actorId==='player'&&m.state!=='incident');identified=wanted.some(m=>m.identified);for(const m of wanted){const u=unitOf(m);if(u)assigned.add(u)}
 if(!wanted.length){G.zone=null;G.wanted=0;}else if(!G.zone){const m=wanted.find(m=>m.identified)||wanted[0];G.zone={...m.position,r:m.identified?34+11*m.stars:34};}
});
