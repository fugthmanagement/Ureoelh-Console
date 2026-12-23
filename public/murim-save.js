/* Starland save layer. Validated writes: the previous good copy is kept (:prev and :backup) and is never overwritten by a failed or invalid write. */
(function(){const prefix='starland-save-v2:',legacy='starland-wuxia-v1';
function valid(s){return s&&s.version===2&&Array.isArray(s.npcs)&&Array.isArray(s.territories)&&Number.isFinite(s.x)&&Number.isFinite(s.z)&&typeof s.name==='string'}
function read(k){try{const r=JSON.parse(localStorage.getItem(k));return valid(r?.state)?r:null}catch{return null}}
/* newest valid copy wins only when the main copy is missing or damaged */
function get(i){return read(prefix+i)||read(prefix+i+':prev')||read(prefix+i+':backup')}
function source(i){return read(prefix+i)?'main':read(prefix+i+':prev')?'prev':read(prefix+i+':backup')?'backup':null}
function status(i){const k=prefix+i,raw=localStorage.getItem(k),m=read(k),src=source(i);return {slot:i,exists:raw!=null||!!src,source:src,damaged:raw!=null&&!m,savedAt:(get(i)||{}).savedAt||0}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){throw e}}
function write(i,s){if(!valid(s))throw Error('Invalid world');const k=prefix+i;let text;try{text=JSON.stringify({savedAt:Date.now(),state:s})}catch(e){throw Error('Save data could not be serialised: '+e.message)}
 const r=JSON.parse(text);if(!valid(r.state))throw Error('Serialised world failed validation');
 const old=read(k);const rawOld=old?JSON.stringify(old):null;
 // keep last good copy before touching main; throttled long-term backup every minute
 try{if(rawOld){put(k+':prev',rawOld);const b=read(k+':backup');if(!b||Date.now()-b.savedAt>60000)put(k+':backup',rawOld)}}catch{try{localStorage.removeItem(k+':backup')}catch{}}
 try{put(k,text)}catch(e){try{localStorage.removeItem(k+':backup');put(k,text)}catch(e2){throw Error('Storage full or unavailable ('+(e2.name||e2.message)+'); your previous save is untouched')}}
 const back=read(k);if(!back||back.savedAt!==r.savedAt||localStorage.getItem(k).length!==text.length){if(rawOld)try{localStorage.setItem(k,rawOld)}catch{}throw Error('Save verification failed; previous save restored')}
 return r.savedAt}
function migrate(){if([1,2,3,4,5].some(get))return;try{const s=JSON.parse(localStorage.getItem(legacy));if(valid(s))write(1,s)}catch{}}
function parse(raw){const r=JSON.parse(raw),s=r.state||r;if(!valid(s))throw Error('Invalid save file');return s}
let cloudAt={},cloudQueue={};
async function cloudRead(i){try{const api=window.UreoelhCloud;if(!api?.user||!api.loadWorld)return null;const r=await api.loadWorld('starland-slot-'+i),state=r?.state||r;if(!valid(state))return null;return {savedAt:r?.savedAt||Date.now(),state:JSON.parse(JSON.stringify(state))}}catch{return null}}
function cloudWrite(i,s,force=false){const api=window.UreoelhCloud;if(!api?.user||!api.saveWorld||!valid(s))return Promise.resolve(false);const now=Date.now();if(!force&&now-(cloudAt[i]||0)<60000)return Promise.resolve(false);let snapshot;try{snapshot=JSON.parse(JSON.stringify(s));if(!valid(snapshot))return Promise.resolve(false)}catch{return Promise.resolve(false)}cloudAt[i]=now;const key=String(i),prior=cloudQueue[key]||Promise.resolve();const job=prior.catch(()=>false).then(()=>api.saveWorld('starland-slot-'+i,{savedAt:now,state:snapshot})).then(()=>true).catch(()=>false);cloudQueue[key]=job;return job}
window.StarlandSave={get,write,migrate,parse,cloudRead,cloudWrite,status,source,backup:i=>read(prefix+i+':backup'),prev:i=>read(prefix+i+':prev'),valid}})();
