// Organizes fictional contacts using only observed in-game transactions.
const int=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
const label=n=>String(n??'Unknown contact').slice(0,80);
export function ledger(save){const h=save.hustle??={g:0,bags:0,size:3,debt:0,who:null,left:0,cut:[]};if(!Array.isArray(h.book))h.book=[];if(!Array.isArray(h.receipts))h.receipts=[];if(!Array.isArray(h.cut))h.cut=[];
 // Migrate prior completed purchases and the current offered contact only.
 if(!h.bookVersion){for(const c of save.customers||[])merge(h,{id:c.rid??null,name:c.name,role:'customer',count:int(c.purchases),total:int(c.total),clock:0});for(const name of new Set(h.cut))if(typeof name==='string'&&name)merge(h,{id:null,name,role:'supplier',count:1,total:0,clock:0});if(h.who&&!h.cut.includes(h.who))merge(h,{id:null,name:h.who,role:'supplier',count:1,total:0,clock:0});h.bookVersion=1}return h}
function merge(h,{id=null,name,role,count=0,total=0,clock=0}){const n=label(name);if(!['customer','supplier'].includes(role)||!n)return null;let r=h.book.find(x=>x.role===role&&(id!=null&&x.id===id||x.id==null&&x.name===n));if(!r){r={id,name:n,role,count:0,total:0,clock:0};h.book.push(r)}if(id!=null)r.id=id;r.count=Math.min(10000,int(r.count)+int(count));r.total=Math.min(10000000,int(r.total)+int(total));r.clock=Math.max(int(r.clock),int(clock));h.book=h.book.slice(-160);return r}
export function recordContact(save,record){const h=ledger(save),r=merge(h,record);if(!r)return null;h.receipts.unshift({role:r.role,id:r.id,name:r.name,clock:int(record.clock),amount:int(record.total),kind:record.kind||'transaction'});h.receipts=h.receipts.slice(0,40);return r}
export function bookView(save,role){const h=ledger(save);return h.book.filter(r=>r.role===role).sort((a,b)=>b.clock-a.clock||a.name.localeCompare(b.name))}

// The address book records only real game interaction provenance. Social
// accounts and public store cards are bookmarks, never fabricated phone numbers.
const SOURCES=new Set(['street','app','shop','story','unknown']);
export function contactOrigins(save){if(!Array.isArray(save.contactOrigins))save.contactOrigins=[];return save.contactOrigins}
export function rememberContact(save,{id=null,name,source='unknown',place='',channel='number',clock=save.clock}={}){
 if(typeof name!=='string'||!name.trim())return null;const rows=contactOrigins(save),n=label(name),validId=Number.isInteger(id)&&id>=0?id:typeof id==='string'&&id.startsWith('shop:')?id.slice(0,100):null,src=SOURCES.has(source)?source:'unknown',kind=['number','account','business'].includes(channel)?channel:'account';
 let r=rows.find(x=>validId!=null?x.id===validId:x.id==null&&x.name===n);if(!r&&validId!=null){r=rows.find(x=>x.id==null&&x.name===n);if(r)r.id=validId}
 const entry={source:src,place:label(place||'Unspecified location'),clock:int(clock),channel:kind};
 if(!r){r={id:validId,name:n,first:entry,last:entry,sources:[src],channels:[kind]};rows.push(r)}
 else {r.last=entry;if(!Array.isArray(r.sources))r.sources=[r.first?.source||'unknown'];if(!r.sources.includes(src))r.sources.push(src);if(!Array.isArray(r.channels))r.channels=[];if(!r.channels.includes(kind))r.channels.push(kind)}
 if(kind==='number'){const numbers=save.contacts??=[];if(!numbers.includes(n))numbers.push(n);if(Number.isInteger(validId))(save.contactResidentIds??={})[n]=validId}
 if(rows.length>180)rows.splice(0,rows.length-180);return r
}
export function contactOrigin(save,key){const rows=contactOrigins(save);return rows.find(x=>x.id===key)||rows.find(x=>x.name===key)||null}
export function contactOriginLabel(row){return row?row.sources?.map(k=>({street:'Street',app:'App',shop:'Shop',story:'Story',unknown:'Unknown'})[k]||'Unknown').join(' / ')+' · '+(row.first?.place||'Unspecified'):'Origin not recorded'}
