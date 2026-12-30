const tree={},listeners=new Set();export const getDatabase=app=>({app}),ref=(db,path)=>({db,path});
function read(path){if(path==='.info/connected')return true;if(path==='.info/serverTimeOffset')return 0;let n=tree;for(const k of path.split('/')){if(!n||!Object.hasOwn(n,k))return null;n=n[k]}return structuredClone(n??null)}
function put(path,value,merge=false){const keys=path.split('/'),last=keys.pop();let n=tree;for(const k of keys)n=n[k]??={};if(value===null)delete n[last];else n[last]=merge?{...n[last],...value}:structuredClone(value);for(const l of listeners)l.fn({val:()=>read(l.r.path)})}
export async function set(r,v){put(r.path,v)}export async function remove(r){put(r.path,null)}export async function update(r,v){put(r.path,v,true)}export async function get(r){return{val:()=>read(r.path)}}
export function onValue(r,fn){const l={r,fn};listeners.add(l);fn({val:()=>read(r.path)});return()=>listeners.delete(l)}
export const onDisconnect=()=>({remove:async()=>{},cancel:async()=>{}});export async function runTransaction(r,fn){const v=fn(read(r.path));if(v===undefined)return{committed:false};put(r.path,v);return{committed:true}}
export const inspect=()=>structuredClone(tree);
