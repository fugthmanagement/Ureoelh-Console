// Save-local fictional crew scenario lifecycle. Coordinates are game markers,
// not planning data; only observed player/partner movement and explicit story
// confirmation can advance or settle a scenario.
export const CREW_LIMITS=Object.freeze({separation:24,idle:52,absent:32,mission:420,return:200,history:30});
export const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?{x:p.x,z:p.z,y:Number.isFinite(p.y)?p.y:0}:null;
export const distance=(a,b)=>point(a)&&point(b)?Math.hypot(a.x-b.x,a.z-b.z):Infinity;
export const CREW_TONES=Object.freeze(['discreet','mid','loud']);
export function setCrewTone(h,tone){if(!CREW_TONES.includes(tone)||h.stage==='away')return false;crewState(h).tone=tone;return true}
export function setCrewCommand(h,command){if(!['complete','wait','protect'].includes(command)||h.status!=='on'||h.stage!=='go')return false;const c=crewState(h);c.command=command;return setCrewMode(h,command==='wait'?'wait':command==='complete'?'lead':'follow')}
const between=(n,a,b)=>Math.max(a,Math.min(b,n));
const stageOf=h=>['pickup','go','away'].includes(h.stage)?h.stage:'pickup';
export function crewState(h){
 let c=h.crewState;if(!c||c.v!==1||!['pickup','go','away'].includes(c.stage))h.crewState=c={v:1,stage:stageOf(h),mode:'follow',idle:0,separated:0,absent:0,manualHold:0,notices:[],lastPlayer:null,partnerPosition:null,attempted:false};
 if(c.stage!==stageOf(h)){c.stage=stageOf(h);c.idle=c.separated=c.absent=0;c.notices=[];c.lastPlayer=null;c.mode='follow'}
 if(!['follow','lead','wait'].includes(c.mode))c.mode='follow';
 if(!Array.isArray(c.notices))c.notices=[];if(!CREW_TONES.includes(c.tone))c.tone='mid';if(!['complete','wait','protect'].includes(c.command))c.command='protect';return c
}
export function transitionCrew(h,stage){
 if(!['pickup','go','away'].includes(stage))return false;
 const c=crewState(h);h.stage=stage;c.stage=stage;c.idle=c.separated=c.absent=c.manualHold=0;c.lastPlayer=null;c.notices=[];c.mode='follow';return true
}
export function setCrewMode(h,mode){if(!['follow','lead','wait'].includes(mode)||h.stage!=='go')return false;const c=crewState(h);c.mode=mode;c.manualHold=mode==='follow'?22:0;c.notices=c.notices.filter(x=>x!=='lead');return true}
export function changeCrewDestination(h,target){
 const p=point(target);if(!p||h.stage==='away'||crewState(h).attempted)return false;
 h.target={x:p.x,z:p.z};h.targetName=String(target.name||'Selected marker').slice(0,90);h.targetId=String(target.id||'marker').slice(0,90);h.title='Lick: '+h.targetName;
 if(h.stage==='go'){h.x=p.x;h.z=p.z;const c=crewState(h);c.mode='follow';c.idle=c.separated=0;c.lastPlayer=null;c.notices=[]}return true
}
function notice(c,key,out){if(!c.notices.includes(key)){c.notices.push(key);if(c.notices.length>8)c.notices.shift();out.notices.push(key)}}
export function updateCrew(h,{dt=.1,player,partner,vehicle=false,sameVehicle=false}={}){
 const c=crewState(h),out={notices:[],cancel:null,mode:c.mode};if(h.status!=='on')return out;
 const step=between(Number(dt)||0,0,1);h.left=Math.max(0,(Number.isFinite(h.left)?h.left:CREW_LIMITS.mission)-step);
 if(h.left<=0){out.cancel='time';return out}
 if(h.left<80)notice(c,'time-warning',out);
 const p=point(player),q=point(partner);if(!p||!q){c.absent=(c.absent||0)+step;if(c.absent>8)notice(c,'absent-warning',out);if(c.absent>=CREW_LIMITS.absent)out.cancel='unavailable';return out}
 c.absent=0;c.partnerPosition=q;
 if(h.stage==='pickup'){out.mode='wait';return out}
 const sep=sameVehicle?0:distance(p,q),floorDiff=Math.abs(p.y-q.y);
 c.separated=sep>28||floorDiff>2.5?(c.separated||0)+step*(sep>95?2:1):Math.max(0,(c.separated||0)-step*2);
 if(c.separated>=8)notice(c,'separation-warning',out);
 if(c.separated>=CREW_LIMITS.separation){out.cancel='separated';return out}
 if(h.stage!=='go')return out;
 const moved=c.lastPlayer?distance(c.lastPlayer,p):Infinity;c.lastPlayer=p;const atMarker=distance(p,h.target)<7;
 c.manualHold=Math.max(0,(c.manualHold||0)-step);
 // Player movement is measured, not inferred from a selected waypoint or clock.
 const stalled=!atMarker&&moved<Math.max(.03,step*.27);
 c.idle=stalled?(c.idle||0)+step:Math.max(0,(c.idle||0)-step*2);
 if(c.idle>=10&&sep<12&&floorDiff<2&&!vehicle&&c.mode==='follow'&&c.manualHold<=0){c.mode='lead';notice(c,'lead',out)}
 if(c.idle>=(vehicle?42:30))notice(c,'idle-warning',out);
 if(c.idle>=(vehicle?75:CREW_LIMITS.idle)){out.cancel='idle';return out}
 out.mode=c.mode;return out
}
export function canCommitCrew(h,{player,partner,vehicle=false}={}){
 const c=crewState(h),p=point(player),q=point(partner);return !!(h.status==='on'&&h.stage==='go'&&!c.attempted&&!vehicle&&p&&q&&distance(p,h.target)<6&&distance(q,h.target)<9&&distance(p,q)<7&&Math.abs(p.y-q.y)<2&&Math.abs(p.y-(h.target.y||0))<2)
}
export function commitCrew(h,observation){
 if(!canCommitCrew(h,observation))return false;const c=crewState(h);c.attempted=true;c.attemptedMarker=String(h.targetId||h.targetName||'marker');transitionCrew(h,'away');h.left=CREW_LIMITS.return;return true
}
export function canFinishCrew(h,{player,partner,heatClear=false,sameVehicle=false}={}){
 const c=crewState(h),p=point(player),q=point(partner);return !!(h.status==='on'&&h.stage==='away'&&c.attempted&&p&&q&&heatClear&&distance(p,h.target)>55&&(sameVehicle||distance(p,q)<14&&Math.abs(p.y-q.y)<2.5))
}
export const reasonText=(h,reason)=>({
 time:`The time for ${h.targetName||'the scenario'} ran out. We are done for now.`,
 idle:`You never made progress toward ${h.targetName||'the marker'}. I waited long enough.`,
 separated:`We got too far apart going to ${h.targetName||'the marker'}. I am leaving.`,
 unavailable:'I cannot meet up right now. We will try another time.',
 injured:'I cannot continue right now. Let’s call it off.',
 restore:'We lost the actual partner or marker in the previous save. Scenario cancelled without a payout.',
 player:`You called off ${h.targetName||'the scenario'}. All right, I’m heading out.`,
 abandoned:'We did not finish together. I am heading out.'
})[reason]||'The scenario ended without a completion.';
export const relationDelta=reason=>({completed:7,time:-4,idle:-6,separated:-8,player:-2,abandoned:-5,unavailable:0,injured:0,restore:0})[reason]??0;
export function settleCrew(save,h,outcome,pay=0,observation=null){
 const history=save.crewMissionHistory??=[];if(!Array.isArray(history)||!h?.id||history.some(r=>r.id===h.id)||h.status!=='on')return null;
 const completed=outcome==='completed'&&observation&&canFinishCrew(h,observation);if(outcome==='completed'&&!completed)return null;
 const delta=relationDelta(outcome),amount=completed?Math.max(0,Math.round(Number(pay)||0)):0,row={id:h.id,actorId:h.actorId,target:String(h.targetName||'Selected marker').slice(0,90),outcome,tone:crewState(h).tone,command:crewState(h).command,at:Number(save.clock)||0,delta,pay:amount};history.push(row);if(history.length>CREW_LIMITS.history)history.splice(0,history.length-CREW_LIMITS.history);
 h.status=completed?'done':'cancelled';h.claimed=completed;
 if(completed){save.cash=(Number(save.cash)||0)+amount;save.rep=(Number(save.rep)||0)+1;save.licks=(Number(save.licks)||0)+1}return row
}
