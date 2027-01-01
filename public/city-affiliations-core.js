// Local fictional role-playing identities; no real-world group data.
// Stable, sparse assignment independent of address, race, heritage or job.
export const CREWS=Object.freeze([
 Object.freeze({id:'lantern',name:'Lantern Circle',color:'#ab7853'}),
 Object.freeze({id:'foundry',name:'Foundry Circle',color:'#6876a7'}),
 Object.freeze({id:'maple',name:'Maple Circle',color:'#568e79'})
]);
const ids=new Set(CREWS.map(x=>x.id));
const integer=v=>Number.isInteger(v)&&v>=0&&v<10000;
const valid=v=>integer(v)||v==='tay'||v==='player';
const key=(a,b)=>[String(a),String(b)].sort().join(':');
const hash=s=>{let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function affiliations(save){const q=save.affiliations??={version:1,overrides:{},seen:{},relations:{},history:[]};q.overrides??={};q.seen??={};q.relations??={};q.history??=[];return q}
export function affiliationOf(save,id,role='civilian'){if(!valid(id)||role!=='civilian')return null;const q=affiliations(save);if(Object.hasOwn(q.overrides,id))return ids.has(q.overrides[id])?q.overrides[id]:null;if(id==='tay'||id==='player')return null;const h=hash('city-crew:'+id);return h%13<2?CREWS[(h>>>8)%CREWS.length].id:null}
export function assignAffiliation(save,id,crew,role='civilian'){if(!valid(id)||role!=='civilian'||crew!==null&&!ids.has(crew))return false;affiliations(save).overrides[id]=crew;return true}
export function revealAffiliation(save,id,role='civilian'){if(!valid(id))return null;const value=affiliationOf(save,id,role);affiliations(save).seen[id]=true;return value}
export function knownAffiliation(save,id,role='civilian'){return affiliations(save).seen[id]?{id,crew:affiliationOf(save,id,role)}:null}
export function relation(save,a,b){return valid(a)&&valid(b)&&a!==b?clamp(Number(affiliations(save).relations[key(a,b)]?.score)||0,-12,12):0}
export function rememberPeer(save,a,b,kind,at=0){if(!valid(a)||!valid(b)||a===b||!['conversation','conflict','cooperation','deescalation'].includes(kind))return null;const q=affiliations(save),k=key(a,b),score=clamp(relation(save,a,b)+({conversation:1,conflict:-3,cooperation:2,deescalation:1}[kind]),-12,12);q.relations[k]={score,at:Number(at)||0};const h=q.history;h.push({a,b,kind,score,at:Number(at)||0});if(h.length>96)h.splice(0,h.length-96);const entries=Object.keys(q.relations);if(entries.length>240)for(const k of entries.sort((a,b)=>q.relations[a].at-q.relations[b].at).slice(0,entries.length-240))delete q.relations[k];return score}
export function tension(save,a,b){const r=relation(save,a,b),x=affiliationOf(save,a),y=affiliationOf(save,b);return Math.max(0,-r)+(x&&y&&x!==y?2:0)}

// Fictional role selection is a voluntary story choice, not an initiation task.
export function affiliationChoice(save,id,{talks=0,trust=0}={}){const crew=affiliationOf(save,id),current=affiliationOf(save,'player');if(!crew)return {crew:null,current,eligible:false};return {crew,current,eligible:Number(talks)>=2&&Number(trust)>=0&&relation(save,'player',id)>=-2}}

// Geographic influence is a game-only layer, not an assignment of residents by race or address.
// Stable cells correspond to actual fictional districts, with seeded influence and local changes.
export const FACTION_ZONES=Object.freeze([
 {id:'eastside',name:'Eastside Commons',bounds:[176,-132,264,-44],seed:'lantern'},
 {id:'vista',name:'Vista Gardens',bounds:[308,-132,396,-44],seed:null},
 {id:'maple',name:'Maple Heights',bounds:[-308,-132,-220,-44],seed:'maple'},
 {id:'foundry',name:'Foundry Quarter',bounds:[-308,0,-220,88],seed:'foundry'},
 {id:'yards',name:'The Yards',bounds:[-176,-176,-88,-88],seed:null},
 {id:'westwood',name:'Westwood',bounds:[-220,44,-132,132],seed:null}
].map(q=>Object.freeze({...q,bounds:Object.freeze(q.bounds)})));
const crewId=v=>ids.has(v)?v:null;
export const factionZoneAt=(x,z)=>FACTION_ZONES.find(q=>x>=q.bounds[0]&&x<q.bounds[2]&&z>=q.bounds[1]&&z<q.bounds[3])||null;
export function factionState(save){
 const s=save.factionWorld??={version:1,relations:{},influence:{},observations:[],events:[],sequence:0,clock:0};
 s.relations??={};s.influence??={};s.observations??=[];s.events??=[];s.sequence=Math.max(0,Number(s.sequence)||0);s.clock=Math.max(0,Number(s.clock)||0);
 return s;
}
export function factionTerritories(save){const s=factionState(save);return FACTION_ZONES.map(q=>{
 const scores=CREWS.map(c=>({id:c.id,score:clamp((q.seed===c.id?4:0)+(Number(s.influence[q.id]?.[c.id])||0),0,20),color:c.color})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const owner=scores[0].score>=3&&scores[0].score>scores[1].score?scores[0]:null;
 return {...q,scores,owner:owner?.id||null,color:owner?.color||null,contested:scores[1].score>=3&&scores[0].score-scores[1].score<=2};
 })}
export function factionProfile(save,id,record={},role='civilian'){
 // Stored prison membership survives transfer and reload; no new identity invented.
 const seed=typeof id==='string'&&/^prison-(?:[a-z][a-z0-9-]*-)?\d+$/.test(id)?hash('fictional-custody:'+id):null;
 const factionId=role==='civilian'?(Object.hasOwn(record,'factionId')?crewId(record.factionId):seed!==null&&seed%5<2?CREWS[(seed>>>8)%CREWS.length].id:affiliationOf(save,id,role)):null;
 const caution=clamp(Number(record.traits?.caution??record.factionTemperament?.caution??(record.temperament==='restless'?.28:.65)),0,1);
 const respect=clamp(Number(record.traits?.respect??record.factionTemperament?.respect??.5),0,1);
 const risk=clamp(Math.round(Number(record.risk??((1-caution)*2+(1-respect)))||0),0,3);
 return{factionId,temperament:{caution,respect},risk};
}
export function factionRelation(save,a,b){if(!crewId(a)||!crewId(b)||a===b)return {score:0,pressure:0};const q=factionState(save).relations[key(a,b)];return {score:clamp(q?Number(q.score)||0:-2,-20,20),pressure:clamp(Number(q?.pressure)||0,0,12)}}
const incidentKey=(scope,a,b)=>[scope,...[String(a),String(b)].sort()].join(':');
export function observeFaction(save,{id,a,b,factionA,factionB,kind='conversation',zone=null,scope='city',at=0}={}){
 if(typeof id!=='string'||id.length>160||a==null||b==null||a===b||!crewId(factionA)||!crewId(factionB)||!['conversation','friction','conflict','cooperation','deescalation'].includes(kind))return null;
 const s=factionState(save);if(s.observations.some(o=>o.id===id))return null;s.clock=Math.max(s.clock,Number(at)||0);
 const same=factionA===factionB,k=key(factionA,factionB),prior=factionRelation(save,factionA,factionB);
 const delta=({conversation:1,friction:-1,conflict:-2,cooperation:2,deescalation:2})[kind];
 if(!same)s.relations[k]={score:clamp(prior.score+delta,-20,20),pressure:clamp(prior.pressure+(kind==='friction'?2:kind==='conflict'?3:kind==='conversation'?-1:-2),0,12)};
 if(scope==='city'&&FACTION_ZONES.some(q=>q.id===zone)){const v=s.influence[zone]??={};for(const c of new Set([factionA,factionB]))v[c]=clamp((Number(v[c])||0)+(same?2:kind==='conflict'?0:1),0,16)}
 const row={id,a,b,factionA,factionB,kind,zone,scope,at:s.clock};s.observations.push(row);if(s.observations.length>160)s.observations.splice(0,s.observations.length-160);return row;
}
export function factionOpportunity(save,{a,b,factionA,factionB,scope='city'}={}){
 if(!crewId(factionA)||!crewId(factionB)||factionA===factionB||a==null||b==null||a===b)return false;
 const s=factionState(save),k=incidentKey(scope,a,b),p=factionRelation(save,factionA,factionB);
 return p.pressure>=4&&s.observations.some(o=>incidentKey(o.scope,o.a,o.b)===k&&['friction','conflict'].includes(o.kind)&&s.clock-o.at<=180)&&!s.events.some(e=>e.key===k&&(e.status==='active'||s.clock-e.at<45));
}
export function beginFactionIncident(save,context){
 if(!factionOpportunity(save,context))return null;const s=factionState(save),{a,b,factionA,factionB,scope='city',zone=null}=context;
 const row={id:'faction-'+(++s.sequence),key:incidentKey(scope,a,b),actors:[a,b],factions:[factionA,factionB],scope,zone,kind:scope==='city'?'faction-dispute':'custody-disturbance',status:'active',at:s.clock};
 s.events.push(row);if(s.events.length>80)s.events.splice(0,s.events.length-80);return row;
}
export function resolveFactionIncident(save,id,outcome='separated'){
 const s=factionState(save),e=s.events.find(o=>o.id===id&&o.status==='active');if(!e)return null;
 e.status='resolved';e.outcome=outcome;e.resolvedAt=s.clock;const p=factionRelation(save,...e.factions);s.relations[key(...e.factions)]={score:p.score,pressure:Math.max(0,p.pressure-3)};return e;
}
export function advanceFactions(save,dt){const s=factionState(save);s.clock+=clamp(Number(dt)||0,0,60);return s.clock}
