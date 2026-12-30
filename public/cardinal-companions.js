/* Cardinal console subsystem: typed companion commands and observable mission plans.
   Game adapters own execution; this layer never grants rewards, changes world state
   or reports completion just because a command was accepted. */
(function(root){
'use strict';
const COMMANDS=Object.freeze({
 follow:{label:'Follow me',kind:'escort'},hold:{label:'Hold position',kind:'guard'},
 protect:{label:'Protect me',kind:'guard'},assist:{label:'Assist objective',kind:'assist'},
 flank:{label:'Flank',kind:'maneuver'},attack:{label:'Attack target',kind:'assist'},
 capture:{label:'Capture objective',kind:'capture'},work:{label:'Return to duties',kind:'routine'},
 mission:{label:'Finish the mission',kind:'mission'}
});
const GOALS=Object.freeze(['escort','guard','assist','maneuver','capture','routine','mission','travel','scout','return','interact','observe','collect','deliver','survive']);
const TERMINAL=new Set(['completed','failed','cancelled']);
const text=(x,max=150)=>String(x??'').slice(0,max);
const fail=reason=>({ok:false,reason});
const ident=x=>typeof x==='string'||typeof x==='number'?text(x,96):'';
function makePlan(id,steps){
 id=ident(id);if(!id||!Array.isArray(steps)||!steps.length||steps.length>32)throw Error('Invalid mission blueprint');
 const ids=new Set();
 return {id,steps:steps.map((s)=>{
   const key=ident(s.id);if(!key||ids.has(key)||!GOALS.includes(s.kind))throw Error('Invalid mission step');
   ids.add(key);return {id:key,kind:s.kind,label:text(s.label),actorRequired:!!s.actorRequired};
 })};
}
const plans={
 vector:(mode,id='match')=>makePlan(id, mode==='Search & Destroy'?
  [{id:'objective',kind:'assist',label:'Support the current round objective'},{id:'win',kind:'mission',label:'Win the match'}]:
  mode==='Capture Territory'?[{id:'objective',kind:'capture',label:'Capture and hold territory'},{id:'win',kind:'mission',label:'Win the match'}]:
  mode==='Zombie Survival'?[{id:'objective',kind:'survive',label:'Survive the current wave and its objectives'},{id:'win',kind:'mission',label:'Finish the operation'}]:
  [{id:'objective',kind:'assist',label:'Support the current match objective'},{id:'win',kind:'mission',label:'Win the match'}]),
 city:(id)=>makePlan(id,[{id:'rally',kind:'travel',label:'Move toward the tracked story objective'},{id:'interact',kind:'interact',label:'Player performs the required story interaction',actorRequired:true},{id:'finish',kind:'observe',label:'Wait for the story controller to confirm completion'}]),
 qicube:(id,type)=>makePlan(id,[{id:'out',kind:'travel',label:'Travel to the assigned site'},{id:'work',kind:type==='scout'?'scout':'assist',label:type==='scout'?'Scout the site':'Resolve the site assignment'},{id:'back',kind:'return',label:'Return home'}]),
 murim:(id)=>makePlan(id,[{id:'objective',kind:'assist',label:'Earn the experience specified by the faction mission'},{id:'finish',kind:'observe',label:'Faction mission verifies the objective and pays the reward'}])
};
const SAVE_VERSION=1,MAX_TASKS=256,MAX_ACTORS=512;
const ACTIVE=new Set(['active','blocked']);
const VALID=new Set([...ACTIVE,...TERMINAL]);
function create({game,agents,capabilities,dispatch,observe,observeCommand,persist,resolve,cancelNative}){
 if(typeof agents!=='function'||typeof dispatch!=='function')throw Error('Cardinal adapter needs agents and dispatch');
 const supports=new Set((capabilities||[]).filter(id=>Object.hasOwn(COMMANDS,id)));
 const tasks=new Map(),current=new Map(),registry=new Map();let seq=0,timer=0,decisions=0,failed=0,completed=0,cancelled=0,missionCompleted=0,missionFailed=0;
 const list=()=>{const map=new Map();let available;try{available=agents()}catch{return map}for(const a of Array.isArray(available)?available:[]){const id=ident(a?.id);if(id&&a.available!==false&&map.size<MAX_ACTORS)map.set(id,a)}return map};
 const actorIds=arr=>Array.isArray(arr)?[...new Set(arr.map(ident).filter(Boolean))].slice(0,MAX_ACTORS):[];
 function serial(t){return {id:t.id,command:t.command,actors:[...t.actors],plan:t.plan?makePlan(t.plan.id,t.plan.steps):null,step:t.step,ref:t.ref,status:t.status,reason:t.reason}}
 function exportState(){return {version:SAVE_VERSION,game,seq,counters:{decisions,failed,completed,cancelled,missionCompleted,missionFailed},tasks:[...tasks.values()].map(serial),actors:[...registry.values()].slice(-MAX_ACTORS).map(a=>({...a}))}}
 function save(){try{persist?.(exportState())}catch{}}
 function trim(){
  if(tasks.size>MAX_TASKS)for(const [id,t] of tasks)if(TERMINAL.has(t.status)){tasks.delete(id);if(tasks.size<=MAX_TASKS)break}
  for(const [id,a] of registry){if(registry.size<=MAX_ACTORS)break;if(!current.has(id))registry.delete(id)}
 }
 function updateActor(actor,t){registry.delete(actor);registry.set(actor,{id:actor,taskId:t.id,command:t.command,status:t.status,step:t.step})}
 function settle(id,status,step,reason){
  const t=tasks.get(id);if(!t||TERMINAL.has(t.status)||!VALID.has(status))return false;
  const nextStep=step&&t.plan?.steps.some(s=>s.id===step)?step:t.step,nextReason=text(reason);
  if(t.status===status&&t.step===nextStep&&t.reason===nextReason)return true;
  t.status=status;t.step=nextStep;t.reason=nextReason;
  if(TERMINAL.has(status)){if(status==='completed'){completed++;if(t.plan)missionCompleted++}else if(status==='failed'){failed++;if(t.plan)missionFailed++}else cancelled++}
  for(const actor of t.actors)if(current.get(actor)===id){updateActor(actor,t);if(TERMINAL.has(status))current.delete(actor)}
  trim();save();return true;
 }
 function add(command,ids,plan,accepted,{adopted=false}={}){
  const next=++seq,t={id:next,command,actors:ids,plan,step:accepted.step&&plan?.steps.some(s=>s.id===accepted.step)?accepted.step:plan?.steps[0].id??null,ref:ident(accepted.ref)||null,token:accepted.token??null,status:accepted.blocked?'blocked':'active',reason:text(accepted.reason)};
  // Finish replacing every actor before writing the checkpoint (one native order, one durable record).
  for(const actor of ids){const prev=tasks.get(current.get(actor));if(prev&&!TERMINAL.has(prev.status)){
    prev.actors=prev.actors.filter(x=>x!==actor);if(!prev.actors.length){prev.status='cancelled';prev.reason='Replaced by another order';cancelled++}
   }current.set(actor,next);updateActor(actor,t)}
  tasks.set(next,t);if(!adopted)decisions++;trim();save();return {ok:true,id:next,status:t.status,reason:t.reason};
 }
 function issue(id,{actorIds:selection,plan,args={}}={}){
  if(!Object.hasOwn(COMMANDS,id))return fail('Unknown Cardinal command');
  if(!supports.has(id))return fail('This game does not support '+COMMANDS[id].label.toLowerCase());
  if(selection!==undefined&&(!Array.isArray(selection)||selection.length>MAX_ACTORS||selection.some(x=>!ident(x))))return fail('Companion selection must be a valid actor list');
  const available=list(),ids=actorIds(selection||[...available.keys()]);
  if(!ids.length)return fail('No available companions');
  if(ids.some(i=>!available.has(i)))return fail('A requested companion is not currently available');
  let blueprint=null;if(id==='mission'){try{blueprint=makePlan(plan?.id,plan?.steps)}catch{return fail('Choose an actual mission first')}}
  if(tasks.size>=MAX_TASKS&&[...tasks.values()].every(t=>!TERMINAL.has(t.status)))return fail('Too many active tasks');
  let accepted;try{accepted=dispatch({command:id,actors:ids.map(i=>available.get(i)),plan:blueprint,args})}catch(e){return fail(text(e?.message)||'Game adapter rejected command')}
  if(accepted?.ok!==true)return fail(text(accepted?.reason)||'Game cannot execute that command right now');
  // ref is an adapter-owned stable identifier, never the live object itself.
  return add(id,ids,blueprint,accepted);
 }
 // Used only for an existing native assignment discovered during save hydration. No dispatch,
 // reward or reset of native progress. A reference can be adopted only once.
 function adopt({command='mission',actorIds:selection,plan,ref,token,step,blocked=false,reason}={}){
  ref=ident(ref);const ids=actorIds(selection);if(!supports.has(command)||!ref||!ids.length)return fail('Invalid native assignment');
  const old=[...tasks.values()].reverse().find(t=>t.ref===ref);if(old)return {ok:true,id:old.id,status:old.status,existing:true};
  if(ids.some(id=>{const t=tasks.get(current.get(id));return t?.plan&&!TERMINAL.has(t.status)}))return fail('Companion already has an active Cardinal mission');
  if(tasks.size>=MAX_TASKS&&[...tasks.values()].every(t=>!TERMINAL.has(t.status)))return fail('Too many active tasks');
  let blueprint=null;if(command==='mission'){try{blueprint=makePlan(plan?.id,plan?.steps)}catch{return fail('Invalid mission blueprint')}}
  return add(command,ids,blueprint,{ref,token,step,blocked,reason},{adopted:true});
 }
 function clear(){tasks.clear();current.clear();registry.clear();seq=timer=decisions=failed=completed=cancelled=missionCompleted=missionFailed=0}
 function restore(record){
  clear();if(!record||record.version!==SAVE_VERSION||record.game!==game||!Array.isArray(record.tasks))return false;
  const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,Number.MAX_SAFE_INTEGER-1024):0;
  const c=record.counters||{};seq=count(record.seq);decisions=count(c.decisions);failed=count(c.failed);completed=count(c.completed);cancelled=count(c.cancelled);missionCompleted=Math.min(completed,count(c.missionCompleted));missionFailed=Math.min(failed,count(c.missionFailed));
  const seenRefs=new Set();
  for(const raw of record.tasks.slice(-MAX_TASKS)){
   if(!raw||!Number.isSafeInteger(raw.id)||raw.id<=0||raw.id>=Number.MAX_SAFE_INTEGER-1024||tasks.has(raw.id)||!supports.has(raw.command)||!VALID.has(raw.status))continue;
   const ids=actorIds(raw.actors),terminal=TERMINAL.has(raw.status),ref=ident(raw.ref)||null;
   if(!ids.length&&!terminal||!terminal&&ids.some(a=>current.has(a))||!terminal&&ref&&seenRefs.has(ref))continue;
   let plan=null;if(raw.command==='mission'){try{plan=makePlan(raw.plan?.id,raw.plan?.steps)}catch{continue}}
   const t={id:raw.id,command:raw.command,actors:ids,plan,step:plan?.steps.some(s=>s.id===raw.step)?raw.step:plan?.steps[0].id??null,ref,status:raw.status,reason:text(raw.reason),token:null,restoring:!terminal};
   tasks.set(t.id,t);seq=Math.max(seq,t.id);if(!terminal&&ref)seenRefs.add(ref);
   for(const actor of ids){if(!terminal){current.set(actor,t.id);updateActor(actor,t)}else if(!current.has(actor))updateActor(actor,t)}
  }
  trim();return true;
 }
 function reconcile(t){
  if(typeof resolve!=='function'){settle(t.id,'failed',null,'Native assignment cannot be restored by this game');t.restoring=false;return}
  let r;try{r=resolve(t)}catch{r=null}
  if(!r){settle(t.id,'blocked',null,'Waiting for native assignment to load');return}
  if(Object.hasOwn(r,'token')){t.token=r.token;t.restoring=false}
  if(r.status)settle(t.id,r.status,r.step,r.reason);
  if(TERMINAL.has(t.status))t.restoring=false;
 }
 function cancel(id){
  const t=tasks.get(id);if(!t||TERMINAL.has(t.status))return fail('No active Cardinal order');
  if(typeof cancelNative!=='function')return fail('This native assignment cannot be cancelled here');
  let response;try{response=cancelNative(t)}catch{return fail('Native cancellation failed')}
  if(response?.ok!==true)return fail(text(response?.reason)||'Native cancellation was not confirmed');
  settle(t.id,'cancelled',null,response.reason||'Cancelled by player');return {ok:true,id,status:'cancelled'}
 }
 function tick(dt=0){
  timer+=Math.min(5,Math.max(0,Number(dt)||0));if(timer<1.5)return;timer=0;
  const alive=list();for(const t of [...tasks.values()]){
   if(TERMINAL.has(t.status))continue;
   if(t.restoring){reconcile(t);if(t.restoring||TERMINAL.has(t.status))continue}
   // Observe native state before availability: a party away on an expedition can be unavailable.
   const watcher=t.plan?observe:observeCommand;
   if(typeof watcher==='function'){
    let result;try{result=watcher(t)}catch{continue}
    if(result?.status){settle(t.id,result.status,result.step,result.reason);continue}
   }
   if(!t.actors.some(actor=>alive.has(actor)))settle(t.id,'failed',null,'Companions are no longer available');
  }
  const summary=snapshot();try{root.UreoelhDiagnostics?.publish(game,'companion',summary.companion);root.UreoelhDiagnostics?.publish(game,'mission',summary.mission)}catch{}
 }
 function snapshot(){
  let active=0,pending=0,missions=0,steps=0,mpending=0;
  for(const t of tasks.values())if(!TERMINAL.has(t.status)){if(t.status==='blocked')pending++;else active++;if(t.plan){missions++;steps+=t.plan.steps.length;if(t.status==='blocked')mpending++}}
  return {companion:{connected:true,agents:list().size,active,pending,queued:0,completed,failed,decisions},mission:{connected:true,active:missions,steps,pending:mpending,completed:missionCompleted,failed:missionFailed,decisions}}
 }
 function task(id){const t=tasks.get(id);return t?{id:t.id,command:t.command,status:t.status,step:t.step,ref:t.ref,reason:t.reason,actors:[...t.actors]}:null}
 return {issue,tick,task,settle,snapshot,adopt,cancel,exportState,restore,checkpoint:save,actor:id=>{const a=registry.get(ident(id));return a?{...a}:null},findNative:ref=>{const t=[...tasks.values()].reverse().find(x=>x.ref===ident(ref));return t?task(t.id):null},listTasks:()=>[...tasks.values()].map(t=>task(t.id)),supports:id=>supports.has(id),reset({persist=true}={}){clear();if(persist)save()}};
}
root.CardinalCompanions={COMMANDS,GOALS,plans,makePlan,create};
})(typeof window==='undefined'?globalThis:window);
