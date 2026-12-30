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
function create({game,agents,capabilities,dispatch,observe}){
 if(typeof agents!=='function'||typeof dispatch!=='function')throw Error('Cardinal adapter needs agents and dispatch');
 const supports=new Set((capabilities||[]).filter(id=>COMMANDS[id]));
 const tasks=new Map(),current=new Map();let seq=0,timer=0,decisions=0,failed=0,completed=0,cancelled=0,missionCompleted=0,missionFailed=0;
 const list=()=>{const map=new Map();let available;try{available=agents()}catch{return map}for(const a of Array.isArray(available)?available:[]){const id=ident(a?.id);if(id&&a.available!==false&&map.size<512)map.set(id,a)}return map};
 function trim(){if(tasks.size<=256)return;for(const [id,t] of tasks){if(TERMINAL.has(t.status)){tasks.delete(id);if(tasks.size<=256)break}}}
 function settle(id,status,step,reason){
  const t=tasks.get(id);if(!t||TERMINAL.has(t.status))return false;
  if(!['active','blocked','completed','failed','cancelled'].includes(status))return false;
  t.status=status;if(step&&t.plan?.steps.some(s=>s.id===step))t.step=step;
  t.reason=text(reason);
  if(TERMINAL.has(status)){if(status==='completed'){completed++;if(t.plan)missionCompleted++}else if(status==='failed'){failed++;if(t.plan)missionFailed++}else cancelled++;
   for(const actor of t.actors)if(current.get(actor)===id)current.delete(actor);
  }
  trim();return true;
 }
 function issue(id,{actorIds,plan,args={}}={}){
  if(!Object.hasOwn(COMMANDS,id))return fail('Unknown Cardinal command');
  if(!supports.has(id))return fail('This game does not support '+COMMANDS[id].label.toLowerCase());
  if(actorIds!==undefined&&!Array.isArray(actorIds))return fail('Companion selection must be a list');
  const available=list(),ids=[...new Set((actorIds||[...available.keys()]).map(ident))];
  if(!ids.length)return fail('No available companions');
  if(ids.some(i=>!available.has(i)))return fail('A requested companion is not currently available');
  let blueprint=null;if(id==='mission'){try{blueprint=makePlan(plan?.id,plan?.steps)}catch{return fail('Choose an actual mission first')}}
  if(tasks.size>=256&&[...tasks.values()].every(t=>!TERMINAL.has(t.status)))return fail('Too many active tasks');
  let accepted;try{accepted=dispatch({command:id,actors:ids.map(i=>available.get(i)),plan:blueprint,args})}catch(e){return fail(text(e?.message)||'Game adapter rejected command')}
  // A native adapter must explicitly accept; undefined/false does not count as issued.
  if(accepted?.ok!==true)return fail(text(accepted?.reason)||'Game cannot execute that command right now');
  const next=++seq,task={id:next,command:id,actors:ids,plan:blueprint,step:blueprint?.steps[0].id??null,token:accepted.token??null,status:accepted.blocked?'blocked':'active',reason:text(accepted.reason)};
  for(const actor of ids){const prev=tasks.get(current.get(actor));if(prev&&!TERMINAL.has(prev.status)){
    prev.actors=prev.actors.filter(x=>x!==actor);if(!prev.actors.length)settle(prev.id,'cancelled',null,'Replaced by another order')
  }current.set(actor,next)}
  tasks.set(next,task);decisions++;trim();return {ok:true,id:next,status:task.status,reason:task.reason};
 }
 function tick(dt=0){
  timer+=Math.min(5,Math.max(0,Number(dt)||0));if(timer<1.5)return;timer=0;
  const alive=list();for(const t of [...tasks.values()]){
   if(TERMINAL.has(t.status))continue;
   // Observe game-owned mission truth before availability checks: an expedition can be
   // deliberately unavailable while travelling; the native mission result remains valid.
   if(t.plan&&typeof observe==='function'){
    let result;try{result=observe(t)}catch{continue}
    if(result?.status){settle(t.id,result.status,result.step,result.reason);continue}
   }
   if(!t.actors.some(actor=>alive.has(actor)))settle(t.id,'failed',null,'Companions are no longer available');
  }
  const summary=snapshot();try{root.UreoelhDiagnostics?.publish(game,'companion',summary.companion);root.UreoelhDiagnostics?.publish(game,'mission',summary.mission)}catch{}
 }
 function snapshot(){
  let active=0,pending=0,missions=0,steps=0;
  for(const t of tasks.values()){if(!TERMINAL.has(t.status)){if(t.status==='blocked')pending++;else active++;if(t.plan){missions++;steps+=t.plan.steps.length}}}
  return {companion:{connected:true,agents:list().size,active,pending,queued:0,completed,failed,decisions},mission:{connected:true,active:missions,steps,pending,completed:missionCompleted,failed:missionFailed,decisions}}
 }
 function task(id){const t=tasks.get(id);return t?{id:t.id,command:t.command,status:t.status,step:t.step,reason:t.reason}:null}
 return {issue,tick,task,settle,snapshot,supports:id=>supports.has(id),reset(){tasks.clear();current.clear();seq=timer=decisions=failed=completed=cancelled=missionCompleted=missionFailed=0}};
}
root.CardinalCompanions={COMMANDS,GOALS,plans,makePlan,create};
})(typeof window==='undefined'?globalThis:window);
