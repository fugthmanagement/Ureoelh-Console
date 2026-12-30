// Fictional city witness and patrol perception. Coordinates are evidence
// snapshots, not a tracker. Only selected in-game clothing descriptors are
// comparable; demographic and physical identity traits are not used.
(function(root){'use strict';
const LOOK=['hat','shirt','pants','shoes','glasses','bag','jacket'],MAX_EVIDENCE=12;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),number=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
function point(p){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return null;return{x:p.x,y:Number.isFinite(p.y)?p.y:0,z:p.z}}
function appearance(value){const look={};for(const k of LOOK){const v=value?.[k];if(typeof v==='string'&&v.length>0)look[k]=v.slice(0,48).toLowerCase()}return look}
function description(value){if(!value)return null;const look=appearance(value.look),vehicle=typeof value.vehicle==='string'?value.vehicle.slice(0,64):'',subject=typeof value.subject==='string'?value.subject.slice(0,64):'Subject';
 const parts=[look.hat&&look.hat+' headwear',look.shirt&&look.shirt+' top',look.pants&&look.pants+' pants',look.shoes&&look.shoes+' shoes',look.glasses&&look.glasses+' eyewear',look.bag&&look.bag!=='none'&&look.bag,look.jacket&&look.jacket+' jacket'].filter(Boolean);
 return {subject,look,appearance:parts.join(', '),vehicle,passenger:!!value.passenger}}
function lineOfSight(a,b,blocked,range=30){const p=point(a),q=point(b);if(!p||!q||typeof blocked!=='function')return false;const dx=q.x-p.x,dz=q.z-p.z,dy=q.y-p.y,d=Math.hypot(dx,dz);
 // Roofs/ceilings divide game floors. No observation from a different floor
 // unless a future level provides a verified connected sight aperture.
 if(d>range||Math.abs(dy)>1.45)return false;const n=Math.max(1,Math.ceil(d/.45));for(let i=1;i<n;i++)if(blocked(p.x+dx*i/n,p.z+dz*i/n,.12,p.y+dy*i/n))return false;return true}
function observed({source='witness',witnessId=null,unitId=null,position,witnessPosition,desc,known=false,confidence=.5,willingness=.5,at=0,eventId=null}={}){const p=point(position);if(!p||!Number.isFinite(at))return null;return {v:1,source,witnessId,unitId,position:p,witnessPosition:point(witnessPosition),description:known?description(desc):null,known:!!known,confidence:clamp(number(confidence,.5),0,1),willingness:clamp(number(willingness,.5),0,1),at,eventId}}
function append(m,record){if(!record)return false;const list=m.evidence??=[];const prior=list.findIndex(e=>e.source===record.source&&e.witnessId===record.witnessId&&e.unitId===record.unitId&&e.eventId===record.eventId);if(prior>=0){if(list[prior].at>record.at)return false;list.splice(prior,1)}list.push(record);if(list.length>MAX_EVIDENCE)list.splice(0,list.length-MAX_EVIDENCE);return true}
function confidence(record,now){return record?clamp(number(record.confidence)*Math.max(.25,1-Math.max(0,now-record.at)/180),0,1):0}
function visualMatch(a,b){const x=appearance(a?.look),y=appearance(b?.look);let count=0,match=0;for(const k of LOOK){if(x[k]){count++;if(x[k]===y[k])match++}}if(a?.vehicle&&b?.vehicle===a.vehicle){count++;match++}return{score:count?match/count:0,fields:count}}
function canContact(m,desc,viewer,now){if(!m?.identified||!desc)return false;const same=m.lastSighting?.unitId===viewer&&now-m.lastSighting.at<=3;if(same)return true;
 const evidence=[...(m.evidence||[])].filter(e=>e.known&&e.description).sort((a,b)=>confidence(b,now)-confidence(a,now))[0];
 // The mission's description is derived from an actual witnessed observation.
 // Very old or vague observations alone do not identify a matching actor.
 const best=m.description||evidence?.description,match=visualMatch(best,desc),certainty=evidence?confidence(evidence,now):number(m.legacyConfidence,.45);
 return certainty>=.30&&match.fields>0&&match.score>=.55}
function witnessCandidates(m){return (m.evidence||[]).filter(e=>e.witnessId!=null&&e.witnessPosition&&e.source==='witness').sort((a,b)=>b.confidence-a.confidence||b.willingness-a.willingness).slice(0,5)}
function interviewOutcome(e){return e?.willingness>=.40?'cooperated':'declined'}
const api={LOOK,MAX_EVIDENCE,point,appearance,description,lineOfSight,observed,append,confidence,visualMatch,canContact,witnessCandidates,interviewOutcome};root.CityPoliceEvidence=api;if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof globalThis!=='undefined'?globalThis:window);
