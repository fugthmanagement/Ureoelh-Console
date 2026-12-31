// Fictional city store deliveries: bounded deterministic save data.
export const MAX_SUPPLY_TRUCKS=3;
export const SUPPLY_KINDS=new Set(['market','grocery','liquor','restaurant','cafe','clothing','electronics','hardware','bookstore','pharmacy']);
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const validPoint=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const pos=p=>({x:p.x,z:p.z});
export function supplyState(s){
 const q=s.supplyDeliveries??={version:1,serial:0,active:[],last:{},receipts:[]};
 q.serial=Math.max(0,Math.floor(Number(q.serial)||0));
 q.active=Array.isArray(q.active)?q.active.filter(r=>r&&typeof r.id==='string'&&typeof r.businessId==='string'&&validPoint(r.position)&&validPoint(r.origin)&&validPoint(r.target)&&['outbound','unloading','return'].includes(r.stage)).slice(0,MAX_SUPPLY_TRUCKS):[];
 q.last=q.last&&typeof q.last==='object'?q.last:{};
 q.receipts=Array.isArray(q.receipts)?q.receipts.slice(-80):[];
 return q;
}
export function eligibleBusiness(q,b,clock){
 return !!b&&typeof b.id==='string'&&SUPPLY_KINDS.has(b.businessType)&&validPoint(b)&&!q.active.some(r=>r.businessId===b.id)&&(q.last[b.id]==null||clock-q.last[b.id]>=960);
}
export function scheduleDelivery(q,b,clock,origin,target,path){
 if(q.active.length>=MAX_SUPPLY_TRUCKS||!eligibleBusiness(q,b,clock)||!validPoint(origin)||!validPoint(target)||distance(origin,target)<24||distance(target,b)>32||!Array.isArray(path)||!path.length||!path.every(validPoint)||distance(path.at(-1),target)>8)return null;
 const r={id:'SUP-'+(++q.serial),businessId:b.id,roomId:b.placeId||b.id,stage:'outbound',position:pos(origin),origin:pos(origin),target:pos(target),path:path.map(pos).slice(0,180),yaw:0,dispatchedAt:clock,quantity:5,unloaded:0};
 q.active.push(r);return r;
}
export function beginUnloading(r,clock){
 if(r.stage!=='outbound'||distance(r.position,r.target)>12)return false;
 r.stage='unloading';r.unloadingAt=clock;r.unloaded=0;return true;
}
export function settleDelivery(q,r,clock){
 if(r.stage!=='unloading'||r.unloaded<3||q.receipts.some(x=>x.id===r.id))return null;
 const record={id:r.id,businessId:r.businessId,roomId:r.roomId,quantity:r.quantity,at:clock,position:pos(r.position)};
 q.last[r.businessId]=clock;q.receipts.push(record);q.receipts=q.receipts.slice(-80);r.stage='return';r.path=[];
 if(Object.keys(q.last).length>400){for(const k of Object.keys(q.last).sort((a,b)=>q.last[a]-q.last[b]).slice(0,Object.keys(q.last).length-400))delete q.last[k]}
 return record;
}
