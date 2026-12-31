import {MAIN,MISC,SEASON} from './city-season-data.js?v=319';
const own=(o,k)=>Object.hasOwn(o,k),rec=x=>x&&typeof x==='object'&&!Array.isArray(x);
const goodClock=s=>Math.max(0,Number(s.clock)||0);
export function seasonState(s){
 const r=rec(s.season)?s.season:(s.season={v:1,active:null,done:{},facts:{},usedReceipts:{},ending:null});
 r.v=1;for(const k of ['done','facts','usedReceipts'])if(!rec(r[k]))r[k]={};
 if(r.active&&(!SEASON[r.active.id]||SEASON[r.active.id].native||own(r.done,r.active.id)||!['brief','collect','deliver','meet','work','travel','resolve'].includes(r.active.phase)))r.active=null;
 return r;
}
export function nextEpisode(s){if((Number(s.mission)||0)<5)return MAIN[Math.max(0,Math.floor(Number(s.mission)||0))]||MAIN[0];const r=seasonState(s);return MAIN.slice(5).find(m=>!own(r.done,m.id))||null}
export function seasonCounts(s){const r=seasonState(s),n=Math.min(5,Math.max(0,Math.floor(Number(s.mission)||0)));const counts=[n,0,0];for(const m of MAIN.slice(5))if(own(r.done,m.id))counts[m.chapter-1]++;return {chapters:counts,main:counts.reduce((a,b)=>a+b,0),misc:MISC.filter(m=>own(r.done,m.id)).length}}
export function eligible(s,id){const m=SEASON[id],r=seasonState(s);return !!m&&!m.native&&!own(r.done,id)&&!r.active&&(m.misc?(Number(s.mission)||0)>=1:nextEpisode(s)?.id===id)}
export function receipts(s){
 return [['employment',s.employment?.receipts,'amount'],['cab',s.cabWork?.receipts,'amount'],['courier',s.courierWork?.receipts,'total']].flatMap(([source,rows,key])=>(Array.isArray(rows)?rows:[]).filter(x=>typeof x.id==='string'&&Number(x[key])>0).map(x=>({key:source+':'+x.id,amount:Number(x[key]),source})))
}
export function beginSeason(s,id){const r=seasonState(s);if(!eligible(s,id))return false;r.active={id,phase:'brief',started:goodClock(s),baseline:receipts(s).map(x=>x.key),cargo:null,evidence:null};return true}
export function briefSeason(s,id,verified){const a=seasonState(s).active,m=SEASON[id];if(!verified||a?.id!==id||a.phase!=='brief')return false;a.phase=m.type==='carry'?'collect':m.type==='work'?'work':m.type==='travel'?'travel':'meet';return true}
export function collectSeason(s,id,verified){const a=seasonState(s).active,m=SEASON[id];if(!verified||a?.id!==id||a.phase!=='collect'||m.type!=='carry'||a.cargo)return false;a.cargo={id:'cargo-'+id,item:m.item};a.phase='deliver';return true}
export function freshReceipt(s){const r=seasonState(s),a=r.active;if(!a||a.phase!=='work')return null;return receipts(s).find(x=>!a.baseline?.includes(x.key)&&!own(r.usedReceipts,x.key))||null}
export function travelStep(s,id,step,mode){const a=seasonState(s).active;if(a?.id!==id||a.phase!=='travel'||!Number.isFinite(step)||step<=0||step>8||!['walk','vehicle'].includes(mode))return false;a.traveled=Math.min(100000,(Number(a.traveled)||0)+step);a.travelModes??={};a.travelModes[mode]=(a.travelModes[mode]||0)+step;return true}
export function verifySeason(s,id,verified){
 const r=seasonState(s),a=r.active,m=SEASON[id];if(!verified||a?.id!==id)return false;
 if(m.type==='carry'){if(a.phase!=='deliver'||a.cargo?.id!=='cargo-'+id)return false;a.evidence={type:'parcel',id:a.cargo.id,item:a.cargo.item};a.cargo=null}
 else if(m.type==='work'){const x=freshReceipt(s);if(!x)return false;a.evidence={type:'receipt',...x}}
 else if(m.type==='travel'){if(a.phase!=='travel'||!(a.traveled>=12))return false;a.evidence={type:'journey',meters:Math.floor(a.traveled),modes:{...a.travelModes}}}
 else {if(a.phase!=='meet')return false;a.evidence={type:'conversation',actor:m.recipient}}
 a.phase='resolve';return true;
}
export function priorContext(s,m){const r=seasonState(s),prior=MAIN.slice(5).filter(x=>x.n<m.n&&x.recipient===m.actor&&r.done[x.id]).at(-1),known=prior&&r.done[prior.id];return known?{name:prior.name,choice:known.choice}:null}
export function finishSeason(s,id,choice,verified){
 const r=seasonState(s),a=r.active,m=SEASON[id];if(!verified||a?.id!==id||a.phase!=='resolve'||!a.evidence||!['care','independent'].includes(choice)||own(r.done,id))return null;
 if(!m.misc&&nextEpisode(s)?.id!==id)return null;
 if(a.evidence.type==='receipt'){if(own(r.usedReceipts,a.evidence.key))return null;r.usedReceipts[a.evidence.key]=id}
 // Choice memory belongs to the person present, not the whole city.
 const trust=s.storyTrust??={};trust[m.recipient]=Math.max(-20,Math.min(20,(Number(trust[m.recipient])||0)+(choice==='care'?2:1)));
 r.facts[id]={actor:m.recipient,choice,at:goodClock(s)};
 const result={id,name:m.name,at:goodClock(s),choice,evidence:{...a.evidence,...(a.publicReport?{publicReport:String(a.publicReport).slice(0,80)}:{})},recipient:m.recipient,pay:m.pay};r.done[id]=result;r.active=null;
 if(id==='main-24'){r.affiliationChoice=choice==='care'?'considering':'independent';r.facts.tayLantern=true}
 if(id==='main-69'){const care=MAIN.filter(x=>r.done[x.id]?.choice==='care').length;r.ending={id:choice==='care'&&care>=20?'home-together':choice==='care'?'home-rebuilding':'independent-tomorrow',familyTrust:(Number(trust.Mama)||0)+(Number(trust.Tasha)||0),at:result.at}}
 return result
}
export function dropSeason(s){const r=seasonState(s);if(!r.active)return false;r.active=null;return true}
