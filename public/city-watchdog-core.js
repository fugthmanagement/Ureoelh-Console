// A heartbeat is successful completed simulation frames, not player motion.
// The watchdog itself is independent of requestAnimationFrame.
export function createHeartbeatWatchdog({clock=()=>performance.now(),stallMs=5500,softGraceMs=4500,captureMs=10000,settleMs=2200,onSoft=()=>{},onFallback=()=>{},onCapture=()=>false,onLog=()=>{}}={}){
 let active=false,owner=null,lastBeat=null,lastProgress=0,stableSince=0,lastFault=null,nextCapture=0,softAt=null,softProgress=null,exhausted=false,softCount=0,fullCount=0,captures=0;
 function tick({enabled,world,heartbeat,faults=0,safe=true,canFallback=true}={}){
  const now=clock();
  if(!enabled||!Number.isFinite(heartbeat)){
   active=false;softAt=null;softProgress=null;owner=world;return
  }
  if(!active||world!==owner){active=true;owner=world;lastBeat=heartbeat;lastProgress=stableSince=now;lastFault=faults;softAt=null;softProgress=null;nextCapture=now+settleMs;exhausted=false;return}
  const progressed=heartbeat!==lastBeat;if(progressed){lastBeat=heartbeat;lastProgress=now;if(softAt!==null&&softProgress===null)softProgress=now;if(exhausted&&now-stableSince>60000)exhausted=false}
  if(lastFault!==faults){lastFault=faults;stableSince=now;nextCapture=Math.max(nextCapture,now+settleMs)}
  const lag=now-lastProgress;
  if(softAt!==null&&softProgress!==null&&lag<1800&&now-softProgress>=3500){onLog('Soft frame restart recovered the live world.');softAt=null;softProgress=null;stableSince=now;nextCapture=now+settleMs}

  if(lag>=stallMs&&!exhausted){
   if(softAt===null){softAt=now;softProgress=null;softCount++;onLog('True frame heartbeat stall; scheduling a single soft restart.');try{onSoft()}catch(e){onLog('Soft frame scheduling failed: '+String(e?.message||e).slice(0,100))}return}
   if(now-softAt>=softGraceMs){exhausted=true;stableSince=now;if(canFallback){fullCount++;onLog('Frame heartbeat did not recover; preparing one bounded local reload.');try{onFallback()}catch(e){onLog('Local reload preparation failed: '+String(e?.message||e).slice(0,100))}}else onLog('Recovery limit reached; no automatic reload.');return}
  }
  if(progressed&&!exhausted&&softAt===null&&lag<Math.min(stallMs,1800)&&now>=nextCapture&&now-stableSince>=settleMs){
   try{const valid=typeof safe==='function'?safe():safe;if(valid&&onCapture()){captures++;nextCapture=now+captureMs}else nextCapture=now+2000}catch(e){onLog('Safe checkpoint skipped: '+String(e?.message||e).slice(0,100));nextCapture=now+captureMs}
  }
 }
 return {tick,stats:()=>({active,softCount,fullCount,captures,stalled:softAt!==null,exhausted,lastProgress,lastBeat})}
}
export const CHECKPOINT_LIMIT=1400000,RESIDENT_LIMIT=96;
export const validRecoveryState=s=>!!s&&typeof s==='object'&&!Array.isArray(s)&&Number.isFinite(s.x)&&Number.isFinite(s.z)&&Number.isFinite(s.cash)&&Number.isFinite(s.hp)&&s.hp>0&&Math.abs(s.x)<10000&&Math.abs(s.z)<10000;
const validRow=r=>r&&Number.isInteger(r.id)&&r.id>=0&&r.id<10000&&Number.isFinite(r.x)&&Number.isFinite(r.z)&&Math.abs(r.x)<5000&&Math.abs(r.z)<5000;
export function makeSafeCheckpoint({state,epoch,residents=[],at=Date.now(),id}){
 if(typeof epoch!=='string'||epoch.length<1||epoch.length>80||!validRecoveryState(state)||!Number.isFinite(at))return null;
 let saved;try{const raw=JSON.stringify(state);if(raw.length>CHECKPOINT_LIMIT)return null;saved=JSON.parse(raw)}catch{return null}
 if(!validRecoveryState(saved))return null;saved.recoveryEpoch=epoch;saved.savedAt=at;
 // Explicit stable outdoor locations update the corresponding durable resident
 // rows, not temporary meshes, AI goals, physics, or references to the scene.
 const rows=[],seen=new Set();if(!saved.population||typeof saved.population!=='object'||Array.isArray(saved.population))saved.population={};
 for(const q of residents){if(rows.length>=RESIDENT_LIMIT)break;if(!validRow(q)||seen.has(q.id)||saved.population[q.id]?.deceased)continue;seen.add(q.id);const r={id:q.id,x:Math.round(q.x*10)/10,z:Math.round(q.z*10)/10};rows.push(r);if(!saved.population[q.id]||typeof saved.population[q.id]!=='object'||Array.isArray(saved.population[q.id]))saved.population[q.id]={trust:0,encounters:0,events:[],q:{},citations:0};const m=saved.population[q.id];m.location={x:r.x,z:r.z}}
 const out={v:1,id:String(id||at.toString(36)+'-'+Math.random().toString(36).slice(2,8)).slice(0,40),epoch,at,state:saved,residents:rows};
 try{return JSON.stringify(out).length<=CHECKPOINT_LIMIT?out:null}catch{return null}
}
export function createRecoveryStore({storage,session,key,clock=()=>Date.now(),cooldownMs=300000}){
 const cp=key+':watchdog-last-good',boot=key+':watchdog-boot',limit=key+':watchdog-reload-at',backup=key+':watchdog-previous-autosave';
 const read=(s,k,max=CHECKPOINT_LIMIT)=>{try{const v=s?.getItem(k);return v&&v.length<=max?JSON.parse(v):null}catch{return null}};
 const write=(s,k,v)=>{try{const raw=JSON.stringify(v);if(raw.length>CHECKPOINT_LIMIT||!s)return false;s.setItem(k,raw);return true}catch{return false}};
 function readCheckpoint(now=clock()){const x=read(storage,cp);return x?.v===1&&typeof x.id==='string'&&typeof x.epoch==='string'&&x.epoch===x.state?.recoveryEpoch&&Number.isFinite(x.at)&&x.at<=now+1000&&now-x.at<120000&&validRecoveryState(x.state)&&Array.isArray(x.residents)&&x.residents.length<=RESIDENT_LIMIT?x:null}
 function capture(x){return !!x&&write(storage,cp,x)}
 function canReload(){try{if(!session)return false;const last=Number(session.getItem(limit)||0);return !last||clock()-last>=cooldownMs||clock()<last}catch{return false}}
 function prepare({epoch,checkpointId,autosave}){
  if(!canReload())return null;let mode='autosave',x=readCheckpoint();const now=clock();
  if(x&&x.id===checkpointId&&x.epoch===epoch){
   // Keep the previous autosave as a single local rollback copy. If storage
   // is full, retain ordinary autosave rather than overwrite unsafely.
   let rawText=null;try{rawText=storage?.getItem(key)}catch{}const raw=read(storage,key);
   if(!rawText||rawText.length<=CHECKPOINT_LIMIT&&raw&&write(storage,backup,{v:1,at:now,state:raw}))mode='checkpoint'
  }
  if(mode==='autosave'&&!validRecoveryState(autosave))return null;
  const marker={v:1,mode,epoch,checkpointId:mode==='checkpoint'?x.id:null,at:now};
  try{session.setItem(limit,String(now));if(!write(session,boot,marker))return null;return marker}catch{return null}
 }
 function consume(autosave){let marker=null;try{marker=read(session,boot,1024);session?.removeItem(boot)}catch{}const now=clock();if(!marker||marker.v!==1||!Number.isFinite(marker.at)||now-marker.at>120000||marker.at>now+1000)return null;
  if(marker.mode==='checkpoint'){const x=readCheckpoint(marker.at);if(x?.id===marker.checkpointId&&x.epoch===marker.epoch)return {state:x.state,mode:'checkpoint',residents:x.residents.length}}
  return validRecoveryState(autosave)?{state:autosave,mode:'autosave',residents:0}:null
 }
 function previous(){const x=read(storage,backup);return x?.v===1&&Number.isFinite(x.at)&&validRecoveryState(x.state)?x:null}
 return {capture,readCheckpoint,canReload,prepare,consume,previous,keys:{checkpoint:cp,boot,backup,limit}}
}
