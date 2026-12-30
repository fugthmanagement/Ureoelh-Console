// Lightweight city directors. Pure geometry/ranking functions shared with tests.
// Residents are selected from their actual saved/observed locations; a focus
// region only decides which identities receive scene simulation, never their destination.
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const toPoint=p=>Array.isArray(p)?{x:p[0],z:p[1]}:{x:p?.x,z:p?.z};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function populationFocus(player,{route=[],destination=null,heading=null}={}){
 if(!validPoint(player))return [];
 const start={kind:'local',x:player.x,z:player.z,radius:125,budget:28},out=[start];
 const end=toPoint(destination),points=route.map(toPoint).filter(validPoint);
 const explicit=validPoint(end);let from=player,travel=0,due=64;
 if(explicit){
  // Prewarm just the reachable front of the route, not every city block.
  // Always retain a small separate allocation at the actual selected pin.
  const path=points.length?points:[end];
  for(const q of path){let len=gap(from,q);if(len<.01){from=q;continue}
   while(due<=travel+len&&due<=190){const t=(due-travel)/len,p={x:from.x+(q.x-from.x)*t,z:from.z+(q.z-from.z)*t};out.push({...p,kind:'ahead',radius:78,budget:5});due+=64}
   travel+=len;from=q;if(due>190)break
  }
  if(gap(player,end)>95)out.push({...end,kind:'destination',radius:92,budget:7});
 }else if(validPoint(heading)){
  const len=Math.hypot(heading.x,heading.z);
  if(len>.08)out.push({kind:'ahead',x:player.x+heading.x/len*80,z:player.z+heading.z/len*80,radius:77,budget:7})
 }
 return out
}
export const focusDistance=(p,areas)=>Math.min(...areas.map(a=>gap(p,a)),Infinity);
export function priority(p,areas){
 const a=areas[0];if(!validPoint(p)||!a)return Infinity;
 const local=gap(p,a);if(local<78)return local*.66;
 // Local density wins; distant selected goals can fill separate quotas.
 let score=local<125?local+5:Infinity;
 for(const f of areas.slice(1)){const d=gap(p,f);if(d<=f.radius)score=Math.min(score,d+(f.kind==='destination'?135:95))}
 return score
}
export function chooseMaterialization(candidates,active,areas,limit=5){
 if(!areas.length||!limit)return [];
 const remain=new Map(candidates.filter(c=>validPoint(c.location)).map(c=>[c.id,c])),chosen=[];
 const occupied=active.filter(validPoint).slice();
 // Fair local/ahead/destination allocation; one remote reserve cannot steal
 // the full walking budget when there are actual residents near the hero.
 for(const f of [areas[0],...areas.slice(1).sort((a,b)=>(a.kind!=='destination')-(b.kind!=='destination'))]){
  const n=occupied.filter(p=>gap(p,f)<f.radius).length;
  let capacity=Math.min(Math.max(0,f.budget-n),limit-chosen.length);
  const pool=[...remain.values()].filter(c=>gap(c.location,f)<f.radius)
   .sort((a,b)=>gap(a.location,f)-gap(b.location,f)||a.id-b.id);
  // Don't burn the entire spawn budget on the local block when a waypoint
  // was just selected. Subsequent passes will fill the local target.
  if(f.kind==='local'&&areas.some(a=>a.kind==='destination'))capacity=Math.min(capacity,Math.max(1,limit-1));
  for(const c of pool.slice(0,capacity)){chosen.push(c.id);remain.delete(c.id);occupied.push(c.location)}
 }
 // Local sparse areas can use nearby identities from the buffer ring when
 // there are fewer than the target walking count inside the local radius.
 const local=areas[0];
 if(chosen.length<limit&&occupied.filter(p=>gap(p,local)<125).length<local.budget){
  const pool=[...remain.values()].filter(c=>gap(c.location,local)<155).sort((a,b)=>gap(a.location,local)-gap(b.location,local)||a.id-b.id);
  for(const c of pool.slice(0,limit-chosen.length))chosen.push(c.id)
 }
 return chosen
}
// Weather roof metadata is indexed independently of mesh loading or visibility.
// Roof is a physical property of the footprint (including unstreamed buildings).
export function roofField(buildings=[],roofs=[],rooms=[]){
 const cells=new Map(),cell=24;
 function add(o){if(!(Number.isFinite(o.x)&&Number.isFinite(o.z)&&o.w>0&&o.d>0&&Number.isFinite(o.top)))return;
  for(let x=Math.floor((o.x-o.w)/cell);x<=Math.floor((o.x+o.w)/cell);x++)for(let z=Math.floor((o.z-o.d)/cell);z<=Math.floor((o.z+o.d)/cell);z++){
   const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o)
  }
 }
 for(const b of buildings){const top=Number(b.roofY??b.h);if(top>.5)add({x:b.x,z:b.z,w:b.w*.5,d:b.d*.5,top:top+.25,id:b.id})}
 for(const r of roofs){const top=r.roof?.position?.y??r.top??5.2;add({x:r.x,z:r.z,w:(r.w??r.roof?.scale?.x??22)*.5,d:(r.d??r.roof?.scale?.z??16)*.5,top:top+.2,id:r.id})}
 for(const r of rooms){if(r.open)continue;const y=Number(r.y)||0,ceil=Number(r.ceilingHeight)||3.2;
  add({x:r.x,z:r.z,w:r.w,d:r.d,top:y+ceil,id:r.id})
 }
 function roof(x,z,atY=-Infinity){
  let top=-Infinity;for(const o of cells.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[])if(o.top>atY&&Math.abs(x-o.x)<o.w&&Math.abs(z-o.z)<o.d)top=Math.max(top,o.top);
  return top
 }
 return {roof,sheltered(p,headHeight=1.7){return validPoint(p)&&roof(p.x,p.z,(Number(p.y)||0)+headHeight)>-Infinity}}
}
// 'touch' is a transition in a continuous precipitation event, not an event
// for each visual streak. Opening the umbrella stops direct contact; entering
// a dry interior closes it immediately. Gear ownership is an independent input.
export function rainContact(previous,{raining=false,covered=false,eligible=true,owned=false,canOpen=true,dt=.25,suppressed=false}={}){
 const state=previous||{},exposed=!!(raining&&!covered&&eligible),open=exposed&&owned&&canOpen&&!suppressed ,touch=exposed&&!state.exposed;
 const contact=exposed&&(!open||!state.exposed),wetness=clamp((state.wetness||0)+(contact?dt*.65:-(covered||!raining?dt*.25:dt*.06)),0,1);
 return {exposed,open,touch,contact,wetness}
}
