// Fictional clean employment: bounded persistent deliveries and pay-once receipt.
const finite=n=>Number.isFinite(n),point=p=>({x:p.x,z:p.z}),clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const PACKAGE_UNLOCK=4;
export const FOODS=Object.freeze([{name:'Burger and fries',heat:24},{name:'Hot wings',heat:18},{name:'Sandwich',heat:36},{name:'Iced drink',heat:44}]);
export function courierState(s){const r=s.courierWork??={v:1,seq:0,completed:0,foodCompleted:0,rating:5,receipts:[],active:null};r.receipts=Array.isArray(r.receipts)?r.receipts.slice(-64):[];return r}
export function acceptDelivery(s,{kind='food',business,recipient,at=0}){
 const r=courierState(s);if(r.active||!['food','package'].includes(kind)||kind==='package'&&r.foodCompleted<PACKAGE_UNLOCK||!business?.id||!Number.isInteger(recipient?.id)||![business.x,business.z,recipient.x,recipient.z].every(finite))return null;
 const distance=Math.hypot(business.x-recipient.x,business.z-recipient.z),id='delivery-'+(++r.seq),food=FOODS[(r.seq-1)%FOODS.length];
 return r.active={id,kind,businessId:business.id,businessName:business.name,recipientId:recipient.id,recipientName:recipient.name,origin:point(business),destination:point(recipient),item:kind==='food'?food.name:'Sealed parcel',heat:kind==='food'?food.heat:null,base:Math.max(18,Math.min(80,Math.round(17+distance*.16))),acceptedAt:at,stage:'pickup',vehicleId:null};
}
export function pickup(s,id,at){const a=courierState(s).active;if(a?.id!==id||a.stage!=='pickup'||!finite(at))return false;a.stage='carry';a.pickedAt=at;return true}
export function stow(s,id,vehicleId){const a=courierState(s).active;if(a?.id!==id||a.stage!=='carry'||typeof vehicleId!=='string'||!vehicleId||vehicleId.length>100)return false;a.stage='stowed';a.vehicleId=vehicleId;return true}
export function retrieve(s,id,vehicleId){const a=courierState(s).active;if(a?.id!==id||a.stage!=='stowed'||a.vehicleId!==vehicleId)return false;a.stage='handoff';return true}
export function freshness(a,at){return a?.kind==='food'&&finite(a.pickedAt)?clamp(1-Math.max(0,at-a.pickedAt)/(a.heat||24),0,1):1}
export function settleDelivery(s,id,{at,recipientId,wallet,generosity}){
 const r=courierState(s),a=r.active;if(!a||a.id!==id||a.stage!=='handoff'||a.recipientId!==recipientId||r.receipts.some(x=>x.id===id)||!finite(at))return null;
 const f=freshness(a,at),balance=clamp(Math.floor(Number(wallet)||0),0,1e6),g=clamp(Number(generosity)||0,0,1),tip=Math.min(balance,Math.round(12*g*clamp(balance/100,0,1)*(.2+.8*f))),rating=a.kind==='food'?Math.round((2+3*f)*10)/10:5;
 const receipt={id,kind:a.kind,recipientId,base:a.base,tip,total:a.base+tip,freshness:f,at,rating,source:'wages'};
 r.receipts.push(receipt);r.receipts=r.receipts.slice(-64);r.completed++;if(a.kind==='food')r.foodCompleted++;r.rating=Math.round((r.rating*.8+rating*.2)*10)/10;r.active=null;return receipt;
}
export function cancelDelivery(s,id){const r=courierState(s);if(r.active?.id!==id)return false;r.active=null;return true}
