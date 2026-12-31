// Compact save-local facts; one shared event has real participants and witnesses.
// Dialogues render these records on demand, never create unseen incidents.
export const FACT_LIMITS=Object.freeze({total:240,days:5,perResidentDay:12,participants:6,witnesses:8});
const kinds=new Set(['collision','traffic','fight','assault','injury','police','pursuit','ticket','payment','hearing','missed','emergency','work','shopping','meeting','conversation','rain','photo','lighter','commotion','news','mistaken']);
const priority={collision:4,traffic:3,fight:4,assault:4,injury:4,police:4,pursuit:4,ticket:5,payment:5,hearing:5,missed:5,emergency:4,work:2,shopping:2,meeting:3,conversation:1,rain:0,photo:1,lighter:1,commotion:2,news:3,mistaken:3};
const t=(v,n=80)=>typeof v==='string'?v.trim().slice(0,n):'';
export const dayAt=c=>Math.floor((Math.max(0,Number(c)||0)+640)/960)+1;
export function validActor(id){return id==='player'||Number.isInteger(id)&&id>=0&&id<424}
export function normalizedActor(id){if(id==='player')return id;if(typeof id==='string'&&/^\d+$/.test(id))id=Number(id);return validActor(id)?id:null}
const roleSet=new Set(['subject','driver','other','participant','officer','patient','partner','customer','clerk','witness','visitor','host','player','victim','attacker','listener']);
const participants=p=>[...new Map((Array.isArray(p)?p:[]).flatMap(row=>{const id=normalizedActor(typeof row==='object'&&row?row.id:row),role=typeof row==='object'&&row?row.role:'participant';return id===null?[]:[[id,{id,role:roleSet.has(role)?role:'participant'}]]})).values()].slice(0,FACT_LIMITS.participants);
const witnesses=(ids,ps)=>[...new Set((Array.isArray(ids)?ids:[]).map(normalizedActor).filter(id=>id!==null&&!ps.some(p=>p.id===id)))].slice(0,FACT_LIMITS.witnesses);
function details(d={}){const o={};for(const k of ['charge','source','state','outcome','service','business','event','attitude']){const v=t(d[k],90);if(v)o[k]=v}for(const k of ['bulletinId','reportStatus','provenance']){const v=t(d[k],132);if(v)o[k]=v}const bulletin=t(d.bulletin,300);if(bulletin)o.bulletin=bulletin;for(const k of ['amount','caseId','hits'])if(Number.isFinite(d[k]))o[k]=Math.max(0,Math.round(d[k]));return o}
export function factStore(save){let s=save.residentFacts;if(!s||s.v!==1||!Array.isArray(s.rows))s=save.residentFacts={v:1,rows:[]};return s}
export function trimFacts(save,clock=save.clock){const s=factStore(save),day=dayAt(clock);s.rows=s.rows.filter(r=>r&&kinds.has(r.kind)&&r.day>=day-FACT_LIMITS.days+1&&r.day<=day&&typeof r.key==='string'&&Array.isArray(r.participants)&&Array.isArray(r.witnesses));while(s.rows.length>FACT_LIMITS.total){let oldest=0;for(let i=1;i<s.rows.length;i++){const a=s.rows[i],b=s.rows[oldest];if(priority[a.kind]<priority[b.kind]||priority[a.kind]===priority[b.kind]&&a.at<b.at)oldest=i}s.rows.splice(oldest,1)}return s}
export function addFact(save,input={}){
 const kind=input.kind,key=t(input.key,132),at=Math.max(0,Math.floor(Number(input.at??save.clock)||0));if(!kinds.has(kind)||!key)return null;
 const ps=participants(input.participants),ws=witnesses(input.witnesses,ps);if(!ps.length&&!ws.length)return null;
 const s=trimFacts(save,Math.max(Number(save.clock)||0,at)),existing=s.rows.find(r=>r.key===key);
 if(existing){if(existing.kind!==kind)return null;existing.participants=participants([...existing.participants,...ps]);existing.witnesses=witnesses([...existing.witnesses,...ws],existing.participants);Object.assign(existing.detail??={},details(input.detail));archiveFact(save,existing);return existing}
 const row={key,kind,at,day:dayAt(at),place:t(input.place,64),participants:ps,witnesses:ws,detail:details(input.detail)};s.rows.push(row);archiveFact(save,row);trimFacts(save,Math.max(Number(save.clock)||0,at));return row
}
export function roleOf(fact,id){const p=fact?.participants?.find(p=>p.id===id);return p?.role||(fact?.witnesses?.includes(id)?'witness':null)}
const incidentKinds=new Set(['collision','traffic','fight','assault','injury','police','pursuit','emergency','commotion']);
const legalKinds=new Set(['ticket','payment','hearing','missed']);
export function factsFor(save,id,{topic='all',clock=save.clock,limit=FACT_LIMITS.perResidentDay}={}){
 id=normalizedActor(id);if(id===null)return [];
 const day=dayAt(clock),rows=factStore(save).rows.filter(r=>r.day>=day-FACT_LIMITS.days+1&&r.day<=day&&roleOf(r,id)&&(!['incident','legal','today'].includes(topic)||(topic==='incident'?incidentKinds.has(r.kind):topic==='legal'?legalKinds.has(r.kind):r.day===day)))
 .sort((a,b)=>b.at-a.at||priority[b.kind]-priority[a.kind]||a.key.localeCompare(b.key));
 const daily=new Map();return rows.filter(r=>{const n=daily.get(r.day)||0;if(n>=FACT_LIMITS.perResidentDay)return false;daily.set(r.day,n+1);return true}).slice(0,Math.max(0,Math.min(30,limit)))
}
export function factTitle(f){return ({collision:'Road accident',traffic:'Traffic incident',fight:'Fight or argument',assault:'Assault',injury:'Injury',police:'Police response',pursuit:'Police activity',ticket:'Citation',payment:'Citation payment',hearing:'Court hearing',missed:'Missed court hearing',emergency:'Emergency response',work:'Work',shopping:'Shopping',meeting:'Meetup',conversation:'Conversation',rain:'Caught in rain',photo:'Photo encounter',lighter:'Lighter request',commotion:'Witnessed commotion',news:'Heard local news',mistaken:'Mistaken identification rumor'})[f.kind]||'Known event'}
function joinNames(names){return names.length>1?names.slice(0,-1).join(', ')+' and '+names.at(-1):names[0]||''}
const period=(f,clock)=>f.day===dayAt(clock)?'today':f.day===dayAt(clock)-1?'yesterday':'on day '+f.day;
const money=n=>Number.isFinite(n)?'$'+n:'';
export function describeFact(f,id,{nameFor=(id)=>id==='player'?'you':'a resident',clock=f.at,caseLookup=()=>null,knownIds=[]}={}){
 if(!roleOf(f,id))return null;const role=roleOf(f,id),d=f.detail||{},where=f.place?' around '+f.place:'',when=d.source==='legacy-docket'?'on my record':period(f,clock),seen=role==='witness';
 const related=f.participants.filter(p=>p.id!==id&&(!seen||knownIds.includes(p.id))).map(p=>nameFor(p.id)).filter(Boolean),others=joinNames(related),withOthers=others?' with '+others:'';
 const citation=d.caseId!=null?caseLookup(d.caseId,id):null,charge=citation?.charge||d.charge||'',amount=citation?.amt??d.amount;
 switch(f.kind){
  case 'collision':return seen?'I saw a road collision'+where+' '+when+'. I kept back; I cannot say who was at fault.':'I was involved in a road collision'+withOthers+where+' '+when+'. I cannot say who was at fault.';
  case 'traffic':return seen?'I noticed a traffic incident'+where+' '+when+'.':'I was involved in a traffic incident'+where+' '+when+'.';
  case 'fight':return seen?'I saw people get into a confrontation'+where+' '+when+'. I did not follow every detail.':'I got caught up in a confrontation'+withOthers+where+' '+when+'.'+(d.outcome==='police-separated'?' Officers separated us.':d.outcome==='separated-after-fight'?' We separated afterward.':'');
  case 'assault':return seen?'I witnessed an assault'+where+' '+when+'.':role==='victim'?'I was assaulted'+(others?' by '+others:'')+where+' '+when+'.':'I was involved in an assault'+withOthers+where+' '+when+'.';
  case 'injury':return seen?'I saw someone get hurt'+where+' '+when+'.':'I was hurt'+where+' '+when+'.'+(d.source==='player'?' You were involved.':'');
  case 'police':return seen?'I saw officers respond'+where+' '+when+'. I do not know the full case.':role==='officer'?'I was part of a police response'+where+' '+when+'.':'Officers were involved in a situation concerning me'+where+' '+when+'.';
  case 'pursuit':return seen?'I saw a moving police response'+where+' '+when+'. I stayed out of the way.':'I was involved in a moving police response'+where+' '+when+'.';
  case 'ticket':return seen?'I saw a stop'+where+' '+when+', but I cannot speak to somebody else’s citation.':(d.source==='camera'?'I received a traffic camera notice':'I received a citation')+(charge?' for '+charge:'')+(d.caseId!=null?' (case #'+d.caseId+')':'')+' '+when+'.'+(amount!=null?' The amount is '+money(amount)+'.':'')+(citation?' '+(citation.paid?'It is paid.':citation.status==='warrant'?'The docket shows a warrant.':'It is still on my docket.'):'');
  case 'payment':return 'I paid my citation'+(d.caseId!=null?' on case #'+d.caseId:'')+' '+when+'.'+(citation&&citation.status==='scheduled'?' The hearing is still scheduled.':'');
  case 'hearing':return 'My court hearing'+(d.caseId!=null?' on case #'+d.caseId:'')+' took place '+when+'.';
  case 'missed':return 'I missed a court hearing'+(d.caseId!=null?' on case #'+d.caseId:'')+' '+when+'.'+(citation?' The docket currently says '+citation.status+'.':'');
  case 'emergency':return seen?'I saw emergency responders at a scene'+where+' '+when+'.':role==='patient'?'I was part of an emergency response'+where+' '+when+'.':'I saw an emergency response'+where+' '+when+'.';
  case 'work':return 'I completed a work stop'+(d.business?' at '+d.business:where)+' '+when+'.';
  case 'shopping':return 'I bought something'+(d.business?' at '+d.business:where)+' '+when+'.';
  case 'meeting':return 'I met up'+withOthers+' '+when+(d.source==='home'?' at home':where)+'.';
  case 'conversation':return 'I had a conversation'+withOthers+where+' '+when+'.';
  case 'rain':return 'I got caught in the rain'+where+' '+when+'.';
  case 'photo':return d.attitude==='pose'?'I posed for a picture '+when+'.':d.attitude==='avoid'||d.attitude==='object'?'I was not comfortable with a picture '+when+'.':'Someone took a picture near me '+when+'.';
  case 'lighter':return 'You gave me a lighter '+when+'. Thanks for that.';
  case 'commotion':return 'I noticed some commotion'+where+' '+when+' and kept my distance. I do not know exactly what caused it.';
  case 'news':return describeHeard(f,id,clock);
  case 'mistaken':if(d.event==='mistaken-apparent')return 'Someone mentioned the apparent-death rumor that used my name'+where+' '+when+'. I am alive, as you can see. They mixed up the names. Nothing about that reported death was verified.';return 'Someone mentioned the unverified radio story that used my name'+where+' '+when+'. I only remember witnessing a collision. I was not an involved driver. I do not know why they mixed up the names.';
  default:return null
 }
}
// Genesis-style compact event memory. Shared event rows are retained, with
// real per-resident roles, not copied into hundreds of individual simulations.
// Recent routine facts preserve their original five-day cap.
export const MEMORY_LIMITS=Object.freeze({days:30,total:360,perResident:12,links:3,conversationCooldown:24});
const significant=new Set(['collision','fight','assault','injury','police','pursuit','ticket','payment','hearing','missed','emergency','news','mistaken']);
export function memoryStore(save){let m=save.residentMemory;if(!m||m.v!==1||!Array.isArray(m.rows))m=save.residentMemory={v:1,rows:[]};return m}
function trimArchive(save,clock=save.clock){const m=memoryStore(save),day=dayAt(clock);m.rows=m.rows.filter(f=>f&&significant.has(f.kind)&&typeof f.key==='string'&&Array.isArray(f.participants)&&Array.isArray(f.witnesses)&&f.day>=day-MEMORY_LIMITS.days+1&&f.day<=day);if(m.rows.length>MEMORY_LIMITS.total){m.rows.sort((a,b)=>priority[b.kind]-priority[a.kind]||b.at-a.at||a.key.localeCompare(b.key));m.rows.length=MEMORY_LIMITS.total}return m}
export function archiveFact(save,f){if(!f||!significant.has(f.kind))return null;const m=trimArchive(save,Math.max(Number(save.clock)||0,Number(f.at)||0)),prior=m.rows.find(x=>x.key===f.key);const row={key:f.key,kind:f.kind,at:f.at,day:f.day,place:f.place,participants:participants([...(prior?.participants||[]),...f.participants]),witnesses:[],detail:details({...prior?.detail,...f.detail})};row.witnesses=witnesses([...(prior?.witnesses||[]),...f.witnesses],row.participants);if(prior)Object.assign(prior,row);else m.rows.push(row);trimArchive(save,Math.max(Number(save.clock)||0,Number(f.at)||0));return row}
export function significantFacts(save,id,{topic='memories',clock=save.clock,limit=MEMORY_LIMITS.perResident}={}){id=normalizedActor(id);if(id===null)return [];const m=trimArchive(save,clock);return m.rows.filter(f=>roleOf(f,id)&&(topic==='news'?f.kind==='news':topic==='incident'?incidentKinds.has(f.kind):topic==='legal'?legalKinds.has(f.kind):f.kind!=='news')).sort((a,b)=>b.at-a.at||priority[b.kind]-priority[a.kind]||a.key.localeCompare(b.key)).slice(0,Math.min(MEMORY_LIMITS.perResident,Math.max(0,limit)))}
export function memoryByKey(save,id,key,clock=save.clock){id=normalizedActor(id);if(id===null)return null;return trimArchive(save,clock).rows.find(f=>f.key===key&&roleOf(f,id))||null}
export function addHeardNews(save,{actorIds,bulletinId,kind,where,text,gameClock,source,status,reportStatus,provenance}={}){if(source!=='vehicle-news'||status!=='completed'||provenance!=='public-report'||!Array.isArray(actorIds)||typeof bulletinId!=='string'||!bulletinId.trim()||typeof text!=='string'||!text.trim())return null;
 const listeners=participants(actorIds.map(id=>({id,role:'listener'})));if(!listeners.length)return null;return addFact(save,{kind:'news',key:'news:'+bulletinId,at:Math.max(0,Math.min(Number(save.clock)||0,Number(gameClock)||0)),participants:listeners,witnesses:[],place:where,detail:{event:kind,bulletinId,reportStatus:reportStatus||'reported',provenance,bulletin:text}})}
// The named character learns of the rumor only when the player actually
// asks about the already-public item; it never becomes witnessed evidence.
export function noticeMistaken(save,id,story){if(!Number.isInteger(id)||!validActor(id)||!['mistaken','mistaken-apparent'].includes(story?.kind)||story.status!=='unconfirmed-rumor'||story.aired!==true||story.confirmedDeath!==false||!save.publicNews?.stories?.some(r=>r.bulletinId===story.bulletinId&&['mistaken','mistaken-apparent'].includes(r.kind)&&r.aired&&r.subjectResidentId===id))return null;return addFact(save,{kind:'mistaken',key:'mistaken-notice:'+story.bulletinId+':'+id,at:Number(save.clock)||0,participants:[{id,role:'subject'}],witnesses:[],place:story.where,detail:{source:'player-told-public-rumor',event:story.kind,bulletinId:story.bulletinId,reportStatus:story.status,provenance:'public-report',bulletin:story.text}})}
function describeHeard(f,id,clock){if(roleOf(f,id)!=='listener')return null;const d=f.detail||{},when=period(f,clock),where=f.place?' around '+f.place:'';return 'I heard '+(d.reportStatus==='unconfirmed-rumor'?'an unconfirmed rumor':'a report')+' on What I Told You News '+when+where+'. “'+(d.bulletin||'Details were not confirmed.')+'” I did not see it myself.'}
export function relatedMemory(save,id,f,knownIds=[],clock=save.clock){if(!f||!roleOf(f,id)||['news','mistaken'].includes(f.kind))return [];const known=new Set(knownIds),shared=(f.participants||[]).filter(p=>p.id!==id&&known.has(p.id)).map(p=>p.id);return trimArchive(save,clock).rows.filter(r=>r.key!==f.key&&!['news','mistaken'].includes(r.kind)&&roleOf(r,id)&&(f.detail?.caseId!=null&&f.detail.caseId===r.detail?.caseId||shared.some(person=>r.participants.some(p=>p.id===person))&&Math.abs(r.at-f.at)<=960)).sort((a,b)=>Math.abs(a.at-f.at)-Math.abs(b.at-f.at)).slice(0,MEMORY_LIMITS.links)}
export function memoryIntro(f,id,count=0){if(!f||f.kind==='news')return '';const n=(Math.max(0,count)+Number(id||0))%4;return ['','I remember that. ','That sticks with me. ','I can tell you what I actually remember. '][n]}

export const SAE_JOKES=Object.freeze([
 'Smart Ass Electronics. Our founder said every circuit has resistance, but customers taught him attitude has more.',
 'Smart Ass Electronics. The founder put “smart” on the sign, then made the electronics solve for the rest. We are still checking his work.',
 'Smart Ass Electronics. Our founder was a mathematician. He said a smart phone plus a smart ass equals a very long return line.',
 'Smart Ass Electronics. The founder tried to calculate how much battery one excuse takes. The answer was “bring your charger.”',
 'Smart Ass Electronics. He told us to think outside the box. Now we sell boxes that do the thinking.',
 'Smart Ass Electronics. Our founder wanted the shop to have character. The sign got more character than the warranty.',
 'Smart Ass Electronics. The founder attempted a proof that customers read manuals. It is still an unsolved problem.',
 'Smart Ass Electronics. Our previous name had twelve syllables. The founder divided by three and kept the attitude.',
 'Smart Ass Electronics. The founder said electronics are logical, people are unpredictable, and this store sells both problems a charger.',
 'Smart Ass Electronics. He told me the name was mathematically inevitable. I told him I was mathematically overdue for lunch.'
]);
export function isSAEClerk(a){return !!(a?.clerk===true&&a.shop==='sae'&&(typeof a.id==='string'&&a.id.length>0||Number.isInteger(a.id)))}
export function saeAnswer(save,clerk){if(!isSAEClerk(clerk))return null;const s=save.saeDialogue??={},id='clerk:'+String(clerk.id).slice(0,60),m=s[id]??={asked:0};const count=Math.max(0,Number(m.asked)||0),seed=[...id].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0),index=(seed+count)%SAE_JOKES.length;m.asked=count+1;if(Object.keys(s).length>48)delete s[Object.keys(s).find(k=>k!==id)];const line=SAE_JOKES[index];return {visit:m.asked,text:count>0?'Back for another explanation? '+line:line}}
