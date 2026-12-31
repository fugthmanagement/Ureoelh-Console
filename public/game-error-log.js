// Local diagnostic ring shared by Ureoelh games. Never transmits data, reads
// game saves, captures console.log, or stores arbitrary argument objects.
(function(root,factory){
 const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;
 else if(!root.UreoelhGameErrors)root.UreoelhGameErrors=api.install();
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const KEY='ureoelh-game-error-log-v1',LIMIT=100,MAX_TEXT=240,MAX_AGE=7*86400000;
 const idNames=Object.freeze({'city.html':'Maverick City','vector3d.html':'Vector Strike','murim.html':'Starland Wuxia','qicube.html':'Qi Cube','sports.html':'Sports','play.html':'Arcade / classic','kids.html':'Little Explorers','index.html':'Console','genesis-console.html':'Genesis','game-debug.html':'Diagnostics'});
 function file(value){const raw=String(value||'');if(!raw)return '';let name='';try{name=new URL(raw,root.location?.href||'https://local.invalid/').pathname.split('/').pop()||''}catch{name=raw.split(/[\\/]/).at(-1).split(/[?#]/)[0]}name=name.replace(/[^a-z0-9_.-]/gi,'');return /\.(?:js|mjs|html|css|json|glb|gltf|bin|mp3|ogg|wav|png|jpg|jpeg|webp|svg|wasm|woff2?|ttf)$/i.test(name)&&name.length<=75&&!/[A-Za-z0-9_-]{28,}/.test(name)?name:'[resource]'}
 function redact(value){let s=String(value||'');return s.replace(/https?:\/\/[^\s<>"'\)]+/gi,x=>file(x)||'[url]').replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,'[email]').replace(/\b(Bearer\s+|(?:api.?key|token|authorization|password|secret|cookie|email|uid)\s*[:=]\s*)[^\s,;]+/gi,'$1[redacted]').replace(/\b[A-Za-z0-9_-]{28,}\b/g,'[opaque]').replace(/\b\d{8,}\b/g,'[number]').replace(/(?:\/[^\s/:]+){3,}/g,x=>file(x)||'[path]').replace(/[\u0000-\u001f]+/g,' ').trim().slice(0,MAX_TEXT)}
 function stackFrames(error){const raw=String(error?.stack||'').split('\n').slice(1,9),out=[];for(const line of raw){const m=line.match(/(?:https?:\/\/[^\s()]+\/|[\\/])?([a-zA-Z0-9_.-]+\.(?:js|mjs|html)):(\d+):(\d+)/);if(!m)continue;const name=file(m[1]);if(name==='[resource]')continue;const row=name+':'+m[2]+':'+m[3];if(!out.includes(row))out.push(row);if(out.length>=5)break}return out}
 const knownStages=new Set(['window-error','promise','resource','console-error','frame','hook','watchdog','recovery']);
 function normalize(input,now=Date.now(),game='Console'){
  const error=input.error;return {id:String(input.id||now.toString(36)+'-'+Math.random().toString(36).slice(2,8)).slice(0,35),at:Number.isFinite(input.at)?input.at:now,game:Object.values(idNames).includes(input.game)?input.game:game,stage:knownStages.has(input.stage)?input.stage:'console-error',message:redact(input.message||error?.message||'Unknown error'),source:file(input.source||''),line:Number.isInteger(input.line)&&input.line>=0?Math.min(1e7,input.line):0,column:Number.isInteger(input.column)&&input.column>=0?Math.min(1e7,input.column):0,frames:Array.isArray(input.frames)?input.frames.filter(x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]+\.(?:js|mjs|html):\d+:\d+$/.test(x)).slice(0,5):stackFrames(error),count:Math.max(1,Math.min(1e6,Math.floor(Number(input.count)||1)))}
 }
 function createStore({storage,game='Console',clock=()=>Date.now(),onChange=()=>{}}={}){
  let rows=[];const load=()=>{try{const x=JSON.parse(storage?.getItem(KEY)||'[]');return Array.isArray(x)?x.slice(-LIMIT).filter(r=>r&&Number.isFinite(r.at)&&clock()-r.at<MAX_AGE&&r.at<=clock()+1000).map(r=>normalize(r,clock(),game)):[]}catch{return[]}};
  rows=load();function flush(){try{const existing=load(),merged=new Map(existing.map(r=>[r.id,r]));for(const r of rows)merged.set(r.id,r);rows=[...merged.values()].sort((a,b)=>a.at-b.at).slice(-LIMIT);storage?.setItem(KEY,JSON.stringify(rows));return true}catch{return false}}
  function record(input={}){const r=normalize(input,clock(),game),p=rows.at(-1);if(p&&p.game===r.game&&p.stage===r.stage&&p.message===r.message&&p.source===r.source&&r.at-p.at<=4000){p.count=Math.min(1e6,p.count+1);p.at=r.at}else{rows.push(r);rows=rows.slice(-LIMIT)}try{onChange()}catch{}return r}
  return {record,flush,snapshot:()=>{const all=new Map(load().map(r=>[r.id,r]));for(const r of rows)all.set(r.id,r);return [...all.values()].sort((a,b)=>a.at-b.at).slice(-LIMIT).map(r=>({...r,frames:[...r.frames]}))},clear(){rows=[];try{storage?.removeItem(KEY)}catch{}},key:KEY}
 }
 function install(){
  let storage=null;try{storage=root.localStorage}catch{}const game=idNames[file(root.location?.pathname||'')]||'Console';let timer=null,store;
  const flush=()=>{if(timer!==null){clearTimeout(timer);timer=null}store.flush()};store=createStore({storage,game,onChange:()=>{if(timer===null)timer=setTimeout(flush,1000)}});
  root.addEventListener?.('error',e=>{if(e.target&&e.target!==root&&e.target.tagName){const source=file(e.target.currentSrc||e.target.src||e.target.href);store.record({stage:'resource',message:'Resource could not load: '+(source||e.target.tagName),source});return}store.record({stage:'window-error',message:e.message,error:e.error,source:e.filename,line:e.lineno,column:e.colno})},true);
  root.addEventListener?.('unhandledrejection',e=>{const r=e.reason;store.record({stage:'promise',message:typeof r==='string'?r:r?.message||'Unhandled promise rejection',error:r instanceof Error?r:null})});
  const old=root.console?.error?.bind(root.console);if(old)root.console.error=(...args)=>{try{const err=args.find(a=>a instanceof Error),first=args.find(a=>typeof a==='string');if(first!=='Maverick City world fault')store.record({stage:'console-error',message:[first,err?.message].filter(Boolean).join(' · ')||'Console error (object omitted)',error:err})}catch{}old(...args)};
  root.addEventListener?.('pagehide',flush);root.document?.addEventListener('visibilitychange',()=>{if(root.document.hidden)flush()});
  return {record:store.record,flush,snapshot:store.snapshot,clear:()=>{if(timer!==null){clearTimeout(timer);timer=null}store.clear()},game}
 }
 return {createStore,install,redact,stackFrames,LIMIT,KEY}
});
