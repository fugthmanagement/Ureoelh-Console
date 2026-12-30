// Compact deterministic residential assignments and bounded in-game meetups.
// No scene objects or route graphs are serialized.
export const SOCIAL_VERSION=1;
export const LIGHTER_PRICE=3;
export const hash=s=>{let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0};
const id=v=>typeof v==='string'&&v.length>0&&v.length<=120;
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const actorId=v=>Number.isInteger(v)&&v>=0&&v<=10000;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function availableForMeetup(r,h){if(!r||r.role!=='civilian'||r.job==='judge')return false;const start=r.shiftStart,end=r.shiftEnd,onShift=start<end?h>=start&&h<end:h>=start||h<end;return !onShift&&h>=8&&h<23}
export function residenceTarget(value){
 if(!value||!id(value.buildingId)||!id(value.unitId)||!Number.isInteger(value.floor)||value.floor<0||value.floor>32||!finite(value.x)||!finite(value.z)||Math.abs(value.x)>10000||Math.abs(value.z)>10000)return null;
 const t={buildingId:value.buildingId,unitId:value.unitId,floor:value.floor,x:value.x,z:value.z};
 if(Number.isInteger(value.unitNumber)&&value.unitNumber>0&&value.unitNumber<4000)t.unitNumber=value.unitNumber;
 return t
}
// A household shares one apartment. Allocate in stable household order; reserve
// actual numbered units before moving to another building. Prefer upper floors
// of non-mission residences, with no placeholders or invented lot IDs.
export function assignHomes(records,buildings,unitsFor,reserved=[]){
 const homes=new Map(),families=new Map(),claimed=new Set(reserved);
 for(const r of records)if(r.role==='civilian'&&r.job!=='judge'&&!families.has(r.household)&&finite(r.address?.x)&&finite(r.address?.z))families.set(r.household,r);
 const candidates=buildings.filter(b=>id(b.id)&&b.kind==='apartment'&&!b.specialId&&finite(b.door?.x)&&finite(b.door?.z)).sort((a,b)=>a.id.localeCompare(b.id));
 const cache=new Map();
 for(const r of [...families.values()].sort((a,b)=>a.household-b.household)){
  const lots=candidates.slice().sort((a,b)=>dist(a,r.address)-dist(b,r.address)||a.id.localeCompare(b.id));
  for(const b of lots){
   if(!cache.has(b.id))cache.set(b.id,(unitsFor(b)||[]).filter(u=>id(u.id)&&Number.isInteger(u.floor)&&u.floor>0&&u.floor<=32));
   const all=cache.get(b.id),count=all.length;if(!count)continue;
   let chosen=null;const offset=hash(r.household+':'+b.id)%count;
   for(let i=0;i<count;i++){const u=all[(i+offset)%count];if(!claimed.has(u.id)){chosen=u;break}}
   if(!chosen)continue;
   claimed.add(chosen.id);homes.set(r.household,{buildingId:b.id,unitId:chosen.id,unitNumber:chosen.number,floor:chosen.floor,x:b.door.x,z:b.door.z});break
  }
 }
 return homes
}
export function validMeetup(value,clock){
 if(!value||value.v!==SOCIAL_VERSION||!id(value.id)||!actorId(value.host)||!actorId(value.visitor)||value.host===value.visitor||!['home','public'].includes(value.location)||!finite(value.until)||!finite(clock)||clock>=value.until||value.until-clock>160||!finite(value.target?.x)||!finite(value.target?.z))return null;
 if(value.location==='home'&&!residenceTarget(value.target))return null;
 return value
}
export function makeMeetup(host,visitor,location,target,clock){
 if(!actorId(host)||!actorId(visitor)||host===visitor||!finite(clock)||!finite(target?.x)||!finite(target?.z)||!['home','public'].includes(location))return null;
 const spot=location==='home'?residenceTarget(target):{x:target.x,z:target.z};if(!spot)return null;
 return {v:SOCIAL_VERSION,id:'meet-'+host+'-'+visitor+'-'+Math.floor(clock*10),host,visitor,location,target:spot,createdAt:clock,until:clock+150}
}
/* Both participants choose among real, available peers. Prior warm relationships
   outrank arbitrary neighbors; stable IDs break ties without Math.random. */
export function friendCandidates(record,records,memory,h,excluded=()=>false){
 const rel=memory?.relations||{};
 return records.filter(r=>r.id!==record.id&&r.household!==record.household&&r.district===record.district&&availableForMeetup(r,h)&&!excluded(r))
  .filter(r=>(rel[r.id]?.affinity??0)>=0).sort((a,b)=>(rel[b.id]?.affinity||0)-(rel[a.id]?.affinity||0)||(rel[b.id]?.talks||0)-(rel[a.id]?.talks||0)||hash(record.id+':'+a.id)-hash(record.id+':'+b.id)||a.id-b.id)
}
export function meetupDestination(meet){return {...meet.target,meetupId:meet.id,meetupHost:meet.host,meetupVisitor:meet.visitor,meetupLocation:meet.location}}
export function lighterCount(s){return Array.isArray(s.items)?s.items.filter(i=>i?.name==='Lighter'&&(i.type==='item'||i.type==='lighter')).length:0}
export function buyLighter(s){
 const cap=({none:4,backpack:14,duffel:30})[s.bag||'none']||4,items=Array.isArray(s.items)?s.items:(s.items=[]);
 if(!finite(s.cash)||s.cash<LIGHTER_PRICE)return {ok:false,reason:'cash'};
 if(items.length>=cap)return {ok:false,reason:'full'};
 s.cash-=LIGHTER_PRICE;items.push({id:'lighter',name:'Lighter',price:LIGHTER_PRICE,type:'item',hp:0,c:'#be8a4a'});return {ok:true,count:lighterCount(s)}
}
export function canAskLight(memory,clock){return finite(clock)&&(!finite(memory?.lightCooldown)||clock>=memory.lightCooldown)}
export function requestLight(memory,clock){if(!canAskLight(memory,clock))return false;memory.lightRequest={at:clock,until:clock+320};return true}
export function hasLightRequest(memory,clock){return !!memory?.lightRequest&&finite(clock)&&finite(memory.lightRequest.until)&&clock<memory.lightRequest.until}
export function giftLighter(s,memory,clock){
 if(!hasLightRequest(memory,clock))return {ok:false,reason:'request'};
 const idx=(s.items||[]).findIndex(i=>i?.name==='Lighter'&&(i.type==='item'||i.type==='lighter'));if(idx<0)return {ok:false,reason:'empty'};
 s.items.splice(idx,1);delete memory.lightRequest;memory.lightCooldown=clock+300;memory.lightersReceived=Math.min(9999,(memory.lightersReceived||0)+1);return {ok:true,count:lighterCount(s)}
}
