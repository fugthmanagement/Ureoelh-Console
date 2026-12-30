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
