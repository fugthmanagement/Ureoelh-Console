// Serializable Gray Mountain camp checkpoint. Native rounds are rebuilt at camp;
// this intentionally does not claim to preserve the transient zombie wave / exact combat positions.
const id=v=>typeof v==='string'&&/^[a-z0-9_-]{1,80}$/i.test(v)?v:null;
export function validateCamp(v){
 if(!v||v.version!==1||!id(v.runId)||!Number.isInteger(v.round)||v.round<1||v.round>5||!Array.isArray(v.squad)||v.squad.length>4)return null;
 const seen=new Set(),squad=[];for(const a of v.squad){if(!a||!/^squad-[0-3]$/.test(a.id)||seen.has(a.id))return null;seen.add(a.id);squad.push({id:a.id,name:String(a.name||a.id).slice(0,48),weapon:Number.isInteger(a.weapon)&&a.weapon>=0&&a.weapon<7?a.weapon:1})}
 const taskRecord=v.tasks?.version===1&&v.tasks.game==='fps'&&Array.isArray(v.tasks.tasks)&&v.tasks.tasks.length<=256?v.tasks:null;
 return {version:1,runId:v.runId,round:v.round,squad,tasks:taskRecord,orderSeq:Number.isSafeInteger(v.orderSeq)?Math.max(0,v.orderSeq):0,savedAt:Number.isFinite(v.savedAt)?v.savedAt:0};
}
export function taskRef(runId,seq){return `${runId}:order:${seq}`}
export function ownsTask(ref,runId){return typeof ref==='string'&&ref.startsWith(runId+':order:')}
export function checkpointRoster(bots){return bots.filter(b=>b.alive&&!b.isZombie&&b.team===0&&!b.remote&&/^squad-[0-3]$/.test(b.cardinalId)).slice(0,4).map(b=>({id:b.cardinalId,name:b.name,weapon:b.weapon}))}
