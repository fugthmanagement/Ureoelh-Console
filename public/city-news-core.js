// Public fictional reports are a separate save ledger, never legal evidence.
// Templates tell only the observed/reported category, place/date and a generic
// subject unless an explicitly public, verified identity is supplied.
import {calendarAt} from './city-calendar.js?v=325';
export const NEWS_TEMPLATES=Object.freeze({
collision:[
'A road collision involving {subject} was reported in {place} on {date}. The circumstances remain unclear.',
'We have a traffic report from {place}, dated {date}. A collision involving {subject} was recorded.',
'Our transport desk has received a report of a collision in {place} on {date}. {Subject} was involved; details are pending.',
'In the {place} area on {date}, a collision involving {subject} interrupted ordinary road activity. No further facts have been released.',
'A road incident in {place} was recorded on {date}. The collision involves {subject}; we are not assigning blame.',
'Traffic desks are following a reported collision involving {subject} in {place} on {date}.',
'Our local update for {date}: a collision involving {subject} was reported around {place}.',
'Drivers in {place} may have encountered a disruption on {date}. A reported collision involved {subject}.',
'The newsroom has a dated report from {place}: on {date}, {subject} was involved in a road collision.',
'We are noting a collision report from {place} on {date}. It involves {subject}; no cause has been confirmed.'],
pedestrian:[
'A pedestrian incident involving {subject} was reported in {place} on {date}. No medical outcome is confirmed.',
'Our traffic desk received a pedestrian incident report from {place}, dated {date}. It involves {subject}.',
'In {place}, a report concerning {subject} and a pedestrian incident was recorded on {date}.',
'An incident involving {subject} on foot was reported around {place} on {date}. Details remain limited.',
'The {date} local update for {place} includes a pedestrian incident involving {subject}.',
'A pedestrian report involving {subject} has reached our desk from {place}; its date is {date}.',
'We have a preliminary report concerning {subject} in {place} on {date}. It concerns a pedestrian incident, not a confirmed outcome.',
'An on-foot resident incident was noted in {place} on {date}. {Subject} is the reported subject.',
'From {place} on {date}, a pedestrian incident involving {subject} is on the community desk.',
'Please treat the pedestrian incident reported in {place} on {date} as preliminary. It involves {subject}.'],
fire:[
'Fire services received a request in {place} on {date}. The report concerns {subject}.',
'The public safety desk has a fire call from {place}, dated {date}, involving {subject}.',
'A fire-related request for assistance was recorded in {place} on {date}, concerning {subject}.',
'Crews received a report involving {subject} around {place} on {date}. No cause is confirmed.',
'In {place}, fire services received a call about {subject} on {date}. We have no further official details.',
'Our {date} community update includes a fire-service call in {place} concerning {subject}.',
'A fire response was requested for {subject} in {place} on {date}; the outcome remains unconfirmed.',
'From {place} on {date}, the newsroom has received a report of a fire-service request concerning {subject}.',
'A report to fire services in {place} was logged on {date}. It concerns {subject}, and details are pending.',
'Local public-safety updates for {date} include a fire call concerning {subject} in {place}.'],
medical:[
'Medical assistance was requested for {subject} in {place} on {date}. No patient outcome has been announced.',
'A medical-response request concerning {subject} was reported in {place} on {date}.',
'The health desk notes a call for {subject} in {place}, dated {date}. Personal details remain private.',
'A report concerning {subject} reached medical responders in {place} on {date}; no diagnosis is confirmed.',
'Our {date} bulletin from {place} includes a request for medical assistance for {subject}.',
'Medical responders received a call for {subject} in {place} on {date}. The newsroom does not know the outcome.',
'A public report from {place} describes a medical-assistance request involving {subject} on {date}.',
'One medical-service call concerning {subject} was recorded in {place} on {date}.',
'In {place}, a request for medical help for {subject} was reported on {date}. We have no further public information.',
'We can confirm a request was reported regarding {subject} in {place} on {date}, not its outcome.'],
law:[
'A reported incident involving {subject} in {place} on {date} has reached local police. No responsibility has been established.',
'The public safety desk notes a police report from {place} on {date}, concerning {subject}.',
'Local police received an incident report involving {subject} in {place} on {date}. This is not a finding of guilt.',
'A police-service report from {place} on {date} concerns {subject}; details are still being reviewed.',
'Our {date} briefing includes a reported incident in {place} concerning {subject}. Authorities have not announced conclusions.',
'From {place} on {date}, police received a report regarding {subject}. The information is preliminary.',
'The newsroom has a reported case event in {place} on {date}, involving {subject}; no conclusion is public.',
'An incident report concerning {subject} was received in {place} on {date}. The report itself is not proof of an offense.',
'Local police activity was reported in {place} on {date}. It concerns {subject}, and no further facts are public.',
'A report involving {subject} in {place} on {date} has been received by police; the details remain under review.'],
custody:[
'Police reported a detention in {place} on {date} involving {subject}. A detention does not establish guilt.',
'The public safety desk has a detention report concerning {subject} in {place}, dated {date}.',
'In {place} on {date}, authorities reported taking {subject} into custody. Charges or outcomes are not confirmed here.',
'A police custody event concerning {subject} was reported in {place} on {date}.',
'The {date} bulletin for {place} includes a reported detention of {subject}; no judgment has been announced.',
'Our newsroom has a custody report from {place}: on {date}, {subject} was detained. Further facts are limited.',
'We are following a recorded detention concerning {subject} in {place} on {date}. No conclusion should be drawn.',
'Local officers reported a contact resulting in detention of {subject} in {place} on {date}.',
'A detention report concerning {subject} reached our desk from {place} on {date}. It is not a verdict.',
'On {date}, police reported a detention involving {subject} in {place}. Subsequent proceedings are not confirmed.'],
activity:[
'Our community desk recorded street activity involving {subject} in {place} on {date}.',
'From {place} on {date}: a neighborhood activity report involving {subject} reached our desk.',
'In {place}, public activity involving {subject} was noted on {date}.',
'The local roundup for {date} includes community activity around {place}, involving {subject}.',
'Our neighborhood desk heard about public activity involving {subject} in {place} on {date}.',
'A community event was reported around {place} on {date}, concerning {subject}.',
'Street activity involving {subject} was noted in {place} on {date}; no further details were reported.',
'A local scene involving {subject} was recorded in {place}, dated {date}.',
'Community reports from {place} on {date} included activity involving {subject}.',
'Here is a local note from {place} on {date}: public activity involving {subject} was noted.'],
rumor:[
'Unconfirmed witness rumor from {place}, dated {date}: some reports suggest {subject} may not have survived. No death or identity has been verified.',
'A witness account from {place} on {date} has prompted speculation about {subject}. The claim of a death is unverified.',
'Listeners should treat reports about {subject} in {place} on {date} as rumor. A witness described an apparent death, but there is no verified death.',
'From {place} on {date}, an unconfirmed witness report concerning {subject} has circulated. Identity and survival are not established.',
'Our newsroom cannot verify speculation concerning {subject} in {place} on {date}; a reported apparent death is not a confirmed fatality.',
'A rumor involving {subject} arose from a witness report in {place} on {date}. Officials have not confirmed a death or identity.',
'An apparent-death account involving {subject} was reported by a witness in {place} on {date}. It remains unconfirmed.',
'We distinguish witness impressions from findings. A rumor concerning {subject} in {place} on {date} suggests a death, but it is not verified.',
'Speculation is circulating about {subject} following a witness report in {place} on {date}. No verified death has been announced.',
'A preliminary witness account from {place}, dated {date}, raised concern that {subject} may have died. That impression is unconfirmed.'],
caseupdate:[
'A public case update concerning {subject} was reported in {place} on {date}. This update does not establish guilt.',
'On {date}, an official update reached our desk regarding {subject} in {place}; we have no further findings.',
'Local authorities released a case-status update concerning {subject} in {place} on {date}.',
'Our {date} report from {place} notes a recorded change in case status concerning {subject}.',
'A confirmed administrative update involving {subject} in {place} was reported on {date}; the underlying facts remain separate.',
'The public desk received a case update for {subject} in {place} on {date}. This is a procedural report.',
'A public case-status report dated {date} concerns {subject} in {place}. It is not a judgment.',
'Authorities have issued an update concerning {subject} in {place} on {date}. No further public conclusion is given.',
'An official case update about {subject} in {place}, dated {date}, has been recorded.',
'The {place} desk has an updated public record concerning {subject} on {date}. A case update is not proof of wrongdoing.'],
correction:[
'A publicly verified update from {place} on {date} confirms {subject} was seen alive. Earlier apparent-death rumors were not verified.',
'The newsroom is correcting an earlier unconfirmed impression: {subject} was publicly confirmed alive in {place} on {date}.',
'An update from {place}, dated {date}, records {subject} being verified alive. The original rumor was never a confirmed death.',
'Publicly verified information concerning {subject} in {place} on {date} contradicts the earlier unconfirmed appearance of death.',
'We have a correction from {place} on {date}: {subject} was publicly verified alive. Earlier reports were speculation.',
'The latest public report from {place} on {date} establishes that {subject} was seen alive, not that an earlier death occurred.',
'A verified public sighting of {subject} in {place} on {date} has clarified an earlier unconfirmed report.',
'The {date} update from {place} records {subject} as publicly seen alive. Earlier rumor remains an unverified account.',
'The newsroom can now report a public verified correction about {subject} in {place} on {date}: the subject was seen alive.',
'A new verified public report in {place} on {date} concerns {subject} being seen alive; previous apparent-death speculation was not confirmed.']
});
// Extra fictional rumor templates do not replace the original 100.
export const MISTAKEN_TEMPLATES=Object.freeze([
 'An unverified name has circulated following a road collision in {place} on {date}: {Subject}. The report may be mistaken. We do not know who was involved.',
 'A mistaken identification may be circulating in {place} on {date}. Some accounts mention {subject}, but that name is not verified and does not establish involvement.',
 'Our desk has heard an uncertain identification after the collision in {place} on {date}: {subject}. We caution listeners that this is gossip, not a finding.',
 'A rumor naming {subject} in connection with the {date} traffic report from {place} may be a mix-up. We have no verified identity or responsibility.',
 'The name {subject} has appeared in an unconfirmed community account around {place} on {date}. This is not evidence that the person was involved.'
]);
export const MISTAKEN_APPARENT_TEMPLATES=Object.freeze([
 'An unverified name has circulated after a witness described an apparent death in {place} on {date}: {Subject}. No identity or death has been verified. This may be a mix-up.',
 'A rumor from {place} on {date} mentions {subject} after an apparent-death account. The name may be mistaken and survival is not established.',
 'Our desk cannot verify a witness rumor naming {subject} in {place} on {date}. Neither the identity nor any fatality is confirmed.',
 'Listeners should treat the name {subject} in the apparent-death rumor from {place} on {date} as speculation. No death or identity has been verified.',
 'A possible mistaken identity has reached the community desk: {subject}, in {place} on {date}. The underlying apparent-death account was unconfirmed.'
]);
const linesFor=kind=>kind==='mistaken'?MISTAKEN_TEMPLATES:kind==='mistaken-apparent'?MISTAKEN_APPARENT_TEMPLATES:NEWS_TEMPLATES[kind];
const DAY=960,MAX_STORIES=48,MAX_SEEN=240,RECENT_DAYS=3,MAX_AGE_DAYS=4;
const safeText=(x,max=80)=>String(x||'').replace(/[<>\u0000-\u001f]/g,' ').trim().slice(0,max);
const defaults={collision:'a motorist',pedestrian:'a pedestrian',fire:'a local incident',medical:'a person requiring assistance',law:'a person',custody:'a resident',activity:'local residents',rumor:'an unidentified person',caseupdate:'a local case',correction:'the person in the earlier report'};
const priority={rumor:5,correction:6,caseupdate:4,fire:3,medical:3,custody:3,law:2,collision:2,pedestrian:2,activity:1,mistaken:4,'mistaken-apparent':4};
export function newsState(s){const q=s.publicNews??={v:1,serial:0,stories:[],seen:[],templates:{}};q.stories=Array.isArray(q.stories)?q.stories.slice(0,MAX_STORIES):[];q.seen=Array.isArray(q.seen)?q.seen.slice(-MAX_SEEN):[];q.templates=q.templates&&typeof q.templates==='object'?q.templates:{};return q}
function qualify(type,e){
 if(type==='traffic-incident'&&['collision','collision-cluster'].includes(e.kind))return 'collision';
 if(type==='traffic-incident'&&e.kind==='pedestrian-collision')return 'pedestrian';
 if(type==='emergency-call'&&e.state==='reported')return e.service==='Fire'?'fire':e.service==='EMS'?'medical':null;
 if(type==='law-mission'&&e.state==='reported'&&!e.reason)return 'law';
 if(type==='npc-police-custody'&&e.state==='detained-at-scene')return 'custody';
 if(type==='world-activity'&&e.state==='nearby')return 'activity';
 if(type==='player-apparent-death'&&e.publicStatus==='unconfirmed-apparent-death'&&e.verifiedDeath===false&&e.witnessIds?.length)return 'rumor';
 if(type==='public-case-update'&&e.publiclyReleased===true&&e.caseId!=null)return 'caseupdate';
 if(['player-public-sighting','player-recovered'].includes(type)&&e.publiclyObserved===true&&e.identityStatus==='verified-public'&&e.witnessIds?.length&&e.verifiedDeath===false&&e.recovered===true)return 'correction';
 return null;
}
const dateLabel=c=>new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(c.year,c.month-1,c.day)));
export function recordPublicIncident(s,type,event,place,{calendar=calendarAt(s.clock),publicPlace=true}={}){
 const e=event||{},kind=qualify(type,e);if(!kind||!publicPlace)return null;
 // Do not reveal an interior/hospital recovery location, or promote a private
 // identity/case observation into public evidence. A rumor is never a death.
 const loc=safeText(place||'Maverick County'),p=e.position||e,clock=Math.max(0,Number(s.clock)||0),q=newsState(s);
 const ref=safeText(e.eventId??e.missionId??e.caseId??'',70),sourceKey=ref?type+':'+ref+':'+kind:null;
 const cluster=kind+':'+loc+':'+Math.round((p.x||0)/35)+':'+Math.round((p.z||0)/35);
 if(sourceKey&&q.seen.some(a=>a.key===sourceKey))return null;
 if(!sourceKey&&q.stories.some(x=>x.cluster===cluster&&Math.abs(clock-x.gameClock)<55))return null;
 if(kind==='correction'&&!q.stories.some(x=>x.kind==='rumor'&&Math.abs(clock-x.gameClock)<=MAX_AGE_DAYS*DAY))return null;
 const allowIdentity=kind!=='rumor'&&e.identityStatus==='verified-public'&&e.publicName&&e.publiclyReleased===true,subject=allowIdentity?safeText(e.publicName):defaults[kind];
 const row={bulletinId:'bulletin-'+(++q.serial),kind,where:loc,subject,sourceRef:ref||null,caseId:e.publiclyReleased===true&&e.caseId!=null?safeText(e.caseId):null,gameClock:clock,dayIndex:calendar.dayIndex,dateKey:calendar.dateKey,date:dateLabel(calendar),status:kind==='rumor'?'unconfirmed-rumor':kind==='correction'||kind==='caseupdate'||kind==='custody'?'official-update':'reported',provenance:'public-report',confirmedDeath:false,cluster,actor:'Nia Vale',aired:false};
 q.stories.unshift(row);q.stories.splice(MAX_STORIES);if(sourceKey){q.seen.push({key:sourceKey,clock});q.seen.splice(0,Math.max(0,q.seen.length-MAX_SEEN))}
 return {...row};
}
// Separate authored in-game misunderstanding: only a living fictional witness
// of a recorded public collision or witnessed apparent-death episode can be named. No guilt, suspect, warrant,
// case, injury, death, or evidence state is created or changed.
export function recordMistakenRumor(s,story,fact,residents,{calendar=calendarAt(s.clock)}={}){
 const q=newsState(s),clock=Math.max(0,Number(s.clock)||0),serial=Number(story?.bulletinId?.split('-')[1]);
 const apparent=story?.kind==='rumor',episode=apparent&&s.apparentDeath?.episodes?.find(ep=>ep.eventId===story.sourceRef&&ep.publicStatus==='unconfirmed-apparent-death'&&ep.verifiedDeath===false);
 if(!story||!['collision','rumor'].includes(story.kind)||!story.sourceRef||serial%5!==0||!q.stories.some(r=>r.bulletinId===story.bulletinId&&r.kind===story.kind))return null;
 if(apparent){if(!episode||!episode.witnessIds?.length)return null;fact={kind:'apparent-death',key:'apparent:'+story.sourceRef,witnesses:episode.witnessIds,participants:[{id:'player'}]}}
 if(!fact||(!apparent&&(fact.kind!=='collision'||fact.key!=='traffic:'+story.sourceRef))||!Array.isArray(fact.witnesses)||!Array.isArray(fact.participants))return null;
 if(Number.isFinite(q.lastMistakenAt)&&clock-q.lastMistakenAt<DAY||q.seen.some(x=>x.key==='mistaken:'+story.bulletinId))return null;
 const history=Array.isArray(q.mistakenResidents)?q.mistakenResidents:[],eligible=(Array.isArray(residents)?residents:[]).filter(r=>Number.isInteger(r?.id)&&r.id>=0&&r.id<424&&r.role==='civilian'&&r.living===true&&safeText(r.name)&&fact.witnesses.includes(r.id)&&!fact.participants.some(p=>p.id===r.id)&&!history.some(x=>x.id===r.id&&clock-x.clock<4*DAY)).sort((a,b)=>a.id-b.id);
 if(!eligible.length)return null;const who=eligible[serial%eligible.length],row={bulletinId:'bulletin-'+(++q.serial),kind:apparent?'mistaken-apparent':'mistaken',where:story.where,subject:safeText(who.name),subjectResidentId:who.id,sourceRef:story.sourceRef,caseId:null,gameClock:clock,dayIndex:calendar.dayIndex,dateKey:calendar.dateKey,date:dateLabel(calendar),status:'unconfirmed-rumor',provenance:'public-report',confirmedDeath:false,cluster:'mistaken:'+story.bulletinId,actor:'Nia Vale',aired:false};
 q.stories.unshift(row);q.stories.splice(MAX_STORIES);q.seen.push({key:'mistaken:'+story.bulletinId,clock});q.seen.splice(0,Math.max(0,q.seen.length-MAX_SEEN));q.lastMistakenAt=clock;q.mistakenResidents=[...history.filter(x=>x.id!==who.id),{id:who.id,clock}].slice(-32);return {...row};
}
export function mistakenFor(s,id){const r=newsState(s).stories.find(r=>['mistaken','mistaken-apparent'].includes(r.kind)&&r.aired&&r.subjectResidentId===id);return r?publicView(r):null}
const fill=(template,row)=>template.replace(/\{(place|date|subject|Subject)\}/g,(_,k)=>k==='place'?row.where:k==='date'?row.date:k==='Subject'?row.subject.charAt(0).toUpperCase()+row.subject.slice(1):row.subject);
export function selectBulletin(s,{calendar=calendarAt(s.clock)}={}){
 const q=newsState(s),clock=Math.max(0,Number(s.clock)||0),day=calendar.dayIndex;
 const candidates=q.stories.filter(r=>!r.aired&&clock-r.gameClock>=0&&clock-r.gameClock<=MAX_AGE_DAYS*DAY).sort((a,b)=>(priority[b.kind]||0)-(priority[a.kind]||0)||b.gameClock-a.gameClock||Number(b.bulletinId.split('-')[1])-Number(a.bulletinId.split('-')[1]));
 for(const row of candidates){const lines=linesFor(row.kind);if(!lines)continue;const start=(Number(row.bulletinId.split('-')[1])||0)%lines.length;let k=-1;
  for(let i=0;i<lines.length;i++){const index=(start+i)%lines.length,last=q.templates[row.kind+':'+index];if(last==null||day-last>=RECENT_DAYS){k=index;break}}
  if(k<0)continue;
  // Reserve without marking the report public until playback actually finishes.
  const templateId=row.kind+':'+k,text=fill(lines[k],row);return {...row,templateId,text,asset:'news-event-'+row.kind};
 }
 return null;
}
export function markBulletinAired(s,bulletin,{calendar=calendarAt(s.clock)}={}){
 const q=newsState(s),r=q.stories.find(x=>x.bulletinId===bulletin?.bulletinId);if(!r||r.aired||!linesFor(r.kind))return null;
 const k=Number(bulletin.templateId?.split(':')[1]);if(!Number.isInteger(k)||!linesFor(r.kind)[k]||bulletin.templateId!==r.kind+':'+k)return null;
 const last=q.templates[bulletin.templateId];if(last!=null&&calendar.dayIndex-last<RECENT_DAYS)return null;
 r.aired=true;r.airedClock=Math.max(0,Number(s.clock)||0);r.templateId=bulletin.templateId;r.text=fill(linesFor(r.kind)[k],r);q.templates[r.templateId]=calendar.dayIndex;return publicView(r);
}
const opaqueRef=x=>{if(!x)return null;let h=2166136261;for(const c of String(x)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return 'ref-'+(h>>>0).toString(36)};
const publicView=r=>({bulletinId:r.bulletinId,kind:r.kind,where:r.where,subject:r.subject,sourceRef:opaqueRef(r.sourceRef),caseId:r.caseId,gameClock:r.gameClock,dateKey:r.dateKey,date:r.date,status:r.status,provenance:'public-report',confirmedDeath:false,actor:r.actor,aired:!!r.aired,airedClock:r.airedClock,templateId:r.templateId,text:r.text||''});
export function publicRecent(s){return newsState(s).stories.filter(r=>r.aired).map(publicView)}
export function debugNews(s){return newsState(s).stories.map(publicView)}
