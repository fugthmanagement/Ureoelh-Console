// Fictional domestic passenger ferry. Authored routes over continuous coastal
// water; trip state is serializable and independent of frame count.
export const DOCKS=Object.freeze([
 {id:'maverick-pier',name:'Maverick Waterfront',county:'maverick',land:{x:-396,z:170},moor:{x:-396,z:205}},
 {id:'verdant-pier',name:'Verdant Landing',county:'verdant',land:{x:-1180,z:164},moor:{x:-1180,z:194}},
 {id:'lantern-pier',name:'Lantern Key Pier',county:'verdant',land:{x:-1180,z:349},moor:{x:-1180,z:315}}
].map(Object.freeze));
const map=new Map(DOCKS.map(p=>[p.id,p])),speed=22,BOARD=3.4;
export const getDock=id=>map.get(id)||null;
export function ferryRoute(from,to){const a=getDock(from),b=getDock(to);if(!a||!b||a===b)return null;
 const points=[a.moor];if(from==='maverick-pier'||to==='maverick-pier'){points.push({x:a.moor.x,z:235},{x:b.moor.x,z:235})}else points.push({x:-1180,z:248},{x:-1180,z:285});
 points.push(b.moor);let length=0;for(let i=1;i<points.length;i++)length+=Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z);
 return {id:from+':'+to,from,to,points,length,duration:BOARD*2+length/speed,fare:from==='maverick-pier'||to==='maverick-pier'?8:5}}
export function pathPosition(points,distance){let d=Math.max(0,distance);for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.z-a.z);if(!len)continue;if(d<=len||i===points.length-1){const t=Math.min(1,d/len);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,yaw:Math.atan2(b.x-a.x,b.z-a.z)}}d-=len}return null}
export function ferryPose(trip){const route=ferryRoute(trip?.from,trip?.to);if(!route)return null;const a=getDock(route.from),b=getDock(route.to),t=Math.min(route.duration,Math.max(0,Number(trip.elapsed)||0)),end=route.duration-BOARD;
 if(t<BOARD){const q=t/BOARD;return{phase:'boarding',boat:pathPosition(route.points,0),hero:{x:a.land.x+(a.moor.x-a.land.x)*q,z:a.land.z+(a.moor.z-a.land.z)*q},blend:q}}
 if(t>end){const q=(t-end)/BOARD;return{phase:t>=route.duration?'arrived':'disembarking',boat:pathPosition(route.points,route.length),hero:{x:b.moor.x+(b.land.x-b.moor.x)*q,z:b.moor.z+(b.land.z-b.moor.z)*q},blend:1-q}}
 const boat=pathPosition(route.points,(t-BOARD)*speed);return {phase:'sailing',boat,hero:boat,blend:1}}
export function startFerry(save,from,to,receipt){const route=ferryRoute(from,to);if(!route||save.ferryTrip?.state==='underway'||!receipt?.id||receipt.amount!==route.fare)return null;return save.ferryTrip={v:1,state:'underway',from,to,elapsed:0,receiptId:receipt.id,fare:route.fare}}
export function advanceFerry(save,dt){const t=save.ferryTrip,route=t?.state==='underway'&&ferryRoute(t.from,t.to);if(!route)return null;t.elapsed=Math.min(route.duration,Math.max(0,Number(t.elapsed)||0)+Math.min(.25,Math.max(0,Number(dt)||0)));const pose=ferryPose(t);if(pose.phase==='arrived')t.state='arrived';return pose}
