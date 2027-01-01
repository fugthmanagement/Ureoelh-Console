// Actual city events -> a bounded identity-indexed memory ledger. No time-based
// event generation: offscreen plans, denied transactions, and rumours are not facts.
import {G} from './city3d.js?v=325';
import {DISTRICT_CENTERS} from './city-population.js?v=325';
import {addFact,factsFor,factStore,dayAt,normalizedActor,validActor,describeFact,factTitle,archiveFact,significantFacts,memoryByKey,addHeardNews,relatedMemory,noticeMistaken} from './city-resident-facts-core.js?v=325';
const now=()=>Number(G.s.clock)||0,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const identity=id=>{id=normalizedActor(id);return id==='player'||id!==null&&G.population?.records?.[id]?id:null};
const role=(id,r)=>{id=identity(id);return id===null?[]:[{id,role:r}]};
const actual=id=>{id=identity(id);if(id==='player')return {id:'player',g:G.car?.g||G.ride?.g||G.hero};return id!==null&&(G.people||[]).find(n=>n.rid===id&&n.g?.parent&&G.population?.active?.get(id)===n.g)||null};
function positionOf(id){const a=actual(id);return a?.g?.position&&valid(a.g.position)&&!a.homeLifeHidden&&a.g.visible!==false?a.g.position:null}
function placeAt(p){if(!valid(p))return '';const district=G.worldDistrictAt?.(p.x,p.z);if(district?.name)return district.name;if(p.x>500)return 'an indoor location';let name='',d=Infinity;for(const [key,xy] of Object.entries(DISTRICT_CENTERS)){const k=Math.hypot(p.x-xy[0],p.z-xy[1]);if(k<d){d=k;name=key}}return name}
function witnessesAt(p,participants,radius=24){
 if(!valid(p))return [];const excluded=new Set(participants.map(x=>x.id)),w=[];
 for(const n of G.people||[]){if(!Number.isInteger(n.rid)||excluded.has(n.rid)||n.g?.parent!==G.scene||G.population?.active?.get(n.rid)!==n.g||!n.g.visible||n.dead||n.down||n.vehicle||n.homeLifeHidden||n.emergencyCase)continue;const q=n.g.position,d=dist(p,q);
  if(d<=radius&&Math.abs((q.y||0)-(p.y||0))<2.2&&G.los?.(q,p)!==false)w.push({id:n.rid,d})
 }
 return w.sort((a,b)=>a.d-b.d||a.id-b.id).slice(0,8).map(n=>n.id)
}
const row=(kind,key,ps,p,detail={},witnesses=null)=>addFact(G.s,{kind,key,at:now(),participants:ps,witnesses:witnesses??witnessesAt(p,ps,kind==='collision'||kind==='traffic'?17:27),place:placeAt(p),detail});
const bucket=(n=20)=>Math.floor(now()/n);
const findCase=(id,actor=null)=>G.court?.cases?.find(c=>Number(c.id)===Number(id)&&(actor==null||identity(c.actorId)===actor));
function record(type,e={}){
 if(!G.playing||!e)return null;migrate();
 if(type==='news-heard'){const actorIds=(e.actorIds||[]).map(identity).filter(id=>id!==null&&id!=='player');return addHeardNews(G.s,{...e,actorIds})}
 const actor=identity(e.actorId),p=valid(e.position)?e.position:positionOf(actor);
 if(['citation-issued','citation-paid','court-heard','court-missed'].includes(type)){
  if(actor===null||!Number.isFinite(Number(e.caseId)))return null;
  const c=findCase(e.caseId,actor),kind={'citation-issued':'ticket','citation-paid':'payment','court-heard':'hearing','court-missed':'missed'}[type];
  // A mailed camera notice/payment is an actual record, not a claim the
  // resident or any nearby actor witnessed the driving offence.
  return row(kind,'case:'+e.caseId+':'+kind,role(actor,'subject'),valid(c?.position)?c.position:null,{caseId:Number(e.caseId),charge:e.charge,amount:e.amount,source:e.source,state:e.state},[])
 }
 if(type==='traffic-incident'){
  if(!valid(p))return null;const kind=e.kind==='collision'?'collision':'traffic',ps=[...role(e.playerResponsible?'player':e.driverId,'driver'),...role(e.otherId,'other')];
  return row(kind,'traffic:'+(e.eventId||String(e.vehicleId)+':'+e.kind+':'+bucket()),ps,p,{event:e.kind})
 }
 if(type==='npc-encounter'){
  const ids=(Array.isArray(e.actors)?e.actors:[]).map(identity).filter(x=>x!==null),ps=ids.flatMap(id=>role(id,'participant')),first=ids.map(positionOf).find(valid);
  if(!e.id||ids.length<2)return null;
  if(e.kind==='conflict'){
   const key='fight:'+e.id,prior=factStore(G.s).rows.find(r=>r.key===key);
   if(e.state==='finished'&&prior){return addFact(G.s,{kind:'fight',key,at:now(),participants:ps,witnesses:[],detail:{outcome:e.reason,hits:e.hits}})}
   if(['fight','hit'].includes(e.state)&&valid(first))return row('fight',key,ps,first,{state:'confrontation',hits:e.hits});
  }
  if(e.kind==='conversation'&&e.state==='finished'&&e.reason==='completed'&&valid(first))return row('conversation','chat:'+e.id,ps,first,{outcome:e.reason},[]);
  return null
 }
 if(type==='assault'){const a=identity(e.attacker?.rid??e.attacker?.actorId??e.actorId),v=identity(e.victim?.rid??e.victim),ps=[...role(a,'attacker'),...role(v,'victim')];if(!valid(p))return null;return row('assault','assault:'+a+':'+v+':'+bucket(),ps,p,{source:'street'})}
 if(type==='npc-injury'||type==='combat-hit'||type==='hurt'){
  // Only a new serious/down event is worth storing; routine hits do not
  // flood the ledger. Original actorId in npc-injury is the injured NPC.
  const victim=identity(e.targetId??e.rid??e.actorId),source=e.damageSource||e.source;if(victim===null||!e.down&&type!=='hurt')return null;
  const attacker=source==='player'?'player':type==='combat-hit'?identity(e.actorId):null,spot=valid(e.position)?e.position:positionOf(victim)||e.g?.position,ps=[...role(victim,'victim'),...(attacker!==victim?role(attacker,'attacker'):[])];
  return row('injury','injury:'+victim+':'+bucket(),ps,spot,{source})
 }
 if(type==='law-mission'){
  if(!e.missionId)return null;
  if(e.state==='arrived'&&valid(p)){
   const actualPoint=positionOf(actor),ps=actor!==null&&valid(actualPoint)&&dist(actualPoint,p)<12&&Math.abs((actualPoint.y||0)-(p.y||0))<2.2&&G.los?.(actualPoint,p)!==false?role(actor,'subject'):[];
   return row('police','law:'+e.missionId+':response',ps,p,{state:'arrived'})
  }
  if(e.state==='travel'&&e.reason==='target-moved'){
   const q=positionOf(actor);if(valid(q))return row('pursuit','law:'+e.missionId+':moving',role(actor,'subject'),q,{state:'moving'});
  }
  return null
 }
 if(type==='npc-police-stop'||type==='npc-police-contact'){
  if(actor===null)return null;const q=positionOf(actor),ps=[...role(actor,'subject'),...role(e.officerId,'officer')];
  return row('police','contact:'+(e.missionId||actor+':'+e.officerId+':'+bucket()),ps,q,{charge:e.charge,state:'contact'})
 }
 if(type==='npc-witness'){
  if(actor===null)return null;const m=G.population.memory(actor),seen=m.lastIncident;
  if(!seen||Math.abs((seen.at??-999)-now())>2||!valid(seen))return null;
  return row('commotion','witness:'+e.kind+':'+Math.round(seen.x/5)+':'+Math.round(seen.z/5)+':'+bucket(),[],seen,{event:e.kind},[actor])
 }
 if(type==='emergency-call'){
  const call=G.s.card?.emergency?.calls?.find(c=>c.id===e.missionId);
  if(!call)return null;
  if(e.state==='arrived'&&valid(p))return row('emergency','emergency:'+call.id+':response',[],p,{service:call.service,state:e.state});
  const target=identity(call.actorId);if(e.state==='completed'&&target!==null&&call.severity!=='fatal')return row('emergency','emergency:'+call.id+':patient',role(target,'patient'),null,{service:call.service,state:e.state},[]);
  return null
 }
 if(actor===null)return null;
 if(type==='resident-work'){const b=G.businessDirectory?.byId?.get(e.businessId);return row('work','work:'+actor+':'+(e.taskId||bucket()),role(actor,'subject'),p,{business:b?.name||'',amount:e.amount},[])}
 if(type==='shopping'){const b=G.businessDirectory?.byId?.get(e.businessId);return row('shopping','shop:'+actor+':'+(e.taskId||bucket()),role(actor,'customer'),p,{business:b?.name||e.place||'',amount:e.amount??e.total},[])}
 if(type==='resident-meetup'&&e.meetupId){const ps=[...role(actor,'host'),...role(e.visitorId,'visitor')];return row('meeting','meet:'+e.meetupId,ps,e.location==='home'?null:p,{source:e.location},[])}
 if(type==='rain-touch')return row('rain','rain:'+actor+':'+dayAt(now()),role(actor,'subject'),p,{},[]);
 if(type==='photo-captured'&&identity(e.subjectId)!==null)return row('photo','photo:'+e.subjectId+':'+bucket(),[...role(e.subjectId,'subject'),...role(actor,'player')],p,{attitude:e.attitude},[]);
 if(type==='resident-light-gift')return row('lighter','light:'+actor+':'+bucket(),[...role(actor,'subject'),...role('player','partner')],p,{},[]);
 return null
}
let bound=false,archiveOwner=null;
function migrate(){if(archiveOwner===G.s)return;archiveOwner=G.s;for(const f of factStore(G.s).rows)archiveFact(G.s,f)}
function bind(){if(bound||!G.events?.on)return;bound=true;for(const type of ['citation-issued','citation-paid','court-heard','court-missed','traffic-incident','npc-encounter','assault','npc-injury','combat-hit','hurt','law-mission','npc-police-stop','npc-police-contact','npc-witness','emergency-call','resident-work','shopping','resident-meetup','rain-touch','photo-captured','resident-light-gift','news-heard'])G.events.on(type,e=>{try{record(type,e)}catch(err){console.debug('Skipped an unrecordable city fact',err?.message||err)}})}
if(document.readyState==='complete')bind();else window.addEventListener('load',bind,{once:true});G.hooks.push(()=>{if(G.playing&&!bound)bind()});
const nameFor=id=>id==='player'?'you':G.population?.records?.[id]?.name||'a resident';
// Old saves retain authoritative court and completed-task receipts. Use them
// directly on inquiry; no invented date or new attempt at an unfinished task.
function savedEvidence(id,topic,rows){
 const result=[],has=key=>rows.some(r=>r.key===key)||result.some(r=>r.key===key);
 if(['all','legal','today'].includes(topic))for(const c of G.court?.cases||[]){
  if(identity(c.actorId)!==id||!Number.isFinite(Number(c.id)))continue;const knownAt=Number.isFinite(c.issuedAt),at=knownAt?c.issuedAt:now();
  if(topic==='today'&&(!knownAt||dayAt(at)!==dayAt(now())))continue;const key='case:'+c.id+':ticket';if(has(key))continue;
  result.push({key,kind:'ticket',at,day:dayAt(at),participants:role(id,'subject'),witnesses:[],place:valid(c.position)?placeAt(c.position):'',detail:{caseId:c.id,charge:c.charge,amount:c.amt,source:c.source||(!knownAt?'legacy-docket':'record')}});
 }
 const m=G.population.memory(id);
 // Older releases stored witnessed-incident coordinates and personal hurt
 // memories directly on the resident. Preserve those proven observations
 // without upgrading an unknown incident into a specific crime or suspect.
 if(['all','incident','today'].includes(topic)){
  const seen=m.lastIncident;
  if(seen&&valid(seen)&&Number.isFinite(seen.at)&&(topic!=='today'||dayAt(seen.at)===dayAt(now()))&&dayAt(seen.at)>=dayAt(now())-4&&!rows.some(f=>['commotion','collision','traffic','fight','assault','police','pursuit'].includes(f.kind)&&Math.abs(f.at-seen.at)<20)){
   const key='saved-witness:'+id+':'+Math.floor(seen.at/20);result.push({key,kind:'commotion',at:seen.at,day:dayAt(seen.at),participants:[],witnesses:[id],place:placeAt(seen),detail:{event:seen.kind}})
  }
  for(const e of Array.isArray(m.events)?m.events:[])if(['hurt-by-player','hurt-in-city'].includes(e.kind)&&Number.isFinite(e.at)&&(topic!=='today'||dayAt(e.at)===dayAt(now()))&&dayAt(e.at)>=dayAt(now())-4&&!rows.some(f=>f.kind==='injury'&&Math.abs(f.at-e.at)<20)){
   const key='saved-injury:'+id+':'+Math.floor(e.at/20);if(has(key))continue;result.push({key,kind:'injury',at:e.at,day:dayAt(e.at),participants:[...role(id,'victim'),...(e.kind==='hurt-by-player'?role('player','attacker'):[])],witnesses:[],place:'',detail:{source:e.kind==='hurt-by-player'?'player':'world'}})
  }
 }
 if(['all','today'].includes(topic)){for(const task of [m.actorTask,m.lastActorTask]){
  if(!task||task.phase!=='completed'||!Number.isFinite(task.endedAt)||!['work-credited','purchase'].includes(task.outcome)||topic==='today'&&dayAt(task.endedAt)!==dayAt(now()))continue;
  const kind=task.outcome==='purchase'?'shopping':'work',key=(kind==='shopping'?'shop':'work')+':'+id+':'+task.id;if(has(key))continue;result.push({key,kind,at:task.endedAt,day:dayAt(task.endedAt),participants:role(id,'subject'),witnesses:[],place:'',detail:{}})
 }}
 return result
}
function knownIds(id){const m=G.population.memory(id),r=G.population.records[id],ids=Object.keys(m.relations||{}).map(Number).filter(x=>Number.isInteger(x)&&x!==id);for(const q of G.population.records)if(q.id!==id&&q.household===r.household)ids.push(q.id);return [...new Set(ids)]}
function get(id,topic='all'){
 bind();migrate();id=identity(id);if(id===null||id==='player')return [];if(topic==='memories'||topic==='news')return significantFacts(G.s,id,{topic,clock:now()});const rows=factsFor(G.s,id,{topic,clock:now(),limit:12}),saved=savedEvidence(id,topic,rows);return [...rows,...saved].sort((a,b)=>b.at-a.at||a.key.localeCompare(b.key)).slice(0,12)
}
function render(id,f){return describeFact(f,id,{nameFor,clock:now(),caseLookup:(caseId,actor)=>findCase(caseId,actor),knownIds:knownIds(id)})}
const memory=(id,key)=>memoryByKey(G.s,id,key,now()),related=(id,f)=>relatedMemory(G.s,id,f,knownIds(id),now());
G.residentFacts={get,render,knownIds,factTitle,bind,memory,related,noticeMistaken:id=>{if(identity(id)===null)return null;const row=G.news?.mistakenFor(id);return row?noticeMistaken(G.s,id,row):null},records:()=>factStore(G.s).rows.slice()};
export {get,render,knownIds,factTitle,bind};
