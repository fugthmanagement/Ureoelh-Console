// Persistent, bounded task records for simulation actors. Game adapters own navigation
// and outcomes; a task is never deemed complete just because time elapsed.
export const TASK_VERSION=1;
export const TASK_KINDS=Object.freeze(['work','errands','home','social','patrol','shelter','recover','safety','court','report','respond','shop','shopping','grocery','groceries','eat','dice','gamble','photo']);
export const TASK_PHASES=Object.freeze(['deferred','planned','travel','blocked','performing','completed','failed','cancelled']);
export const TASK_SCOPES=Object.freeze(['routine','appointment','safety','activity']);
export const TASK_OUTCOMES=Object.freeze(['arrived','visited','work-credited','work-already-credited','purchase','insufficient-funds','cooldown','safe','hearing','expired','superseded','interrupted','reconciled','photographed']);
const finite=n=>typeof n==='number'&&Number.isFinite(n),int=n=>Number.isInteger(n)&&n>=0;
const trim=(s,n)=>typeof s==='string'?s.slice(0,n):'';
export function taskTarget(value){if(!value||!finite(value.x)||!finite(value.z)||Math.abs(value.x)>10000||Math.abs(value.z)>10000)return null;
 const target={x:Math.round(value.x*1000)/1000,z:Math.round(value.z*1000)/1000};
 if(typeof value.photoSiteId==='string'&&value.photoSiteId.length<=100&&finite(value.photoX)&&finite(value.photoY)&&finite(value.photoZ)&&Math.abs(value.photoX+value.photoZ)<20000){target.photoSiteId=value.photoSiteId;target.photoLabel=trim(value.photoLabel,100);target.photoX=value.photoX;target.photoY=value.photoY;target.photoZ=value.photoZ}
 if(typeof value.businessId==='string'&&value.businessId.length<=100)target.businessId=value.businessId;
 if(int(value.caseId))target.caseId=value.caseId;if(value.legacyGrocery===true)target.legacyGrocery=true;
 // Optional city residential metadata is bounded and carried across save slots.
 if(typeof value.buildingId==='string'&&value.buildingId.length<=120&&typeof value.unitId==='string'&&value.unitId.length<=120&&int(value.floor)&&value.floor<=32){target.buildingId=value.buildingId;target.unitId=value.unitId;target.floor=value.floor;if(int(value.unitNumber)&&value.unitNumber<4000)target.unitNumber=value.unitNumber}
 if(typeof value.meetupId==='string'&&value.meetupId.length<=120&&int(value.meetupHost)&&int(value.meetupVisitor)&&value.meetupHost!==value.meetupVisitor&&['home','public'].includes(value.meetupLocation)){target.meetupId=value.meetupId;target.meetupHost=value.meetupHost;target.meetupVisitor=value.meetupVisitor;target.meetupLocation=value.meetupLocation}
 return target
}
export const terminal=t=>!!t&&['completed','failed','cancelled'].includes(t.phase);
export function taskFor(memory,actorId){
 const t=memory?.actorTask;if(!t||t.v!==TASK_VERSION||t.actor!==actorId||!int(t.seq)||t.id!==actorId+':'+t.seq||!TASK_KINDS.includes(t.kind)||!TASK_PHASES.includes(t.phase)||!TASK_SCOPES.includes(t.scope)||!taskTarget(t.target)||!finite(t.startedAt)||!finite(t.updatedAt)||typeof t.key!=='string'||t.key.length>160||!['GOAP','Q-learning'].includes(t.engine))return null;
 return t
}
export function advanceTask(memory,actorId,id,phase,clock,outcome=null){
 const t=taskFor(memory,actorId);if(!t||t.id!==id||terminal(t)||!TASK_PHASES.includes(phase)||!finite(clock))return false;
 if(['completed','failed','cancelled'].includes(phase)&&!TASK_OUTCOMES.includes(outcome))return false;
 if(t.phase===phase&&!outcome)return true;
 t.phase=phase;t.updatedAt=clock;if(terminal(t)){t.outcome=outcome;t.endedAt=clock}
 return true
}
export function setTask(memory,actorId,spec,clock){
 const target=taskTarget(spec?.target),key=trim(spec?.key,160),scope=spec?.scope;
 if(!memory||!int(actorId)||!target||!key||!TASK_KINDS.includes(spec.kind)||!TASK_SCOPES.includes(scope)||!finite(clock))return null;
 const old=taskFor(memory,actorId);if(old?.key===key)return old;
 if(old){if(!terminal(old))advanceTask(memory,actorId,old.id,'cancelled',clock,TASK_OUTCOMES.includes(spec.replacedBy)?spec.replacedBy:'superseded');
  // Exactly one compact previous outcome, no unbounded history or route geometry.
  memory.lastActorTask={id:old.id,kind:old.kind,phase:old.phase,outcome:old.outcome,endedAt:old.endedAt};
 }
 const seq=Math.max(int(memory.actorTaskSeq)?memory.actorTaskSeq:0,old?.seq||0)+1;memory.actorTaskSeq=seq;
 const task={v:TASK_VERSION,actor:actorId,seq,id:actorId+':'+seq,key,scope,kind:spec.kind,engine:spec.engine==='Q-learning'?'Q-learning':'GOAP',target,phase:spec.deferred?'deferred':'planned',startedAt:clock,updatedAt:clock};
 memory.actorTask=task;return task
}
