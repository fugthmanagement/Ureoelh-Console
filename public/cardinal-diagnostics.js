// Local, bounded, intentionally public-to-the-browser simulation observations.
// Not authorization, server telemetry, gameplay state or a cloud synchronization path.
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.UreoelhDiagnostics=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const games=Object.freeze(['citybreakout','qicube','murim','fps']);
 const systems=Object.freeze(['genesis','goap','qlearning','neural','habitat','mission','companion']);
 const counters=Object.freeze(['agents','npcCount','active','queued','completed','failed','pending','stateCount','qValues','decisions','plans','steps','blueprints','generated','rooms','doors','streamed','alive','down','registered','events','residents']);
 const flags=Object.freeze(['connected','enabled']);
 const qScalars=Object.freeze(['qMin','qMax','qMean']);
 // Only the approved keys and numeric/boolean scalar values ever cross this boundary.
 function normalize(summary){
  if(!summary||typeof summary!=='object'||Array.isArray(summary))return null;
  const out={};
  for(const key of counters){const n=summary[key];if(typeof n==='number'&&Number.isFinite(n)&&n>=0)out[key]=Math.min(1e7,Math.floor(n));}
  for(const key of qScalars){const n=summary[key];if(typeof n==='number'&&Number.isFinite(n))out[key]=Math.round(Math.max(-1e6,Math.min(1e6,n))*1000)/1000;}
  for(const key of flags)if(typeof summary[key]==='boolean')out[key]=summary[key];
  return Object.keys(out).length?out:null;
 }
 // Count finite values from simple simulator Q/preference tables only; never
 // include action/state labels, entity IDs, or arbitrary data in the report.
 function summarizeQ(tables){
  let count=0,states=0,min=Infinity,max=-Infinity,total=0;
  function add(n){if(typeof n==='number'&&Number.isFinite(n)&&count<20000){count++;min=Math.min(min,n);max=Math.max(max,n);total+=n}}
  for(const table of tables||[]){if(!table||typeof table!=='object')continue;const values=Object.values(table).slice(0,256);if(values.some(x=>typeof x==='number'))states++;
   for(const v of values){if(v&&typeof v==='object'){const nested=Object.values(v).slice(0,256);if(nested.some(x=>typeof x==='number'))states++;for(const n of nested)add(n)}else add(v)}}
  return {qValues:count,stateCount:states,...(count?{qMin:min,qMax:max,qMean:total/count}:{})};
 }
 const labels=Object.freeze({genesis:'Genesis actor simulation',goap:'Goal-oriented planning (GOAP)',qlearning:'Q-learning / preferences',neural:'Neural network',habitat:'Cardinal habitats',mission:'Cardinal missions',companion:'Cardinal companions'});
 const prefix='ureoelh-cardinal-diag-v1:',freshMs=15000,retentionMs=86400000;
 const gameKey=g=>g==='vectorstrike'?'fps':g;
 // Narrow exception to aggregate-only reporting: synthetic City resident numbers,
 // known simulated goal/decision enums, and summarized Q statistics. No names,
 // locations, relationships, health, account or save records.
 const brainGame='citybreakout',brainKey=prefix+'brain:'+brainGame,brainCap=32;
 const goals=new Set(['patrol','work','home','shelter','errands','social','recover','report','respond','safety','court','offscreen-routine']);
 const engines=new Set(['GOAP','Q-learning']);
 const residentTaskPhases=new Set(['deferred','planned','travel','blocked','performing','completed','failed','cancelled']);
 const residentTaskOutcomes=new Set(['arrived','visited','work-credited','work-already-credited','purchase','insufficient-funds','cooldown','safe','hearing','expired','superseded','interrupted','reconciled']);
 function normalizeBrains(input){
  if(!Array.isArray(input))return [];
  const seen=new Set(),rows=[];
  for(const raw of input.slice(0,400)){
   if(!raw||!Number.isInteger(raw.id)||raw.id<0||raw.id>=400||seen.has(raw.id)||!engines.has(raw.engine))continue;
   const row={id:raw.id,engine:raw.engine,goal:goals.has(raw.goal)?raw.goal:'unclassified'};if(residentTaskPhases.has(raw.taskPhase))row.taskPhase=raw.taskPhase;if(residentTaskOutcomes.has(raw.taskOutcome))row.taskOutcome=raw.taskOutcome;
   const q=normalize(raw.q),metrics={};if(q)for(const k of ['stateCount','qValues',...qScalars])if(Object.hasOwn(q,k))metrics[k]=q[k];
   if(Object.keys(metrics).length)row.q=metrics;
   rows.push(row);seen.add(raw.id);
  }
  return rows;
 }
 const key=(g,s)=>prefix+g+':'+s;
 function createStore({storage,clock=()=>Date.now(),notify=()=>{}}={}){
  const memory=new Map(),lastWrite=new Map();
  const storageRef=()=>{try{return storage===undefined?root.localStorage:storage}catch{return null}};
  function publish(game,system,input){
   game=gameKey(game);
   if(!games.includes(game)||!systems.includes(system))return false;
   const summary=normalize(input);if(!summary)return false;
   const k=key(game,system),at=clock();if(!Number.isFinite(at)||at<=0)return false;
   // Throttle both writes and UI notifications. No unbounded event history.
   if(lastWrite.has(k)&&at-lastWrite.get(k)<900&&at>=lastWrite.get(k))return false;
   lastWrite.set(k,at);
   const item={game,system,at,summary};memory.set(k,item);
   try{storageRef()?.setItem(k,JSON.stringify(item))}catch{}
   try{notify(item)}catch{}
   return true;
  }
  function valid(item,g,s,now){
   if(!item||item.game!==g||item.system!==s||!Number.isFinite(item.at)||item.at<=0||item.at>now+1000||now-item.at>retentionMs)return null;
   const summary=normalize(item.summary);if(!summary)return null;
   return {game:g,system:s,at:item.at,summary,status:now-item.at<=freshMs?'recent':'last observed'};
  }
  function publishBrains(game,input){
   if(game!==brainGame||!Array.isArray(input))return false;
   const at=clock();if(!Number.isFinite(at)||at<=0)return false;
   if(lastWrite.has(brainKey)&&at-lastWrite.get(brainKey)<900&&at>=lastWrite.get(brainKey))return false;
   const rows=normalizeBrains(input);
   // Include a useful sample of both observed planners if present, rather than
   // filling all slots with the most numerous engine.
   const learned=rows.filter(x=>x.engine==='Q-learning').slice(0,8),goap=rows.filter(x=>x.engine==='GOAP');
   const sample=[...learned,...goap].slice(0,brainCap);
   const item={game:brainGame,at,observed:rows.length,rows:sample};
   lastWrite.set(brainKey,at);memory.set(brainKey,item);
   try{storageRef()?.setItem(brainKey,JSON.stringify(item))}catch{}
   try{notify(item)}catch{}
   return true;
  }
  function validBrain(item,now){
   if(!item||item.game!==brainGame||!Number.isFinite(item.at)||item.at<=0||item.at>now+1000||now-item.at>retentionMs||!Array.isArray(item.rows))return null;
   const rows=normalizeBrains(item.rows).slice(0,brainCap);
   if(!Number.isInteger(item.observed)||item.observed<rows.length||item.observed>400)return null;
   return {game:brainGame,at:item.at,observed:item.observed,rows,status:now-item.at<=freshMs?'recent':'last observed'};
  }
  function brainSnapshot(){
   const now=clock(),local=validBrain(memory.get(brainKey),now);let stored=null;
   try{const raw=storageRef()?.getItem(brainKey);if(raw&&raw.length<16384)stored=validBrain(JSON.parse(raw),now)}catch{}
   return stored&&(!local||stored.at>=local.at)?stored:local;
  }
  function snapshots(){
   const now=clock(),out=[];
   for(const g of games)for(const s of systems){
    const k=key(g,s),local=valid(memory.get(k),g,s,now);let stored=null;
    try{const raw=storageRef()?.getItem(k);if(raw&&raw.length<2048)stored=valid(JSON.parse(raw),g,s,now)}catch{}
    const best=stored&&(!local||stored.at>=local.at)?stored:local;
    if(best)out.push(best);
   }
   return out;
  }
  return Object.freeze({publish,snapshots,publishBrains,brainSnapshot});
 }
 const store=createStore({notify:()=>{if(typeof root.dispatchEvent==='function'&&typeof root.CustomEvent==='function')root.dispatchEvent(new root.CustomEvent('ureoelh-cardinal-diagnostics'));}});
 return Object.freeze({createStore,normalize,summarizeQ,games,systems,labels,prefix,freshMs,retentionMs,publish:store.publish,snapshots:store.snapshots,publishBrains:store.publishBrains,brainSnapshot:store.brainSnapshot});
});
