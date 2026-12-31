// An isolated optional world subsystem must not permanently cancel the city's
// only animation frame. Errors stay visible in the console and a bounded local
// snapshot; retry with backoff rather than silently disabling a broken system.
export function createFrameHealth({clock=()=>performance.now(),report=()=>{},limit=12}={}){
 const hooks=new Map(),ring=[];let attempts=0,complete=0,lastFrame=0,lastComplete=0,coreFailures=0,totalFaults=0,orphanRecoveries=0;
 const label=(f,i)=>String(f?.name||'hook-'+i).slice(0,70);
 function record(stage,error,count,at,name=''){
  const info={stage,name,at,count,message:String(error?.message||error).slice(0,180),kind:String(error?.name||'Error').slice(0,40)};
  totalFaults++;ring.push(info);if(ring.length>limit)ring.shift();try{report(info,error)}catch{}
 }
 function frameStart(at=clock()){attempts++;lastFrame=at}
 function frameComplete(at=clock()){complete++;lastComplete=at;coreFailures=0}
 function frameFailed(error,at=clock()){coreFailures++;if(coreFailures<=3||coreFailures%20===0)record('frame',error,coreFailures,at,'main');return Math.min(1000,coreFailures<3?0:100*2**Math.min(4,coreFailures-3))}
 function hook(fn,index,args,at=clock()){
  let state=hooks.get(fn);if(state&&at<state.retryAt)return false;
  try{fn(...args);if(state)hooks.delete(fn);return true}
  catch(error){state??={failures:0,retryAt:0,name:label(fn,index)};state.failures++;state.retryAt=at+(state.failures<2?0:Math.min(8000,500*2**Math.min(4,state.failures-2)));hooks.set(fn,state);record('hook',error,state.failures,at,state.name);return false}
 }
 function clean(list){for(const key of hooks.keys())if(!list.includes(key))hooks.delete(key)}
 return {frameStart,frameComplete,frameFailed,hook,clean,recoveredOrphan:()=>{orphanRecoveries++},snapshot:()=>({orphanRecoveries,attempts,complete,lastFrame,lastComplete,coreFailures,totalFaults,backoff:[...hooks.values()].map(x=>({...x})),recent:ring.map(x=>({...x}))})}
}

// Only restore a started, single-player world when no deliberate pause owner
// exists. Never resume the title, an online connection, a minigame or mission UI.
export function orphanedSimulation(G,visible){
 return !!G.started&&!G.onlineMode&&!G.switchingWorld&&!G.playing&&!G.cinematicActive?.()&&!G.minigameActive&&!G.missionResultOpen&&!G.onlinePanelOpen&&!G.phoneOpen&&!G.wheelOpen&&!G.airport?.tripActive&&!G.ferry?.tripActive&&
 !['gs','mvpause','bigmap','missionComplete','cityGameOverlay','cityPokerHUD','panel','loading'].some(visible)
}
// Small local simulation-time scheduler: unlike wall-clock setTimeout, pending
// world actions wait while the map/menu pauses offline gameplay.
export function createWorldTimers({limit=128}={}){
 let next=1;const queue=new Map();
 function defer(owner,ms,fn){if(typeof fn!=='function'||!Number.isFinite(ms)||ms<0||queue.size>=limit)return null;const id=next++;queue.set(id,{id,owner,remaining:Math.min(120000,ms),fn});return id}
 function cancel(id){return queue.delete(id)}
 function tick(owner,dt,run=fn=>fn()){for(const row of [...queue.values()]){if(row.owner!==owner){queue.delete(row.id);continue}row.remaining-=Math.max(0,dt)*1000;if(row.remaining<=0){queue.delete(row.id);run(row.fn,row.id)}}}
 return {defer,cancel,tick,get size(){return queue.size}}
}
