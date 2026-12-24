/* Starland save layer. Validated writes: the previous good copy is kept (:prev and :backup) and is never overwritten by a failed or invalid write. */
(function(){const prefix='starland-save-v2:',legacy='starland-wuxia-v1';
function valid(s){return s&&s.version===2&&Array.isArray(s.npcs)&&Array.isArray(s.territories)&&Number.isFinite(s.x)&&Number.isFinite(s.z)&&typeof s.name==='string'}
/* LZW for big worlds: ASCII-only JSON in, one UTF-16 unit per code out (stays below the surrogate range). */
const MARK='lz1:',MAX=0xD700;
function pack(text){const a=text.replace(/[\u0080-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));const d=new Map(),out=[];let next=128,w=a.charCodeAt(0);for(let i=1;i<a.length;i++){const c=a.charCodeAt(i),key=w*128+c,hit=d.get(key);if(hit!==undefined){w=hit;continue}out.push(String.fromCharCode(w));if(next<MAX)d.set(key,next++);w=c}out.push(String.fromCharCode(w));return MARK+out.join('')}
function unpack(raw){if(!raw||!raw.startsWith(MARK))return raw;const d=[];for(let i=0;i<128;i++)d[i]=String.fromCharCode(i);let prev=d[raw.charCodeAt(MARK.length)];const out=[prev];for(let i=MARK.length+1;i<raw.length;i++){const k=raw.charCodeAt(i),cur=k<d.length?d[k]:prev+prev[0];out.push(cur);if(d.length<MAX)d.push(prev+cur[0]);prev=cur}return out.join('')}
/* Spare copies only; never a slot's main save. */
function freeSpace(i){const spare=[prefix+i+':backup'];for(const n of [1,2,3,4,5]){spare.push('starland-undo-v1:'+n);if(n!==i)spare.push(prefix+n+':backup',prefix+n+':prev')}for(const k of spare)try{localStorage.removeItem(k)}catch{}}
function read(k){try{const r=JSON.parse(unpack(localStorage.getItem(k)));return valid(r?.state)?r:null}catch{return null}}
/* newest valid copy wins only when the main copy is missing or damaged */
function get(i){return read(prefix+i)||read(prefix+i+':prev')||read(prefix+i+':backup')}
function source(i){return read(prefix+i)?'main':read(prefix+i+':prev')?'prev':read(prefix+i+':backup')?'backup':null}
function status(i){const k=prefix+i,raw=localStorage.getItem(k),m=read(k),src=source(i);return {slot:i,exists:raw!=null||!!src,source:src,damaged:raw!=null&&!m,savedAt:(get(i)||{}).savedAt||0}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){throw e}}
/* Background save: the slow packing runs in a worker and nothing is re-read or re-unpacked, so play does not stall. */
const gen={},trusted={},backupAt={},jobs=new Map();let worker=null,jobId=0;
function packAsync(text){if(!worker){const src='const MARK='+JSON.stringify(MARK)+',MAX='+MAX+';'+pack.toString()+';onmessage=e=>postMessage({id:e.data.id,out:pack(e.data.text)})';const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));worker=new Worker(url);
 worker.onmessage=e=>{jobs.get(e.data.id)?.ok(e.data.out);jobs.delete(e.data.id)};worker.onerror=()=>{for(const j of jobs.values())j.no(Error('save worker failed'));jobs.clear();worker=null}}
 return new Promise((ok,no)=>{const id=++jobId;jobs.set(id,{ok,no});worker.postMessage({id,text})})}
async function writeAsync(i,s){if(!valid(s))throw Error('Invalid world');const g=gen[i]=(gen[i]||0)+1,k=prefix+i,savedAt=Date.now();let stored;
 try{const text=JSON.stringify({savedAt,state:s});stored=text.length>900000?await packAsync(text):text}catch{return g===gen[i]?write(i,s):null}
 if(g!==gen[i])return null;/* a newer save happened meanwhile */
 const old=localStorage.getItem(k);
 if(old!==null&&(old===trusted[k]||read(k)))try{put(k+':prev',old);if(savedAt-(backupAt[k]||0)>60000){put(k+':backup',old);backupAt[k]=savedAt}}catch{try{localStorage.removeItem(k+':backup')}catch{}}
 try{put(k,stored)}catch{return write(i,s)}
 trusted[k]=stored;return savedAt}
function write(i,s){if(!valid(s))throw Error('Invalid world');gen[i]=(gen[i]||0)+1;const k=prefix+i;let text;try{text=JSON.stringify({savedAt:Date.now(),state:s})}catch(e){throw Error('Save data could not be serialised: '+e.message)}
 const r=JSON.parse(text);if(!valid(r.state))throw Error('Serialised world failed validation');
 const old=read(k);let rawOld=old?JSON.stringify(old):null;if(rawOld&&rawOld.length>900000)rawOld=pack(rawOld);/* three plain copies of a big world do not fit */
 // keep last good copy before touching main; throttled long-term backup every minute
 try{if(rawOld){put(k+':prev',rawOld);const b=read(k+':backup');if(!b||Date.now()-b.savedAt>60000)put(k+':backup',rawOld)}}catch{try{localStorage.removeItem(k+':backup')}catch{}}
 let stored=text;const fits=v=>{try{put(k,v);stored=v;return true}catch(e){return e}};let r1=fits(text);if(r1!==true)r1=fits(pack(text));if(r1!==true){freeSpace(i);r1=fits(pack(text))}if(r1!==true)throw Error('Storage full or unavailable ('+(r1.name||r1.message)+'); your previous save is untouched');
 const back=read(k);if(!back||back.savedAt!==r.savedAt||localStorage.getItem(k).length!==stored.length){if(rawOld)try{localStorage.setItem(k,rawOld)}catch{}throw Error('Save verification failed; previous save restored')}
 return r.savedAt}
function migrate(){if([1,2,3,4,5].some(get))return;try{const s=JSON.parse(localStorage.getItem(legacy));if(valid(s))write(1,s)}catch{}}
function parse(raw){const r=JSON.parse(raw),s=r.state||r;if(!valid(s))throw Error('Invalid save file');return s}
let cloudAt={},cloudQueue={};
async function cloudRead(i){try{const api=window.UreoelhCloud;if(!api?.user||!api.loadWorld)return null;const r=await api.loadWorld('starland-slot-'+i),state=r?.state||r;if(!valid(state))return null;return {savedAt:r?.savedAt||Date.now(),state:JSON.parse(JSON.stringify(state))}}catch{return null}}
function cloudWrite(i,s,force=false){const api=window.UreoelhCloud;if(!api?.user||!api.saveWorld||!valid(s))return Promise.resolve(false);const now=Date.now();if(!force&&now-(cloudAt[i]||0)<60000)return Promise.resolve(false);let snapshot;try{snapshot=JSON.parse(JSON.stringify(s));if(!valid(snapshot))return Promise.resolve(false)}catch{return Promise.resolve(false)}cloudAt[i]=now;const key=String(i),prior=cloudQueue[key]||Promise.resolve();const job=prior.catch(()=>false).then(()=>api.saveWorld('starland-slot-'+i,{savedAt:now,state:snapshot})).then(()=>true).catch(()=>false);cloudQueue[key]=job;return job}
window.StarlandSave={pack,unpack,get,write,writeAsync,migrate,parse,cloudRead,cloudWrite,status,source,backup:i=>read(prefix+i+':backup'),prev:i=>read(prefix+i+':prev'),valid}})();
