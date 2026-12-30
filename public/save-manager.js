/* Local save portability; no network, auth storage, tokens, parental PINs or gameplay scripts. */
(function(root){
'use strict';
const FORMAT='ureoelh-saves-v1',VERSION=1,MAX_FILE=16*1024*1024,MAX_ENTRY=6*1024*1024,MAX_ENTRIES=512;
const IDS=new Set('qicube murim circuit snake soccer fps rpg rush hoops football tennis blocks match citybreakout farm marbles bus parking color words screws pixels territory cards crew grandprix necromancer market cafe fashion'.split(' '));
const OWN='ureoelh-library-v1',FAV='ureoelh-launcher-favorites-v1',NATIVE='ureoelh-native-launcher-v1';
const JSON_KEYS=new Set(['ureoelh-citybreakout3d','ureoelh-citybreakout3d:settings','ureoelh-citybreakout3d:mission-checkpoint','ureoelh-citybreakout3d:slot:1','ureoelh-citybreakout3d:slot:2','ureoelh-citybreakout3d:slot:3','city-bed-save','ureoelh-citybreakout-save-v1','maverick-city-radio-state','qicube-save','qicube-save-backup','starland-wuxia-v1','vector3d-career','vector3d-perks','vector-hud-layout-v1','vector-controls-v1','vectorstrike-live-inventory-v1','ureoelh-guest-v1']);
const TEXT_KEYS=new Set(['ureoelh-input','ureoelh-models','ureoelh-sfx','ureoelh-game-music','qicube-sound','starland-bloom','starland-scenery','vector-dog','vs-assist','vsModels','vsSentry','vector-lethalType','vector-tacticalType']);
function kind(k){
 if(k===OWN||k===FAV)return 'ids';
 if(k===NATIVE)return 'native';
 if(JSON_KEYS.has(k))return 'json';
 if(TEXT_KEYS.has(k))return 'text';
 if(/^starland-save-v2:[1-5](?::(?:prev|backup|scrub))?$/.test(k)||/^starland-undo-v1:[1-5]$/.test(k))return 'starland';
 if(/^ureoelh-user-[A-Za-z0-9_-]{1,128}$/.test(k))return 'json';
 const p=/^ureoelh-v5:([A-Za-z0-9_-]{1,128}):([a-z0-9]+):(save|manual|profile)$/.exec(k);
 if(p&&IDS.has(p[2]))return 'json';
 if(/^ureoelh-sports-v1-(soccer|hoops|football|tennis)(?:-(club|team|competition|competitions|match))?$/.test(k))return 'json';
 return null;
}
function bytes(s){return new TextEncoder().encode(s).byteLength}
function validIds(a){return Array.isArray(a)&&a.length<=IDS.size&&new Set(a).size===a.length&&a.every(v=>typeof v==='string'&&IDS.has(v))}
function inspectJson(s){let obj=JSON.parse(s),todo=[[obj,0]],nodes=0;while(todo.length){const [v,d]=todo.pop();if(++nodes>750000||d>100)throw Error('Save data exceeds structural limits');if(v&&typeof v==='object'){for(const [k,x] of Object.entries(v)){if(k==='__proto__'||k==='prototype'||k==='constructor')throw Error('Unsafe save field');todo.push([x,d+1])}}}return obj}
// Existing Starland saves may be compressed using the game's LZW encoder. Bound expansion and validate JSON before applying.
function unpack(s){if(!s.startsWith('lz1:'))return s;const MAX=0xD700,dict=[];for(let i=0;i<128;i++)dict[i]=String.fromCharCode(i);let prev=dict[s.charCodeAt(4)];if(prev===undefined)throw Error('Invalid compressed save');let out=[prev],n=prev.length;for(let i=5;i<s.length;i++){const k=s.charCodeAt(i),cur=k<dict.length?dict[k]:k===dict.length?prev+prev[0]:null;if(cur===null||cur===undefined)throw Error('Invalid compressed save');n+=cur.length;if(n>MAX_ENTRY*4)throw Error('Compressed save too large');out.push(cur);if(dict.length<MAX)dict.push(prev+cur[0]);prev=cur}return out.join('')}
function validate(k,v){
 const t=kind(k);if(!t)throw Error('Unrecognized save key');if(typeof v!=='string'||bytes(v)>MAX_ENTRY)throw Error('Invalid or oversized save entry: '+k);
 if(t==='text'){if(v.length>250||/[\u0000-\u001f]/.test(v))throw Error('Invalid preference');return;}
 const j=inspectJson(t==='starland'?unpack(v):v);
 if(t==='ids'){if(!validIds(j))throw Error('Invalid library');return;}
 if(t==='native'){if(!j||Array.isArray(j)||typeof j!=='object'||Object.keys(j).some(k=>!['owned','favorites','recent'].includes(k))||!['owned','favorites','recent'].every(k=>validIds(j[k])))throw Error('Invalid launcher library');return;}
 if(t==='starland'&&(!j||typeof j!=='object'||Array.isArray(j)))throw Error('Invalid Starland save');
 if(t==='json'&&(j===null||!['object','number','string','boolean'].includes(typeof j)))throw Error('Invalid JSON save');
}
function parse(raw){
 if(typeof raw!=='string'||bytes(raw)>MAX_FILE)throw Error('Backup exceeds 16 MiB or is not text.');
 let x;try{x=JSON.parse(raw)}catch{throw Error('This is not a valid JSON backup.')}
 if(!x||x.format!==FORMAT||x.version!==VERSION||!x.entries||typeof x.entries!=='object'||Array.isArray(x.entries))throw Error('Not a supported Ureoelh save backup.');
 const pairs=Object.entries(x.entries);if(pairs.length>MAX_ENTRIES)throw Error('Too many backup entries.');
 const entries=Object.create(null);let skipped=0,total=0;
 for(const [k,v] of pairs){if(!kind(k)){skipped++;continue;}validate(k,v);total+=bytes(k)+bytes(v);if(total>MAX_FILE)throw Error('Backup data exceeds size limit.');entries[k]=v;}
 if(!Object.keys(entries).length)throw Error('No recognized game saves or preferences found.');
 return {entries,skipped};
}
function collect(storage){const entries=Object.create(null);let skipped=0;for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!kind(k))continue;const v=storage.getItem(k);try{validate(k,v);entries[k]=v}catch{skipped++}}const result=JSON.stringify({format:FORMAT,version:VERSION,entries},null,2);if(bytes(result)>MAX_FILE||Object.keys(entries).length>MAX_ENTRIES)throw Error('Local backup exceeds size limit.');return{json:result,count:Object.keys(entries).length,skipped,bytes:bytes(result)}}
const union=(a,b)=>[...new Set([...a,...b])].filter(id=>IDS.has(id));
function mergeValue(k,current,next){
 try{
 if(k===OWN||k===FAV)return JSON.stringify(union(JSON.parse(current||'[]'),JSON.parse(next)));
 if(k===NATIVE){const a=JSON.parse(current||'{"owned":[],"favorites":[],"recent":[]}'),b=JSON.parse(next);return JSON.stringify({owned:union(a.owned||[],b.owned),favorites:union(a.favorites||[],b.favorites),recent:union(b.recent,a.recent||[])});}
 }catch{}
 return next;
}
function preview(raw,storage){const p=parse(raw);let added=0,same=0,conflicts=0,mergeable=0;for(const [k,v] of Object.entries(p.entries)){const old=storage.getItem(k);if(old===null)added++;else if(old===v)same++;else if([OWN,FAV,NATIVE].includes(k))mergeable++;else conflicts++;}return{...p,added,same,conflicts,mergeable,count:Object.keys(p.entries).length}}
function apply(raw,storage,replace=false){
 const p=preview(raw,storage),changes=[],previous=new Map();let skippedConflicts=0;
 for(const [k,v] of Object.entries(p.entries)){const old=storage.getItem(k);if(old===v)continue;if(old!==null&&![OWN,FAV,NATIVE].includes(k)&&!replace){skippedConflicts++;continue;}const value=mergeValue(k,old,v);validate(k,value);previous.set(k,old);changes.push([k,value]);}
 try{for(const [k,v] of changes)storage.setItem(k,v);}catch(e){
 // Remove only affected keys first, then restore the existing values with original quota usage.
 let rollback=true;try{for(const k of previous.keys())storage.removeItem(k);for(const [k,v] of previous)if(v!==null)storage.setItem(k,v)}catch{rollback=false}
 throw Error(rollback?'Import could not fit on this device. Existing records were restored.':'Import interrupted. Recovery may be incomplete; keep your backup and retry after freeing storage.');
 }
 return {ok:true,applied:changes.length,skippedUnknown:p.skipped,skippedConflicts};
}
const api={FORMAT,VERSION,MAX_FILE,IDS,kind,validate,parse,collect,preview,apply};root.UreoelhSaveTools=api;if(typeof module==='object'&&module.exports)module.exports=api;
if(!root.document||!document.getElementById('backupPage'))return;
const $=id=>document.getElementById(id),status=$('backupStatus');let pending=null;
const say=(message,error=false)=>{status.textContent=message;status.dataset.error=String(error)};
function refresh(){try{const s=collect(localStorage);$('backupCount').textContent=String(s.count);$('backupSize').textContent=(s.bytes/1024).toFixed(1)+' KiB';$('backupSkipped').textContent=s.skipped?String(s.skipped)+' damaged/invalid local records excluded.':''}catch(e){say(e.message,true)}}
function stageImport(json){try{const s=preview(json,localStorage);pending=json;$('previewPanel').hidden=false;$('previewCount').textContent=s.count+' recognized entries';$('previewNew').textContent=s.added;$('previewSame').textContent=s.same;$('previewConflicts').textContent=s.conflicts;$('previewMerge').textContent=s.mergeable;$('previewSkipped').textContent=s.skipped?s.skipped+' unrecognized entries will be ignored.':'';$('replaceExisting').checked=false;$('replaceRow').hidden=!s.conflicts;say('Preview ready. Nothing has changed.');$('applyBackup').focus();return JSON.stringify({ok:true,count:s.count,added:s.added,same:s.same,conflicts:s.conflicts,mergeable:s.mergeable,skipped:s.skipped})}catch(e){pending=null;$('previewPanel').hidden=true;say(e.message,true);return JSON.stringify({ok:false,error:e.message})}}
function importJson(json,replace=false){try{const result=apply(json,localStorage,replace===true);pending=null;$('previewPanel').hidden=true;say('Restored '+result.applied+' entries. '+result.skippedConflicts+' existing differences kept; '+result.skippedUnknown+' unknown entries ignored. Close and reopen games to use restored saves.');refresh();return JSON.stringify(result)}catch(e){say(e.message,true);return JSON.stringify({ok:false,error:e.message})}}
function exportJson(){return collect(localStorage).json}
root.UREOELH_SAVE_MANAGER={exportJson,stageImport,previewJson:stageImport,importJson};
function saveFile(json){const b=new Blob([json],{type:'application/json'}),url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='ureoelh-saves-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
$('exportBackup').onclick=async()=>{try{if(root.UreoelhNative?.requestExport){root.UreoelhNative.requestExport();return;}const json=exportJson();if(root.showSaveFilePicker){try{const h=await showSaveFilePicker({suggestedName:'ureoelh-saves.json',types:[{description:'Ureoelh saves',accept:{'application/json':['.json']}}]});const w=await h.createWritable();await w.write(json);await w.close();say('Saved backup to your selected file.');return}catch(e){if(e.name==='AbortError'){say('Export cancelled.');return;}}}saveFile(json);say('Backup downloaded. Keep it somewhere safe.')}catch(e){say(e.message,true)}};
$('importBackup').onclick=()=>{if(root.UreoelhNative?.requestImport)root.UreoelhNative.requestImport();else $('backupFile').click();};
$('backupFile').onchange=async e=>{try{const file=e.target.files?.[0];if(!file)return;if(file.size>MAX_FILE)throw Error('Backup exceeds 16 MiB.');stageImport(await file.text())}catch(err){say(err.message,true)}finally{e.target.value=''}};
$('showBackup').onclick=()=>{try{const field=$('backupText');field.value=exportJson();field.hidden=false;$('copyBackup').hidden=false;field.focus();field.select();say('Backup text displayed. Copy and save it in a private file.')}catch(e){say(e.message,true)}};
$('copyBackup').onclick=async()=>{const field=$('backupText');try{await navigator.clipboard.writeText(field.value);say('Backup copied. Paste it into a private file.')}catch{field.focus();field.select();say('Text selected. Use your device Copy command.')}};
$('stagePaste').onclick=()=>stageImport($('pasteBackup').value);
$('applyBackup').onclick=()=>{if(pending)importJson(pending,$('replaceExisting').checked)};$('cancelBackup').onclick=()=>{pending=null;$('previewPanel').hidden=true;say('Import cancelled. Existing saves unchanged.')};
refresh();
})(typeof window==='object'?window:globalThis);
