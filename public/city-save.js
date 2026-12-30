// Versioned, bounded snapshots separate from the live autosave; no nested copies.
export function createCitySlots(storage,key){
 const read=k=>{try{const v=JSON.parse(storage.getItem(k)||'null');return v&&typeof v==='object'?v:null}catch{return null}};
 const write=(k,v)=>{try{storage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const slot=n=>key+':slot:'+n,check=key+':mission-checkpoint';
 const state=v=>v&&typeof v==='object'&&Number.isFinite(v.x)&&Number.isFinite(v.z)&&Number.isFinite(v.cash)?v:null;
 const record=(s,label)=>({version:1,label:String(label).slice(0,90),savedAt:Date.now(),data:JSON.parse(JSON.stringify(s))});
 const clearCheckpoint=()=>{try{storage.removeItem(check)}catch{}};
 // Begin a different world only after the replacement autosave has been safely
 // written. Never delete/manual-slot data even on quota errors or retries.
 function startNew(s){if(!state(s)||!write(key,{...s,savedAt:Date.now(),freshStartPending:true}))return false;clearCheckpoint();return true}
 return {autosave:()=>state(read(key)),startNew,list:()=>[1,2,3].map(n=>({id:n,record:read(slot(n))})),save:(n,s,label='Manual save')=>[1,2,3].includes(n)&&!!state(s)&&write(slot(n),record(s,label)),load:n=>state(read(slot(n))?.data),
  checkpoint:(s,label)=>!!state(s)&&write(check,record(s,label)),getCheckpoint:()=>read(check),restoreCheckpoint:()=>state(read(check)?.data),clearCheckpoint,
  restore:s=>!!state(s)&&write(key,{...s,savedAt:Date.now()})};
}
