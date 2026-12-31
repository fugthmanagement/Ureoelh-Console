// Fictional persistent case records; independent of live pursuit/response time.
// Only reported evidence enters a file, and passive review never generates wanted stars.
export const CASE_AGENCIES=Object.freeze({interior:'Bureau of Interior Affairs',intelligence:'Civic Intelligence Service'});
const DAY=1440,LIMIT=180,terminal=new Set(['closed','archived']);
const stamp=t=>Math.max(0,Number(t)||0);
export function casePlan(m){
 const level=Math.max(1,Math.min(5,Math.max(Number(m.responseTier||m.stars)||1,Number(m.caseSeverity)||1)));
 if(level>=5)return {tier:'year',minutes:365*DAY,agency:CASE_AGENCIES.intelligence};
 if(level===4){const extended=(Number(m.caseSeverity)>=4||Array.isArray(m.evidence)&&m.evidence.length>=3)&&!!m.violent;if(extended){const days=Number(m.id)%2===0?120:150;return {tier:days===120?'four-months':'five-months',minutes:days*DAY,agency:CASE_AGENCIES.interior}}return {tier:'month',minutes:30*DAY,agency:CASE_AGENCIES.interior}}
 if(level>=2||m.violent)return {tier:'week',minutes:7*DAY,agency:null};
 return {tier:'day',minutes:DAY,agency:null};
}
export function caseStore(s){return s.lawCases??={seq:0,revision:0,files:[]}}
function bump(s,c,t,state,reason){c.state=state;c.updatedAt=stamp(t);(c.history??=[]).push({at:c.updatedAt,state,reason});c.history=c.history.slice(-16);s.revision++;return c}
export function caseSync(s,m,t){
 if(!m||m.reporter==null||m.reporter===''||m.kind==='assistance'||!['crime','npc','traffic'].includes(m.kind)||m.state==='incident')return null;
 t=stamp(t);const plan=casePlan(m);let c=s.files.find(c=>c.missionId===m.id);
 if(!c){
  if(s.files.length>=LIMIT){const old=s.files.findIndex(f=>terminal.has(f.state));if(old<0)return null;s.files.splice(old,1)}
  c={id:'LC-'+(++s.seq).toString().padStart(5,'0'),missionId:m.id,eventId:m.eventId??null,charge:String(m.charge||m.kind),kind:m.kind,openedAt:t,reviewAt:t+plan.minutes,tier:plan.tier,agency:plan.agency||m.precinct||'Local patrol',department:m.department,precinct:m.precinct,position:{...m.incidentPosition||m.position},subject:m.identified?m.actorId:null,evidence:[],history:[],handoffs:[],linkedCases:[]};s.files.push(c);bump(s,c,t,'investigating','reported incident');
 }
 if(terminal.has(c.state))return c;
 const updatedPlan=casePlan(m),oldTier=c.tier;
 if(updatedPlan.minutes>({day:DAY,week:7*DAY,month:30*DAY,'four-months':120*DAY,'five-months':150*DAY,year:365*DAY}[oldTier]||0)){c.tier=updatedPlan.tier;c.reviewAt=Math.max(c.reviewAt,c.openedAt+updatedPlan.minutes);c.agency=updatedPlan.agency||c.agency;bump(s,c,t,c.state,'case review expanded')}
 if(m.identified&&m.actorId!=null&&c.subject!==m.actorId){c.subject=m.actorId;bump(s,c,t,c.state,'recorded identification')}
 const snapshot=(m.evidence||[]).map(e=>({source:e.source,witnessId:e.witnessId??null,known:!!e.known,confidence:e.confidence,description:e.known?e.description:null,eventId:e.eventId??null,observedAt:e.at,position:e.position}));
 for(const e of snapshot){const key=JSON.stringify(e);if(c.evidence.some(x=>JSON.stringify(x)===key))continue;c.evidence.push(e);c.evidence=c.evidence.slice(-24);s.revision++}
 for(const h of m.handoffs||[]){if(c.handoffs.some(x=>x.at===h.at&&x.to===h.to&&x.toPrecinct===h.toPrecinct))continue;c.handoffs.push({...h});c.handoffs=c.handoffs.slice(-16);c.department=h.to;c.precinct=h.toPrecinct;if(!plan.agency)c.agency=h.toPrecinct;bump(s,c,t,c.state,'jurisdiction handoff')}
 if(c.subject!=null)for(const linked of s.files){if(linked===c||linked.subject!==c.subject)continue;if(!c.linkedCases.includes(linked.id)){c.linkedCases.push(linked.id);c.linkedCases=c.linkedCases.slice(-12);s.revision++}}
 if(['resolved','expired','cancelled'].includes(m.state)&&!c.sceneOutcome){c.sceneOutcome=m.outcome||m.state;c.sceneEndedAt=t;const completed=/citation-issued|arrest|surrendered|detained-at-scene/.test(c.sceneOutcome);bump(s,c,t,completed&&c.tier==='day'?'closed':'reviewing',c.sceneOutcome)}
 return c
}
export function reviewCases(s,t){const changes=[];t=stamp(t);for(const c of s.files){if(terminal.has(c.state)||t<c.reviewAt||!c.sceneOutcome)continue;bump(s,c,t,'archived',c.subject==null?'review completed without identification':'scheduled evidence review completed');changes.push(c)}return changes}
export function caseDate(t){const day=Math.floor(stamp(t)/DAY);return 'Year '+(Math.floor(day/365)+1)+' · Day '+(day%365+1)}

// Unverified public rumor can accompany a case only when an existing recorded
// witness is shared and the original observed scene is nearby. No identity,
// evidence, disposition, review date, or pursuit status is changed.
export function attachPublicRumor(s,r,t){
 if(!r||r.verifiedDeath!==false||r.identityStatus!=='unverified'||!r.witnessIds?.length||!r.position)return 0;let count=0;
 for(const c of s.files){
  if(terminal.has(c.state)||!c.position||Math.hypot(c.position.x-r.position.x,c.position.z-r.position.z)>24)continue;
  if(!c.evidence.some(e=>r.witnessIds.includes(e.witnessId)))continue;
  const rumors=c.publicRumors??=[];if(rumors.some(x=>x.eventId===r.eventId))continue;
  rumors.push({eventId:r.eventId,at:stamp(t),status:'unverified-apparent-death',identityStatus:'unverified',verifiedDeath:false});if(rumors.length>8)rumors.shift();s.revision++;count++;
 }return count
}
